import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { useLabStore } from '../store/useLabStore';
import { WORKSTATION_IDS } from '../store/workstationRegistry';
import { buildAcerMonitorInstance, createAcerMonitorResources } from './AcerMonitorModel';
import { createSharedLabTextures } from './proceduralTextures';
import {
  ProjectorBeamSampler,
  extractPaletteFromPixels,
  getStandbyPalette,
} from './projectorBeamSampler';
import { buildLabCourtyard } from './LabCourtyardBuilder';
import { buildLabRoom } from './RoomBuilder';
import {
  buildProjectorEmbedUrl,
  buildYouTubeEmbedUrl,
  parseProjectorMedia,
  parseYouTubeVideoId,
} from './youtubeUtils';
import {
  AISLE_X,
  CEILING_LAMP_POSITIONS,
  COURTYARD_RESTROOM_TERRACE_Y,
  COURTYARD_SOUTH_OFFSET,
  COURTYARD_UPPER_Y,
  COURTYARD_WC_STALLS,
  LAB_COLLIDERS,
  PLAYER_RADIUS,
  POS_SATPAM_PORTAL_POSE,
  SPAWN_POSE,
  WORKSTATION_SLOTS,
  getCourtyardGroundY,
  getWorkstationSlot,
  isInsideLabRoom,
  resolvePlayerMovement,
} from './labLayout';

describe('3D Computer Laboratory Layout, Collision & Acer Monitor Model', () => {
  it('builds a physical Acer monitor with separate screen, bezel, stand, base, rear housing, and ACER logo mesh', () => {
    const res = createAcerMonitorResources();
    const dummyTex = new THREE.Texture();
    const mon = buildAcerMonitorInstance(res, dummyTex);

    expect(mon.monitorGroup.getObjectByName('AcerMonitorScreen')).toBe(mon.screenMesh);
    expect(mon.monitorGroup.getObjectByName('AcerMonitorBezel')).toBeDefined();
    expect(mon.monitorGroup.getObjectByName('AcerMonitorStandNeck')).toBeDefined();
    expect(mon.monitorGroup.getObjectByName('AcerMonitorBase')).toBeDefined();
    expect(mon.monitorGroup.getObjectByName('AcerMonitorRearHousing')).toBeDefined();
    expect(mon.bezelLogoMesh.name).toBe('AcerBezelLogo');
    expect(mon.bezelLogoMesh.userData.brand).toBe('ACER');

    mon.dispose();
    dummyTex.dispose();
    res.dispose();
  });
  it('places 16 distinct workstations in a 4x4 grid with valid spawn clearance', () => {
    expect(WORKSTATION_SLOTS).toHaveLength(16);

    const coords = new Set(WORKSTATION_SLOTS.map((s) => `${s.row},${s.col}`));
    expect(coords.size).toBe(16);

    // Spawn point does not intersect any collider
    const resolved = resolvePlayerMovement(
      SPAWN_POSE.x,
      SPAWN_POSE.z,
      SPAWN_POSE.x,
      SPAWN_POSE.z,
      PLAYER_RADIUS,
      LAB_COLLIDERS
    );
    expect(resolved).toEqual({ x: SPAWN_POSE.x, z: SPAWN_POSE.z });
  });

  it('blocks outer left/right wall corners and rear-right server/cabinet while allowing all 3 wider inner aisles', () => {
    // Try walking straight through south wall
    const southPush = resolvePlayerMovement(0, 6.6, 0, 7.7);
    expect(southPush.z).toBeLessThanOrEqual(7.0);

    // Try walking into PC-01 desk center directly
    const pc1 = getWorkstationSlot('PC-01');
    const outsideDesk = { x: pc1.x, z: pc1.z - 0.9 };
    const deskPush = resolvePlayerMovement(outsideDesk.x, outsideDesk.z, pc1.x, pc1.z);
    expect(deskPush.z).toBe(outsideDesk.z);

    // Outer left (-4.8) and outer right (+4.8) walls have NO side walking space beside desks
    const leftEdgeBlocked = resolvePlayerMovement(-4.8, pc1.z - 0.9, -4.8, pc1.z);
    expect(leftEdgeBlocked.z).toBe(pc1.z - 0.9);
    const rightEdgeBlocked = resolvePlayerMovement(4.8, pc1.z - 0.9, 4.8, pc1.z);
    expect(rightEdgeBlocked.z).toBe(pc1.z - 0.9);

    // Rear-right server rack and wooden cabinet block walking into them
    const serverPush = resolvePlayerMovement(4.65, 6.0, 4.65, 6.8);
    expect(serverPush.z).toBe(6.0);
    const cabinetPush = resolvePlayerMovement(3.4, 6.0, 3.4, 6.9);
    expect(cabinetPush.z).toBe(6.0);

    // Front-right lecturer desk (meja dosen) blocks walking into it
    const lecturerPush = resolvePlayerMovement(3.65, -5.2, 3.65, -6.0);
    expect(lecturerPush.z).toBe(-5.2);

    // All 3 wider inner walkways (between Col0-Col1, Col1-Col2, Col2-Col3) are walkable end-to-end
    expect(AISLE_X).toHaveLength(3);
    for (const ax of AISLE_X) {
      const walk = resolvePlayerMovement(ax, 5.6, ax, -5.2);
      expect(walk).toEqual({ x: ax, z: -5.2 });
    }
  });

  it('animates the 3D analog wall clock hands clockwise in real time', () => {
    const scene = new THREE.Scene();
    const textures = createSharedLabTextures(WORKSTATION_IDS);
    const room = buildLabRoom(scene, textures);

    const clockGroup = room.group.getObjectByName('RealtimeWallClock');
    expect(clockGroup).toBeDefined();

    const hourPivot = clockGroup?.getObjectByName('ClockHourPivot');
    const minutePivot = clockGroup?.getObjectByName('ClockMinutePivot');
    const secondPivot = clockGroup?.getObjectByName('ClockSecondPivot');
    expect(hourPivot).toBeDefined();
    expect(minutePivot).toBeDefined();
    expect(secondPivot).toBeDefined();

    // Test exact 03:00:15.500 -> second hand at 3 o'clock (-PI/2), minute hand at 15.5s, hour hand at 3h15.5s
    room.updateRealtimeClock(new Date(2026, 10, 26, 3, 0, 15, 500));

    expect(secondPivot!.rotation.z).toBeCloseTo(-Math.PI / 2, 4);
    expect(minutePivot!.rotation.z).toBeCloseTo(-(15.5 / 3600) * Math.PI * 2, 4);
    expect(hourPivot!.rotation.z).toBeCloseTo(-((3 + 15.5 / 3600) / 12) * Math.PI * 2, 4);

    room.dispose();
    textures.dispose();
  });

  it('supports drawing marker strokes, erasing, clearing, and restoring notes on the 3D classroom whiteboard', () => {
    const scene = new THREE.Scene();
    const textures = createSharedLabTextures(WORKSTATION_IDS);
    const room = buildLabRoom(scene, textures);

    expect(room.group.getObjectByName('ClassroomWhiteboard')).toBe(room.whiteboardMesh);
    const projector = room.group.getObjectByName('CeilingProjector');
    const beam = room.group.getObjectByName('ProjectorLightBeam');
    expect(projector).toBeDefined();
    expect(beam).toBeDefined();
    expect(room.projectorInteractables.length).toBeGreaterThanOrEqual(2);

    room.setProjectorPowered(false);
    expect(beam!.visible).toBe(false);
    room.setProjectorPowered(true);
    expect(beam!.visible).toBe(true);

    expect(parseYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('not-a-youtube-url')).toBeNull();

    // Kick.com live channel, clip, VOD rejection, and reserved path allowlist checks
    const kickChan = parseProjectorMedia('https://kick.com/xqc');
    expect(kickChan).toEqual({
      ok: true,
      media: { provider: 'kick', kind: 'channel', id: 'xqc', key: 'kick:channel:xqc' },
    });
    expect(buildProjectorEmbedUrl('kick:channel:xqc', true)).toBe(
      'https://player.kick.com/xqc?autoplay=true&muted=true'
    );

    const kickClipQuery = parseProjectorMedia('https://kick.com/xqc?clip=clip_01HXYZ1234');
    expect(kickClipQuery).toEqual({
      ok: true,
      media: {
        provider: 'kick',
        kind: 'clip',
        id: 'clip_01HXYZ1234',
        key: 'kick:clip:clip_01HXYZ1234',
      },
    });
    expect(buildProjectorEmbedUrl('kick:clip:clip_01HXYZ1234', false)).toBe(
      'https://player.kick.com/clips/clip_01HXYZ1234?autoplay=true&muted=false'
    );

    expect(parseProjectorMedia('https://kick.com/xqc/clips/clip_01ABC999')).toEqual({
      ok: true,
      media: {
        provider: 'kick',
        kind: 'clip',
        id: 'clip_01ABC999',
        key: 'kick:clip:clip_01ABC999',
      },
    });
    expect(parseProjectorMedia('https://kick.com/xqc/videos/550e8400-e29b')).toEqual({
      ok: false,
      reason: 'KICK_VOD_UNSUPPORTED',
    });
    expect(parseProjectorMedia('https://kick.com/browse')).toEqual({
      ok: false,
      reason: 'INVALID_URL',
    });

    const embedDefault = buildYouTubeEmbedUrl('dQw4w9WgXcQ', true, 1);
    expect(embedDefault).toContain('autoplay=1');
    expect(embedDefault).toContain('mute=1');
    expect(embedDefault).toContain('enablejsapi=1');
    expect(embedDefault).toContain('playsinline=1');
    expect(embedDefault).toContain('iv_load_policy=3');
    expect(embedDefault).not.toContain('start=');

    const embedSeek = buildYouTubeEmbedUrl('dQw4w9WgXcQ', false, 45);
    expect(embedSeek).toContain('mute=0');
    expect(embedSeek).toContain('start=45');

    expect(room.whiteboard.texture.generateMipmaps).toBe(false);
    expect(room.whiteboard.texture.minFilter).toBe(THREE.LinearFilter);
    expect(room.whiteboard.hasDefaultNotes).toBe(true);
    expect(room.whiteboard.strokeCount).toBe(0);

    room.whiteboard.drawStroke(0.2, 0.4, 0.5, 0.6, 'MARKER', '#1d4ed8', 7);
    expect(room.whiteboard.strokeCount).toBe(1);

    room.whiteboard.drawPolyline([0.1, 0.2, 0.3, 0.4, 0.5, 0.6], 'MARKER', '#1d4ed8', 7, false);
    expect(room.whiteboard.strokeCount).toBe(2);
    room.whiteboard.flushTexture();

    room.whiteboard.drawStroke(0.2, 0.4, 0.5, 0.6, 'ERASER', '#1d4ed8', 7);
    expect(room.whiteboard.strokeCount).toBe(3);

    room.whiteboard.clearAll();
    expect(room.whiteboard.hasDefaultNotes).toBe(false);
    expect(room.whiteboard.strokeCount).toBe(0);

    room.whiteboard.resetDefaultNotes();
    expect(room.whiteboard.hasDefaultNotes).toBe(true);

    room.dispose();
    textures.dispose();
  });

  it('extracts video-synced RGB zones for the projector beam and drives volumetric shader uniforms', () => {
    // Construct a 6x5 RGBA buffer: top/bottom rows are black letterbox bars, middle has Red | Green | Blue
    const w = 6;
    const h = 5;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const idx = (y * w + x) * 4;
        rgba[idx + 3] = 255;
        if (y === 0 || y === h - 1) continue; // black letterbox bar should be skipped
        if (x < 2) {
          rgba[idx] = 240;
          rgba[idx + 1] = 20;
          rgba[idx + 2] = 20;
        } else if (x < 4) {
          rgba[idx] = 20;
          rgba[idx + 1] = 240;
          rgba[idx + 2] = 20;
        } else {
          rgba[idx] = 20;
          rgba[idx + 1] = 30;
          rgba[idx + 2] = 245;
        }
      }
    }

    const palette = extractPaletteFromPixels(rgba, w, h);
    expect(palette.left[0]).toBeGreaterThan(palette.left[1]);
    expect(palette.center[1]).toBeGreaterThan(palette.center[0]);
    expect(palette.right[2]).toBeGreaterThan(palette.right[1]);

    const sampler = new ProjectorBeamSampler();
    const standby = getStandbyPalette();
    // Powered-on idle InFocus projector must project vivid blue, not white
    expect(standby.center[2]).toBeGreaterThan(0.9);
    expect(standby.center[0]).toBeLessThan(0.2);
    expect(standby.center[2]).toBeGreaterThan(standby.center[1] * 2);
    sampler.setVideoId(null);
    const idleSample = sampler.sampleAt(1000, false);
    expect(idleSample.centerColor.b).toBeCloseTo(standby.center[2], 1);
    expect(idleSample.centerColor.r).toBeLessThan(0.2);

    sampler.setVideoId('dQw4w9WgXcQ');
    let activeSample = sampler.sampleAt(2000, true);
    for (let i = 0; i < 20; i += 1) {
      activeSample = sampler.sampleAt(2000 + i * 50, true);
    }
    const spread =
      Math.abs(activeSample.leftColor.r - activeSample.rightColor.r) +
      Math.abs(activeSample.leftColor.g - activeSample.rightColor.g) +
      Math.abs(activeSample.leftColor.b - activeSample.rightColor.b);
    expect(spread).toBeGreaterThan(0.05);

    const scene = new THREE.Scene();
    const textures = createSharedLabTextures(WORKSTATION_IDS);
    const room = buildLabRoom(scene, textures);
    const beam = room.group.getObjectByName('ProjectorLightBeam') as THREE.Mesh;
    const mat = beam.material as THREE.ShaderMaterial;

    room.updateProjectorBeam({
      poweredOn: true,
      hasVideo: true,
      brightness: 0.95,
      leftColor: new THREE.Color(1, 0.2, 0.2),
      centerColor: new THREE.Color(0.2, 1, 0.2),
      rightColor: new THREE.Color(0.2, 0.3, 1),
      dominantColor: new THREE.Color(0.8, 0.6, 0.9),
      pulseIntensity: 1.0,
      timeSec: 3.5,
    });

    expect(beam.visible).toBe(true);
    expect(mat.uniforms.uHasVideo.value).toBe(1.0);
    expect(mat.uniforms.uColorLeft.value.r).toBeCloseTo(1, 3);
    expect(mat.uniforms.uColorRight.value.b).toBeCloseTo(1, 3);
    expect(mat.uniforms.uOpacity.value).toBeGreaterThan(0.12);

    room.updateProjectorBeam({
      poweredOn: false,
      hasVideo: true,
      brightness: 0.95,
      leftColor: activeSample.leftColor,
      centerColor: activeSample.centerColor,
      rightColor: activeSample.rightColor,
      dominantColor: activeSample.dominantColor,
      pulseIntensity: 1.0,
      timeSec: 4.0,
    });
    expect(beam.visible).toBe(false);
    expect(mat.uniforms.uOpacity.value).toBe(0);

    sampler.dispose();
    room.dispose();
    textures.dispose();
  });

  it('places 4 ceiling lamps at the 4 room corners and toggles lighting via the 3D wall light switches', () => {
    expect(CEILING_LAMP_POSITIONS).toHaveLength(4);
    expect(CEILING_LAMP_POSITIONS.filter(([x, z]) => x < 0 && z < 0)).toHaveLength(1);
    expect(CEILING_LAMP_POSITIONS.filter(([x, z]) => x > 0 && z < 0)).toHaveLength(1);
    expect(CEILING_LAMP_POSITIONS.filter(([x, z]) => x < 0 && z > 0)).toHaveLength(1);
    expect(CEILING_LAMP_POSITIONS.filter(([x, z]) => x > 0 && z > 0)).toHaveLength(1);

    const scene = new THREE.Scene();
    const textures = createSharedLabTextures(WORKSTATION_IDS);
    const room = buildLabRoom(scene, textures);

    const housings = room.group.getObjectByName('CeilingLampHousings') as THREE.InstancedMesh;
    const diffusers = room.group.getObjectByName('CeilingLampDiffusers') as THREE.InstancedMesh;
    const halos = room.group.getObjectByName('CeilingLampHalos') as THREE.InstancedMesh;
    expect(housings.count).toBe(4);
    expect(diffusers.count).toBe(4);
    expect(halos.count).toBe(4);

    const frontSwitch = room.group.getObjectByName('FrontWallLightSwitch');
    const rearSwitch = room.group.getObjectByName('RearDoorLightSwitch');
    expect(frontSwitch).toBeDefined();
    expect(rearSwitch).toBeDefined();
    expect(room.lightSwitchInteractables.length).toBeGreaterThanOrEqual(2);

    const cornerLights = CEILING_LAMP_POSITIONS.map(
      (_, i) => room.group.getObjectByName(`CeilingLampLight-${i}`) as THREE.PointLight
    );
    const frontRocker = frontSwitch!.getObjectByName('LightSwitchRockerPivot')!;
    const rearRocker = rearSwitch!.getObjectByName('LightSwitchRockerPivot')!;
    const diffuserMat = diffusers.material as THREE.MeshStandardMaterial;

    expect(cornerLights.every((l) => l.intensity > 0)).toBe(true);
    expect(halos.visible).toBe(true);
    expect(diffuserMat.emissiveIntensity).toBeGreaterThan(0);

    room.setCeilingLightsOn(false);
    expect(cornerLights.every((l) => l.intensity === 0)).toBe(true);
    expect(halos.visible).toBe(false);
    expect(diffuserMat.emissiveIntensity).toBe(0);
    expect(frontRocker.rotation.x).toBeCloseTo(0.22, 4);
    expect(rearRocker.rotation.x).toBeCloseTo(0.22, 4);

    room.setCeilingLightsOn(true);
    expect(cornerLights.every((l) => l.intensity > 0)).toBe(true);
    expect(halos.visible).toBe(true);
    expect(diffuserMat.emissiveIntensity).toBeGreaterThan(0);
    expect(frontRocker.rotation.x).toBeCloseTo(-0.22, 4);
    expect(rearRocker.rotation.x).toBeCloseTo(-0.22, 4);

    room.dispose();
    textures.dispose();
  });

  it('supports opening glass door into corridor and animating all 6 interactive lab fixtures cleanly', () => {
    // Glass door closed blocks stepping through doorway z = 7.4; door open allows stepping into corridor
    const blockedDoor = resolvePlayerMovement(-3.75, 6.8, -3.75, 7.6, PLAYER_RADIUS, LAB_COLLIDERS, false);
    expect(blockedDoor.z).toBe(6.8);

    const openDoorWalk = resolvePlayerMovement(-3.75, 6.8, -3.75, 7.6, PLAYER_RADIUS, LAB_COLLIDERS, true);
    expect(openDoorWalk.z).toBe(7.6);

    const scene = new THREE.Scene();
    const textures = createSharedLabTextures(WORKSTATION_IDS);
    const room = buildLabRoom(scene, textures);

    expect(room.group.getObjectByName('ExteriorCorridor')).toBeDefined();
    expect(room.group.getObjectByName('GlassDoorLeafPivot')).toBeDefined();
    expect(room.group.getObjectByName('WallMcbPanel')).toBeDefined();
    expect(room.group.getObjectByName('McbMainLeverPivot')).toBeDefined();
    expect(room.group.getObjectByName('ServerRackDoorPivot')).toBeDefined();
    expect(room.group.getObjectByName('ServerRouterLeverPivot')).toBeDefined();
    expect(room.group.getObjectByName('CabinetLeftDoorPivot')).toBeDefined();
    expect(room.group.getObjectByName('CabinetRightDoorPivot')).toBeDefined();
    expect(room.group.getObjectByName('AcWallControlPanel')).toBeDefined();

    const routerHitbox = room.roomInteractables.find(
      (obj) => obj.userData?.part === 'SERVER_ROUTER_SWITCH'
    );
    const usbItemHitbox = room.roomInteractables.find(
      (obj) => obj.userData?.part === 'CABINET_ITEM_USB'
    );
    expect(routerHitbox).toBeDefined();
    expect(usbItemHitbox).toBeDefined();
    expect(routerHitbox!.userData.active).toBe(false);
    expect(usbItemHitbox!.userData.active).toBe(false);

    // Open server rack & cabinet doors, take SPARE_USB, and cut main power via MCB
    room.updateRoomState(
      {
        mainPowerOn: false,
        ceilingLightsOn: true,
        acPoweredOn: true,
        acTemperature: 18,
        acSwingOn: true,
        glassDoorOpen: true,
        glassDoorLocked: false,
        serverRackDoorOpen: true,
        labNetworkOnline: false,
        cabinetDoorOpen: true,
        cabinetItemsTaken: {
          SPARE_USB: true,
          SCREWDRIVER: false,
          MARKER: false,
          LAN_CABLE: false,
        },
      },
      0.5,
      1000
    );

    const doorPivot = room.group.getObjectByName('GlassDoorLeafPivot')!;
    const rackDoorPivot = room.group.getObjectByName('ServerRackDoorPivot')!;
    const cabLeft = room.group.getObjectByName('CabinetLeftDoorPivot')!;
    const usbItemGroup = room.group.getObjectByName('CabinetItem-SPARE_USB')!;
    const cableItemGroup = room.group.getObjectByName('CabinetItem-LAN_CABLE')!;
    const cableHitbox = room.roomInteractables.find(
      (obj) => obj.userData?.part === 'CABINET_ITEM_CABLE'
    );
    const acHolderHitbox = room.roomInteractables.find(
      (obj) => obj.userData?.part === 'AC_REMOTE_HOLDER'
    );
    const wallAcRemote = room.group.getObjectByName('AcRemoteModel')!;
    const rackLedField = room.group.getObjectByName('ServerRackLedField')!;
    const rackPatchCables = room.group.getObjectByName('ServerRackPatchCables')!;
    const rackInteriorLight = room.group.getObjectByName('RackInteriorLight')!;

    expect(doorPivot.rotation.y).toBeLessThan(-0.5);
    expect(rackDoorPivot.rotation.y).toBeLessThan(-0.5);
    expect(cabLeft.rotation.y).toBeGreaterThan(0.5);
    expect(routerHitbox!.userData.active).toBe(true);
    expect(usbItemGroup.visible).toBe(false);
    expect(usbItemHitbox!.userData.active).toBe(false);
    expect(cableItemGroup.visible).toBe(true);
    expect(cableHitbox!.userData.active).toBe(true);
    expect(acHolderHitbox).toBeDefined();
    expect(wallAcRemote.visible).toBe(true);
    expect(rackLedField).toBeDefined();
    expect(rackPatchCables).toBeDefined();
    expect(rackInteriorLight).toBeDefined();

    room.updateRoomState(
      {
        mainPowerOn: true,
        ceilingLightsOn: true,
        acPoweredOn: true,
        acTemperature: 19,
        acSwingOn: true,
        glassDoorOpen: true,
        glassDoorLocked: false,
        serverRackDoorOpen: true,
        labNetworkOnline: true,
        cabinetDoorOpen: true,
        cabinetItemsTaken: {
          SPARE_USB: true,
          MARKER: false,
          SCREWDRIVER: false,
          LAN_CABLE: false,
        },
        heldAcRemote: true,
      },
      0.5,
      2000
    );
    expect(wallAcRemote.visible).toBe(false);

    room.dispose();
    textures.dispose();
  });

  it('allows exploring the expansive UNIKOM campus courtyard outside the Lab and enforces outdoor colliders even when the door is closed', () => {
    // Stepping out through the open glass door into veranda -> courtyard -> Pos Satpam -> East hex walkway
    const outVeranda = resolvePlayerMovement(-3.75, 6.8, -3.75, 8.6, PLAYER_RADIUS, LAB_COLLIDERS, true);
    expect(outVeranda.z).toBe(8.6);

    const centerCourtyard = resolvePlayerMovement(-3.75, 8.6, -2.5, 13.0, PLAYER_RADIUS, LAB_COLLIDERS, true);
    expect(centerCourtyard).toEqual({ x: -2.5, z: 13.0 });

    const S = COURTYARD_SOUTH_OFFSET;
    const nearSatpamPortal = resolvePlayerMovement(
      POS_SATPAM_PORTAL_POSE.x,
      21.5 + S,
      POS_SATPAM_PORTAL_POSE.x,
      POS_SATPAM_PORTAL_POSE.z,
      PLAYER_RADIUS,
      LAB_COLLIDERS,
      true
    );
    expect(nearSatpamPortal).toEqual({ x: POS_SATPAM_PORTAL_POSE.x, z: POS_SATPAM_PORTAL_POSE.z });

    const eastHexWalkway = resolvePlayerMovement(12.2, 22.0 + S, 13.5, 22.8 + S, PLAYER_RADIUS, LAB_COLLIDERS, true);
    expect(eastHexWalkway).toEqual({ x: 13.5, z: 22.8 + S });

    // Walk smoothly into the expanded South-East hex conblock plaza and South-West car parking lot
    const southEastPlaza = resolvePlayerMovement(4.0, 27.4 + S, 4.0, 31.0 + S, PLAYER_RADIUS, LAB_COLLIDERS, true);
    expect(southEastPlaza).toEqual({ x: 4.0, z: 31.0 + S });

    // Vertical South retaining wall blocks walking straight through from lower motorcycle yard onto upper plaza
    const blockedSouthStep = resolvePlayerMovement(0, 25.8 + S, 0, 26.5 + S, PLAYER_RADIUS, LAB_COLLIDERS, true);
    expect(blockedSouthStep.z).toBe(25.8 + S);

    const southWestCarLot = resolvePlayerMovement(-9.0, 32.0 + S, -14.0, 32.0 + S, PLAYER_RADIUS, LAB_COLLIDERS, true);
    expect(southWestCarLot).toEqual({ x: -14.0, z: 32.0 + S });

    const farWestCarLot = resolvePlayerMovement(-14.0, 32.0 + S, -22.0, 32.0 + S, PLAYER_RADIUS, LAB_COLLIDERS, true);
    expect(farWestCarLot).toEqual({ x: -22.0, z: 32.0 + S });

    // Outdoor obstacles stay solid even if glassDoorOpen === false (player closed door behind them)
    const blockedSatpam = resolvePlayerMovement(-11.8, 21.0 + S, -14.2, 21.0 + S, PLAYER_RADIUS, LAB_COLLIDERS, false);
    expect(blockedSatpam.x).toBe(-11.8);

    const blockedBench = resolvePlayerMovement(-4.2, 13.8 + S, -4.2, 15.6 + S, PLAYER_RADIUS, LAB_COLLIDERS, false);
    expect(blockedBench.z).toBe(13.8 + S);

    const blockedBanyan = resolvePlayerMovement(10.5, 16.6 + S, 12.6, 16.6 + S, PLAYER_RADIUS, LAB_COLLIDERS, false);
    expect(blockedBanyan.x).toBe(10.5);

    const blockedEastDivider = resolvePlayerMovement(14.5, 21.0 + S, 16.2, 21.0 + S, PLAYER_RADIUS, LAB_COLLIDERS, false);
    expect(blockedEastDivider.x).toBe(14.5);

    const blockedBlackAccord = resolvePlayerMovement(-16.8, 32.0 + S, -16.8, 28.4 + S, PLAYER_RADIUS, LAB_COLLIDERS, false);
    expect(blockedBlackAccord.z).toBe(32.0 + S);

    const blockedYellowHatch = resolvePlayerMovement(-13.6, 32.5 + S, -13.6, 36.2 + S, PLAYER_RADIUS, LAB_COLLIDERS, false);
    expect(blockedYellowHatch.z).toBe(32.5 + S);

    const blockedTealAtoz = resolvePlayerMovement(3.6, 33.0 + S, 3.6, 36.4 + S, PLAYER_RADIUS, LAB_COLLIDERS, false);
    expect(blockedTealAtoz.z).toBe(33.0 + S);

    const blockedMossyHero = resolvePlayerMovement(8.5, 31.8 + S, 8.5, 34.2 + S, PLAYER_RADIUS, LAB_COLLIDERS, false);
    expect(blockedMossyHero.z).toBe(31.8 + S);

    const blockedSeBench = resolvePlayerMovement(12.2, 26.2 + S, 12.2, 28.4 + S, PLAYER_RADIUS, LAB_COLLIDERS, false);
    expect(blockedSeBench.z).toBe(26.2 + S);

    const blockedSouthWall = resolvePlayerMovement(0, 37.8 + S, 0, 39.2 + S, PLAYER_RADIUS, LAB_COLLIDERS, false);
    expect(blockedSouthWall.z).toBe(37.8 + S);

    // Build and verify all realistic courtyard landmarks, cars, restroom wing, relocated portal, quality scaling, and clean disposal
    const scene = new THREE.Scene();
    const courtyard = buildLabCourtyard(scene, { loadExternalModels: false });

    expect(courtyard.group.getObjectByName('LabExteriorShell')).toBeDefined();
    expect(courtyard.group.getObjectByName('PosSatpamBuilding')).toBeDefined();
    expect(courtyard.group.getObjectByName('OldTerracottaBuilding')).toBeDefined();
    expect(courtyard.group.getObjectByName('UnikomSkylineTower')).toBeDefined();
    expect(courtyard.group.getObjectByName('UnikomTwoStoryBuilding')).toBeDefined();
    expect(courtyard.group.getObjectByName('UnikomTwoStoryBuilding')!.position.y).toBeCloseTo(
      COURTYARD_UPPER_Y,
      3
    );
    expect(courtyard.group.getObjectByName('CourtyardTanjakanRamp')).toBeDefined();
    expect(courtyard.group.getObjectByName('UnikomRestroomWing')).toBeDefined();

    // Verify continuous two-level courtyard elevation (Lower Lab yard = 0 -> vertical South wall step -> East Tanjakan ramp -> Upper Plaza = 1.18m)
    expect(getCourtyardGroundY(-3.75, 8.6)).toBe(0);
    expect(getCourtyardGroundY(0, 18.0)).toBe(0); // Spacious flat setback in front of Lab
    expect(getCourtyardGroundY(POS_SATPAM_PORTAL_POSE.x, POS_SATPAM_PORTAL_POSE.z)).toBe(0);
    expect(getCourtyardGroundY(0, 25.0 + S)).toBe(0); // Flat lower motorcycle yard right in front of vertical South wall
    expect(getCourtyardGroundY(0, 26.8 + S)).toBeCloseTo(COURTYARD_UPPER_Y, 3); // Immediate 90-degree step up to Upper Plaza
    expect(getCourtyardGroundY(11.0, 21.0 + S)).toBeCloseTo(COURTYARD_UPPER_Y * 0.5, 2); // Smooth East Tanjakan ramp
    expect(getCourtyardGroundY(14.5, 22.0 + S)).toBeCloseTo(COURTYARD_UPPER_Y, 3);
    expect(getCourtyardGroundY(-14.0, 32.0 + S)).toBeCloseTo(COURTYARD_UPPER_Y, 3);
    expect(getCourtyardGroundY(4.0, 31.0 + S)).toBeCloseTo(COURTYARD_UPPER_Y, 3);
    expect(courtyard.group.getObjectByName('SouthTallConcreteWall')).toBeDefined();
    expect(courtyard.group.getObjectByName('CoveredParkingShelter')).toBeDefined();
    expect(courtyard.group.getObjectByName('CarParkingLot')).toBeDefined();
    expect(courtyard.group.getObjectByName('CourtyardBanyanTree')).toBeDefined();
    expect(courtyard.group.getObjectByName('CourtyardPalmTrunks')).toBeDefined();
    expect(courtyard.group.getObjectByName('CourtyardBenches')).toBeDefined();
    expect(courtyard.group.getObjectByName('CourtyardMotorcycles')).toBeDefined();
    expect(courtyard.group.getObjectByName('LabBetuahDoorPortal')).toBeDefined();

    const portalHitbox = courtyard.interactables.find(
      (obj) => obj.userData?.part === 'LAB_EXIT_PORTAL'
    );
    expect(portalHitbox).toBeDefined();
    expect(portalHitbox!.name).toBe('LabExitPortalHitbox');

    courtyard.applyQuality('LOW');
    courtyard.applyQuality('MEDIUM');
    courtyard.applyQuality('HIGH');
    courtyard.update(0.016, 1500, 1, true);
    courtyard.update(0.016, 2000, 0, false);
    courtyard.dispose();
  });

  it('disables Papan Tulis and Denah PC whenever the player leaves the Lab room or enters Betuah', () => {
    expect(isInsideLabRoom(SPAWN_POSE.x, SPAWN_POSE.z)).toBe(true);
    expect(isInsideLabRoom(-3.75, 8.6)).toBe(false);
    expect(isInsideLabRoom(POS_SATPAM_PORTAL_POSE.x, POS_SATPAM_PORTAL_POSE.z)).toBe(false);

    useLabStore.getState().resetLabSession();
    useLabStore.getState().startRoaming();
    expect(useLabStore.getState().playerInLabRoom).toBe(true);

    // Allowed inside Lab room
    useLabStore.getState().setLocatorOpen(true);
    expect(useLabStore.getState().locatorOpen).toBe(true);

    // Stepping outside Lab room into UNIKOM courtyard auto-closes Denah PC & blocks Whiteboard/Denah PC
    useLabStore.getState().setPlayerInLabRoom(false);
    expect(useLabStore.getState().locatorOpen).toBe(false);
    useLabStore.getState().setLocatorOpen(true);
    expect(useLabStore.getState().locatorOpen).toBe(false);
    useLabStore.getState().focusWhiteboard();
    expect(useLabStore.getState().whiteboardFocused).toBe(false);

    // Also blocked in Betuah
    useLabStore.getState().teleportToLocation('BETUAH');
    expect(useLabStore.getState().playerInLabRoom).toBe(false);
    useLabStore.getState().setLocatorOpen(true);
    expect(useLabStore.getState().locatorOpen).toBe(false);
    useLabStore.getState().focusWhiteboard();
    expect(useLabStore.getState().whiteboardFocused).toBe(false);

    useLabStore.getState().resetLabSession();
  });

  it('builds 4 interactive UNIKOM Courtyard WC stalls with hinged open/close doors and dynamic stall collision', () => {
    const S = COURTYARD_SOUTH_OFFSET;
    // Player can walk through breezeway (z=27.2+S) onto the Restroom Wing walkway (x=18.8)
    const breezeway = resolvePlayerMovement(14.5, 27.2 + S, 18.8, 27.2 + S, PLAYER_RADIUS, LAB_COLLIDERS, true);
    expect(breezeway).toEqual({ x: 18.8, z: 27.2 + S });

    const wc0Z = COURTYARD_WC_STALLS[0].doorZ;
    const frontOfWc0 = resolvePlayerMovement(18.8, 27.2 + S, 18.8, wc0Z, PLAYER_RADIUS, LAB_COLLIDERS, true);
    expect(frontOfWc0).toEqual({ x: 18.8, z: wc0Z });
    expect(getCourtyardGroundY(18.8, wc0Z)).toBeCloseTo(COURTYARD_RESTROOM_TERRACE_Y, 3);

    // Closed WC door blocks walking through the doorway threshold (x = 20.18)
    const blockedClosed = resolvePlayerMovement(
      19.5,
      wc0Z,
      20.2,
      wc0Z,
      PLAYER_RADIUS,
      LAB_COLLIDERS,
      true,
      [false, false, false, false]
    );
    expect(blockedClosed.x).toBe(19.5);

    // Opening WC Pria 1 lets player walk straight through the doorway & inside the WC stall, while back wall remains solid
    const throughDoorWc0 = resolvePlayerMovement(
      19.5,
      wc0Z,
      20.2,
      wc0Z,
      PLAYER_RADIUS,
      LAB_COLLIDERS,
      true,
      [true, false, false, false]
    );
    expect(throughDoorWc0.x).toBe(20.2);
    const insideWc0 = resolvePlayerMovement(
      20.2,
      wc0Z,
      21.4,
      wc0Z,
      PLAYER_RADIUS,
      LAB_COLLIDERS,
      true,
      [true, false, false, false]
    );
    expect(insideWc0.x).toBe(21.4);
    expect(getCourtyardGroundY(21.4, wc0Z)).toBeCloseTo(COURTYARD_RESTROOM_TERRACE_Y, 3);

    const blockedBackWall = resolvePlayerMovement(
      21.4,
      wc0Z,
      23.2,
      wc0Z,
      PLAYER_RADIUS,
      LAB_COLLIDERS,
      true,
      [true, false, false, false]
    );
    expect(blockedBackWall.x).toBe(21.4);

    // Verify all 4 door pivots, hitboxes, interiors, and smooth hinge swing animation
    const scene = new THREE.Scene();
    const courtyard = buildLabCourtyard(scene, { loadExternalModels: false });
    expect(COURTYARD_WC_STALLS).toHaveLength(4);
    for (let i = 0; i < 4; i += 1) {
      expect(courtyard.group.getObjectByName(`CourtyardWcDoorPivot-${i}`)).toBeDefined();
      expect(courtyard.group.getObjectByName(`CourtyardWcInterior-${i}`)).toBeDefined();
      expect(
        courtyard.interactables.find((o) => o.userData?.part === `COURTYARD_WC_DOOR_${i}`)
      ).toBeDefined();
    }

    const pivot0 = courtyard.group.getObjectByName('CourtyardWcDoorPivot-0')!;
    const pivot1 = courtyard.group.getObjectByName('CourtyardWcDoorPivot-1')!;
    for (let step = 0; step < 30; step += 1) {
      courtyard.update(0.05, step * 50, 1, true, [true, false, false, true]);
    }
    expect(pivot0.rotation.y).toBeGreaterThan(1.4);
    expect(pivot1.rotation.y).toBeCloseTo(0, 2);

    // Store toggle + remote sync
    useLabStore.getState().resetLabSession();
    useLabStore.getState().toggleCourtyardWcDoor(2);
    expect(useLabStore.getState().courtyardWcDoorsOpen).toEqual([false, false, true, false]);
    useLabStore.getState().applyRemoteRoomEnvironment({
      courtyardWcDoorsOpen: [true, true, false, false],
    });
    expect(useLabStore.getState().courtyardWcDoorsOpen).toEqual([true, true, false, false]);
    useLabStore.getState().resetLabSession();

    courtyard.dispose();
  });
});
