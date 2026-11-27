import * as THREE from 'three';
import type { CabinetItemId } from '../store/useLabStore';
import { createHeldSanDiskUsb } from './WorkstationBuilder';

export interface HeldLabItemsHandle {
  group: THREE.Group;
  setItem: (item: CabinetItemId | null) => void;
  dispose: () => void;
}

/**
 * Builds the 4 first-person 3D physical tools/props that can be taken from the wooden cabinet:
 * spare SanDisk USB, Phillips screwdriver, whiteboard marker, and coiled Cat6 LAN cable.
 */
export function createHeldLabItems(): HeldLabItemsHandle {
  const group = new THREE.Group();
  group.name = 'HeldLabItems';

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

  // 1. Spare SanDisk USB
  const usbHandle = createHeldSanDiskUsb();
  usbHandle.group.name = 'HeldCabinetSpareUsb';
  usbHandle.group.visible = false;
  group.add(usbHandle.group);

  // 2. Precision Phillips Screwdriver
  const screwGroup = new THREE.Group();
  screwGroup.name = 'HeldCabinetScrewdriver';
  const handleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.12 })
  );
  const gripMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0046a8, roughness: 0.55, metalness: 0.08 })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.22, metalness: 0.88 })
  );
  const tipMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.78 })
  );

  const sHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.011, 0.072, 14)), handleMat);
  sHandle.rotation.x = Math.PI / 2;
  sHandle.position.set(0, 0, 0.032);
  const sCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.022, 14)), gripMat);
  sCollar.rotation.x = Math.PI / 2;
  sCollar.position.set(0, 0, 0.008);
  const sShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0028, 0.0028, 0.078, 12)), chromeMat);
  sShaft.rotation.x = Math.PI / 2;
  sShaft.position.set(0, 0, -0.042);
  const sTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.0028, 0.01, 8)), tipMat);
  sTip.rotation.x = -Math.PI / 2;
  sTip.position.set(0, 0, -0.085);
  screwGroup.add(sHandle, sCollar, sShaft, sTip);
  screwGroup.visible = false;
  group.add(screwGroup);

  // 3. Dry-Erase Whiteboard Marker
  const markerGroup = new THREE.Group();
  markerGroup.name = 'HeldCabinetMarker';
  const barrelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.05 })
  );
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0046a8, roughness: 0.3, metalness: 0.12 })
  );
  const mBarrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.095, 14)), barrelMat);
  mBarrel.rotation.x = Math.PI / 2;
  mBarrel.position.set(0, 0, 0.012);
  const mCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0098, 0.0098, 0.032, 14)), capMat);
  mCap.rotation.x = Math.PI / 2;
  mCap.position.set(0, 0, -0.046);
  const mBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0093, 0.0093, 0.012, 14)), capMat);
  mBand.rotation.x = Math.PI / 2;
  mBand.position.set(0, 0, 0.056);
  markerGroup.add(mBarrel, mCap, mBand);
  markerGroup.visible = false;
  group.add(markerGroup);

  // 4. Coiled Cat6 LAN Cable + RJ45 Plugs
  const cableGroup = new THREE.Group();
  cableGroup.name = 'HeldCabinetLanCable';
  const cableJacketMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45, metalness: 0.1 })
  );
  const rj45Mat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.85,
      roughness: 0.2,
      metalness: 0.15,
    })
  );
  const coil1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.032, 0.0045, 10, 24)), cableJacketMat);
  coil1.rotation.x = Math.PI / 2.2;
  const coil2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.029, 0.0042, 10, 24)), cableJacketMat);
  coil2.rotation.x = Math.PI / 2.05;
  coil2.rotation.y = 0.28;
  coil2.position.y = 0.005;
  const rjHead1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.011, 0.009, 0.016)), rj45Mat);
  rjHead1.position.set(-0.024, 0.004, -0.028);
  const rjHead2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.011, 0.009, 0.016)), rj45Mat);
  rjHead2.position.set(0.024, 0.004, -0.026);
  cableGroup.add(coil1, coil2, rjHead1, rjHead2);
  cableGroup.visible = false;
  group.add(cableGroup);

  const setItem = (item: CabinetItemId | null) => {
    usbHandle.group.visible = item === 'SPARE_USB';
    screwGroup.visible = item === 'SCREWDRIVER';
    markerGroup.visible = item === 'MARKER';
    cableGroup.visible = item === 'LAN_CABLE';
    group.visible = item !== null;
  };

  return {
    group,
    setItem,
    dispose: () => {
      usbHandle.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
