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
    // Must clear Masjid Baiturrahman south wall (z = 8.75) and meet shifted Canon imageRUNNER (z = 33.4)
    expect(bounds.min.z).toBeGreaterThanOrEqual(8.75);
    expect(bounds.max.z).toBeLessThanOrEqual(33.7);

    expect(() => row.dispose()).not.toThrow();
  });
});
