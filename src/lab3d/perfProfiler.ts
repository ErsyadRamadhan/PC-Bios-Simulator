import * as THREE from 'three';

export type PerfLogLevel = 'INFO' | 'WARN' | 'SPIKE';

export interface PerfLogEntry {
  id: number;
  timeStr: string;
  level: PerfLogLevel;
  tag: string;
  message: string;
}

export interface PerfZoneStatus {
  name: string;
  visible: boolean;
  detail?: string;
}

export interface PerfHeavyGroupEntry {
  name: string;
  meshes: number;
  triangles: number;
  shadowCasters: number;
}

export interface PerfPhaseTimings {
  moveMs: number;
  labMs: number;
  courtyardMs: number;
  betuahMs: number;
  renderMs: number;
  css3dMs: number;
  totalCpuMs: number;
}

export type PerfBottleneckKind =
  | 'SMOOTH'
  | 'GPU_BOUND'
  | 'CPU_BOUND'
  | 'HIGH_DRAW_CALLS'
  | 'HIGH_TRIANGLES';

export interface PerfSnapshot {
  enabled: boolean;
  initSceneMs: number;
  fps: number;
  low1PctFps: number;
  avgFrameMs: number;
  p95FrameMs: number;
  lastFrameMs: number;
  frameHistory: number[];
  bottleneck: PerfBottleneckKind;
  bottleneckReason: string;
  phases: PerfPhaseTimings;
  render: {
    calls: number;
    triangles: number;
    geometries: number;
    textures: number;
    programs: number;
    shadowUpdatesPerSec: number;
  };
  memory: {
    heapUsedMb: number | null;
    heapLimitMb: number | null;
  };
  viewport: {
    width: number;
    height: number;
    pixelRatio: number;
    quality: string;
    postProcessBypassed: boolean;
  };
  player: {
    x: number;
    y: number;
    z: number;
    location: string;
  };
  zones: PerfZoneStatus[];
  heavyGroups: PerfHeavyGroupEntry[];
  logs: PerfLogEntry[];
}

export function formatPerfTimestamp(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

export function countGeometryTriangles(
  geo: THREE.BufferGeometry | null | undefined
): number {
  if (!geo) return 0;
  if (geo.index) {
    return Math.floor(geo.index.count / 3);
  }
  const pos = geo.attributes?.position;
  if (pos) {
    return Math.floor(pos.count / 3);
  }
  return 0;
}

const EXPANDABLE_CONTAINER_NAMES = new Set([
  'LabCourtyardGroup',
  'DagoStreetCullZone',
  'DagoToUnikomStreetCorridor',
  'DagoToUnikomStreetDynamic',
  'RumahMakanBetuahGroup',
  'LabRoomGroup',
]);

const scanFrustum = new THREE.Frustum();
const scanViewProjection = new THREE.Matrix4();

function accumulateSubtreeStats(
  root: THREE.Object3D,
  frustum: THREE.Frustum | null
): { meshes: number; triangles: number; shadowCasters: number } {
  let meshes = 0;
  let triangles = 0;
  let shadowCasters = 0;

  const stack: THREE.Object3D[] = [root];
  while (stack.length > 0) {
    const obj = stack.pop()!;
    if (!obj.visible) continue;

    // Mirror WebGLRenderer culling: frustum-culled meshes outside the camera view emit no draw call.
    const outsideView =
      frustum !== null &&
      (obj as THREE.Mesh).isMesh === true &&
      obj.frustumCulled &&
      !frustum.intersectsObject(obj);

    if (outsideView) {
      // Not counted, but children may still be in view.
    } else if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      const im = obj as THREE.InstancedMesh;
      const count = Math.max(0, im.count ?? 0);
      if (count > 0) {
        meshes += 1;
        triangles += countGeometryTriangles(im.geometry) * count;
        if (im.castShadow) shadowCasters += 1;
      }
    } else if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      meshes += 1;
      triangles += countGeometryTriangles(m.geometry);
      if (m.castShadow) shadowCasters += 1;
    }

    const children = obj.children;
    for (let i = 0; i < children.length; i += 1) {
      stack.push(children[i]);
    }
  }

  return { meshes, triangles, shadowCasters };
}

/**
 * Scans visible scene subtrees and aggregates mesh count, triangle count,
 * and shadow-caster count per named subsystem so bottlenecks stand out clearly.
 * When `camera` is given, only meshes inside its view frustum are counted (matching
 * what the renderer actually draws); otherwise every `visible` mesh is counted.
 */
export function scanHeaviestSceneGroups(
  roots: Array<{ label: string; object: THREE.Object3D | null | undefined }>,
  limit = 6,
  camera?: THREE.Camera | null
): PerfHeavyGroupEntry[] {
  let frustum: THREE.Frustum | null = null;
  if (camera) {
    camera.updateMatrixWorld();
    scanViewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    scanFrustum.setFromProjectionMatrix(scanViewProjection);
    frustum = scanFrustum;
  }
  const buckets = new Map<string, PerfHeavyGroupEntry>();

  const recordBucket = (
    name: string,
    stats: { meshes: number; triangles: number; shadowCasters: number }
  ) => {
    if (stats.meshes === 0 && stats.triangles === 0) return;
    const prev = buckets.get(name);
    if (prev) {
      prev.meshes += stats.meshes;
      prev.triangles += stats.triangles;
      prev.shadowCasters += stats.shadowCasters;
    } else {
      buckets.set(name, {
        name,
        meshes: stats.meshes,
        triangles: stats.triangles,
        shadowCasters: stats.shadowCasters,
      });
    }
  };

  const inspectNode = (obj: THREE.Object3D, fallbackLabel: string, depth: number) => {
    if (!obj.visible) return;
    const isExpandable =
      depth < 2 &&
      obj.children.length > 0 &&
      (depth === 0 || EXPANDABLE_CONTAINER_NAMES.has(obj.name));

    if (isExpandable) {
      for (let i = 0; i < obj.children.length; i += 1) {
        const child = obj.children[i];
        if (!child.visible) continue;
        if (EXPANDABLE_CONTAINER_NAMES.has(child.name) && depth < 2) {
          inspectNode(child, child.name || fallbackLabel, depth + 1);
        } else {
          const childLabel = child.name?.trim() ? child.name : fallbackLabel;
          recordBucket(childLabel, accumulateSubtreeStats(child, frustum));
        }
      }
      return;
    }

    const label = obj.name?.trim() ? obj.name : fallbackLabel;
    recordBucket(label, accumulateSubtreeStats(obj, frustum));
  };

  for (const r of roots) {
    if (!r.object || !r.object.visible) continue;
    inspectNode(r.object, r.label, 0);
  }

  return Array.from(buckets.values())
    .sort((a, b) => b.triangles + b.meshes * 200 - (a.triangles + a.meshes * 200))
    .slice(0, Math.max(1, limit));
}

export function classifyPerfBottleneck(params: {
  avgFrameMs: number;
  totalCpuMs: number;
  calls: number;
  triangles: number;
}): { kind: PerfBottleneckKind; reason: string } {
  const { avgFrameMs, totalCpuMs, calls, triangles } = params;
  if (avgFrameMs <= 20) {
    return {
      kind: 'SMOOTH',
      reason: 'Performa lancar (>= 50 FPS)',
    };
  }
  if (calls >= 350) {
    return {
      kind: 'HIGH_DRAW_CALLS',
      reason: `Draw calls tinggi (${calls}) — terlalu banyak mesh terpisah belum di-batch`,
    };
  }
  if (triangles >= 450_000) {
    return {
      kind: 'HIGH_TRIANGLES',
      reason: `Segitiga tinggi (${(triangles / 1000).toFixed(0)}K tris) — berat di GPU vertex/geometry`,
    };
  }
  if (totalCpuMs >= avgFrameMs * 0.62) {
    return {
      kind: 'CPU_BOUND',
      reason: `Berat di CPU/JS (${totalCpuMs.toFixed(1)}ms dari ${avgFrameMs.toFixed(1)}ms) — cek fase CPU di bawah`,
    };
  }
  return {
    kind: 'GPU_BOUND',
    reason: `Berat di GPU/Fillrate/Shader (CPU ${totalCpuMs.toFixed(1)}ms, frame ${avgFrameMs.toFixed(1)}ms) — turunkan Kualitas Grafis`,
  };
}

export function formatPerfReportText(snap: PerfSnapshot): string {
  const lines: string[] = [
    '=== BIOS SIMULATOR 3D — PERFORMANCE REPORT ===',
    `FPS: ${snap.fps.toFixed(1)} (1% low: ${snap.low1PctFps.toFixed(1)}) | FT: ${snap.avgFrameMs.toFixed(2)}ms (p95: ${snap.p95FrameMs.toFixed(2)}ms)`,
    `Diagnosis: [${snap.bottleneck}] ${snap.bottleneckReason}`,
    `Player: (${snap.player.x.toFixed(1)}, ${snap.player.y.toFixed(1)}, ${snap.player.z.toFixed(1)}) | Zone: ${snap.player.location}`,
    `Viewport: ${snap.viewport.width}x${snap.viewport.height} @ DPR ${snap.viewport.pixelRatio.toFixed(2)} | Quality: ${snap.viewport.quality} | PostFX Bypass: ${snap.viewport.postProcessBypassed}`,
    `WebGL: Calls=${snap.render.calls} | Tris=${snap.render.triangles.toLocaleString()} | Geo=${snap.render.geometries} | Tex=${snap.render.textures} | Shaders=${snap.render.programs} | Shadow/s=${snap.render.shadowUpdatesPerSec}`,
    `CPU (ms): total=${snap.phases.totalCpuMs.toFixed(2)} | move=${snap.phases.moveMs.toFixed(2)} | lab=${snap.phases.labMs.toFixed(2)} | courtyard=${snap.phases.courtyardMs.toFixed(2)} | betuah=${snap.phases.betuahMs.toFixed(2)} | render=${snap.phases.renderMs.toFixed(2)} | css3d=${snap.phases.css3dMs.toFixed(2)}`,
    `Memory: ${snap.memory.heapUsedMb !== null ? `${snap.memory.heapUsedMb.toFixed(1)} MB` : 'N/A'}`,
    `Zones: ${snap.zones.map((z) => `${z.name}=${z.visible ? 'ON' : 'CULLED'}${z.detail ? `(${z.detail})` : ''}`).join(' | ')}`,
    '',
    '--- Top Visible Heavy Groups ---',
    ...(snap.heavyGroups.length > 0
      ? snap.heavyGroups.map(
          (g, idx) =>
            `${idx + 1}. ${g.name}: ${(g.triangles / 1000).toFixed(1)}K tris | ${g.meshes} meshes | ${g.shadowCasters} shadow`
        )
      : ['(no scan yet)']),
    '',
    '--- Recent Profiler Logs ---',
    ...(snap.logs.length > 0
      ? snap.logs
          .slice(-20)
          .map((l) => `[${l.timeStr}] [${l.level}] [${l.tag}] ${l.message}`)
      : ['(no logs)']),
  ];
  return lines.join('\n');
}
