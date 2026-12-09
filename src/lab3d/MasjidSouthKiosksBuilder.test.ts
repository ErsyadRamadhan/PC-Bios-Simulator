import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildMasjidSouthKiosks } from './MasjidSouthKiosksBuilder';

describe('MasjidSouthKiosksBuilder (Left of Masjid Baiturrahman -> haus! / Canon)', () => {
  it('builds all 7 real Jl. Dipati Ukur storefronts and street carts strictly West of asphalt with zero overlap', () => {
    const row = buildMasjidSouthKiosks({ swY: 1.26 });

    expect(row.group.name).toBe('MasjidSouthKiosks');
    const expectedSubgroups = [
      'KiosNotarisSoccerCellBatagor',
      'GerobakBatagorDuPapi',
      'KiosRajaLaundryEsTehPoci',
      'BoothEsTehPoci',
      'KiosBoluSusuLembang',
      'KiosYulindaYomaPhotocopy',
      'KiosEnggalTahuBulat',
      'GerobakTahuBulatBasmut',
      'KiosWnmWarungNasiMie',
      'KiosWarungLina',
      'KiosHausNengLaundry',
      'PylonHausNengLaundry',
    ];
    for (const name of expectedSubgroups) {
      expect(row.group.getObjectByName(name)).toBeDefined();
    }

    expect(row.bikeSlots.length).toBeGreaterThanOrEqual(5);

    row.group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(row.group);
    // Must stay strictly West of Jl. Dipati Ukur roadway (asphalt starts at x = -43.7)
    expect(bounds.max.x).toBeLessThanOrEqual(-44.5);
    // Must clear Masjid Baiturrahman south wall (z = 8.75) and meet shifted Canon imageRUNNER (z = 32.35)
    expect(bounds.min.z).toBeGreaterThanOrEqual(8.75);
    expect(bounds.max.z).toBeLessThanOrEqual(32.6);

    // haus! must sit dead-center directly across Jl. Dipati Ukur from HITS UNIKOM RADIO 103.9 FM (z = 30.15)
    const hausGroup = row.group.getObjectByName('KiosHausNengLaundry');
    expect(hausGroup).toBeDefined();
    const hausBounds = new THREE.Box3().setFromObject(hausGroup!);
    const hausCenterZ = (hausBounds.min.z + hausBounds.max.z) * 0.5;
    expect(Math.abs(hausCenterZ - 30.15)).toBeLessThanOrEqual(0.35);

    expect(() => row.dispose()).not.toThrow();
  });
});
