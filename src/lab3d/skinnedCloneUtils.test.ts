import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { describe, expect, it } from 'vitest';
import {
  CHARACTER_EYE_LOD_DISTANCE,
  CHARACTER_TEETH_LOD_DISTANCE,
  collectCharacterDetailLod,
  shareClonedSkeletons,
  updateCharacterDetailLod,
} from './skinnedCloneUtils';

function makeSkinnedGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
  const count = geo.getAttribute('position').count;
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) skinWeight[i * 4] = 1;
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
  return geo;
}

/** Character like a Ready Player Me avatar: several skinned meshes driven by ONE skeleton, plus a prop on its own rig. */
function makeCharacterTemplate(): THREE.Group {
  const root = new THREE.Group();
  const hips = new THREE.Bone();
  hips.name = 'Hips';
  const spine = new THREE.Bone();
  spine.name = 'Spine';
  spine.position.y = 0.4;
  const head = new THREE.Bone();
  head.name = 'Head';
  head.position.y = 0.5;
  hips.add(spine);
  spine.add(head);
  root.add(hips);
  root.updateMatrixWorld(true);

  const bodySkeleton = new THREE.Skeleton([hips, spine, head]);
  for (const name of ['Wolf3D_Head', 'Wolf3D_Body', 'EyeLeft', 'EyeRight', 'Wolf3D_Teeth']) {
    const mesh = new THREE.SkinnedMesh(makeSkinnedGeometry(), new THREE.MeshBasicMaterial());
    mesh.name = name;
    root.add(mesh);
    mesh.bind(bodySkeleton);
  }

  // Separate rig driving only two of the bones: must never be merged into the body skeleton
  const propSkeleton = new THREE.Skeleton([spine, head]);
  const prop = new THREE.SkinnedMesh(makeSkinnedGeometry(), new THREE.MeshBasicMaterial());
  prop.name = 'Backpack';
  root.add(prop);
  prop.bind(propSkeleton);
  return root;
}

function skinnedMeshes(root: THREE.Object3D): THREE.SkinnedMesh[] {
  const out: THREE.SkinnedMesh[] = [];
  root.traverse((n) => {
    if ((n as THREE.SkinnedMesh).isSkinnedMesh) out.push(n as THREE.SkinnedMesh);
  });
  return out;
}

describe('shareClonedSkeletons', () => {
  it('collapses the per-mesh skeletons created by SkeletonUtils.clone into one per rig', () => {
    const template = makeCharacterTemplate();
    const cloned = cloneSkinned(template);
    const before = skinnedMeshes(cloned);
    expect(new Set(before.map((m) => m.skeleton)).size).toBe(6); // one skeleton per mesh after clone

    const bindBefore = before.map((m) => m.bindMatrix.clone());
    const removed = shareClonedSkeletons(cloned);

    const after = skinnedMeshes(cloned);
    expect(removed).toBe(4);
    expect(new Set(after.map((m) => m.skeleton)).size).toBe(2); // body rig + prop rig

    const body = after.filter((m) => m.name !== 'Backpack');
    const prop = after.find((m) => m.name === 'Backpack')!;
    expect(new Set(body.map((m) => m.skeleton)).size).toBe(1);
    expect(prop.skeleton).not.toBe(body[0].skeleton);
    expect(prop.skeleton.bones).toHaveLength(2);

    // Shared skeleton drives the CLONED bones (never the template's) and every mesh keeps its own bind matrix
    const clonedHips = cloned.getObjectByName('Hips');
    expect(body[0].skeleton.bones[0]).toBe(clonedHips);
    expect(body[0].skeleton.bones[0]).not.toBe(template.getObjectByName('Hips'));
    after.forEach((m, i) => expect(m.bindMatrix.equals(bindBefore[i])).toBe(true));

    // Template is untouched and a second pass is a no-op
    expect(new Set(skinnedMeshes(template).map((m) => m.skeleton)).size).toBe(2);
    expect(shareClonedSkeletons(cloned)).toBe(0);
  });

  it('produces identical bone matrices to the unshared clone when the rig is posed', () => {
    const template = makeCharacterTemplate();
    const reference = cloneSkinned(template);
    const shared = cloneSkinned(template);
    shareClonedSkeletons(shared);

    for (const root of [reference, shared]) {
      root.getObjectByName('Spine')!.rotation.set(0.4, -0.2, 0.1);
      root.getObjectByName('Head')!.rotation.set(-0.3, 0.5, 0);
      root.position.set(3, 0, -2);
      root.updateMatrixWorld(true);
      skinnedMeshes(root).forEach((m) => m.skeleton.update());
    }
    const ref = skinnedMeshes(reference);
    const got = skinnedMeshes(shared);
    for (let i = 0; i < ref.length; i += 1) {
      expect(Array.from(got[i].skeleton.boneMatrices!)).toEqual(Array.from(ref[i].skeleton.boneMatrices!));
    }
  });
});

describe('character detail LOD', () => {
  it('hides sub-pixel eyes and teeth at range with hysteresis and never touches other meshes', () => {
    const cloned = cloneSkinned(makeCharacterTemplate());
    const lod = collectCharacterDetailLod(cloned);
    expect(lod.eyes.map((m) => m.name).sort()).toEqual(['EyeLeft', 'EyeRight']);
    expect(lod.teeth.map((m) => m.name)).toEqual(['Wolf3D_Teeth']);

    const head = cloned.getObjectByName('Wolf3D_Head')!;
    const eye = cloned.getObjectByName('EyeLeft')!;
    const teeth = cloned.getObjectByName('Wolf3D_Teeth')!;

    updateCharacterDetailLod(lod, 3);
    expect([eye.visible, teeth.visible, head.visible]).toEqual([true, true, true]);

    updateCharacterDetailLod(lod, CHARACTER_TEETH_LOD_DISTANCE + 4);
    expect([eye.visible, teeth.visible, head.visible]).toEqual([true, false, true]);

    updateCharacterDetailLod(lod, CHARACTER_EYE_LOD_DISTANCE + 6);
    expect([eye.visible, teeth.visible, head.visible]).toEqual([false, false, true]);

    // Inside the hysteresis band nothing flips back yet
    updateCharacterDetailLod(lod, CHARACTER_EYE_LOD_DISTANCE + 1);
    expect(eye.visible).toBe(false);
    updateCharacterDetailLod(lod, CHARACTER_EYE_LOD_DISTANCE - 0.5);
    expect(eye.visible).toBe(true);
    updateCharacterDetailLod(lod, CHARACTER_EYE_LOD_DISTANCE + 1);
    expect(eye.visible).toBe(true);

    updateCharacterDetailLod(lod, 2);
    expect([eye.visible, teeth.visible]).toEqual([true, true]);
  });
});
