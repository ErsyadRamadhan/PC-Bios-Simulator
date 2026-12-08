import * as THREE from 'three';

let sharedTextureLoader: THREE.TextureLoader | null = null;

function getSharedTextureLoader(): THREE.TextureLoader {
  if (!sharedTextureLoader) {
    sharedTextureLoader = new THREE.TextureLoader();
  }
  return sharedTextureLoader;
}

export function canLoadRuntimeSignTextures(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    !/jsdom/i.test(navigator.userAgent || '')
  );
}

export interface SignTextureBindOptions {
  alsoEmissiveMap?: boolean;
}

export interface SignTextureBinder {
  bind: (
    url: string,
    mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial,
    opts?: SignTextureBindOptions
  ) => void;
  markDisposed: () => void;
}

/**
 * Runtime async image texture binder for 3D street brand signboards and posters.
 * Keeps existing procedural Canvas2D textures as instant fallbacks, safely skips
 * loading under JSDOM/Vitest, and swaps both `map` and `emissiveMap` (when illuminated).
 */
export function createSignTextureBinder(
  trackTex: <T extends THREE.Texture | null>(t: T) => T
): SignTextureBinder {
  let disposed = false;

  const bind = (
    url: string,
    mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial,
    opts?: SignTextureBindOptions
  ) => {
    if (disposed || !canLoadRuntimeSignTextures()) return;

    const loader = getSharedTextureLoader();
    loader.load(
      url,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.minFilter = THREE.LinearMipmapLinearFilter;
        loadedTex.magFilter = THREE.LinearFilter;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);

        mat.map = loadedTex;
        if ('emissiveMap' in mat && (opts?.alsoEmissiveMap || mat.emissiveMap)) {
          mat.emissiveMap = loadedTex;
        }
        mat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep existing Canvas2D fallback texture on load failure
      }
    );
  };

  const markDisposed = () => {
    disposed = true;
  };

  return { bind, markDisposed };
}
