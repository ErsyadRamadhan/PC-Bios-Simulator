import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildLabCourtyard } from './LabCourtyardBuilder';
import { batchStaticMeshes } from './scenePerfUtils';
import { buildDipatiUkurStreetProps } from './StreetPropsLoader';
import { DIPATI_UKUR_SHIFT_X } from './labLayout';

describe('culling and batching performance regressions', () => {
  it('keeps KampusDagoInnerCullZone and UnikommartInteriorGlbAssets culled on Jl. Dipati Ukur after async warmup', () => {
    const scene = new THREE.Scene();
    const courtyard = buildLabCourtyard(scene, { loadExternalModels: false });
    try {
      courtyard.applyQuality('LOW');
      // Simulate Frame 1 at Kost NSP spawn BEFORE warmup runs (sets fullCulledKampusInner = true)
      courtyard.update(
        0.016,
        1000,
        1.0,
        true,
        [false, false, false, false],
        0,
        { x: -61.0, groundY: 1.26, z: -135.0, isRagdoll: false, inVehicle: false },
        100
      );

      // Simulate preloadAllAssets Step 3 shader warmup toggling all zones visible then restoring
      courtyard.setForceAllVisibleForWarmup(true);
      const kampusInner = courtyard.group.getObjectByName('KampusDagoInnerCullZone');
      expect(kampusInner).toBeTruthy();
      expect(kampusInner!.visible).toBe(true);

      courtyard.setForceAllVisibleForWarmup(false, { x: -40.9, z: -101.3 });
      expect(kampusInner!.visible).toBe(false);

      // Subsequent normal frame at (-40.9, -101.3) must keep KampusDagoInnerCullZone & Unikommart interior culled
      courtyard.update(
        0.016,
        2000,
        1.0,
        true,
        [false, false, false, false],
        0,
        { x: -40.9, groundY: 1.26, z: -101.3, isRagdoll: false, inVehicle: false },
        100
      );
      expect(kampusInner!.visible).toBe(false);

      const unikommartInterior = courtyard.group.getObjectByName('UnikommartInteriorGlbAssets');
      expect(unikommartInterior).toBeTruthy();
      expect(unikommartInterior!.visible).toBe(false);
    } finally {
      courtyard.dispose();
    }
  });

  it('preserves excluded materials while merging other untextured colored materials via excludeFromColorMergeMaterials', () => {
    const root = new THREE.Group();
    const paintMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.25, metalness: 0.4 });
    const trimMatA = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7, metalness: 0.1 });
    const trimMatB = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7, metalness: 0.1 });
    const trimMatC = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7, metalness: 0.1 });

    const paintMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), paintMat);
    const mA = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), trimMatA);
    const mB = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), trimMatB);
    const mC = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), trimMatC);
    root.add(paintMesh, mA, mB, mC);

    const batch = batchStaticMeshes(root, {
      includeNamedMeshes: true,
      minBucketSize: 1,
      mergeByColor: true,
      excludeFromColorMergeMaterials: new Set<THREE.Material>([paintMat]),
    });

    try {
      // 1 batch for preserved paintMat + 1 color-merged batch for the 3 trim materials = 2 total batches
      expect(batch.batchCount).toBe(2);
      expect(batch.colorGroupCount).toBe(1);
      const preservedBatch = batch.mergedMeshes.find((m) => m.material === paintMat);
      expect(preservedBatch).toBeTruthy();
    } finally {
      batch.dispose();
      paintMat.dispose();
      trimMatA.dispose();
      trimMatB.dispose();
      trimMatC.dispose();
    }
  });

  it('exposes setQuality on StreetPropsHandle without throwing across LOW and HIGH transitions', async () => {
    const handle = buildDipatiUkurStreetProps({ groundY: 1.26, shiftX: DIPATI_UKUR_SHIFT_X });
    await handle.ready;
    expect(() => handle.setQuality('LOW')).not.toThrow();
    expect(() => handle.setQuality('MEDIUM')).not.toThrow();
    expect(() => handle.setQuality('HIGH')).not.toThrow();
    handle.dispose();
  });
});
