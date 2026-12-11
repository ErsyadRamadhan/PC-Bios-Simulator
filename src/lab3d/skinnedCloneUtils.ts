import * as THREE from 'three';

function sameBoneSet(a: THREE.Skeleton, b: THREE.Skeleton): boolean {
  if (a.bones.length !== b.bones.length) return false;
  for (let i = 0; i < a.bones.length; i += 1) {
    if (a.bones[i] !== b.bones[i]) return false;
    if (!a.boneInverses[i].equals(b.boneInverses[i])) return false;
  }
  return true;
}

/**
 * `SkeletonUtils.clone()` gives every SkinnedMesh of a cloned character its own `Skeleton`, even when all of them
 * drive the same bones (a Ready Player Me avatar is 10 skinned meshes on one 67-bone rig). The renderer then
 * recomputes the bone matrices and re-uploads a bone texture once per mesh per frame instead of once per character.
 *
 * Rebinds every SkinnedMesh under `root` whose skeleton references the exact same bones (same order, same inverse
 * bind matrices) to one shared `Skeleton`. The skinned result is identical: each mesh keeps its own bind matrix.
 * Returns the number of redundant skeletons removed.
 */
export function shareClonedSkeletons(root: THREE.Object3D): number {
  const shared: THREE.Skeleton[] = [];
  let removed = 0;
  root.traverse((node) => {
    const mesh = node as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh || !mesh.skeleton) return;
    const own = mesh.skeleton;
    for (let i = 0; i < shared.length; i += 1) {
      const candidate = shared[i];
      if (candidate === own) return;
      if (sameBoneSet(candidate, own)) {
        // bind() keeps this mesh's own bindMatrix / bindMatrixInverse and only swaps the skeleton reference
        mesh.bind(candidate, mesh.bindMatrix);
        own.dispose();
        removed += 1;
        return;
      }
    }
    shared.push(own);
  });
  return removed;
}

/** Face parts that shrink below ~1.5 px on a 1080p screen long before the rest of the character does. */
const NPC_EYE_MESH_RE = /^eye(left|right)$/i;
const NPC_TEETH_MESH_RE = /teeth/i;

export interface CharacterDetailLod {
  /** Eyeballs (2.4 cm): sub-pixel beyond `CHARACTER_EYE_LOD_DISTANCE`. */
  eyes: THREE.Object3D[];
  /** Teeth sit inside the closed mouth; only readable in close-up. */
  teeth: THREE.Object3D[];
  eyesVisible: boolean;
  teethVisible: boolean;
}

export const CHARACTER_EYE_LOD_DISTANCE = 18;
export const CHARACTER_TEETH_LOD_DISTANCE = 10;
/** Hysteresis so a character standing on the threshold never flickers. */
const CHARACTER_LOD_HYSTERESIS = 1.5;

export function collectCharacterDetailLod(root: THREE.Object3D): CharacterDetailLod {
  const lod: CharacterDetailLod = { eyes: [], teeth: [], eyesVisible: true, teethVisible: true };
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const name = mesh.name || '';
    if (NPC_EYE_MESH_RE.test(name)) lod.eyes.push(mesh);
    else if (NPC_TEETH_MESH_RE.test(name)) lod.teeth.push(mesh);
  });
  return lod;
}

/** Shows/hides sub-pixel face parts by camera distance (metres). Allocation-free; safe to call every frame. */
export function updateCharacterDetailLod(lod: CharacterDetailLod, distance: number): void {
  const wantEyes = lod.eyesVisible
    ? distance <= CHARACTER_EYE_LOD_DISTANCE + CHARACTER_LOD_HYSTERESIS
    : distance <= CHARACTER_EYE_LOD_DISTANCE;
  if (wantEyes !== lod.eyesVisible) {
    lod.eyesVisible = wantEyes;
    for (let i = 0; i < lod.eyes.length; i += 1) lod.eyes[i].visible = wantEyes;
  }
  const wantTeeth = lod.teethVisible
    ? distance <= CHARACTER_TEETH_LOD_DISTANCE + CHARACTER_LOD_HYSTERESIS
    : distance <= CHARACTER_TEETH_LOD_DISTANCE;
  if (wantTeeth !== lod.teethVisible) {
    lod.teethVisible = wantTeeth;
    for (let i = 0; i < lod.teeth.length; i += 1) lod.teeth[i].visible = wantTeeth;
  }
}
