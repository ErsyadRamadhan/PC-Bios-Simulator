import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { batchStaticMeshes, splitMultiMaterialMeshes } from './scenePerfUtils';

const triCount = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

describe('scenePerfUtils: transparent batching and multi-material splitting', () => {
  it('merges same-material glass panes into one draw call and draws untextured glass after other transparents', () => {
    const root = new THREE.Group();
    const glass = new THREE.MeshStandardMaterial({ color: 0x223140, transparent: true, opacity: 0.5 });
    const decalTex = new THREE.Texture();
    const decal = new THREE.MeshStandardMaterial({ map: decalTex, transparent: true });
    const wall = new THREE.MeshStandardMaterial({ color: 0xffffff });
    for (let i = 0; i < 4; i += 1) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 0.02), glass);
      pane.position.set(i * 1.1, 1, 0);
      root.add(pane);
    }
    for (let i = 0; i < 3; i += 1) {
      const poster = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), decal);
      poster.position.set(i, 1, -1);
      root.add(poster);
    }
    for (let i = 0; i < 2; i += 1) root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), wall));

    // Default: transparent meshes are left alone
    const opaqueOnly = new THREE.Group().add(root.clone(true));
    batchStaticMeshes(opaqueOnly);
    let loose = 0;
    opaqueOnly.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.Material).transparent) loose += 1;
    });
    expect(loose).toBe(7);

    const res = batchStaticMeshes(root, { includeTransparent: true, transparentGlassRenderOrder: 2, batchNamePrefix: 'T' });
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
    });
    expect(meshes).toHaveLength(3);
    expect(res.sourceMeshCount).toBe(9);
    const glassBatch = meshes.find((m) => m.material === glass)!;
    const decalBatch = meshes.find((m) => m.material === decal)!;
    const wallBatch = meshes.find((m) => m.material === wall)!;
    // Same material objects are reused, so material animation keeps working
    expect(glassBatch).toBeDefined();
    expect(triCount(glassBatch.geometry)).toBe(4 * 12);
    expect(glassBatch.renderOrder).toBe(2);
    // Textured see-through signs and opaque walls keep their order
    expect(decalBatch.renderOrder).toBe(0);
    expect(wallBatch.renderOrder).toBe(0);
    // Baked into root space: the glass batch spans all four panes
    glassBatch.geometry.computeBoundingBox();
    expect(glassBatch.geometry.boundingBox!.max.x).toBeCloseTo(3.3 + 0.5, 5);
    expect(glassBatch.geometry.boundingBox!.min.x).toBeCloseTo(-0.5, 5);
  });

  it('keeps an explicit render order of transparent meshes', () => {
    const root = new THREE.Group();
    const glow = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.4 });
    for (let i = 0; i < 2; i += 1) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glow);
      m.renderOrder = 5;
      root.add(m);
    }
    batchStaticMeshes(root, { includeTransparent: true, transparentGlassRenderOrder: 2 });
    const batch = root.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh;
    expect(root.children).toHaveLength(1);
    expect(batch.renderOrder).toBe(5);
  });

  it('splits multi-material meshes into single-material meshes that look the same and can be batched', () => {
    const root = new THREE.Group();
    const face = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const side = new THREE.MeshStandardMaterial({ color: 0x333333 });
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(1, 0);
    shape.lineTo(1, 1);
    shape.lineTo(0, 1);
    shape.closePath();
    const glyph = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false });
    const before = new THREE.Box3();
    let trisBefore = 0;
    for (let i = 0; i < 3; i += 1) {
      const letter = new THREE.Mesh(glyph, [face, side]);
      letter.position.set(i * 1.5, 2, 0);
      letter.rotation.y = 0.3;
      letter.castShadow = true;
      root.add(letter);
      trisBefore += triCount(glyph);
    }
    const named = new THREE.Mesh(glyph, [face, side]);
    named.name = 'KeepMe';
    root.add(named);
    const excludedGroup = new THREE.Group();
    excludedGroup.add(new THREE.Mesh(glyph, [face, side]));
    root.add(excludedGroup);
    root.updateMatrixWorld(true);
    for (const c of root.children.slice(0, 3)) before.expandByObject(c);

    expect(splitMultiMaterialMeshes(root, [excludedGroup])).toBe(3);
    // Named and excluded meshes are untouched
    expect(Array.isArray(named.material)).toBe(true);
    expect(Array.isArray((excludedGroup.children[0] as THREE.Mesh).material)).toBe(true);

    const pieces = root.children.filter((c) => (c as THREE.Mesh).isMesh && !c.name) as THREE.Mesh[];
    expect(pieces).toHaveLength(6);
    root.updateMatrixWorld(true);
    const after = new THREE.Box3();
    let trisAfter = 0;
    for (const p of pieces) {
      expect(Array.isArray(p.material)).toBe(false);
      expect(p.castShadow).toBe(true);
      after.expandByObject(p);
      trisAfter += triCount(p.geometry);
    }
    expect(trisAfter).toBe(trisBefore);
    expect(after.min.distanceTo(before.min)).toBeLessThan(1e-5);
    expect(after.max.distanceTo(before.max)).toBeLessThan(1e-5);
    expect(pieces.filter((p) => p.material === face)).toHaveLength(3);
    expect(pieces.filter((p) => p.material === side)).toHaveLength(3);

    // After the split the letters batch down to one draw call per material
    batchStaticMeshes(root, { excludeSubtrees: [excludedGroup] });
    const loose = root.children.filter((c) => (c as THREE.Mesh).isMesh && !c.name);
    expect(loose).toHaveLength(0);
    const batches = root.children.filter((c) => /Batch-\d+$/.test(c.name));
    expect(batches).toHaveLength(2);
  });
});
