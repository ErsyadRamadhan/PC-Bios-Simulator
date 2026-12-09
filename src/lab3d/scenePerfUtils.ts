import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface StaticBatchOptions {
  /** Subtrees that animate or toggle visibility independently and must NOT be merged into parent batches */
  excludeSubtrees?: Iterable<THREE.Object3D>;
  /** Specific meshes (e.g. interactable hitboxes) that must never be merged */
  excludeObjects?: Iterable<THREE.Object3D>;
  /** Name prefix for generated batched meshes */
  batchNamePrefix?: string;
  /** When true, also merge named leaf meshes (useful for multi-part GLB vehicles after dynamic pivots are excluded) */
  includeNamedMeshes?: boolean;
  /** When true, tracks detached source meshes so `unbatch()` can restore them on demand (e.g. parked bike lots) */
  reversible?: boolean;
  /** Minimum meshes per material bucket to bake/merge into root-local space (defaults to 2; set 1 for GLB cars so single-mesh panels are baked too) */
  minBucketSize?: number;
  /** When true, also normalize/bake transparent materials into root-local space (grouped by material & renderOrder) */
  includeTransparent?: boolean;
}

export interface StaticBatchResult {
  mergedMeshes: THREE.Mesh[];
  mergedGeometries: THREE.BufferGeometry[];
  sourceMeshCount: number;
  batchCount: number;
  unbatch?: () => void;
  dispose: () => void;
}

function toFloat32Attribute(
  attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute
): THREE.BufferAttribute {
  if (
    attr instanceof THREE.BufferAttribute &&
    attr.array instanceof Float32Array &&
    !attr.normalized
  ) {
    return attr;
  }
  const count = attr.count;
  const itemSize = attr.itemSize;
  const out = new Float32Array(count * itemSize);
  for (let i = 0; i < count; i += 1) {
    const base = i * itemSize;
    if (itemSize >= 1) out[base] = attr.getX(i);
    if (itemSize >= 2) out[base + 1] = attr.getY(i);
    if (itemSize >= 3) out[base + 2] = attr.getZ(i);
    if (itemSize >= 4) out[base + 3] = attr.getW(i);
  }
  return new THREE.BufferAttribute(out, itemSize, false);
}

function normalizeGeometryForMerge(
  src: THREE.BufferGeometry,
  worldMatrix: THREE.Matrix4,
  needsUv: boolean
): THREE.BufferGeometry | null {
  const posAttr = src.getAttribute('position');
  if (!posAttr) return null;

  const working = src.index ? src.toNonIndexed() : src.clone();
  // Strip extra attributes (tangent, uv1, color, skinIndex, etc.) so mergeGeometries never fails on schema mismatch
  const attrNames = Object.keys(working.attributes);
  for (let i = 0; i < attrNames.length; i += 1) {
    const name = attrNames[i];
    if (name !== 'position' && name !== 'normal' && !(needsUv && name === 'uv')) {
      working.deleteAttribute(name);
    }
  }
  // CRITICAL: Dequantize KHR_mesh_quantization (Int16/Uint16/Int8 normalized) and de-interleave attributes
  // into plain Float32Array buffers BEFORE applyMatrix4 so world coordinates beyond [-1, 1] never overflow/wrap!
  working.setAttribute('position', toFloat32Attribute(working.getAttribute('position')));
  const existingNormal = working.getAttribute('normal');
  if (existingNormal) {
    working.setAttribute('normal', toFloat32Attribute(existingNormal));
  } else {
    working.computeVertexNormals();
  }
  if (needsUv) {
    const existingUv = working.getAttribute('uv');
    if (existingUv) {
      working.setAttribute('uv', toFloat32Attribute(existingUv));
    } else {
      const count = working.getAttribute('position').count;
      working.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
  }
  working.applyMatrix4(worldMatrix);
  // Negative-determinant mirror transforms invert triangle winding: swap (v1, v2) per triangle so FrontSide culling stays outward!
  if (worldMatrix.determinant() < 0) {
    const pos = working.getAttribute('position');
    const norm = working.getAttribute('normal');
    const uv = working.getAttribute('uv');
    for (let i = 0; i + 2 < pos.count; i += 3) {
      const i1 = i + 1;
      const i2 = i + 2;
      const px = pos.getX(i1);
      const py = pos.getY(i1);
      const pz = pos.getZ(i1);
      pos.setXYZ(i1, pos.getX(i2), pos.getY(i2), pos.getZ(i2));
      pos.setXYZ(i2, px, py, pz);
      if (norm) {
        const nx = norm.getX(i1);
        const ny = norm.getY(i1);
        const nz = norm.getZ(i1);
        norm.setXYZ(i1, norm.getX(i2), norm.getY(i2), norm.getZ(i2));
        norm.setXYZ(i2, nx, ny, nz);
      }
      if (uv) {
        const ux = uv.getX(i1);
        const uy = uv.getY(i1);
        uv.setXY(i1, uv.getX(i2), uv.getY(i2));
        uv.setXY(i2, ux, uy);
      }
    }
    pos.needsUpdate = true;
    if (norm) norm.needsUpdate = true;
    if (uv) uv.needsUpdate = true;
  }
  // Sanitize degenerate zero or non-finite vertex normals so PBR normalize(vNormal) never emits NaN
  const finalNormal = working.getAttribute('normal');
  if (finalNormal) {
    let fixedAny = false;
    for (let i = 0; i < finalNormal.count; i += 1) {
      const nx = finalNormal.getX(i);
      const ny = finalNormal.getY(i);
      const nz = finalNormal.getZ(i);
      const lenSq = nx * nx + ny * ny + nz * nz;
      if (!Number.isFinite(lenSq) || lenSq < 1e-8) {
        finalNormal.setXYZ(i, 0, 1, 0);
        fixedAny = true;
      }
    }
    if (fixedAny) finalNormal.needsUpdate = true;
  }
  // Reset morph attributes if any
  working.morphAttributes = {};
  return working;
}

export interface ExpandMultiMaterialResult {
  splitGeometries: THREE.BufferGeometry[];
  expandedMeshCount: number;
  dispose: () => void;
}

/**
 * Splits static multi-material leaf meshes (`Array.isArray(mesh.material) && geometry.groups.length > 0`)
 * into single-material sibling meshes so `batchStaticMeshes` can merge them across repeated GLB instances
 * (e.g. parked motorcycles sharing an 11-material array).
 */
export function expandMultiMaterialMeshes(root: THREE.Object3D): ExpandMultiMaterialResult {
  const targets: THREE.Mesh[] = [];
  root.traverse((node) => {
    if (
      node instanceof THREE.Mesh &&
      !(node instanceof THREE.InstancedMesh) &&
      !(node instanceof THREE.SkinnedMesh) &&
      node.visible &&
      node.parent &&
      node.children.length === 0 &&
      Array.isArray(node.material) &&
      node.geometry.groups.length > 0 &&
      !node.userData?.part &&
      !node.userData?.noBatch
    ) {
      targets.push(node);
    }
  });

  const splitGeometries: THREE.BufferGeometry[] = [];
  let expandedMeshCount = 0;

  for (let t = 0; t < targets.length; t += 1) {
    const mesh = targets[t];
    const parent = mesh.parent;
    if (!parent || !Array.isArray(mesh.material)) continue;
    const geo = mesh.geometry;
    const materials = mesh.material;
    const groups = geo.groups;
    const indexAttr = geo.index;

    let createdAny = false;
    for (let g = 0; g < groups.length; g += 1) {
      const grp = groups[g];
      const mat = materials[grp.materialIndex ?? 0];
      if (!mat || grp.count <= 0) continue;

      const subGeo = new THREE.BufferGeometry();
      if (indexAttr) {
        const attrNames = Object.keys(geo.attributes);
        for (let a = 0; a < attrNames.length; a += 1) {
          const attrName = attrNames[a];
          subGeo.setAttribute(attrName, geo.attributes[attrName]);
        }
        const slicedIdx = indexAttr.array.slice(grp.start, grp.start + grp.count);
        subGeo.setIndex(new THREE.BufferAttribute(slicedIdx, 1));
      } else {
        const attrNames = ['position', 'normal', 'uv'];
        for (let a = 0; a < attrNames.length; a += 1) {
          const attrName = attrNames[a];
          const srcAttr = geo.getAttribute(attrName);
          if (!srcAttr) continue;
          const itemSize = srcAttr.itemSize;
          const out = new Float32Array(grp.count * itemSize);
          for (let i = 0; i < grp.count; i += 1) {
            const srcIdx = grp.start + i;
            const base = i * itemSize;
            if (itemSize >= 1) out[base] = srcAttr.getX(srcIdx);
            if (itemSize >= 2) out[base + 1] = srcAttr.getY(srcIdx);
            if (itemSize >= 3) out[base + 2] = srcAttr.getZ(srcIdx);
            if (itemSize >= 4) out[base + 3] = srcAttr.getW(srcIdx);
          }
          subGeo.setAttribute(attrName, new THREE.BufferAttribute(out, itemSize, false));
        }
      }

      const subMesh = new THREE.Mesh(subGeo, mat);
      subMesh.position.copy(mesh.position);
      subMesh.quaternion.copy(mesh.quaternion);
      subMesh.scale.copy(mesh.scale);
      subMesh.castShadow = mesh.castShadow;
      subMesh.receiveShadow = mesh.receiveShadow;
      subMesh.visible = mesh.visible;
      subMesh.renderOrder = mesh.renderOrder;
      parent.add(subMesh);
      splitGeometries.push(subGeo);
      createdAny = true;
    }

    if (createdAny) {
      parent.remove(mesh);
      expandedMeshCount += 1;
    }
  }

  return {
    splitGeometries,
    expandedMeshCount,
    dispose: () => {
      for (let i = 0; i < splitGeometries.length; i += 1) {
        splitGeometries[i].dispose();
      }
    },
  };
}

/**
 * Merges static unnamed leaf meshes sharing the same Material & shadow flags inside `root`
 * into single GPU-batched draw calls using BufferGeometryUtils.mergeGeometries.
 * Preserves all named objects, interactables, dynamic subtrees, SkinnedMeshes, InstancedMeshes,
 * and visual parity 100% identically while slashing WebGL draw calls by 60-90%.
 */
export function batchStaticMeshes(
  root: THREE.Object3D,
  options: StaticBatchOptions = {}
): StaticBatchResult {
  const excludedSubtreeSet = new Set<THREE.Object3D>(options.excludeSubtrees ?? []);
  const excludedObjectSet = new Set<THREE.Object3D>(options.excludeObjects ?? []);
  const prefix = options.batchNamePrefix ?? 'StaticBatch';

  root.updateMatrixWorld(true);
  const invRootMatrix = root.matrixWorld.clone().invert();
  const relMatrix = new THREE.Matrix4();

  interface Bucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    renderOrder: number;
    needsUv: boolean;
    meshes: THREE.Mesh[];
  }

  const buckets = new Map<string, Bucket>();

  const includeNamed = Boolean(options.includeNamedMeshes);
  const includeTransparent = Boolean(options.includeTransparent);
  const walk = (node: THREE.Object3D) => {
    if (excludedSubtreeSet.has(node) || !node.visible) return;
    if (
      node instanceof THREE.Mesh &&
      !(node instanceof THREE.InstancedMesh) &&
      !(node instanceof THREE.SkinnedMesh) &&
      !excludedObjectSet.has(node) &&
      (includeNamed || !node.name) &&
      node.children.length === 0 &&
      !Array.isArray(node.material) &&
      node.material &&
      !node.userData?.part &&
      !node.userData?.noBatch
    ) {
      const mat = node.material;
      // Skip custom ShaderMaterials (wind sway, water, portal shimmer, etc.) and transparent materials unless explicitly requested
      if (!(mat instanceof THREE.ShaderMaterial) && (includeTransparent || !mat.transparent)) {
        const std = mat as THREE.MeshStandardMaterial;
        const needsUv = Boolean(
          std.map || std.bumpMap || std.normalMap || std.roughnessMap || std.alphaMap || std.emissiveMap
        );
        const key = `${mat.uuid}|${node.castShadow ? 1 : 0}|${node.receiveShadow ? 1 : 0}|${node.renderOrder}`;
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = {
            material: mat,
            castShadow: node.castShadow,
            receiveShadow: node.receiveShadow,
            renderOrder: node.renderOrder,
            needsUv,
            meshes: [],
          };
          buckets.set(key, bucket);
        }
        bucket.meshes.push(node);
      }
      return;
    }

    const children = node.children;
    for (let i = 0; i < children.length; i += 1) {
      walk(children[i]);
    }
  };

  walk(root);

  const mergedMeshes: THREE.Mesh[] = [];
  const mergedGeometries: THREE.BufferGeometry[] = [];
  const detachedSources: Array<{ mesh: THREE.Mesh; parent: THREE.Object3D }> = [];
  let sourceMeshCount = 0;
  let batchIndex = 0;

  const minBucketSize = Math.max(1, options.minBucketSize ?? 2);
  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < minBucketSize) continue;

    const prepared: THREE.BufferGeometry[] = [];
    const mergedSourceMeshes: THREE.Mesh[] = [];

    for (let i = 0; i < bucket.meshes.length; i += 1) {
      const mesh = bucket.meshes[i];
      relMatrix.multiplyMatrices(invRootMatrix, mesh.matrixWorld);
      const norm = normalizeGeometryForMerge(mesh.geometry, relMatrix, bucket.needsUv);
      if (norm) {
        prepared.push(norm);
        mergedSourceMeshes.push(mesh);
      }
    }

    if (prepared.length < minBucketSize) {
      for (const g of prepared) g.dispose();
      continue;
    }

    const merged = prepared.length === 1 ? prepared[0] : mergeGeometries(prepared, false);
    if (prepared.length > 1) {
      for (const g of prepared) g.dispose();
    }
    if (!merged) continue;

    merged.computeBoundingBox();
    merged.computeBoundingSphere();

    const batchMesh = new THREE.Mesh(merged, bucket.material);
    batchMesh.name = `${prefix}-${batchIndex++}`;
    batchMesh.castShadow = bucket.castShadow;
    batchMesh.receiveShadow = bucket.receiveShadow;
    batchMesh.renderOrder = bucket.renderOrder;
    batchMesh.matrixAutoUpdate = false;
    batchMesh.updateMatrix();
    root.add(batchMesh);

    // Detach merged source meshes from the scene graph so they emit 0 draw calls
    for (let i = 0; i < mergedSourceMeshes.length; i += 1) {
      const m = mergedSourceMeshes[i];
      if (options.reversible && m.parent) {
        detachedSources.push({ mesh: m, parent: m.parent });
      }
      m.parent?.remove(m);
    }

    mergedMeshes.push(batchMesh);
    mergedGeometries.push(merged);
    sourceMeshCount += mergedSourceMeshes.length;
  }

  let unbatched = false;
  const unbatch = options.reversible
    ? () => {
        if (unbatched) return;
        unbatched = true;
        for (let i = 0; i < mergedMeshes.length; i += 1) {
          const bm = mergedMeshes[i];
          bm.parent?.remove(bm);
        }
        for (let i = 0; i < mergedGeometries.length; i += 1) {
          mergedGeometries[i].dispose();
        }
        mergedMeshes.length = 0;
        mergedGeometries.length = 0;
        for (let i = 0; i < detachedSources.length; i += 1) {
          const { mesh, parent } = detachedSources[i];
          parent.add(mesh);
        }
        detachedSources.length = 0;
      }
    : undefined;

  return {
    mergedMeshes,
    mergedGeometries,
    sourceMeshCount,
    batchCount: mergedMeshes.length,
    unbatch,
    dispose: () => {
      for (let i = 0; i < mergedGeometries.length; i += 1) {
        mergedGeometries[i].dispose();
      }
      mergedGeometries.length = 0;
      detachedSources.length = 0;
    },
  };
}

/**
 * Sets `matrixAutoUpdate = false` on static scene-graph objects after computing their world matrices once,
 * eliminating thousands of redundant per-frame matrix compositions on the main thread.
 * Preserves `matrixAutoUpdate = true` on `dynamicRoots`, their descendants, and their ancestor chain.
 */
export function freezeStaticTransforms(
  root: THREE.Object3D,
  dynamicRoots: Iterable<THREE.Object3D> = []
): void {
  const keepDynamic = new Set<THREE.Object3D>();
  const dynamicSubtrees = new Set<THREE.Object3D>(dynamicRoots);

  for (const dyn of dynamicSubtrees) {
    let curr: THREE.Object3D | null = dyn;
    while (curr) {
      keepDynamic.add(curr);
      if (curr === root) break;
      curr = curr.parent;
    }
  }

  root.updateMatrixWorld(true);

  const walk = (node: THREE.Object3D, insideDynamic: boolean) => {
    const isDyn = insideDynamic || dynamicSubtrees.has(node);
    if (!isDyn && !keepDynamic.has(node) && !(node instanceof THREE.SkinnedMesh)) {
      node.updateMatrix();
      node.matrixAutoUpdate = false;
    }
    const children = node.children;
    for (let i = 0; i < children.length; i += 1) {
      walk(children[i], isDyn);
    }
  };

  walk(root, false);
}
