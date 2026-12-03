import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  CAR_VARIANT_PROFILES,
  createOpenSourceCarManager,
  OPEN_SOURCE_CAR_URLS,
} from './OpenSourceCarLoader';

describe('OpenSourceCarLoader', () => {
  it('exposes all 4 open-source vehicle GLB URLs and valid alignment profiles', () => {
    expect(OPEN_SOURCE_CAR_URLS.sedan).toBe('/models/vehicles/car-sedan.glb');
    expect(OPEN_SOURCE_CAR_URLS.hatchback).toBe('/models/vehicles/car-hatchback.glb');
    expect(OPEN_SOURCE_CAR_URLS.suv).toBe('/models/vehicles/car-suv.glb');
    expect(OPEN_SOURCE_CAR_URLS.van).toBe('/models/vehicles/car-van.glb');

    for (const variant of ['SEDAN', 'HATCHBACK', 'SUV', 'MPV', 'VAN'] as const) {
      const profile = CAR_VARIANT_PROFILES[variant];
      expect(profile.defaultLength).toBeGreaterThan(3.0);
      expect(profile.paintMaterialNames.length).toBeGreaterThan(0);
      expect(profile.glassMaterialNames.length).toBeGreaterThan(0);
    }
  });

  it('registers car slots and disposes safely without errors in headless jsdom', () => {
    const manager = createOpenSourceCarManager();
    const carRoot = new THREE.Group();
    const fallbackGroup = new THREE.Group();
    carRoot.add(fallbackGroup);

    manager.registerSlot({
      carRoot,
      fallbackGroup,
      variant: 'SUV',
      bodyHex: 0xc8ced6,
      rimStyle: 'SILVER_ALLOY',
    });

    expect(() => manager.startLoading()).not.toThrow();
    expect(() => manager.dispose()).not.toThrow();
    // In jsdom, procedural fallback remains intact for structural layout tests
    expect(fallbackGroup.visible).toBe(true);
  });
});
