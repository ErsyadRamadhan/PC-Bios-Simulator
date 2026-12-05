import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildUnikomCampusBuildings } from './UnikomBuildingsBuilder';

describe('UnikomBuildingsBuilder (1:1 Gedung Baru & Gedung Miracle)', () => {
  it('builds 1:1 Gedung Miracle and Gedung Baru Smart Building landmarks on the West side of Jl. Dipati Ukur', () => {
    const handle = buildUnikomCampusBuildings({ groundY: -0.14 });

    expect(handle.miracleGroup.name).toBe('UnikomMiracleWing');
    expect(handle.smartBuildingGroup.name).toBe('GedungBaruUnikomSmartBuilding');
    expect(handle.group.getObjectByName('UnikomMiracleCenterTower')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMiracleLeftWingBody')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMiracleMainBody')).toBeDefined();

    // 1:1 Gedung Baru / Smart Building signature architectural landmarks
    expect(handle.group.getObjectByName('UnikomSmartBuildingGraniteBase')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartBuildingTowerCore')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartSmoothBowedCurtainWall')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartRooftopGlassCanopy')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartPorteCochere')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartSouthTower')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartNorthTower')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartSouthCantileverSkybox')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartFrontGarden')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartStoneLionStatue')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartEagleStatue')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomSmartNorthBillboard')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMonumentSign')).toBeDefined();

    handle.group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(handle.group);
    expect(Number.isFinite(bounds.min.x)).toBe(true);
    expect(Number.isFinite(bounds.max.x)).toBe(true);
    expect(Number.isFinite(bounds.max.y)).toBe(true);
    // Must stay strictly West of Jl. Dipati Ukur asphalt (x <= -46.8) and North of z = -25
    expect(bounds.max.x).toBeLessThanOrEqual(-46.8);
    expect(bounds.max.z).toBeLessThanOrEqual(-25.0);
    // Smart Building curved rooftop glass pavilion rises over 38m tall
    expect(bounds.max.y).toBeGreaterThan(38.0);

    expect(() => handle.dispose()).not.toThrow();
  });
});
