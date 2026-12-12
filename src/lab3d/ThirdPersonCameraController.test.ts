import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  TPP_DISTANCE_MAX,
  TPP_DISTANCE_MIN,
  TPP_HEIGHT_MAX,
  TPP_HEIGHT_MIN,
  TPP_SMOOTHNESS_MAX,
  TPP_SMOOTHNESS_MIN,
  useLabStore,
} from '../store/useLabStore';
import {
  BETUAH_BOUNDS,
  BETUAH_CLUB_BOUNDS,
  BETUAH_CLUB_MID_LANDING_BOUNDS,
  BETUAH_CLUB_STAIR_LOWER_BOUNDS,
  BETUAH_CLUB_STAIR_UPPER_BOUNDS,
  BETUAH_CLUB_VESTIBULE_BOUNDS,
  BETUAH_L1_HEIGHT,
  BETUAH_L2_FLOOR_Y,
  BETUAH_L2_HEIGHT,
  BETUAH_WORLD_ANCHOR,
  betuahToWorld,
  worldToBetuah,
} from './betuahLayout';
import { PLAYER_EYE_HEIGHT, ROOM_HEIGHT, SPAWN_POSE } from './labLayout';
import { RemoteAvatarManager } from './RemoteAvatarManager';
import {
  ThirdPersonCameraController,
  intersectSegmentAabb2D,
  type CameraCollisionContext,
} from './ThirdPersonCameraController';

function makeLabCollision(overrides: Partial<CameraCollisionContext> = {}): CameraCollisionContext {
  return {
    location: 'LAB',
    playerInLabRoom: true,
    glassDoorOpen: false,
    courtyardWcDoorsOpen: [false, false, false, false],
    betuahFloor: 1,
    betuahInClub: false,
    betuahWcDoorOpen: false,
    betuahClubDoorOpen: false,
    ...overrides,
  };
}

describe('ThirdPersonCameraController & TPP Mode Integration', () => {
  it('locks 1:1 in FPS mode and smoothly transitions FPS -> TPP -> FPS without glitches', () => {
    const ctrl = new ThirdPersonCameraController();
    const anchor = new THREE.Vector3(0, PLAYER_EYE_HEIGHT, 2.0);
    const collision = makeLabCollision();

    // 1. Initial spawn in FPS: exact lock, local avatar hidden
    ctrl.snap(anchor, 0, -0.05, 'FPS', 3.0);
    const fpsRes = ctrl.update({
      anchorPos: anchor,
      yaw: 0,
      pitch: -0.05,
      roll: 0,
      cameraMode: 'FPS',
      tppDistance: 3.0,
      tppHeight: 0.38,
      tppSmoothness: 1.0,
      dtSec: 0.016,
      collision,
    });
    expect(fpsRes.position.distanceTo(anchor)).toBeCloseTo(0, 5);
    expect(fpsRes.modeBlend).toBe(0);
    expect(fpsRes.shouldShowLocalAvatar).toBe(false);
    expect(fpsRes.shouldHideFirstPersonViewmodel).toBe(false);

    // 2. Switch FPS -> TPP smoothly over ~0.6s: camera moves behind (+Z for yaw=0) and slightly above
    let tppRes = fpsRes;
    for (let i = 0; i < 40; i += 1) {
      tppRes = ctrl.update({
        anchorPos: anchor,
        yaw: 0,
        pitch: -0.08,
        roll: 0,
        cameraMode: 'TPP',
        tppDistance: 3.0,
        tppHeight: 0.4,
        tppSmoothness: 1.0,
        dtSec: 0.016,
        collision,
      });
    }
    expect(tppRes.modeBlend).toBeGreaterThan(0.95);
    expect(tppRes.position.z).toBeGreaterThan(anchor.z + 2.0);
    expect(tppRes.position.y).toBeGreaterThan(anchor.y);
    expect(tppRes.shouldShowLocalAvatar).toBe(true);
    expect(tppRes.shouldHideFirstPersonViewmodel).toBe(true);

    // 3. Switch TPP -> FPS smoothly: returns cleanly to eye anchor and hides local avatar
    let backFps = tppRes;
    for (let i = 0; i < 60; i += 1) {
      backFps = ctrl.update({
        anchorPos: anchor,
        yaw: 0,
        pitch: -0.08,
        roll: 0,
        cameraMode: 'FPS',
        tppDistance: 3.0,
        tppHeight: 0.4,
        tppSmoothness: 1.0,
        dtSec: 0.016,
        collision,
      });
    }
    expect(backFps.modeBlend).toBe(0);
    expect(backFps.position.distanceTo(anchor)).toBeCloseTo(0, 4);
    expect(backFps.shouldShowLocalAvatar).toBe(false);
  });

  it('prevents camera clipping through Lab walls, ceiling, floor, and Betuah L2 walls', () => {
    const ctrl = new ThirdPersonCameraController();
    // Stand right in front of the South Lab wall (wall-south minZ = 7.22) facing North (yaw = 0, so camera wants +Z)
    const nearSouthWall = new THREE.Vector3(0, PLAYER_EYE_HEIGHT, 6.75);
    ctrl.snap(nearSouthWall, 0, -0.05, 'TPP', 3.5);

    let res = ctrl.update({
      anchorPos: nearSouthWall,
      yaw: 0,
      pitch: -0.05,
      roll: 0,
      cameraMode: 'TPP',
      tppDistance: 3.5,
      tppHeight: 0.4,
      tppSmoothness: 1.0,
      dtSec: 0.016,
      collision: makeLabCollision({ playerInLabRoom: true, glassDoorOpen: false }),
    });
    for (let i = 0; i < 20; i += 1) {
      res = ctrl.update({
        anchorPos: nearSouthWall,
        yaw: 0,
        pitch: -0.05,
        roll: 0,
        cameraMode: 'TPP',
        tppDistance: 3.5,
        tppHeight: 0.4,
        tppSmoothness: 1.0,
        dtSec: 0.016,
        collision: makeLabCollision({ playerInLabRoom: true, glassDoorOpen: false }),
      });
    }
    // Camera must pull in before wall-south (minZ = 7.22 - 0.22 pad = 7.00) and hide avatar if very close
    expect(res.position.z).toBeLessThanOrEqual(7.05);
    expect(res.effectiveDistance).toBeLessThan(1.0);

    // Looking sharply downward inside Lab must never poke camera above ROOM_HEIGHT (3.2m)
    const centerLab = new THREE.Vector3(0, PLAYER_EYE_HEIGHT, 0);
    ctrl.snap(centerLab, 0, -1.1, 'TPP', 4.5);
    const ceilRes = ctrl.update({
      anchorPos: centerLab,
      yaw: 0,
      pitch: -1.1,
      roll: 0,
      cameraMode: 'TPP',
      tppDistance: 4.5,
      tppHeight: 0.9,
      tppSmoothness: 1.0,
      dtSec: 0.016,
      collision: makeLabCollision({ playerInLabRoom: true }),
    });
    expect(ceilRes.position.y).toBeLessThanOrEqual(ROOM_HEIGHT - 0.2);

    // Looking sharply upward outdoors must never sink camera below ground floor
    const outdoorYard = new THREE.Vector3(0, PLAYER_EYE_HEIGHT, 14.0);
    ctrl.snap(outdoorYard, 0, 1.1, 'TPP', 4.0);
    const groundRes = ctrl.update({
      anchorPos: outdoorYard,
      yaw: 0,
      pitch: 1.1,
      roll: 0,
      cameraMode: 'TPP',
      tppDistance: 4.0,
      tppHeight: 0.2,
      tppSmoothness: 1.0,
      dtSec: 0.016,
      collision: makeLabCollision({ playerInLabRoom: false }),
    });
    expect(groundRes.position.y).toBeGreaterThanOrEqual(0.24);

    // Direct ray-AABB helper sanity check
    const hitT = intersectSegmentAabb2D(
      0,
      6.5,
      0,
      3.0,
      { id: 'wall-south', minX: -5.6, maxX: 5.6, minZ: 7.22, maxZ: 7.7 },
      0.22
    );
    expect(hitT).toBeGreaterThan(0);
    expect(hitT).toBeLessThan(0.25);
  });

  it('handles zoom distance, height, repeated mode switching, respawn snap, and extended frame stability', () => {
    const store = useLabStore.getState();
    store.resetLabSession();
    store.setCameraMode('FPS');
    store.toggleCameraMode();
    expect(useLabStore.getState().cameraMode).toBe('TPP');

    // Zoom in/out clamping
    store.adjustTppDistance(10);
    expect(useLabStore.getState().tppDistance).toBe(TPP_DISTANCE_MAX);
    store.adjustTppDistance(-10);
    expect(useLabStore.getState().tppDistance).toBe(TPP_DISTANCE_MIN);

    // Settings clamping
    store.updateSettings({ tppHeight: 99, tppSmoothness: -5 });
    expect(useLabStore.getState().tppHeight).toBe(TPP_HEIGHT_MAX);
    expect(useLabStore.getState().tppSmoothness).toBe(TPP_SMOOTHNESS_MIN);
    store.updateSettings({ tppHeight: -1, tppSmoothness: 99 });
    expect(useLabStore.getState().tppHeight).toBe(TPP_HEIGHT_MIN);
    expect(useLabStore.getState().tppSmoothness).toBe(TPP_SMOOTHNESS_MAX);

    // Repeated switching & 600-frame extended gameplay stability (zero NaN/jitter)
    const ctrl = new ThirdPersonCameraController();
    const pos = new THREE.Vector3(SPAWN_POSE.x, SPAWN_POSE.y, SPAWN_POSE.z);
    ctrl.snap(pos, 0, -0.06, 'TPP', 3.0);
    for (let i = 0; i < 600; i += 1) {
      const mode = i % 25 < 15 ? 'TPP' : 'FPS';
      pos.x = Math.sin(i * 0.03) * 2.0;
      const out = ctrl.update({
        anchorPos: pos,
        yaw: i * 0.02,
        pitch: Math.sin(i * 0.05) * 0.4,
        roll: 0,
        cameraMode: mode,
        tppDistance: 2.8,
        tppHeight: 0.4,
        tppSmoothness: 1.0,
        dtSec: 0.016,
        collision: makeLabCollision({ playerInLabRoom: true }),
      });
      expect(Number.isFinite(out.position.x)).toBe(true);
      expect(Number.isFinite(out.position.y)).toBe(true);
      expect(Number.isFinite(out.position.z)).toBe(true);
      expect(out.modeBlend).toBeGreaterThanOrEqual(0);
      expect(out.modeBlend).toBeLessThanOrEqual(1);
    }

    // Respawn / teleport snap immediately relocates camera with zero fly-across lag
    const betuahSpawn = new THREE.Vector3(40, PLAYER_EYE_HEIGHT, 6.2);
    ctrl.snap(betuahSpawn, 0, -0.04, 'TPP', 3.0);
    const afterSnap = ctrl.update({
      anchorPos: betuahSpawn,
      yaw: 0,
      pitch: -0.04,
      roll: 0,
      cameraMode: 'TPP',
      tppDistance: 3.0,
      tppHeight: 0.38,
      tppSmoothness: 1.0,
      dtSec: 0.016,
      collision: makeLabCollision({ location: 'BETUAH', playerInLabRoom: false }),
    });
    expect(afterSnap.position.distanceTo(betuahSpawn)).toBeLessThan(4.0);

    // Restore clean defaults
    store.updateSettings({ cameraMode: 'FPS', tppDistance: 3.0, tppHeight: 0.38, tppSmoothness: 1.0 });
  });

  it('renders and animates the local player character in TPP without interfering with remote multiplayer avatars', () => {
    const scene = new THREE.Scene();
    const manager = new RemoteAvatarManager(scene, { autoLoadAssets: false });

    // Spawn a remote peer simultaneously
    manager.syncState('local-uuid-1', [], {
      'remote-peer-2': {
        eventId: 'ev-mp-1',
        player_id: 'remote-peer-2',
        username: 'Nadia',
        avatar_color: '#10b981',
        position: { x: 2, y: PLAYER_EYE_HEIGHT, z: 3 },
        rotation: { yaw: 0, pitch: 0 },
        animation_state: 'idle',
        seated_pc_id: null,
        sent_at: Date.now(),
      },
    });

    // Update local player character in TPP: walk -> jump -> emote -> hide in FPS
    manager.updateLocalAvatar({
      playerId: 'local-uuid-1',
      avatarColor: '#0B66E4',
      visible: true,
      position: { x: 0, y: 0, z: 4 },
      yaw: 0.4,
      animationState: 'walk',
      isAirborne: false,
      verticalVelocity: 0,
      emote: null,
      dtSec: 0.016,
    });

    const group = scene.getObjectByName('remote-player-avatars') as THREE.Group;
    const localObj = group.getObjectByName('local-player-avatar') as THREE.Group;
    const remoteObj = group.getObjectByName('remote-avatar-remote-peer-2') as THREE.Group;
    expect(localObj).toBeDefined();
    expect(localObj.visible).toBe(true);
    expect(remoteObj).toBeDefined();
    expect(remoteObj.visible).toBe(true);

    // Airborne jump pose + emote
    manager.updateLocalAvatar({
      playerId: 'local-uuid-1',
      avatarColor: '#0B66E4',
      visible: true,
      position: { x: 0, y: 0.55, z: 4 },
      yaw: 0.4,
      animationState: 'sprint',
      isAirborne: true,
      verticalVelocity: 3.1,
      emote: null,
      dtSec: 0.016,
    });
    expect(localObj.position.y).toBeCloseTo(0.55, 3);

    // Hiding local character when switching back to FPS does NOT affect remote peer visibility
    manager.updateLocalAvatar({
      playerId: 'local-uuid-1',
      avatarColor: '#0B66E4',
      visible: false,
      position: { x: 0, y: 0, z: 4 },
      yaw: 0.4,
      animationState: 'idle',
      isAirborne: false,
      verticalVelocity: 0,
      emote: null,
      dtSec: 0.016,
    });
    expect(localObj.visible).toBe(false);
    expect(remoteObj.visible).toBe(true);

    manager.dispose();
  });

  it('keeps local character pose steady without sprint wobble across multi-frame running jumps', () => {
    const scene = new THREE.Scene();
    const manager = new RemoteAvatarManager(scene, { autoLoadAssets: false });

    const bodyGroup = () => {
      const group = scene.getObjectByName('remote-player-avatars') as THREE.Group;
      const localObj = group.getObjectByName('local-player-avatar') as THREE.Group;
      return localObj.children[0] as THREE.Group;
    };

    const sampleVelocities = [3.8, 2.2, 0.4, -1.5, -3.4];
    for (let i = 0; i < sampleVelocities.length; i += 1) {
      manager.updateLocalAvatar({
        playerId: 'local-runner',
        avatarColor: '#0B66E4',
        visible: true,
        position: { x: i * 0.08, y: 0.35 + i * 0.06, z: 4 },
        yaw: 0.25,
        animationState: 'sprint',
        isAirborne: true,
        verticalVelocity: sampleVelocities[i],
        airSpeed: 1.0,
        emote: null,
        dtSec: 0.016,
      });

      const body = bodyGroup();
      expect(body.rotation.z).toBeCloseTo(0, 5);
      expect(body.rotation.y).toBeCloseTo(0, 5);
      expect(body.rotation.x).toBeCloseTo(-0.06, 4);
    }

    manager.dispose();
  });

  it('keeps TPP camera uncrushed and wall-clamped inside world-mounted Warmindo Betuah (L1, stairs, L2/WC, and Club)', () => {
    const ctrl = new ThirdPersonCameraController();

    // 1. Entering Betuah L1 facing inward (-X world = -Z local Betuah, yaw = +PI/2): camera stays behind player & below L1 ceiling
    const l1World = betuahToWorld(40, PLAYER_EYE_HEIGHT, 2.0);
    const l1Anchor = new THREE.Vector3(l1World.x, l1World.y, l1World.z);
    ctrl.snap(l1Anchor, Math.PI / 2, -0.06, 'TPP', 3.0);
    const l1Res = ctrl.update({
      anchorPos: l1Anchor,
      yaw: Math.PI / 2,
      pitch: -0.06,
      roll: 0,
      cameraMode: 'TPP',
      tppDistance: 3.0,
      tppHeight: 0.38,
      tppSmoothness: 1.0,
      dtSec: 0.016,
      collision: makeLabCollision({ location: 'BETUAH', playerInLabRoom: false, betuahFloor: 1 }),
    });
    expect(l1Res.effectiveDistance).toBeGreaterThan(2.0);
    expect(l1Res.shouldShowLocalAvatar).toBe(true);
    expect(l1Res.position.y).toBeGreaterThanOrEqual(BETUAH_WORLD_ANCHOR.y + 0.24);
    expect(l1Res.position.y).toBeLessThanOrEqual(BETUAH_WORLD_ANCHOR.y + BETUAH_L1_HEIGHT - 0.2);

    // Standing right beside Betuah L1 West interior wall (bx = 35.15) facing +X local (world -Z, yaw = 0) pulls camera in before wall!
    const nearWallWorld = betuahToWorld(35.15, PLAYER_EYE_HEIGHT, 0.5);
    const nearWallAnchor = new THREE.Vector3(nearWallWorld.x, nearWallWorld.y, nearWallWorld.z);
    ctrl.snap(nearWallAnchor, 0, -0.04, 'TPP', 3.0);
    let wallRes = ctrl.update({
      anchorPos: nearWallAnchor,
      yaw: 0,
      pitch: -0.04,
      roll: 0,
      cameraMode: 'TPP',
      tppDistance: 3.0,
      tppHeight: 0.38,
      tppSmoothness: 1.0,
      dtSec: 0.016,
      collision: makeLabCollision({ location: 'BETUAH', playerInLabRoom: false, betuahFloor: 1 }),
    });
    for (let i = 0; i < 20; i += 1) {
      wallRes = ctrl.update({
        anchorPos: nearWallAnchor,
        yaw: 0,
        pitch: -0.04,
        roll: 0,
        cameraMode: 'TPP',
        tppDistance: 3.0,
        tppHeight: 0.38,
        tppSmoothness: 1.0,
        dtSec: 0.016,
        collision: makeLabCollision({ location: 'BETUAH', playerInLabRoom: false, betuahFloor: 1 }),
      });
    }
    const wallLocal = worldToBetuah(wallRes.position.x, wallRes.position.y, wallRes.position.z);
    expect(wallLocal.x).toBeGreaterThanOrEqual(BETUAH_BOUNDS.minX + 0.15);

    // 2. Climbing L1 -> L2 rear stairwell must NOT crush camera down to L1 ceiling
    const stairWorld = betuahToWorld(42.5, 2.0 + PLAYER_EYE_HEIGHT, -5.2);
    const stairAnchor = new THREE.Vector3(stairWorld.x, stairWorld.y, stairWorld.z);
    ctrl.snap(stairAnchor, Math.PI / 2, -0.05, 'TPP', 2.6);
    const stairRes = ctrl.update({
      anchorPos: stairAnchor,
      yaw: Math.PI / 2,
      pitch: -0.05,
      roll: 0,
      cameraMode: 'TPP',
      tppDistance: 2.6,
      tppHeight: 0.35,
      tppSmoothness: 1.0,
      dtSec: 0.016,
      collision: makeLabCollision({ location: 'BETUAH', playerInLabRoom: false, betuahFloor: 1 }),
    });
    expect(stairRes.position.y).toBeGreaterThan(BETUAH_WORLD_ANCHOR.y + BETUAH_L1_HEIGHT);

    // 3. Betuah L2 dining hall & L2 WC annex: full TPP distance and valid L2 floor/ceiling bounds
    const l2World = betuahToWorld(40, BETUAH_L2_FLOOR_Y + PLAYER_EYE_HEIGHT, -12.0);
    const l2Anchor = new THREE.Vector3(l2World.x, l2World.y, l2World.z);
    ctrl.snap(l2Anchor, Math.PI / 2, -0.05, 'TPP', 3.0);
    const l2Res = ctrl.update({
      anchorPos: l2Anchor,
      yaw: Math.PI / 2,
      pitch: -0.05,
      roll: 0,
      cameraMode: 'TPP',
      tppDistance: 3.0,
      tppHeight: 0.38,
      tppSmoothness: 1.0,
      dtSec: 0.016,
      collision: makeLabCollision({ location: 'BETUAH', playerInLabRoom: false, betuahFloor: 2 }),
    });
    expect(l2Res.effectiveDistance).toBeGreaterThan(2.0);
    expect(l2Res.position.y).toBeGreaterThanOrEqual(BETUAH_WORLD_ANCHOR.y + BETUAH_L2_FLOOR_Y + 0.24);
    expect(l2Res.position.y).toBeLessThanOrEqual(
      BETUAH_WORLD_ANCHOR.y + BETUAH_L2_FLOOR_Y + BETUAH_L2_HEIGHT - 0.2
    );

    // 4. Underground Club: full TPP distance and proper ceiling clamp
    const clubWorld = betuahToWorld(40, PLAYER_EYE_HEIGHT, -12.0);
    const clubAnchor = new THREE.Vector3(clubWorld.x, clubWorld.y, clubWorld.z);
    ctrl.snap(clubAnchor, Math.PI / 2, -0.05, 'TPP', 3.0);
    const clubRes = ctrl.update({
      anchorPos: clubAnchor,
      yaw: Math.PI / 2,
      pitch: -0.05,
      roll: 0,
      cameraMode: 'TPP',
      tppDistance: 3.0,
      tppHeight: 0.38,
      tppSmoothness: 1.0,
      dtSec: 0.016,
      collision: makeLabCollision({
        location: 'BETUAH',
        playerInLabRoom: false,
        betuahFloor: 1,
        betuahInClub: true,
      }),
    });
    expect(clubRes.effectiveDistance).toBeGreaterThan(2.0);
    expect(clubRes.position.y).toBeGreaterThanOrEqual(BETUAH_WORLD_ANCHOR.y + 0.24);
    expect(clubRes.position.y).toBeLessThanOrEqual(
      BETUAH_WORLD_ANCHOR.y + BETUAH_CLUB_BOUNDS.ceilingY - 0.2
    );
  });

  it('uses a tighter boom in enclosed rooms and frames the avatar over the right shoulder', () => {
    const settle = (collision: CameraCollisionContext, anchor: THREE.Vector3) => {
      const ctrl = new ThirdPersonCameraController();
      ctrl.snap(anchor, 0, 0, 'TPP', 3.0);
      let res = ctrl.update({
        anchorPos: anchor, yaw: 0, pitch: 0, roll: 0, cameraMode: 'TPP',
        tppDistance: 3.0, tppHeight: 0.4, tppSmoothness: 1.0, dtSec: 0.016, collision,
      });
      for (let i = 0; i < 240; i += 1) {
        res = ctrl.update({
          anchorPos: anchor, yaw: 0, pitch: 0, roll: 0, cameraMode: 'TPP',
          tppDistance: 3.0, tppHeight: 0.4, tppSmoothness: 1.0, dtSec: 0.016, collision,
        });
      }
      return res.position.clone();
    };

    // Open courtyard far from any wall: full 3.0m boom. yaw = 0 looks down -Z, so "behind" is +Z and "right" is +X.
    const outdoorAnchor = new THREE.Vector3(8.0, 1.18 + PLAYER_EYE_HEIGHT, 46.0);
    const outdoor = settle(makeLabCollision({ playerInLabRoom: false }), outdoorAnchor);
    const outdoorBack = outdoor.z - outdoorAnchor.z;
    expect(outdoorBack).toBeGreaterThan(2.7);
    expect(outdoorBack).toBeLessThanOrEqual(3.0 + 1e-6);
    // Camera sits right of the avatar, so the avatar renders left of the reticle
    expect(outdoor.x - outdoorAnchor.x).toBeGreaterThan(0.3);
    expect(outdoor.x - outdoorAnchor.x).toBeLessThan(0.45);
    // Lens ends up ~0.3m above the eye line at level pitch
    expect(outdoor.y - outdoorAnchor.y).toBeGreaterThan(0.25);
    expect(outdoor.y - outdoorAnchor.y).toBeLessThan(0.45);

    // Lab classroom centre (walls > 2.4m away behind the player): boom eases to 80%
    const labAnchor = new THREE.Vector3(0, SPAWN_POSE.y, 0);
    const indoor = settle(makeLabCollision({ playerInLabRoom: true }), labAnchor);
    expect(indoor.z - labAnchor.z).toBeCloseTo(3.0 * 0.8, 1);
  });

  it('keeps TPP camera strictly inside Betuah Club walls, ceiling & descending stairwell shaft', () => {
    const sampleClubCam = (
      bx: number,
      by: number,
      bz: number,
      yaw: number,
      pitch: number,
      collision: Partial<CameraCollisionContext>
    ) => {
      const ctrl = new ThirdPersonCameraController();
      const w = betuahToWorld(bx, by, bz);
      const anchor = new THREE.Vector3(w.x, w.y, w.z);
      ctrl.snap(anchor, yaw, pitch, 'TPP', 3.0);
      let res = ctrl.update({
        anchorPos: anchor,
        yaw,
        pitch,
        roll: 0,
        cameraMode: 'TPP',
        tppDistance: 3.0,
        tppHeight: 0.4,
        tppSmoothness: 1.0,
        dtSec: 0.016,
        collision: makeLabCollision({ location: 'BETUAH', playerInLabRoom: false, ...collision }),
      });
      for (let i = 0; i < 90; i += 1) {
        res = ctrl.update({
          anchorPos: anchor,
          yaw,
          pitch,
          roll: 0,
          cameraMode: 'TPP',
          tppDistance: 3.0,
          tppHeight: 0.4,
          tppSmoothness: 1.0,
          dtSec: 0.016,
          collision: makeLabCollision({ location: 'BETUAH', playerInLabRoom: false, ...collision }),
        });
      }
      return worldToBetuah(res.position.x, res.position.y, res.position.z);
    };

    // 1. Standing on bottom of lower stairs (inClub = true, bx = 44.95) & looking North-West/South-West must
    //    NOT let camera punch East past ClubEastWallSouth (z > -15.65) or above ClubCeiling (y > 3.08).
    for (const yaw of [-Math.PI / 2, -Math.PI / 3, (-2 * Math.PI) / 3, 0, Math.PI]) {
      const camLocal = sampleClubCam(44.95, 0.95 + PLAYER_EYE_HEIGHT, -16.25, yaw, 0.35, {
        betuahFloor: 1,
        betuahInClub: true,
        betuahClubDoorOpen: true,
      });
      expect(camLocal.y).toBeLessThanOrEqual(3.08 - 0.2);
      if (camLocal.x > BETUAH_CLUB_BOUNDS.maxX - 0.15) {
        expect(camLocal.z).toBeGreaterThanOrEqual(BETUAH_CLUB_STAIR_LOWER_BOUNDS.minZ + 0.18);
        expect(camLocal.z).toBeLessThanOrEqual(BETUAH_CLUB_STAIR_LOWER_BOUNDS.maxZ - 0.18);
      }
    }

    // 2. Standing near ClubSouthWall (-6.62) never pushes camera past visual inner face (-6.38)
    const southCam = sampleClubCam(40.0, PLAYER_EYE_HEIGHT, -6.65, Math.PI / 2, -0.05, {
      betuahFloor: 1,
      betuahInClub: true,
    });
    expect(southCam.z).toBeLessThanOrEqual(BETUAH_CLUB_BOUNDS.maxZ - 0.03 - 0.18);

    // 3. Upper Club Stair (betuahFloor = 2, !betuahInClub) stays enclosed in [minX, maxX] and below L2 floor
    for (const yaw of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
      const upperCam = sampleClubCam(45.9, 2.28 + PLAYER_EYE_HEIGHT, -14.4, yaw, -0.08, {
        betuahFloor: 2,
        betuahInClub: false,
        betuahClubDoorOpen: true,
      });
      expect(upperCam.x).toBeGreaterThanOrEqual(BETUAH_CLUB_STAIR_UPPER_BOUNDS.minX + 0.18);
      expect(upperCam.x).toBeLessThanOrEqual(BETUAH_CLUB_STAIR_UPPER_BOUNDS.maxX - 0.18);
      expect(upperCam.z).toBeGreaterThanOrEqual(BETUAH_CLUB_MID_LANDING_BOUNDS.minZ + 0.18);
      expect(upperCam.z).toBeLessThanOrEqual(BETUAH_CLUB_VESTIBULE_BOUNDS.maxZ - 0.18);
    }

    // 4. Club Mid-Landing (y = 1.24) camera descends cleanly below BETUAH_L2_FLOOR_Y and stays North-East bounded
    const midCam = sampleClubCam(45.9, 1.24 + PLAYER_EYE_HEIGHT, -16.25, -Math.PI / 4, -0.05, {
      betuahFloor: 2,
      betuahInClub: false,
      betuahClubDoorOpen: true,
    });
    expect(midCam.y).toBeLessThan(BETUAH_L2_FLOOR_Y);
    expect(midCam.x).toBeLessThanOrEqual(BETUAH_CLUB_MID_LANDING_BOUNDS.maxX - 0.18);
    expect(midCam.z).toBeGreaterThanOrEqual(BETUAH_CLUB_MID_LANDING_BOUNDS.minZ + 0.18);
  });
});
