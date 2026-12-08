import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import type { GraphicsQuality } from '../store/useLabStore';

export type PostProcessSceneMode = 'LAB' | 'COURTYARD' | 'BETUAH' | 'CLUB';

const CinematicFinishShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uVignetteStrength: { value: 0.12 },
    uSaturation: { value: 1.2 },
    uVibrance: { value: 0.28 },
    uContrast: { value: 1.08 },
    uSharpenAmount: { value: 0.14 },
    uWarmth: { value: 0.022 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uVignetteStrength;
    uniform float uSaturation;
    uniform float uVibrance;
    uniform float uContrast;
    uniform float uSharpenAmount;
    uniform float uWarmth;
    varying vec2 vUv;

    vec3 safeRgb(vec3 c) {
      return vec3(
        (c.r >= 0.0 && c.r <= 4.0) ? c.r : 0.0,
        (c.g >= 0.0 && c.g <= 4.0) ? c.g : 0.0,
        (c.b >= 0.0 && c.b <= 4.0) ? c.b : 0.0
      );
    }

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 col = safeRgb(base.rgb);

      // Subtle contrast-adaptive micro-sharpen for crisp foliage, masonry & UI text clarity
      if (uSharpenAmount > 0.001) {
        vec2 texel = 1.0 / max(uResolution, vec2(1.0));
        vec3 n = safeRgb(texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb);
        vec3 s = safeRgb(texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb);
        vec3 e = safeRgb(texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb);
        vec3 w = safeRgb(texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb);
        vec3 blur = (n + s + e + w) * 0.25;
        vec3 detail = col - blur;
        // Clamp detail to avoid haloing on high-contrast edges
        detail = clamp(detail, vec3(-0.08), vec3(0.08));
        col += detail * uSharpenAmount;
      }

      // Filmic subtle contrast S-curve around mid-gray (eliminates milky washed-out haze)
      col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);

      // Rich global saturation + selective vibrance (vivid reds, yellows, foliage greens & tropical sky)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC - minC;
      col = mix(vec3(luma), col, uSaturation + uVibrance * (1.0 - sat));

      // Gentle warm sunlit highlights / neutral-deep shadows split-tone (keeps dark green foliage & bark earthy)
      float hiWeight = smoothstep(0.45, 0.95, luma);
      float shWeight = 1.0 - smoothstep(0.05, 0.5, luma);
      col += vec3(uWarmth, uWarmth * 0.45, -uWarmth * 0.4) * hiWeight;
      col += vec3(0.0, 0.0, uWarmth * 0.14) * shWeight;

      // Soft optical lens vignette
      vec2 centered = vUv * 2.0 - 1.0;
      float distSq = dot(centered, centered);
      float vig = 1.0 - smoothstep(0.45, 1.85, distSq) * uVignetteStrength;
      col *= vig;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), base.a);
    }
  `,
};

export interface PostProcessingHandle {
  isActive: () => boolean;
  setSize: (width: number, height: number, pixelRatio: number) => void;
  applyQuality: (quality: GraphicsQuality) => void;
  setMode: (mode: PostProcessSceneMode) => void;
  render: (bypassForCutout: boolean) => void;
  dispose: () => void;
}

/**
 * Cinematic WebGL2 MSAA EffectComposer (Selective Bloom + ACES Output + Filmic Micro-Sharpen/Grade).
 * Automatically bypasses cleanly on LOW quality or whenever hardware CSS3D alpha cutouts (YouTube/TV) are active.
 */
export function createPostProcessingPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  initialQuality: GraphicsQuality
): PostProcessingHandle | null {
  try {
    const isWebGL2 = renderer.capabilities.isWebGL2;
    const renderTarget = new THREE.WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
      type: isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
      samples: isWebGL2 ? 2 : 0,
      depthBuffer: true,
    });

    const composer = new EffectComposer(renderer, renderTarget);
    const renderPass = new RenderPass(scene, camera);
    // Run UnrealBloomPass at 0.5x internal resolution: soft Gaussian bloom is visually
    // identical while slashing fullscreen bloom fillrate & mip-chain bandwidth by 75%.
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5))),
      0.22, // strength
      0.52, // radius
      0.92 // high threshold: only bright sun/sky/LEDs/portal glow
    );
    // Guard UnrealBloomPass against HalfFloat NaN/Infinity pixels that would otherwise
    // flood the 5-level Gaussian pyramid and flash the entire screen dark-navy on HIGH/ULTRA.
    const bloomInternals = bloomPass as unknown as {
      materialHighPassFilter?: THREE.ShaderMaterial;
      blendMaterial?: THREE.ShaderMaterial;
    };
    if (bloomInternals.materialHighPassFilter?.fragmentShader) {
      bloomInternals.materialHighPassFilter.fragmentShader =
        bloomInternals.materialHighPassFilter.fragmentShader.replace(
          'vec4 texel = texture2D( tDiffuse, vUv );',
          `vec4 texel = texture2D( tDiffuse, vUv );
          texel.r = (texel.r >= 0.0 && texel.r <= 12.0) ? texel.r : 0.0;
          texel.g = (texel.g >= 0.0 && texel.g <= 12.0) ? texel.g : 0.0;
          texel.b = (texel.b >= 0.0 && texel.b <= 12.0) ? texel.b : 0.0;
          texel.a = (texel.a >= 0.0 && texel.a <= 1.0) ? texel.a : 1.0;`
        );
      bloomInternals.materialHighPassFilter.needsUpdate = true;
    }
    if (bloomInternals.blendMaterial) {
      bloomInternals.blendMaterial.fragmentShader = /* glsl */ `
        uniform float opacity;
        uniform sampler2D tDiffuse;
        varying vec2 vUv;
        void main() {
          vec4 texel = texture2D( tDiffuse, vUv );
          texel.r = (texel.r >= 0.0 && texel.r <= 6.0) ? texel.r : 0.0;
          texel.g = (texel.g >= 0.0 && texel.g <= 6.0) ? texel.g : 0.0;
          texel.b = (texel.b >= 0.0 && texel.b <= 6.0) ? texel.b : 0.0;
          texel.a = (texel.a >= 0.0 && texel.a <= 1.0) ? texel.a : 1.0;
          gl_FragColor = opacity * texel;
        }
      `;
      bloomInternals.blendMaterial.needsUpdate = true;
    }
    const outputPass = new OutputPass();
    const finishPass = new ShaderPass(CinematicFinishShader);

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    composer.addPass(finishPass);

    let enabled = initialQuality !== 'LOW';
    let currentQuality: GraphicsQuality = initialQuality;
    let currentMode: PostProcessSceneMode = 'LAB';

    const syncTuning = () => {
      const isUltra = currentQuality === 'ULTRA';
      const isHigh = currentQuality === 'HIGH';
      const isMed = currentQuality === 'MEDIUM';

      enabled = currentQuality !== 'LOW';
      bloomPass.enabled = isHigh || isUltra;

      if (currentMode === 'CLUB') {
        bloomPass.threshold = 0.8;
        bloomPass.strength = isUltra ? 0.48 : 0.38;
        bloomPass.radius = 0.62;
        finishPass.uniforms.uVignetteStrength.value = 0.24;
        finishPass.uniforms.uSaturation.value = 1.28;
        finishPass.uniforms.uVibrance.value = 0.28;
        finishPass.uniforms.uContrast.value = 1.09;
        finishPass.uniforms.uWarmth.value = -0.01;
      } else if (currentMode === 'COURTYARD') {
        // High HDR threshold + crisp filmic contrast so outdoor foliage, bark & pavers stay deep and grounded
        bloomPass.threshold = 1.85;
        bloomPass.strength = isUltra ? 0.14 : 0.10;
        bloomPass.radius = 0.40;
        finishPass.uniforms.uVignetteStrength.value = isUltra ? 0.13 : 0.11;
        finishPass.uniforms.uSaturation.value = 1.14;
        finishPass.uniforms.uVibrance.value = 0.22;
        finishPass.uniforms.uContrast.value = 1.13;
        finishPass.uniforms.uWarmth.value = 0.012;
      } else if (currentMode === 'BETUAH') {
        bloomPass.threshold = 1.80;
        bloomPass.strength = isUltra ? 0.14 : 0.10;
        bloomPass.radius = 0.40;
        finishPass.uniforms.uVignetteStrength.value = 0.11;
        finishPass.uniforms.uSaturation.value = 1.14;
        finishPass.uniforms.uVibrance.value = 0.22;
        finishPass.uniforms.uContrast.value = 1.11;
        finishPass.uniforms.uWarmth.value = 0.014;
      } else {
        // LAB interior: crisp readable monitors, rich color depth without pale haze
        bloomPass.threshold = 1.45;
        bloomPass.strength = isUltra ? 0.18 : 0.13;
        bloomPass.radius = 0.38;
        finishPass.uniforms.uVignetteStrength.value = 0.08;
        finishPass.uniforms.uSaturation.value = 1.15;
        finishPass.uniforms.uVibrance.value = 0.24;
        finishPass.uniforms.uContrast.value = 1.07;
        finishPass.uniforms.uWarmth.value = 0.015;
      }

      finishPass.uniforms.uSharpenAmount.value = isUltra ? 0.18 : isHigh ? 0.13 : isMed ? 0.08 : 0;
    };

    const setSize = (w: number, h: number, pixelRatio: number) => {
      const safeW = Math.max(1, w);
      const safeH = Math.max(1, h);
      composer.setPixelRatio(pixelRatio);
      composer.setSize(safeW, safeH);
      const bloomW = Math.max(1, Math.floor(safeW * pixelRatio * 0.5));
      const bloomH = Math.max(1, Math.floor(safeH * pixelRatio * 0.5));
      bloomPass.resolution.set(bloomW, bloomH);
      bloomPass.setSize(bloomW, bloomH);
      finishPass.uniforms.uResolution.value.set(safeW * pixelRatio, safeH * pixelRatio);
    };

    syncTuning();
    setSize(width, height, renderer.getPixelRatio());

    let cssFallbackApplied = false;
    const setCssFallback = (active: boolean) => {
      if (cssFallbackApplied === active) return;
      cssFallbackApplied = active;
      renderer.domElement.style.filter = active ? 'saturate(1.22) contrast(1.06)' : '';
    };

    return {
      isActive: () => enabled,
      setSize,
      applyQuality: (quality: GraphicsQuality) => {
        currentQuality = quality;
        syncTuning();
      },
      setMode: (mode: PostProcessSceneMode) => {
        if (mode === currentMode) return;
        currentMode = mode;
        syncTuning();
      },
      render: (bypassForCutout: boolean) => {
        if (!enabled || bypassForCutout) {
          setCssFallback(true);
          renderer.render(scene, camera);
          return;
        }
        setCssFallback(false);
        composer.render();
      },
      dispose: () => {
        setCssFallback(false);
        bloomPass.dispose();
        outputPass.dispose();
        finishPass.dispose();
        composer.dispose();
        renderTarget.dispose();
      },
    };
  } catch {
    return null;
  }
}
