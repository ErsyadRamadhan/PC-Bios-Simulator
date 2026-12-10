import * as THREE from 'three';
import type { InteractablePart } from '../store/useLabStore';
import type { SimulationStoreState, WorkstationId } from '../store/workstationRegistry';
import {
  buildAcerMonitorInstance,
  createAcerMonitorResources,
  type AcerMonitorInstance,
} from './AcerMonitorModel';
import {
  DESK_DEPTH,
  DESK_TOP_Y,
  DESK_WIDTH,
  LAB_FLOOR_Y,
  WORKSTATION_SLOTS,
} from './labLayout';
import type { MonitorTextureManager } from './MonitorTextureManager';
import type { SharedLabTextures } from './proceduralTextures';
import { batchStaticMeshes, freezeStaticTransforms, type StaticBatchResult } from './scenePerfUtils';

export interface InteractableUserData {
  pcId: WorkstationId;
  part: InteractablePart;
  active?: boolean;
}

let cachedSanDiskLabelTex: THREE.CanvasTexture | null | undefined;

function getSanDiskLabelTexture(): THREE.CanvasTexture | null {
  if (cachedSanDiskLabelTex !== undefined) return cachedSanDiskLabelTex;
  if (typeof document === 'undefined') {
    cachedSanDiskLabelTex = null;
    return null;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      cachedSanDiskLabelTex = null;
      return null;
    }
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Subtle bevel highlight
    ctx.fillStyle = '#27272a';
    ctx.fillRect(6, 6, canvas.width - 12, canvas.height - 12);
    // Crisp SanDisk wordmark
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 46px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SanDisk', canvas.width / 2, canvas.height / 2 + 2);
    // Thin red accent underline
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(36, canvas.height - 16, canvas.width - 72, 5);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    cachedSanDiskLabelTex = tex;
    return tex;
  } catch {
    cachedSanDiskLabelTex = null;
    return null;
  }
}

interface SanDiskUsbGeometries {
  plugGeo: THREE.BoxGeometry;
  plugHoleGeo: THREE.BoxGeometry;
  bodyGeo: THREE.BoxGeometry;
  labelGeo: THREE.PlaneGeometry;
  tailGeo: THREE.BoxGeometry;
  loopCutGeo: THREE.BoxGeometry;
}

interface SanDiskUsbMaterials {
  silverMat: THREE.MeshStandardMaterial;
  plugInnerMat: THREE.MeshStandardMaterial;
  bodyMat: THREE.MeshStandardMaterial;
  labelMat: THREE.MeshStandardMaterial;
  redMat: THREE.MeshStandardMaterial;
}

function populateSanDiskUsbGroup(
  target: THREE.Group,
  geos: SanDiskUsbGeometries,
  mats: SanDiskUsbMaterials
): void {
  // USB-A silver metal connector
  const plug = new THREE.Mesh(geos.plugGeo, mats.silverMat);
  plug.position.set(0, 0, -0.015);
  plug.castShadow = true;

  const plugInner = new THREE.Mesh(geos.plugHoleGeo, mats.plugInnerMat);
  plugInner.position.set(0, 0, -0.017);

  // Contoured matte-black Cruzer Blade body
  const body = new THREE.Mesh(geos.bodyGeo, mats.bodyMat);
  body.position.set(0, 0, 0.008);
  body.castShadow = true;
  body.receiveShadow = true;

  // Top surface SanDisk wordmark
  const label = new THREE.Mesh(geos.labelGeo, mats.labelMat);
  label.rotation.x = -Math.PI / 2;
  label.position.set(0, 0.0044, 0.008);

  // Signature SanDisk red rear accent & lanyard loop
  const tail = new THREE.Mesh(geos.tailGeo, mats.redMat);
  tail.position.set(0, 0, 0.029);
  tail.castShadow = true;

  const loopCut = new THREE.Mesh(geos.loopCutGeo, mats.plugInnerMat);
  loopCut.position.set(0, 0, 0.0305);

  target.add(plug, plugInner, body, label, tail, loopCut);
}

/**
 * Builds a standalone first-person 3D SanDisk USB drive attached to the camera when held in hand.
 */
export function createHeldSanDiskUsb(): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  group.name = 'HeldSanDiskUsb';

  const labelTex = getSanDiskLabelTexture();
  const geos: SanDiskUsbGeometries = {
    plugGeo: new THREE.BoxGeometry(0.012, 0.0055, 0.013),
    plugHoleGeo: new THREE.BoxGeometry(0.009, 0.0032, 0.0135),
    bodyGeo: new THREE.BoxGeometry(0.017, 0.0082, 0.034),
    labelGeo: new THREE.PlaneGeometry(0.014, 0.026),
    tailGeo: new THREE.BoxGeometry(0.016, 0.0074, 0.010),
    loopCutGeo: new THREE.BoxGeometry(0.007, 0.008, 0.0045),
  };
  const mats: SanDiskUsbMaterials = {
    silverMat: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 }),
    plugInnerMat: new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.65, metalness: 0.1 }),
    bodyMat: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42, metalness: 0.22 }),
    labelMat: new THREE.MeshStandardMaterial({
      ...(labelTex ? { map: labelTex } : { color: 0x27272a }),
      roughness: 0.38,
      metalness: 0.15,
    }),
    redMat: new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.42, metalness: 0.12 }),
  };

  populateSanDiskUsbGroup(group, geos, mats);

  return {
    group,
    dispose: () => {
      Object.values(geos).forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    },
  };
}

export interface WorkstationRig {
  pcId: WorkstationId;
  root: THREE.Group;
  screenMesh: THREE.Mesh;
  screenFocusAnchor: THREE.Object3D;
  monitorLedMat: THREE.MeshStandardMaterial;
  towerPowerLedMat: THREE.MeshStandardMaterial;
  hddLedMat: THREE.MeshStandardMaterial;
  mouseSensorMat: THREE.MeshStandardMaterial;
  usbStickGroup: THREE.Group;
  usbDeskGroup: THREE.Group;
  usbDeskHitbox: THREE.Mesh;
  usbDeskDropGroup: THREE.Group;
  usbDeskDropHitbox: THREE.Mesh;
  usbDeskDropMat: THREE.MeshBasicMaterial;
  usbPortHighlightMesh: THREE.Mesh;
  usbPortHighlightMat: THREE.MeshBasicMaterial;
  chairGroup: THREE.Group;
  chairBaseZ: number;
  lastHddTick: number;
  hddFlashUntil: number;
}

export interface WorkstationFieldHandle {
  group: THREE.Group;
  rigs: Map<WorkstationId, WorkstationRig>;
  interactableMeshes: THREE.Object3D[];
  syncFromStore: (
    pcId: WorkstationId,
    snap: SimulationStoreState,
    nowMs: number,
    heldUsbPcId?: WorkstationId | null
  ) => void;
  setChairSeatedOffset: (pcId: WorkstationId | null) => void;
  dispose: () => void;
}

function tagInteractable(
  obj: THREE.Object3D,
  pcId: WorkstationId,
  part: InteractablePart,
  active = true
): void {
  obj.userData = { pcId, part, active } satisfies InteractableUserData;
}

export function buildAllWorkstations(
  scene: THREE.Scene,
  textures: SharedLabTextures,
  monitorTextures: MonitorTextureManager
): WorkstationFieldHandle {
  const fieldGroup = new THREE.Group();
  fieldGroup.name = 'WorkstationGrid';
  fieldGroup.position.y = LAB_FLOOR_Y;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const acerResources = createAcerMonitorResources();
  const acerInstances: AcerMonitorInstance[] = [];

  // Shared PBR Materials
  const deskTopMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.deskWood,
      bumpMap: textures.deskWoodBump,
      bumpScale: 0.01,
      roughness: 0.48,
      metalness: 0.04,
      clearcoat: 0.26,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.9,
    })
  );
  const deskTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x26211c, roughness: 0.62, metalness: 0.1 })
  );
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x333942,
      roughness: 0.38,
      metalness: 0.72,
      envMapIntensity: 1.2,
    })
  );
  const bezelAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.28,
      metalness: 0.78,
      envMapIntensity: 1.3,
    })
  );
  const towerBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2229,
      roughness: 0.44,
      metalness: 0.42,
      envMapIntensity: 1.1,
    })
  );
  const towerFrontMeshMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.caseMesh,
      roughness: 0.6,
      metalness: 0.25,
    })
  );
  const cableMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.75, metalness: 0.08 })
  );
  const kbTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.keyboardKeys,
      roughness: 0.55,
      metalness: 0.1,
    })
  );
  const mouseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1c1f25, roughness: 0.38, metalness: 0.15 })
  );
  const padMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x18212f, roughness: 0.85, metalness: 0.02 })
  );
  const stoolVinylMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.42, metalness: 0.08 })
  );
  const stoolFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.25, metalness: 0.72 })
  );
  const stoolRubberCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.88, metalness: 0.04 })
  );
  const usbBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42, metalness: 0.22 })
  );
  const usbSilverMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 })
  );
  const usbPlugInnerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.65, metalness: 0.1 })
  );
  const usbTailMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.42, metalness: 0.12 })
  );
  const sanDiskLabelTex = getSanDiskLabelTexture();
  const usbLabelMat = trackMat(
    new THREE.MeshStandardMaterial({
      ...(sanDiskLabelTex ? { map: sanDiskLabelTex } : { color: 0x27272a }),
      roughness: 0.38,
      metalness: 0.15,
    })
  );
  const sanDiskMats: SanDiskUsbMaterials = {
    silverMat: usbSilverMat,
    plugInnerMat: usbPlugInnerMat,
    bodyMat: usbBodyMat,
    labelMat: usbLabelMat,
    redMat: usbTailMat,
  };
  const sanDiskGeos: SanDiskUsbGeometries = {
    plugGeo: trackGeo(new THREE.BoxGeometry(0.012, 0.0055, 0.013)),
    plugHoleGeo: trackGeo(new THREE.BoxGeometry(0.009, 0.0032, 0.0135)),
    bodyGeo: trackGeo(new THREE.BoxGeometry(0.017, 0.0082, 0.034)),
    labelGeo: trackGeo(new THREE.PlaneGeometry(0.014, 0.026)),
    tailGeo: trackGeo(new THREE.BoxGeometry(0.016, 0.0074, 0.010)),
    loopCutGeo: trackGeo(new THREE.BoxGeometry(0.007, 0.008, 0.0045)),
  };
  const usbPortHighlightGeo = trackGeo(new THREE.RingGeometry(0.013, 0.019, 24));
  const usbDeskDropRingGeo = trackGeo(new THREE.RingGeometry(0.024, 0.031, 24));
  const usbDeskHitGeo = trackGeo(new THREE.BoxGeometry(0.095, 0.045, 0.11));
  const usbDeskDropHitGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.045, 0.11));
  const towerPwrHitGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.036, 0.032));

  // Shared Geometries
  const legGeo = trackGeo(new THREE.BoxGeometry(0.045, DESK_TOP_Y - 0.032, 0.045));
  const crossbarGeo = trackGeo(new THREE.BoxGeometry(DESK_WIDTH - 0.12, 0.04, 0.035));
  const deskTopGeo = trackGeo(new THREE.BoxGeometry(DESK_WIDTH, 0.032, DESK_DEPTH));
  const grommetGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.036, 16));

  const kbBodyGeo = trackGeo(new THREE.BoxGeometry(0.43, 0.016, 0.145));
  const padGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.004, 0.2));
  const mouseGeo = trackGeo(new THREE.SphereGeometry(0.032, 14, 12));

  const towerBoxGeo = trackGeo(new THREE.BoxGeometry(0.185, 0.43, 0.42));
  const towerFrontGeo = trackGeo(new THREE.BoxGeometry(0.17, 0.36, 0.02));
  const towerOddGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.038, 0.025));
  const pwrBtnGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 16));
  const rstBtnGeo = trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 12));
  const hddLedGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.005, 0.01));
  const usbPortGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.012, 0.01));
  const usbHitGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.065, 0.09));

  const badgeGeo = trackGeo(new THREE.PlaneGeometry(0.11, 0.036));

  // Round Black Vinyl & Tubular Steel Lab Stool (Kursi Bulat Siswa)
  const stoolCushionGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0.455),
        new THREE.Vector2(0.161, 0.456),
        new THREE.Vector2(0.168, 0.465),
        new THREE.Vector2(0.163, 0.475),
        new THREE.Vector2(0.142, 0.482),
        new THREE.Vector2(0.085, 0.486),
        new THREE.Vector2(0, 0.488),
      ],
      28
    )
  );
  stoolCushionGeo.computeVertexNormals();
  const stoolRimGeo = trackGeo(new THREE.TorusGeometry(0.157, 0.011, 12, 28));
  const stoolPanGeo = trackGeo(new THREE.CylinderGeometry(0.152, 0.145, 0.012, 24));
  const stoolLegCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.092, 0.445, 0),
    new THREE.Vector3(0.14, 0.422, 0),
    new THREE.Vector3(0.163, 0.382, 0),
    new THREE.Vector3(0.168, 0.32, 0),
    new THREE.Vector3(0.176, 0.022, 0),
  ]);
  const stoolLegGeo = trackGeo(new THREE.TubeGeometry(stoolLegCurve, 18, 0.0115, 10, false));
  const stoolBraceGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.23, 8));
  const stoolFootCapGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.0128, 0.028, 12));

  // Shared Cables (Tower -> Floor Outlet Junction, Tower -> Acer Monitor, Keyboard & Mouse -> Grommet)
  const powerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.39, DESK_TOP_Y + 0.06, -0.22),
    new THREE.Vector3(0.32, DESK_TOP_Y + 0.04, -0.32),
    new THREE.Vector3(0.02, DESK_TOP_Y - 0.02, -0.3),
    new THREE.Vector3(0.02, 0.04, -0.28),
  ]);
  const powerCableGeo = trackGeo(new THREE.TubeGeometry(powerCurve, 16, 0.0055, 6, false));

  const displayCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.39, DESK_TOP_Y + 0.14, -0.22),
    new THREE.Vector3(0.16, DESK_TOP_Y + 0.12, -0.25),
    new THREE.Vector3(-0.12, DESK_TOP_Y + 0.14, -0.18),
  ]);
  const displayCableGeo = trackGeo(new THREE.TubeGeometry(displayCurve, 14, 0.005, 6, false));

  const kbCableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, DESK_TOP_Y + 0.01, 0.08),
    new THREE.Vector3(-0.08, DESK_TOP_Y + 0.005, -0.14),
    new THREE.Vector3(0.02, DESK_TOP_Y + 0.002, -0.3),
  ]);
  const kbCableGeo = trackGeo(new THREE.TubeGeometry(kbCableCurve, 10, 0.0032, 5, false));

  const mouseCableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, DESK_TOP_Y + 0.012, 0.12),
    new THREE.Vector3(0.14, DESK_TOP_Y + 0.006, -0.12),
    new THREE.Vector3(0.03, DESK_TOP_Y + 0.002, -0.3),
  ]);
  const mouseCableGeo = trackGeo(new THREE.TubeGeometry(mouseCableCurve, 10, 0.0028, 5, false));

  // Instanced Desk Legs (16 * 4 = 64) & Crossbars (16)
  const instLegs = new THREE.InstancedMesh(legGeo, steelMat, WORKSTATION_SLOTS.length * 4);
  instLegs.castShadow = true;
  instLegs.receiveShadow = true;
  const instCrossbars = new THREE.InstancedMesh(crossbarGeo, steelMat, WORKSTATION_SLOTS.length);
  instCrossbars.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const rigs = new Map<WorkstationId, WorkstationRig>();
  const interactableMeshes: THREE.Object3D[] = [];

  WORKSTATION_SLOTS.forEach((slot, idx) => {
    const root = new THREE.Group();
    root.name = `Workstation-${slot.pcId}`;
    root.position.set(slot.x, 0, slot.z);

    // Desk Legs & Crossbar (world coords in instanced mesh)
    const legOffsets: Array<[number, number]> = [
      [-DESK_WIDTH / 2 + 0.05, -DESK_DEPTH / 2 + 0.05],
      [DESK_WIDTH / 2 - 0.05, -DESK_DEPTH / 2 + 0.05],
      [-DESK_WIDTH / 2 + 0.05, DESK_DEPTH / 2 - 0.05],
      [DESK_WIDTH / 2 - 0.05, DESK_DEPTH / 2 - 0.05],
    ];
    legOffsets.forEach(([lx, lz], li) => {
      dummy.position.set(slot.x + lx, (DESK_TOP_Y - 0.032) / 2, slot.z + lz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      instLegs.setMatrixAt(idx * 4 + li, dummy.matrix);
    });
    dummy.position.set(slot.x, DESK_TOP_Y - 0.18, slot.z - DESK_DEPTH / 2 + 0.05);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    instCrossbars.setMatrixAt(idx, dummy.matrix);

    // Desk Top
    const deskTop = new THREE.Mesh(deskTopGeo, deskTopMat);
    deskTop.position.set(0, DESK_TOP_Y - 0.016, 0);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    root.add(deskTop);

    const grommet = new THREE.Mesh(grommetGeo, deskTrimMat);
    grommet.position.set(0.02, DESK_TOP_Y - 0.015, -0.3);
    root.add(grommet);

    // Asset Label Plate on Desk Front Edge
    const badgeMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.pcBadges.get(slot.pcId),
        roughness: 0.4,
        metalness: 0.2,
      })
    );
    const deskBadge = new THREE.Mesh(badgeGeo, badgeMat);
    deskBadge.position.set(-0.56, DESK_TOP_Y - 0.016, DESK_DEPTH / 2 + 0.002);
    root.add(deskBadge);

    // Reference-Matched Physical Acer Widescreen Monitor (with physical ACER bezel logo)
    const acer = buildAcerMonitorInstance(acerResources, monitorTextures.getTexture(slot.pcId));
    acerInstances.push(acer);
    tagInteractable(acer.monitorHitMesh, slot.pcId, 'MONITOR');
    tagInteractable(acer.bezelPowerHitMesh, slot.pcId, 'MONITOR_POWER_BUTTON');
    interactableMeshes.push(acer.monitorHitMesh, acer.bezelPowerHitMesh);
    root.add(acer.monitorGroup);

    // Keyboard & Mouse
    const kb = new THREE.Mesh(kbBodyGeo, kbTopMat);
    kb.position.set(-0.12, DESK_TOP_Y + 0.009, 0.15);
    kb.rotation.x = 0.06;
    kb.castShadow = true;
    kb.receiveShadow = true;
    root.add(kb);

    const mousepad = new THREE.Mesh(padGeo, padMat);
    mousepad.position.set(0.18, DESK_TOP_Y + 0.002, 0.16);
    mousepad.receiveShadow = true;
    root.add(mousepad);

    const mouseBody = new THREE.Mesh(mouseGeo, mouseMat);
    mouseBody.scale.set(0.85, 0.55, 1.45);
    mouseBody.position.set(0.18, DESK_TOP_Y + 0.016, 0.16);
    mouseBody.castShadow = true;
    root.add(mouseBody);

    const mouseSensorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 0.0,
      })
    );
    const sensorDot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.006, 0.003, 0.018)),
      mouseSensorMat
    );
    sensorDot.position.set(0.18, DESK_TOP_Y + 0.032, 0.135);
    root.add(sensorDot);

    // Mid-Tower ATX Desktop Case (framed cleanly on right side of Acer monitor)
    const towerGroup = new THREE.Group();
    towerGroup.position.set(0.39, DESK_TOP_Y + 0.215, -0.02);

    const chassis = new THREE.Mesh(towerBoxGeo, towerBodyMat);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    tagInteractable(chassis, slot.pcId, 'TOWER');
    towerGroup.add(chassis);
    interactableMeshes.push(chassis);

    const frontMesh = new THREE.Mesh(towerFrontGeo, towerFrontMeshMat);
    frontMesh.position.set(0, -0.02, 0.205);
    towerGroup.add(frontMesh);

    const oddDrive = new THREE.Mesh(towerOddGeo, steelMat);
    oddDrive.position.set(0, 0.165, 0.202);
    towerGroup.add(oddDrive);

    const towerBadge = new THREE.Mesh(badgeGeo, badgeMat);
    towerBadge.position.set(0, 0.115, 0.216);
    towerBadge.scale.set(0.75, 0.75, 1);
    towerGroup.add(towerBadge);

    // Physical Power Button + Power LED
    const towerPowerLedMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        emissive: 0x3b82f6,
        emissiveIntensity: 0.0,
        roughness: 0.3,
      })
    );
    const pwrBtn = new THREE.Mesh(pwrBtnGeo, towerPowerLedMat);
    pwrBtn.rotation.x = Math.PI / 2;
    pwrBtn.position.set(-0.045, 0.055, 0.213);
    tagInteractable(pwrBtn, slot.pcId, 'POWER_BUTTON');
    towerGroup.add(pwrBtn);
    interactableMeshes.push(pwrBtn);

    const towerPwrHitbox = new THREE.Mesh(
      towerPwrHitGeo,
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    towerPwrHitbox.position.set(-0.045, 0.055, 0.218);
    tagInteractable(towerPwrHitbox, slot.pcId, 'POWER_BUTTON');
    towerGroup.add(towerPwrHitbox);
    interactableMeshes.push(towerPwrHitbox);

    // Physical Reset Button
    const rstBtn = new THREE.Mesh(rstBtnGeo, bezelAccentMat);
    rstBtn.rotation.x = Math.PI / 2;
    rstBtn.position.set(-0.015, 0.055, 0.213);
    tagInteractable(rstBtn, slot.pcId, 'RESET_BUTTON');
    towerGroup.add(rstBtn);
    interactableMeshes.push(rstBtn);

    // HDD Activity LED
    const hddLedMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        emissive: 0xf97316,
        emissiveIntensity: 0.0,
      })
    );
    const hddLed = new THREE.Mesh(hddLedGeo, hddLedMat);
    hddLed.position.set(0.01, 0.055, 0.215);
    towerGroup.add(hddLed);

    // Dual Front USB Ports
    const usbPort1 = new THREE.Mesh(usbPortGeo, cableMat);
    usbPort1.position.set(0.042, 0.055, 0.214);
    towerGroup.add(usbPort1);

    // Subtle target ring around tower USB port when holding a SanDisk drive
    const usbPortHighlightMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      })
    );
    const usbPortHighlightMesh = new THREE.Mesh(usbPortHighlightGeo, usbPortHighlightMat);
    usbPortHighlightMesh.position.set(0.042, 0.055, 0.217);
    usbPortHighlightMesh.visible = false;
    towerGroup.add(usbPortHighlightMesh);

    // Plugged-in 3D SanDisk Flash Drive (black & red Cruzer Blade style)
    const usbStickGroup = new THREE.Group();
    usbStickGroup.name = 'PluggedSanDiskUsb';
    usbStickGroup.position.set(0.042, 0.055, 0.236);
    usbStickGroup.scale.setScalar(1.2);
    populateSanDiskUsbGroup(usbStickGroup, sanDiskGeos, sanDiskMats);
    towerGroup.add(usbStickGroup);

    const usbHitbox = new THREE.Mesh(
      usbHitGeo,
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    usbHitbox.position.set(0.042, 0.055, 0.235);
    tagInteractable(usbHitbox, slot.pcId, 'USB_PORT');
    towerGroup.add(usbHitbox);
    interactableMeshes.push(usbHitbox);

    root.add(towerGroup);

    // Physical Unplugged SanDisk USB resting visibly on wooden desk (between monitor and tower)
    const usbDeskGroup = new THREE.Group();
    usbDeskGroup.name = 'DeskSanDiskUsb';
    usbDeskGroup.position.set(0.215, DESK_TOP_Y + 0.0055, -0.02);
    usbDeskGroup.rotation.y = 0.42;
    usbDeskGroup.scale.setScalar(1.35);
    populateSanDiskUsbGroup(usbDeskGroup, sanDiskGeos, sanDiskMats);
    root.add(usbDeskGroup);

    const usbDeskHitbox = new THREE.Mesh(
      usbDeskHitGeo,
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    usbDeskHitbox.position.set(0.215, DESK_TOP_Y + 0.022, -0.02);
    tagInteractable(usbDeskHitbox, slot.pcId, 'DESK_USB', true);
    root.add(usbDeskHitbox);
    interactableMeshes.push(usbDeskHitbox);

    // Desk drop target ring shown when holding a SanDisk USB while this desk spot is open
    const usbDeskDropMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      })
    );
    const usbDeskDropGroup = new THREE.Group();
    usbDeskDropGroup.name = 'DeskSanDiskDropPad';
    usbDeskDropGroup.position.set(0.215, DESK_TOP_Y + 0.0025, -0.02);
    const dropRing = new THREE.Mesh(usbDeskDropRingGeo, usbDeskDropMat);
    dropRing.rotation.x = -Math.PI / 2;
    usbDeskDropGroup.add(dropRing);
    usbDeskDropGroup.visible = false;
    root.add(usbDeskDropGroup);

    const usbDeskDropHitbox = new THREE.Mesh(
      usbDeskDropHitGeo,
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    usbDeskDropHitbox.position.set(0.215, DESK_TOP_Y + 0.022, -0.02);
    tagInteractable(usbDeskDropHitbox, slot.pcId, 'DESK_USB_DROP', false);
    root.add(usbDeskDropHitbox);
    interactableMeshes.push(usbDeskDropHitbox);

    // Cables (Power -> Floor Junction Outlet, Display -> Acer Monitor, Keyboard & Mouse -> Grommet)
    const powerCord = new THREE.Mesh(powerCableGeo, cableMat);
    const displayCord = new THREE.Mesh(displayCableGeo, cableMat);
    const kbCord = new THREE.Mesh(kbCableGeo, cableMat);
    const mouseCord = new THREE.Mesh(mouseCableGeo, cableMat);
    root.add(powerCord, displayCord, kbCord, mouseCord);

    // Round Black Vinyl & Tubular Steel Lab Stool (Kursi Bulat Siswa)
    const chairGroup = new THREE.Group();
    chairGroup.name = 'StudentLabStool';
    const chairBaseZ = 0.54;
    chairGroup.position.set(-0.12, 0, chairBaseZ);

    const cushion = new THREE.Mesh(stoolCushionGeo, stoolVinylMat);
    cushion.castShadow = true;
    cushion.receiveShadow = true;

    const rim = new THREE.Mesh(stoolRimGeo, stoolFrameMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.45;
    rim.castShadow = true;

    const pan = new THREE.Mesh(stoolPanGeo, stoolFrameMat);
    pan.position.y = 0.447;

    chairGroup.add(cushion, rim, pan);

    // Crossed under-seat structural tubular braces
    for (let b = 0; b < 2; b += 1) {
      const brace = new THREE.Mesh(stoolBraceGeo, stoolFrameMat);
      brace.position.y = 0.44;
      brace.rotation.z = Math.PI / 2;
      brace.rotation.y = Math.PI / 4 + b * (Math.PI / 2);
      chairGroup.add(brace);
    }

    // 4 curved tubular steel legs with matte black rubber foot caps
    for (let k = 0; k < 4; k += 1) {
      const legPivot = new THREE.Group();
      legPivot.rotation.y = Math.PI / 4 + k * (Math.PI / 2);

      const legMesh = new THREE.Mesh(stoolLegGeo, stoolFrameMat);
      legMesh.castShadow = true;

      const capMesh = new THREE.Mesh(stoolFootCapGeo, stoolRubberCapMat);
      capMesh.position.set(0.176, 0.014, 0);

      legPivot.add(legMesh, capMesh);
      chairGroup.add(legPivot);
    }

    root.add(chairGroup);

    fieldGroup.add(root);

    rigs.set(slot.pcId, {
      pcId: slot.pcId,
      root,
      screenMesh: acer.screenMesh,
      screenFocusAnchor: acer.screenFocusAnchor,
      monitorLedMat: acer.monitorLedMat,
      towerPowerLedMat,
      hddLedMat,
      mouseSensorMat,
      usbStickGroup,
      usbDeskGroup,
      usbDeskHitbox,
      usbDeskDropGroup,
      usbDeskDropHitbox,
      usbDeskDropMat,
      usbPortHighlightMesh,
      usbPortHighlightMat,
      chairGroup,
      chairBaseZ,
      lastHddTick: 0,
      hddFlashUntil: 0,
    });
  });

  instLegs.instanceMatrix.needsUpdate = true;
  instCrossbars.instanceMatrix.needsUpdate = true;
  fieldGroup.add(instLegs, instCrossbars);

  // Batch static workstation geometry across all 16 desks/towers/monitors/keyboards/mice
  // and per-chair static parts (while keeping chairs, USB groups, screens & hitboxes dynamic)
  const workstationBatches: StaticBatchResult[] = [];
  const dynamicWorkstationSubtrees: THREE.Object3D[] = [];
  const excludedWorkstationObjects: THREE.Object3D[] = [...interactableMeshes];
  for (const rig of rigs.values()) {
    workstationBatches.push(
      batchStaticMeshes(rig.chairGroup, {
        excludeObjects: interactableMeshes,
        batchNamePrefix: `ChairStaticBatch-${rig.pcId}`,
        mergeByColor: true,
      })
    );
    dynamicWorkstationSubtrees.push(
      rig.chairGroup,
      rig.usbStickGroup,
      rig.usbDeskGroup,
      rig.usbDeskDropGroup,
      rig.usbPortHighlightMesh
    );
    excludedWorkstationObjects.push(rig.screenMesh, rig.screenFocusAnchor);
  }
  workstationBatches.push(
    batchStaticMeshes(fieldGroup, {
      excludeSubtrees: dynamicWorkstationSubtrees,
      excludeObjects: excludedWorkstationObjects,
      batchNamePrefix: 'WorkstationFieldStaticBatch',
      mergeByColor: true,
    })
  );
  freezeStaticTransforms(fieldGroup, dynamicWorkstationSubtrees);

  scene.add(fieldGroup);

  const syncFromStore = (
    pcId: WorkstationId,
    snap: SimulationStoreState,
    nowMs: number,
    heldUsbPcId: WorkstationId | null = null
  ) => {
    const rig = rigs.get(pcId);
    if (!rig) return;

    const poweredOn = snap.state !== 'OFF';
    const monConnected = snap.hardware.connections.monitorConnected;
    const usbDisk = snap.disks.find((d) => d.isRemovable);
    const usbAttached = Boolean(usbDisk?.attached);

    const showDeskUsb = !usbAttached && heldUsbPcId !== pcId;
    const showDropPad = heldUsbPcId !== null && !usbAttached;
    const pulseOpacity = 0.52 + 0.33 * Math.sin(nowMs * 0.007);

    rig.usbStickGroup.visible = usbAttached;
    rig.usbDeskGroup.visible = showDeskUsb;
    (rig.usbDeskHitbox.userData as InteractableUserData).active = showDeskUsb;

    rig.usbDeskDropGroup.visible = showDropPad && heldUsbPcId === pcId;
    (rig.usbDeskDropHitbox.userData as InteractableUserData).active =
      showDropPad && heldUsbPcId === pcId;
    rig.usbDeskDropMat.opacity = pulseOpacity;

    rig.usbPortHighlightMesh.visible = showDropPad;
    rig.usbPortHighlightMat.opacity = pulseOpacity;

    // Monitor LED Ring (off when monitor power off, green when active + signal, amber when standby)
    if (!snap.monitorPoweredOn) {
      rig.monitorLedMat.color.setHex(0x1e293b);
      rig.monitorLedMat.emissive.setHex(0x000000);
      rig.monitorLedMat.emissiveIntensity = 0.0;
    } else if (poweredOn && monConnected) {
      rig.monitorLedMat.color.setHex(0x22c55e);
      rig.monitorLedMat.emissive.setHex(0x22c55e);
      rig.monitorLedMat.emissiveIntensity = 1.1;
    } else {
      rig.monitorLedMat.color.setHex(0xf59e0b);
      rig.monitorLedMat.emissive.setHex(0xf59e0b);
      rig.monitorLedMat.emissiveIntensity = 0.7;
    }

    // Tower Power LED
    if (poweredOn) {
      rig.towerPowerLedMat.color.setHex(0x60a5fa);
      rig.towerPowerLedMat.emissiveIntensity = 1.35;
    } else {
      rig.towerPowerLedMat.color.setHex(0x64748b);
      rig.towerPowerLedMat.emissiveIntensity = 0.0;
    }

    // Mouse optical sensor LED
    rig.mouseSensorMat.emissiveIntensity =
      poweredOn && snap.hardware.connections.mouseConnected ? 0.9 : 0.0;

    // HDD Activity LED flash
    if (snap.hddActivityTick !== rig.lastHddTick) {
      rig.lastHddTick = snap.hddActivityTick;
      rig.hddFlashUntil = nowMs + 220;
    }
    rig.hddLedMat.emissiveIntensity = poweredOn && nowMs < rig.hddFlashUntil ? 1.4 : 0.0;

    monitorTextures.syncWorkstation(pcId, snap);
  };

  const setChairSeatedOffset = (seatedPcId: WorkstationId | null) => {
    for (const [pcId, rig] of rigs.entries()) {
      rig.chairGroup.position.z =
        pcId === seatedPcId ? rig.chairBaseZ + 0.34 : rig.chairBaseZ;
    }
  };

  return {
    group: fieldGroup,
    rigs,
    interactableMeshes,
    syncFromStore,
    setChairSeatedOffset,
    dispose: () => {
      scene.remove(fieldGroup);
      workstationBatches.forEach((b) => b.dispose());
      acerInstances.forEach((inst) => inst.dispose());
      acerResources.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
