import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildUnikommartAlfamart } from './UnikommartBuilder';
import {
  createUnikommartInteriorAssetLoader,
  UNIKOMMART_ASSET_URLS,
} from './UnikommartInteriorAssets';

describe('Unikommart open-source CC0 interior GLB assets', () => {
  it('registers all 19 CC0 Kenney retail & food GLB URLs under /models/unikommart/', () => {
    const entries = Object.entries(UNIKOMMART_ASSET_URLS);
    expect(entries.length).toBe(19);

    for (const [, publicUrl] of entries) {
      expect(publicUrl.startsWith('/models/unikommart/')).toBe(true);
      expect(publicUrl.endsWith('.glb')).toBe(true);
    }
  });

  it('mounts UnikommartInteriorGlbAssets container and starts/disposes safely in headless jsdom', async () => {
    const handle = buildUnikommartAlfamart({ y: 1.26, anchorX: -23.2, anchorZ: -4.7 });
    expect(handle.interiorAssetsGroup.name).toBe('UnikommartInteriorGlbAssets');
    expect(handle.group.getObjectByName('UnikommartInteriorGlbAssets')).toBe(
      handle.interiorAssetsGroup
    );

    const standaloneGroup = new THREE.Group();
    const loader = createUnikommartInteriorAssetLoader(standaloneGroup, [
      { asset: 'coffeeMachine', x: 1, y: 1.7, z: -6.9, targetHeight: 0.42 },
      { asset: 'soda', x: 2, y: 1.54, z: 3, targetHeight: 0.22, tintHex: 0xfef3c7 },
    ]);

    await expect(handle.startLoadingInteriorAssets()).resolves.toBeUndefined();
    await expect(loader.startLoading()).resolves.toBeUndefined();
    expect(() => loader.dispose()).not.toThrow();
    expect(() => handle.dispose()).not.toThrow();
  });
});
