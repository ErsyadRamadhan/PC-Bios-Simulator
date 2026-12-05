import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  buildKampusDagoFrontParking,
  buildKampusDagoOppositeKiosks,
} from './KampusDagoFrontAndKiosksBuilder';

describe('KampusDagoFrontAndKiosksBuilder (1:1 Photos 1-4)', () => {
  it('builds Photo 1 Kampus Dago open front parking with staghorn-fern trees and zero Upper Car Lot intrusion', () => {
    const front = buildKampusDagoFrontParking({ y: 1.18, swY: 1.26 });

    expect(front.group.name).toBe('KampusDagoMainGate');
    expect(front.group.getObjectByName('StaghornFernCluster')).toBeDefined();

    front.group.updateMatrixWorld(true);
    const intruding: string[] = [];
    const box = new THREE.Box3();
    front.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      box.setFromObject(mesh);
      // Must never intrude into Upper Car Lot (x > -24.5 when z in 31..40)
      if (box.max.x > -24.6 && box.max.z > 31.0 && box.min.z < 40.0) {
        intruding.push(mesh.name || 'unnamed');
      }
    });
    expect(intruding).toEqual([]);
    expect(() => front.dispose()).not.toThrow();
  });

  it('builds Photos 2-4 1:1 row of 5 opposite kiosks West of Jl. Dipati Ukur asphalt', () => {
    const kiosks = buildKampusDagoOppositeKiosks({ swY: 1.26 });

    expect(kiosks.group.name).toBe('KampusDagoOppositeKiosks');
    expect(kiosks.group.getObjectByName('KiosFamilyPhotocopy')).toBeDefined();
    expect(kiosks.group.getObjectByName('GerobakKacaBlueTarp')).toBeDefined();
    expect(kiosks.group.getObjectByName('KiosHijauTanggaBiru')).toBeDefined();
    expect(kiosks.group.getObjectByName('TanggaPutarBiruKios')).toBeDefined();
    expect(kiosks.group.getObjectByName('KiosMetroPrinting')).toBeDefined();
    expect(kiosks.group.getObjectByName('KiosSambalManggaCakKohar')).toBeDefined();
    expect(kiosks.group.getObjectByName('KiosCanonDigitalCopier')).toBeDefined();

    kiosks.group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(kiosks.group);
    // Must stay strictly West of Jl. Dipati Ukur roadway (asphalt starts at x = -43.7)
    expect(bounds.max.x).toBeLessThanOrEqual(-44.2);

    expect(() => kiosks.dispose()).not.toThrow();
  });
});
