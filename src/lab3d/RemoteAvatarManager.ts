import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { getWorkstationSlot } from './labLayout';
import type {
  AnimationState,
  GlobalPlayerRecord,
  PlayerStateBroadcastPayload,
} from '../multiplayer/types';

export type AvatarVariant = 'male' | 'female';

export interface RemoteAvatarManagerOptions {
  autoLoadAssets?: boolean;
}

interface VariantAssetUrls {
  modelUrl: string;
  targetHeight: number;
  clips: Record<Exclude<AnimationState, 'seated'>, string>;
}

interface PreparedAvatarTemplate {
  variant: AvatarVariant;
  scene: THREE.Group;
  scale: number;
  groundOffsetY: number;
  restHipsY: number;
  clips: Record<AnimationState, THREE.AnimationClip>;
}

interface FallbackRig {
  group: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  torsoMat: THREE.MeshStandardMaterial;
}

interface RiggedAvatarInstance {
  holder: THREE.Group;
  model: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  actions: Record<AnimationState, THREE.AnimationAction>;
  activeState: AnimationState;
}

interface AvatarEntry {
  playerId: string;
  variant: AvatarVariant;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  floorRingMat: THREE.MeshBasicMaterial;
  fallback: FallbackRig | null;
  rigged: RiggedAvatarInstance | null;
  labelSprite: THREE.Sprite;
  labelCanvas: HTMLCanvasElement;
  labelTexture: THREE.CanvasTexture;
  lastLabelKey: string;
  targetPos: THREE.Vector3;
  targetYaw: number;
  currentYaw: number;
  animationState: AnimationState;
  animPhase: number;
}

const VARIANT_ASSETS: Record<AvatarVariant, VariantAssetUrls> = {
  male: {
    modelUrl: '/models/avatars/technician-male.glb',
    targetHeight: 1.76,
    clips: {
      idle: '/models/animations/M_Standing_Idle_001.glb',
      walk: '/models/animations/M_Walk_001.glb',
      sprint: '/models/animations/M_Run_001.glb',
      whiteboard: '/models/animations/M_Standing_Expressions_001.glb',
    },
  },
  female: {
    modelUrl: '/models/avatars/technician-female.glb',
    targetHeight: 1.66,
    clips: {
      idle: '/models/animations/F_Standing_Idle_Variations_001.glb',
      walk: '/models/animations/F_Walk_002.glb',
      sprint: '/models/animations/F_Run_001.glb',
      whiteboard: '/models/animations/M_Standing_Expressions_001.glb',
    },
  },
};

function normalizeAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function parseTrackTarget(trackName: string): { boneName: string; property: string } | null {
  const lastDot = trackName.lastIndexOf('.');
  if (lastDot <= 0) return null;
  const property = trackName.slice(lastDot + 1);
  const rawNodePath = trackName.slice(0, lastDot);
  const segments = rawNodePath.split(/[/.]/).filter(Boolean);
  const boneName = segments[segments.length - 1];
  if (!boneName) return null;
  return { boneName, property };
}

/**
 * Deterministically assigns a realistic human avatar variant from a player's UUID/ID
 * so every connected client renders the same avatar model for a given user.
 */
export function pickAvatarVariant(playerId: string): AvatarVariant {
  let hash = 2166136261;
  for (let i = 0; i < playerId.length; i += 1) {
    hash ^= playerId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2 === 0 ? 'male' : 'female';
}

/**
 * Strips forward root motion, drops scale and non-Hips translation tracks that can
 * distort Wolf3D/ReadyPlayerMe skeletons, and anchors Hips vertical bounce around
 * the target skeleton's rest Hips height.
 */
export function sanitizeRpmClip(
  clip: THREE.AnimationClip,
  targetHipsRestY: number
): THREE.AnimationClip {
  const sanitizedTracks: THREE.KeyframeTrack[] = [];

  for (const track of clip.tracks) {
    const parsed = parseTrackTarget(track.name);
    if (!parsed) continue;
    const { boneName, property } = parsed;

    if (property === 'scale') continue;

    if (property === 'quaternion') {
      sanitizedTracks.push(
        new THREE.QuaternionKeyframeTrack(
          `${boneName}.quaternion`,
          new Float32Array(track.times),
          new Float32Array(track.values)
        )
      );
      continue;
    }

    if (property === 'position' && boneName === 'Hips') {
      const frameCount = Math.floor(track.values.length / 3);
      const nextValues = new Float32Array(track.values.length);

      if (frameCount > 0) {
        let sumY = 0;
        for (let i = 0; i < frameCount; i += 1) {
          sumY += track.values[i * 3 + 1];
        }
        const meanY = sumY / frameCount;

        for (let i = 0; i < frameCount; i += 1) {
          const offset = i * 3;
          const origX = track.values[offset];
          const origY = track.values[offset + 1];
          nextValues[offset] = origX * 0.25;
          nextValues[offset + 1] = targetHipsRestY + (origY - meanY);
          nextValues[offset + 2] = 0;
        }
      }

      sanitizedTracks.push(
        new THREE.VectorKeyframeTrack('Hips.position', new Float32Array(track.times), nextValues)
      );
    }
  }

  const clean = new THREE.AnimationClip(clip.name || 'rpm-sanitized', clip.duration, sanitizedTracks);
  clean.optimize();
  return clean;
}

function makeEulerTrack(
  boneName: string,
  times: number[],
  poses: Array<[number, number, number]>
): THREE.QuaternionKeyframeTrack {
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'XYZ');
  const values = new Float32Array(times.length * 4);
  for (let i = 0; i < times.length; i += 1) {
    const [rx, ry, rz] = poses[i] ?? poses[poses.length - 1];
    euler.set(rx, ry, rz, 'XYZ');
    quat.setFromEuler(euler);
    const offset = i * 4;
    values[offset] = quat.x;
    values[offset + 1] = quat.y;
    values[offset + 2] = quat.z;
    values[offset + 3] = quat.w;
  }
  return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
}

/**
 * Generates a smooth looping seated-typing AnimationClip compatible with Wolf3D /
 * ReadyPlayerMe skeletons so seated technicians sit naturally on the 0.488m lab stool.
 */
export function createSeatedTypingClip(targetHipsRestY: number): THREE.AnimationClip {
  const times = [0, 0.35, 0.7, 1.05, 1.4, 1.75, 2.0];
  const baseHipsY = Math.min(0.56, targetHipsRestY * 0.56);
  const breathOffsets = [0, 0.002, 0.004, 0.002, -0.002, -0.001, 0];

  const hipsValues = new Float32Array(times.length * 3);
  for (let i = 0; i < times.length; i += 1) {
    const offset = i * 3;
    hipsValues[offset] = 0;
    hipsValues[offset + 1] = baseHipsY + breathOffsets[i];
    hipsValues[offset + 2] = 0.02;
  }

  const tracks: THREE.KeyframeTrack[] = [
    new THREE.VectorKeyframeTrack('Hips.position', times, hipsValues),
    // Upright seated pelvis & spine leaning slightly forward toward keyboard & monitor
    makeEulerTrack('Hips', times, [
      [-0.12, 0, 0],
      [-0.12, 0, 0],
      [-0.12, 0, 0],
      [-0.12, 0, 0],
      [-0.12, 0, 0],
      [-0.12, 0, 0],
      [-0.12, 0, 0],
    ]),
    makeEulerTrack('Spine', times, [
      [0.14, 0, 0],
      [0.145, 0.008, 0],
      [0.15, 0, 0],
      [0.145, -0.008, 0],
      [0.14, 0, 0],
      [0.145, 0.006, 0],
      [0.14, 0, 0],
    ]),
    makeEulerTrack('Spine1', times, [
      [0.06, 0, 0],
      [0.065, 0.006, 0],
      [0.07, 0, 0],
      [0.065, -0.006, 0],
      [0.06, 0, 0],
      [0.065, 0.004, 0],
      [0.06, 0, 0],
    ]),
    makeEulerTrack('Spine2', times, [
      [0.04, 0, 0],
      [0.045, 0, 0],
      [0.05, 0, 0],
      [0.045, 0, 0],
      [0.04, 0, 0],
      [0.045, 0, 0],
      [0.04, 0, 0],
    ]),
    makeEulerTrack('Neck', times, [
      [0.04, 0, 0],
      [0.04, 0.02, 0],
      [0.035, 0, 0],
      [0.04, -0.02, 0],
      [0.035, 0, 0],
      [0.04, 0.015, 0],
      [0.04, 0, 0],
    ]),
    makeEulerTrack('Head', times, [
      [-0.08, 0, 0],
      [-0.07, 0.025, 0],
      [-0.085, 0, 0],
      [-0.075, -0.025, 0],
      [-0.08, 0, 0],
      [-0.07, 0.015, 0],
      [-0.08, 0, 0],
    ]),
    // Legs seated forward under desk with knees bent ~87 deg
    makeEulerTrack('LeftUpLeg', times, [
      [-1.5, 0.06, -3.06],
      [-1.5, 0.06, -3.06],
      [-1.5, 0.06, -3.06],
      [-1.5, 0.06, -3.06],
      [-1.5, 0.06, -3.06],
      [-1.5, 0.06, -3.06],
      [-1.5, 0.06, -3.06],
    ]),
    makeEulerTrack('RightUpLeg', times, [
      [-1.5, -0.06, 3.06],
      [-1.5, -0.06, 3.06],
      [-1.5, -0.06, 3.06],
      [-1.5, -0.06, 3.06],
      [-1.5, -0.06, 3.06],
      [-1.5, -0.06, 3.06],
      [-1.5, -0.06, 3.06],
    ]),
    makeEulerTrack('LeftLeg', times, [
      [-1.52, 0, 0],
      [-1.52, 0, 0],
      [-1.52, 0, 0],
      [-1.52, 0, 0],
      [-1.52, 0, 0],
      [-1.52, 0, 0],
      [-1.52, 0, 0],
    ]),
    makeEulerTrack('RightLeg', times, [
      [-1.52, 0, 0],
      [-1.52, 0, 0],
      [-1.52, 0, 0],
      [-1.52, 0, 0],
      [-1.52, 0, 0],
      [-1.52, 0, 0],
      [-1.52, 0, 0],
    ]),
    makeEulerTrack('LeftFoot', times, [
      [1.02, 0, 0],
      [1.02, 0, 0],
      [1.02, 0, 0],
      [1.02, 0, 0],
      [1.02, 0, 0],
      [1.02, 0, 0],
      [1.02, 0, 0],
    ]),
    makeEulerTrack('RightFoot', times, [
      [1.02, 0, 0],
      [1.02, 0, 0],
      [1.02, 0, 0],
      [1.02, 0, 0],
      [1.02, 0, 0],
      [1.02, 0, 0],
      [1.02, 0, 0],
    ]),
    // Shoulders, upper arms, forearms & hands positioned in subtle alternating typing motion
    makeEulerTrack('LeftShoulder', times, [
      [1.68, -0.04, -1.34],
      [1.68, -0.04, -1.34],
      [1.68, -0.04, -1.34],
      [1.68, -0.04, -1.34],
      [1.68, -0.04, -1.34],
      [1.68, -0.04, -1.34],
      [1.68, -0.04, -1.34],
    ]),
    makeEulerTrack('RightShoulder', times, [
      [1.68, 0.04, 1.34],
      [1.68, 0.04, 1.34],
      [1.68, 0.04, 1.34],
      [1.68, 0.04, 1.34],
      [1.68, 0.04, 1.34],
      [1.68, 0.04, 1.34],
      [1.68, 0.04, 1.34],
    ]),
    makeEulerTrack('LeftArm', times, [
      [-0.08, 0.02, 1.04],
      [-0.04, 0.05, 1.07],
      [-0.09, 0.0, 1.02],
      [-0.05, 0.04, 1.06],
      [-0.09, -0.01, 1.03],
      [-0.04, 0.03, 1.06],
      [-0.08, 0.02, 1.04],
    ]),
    makeEulerTrack('RightArm', times, [
      [0.08, -0.02, -1.04],
      [0.04, -0.04, -1.06],
      [0.09, 0.01, -1.03],
      [0.05, -0.05, -1.07],
      [0.08, -0.01, -1.02],
      [0.04, -0.04, -1.06],
      [0.08, -0.02, -1.04],
    ]),
    makeEulerTrack('LeftForeArm', times, [
      [-0.06, 0.06, 0.88],
      [-0.04, 0.08, 0.94],
      [-0.07, 0.04, 0.84],
      [-0.05, 0.07, 0.92],
      [-0.08, 0.05, 0.86],
      [-0.04, 0.08, 0.93],
      [-0.06, 0.06, 0.88],
    ]),
    makeEulerTrack('RightForeArm', times, [
      [-0.06, -0.06, -0.88],
      [-0.08, -0.04, -0.84],
      [-0.04, -0.08, -0.94],
      [-0.07, -0.05, -0.86],
      [-0.05, -0.07, -0.92],
      [-0.08, -0.04, -0.85],
      [-0.06, -0.06, -0.88],
    ]),
    makeEulerTrack('LeftHand', times, [
      [0.18, -0.22, 0.14],
      [0.24, -0.18, 0.18],
      [0.14, -0.25, 0.12],
      [0.22, -0.19, 0.16],
      [0.16, -0.24, 0.13],
      [0.23, -0.2, 0.17],
      [0.18, -0.22, 0.14],
    ]),
    makeEulerTrack('RightHand', times, [
      [0.18, 0.22, -0.14],
      [0.14, 0.25, -0.12],
      [0.24, 0.18, -0.18],
      [0.16, 0.24, -0.13],
      [0.22, 0.19, -0.16],
      [0.15, 0.24, -0.12],
      [0.18, 0.22, -0.14],
    ]),
  ];

  return new THREE.AnimationClip('seated_typing', 2.0, tracks);
}

function disposeObjectResources(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) {
      if (!mat) continue;
      for (const value of Object.values(mat)) {
        if (value && typeof value === 'object' && (value as THREE.Texture).isTexture) {
          (value as THREE.Texture).dispose();
        }
      }
      mat.dispose();
    }
  });
}

export class RemoteAvatarManager {
  private readonly parentGroup = new THREE.Group();
  private readonly avatars = new Map<string, AvatarEntry>();
  private readonly templates = new Map<AvatarVariant, PreparedAvatarTemplate>();
  private readonly loader = new GLTFLoader();
  private disposed = false;

  // Lightweight fallback primitives (rendered briefly while GLB downloads or inside jsdom tests)
  private readonly headGeo = new THREE.SphereGeometry(0.145, 16, 12);
  private readonly visorGeo = new THREE.BoxGeometry(0.18, 0.055, 0.06);
  private readonly torsoGeo = new THREE.CapsuleGeometry(0.155, 0.36, 6, 12);
  private readonly legGeo = new THREE.CylinderGeometry(0.068, 0.06, 0.62, 10);
  private readonly armGeo = new THREE.CapsuleGeometry(0.048, 0.3, 4, 8);
  private readonly ringGeo = new THREE.RingGeometry(0.26, 0.31, 28);

  private readonly skinMat = new THREE.MeshStandardMaterial({
    color: 0xe6c7b2,
    roughness: 0.7,
    metalness: 0.04,
  });
  private readonly visorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.25,
    metalness: 0.6,
  });
  private readonly pantsMat = new THREE.MeshStandardMaterial({
    color: 0x262624,
    roughness: 0.85,
    metalness: 0.05,
  });

  constructor(scene: THREE.Scene, options?: RemoteAvatarManagerOptions) {
    this.parentGroup.name = 'remote-player-avatars';
    scene.add(this.parentGroup);

    const isJsdom =
      typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent ?? '');
    const shouldAutoLoad =
      options?.autoLoadAssets ?? (typeof window !== 'undefined' && !isJsdom);
    if (shouldAutoLoad) {
      void this.preloadTemplates();
    }
  }

  private async preloadTemplates(): Promise<void> {
    await Promise.allSettled([
      this.loadVariantTemplate('male'),
      this.loadVariantTemplate('female'),
    ]);
  }

  private async loadVariantTemplate(variant: AvatarVariant): Promise<void> {
    const config = VARIANT_ASSETS[variant];
    const [modelGltf, idleGltf, walkGltf, sprintGltf, wbGltf] = await Promise.all([
      this.loader.loadAsync(config.modelUrl),
      this.loader.loadAsync(config.clips.idle),
      this.loader.loadAsync(config.clips.walk),
      this.loader.loadAsync(config.clips.sprint),
      this.loader.loadAsync(config.clips.whiteboard),
    ]);

    if (this.disposed) {
      disposeObjectResources(modelGltf.scene);
      return;
    }

    const templateScene = modelGltf.scene;
    templateScene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(templateScene);
    const rawHeight = box.max.y - box.min.y;
    const scale = rawHeight > 0.1 ? config.targetHeight / rawHeight : 1;
    const groundOffsetY = Number.isFinite(box.min.y) ? -box.min.y * scale : 0;

    const hipsBone = templateScene.getObjectByName('Hips');
    const restHipsY =
      hipsBone && hipsBone.position.y > 0.2 ? hipsBone.position.y : 1.0;

    templateScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        // Prevents skinned bounding-box frustum culling flicker on animated characters
        mesh.frustumCulled = false;
      }
    });

    const extractFirstClip = (gltf: GLTF, fallbackName: string): THREE.AnimationClip =>
      gltf.animations[0] ?? new THREE.AnimationClip(fallbackName, 1, []);

    const prepared: PreparedAvatarTemplate = {
      variant,
      scene: templateScene,
      scale,
      groundOffsetY,
      restHipsY,
      clips: {
        idle: sanitizeRpmClip(extractFirstClip(idleGltf, `${variant}_idle`), restHipsY),
        walk: sanitizeRpmClip(extractFirstClip(walkGltf, `${variant}_walk`), restHipsY),
        sprint: sanitizeRpmClip(extractFirstClip(sprintGltf, `${variant}_sprint`), restHipsY),
        whiteboard: sanitizeRpmClip(extractFirstClip(wbGltf, `${variant}_whiteboard`), restHipsY),
        seated: createSeatedTypingClip(restHipsY),
      },
    };

    this.templates.set(variant, prepared);

    for (const entry of this.avatars.values()) {
      if (entry.variant === variant && !entry.rigged) {
        this.attachRealisticModel(entry, prepared);
      }
    }
  }

  private buildFallbackRig(colorHex: string): FallbackRig {
    const group = new THREE.Group();
    const torsoMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex || '#f07b3f'),
      roughness: 0.55,
      metalness: 0.08,
    });

    const leftLeg = new THREE.Mesh(this.legGeo, this.pantsMat);
    leftLeg.position.set(-0.085, 0.31, 0);
    leftLeg.castShadow = true;
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(this.legGeo, this.pantsMat);
    rightLeg.position.set(0.085, 0.31, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    const torso = new THREE.Mesh(this.torsoGeo, torsoMat);
    torso.position.set(0, 0.92, 0);
    torso.castShadow = true;
    group.add(torso);

    const leftArm = new THREE.Mesh(this.armGeo, torsoMat);
    leftArm.position.set(-0.22, 0.92, 0);
    leftArm.castShadow = true;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(this.armGeo, torsoMat);
    rightArm.position.set(0.22, 0.92, 0);
    rightArm.castShadow = true;
    group.add(rightArm);

    const head = new THREE.Mesh(this.headGeo, this.skinMat);
    head.position.set(0, 1.38, 0);
    head.castShadow = true;
    group.add(head);

    const visor = new THREE.Mesh(this.visorGeo, this.visorMat);
    visor.position.set(0, 1.4, -0.125);
    group.add(visor);

    return { group, leftArm, rightArm, leftLeg, rightLeg, torsoMat };
  }

  private attachRealisticModel(
    entry: AvatarEntry,
    template: PreparedAvatarTemplate
  ): void {
    if (entry.fallback) {
      entry.bodyGroup.remove(entry.fallback.group);
      entry.fallback.torsoMat.dispose();
      entry.fallback = null;
    }

    entry.bodyGroup.position.set(0, 0, 0);
    entry.bodyGroup.rotation.set(0, 0, 0);

    const model = cloneSkinned(template.scene);
    const holder = new THREE.Group();
    // Ready Player Me GLB models face +Z while LAB-UNIKOM player yaw=0 faces -Z
    holder.rotation.y = Math.PI;
    holder.scale.setScalar(template.scale);
    holder.position.y = template.groundOffsetY;
    holder.add(model);
    entry.bodyGroup.add(holder);

    const mixer = new THREE.AnimationMixer(model);
    const actions: Record<AnimationState, THREE.AnimationAction> = {
      idle: mixer.clipAction(template.clips.idle),
      walk: mixer.clipAction(template.clips.walk),
      sprint: mixer.clipAction(template.clips.sprint),
      seated: mixer.clipAction(template.clips.seated),
      whiteboard: mixer.clipAction(template.clips.whiteboard),
    };

    const initialState = entry.animationState;
    actions[initialState].reset().play();
    mixer.update(0);

    entry.rigged = {
      holder,
      model,
      mixer,
      actions,
      activeState: initialState,
    };
    entry.labelSprite.position.y = initialState === 'seated' ? 1.54 : 1.98;
  }

  private createAvatar(playerId: string, colorHex: string): AvatarEntry {
    const variant = pickAvatarVariant(playerId);
    const root = new THREE.Group();
    root.name = `remote-avatar-${playerId}`;

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const floorRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex || '#f07b3f'),
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const floorRing = new THREE.Mesh(this.ringGeo, floorRingMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.015;
    root.add(floorRing);

    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 320;
    labelCanvas.height = 68;
    const labelTexture = new THREE.CanvasTexture(labelCanvas);
    labelTexture.colorSpace = THREE.SRGBColorSpace;
    const labelMat = new THREE.SpriteMaterial({
      map: labelTexture,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    const labelSprite = new THREE.Sprite(labelMat);
    labelSprite.scale.set(1.05, 0.22, 1);
    labelSprite.position.set(0, 1.76, 0);
    root.add(labelSprite);

    this.parentGroup.add(root);

    const entry: AvatarEntry = {
      playerId,
      variant,
      root,
      bodyGroup,
      floorRingMat,
      fallback: null,
      rigged: null,
      labelSprite,
      labelCanvas,
      labelTexture,
      lastLabelKey: '',
      targetPos: new THREE.Vector3(0, 0, 5.9),
      targetYaw: 0,
      currentYaw: 0,
      animationState: 'idle',
      animPhase: 0,
    };

    const template = this.templates.get(variant);
    if (template) {
      this.attachRealisticModel(entry, template);
    } else {
      const fallback = this.buildFallbackRig(colorHex);
      entry.fallback = fallback;
      entry.bodyGroup.add(fallback.group);
    }

    return entry;
  }

  private drawNametag(
    entry: AvatarEntry,
    username: string,
    accentHex: string,
    seatedPcId: string | null
  ): void {
    const key = `${username}|${accentHex}|${seatedPcId ?? ''}`;
    if (entry.lastLabelKey === key) return;
    entry.lastLabelKey = key;

    const ctx = entry.labelCanvas.getContext('2d');
    if (!ctx) return;

    const w = entry.labelCanvas.width;
    const h = entry.labelCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(10, 29, 61, 0.92)';
    ctx.fillRect(10, 8, w - 20, h - 16);
    ctx.strokeStyle = '#0B66E4';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 8, w - 20, h - 16);

    // Crisp UNIKOM white top highlight bar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 8, w - 20, 4);

    ctx.fillStyle = accentHex || '#0B66E4';
    ctx.fillRect(18, 18, 10, h - 34);

    const badge = seatedPcId ? ` [${seatedPcId}]` : '';
    const text = `${username}${badge}`.slice(0, 22);
    ctx.font = 'bold 24px "IBM Plex Mono", "Consolas", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 38, h / 2 + 2);

    entry.labelTexture.needsUpdate = true;
  }

  public syncState(
    localPlayerId: string,
    players: GlobalPlayerRecord[],
    remoteStates: Record<string, PlayerStateBroadcastPayload>
  ): void {
    const playerMap = new Map<string, GlobalPlayerRecord>();
    for (const p of players) {
      if (p.player_id !== localPlayerId && p.connection_status === 'online') {
        playerMap.set(p.player_id, p);
      }
    }

    const activeIds = new Set<string>([...playerMap.keys()]);
    for (const uid of Object.keys(remoteStates)) {
      if (uid !== localPlayerId && (playerMap.size === 0 || playerMap.has(uid))) {
        activeIds.add(uid);
      }
    }

    for (const [uid, entry] of this.avatars.entries()) {
      if (!activeIds.has(uid)) {
        this.disposeEntry(entry);
        this.avatars.delete(uid);
      }
    }

    for (const uid of activeIds) {
      const record = playerMap.get(uid);
      const live = remoteStates[uid];
      const color = record?.avatar_color ?? live?.avatar_color ?? '#f07b3f';
      const username = record?.username ?? live?.username ?? 'Technician';
      const seatedPcId = live?.seated_pc_id ?? record?.seated_pc_id ?? null;
      const anim: AnimationState = seatedPcId
        ? 'seated'
        : live?.animation_state ?? record?.animation_state ?? 'idle';

      let entry = this.avatars.get(uid);
      if (!entry) {
        entry = this.createAvatar(uid, color);
        const startX = live?.position.x ?? record?.pos_x ?? 0;
        const startZ = live?.position.z ?? record?.pos_z ?? 5.9;
        const startYaw = live?.rotation.yaw ?? record?.rot_yaw ?? 0;
        entry.root.position.set(startX, 0, startZ);
        entry.targetPos.set(startX, 0, startZ);
        entry.currentYaw = startYaw;
        entry.targetYaw = startYaw;
        this.avatars.set(uid, entry);
      }

      entry.floorRingMat.color.set(color);
      entry.fallback?.torsoMat.color.set(color);
      this.drawNametag(entry, username, color, seatedPcId);
      entry.animationState = anim;

      if (seatedPcId) {
        const slot = getWorkstationSlot(seatedPcId);
        // Center seated technician on StudentLabStool directly facing the keyboard and Acer monitor
        entry.targetPos.set(slot.x - 0.12, 0, slot.z + 0.56);
        entry.targetYaw = 0;
      } else if (live) {
        entry.targetPos.set(live.position.x, 0, live.position.z);
        entry.targetYaw = live.rotation.yaw;
      } else if (record) {
        entry.targetPos.set(record.pos_x, 0, record.pos_z);
        entry.targetYaw = record.rot_yaw;
      }
    }
  }

  public update(dtSec: number): void {
    const clampedDt = Math.min(dtSec, 0.1);
    const alpha = 1 - Math.exp(-14 * clampedDt);

    for (const entry of this.avatars.values()) {
      entry.root.position.lerp(entry.targetPos, alpha);
      const yawDelta = normalizeAngleDelta(entry.currentYaw, entry.targetYaw);
      entry.currentYaw += yawDelta * alpha;
      entry.root.rotation.y = entry.currentYaw;

      const isSeated = entry.animationState === 'seated';

      if (entry.rigged) {
        const rigged = entry.rigged;
        entry.bodyGroup.position.y = 0;
        entry.bodyGroup.rotation.x = 0;
        entry.labelSprite.position.y = isSeated ? 1.54 : 1.98;

        const horizDist = Math.hypot(
          entry.targetPos.x - entry.root.position.x,
          entry.targetPos.z - entry.root.position.z
        );
        const effectiveState: AnimationState =
          entry.animationState === 'idle' && horizDist > 0.1
            ? 'walk'
            : entry.animationState;

        if (rigged.activeState !== effectiveState) {
          rigged.actions[rigged.activeState]?.fadeOut(0.22);
          rigged.actions[effectiveState]?.reset().fadeIn(0.22).play();
          rigged.activeState = effectiveState;
        }
        rigged.mixer.update(clampedDt);
        continue;
      }

      const fallback = entry.fallback;
      if (!fallback) continue;

      const targetBodyY = isSeated ? -0.26 : 0;
      entry.bodyGroup.position.y += (targetBodyY - entry.bodyGroup.position.y) * alpha;
      entry.labelSprite.position.y = isSeated ? 1.48 : 1.76;

      if (entry.animationState === 'walk' || entry.animationState === 'sprint') {
        const rate = entry.animationState === 'sprint' ? 14 : 9.5;
        const amp = entry.animationState === 'sprint' ? 0.52 : 0.34;
        entry.animPhase += clampedDt * rate;
        const swing = Math.sin(entry.animPhase) * amp;
        fallback.leftArm.rotation.x = swing;
        fallback.rightArm.rotation.x = -swing;
        fallback.leftLeg.rotation.x = -swing * 0.75;
        fallback.rightLeg.rotation.x = swing * 0.75;
        entry.bodyGroup.rotation.x = entry.animationState === 'sprint' ? -0.09 : -0.03;
        entry.bodyGroup.position.y += Math.abs(Math.sin(entry.animPhase)) * 0.028;
      } else if (entry.animationState === 'seated') {
        entry.animPhase += clampedDt * 7;
        fallback.leftArm.rotation.x = -0.55 + Math.sin(entry.animPhase) * 0.08;
        fallback.rightArm.rotation.x = -0.55 - Math.sin(entry.animPhase) * 0.08;
        fallback.leftLeg.rotation.x = -0.8;
        fallback.rightLeg.rotation.x = -0.8;
        entry.bodyGroup.rotation.x = 0.04;
      } else if (entry.animationState === 'whiteboard') {
        entry.animPhase += clampedDt * 5;
        fallback.rightArm.rotation.x = -0.75 + Math.sin(entry.animPhase) * 0.18;
        fallback.leftArm.rotation.x *= 1 - alpha;
        fallback.leftLeg.rotation.x *= 1 - alpha;
        fallback.rightLeg.rotation.x *= 1 - alpha;
        entry.bodyGroup.rotation.x = 0;
      } else {
        entry.animPhase += clampedDt * 2;
        fallback.leftArm.rotation.x *= 1 - alpha;
        fallback.rightArm.rotation.x *= 1 - alpha;
        fallback.leftLeg.rotation.x *= 1 - alpha;
        fallback.rightLeg.rotation.x *= 1 - alpha;
        entry.bodyGroup.rotation.x *= 1 - alpha;
        entry.bodyGroup.position.y += Math.sin(entry.animPhase) * 0.004;
      }
    }
  }

  private disposeEntry(entry: AvatarEntry): void {
    this.parentGroup.remove(entry.root);
    if (entry.rigged) {
      entry.rigged.mixer.stopAllAction();
      entry.rigged.mixer.uncacheRoot(entry.rigged.model);
      entry.rigged = null;
    }
    if (entry.fallback) {
      entry.fallback.torsoMat.dispose();
      entry.fallback = null;
    }
    entry.floorRingMat.dispose();
    entry.labelTexture.dispose();
    (entry.labelSprite.material as THREE.SpriteMaterial).dispose();
  }

  public dispose(): void {
    this.disposed = true;
    for (const entry of this.avatars.values()) {
      this.disposeEntry(entry);
    }
    this.avatars.clear();
    this.parentGroup.parent?.remove(this.parentGroup);
    this.headGeo.dispose();
    this.visorGeo.dispose();
    this.torsoGeo.dispose();
    this.legGeo.dispose();
    this.armGeo.dispose();
    this.ringGeo.dispose();
    this.skinMat.dispose();
    this.visorMat.dispose();
    this.pantsMat.dispose();

    for (const template of this.templates.values()) {
      disposeObjectResources(template.scene);
    }
    this.templates.clear();
  }
}
