import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { batchStaticMeshes, freezeStaticTransforms } from './scenePerfUtils';
import { createAtmosphericSkyDome } from './GraphicsEnvironment';

describe('scenePerfUtils', () => {
  it('merges static unnamed opaque meshes sharing material and shadow flags while preserving exclusions', () => {
    const root = new THREE.Group();
    const sharedMat = new THREE.MeshStandardMaterial({ color: 0x336699 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.4,
    });

    // 4 static unnamed boxes sharing sharedMat -> should merge into 1 draw call
    for (let i = 0; i < 4; i += 1) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sharedMat);
      m.position.set(i * 2, 0.5, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      root.add(m);
    }

    // 2 transparent meshes -> must NOT be merged (preserves back-to-front sorting)
    const pane1 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glassMat);
    const pane2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glassMat);
    root.add(pane1, pane2);

    // Excluded dynamic subtree & interactable hitbox -> must NOT be merged
    const doorPivot = new THREE.Group();
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 0.1), sharedMat);
    doorPivot.add(doorLeaf);
    root.add(doorPivot);

    const hitbox = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sharedMat);
    root.add(hitbox);

    const result = batchStaticMeshes(root, {
      excludeSubtrees: [doorPivot],
      excludeObjects: [hitbox],
      batchNamePrefix: 'TestBatch',
    });

    expect(result.sourceMeshCount).toBe(4);
    expect(result.batchCount).toBe(1);
    expect(result.mergedMeshes[0].name).toBe('TestBatch-0');
    expect(result.mergedMeshes[0].castShadow).toBe(true);
    expect(result.mergedMeshes[0].receiveShadow).toBe(true);
    expect(result.mergedMeshes[0].matrixAutoUpdate).toBe(false);
    // Transparent panes, doorPivot child, and hitbox remain untouched in scene graph
    expect(pane1.parent).toBe(root);
    expect(pane2.parent).toBe(root);
    expect(doorLeaf.parent).toBe(doorPivot);
    expect(hitbox.parent).toBe(root);

    result.dispose();
    sharedMat.dispose();
    glassMat.dispose();
  });

  it('freezes static transforms while keeping dynamic subtrees and their ancestor chain dynamic', () => {
    const root = new THREE.Group();
    const staticChild = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial()
    );
    const container = new THREE.Group();
    const dynamicPivot = new THREE.Group();
    const dynamicChild = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial()
    );
    dynamicPivot.add(dynamicChild);
    container.add(dynamicPivot);
    root.add(staticChild, container);

    freezeStaticTransforms(root, [dynamicPivot]);

    expect(staticChild.matrixAutoUpdate).toBe(false);
    expect(root.matrixAutoUpdate).toBe(true);
    expect(container.matrixAutoUpdate).toBe(true);
    expect(dynamicPivot.matrixAutoUpdate).toBe(true);
    expect(dynamicChild.matrixAutoUpdate).toBe(true);
  });

  it('scales atmospheric sky dome cloud shader cost across LOW and HIGH graphics quality cleanly', () => {
    const sky = createAtmosphericSkyDome(new THREE.Vector3(-20, 32, 36));
    expect(sky.material.uniforms.uCloudDetail.value).toBe(1.0);

    sky.setQuality('LOW');
    expect(sky.material.uniforms.uCloudDetail.value).toBe(0.0);

    sky.setQuality('HIGH');
    expect(sky.material.uniforms.uCloudDetail.value).toBe(1.0);

    expect(() => sky.dispose()).not.toThrow();
  });

  it('sanitizes degenerate zero and NaN vertex normals during static batching so PBR shaders never emit NaN', () => {
    const root = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    for (let i = 0; i < 2; i += 1) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3)
      );
      geo.setAttribute(
        'normal',
        new THREE.Float32BufferAttribute([0, 0, 0, Number.NaN, 0, 0, 0, 0, 1], 3)
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.x = i * 2;
      root.add(mesh);
    }

    const res = batchStaticMeshes(root, { batchNamePrefix: 'SanitizeNormBatch' });
    expect(res.batchCount).toBe(1);
    const mergedNormal = res.mergedGeometries[0].getAttribute('normal');
    for (let i = 0; i < mergedNormal.count; i += 1) {
      const nx = mergedNormal.getX(i);
      const ny = mergedNormal.getY(i);
      const nz = mergedNormal.getZ(i);
      const lenSq = nx * nx + ny * ny + nz * nz;
      expect(Number.isFinite(lenSq)).toBe(true);
      expect(lenSq).toBeGreaterThan(0.5);
    }

    res.dispose();
    mat.dispose();
  });
});
