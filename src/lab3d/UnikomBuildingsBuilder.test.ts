import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildUnikomCampusBuildings } from './UnikomBuildingsBuilder';

describe('UnikomBuildingsBuilder (1:1 Gedung Baru & Gedung Miracle)', () => {
  it('builds Gedung Miracle and Gedung Baru Smart Building landmarks on the West side of Jl. Dipati Ukur', () => {
    const handle = buildUnikomCampusBuildings({ groundY: -0.14 });

    expect(handle.miracleGroup.name).toBe('UnikomMiracleWing');
    expect(handle.smartBuildingGroup.name).toBe('GedungBaruUnikomSmartBuilding');
    expect(handle.group.getObjectByName('UnikomMiracleCenterTower')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMiracleLeftWingBody')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMiracleMainBody')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartBuildingGraniteBase')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartBuildingTowerCore')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMonumentSign')).toBeDefined();

    handle.group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(handle.group);
    // Must stay strictly West of Jl. Dipati Ukur asphalt (x <= -46.8) and North of z = -25
    expect(bounds.max.x).toBeLessThanOrEqual(-46.8);
    expect(bounds.max.z).toBeLessThanOrEqual(-25.0);
    // Smart Building rises well above Miracle (over 38m tall)
    expect(bounds.max.y).toBeGreaterThan(38.0);

    expect(() => handle.dispose()).not.toThrow();
  });
});
