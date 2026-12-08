import * as THREE from 'three';
import type { InteractablePart } from '../store/useLabStore';
import type { SharedLabTextures } from './proceduralTextures';
import type { RoomAnimationState } from './RoomBuilder';

export interface ServerRackHandle {
  group: THREE.Group;
  interiorLight: THREE.PointLight;
  update: (state: RoomAnimationState, dtSec: number, nowMs: number) => void;
  dispose: () => void;
}

export interface BuildRealisticServerRackOptions {
  rackX: number;
  rackZ: number;
  textures: SharedLabTextures;
  sharedHitboxMat: THREE.MeshBasicMaterial;
  registerInteractable: (obj: THREE.Object3D, part: InteractablePart, active?: boolean) => void;
}

type RackLedKind = 'PORT' | 'UPLINK' | 'HDD' | 'SYS' | 'ALARM' | 'UPS_BAT' | 'PDU';

interface RackLedEntry {
  pos: [number, number, number];
  kind: RackLedKind;
  phase: number;
  portId?: string;
}

function createRackPlaqueTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 64);
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 504, 56);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 26px "Consolas", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIKOM CORE · RACK-01 (42U)', 256, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createDeviceOledTexture(line1: string, line2: string): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 64;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  ctx.fillStyle = '#061529';
  ctx.fillRect(0, 0, 160, 64);
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 156, 60);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px "Consolas", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, 80, 22);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '15px "Consolas", monospace';
  ctx.fillText(line2, 80, 46);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function deterministicHash(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Builds an enterprise-grade 42U server cabinet with smoked tempered glass door,
 * brushed 19-inch mounting rails, 24-port patch panel, curved Cat6 patch cables,
 * 24-port Core Switch with interactive router breaker, hot-swap servers, PDU,
 * Smart-UPS LCD, and instanced live activity LEDs (inspired by MIT csiber/rackscape).
 */
export function buildRealisticServerRack({
  rackX,
  rackZ,
  textures,
  sharedHitboxMat,
  registerInteractable,
}: BuildRealisticServerRackOptions): ServerRackHandle {
  const group = new THREE.Group();
  group.name = 'RearRightServerRack';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const disposablesTextures: Array<THREE.CanvasTexture | null> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Enterprise steel, brushed aluminum, chrome, and smoked glass materials
  const rackSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.42, metalness: 0.55 })
  );
  const railMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.8 })
  );
  const bayInteriorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x11141a, roughness: 0.72, metalness: 0.2 })
  );
  const switchBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262c38, roughness: 0.36, metalness: 0.65 })
  );
  const serverFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.caseMesh,
      color: 0x2d3340,
      roughness: 0.46,
      metalness: 0.48,
    })
  );
  const caddyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.52, metalness: 0.35 })
  );
  const portDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.65, metalness: 0.2 })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.22, metalness: 0.85 })
  );
  const tealTabMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35, metalness: 0.15 })
  );
  const doorMeshMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.caseMesh,
      color: 0x1b2029,
      roughness: 0.52,
      metalness: 0.42,
    })
  );
  const temperedGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.3,
      roughness: 0.08,
      metalness: 0.22,
    })
  );

  // Outer 42U Enclosure + 4 leveling feet + top exhaust vents + vertical conduit riser
  const footGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.04, 12));
  [
    [-0.33, -0.33],
    [0.33, -0.33],
    [-0.33, 0.33],
    [0.33, 0.33],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, railMat);
    foot.position.set(rackX + fx, 0.02, rackZ + fz);
    group.add(foot);
  });

  const sideGeo = trackGeo(new THREE.BoxGeometry(0.045, 1.98, 0.78));
  const leftSide = new THREE.Mesh(sideGeo, rackSteelMat);
  leftSide.position.set(rackX - 0.368, 1.03, rackZ);
  leftSide.castShadow = true;
  const rightSide = new THREE.Mesh(sideGeo, rackSteelMat);
  rightSide.position.set(rackX + 0.368, 1.03, rackZ);
  rightSide.castShadow = true;

  const backPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 1.98, 0.045)), rackSteelMat);
  backPanel.position.set(rackX, 1.03, rackZ + 0.368);
  const topRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.06, 0.78)), rackSteelMat);
  topRoof.position.set(rackX, 1.99, rackZ);
  const basePlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.06, 0.78)), rackSteelMat);
  basePlinth.position.set(rackX, 0.07, rackZ);
  const innerChamber = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.66, 1.84, 0.04)),
    bayInteriorMat
  );
  innerChamber.position.set(rackX, 1.03, rackZ + 0.25);

  // Two top exhaust fan rings
  const fanRingGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.012, 8, 20));
  [-0.16, 0.16].forEach((ox) => {
    const ring = new THREE.Mesh(fanRingGeo, portDarkMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(rackX + ox, 2.022, rackZ);
    group.add(ring);
  });

  // Left & Right 19-inch steel mounting rails
  const mountRailGeo = trackGeo(new THREE.BoxGeometry(0.032, 1.84, 0.025));
  const leftRail = new THREE.Mesh(mountRailGeo, railMat);
  leftRail.position.set(rackX - 0.315, 1.03, rackZ - 0.33);
  const rightRail = new THREE.Mesh(mountRailGeo, railMat);
  rightRail.position.set(rackX + 0.315, 1.03, rackZ - 0.33);

  // Vertical cable conduit riser to ceiling
  const riser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.16, 0.14)), rackSteelMat);
  riser.position.set(rackX + 0.24, 2.6, rackZ + 0.26);

  // Cool white interior LED strip light so hardware reads clearly through tempered glass & open door
  const rackInteriorLight = new THREE.PointLight(0xe0f2fe, 0.8, 3.2, 1.5);
  rackInteriorLight.name = 'RackInteriorLight';
  rackInteriorLight.position.set(rackX, 1.88, rackZ - 0.24);

  group.add(
    leftSide,
    rightSide,
    backPanel,
    topRoof,
    basePlinth,
    innerChamber,
    leftRail,
    rightRail,
    riser,
    rackInteriorLight
  );

  // 19-inch rack hardware stack (facing -Z)
  const fz = rackZ - 0.325;
  const rackInnerW = 0.59;
  const leds: RackLedEntry[] = [];

  // (1) Top UNIKOM Core Plaque (y = 1.89)
  const plaqueTex = createRackPlaqueTexture();
  disposablesTextures.push(plaqueTex);
  const plaqueMat = trackMat(
    new THREE.MeshStandardMaterial({
      ...(plaqueTex ? { map: plaqueTex } : { color: 0x0f172a }),
      roughness: 0.35,
    })
  );
  const plaque = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(rackInnerW, 0.068)), plaqueMat);
  plaque.rotation.y = Math.PI;
  plaque.position.set(rackX, 1.89, fz - 0.008);
  group.add(plaque);

  // Helper for mounting chassis unit + rack ears
  const earGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.08, 0.012));
  const addChassis = (y: number, h: number, depth: number, mat: THREE.Material) => {
    const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rackInnerW, h, depth)), mat);
    chassis.position.set(rackX, y, fz + depth / 2);
    group.add(chassis);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(earGeo, railMat);
      ear.scale.y = h / 0.08;
      ear.position.set(rackX + side * (rackInnerW / 2 + 0.012), y, fz - 0.004);
      group.add(ear);
    });
  };

  // (2) 1U 24-Port Cat6 Patch Panel (y = 1.73)
  addChassis(1.73, 0.082, 0.26, switchBodyMat);
  const rj45JackGeo = trackGeo(new THREE.BoxGeometry(0.014, 0.014, 0.006));
  const patchInst = new THREE.InstancedMesh(rj45JackGeo, portDarkMat, 24);
  const m4 = new THREE.Matrix4();
  const patchPortPos: Array<[number, number]> = [];
  for (let i = 0; i < 24; i += 1) {
    const col = i % 12;
    const row = Math.floor(i / 12);
    const px = rackX - 0.215 + col * 0.036 + Math.floor(col / 6) * 0.018;
    const py = 1.73 + (row === 0 ? 0.014 : -0.014);
    patchPortPos.push([px, py]);
    m4.makeTranslation(px, py, fz - 0.005);
    patchInst.setMatrixAt(i, m4);
  }
  patchInst.instanceMatrix.needsUpdate = true;
  group.add(patchInst);

  // (3) 1U Brush Cable Organizer Bar (y = 1.61)
  addChassis(1.61, 0.056, 0.14, caddyMat);
  const brushSlot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.48, 0.022, 0.012)),
    portDarkMat
  );
  brushSlot.position.set(rackX, 1.61, fz - 0.004);
  group.add(brushSlot);

  // (4) 2U 24-Port Enterprise Core Switch / Router (y = 1.44)
  addChassis(1.44, 0.135, 0.44, switchBodyMat);
  const swPortInst = new THREE.InstancedMesh(rj45JackGeo, portDarkMat, 24);
  const switchPortPos: Array<[number, number]> = [];
  for (let i = 0; i < 24; i += 1) {
    const col = i % 12;
    const row = Math.floor(i / 12);
    const px = rackX - 0.145 + col * 0.032 + Math.floor(col / 6) * 0.016;
    const py = 1.44 + (row === 0 ? 0.018 : -0.018);
    switchPortPos.push([px, py]);
    m4.makeTranslation(px, py, fz - 0.005);
    swPortInst.setMatrixAt(i, m4);
    leds.push({
      pos: [px, py + (row === 0 ? 0.012 : -0.012), fz - 0.008],
      kind: 'PORT',
      phase: i * 1.7,
      portId: `Fa0/${i + 1}`,
    });
  }
  swPortInst.instanceMatrix.needsUpdate = true;
  group.add(swPortInst);

  // Core Switch 4 SFP+ Uplink ports + WAN LED
  for (let s = 0; s < 4; s += 1) {
    const sfp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.016, 0.01)), chromeMat);
    sfp.position.set(rackX + 0.21 + (s % 2) * 0.024, 1.44 + (s < 2 ? 0.018 : -0.018), fz - 0.006);
    group.add(sfp);
    leds.push({
      pos: [sfp.position.x, sfp.position.y + 0.012, fz - 0.009],
      kind: 'UPLINK',
      phase: s * 2.1,
      portId: s < 2 ? 'Gi0/1' : 'Gi0/2',
    });
  }
  leds.push({ pos: [rackX - 0.255, 1.47, fz - 0.01], kind: 'ALARM', phase: 0 });
  leds.push({ pos: [rackX - 0.235, 1.47, fz - 0.01], kind: 'SYS', phase: 0.7 });

  // Signature Cisco Light-Blue RJ-45 Console Port + Console Cable Plug on right face of Core Switch
  const ciscoBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.32,
    })
  );
  const consoleBezel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.03, 0.028, 0.012)),
    ciscoBlueMat
  );
  consoleBezel.name = 'ServerCiscoConsolePort';
  consoleBezel.position.set(rackX + 0.268, 1.44, fz - 0.007);
  const consoleJack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.014, 0.014, 0.014)),
    portDarkMat
  );
  consoleJack.position.set(rackX + 0.268, 1.44, fz - 0.009);
  group.add(consoleBezel, consoleJack);

  // Physical Interactive Core Router Toggle Switch inside rack (y = 1.44, left front)
  const routerLeverPivot = new THREE.Group();
  routerLeverPivot.name = 'ServerRouterLeverPivot';
  routerLeverPivot.position.set(rackX - 0.235, 1.425, fz - 0.012);
  const routerCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.044, 0.032, 0.038)),
    tealTabMat
  );
  routerCap.position.set(0, 0, -0.014);
  routerLeverPivot.add(routerCap);

  const routerSwitchHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.2, 0.2)),
    sharedHitboxMat
  );
  routerSwitchHitbox.position.set(rackX - 0.22, 1.44, fz - 0.03);
  registerInteractable(routerSwitchHitbox, 'SERVER_ROUTER_SWITCH', false);

  // Interactive Cisco IOS Console & Switch Port Config hitbox (covers 24-port Cisco Switch + LAB-SRV-01 bay)
  const ciscoConsoleHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.46, 0.2)),
    sharedHitboxMat
  );
  ciscoConsoleHitbox.name = 'ServerCiscoConsoleHitbox';
  ciscoConsoleHitbox.position.set(rackX + 0.08, 1.29, fz - 0.03);
  registerInteractable(ciscoConsoleHitbox, 'SERVER_CISCO_CONSOLE', false);

  group.add(routerLeverPivot, routerSwitchHitbox, ciscoConsoleHitbox);

  // Curved Multicolored Cat6 Patch Cables (Patch Panel -> Brush Bar -> Core Switch)
  const patchCableGroup = new THREE.Group();
  patchCableGroup.name = 'ServerRackPatchCables';
  const patchColors = [0x0284c7, 0x2563eb, 0xf59e0b, 0x06b6d4, 0x3b82f6, 0x10b981];
  const patchMats = patchColors.map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.44, metalness: 0.12 }))
  );

  for (let c = 0; c < 12; c += 1) {
    const src = patchPortPos[c * 2];
    const dst = switchPortPos[(c * 2) % switchPortPos.length];
    const archZ = fz - 0.048 - (c % 3) * 0.012;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(src[0], src[1], fz - 0.008),
      new THREE.Vector3(src[0], src[1] - 0.045, archZ),
      new THREE.Vector3((src[0] + dst[0]) * 0.5, 1.59, archZ - 0.01),
      new THREE.Vector3(dst[0], dst[1] + 0.04, archZ),
      new THREE.Vector3(dst[0], dst[1], fz - 0.008),
    ]);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 14, 0.0046, 6, false));
    patchCableGroup.add(new THREE.Mesh(tubeGeo, patchMats[c % patchMats.length]));
  }
  group.add(patchCableGroup);

  // (5 & 6) Dual 2U Hot-Swap Compute & NAS Storage Servers (y = 1.15 & y = 0.89)
  const caddyFaceGeo = trackGeo(new THREE.BoxGeometry(0.112, 0.046, 0.01));
  const caddyLatchGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.036, 0.014));
  const serverConfigs = [
    { y: 1.15, line1: 'LAB-SRV-01', line2: '10.10.42.1 OK', latchMat: tealTabMat },
    { y: 0.89, line1: 'LAB-NAS-02', line2: 'RAID10 · 8TB', latchMat: chromeMat },
  ];

  serverConfigs.forEach((srv, sIdx) => {
    addChassis(srv.y, 0.17, 0.54, serverFaceMat);
    // Grab handles
    [-1, 1].forEach((side) => {
      const h = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.014, 0.12, 0.028)),
        chromeMat
      );
      h.position.set(rackX + side * 0.275, srv.y, fz - 0.018);
      group.add(h);
    });
    // 8 hot-swap drive caddies (4 cols x 2 rows)
    for (let i = 0; i < 8; i += 1) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const bx = rackX - 0.18 + col * 0.12;
      const by = srv.y + (row === 0 ? 0.034 : -0.028);
      const bay = new THREE.Mesh(caddyFaceGeo, caddyMat);
      bay.position.set(bx, by, fz - 0.005);
      const latch = new THREE.Mesh(caddyLatchGeo, srv.latchMat);
      latch.position.set(bx + 0.044, by, fz - 0.008);
      group.add(bay, latch);
      leds.push({
        pos: [bx - 0.042, by + 0.012, fz - 0.011],
        kind: 'HDD',
        phase: sIdx * 10 + i * 1.9,
      });
    }
    // Mini diagnostic OLED screen
    const oledTex = createDeviceOledTexture(srv.line1, srv.line2);
    disposablesTextures.push(oledTex);
    const oledMat = trackMat(
      new THREE.MeshStandardMaterial({
        ...(oledTex ? { map: oledTex } : { color: 0x0ea5e9 }),
        emissive: 0x0284c7,
        emissiveIntensity: 0.28,
      })
    );
    const oled = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.11, 0.04)), oledMat);
    oled.rotation.y = Math.PI;
    oled.position.set(rackX + 0.205, srv.y + 0.055, fz - 0.008);
    group.add(oled);
  });

  // (7) 1U Rackmount Power Distribution Unit (PDU, y = 0.67)
  addChassis(0.67, 0.078, 0.22, caddyMat);
  for (let o = 0; o < 6; o += 1) {
    const outlet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.034, 0.028, 0.01)), portDarkMat);
    outlet.position.set(rackX - 0.18 + o * 0.072, 0.67, fz - 0.005);
    group.add(outlet);
  }
  leds.push({ pos: [rackX + 0.245, 0.67, fz - 0.01], kind: 'PDU', phase: 0 });

  // (8) 3U Smart-UPS 3000VA Battery Backup (y = 0.38)
  addChassis(0.38, 0.25, 0.56, serverFaceMat);
  const upsTex = createDeviceOledTexture('APC 3000VA', '230V · 100%');
  disposablesTextures.push(upsTex);
  const upsLcdMat = trackMat(
    new THREE.MeshStandardMaterial({
      ...(upsTex ? { map: upsTex } : { color: 0x0284c7 }),
      emissive: 0x0284c7,
      emissiveIntensity: 0.32,
    })
  );
  const upsLcd = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.16, 0.068)), upsLcdMat);
  upsLcd.rotation.y = Math.PI;
  upsLcd.position.set(rackX - 0.14, 0.39, fz - 0.008);
  group.add(upsLcd);
  for (let b = 0; b < 5; b += 1) {
    leds.push({ pos: [rackX + 0.08 + b * 0.018, 0.39, fz - 0.01], kind: 'UPS_BAT', phase: b });
  }

  // Single InstancedMesh LED Field for realistic live datacenter telemetry
  const ledGeo = trackGeo(new THREE.BoxGeometry(0.007, 0.005, 0.005));
  const ledMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const ledField = new THREE.InstancedMesh(ledGeo, ledMat, leds.length);
  ledField.name = 'ServerRackLedField';
  const dummy = new THREE.Object3D();
  const baseColor = new THREE.Color();
  leds.forEach((l, idx) => {
    dummy.position.set(l.pos[0], l.pos[1], l.pos[2]);
    dummy.updateMatrix();
    ledField.setMatrixAt(idx, dummy.matrix);
    ledField.setColorAt(idx, baseColor.setHex(0x22c55e));
  });
  ledField.instanceMatrix.needsUpdate = true;
  if (ledField.instanceColor) ledField.instanceColor.needsUpdate = true;
  group.add(ledField);

  // Hinged Tempered-Glass & Perforated-Frame Front Door Pivot
  const serverDoorPivot = new THREE.Group();
  serverDoorPivot.name = 'ServerRackDoorPivot';
  serverDoorPivot.position.set(rackX + 0.38, 1.03, rackZ - 0.392);

  // Door stiles & rails framing the smoked glass center pane
  const dStileGeo = trackGeo(new THREE.BoxGeometry(0.085, 1.94, 0.026));
  const dLeftStile = new THREE.Mesh(dStileGeo, doorMeshMat);
  dLeftStile.position.set(-0.71, 0, 0);
  const dRightStile = new THREE.Mesh(dStileGeo, doorMeshMat);
  dRightStile.position.set(-0.045, 0, 0);
  const dRailGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.085, 0.026));
  const dTopRail = new THREE.Mesh(dRailGeo, doorMeshMat);
  dTopRail.position.set(-0.378, 0.927, 0);
  const dBotRail = new THREE.Mesh(dRailGeo, doorMeshMat);
  dBotRail.position.set(-0.378, -0.927, 0);

  const glassWindow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.58, 1.77)),
    temperedGlassMat
  );
  glassWindow.rotation.y = Math.PI;
  glassWindow.position.set(-0.378, 0, -0.002);

  const swingHandle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.032, 0.22, 0.03)),
    chromeMat
  );
  swingHandle.position.set(-0.705, 0, -0.02);

  const serverDoorHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.78, 1.98, 0.14)),
    sharedHitboxMat
  );
  serverDoorHitbox.position.set(-0.378, 0, -0.03);
  registerInteractable(serverDoorHitbox, 'SERVER_RACK_DOOR');

  serverDoorPivot.add(
    dLeftStile,
    dRightStile,
    dTopRail,
    dBotRail,
    glassWindow,
    swingHandle,
    serverDoorHitbox
  );
  group.add(serverDoorPivot);

  const colorTmp = new THREE.Color();
  const update = (state: RoomAnimationState, dtSec: number, nowMs: number) => {
    const lerpAlpha = Math.min(1, Math.max(0.05, dtSec * 8.5));
    serverDoorPivot.rotation.y = THREE.MathUtils.lerp(
      serverDoorPivot.rotation.y,
      state.serverRackDoorOpen ? -1.55 : 0,
      lerpAlpha
    );
    routerSwitchHitbox.userData.active = state.serverRackDoorOpen;
    ciscoConsoleHitbox.userData.active = state.serverRackDoorOpen;
    routerLeverPivot.rotation.x = THREE.MathUtils.lerp(
      routerLeverPivot.rotation.x,
      state.labNetworkOnline ? -0.38 : 0.38,
      lerpAlpha
    );

    rackInteriorLight.intensity = !state.mainPowerOn
      ? 0
      : state.serverRackDoorOpen
        ? 1.15
        : 0.72;
    upsLcdMat.emissiveIntensity = state.mainPowerOn ? 0.32 : 0;

    const timeBucket = Math.floor(nowMs / 160);
    for (let i = 0; i < leds.length; i += 1) {
      const l = leds[i];
      if (!state.mainPowerOn) {
        colorTmp.setHex(0x090b0f);
      } else if (l.kind === 'ALARM') {
        colorTmp.setHex(state.labNetworkOnline ? 0x22c55e : 0xef4444);
      } else if (l.kind === 'PORT' || l.kind === 'UPLINK') {
        const portAdminUp =
          l.portId && state.ciscoPortUpMap && l.portId in state.ciscoPortUpMap
            ? state.ciscoPortUpMap[l.portId]
            : true;
        if (!state.labNetworkOnline || !portAdminUp) {
          colorTmp.setHex(0x111827);
        } else {
          const blink = deterministicHash(timeBucket * 1.3 + l.phase) > 0.36;
          colorTmp.setHex(
            l.kind === 'UPLINK' ? (blink ? 0x38bdf8 : 0x0369a1) : blink ? 0x22c55e : 0x0f766e
          );
        }
      } else if (l.kind === 'HDD') {
        const rw = deterministicHash(timeBucket * 2.1 + l.phase) > 0.65;
        colorTmp.setHex(rw ? 0x38bdf8 : 0x1d4ed8);
      } else if (l.kind === 'UPS_BAT' || l.kind === 'SYS') {
        colorTmp.setHex(0x22c55e);
      } else {
        colorTmp.setHex(0xef4444);
      }
      ledField.setColorAt(i, colorTmp);
    }
    if (ledField.instanceColor) ledField.instanceColor.needsUpdate = true;
  };

  return {
    group,
    interiorLight: rackInteriorLight,
    update,
    dispose: () => {
      disposablesTextures.forEach((t) => t?.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
