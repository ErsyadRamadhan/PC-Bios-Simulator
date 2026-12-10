import * as THREE from 'three';

/**
 * Exact call emitted once per light type inside three.js `lights_fragment_begin` (r187).
 * Kept as a constant so the patch is a no-op (and reports `false`) if a future three.js changes the chunk.
 */
const RE_DIRECT_CALL =
  'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
const GUARDED_RE_DIRECT_CALL = `if ( directLight.visible ) { ${RE_DIRECT_CALL} }`;
const PATCH_MARKER = '/* dd-skip-invisible-direct-lights */';

/**
 * Skips the per-light BRDF (`RE_Direct`) for lights whose contribution at this fragment is exactly zero.
 *
 * three.js already sets `directLight.visible = false` when a point/spot light's color is zero at the fragment
 * (intensity 0, outside the light's `distance` cutoff, or outside a spot cone), yet still evaluates `RE_Direct`,
 * which then adds `0 * BRDF`. Guarding the call is mathematically identical, keeps NUM_*_LIGHTS unchanged
 * (no program recompiles), and saves the full BRDF cost for lights parked at intensity 0 (Lab, Betuah, basement)
 * on every shaded pixel. Directional/sun lights always report `visible = true`, so they are unaffected.
 *
 * Must run before the first material compiles. Idempotent. Returns true when the chunk is patched.
 */
export function installInvisibleDirectLightSkip(): boolean {
  const chunk = THREE.ShaderChunk.lights_fragment_begin;
  if (chunk.includes(PATCH_MARKER)) return true;
  if (!chunk.includes(RE_DIRECT_CALL)) return false;
  THREE.ShaderChunk.lights_fragment_begin = `${PATCH_MARKER}\n${chunk
    .split(RE_DIRECT_CALL)
    .join(GUARDED_RE_DIRECT_CALL)}`;
  return true;
}
