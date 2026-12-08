import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { canLoadRuntimeSignTextures, createSignTextureBinder } from './signTextureLoader';

const brandAssetFiles = import.meta.glob('/public/textures/unikom/brands/*.{jpg,jpeg,png,webp}');
const lab3dSourceFiles = import.meta.glob('/src/lab3d/*.ts', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

describe('signTextureLoader', () => {
  it('safely skips runtime image loading under JSDOM without mutating fallback material', () => {
    expect(canLoadRuntimeSignTextures()).toBe(false);

    const tracked: THREE.Texture[] = [];
    const binder = createSignTextureBinder((t) => {
      if (t) tracked.push(t);
      return t;
    });

    const fallbackTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: fallbackTex,
      emissiveMap: fallbackTex,
    });

    expect(() =>
      binder.bind('/textures/unikom/brands/indomaret_fascia.jpg', mat, { alsoEmissiveMap: true })
    ).not.toThrow();
    expect(mat.map).toBe(fallbackTex);
    expect(mat.emissiveMap).toBe(fallbackTex);
    expect(tracked).toHaveLength(0);

    binder.markDisposed();
    mat.dispose();
    fallbackTex.dispose();
  });

  it('ensures every /textures/unikom/brands/* asset referenced in src/lab3d exists in public/textures/unikom/brands/', () => {
    const referencedUrls = new Set<string>();
    const pattern = /\/textures\/unikom\/brands\/[a-z0-9_-]+\.(?:jpg|jpeg|png|webp)/gi;

    for (const [filePath, source] of Object.entries(lab3dSourceFiles)) {
      if (filePath.endsWith('.test.ts')) continue;
      const matches = source.match(pattern);
      if (matches) {
        for (const m of matches) referencedUrls.add(m);
      }
    }

    expect(referencedUrls.size).toBeGreaterThanOrEqual(11);

    for (const url of referencedUrls) {
      const expectedPublicKey = `/public${url}`;
      expect(
        Object.prototype.hasOwnProperty.call(brandAssetFiles, expectedPublicKey),
        `Missing brand texture file: ${expectedPublicKey}`
      ).toBe(true);
    }
  });
});
