import * as THREE from 'three';
import { getWorkstationSlot } from './labLayout';
import type {
  AnimationState,
  GlobalPlayerRecord,
  PlayerStateBroadcastPayload,
} from '../multiplayer/types';

interface AvatarEntry {
  playerId: string;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  torsoMat: THREE.MeshStandardMaterial;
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

function normalizeAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export class RemoteAvatarManager {
  private readonly parentGroup = new THREE.Group();
  private readonly avatars = new Map<string, AvatarEntry>();

  private readonly headGeo = new THREE.SphereGeometry(0.145, 16, 12);
  private readonly visorGeo = new THREE.BoxGeometry(0.18, 0.055, 0.06);
  private readonly torsoGeo = new THREE.CapsuleGeometry(0.155, 0.36, 6, 12);
  private readonly legGeo = new THREE.CylinderGeometry(0.068, 0.06, 0.62, 10);
  private readonly armGeo = new THREE.CapsuleGeometry(0.048, 0.3, 4, 8);
  private readonly ringGeo = new THREE.RingGeometry(0.24, 0.28, 24);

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

  constructor(scene: THREE.Scene) {
    this.parentGroup.name = 'remote-player-avatars';
    scene.add(this.parentGroup);
  }

  private createAvatar(playerId: string, colorHex: string): AvatarEntry {
    const root = new THREE.Group();
    root.name = `remote-avatar-${playerId}`;

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const torsoMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex || '#f07b3f'),
      roughness: 0.55,
      metalness: 0.08,
    });

    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex || '#f07b3f'),
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const floorRing = new THREE.Mesh(this.ringGeo, ringMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.015;
    root.add(floorRing);

    const leftLeg = new THREE.Mesh(this.legGeo, this.pantsMat);
    leftLeg.position.set(-0.085, 0.31, 0);
    leftLeg.castShadow = true;
    bodyGroup.add(leftLeg);

    const rightLeg = new THREE.Mesh(this.legGeo, this.pantsMat);
    rightLeg.position.set(0.085, 0.31, 0);
    rightLeg.castShadow = true;
    bodyGroup.add(rightLeg);

    const torso = new THREE.Mesh(this.torsoGeo, torsoMat);
    torso.position.set(0, 0.92, 0);
    torso.castShadow = true;
    bodyGroup.add(torso);

    const leftArm = new THREE.Mesh(this.armGeo, torsoMat);
    leftArm.position.set(-0.22, 0.92, 0);
    leftArm.castShadow = true;
    bodyGroup.add(leftArm);

    const rightArm = new THREE.Mesh(this.armGeo, torsoMat);
    rightArm.position.set(0.22, 0.92, 0);
    rightArm.castShadow = true;
    bodyGroup.add(rightArm);

    const head = new THREE.Mesh(this.headGeo, this.skinMat);
    head.position.set(0, 1.38, 0);
    head.castShadow = true;
    bodyGroup.add(head);

    const visor = new THREE.Mesh(this.visorGeo, this.visorMat);
    visor.position.set(0, 1.4, -0.125);
    bodyGroup.add(visor);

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

    return {
      playerId,
      root,
      bodyGroup,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      torsoMat,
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

    ctx.fillStyle = 'rgba(14, 14, 13, 0.88)';
    ctx.fillRect(10, 8, w - 20, h - 16);
    ctx.strokeStyle = accentHex || '#f07b3f';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 8, w - 20, h - 16);

    ctx.fillStyle = accentHex || '#f07b3f';
    ctx.fillRect(18, 16, 10, h - 32);

    const badge = seatedPcId ? ` [${seatedPcId}]` : '';
    const text = `${username}${badge}`.slice(0, 22);
    ctx.font = 'bold 24px "JetBrains Mono", "Consolas", monospace';
    ctx.fillStyle = '#edece8';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 38, h / 2 + 1);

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

      entry.torsoMat.color.set(color);
      this.drawNametag(entry, username, color, seatedPcId);
      entry.animationState = anim;

      if (seatedPcId) {
        const slot = getWorkstationSlot(seatedPcId);
        entry.targetPos.set(slot.operatorCamPos.x, 0, slot.operatorCamPos.z + 0.04);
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
      const targetBodyY = isSeated ? -0.26 : 0;
      entry.bodyGroup.position.y += (targetBodyY - entry.bodyGroup.position.y) * alpha;
      entry.labelSprite.position.y = isSeated ? 1.48 : 1.76;

      if (entry.animationState === 'walk' || entry.animationState === 'sprint') {
        const rate = entry.animationState === 'sprint' ? 14 : 9.5;
        const amp = entry.animationState === 'sprint' ? 0.52 : 0.34;
        entry.animPhase += clampedDt * rate;
        const swing = Math.sin(entry.animPhase) * amp;
        entry.leftArm.rotation.x = swing;
        entry.rightArm.rotation.x = -swing;
        entry.leftLeg.rotation.x = -swing * 0.75;
        entry.rightLeg.rotation.x = swing * 0.75;
        entry.bodyGroup.rotation.x = entry.animationState === 'sprint' ? -0.09 : -0.03;
        entry.bodyGroup.position.y += Math.abs(Math.sin(entry.animPhase)) * 0.028;
      } else if (entry.animationState === 'seated') {
        entry.animPhase += clampedDt * 7;
        entry.leftArm.rotation.x = -0.55 + Math.sin(entry.animPhase) * 0.08;
        entry.rightArm.rotation.x = -0.55 - Math.sin(entry.animPhase) * 0.08;
        entry.leftLeg.rotation.x = -0.8;
        entry.rightLeg.rotation.x = -0.8;
        entry.bodyGroup.rotation.x = 0.04;
      } else if (entry.animationState === 'whiteboard') {
        entry.animPhase += clampedDt * 5;
        entry.rightArm.rotation.x = -0.75 + Math.sin(entry.animPhase) * 0.18;
        entry.leftArm.rotation.x *= 1 - alpha;
        entry.leftLeg.rotation.x *= 1 - alpha;
        entry.rightLeg.rotation.x *= 1 - alpha;
        entry.bodyGroup.rotation.x = 0;
      } else {
        entry.animPhase += clampedDt * 2;
        entry.leftArm.rotation.x *= 1 - alpha;
        entry.rightArm.rotation.x *= 1 - alpha;
        entry.leftLeg.rotation.x *= 1 - alpha;
        entry.rightLeg.rotation.x *= 1 - alpha;
        entry.bodyGroup.rotation.x *= 1 - alpha;
        entry.bodyGroup.position.y += Math.sin(entry.animPhase) * 0.004;
      }
    }
  }

  private disposeEntry(entry: AvatarEntry): void {
    this.parentGroup.remove(entry.root);
    entry.torsoMat.dispose();
    entry.labelTexture.dispose();
    (entry.labelSprite.material as THREE.SpriteMaterial).dispose();
  }

  public dispose(): void {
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
  }
}
