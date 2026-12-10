import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  classifyPerfBottleneck,
  countGeometryTriangles,
  formatPerfReportText,
  scanHeaviestSceneGroups,
  type PerfSnapshot,
} from './perfProfiler';

describe('perfProfiler', () => {
  it('counts triangles for regular meshes and InstancedMesh and ignores hidden subtrees', () => {
    const root = new THREE.Group();
    root.name = 'LabCourtyardGroup';

    const visibleGroup = new THREE.Group();
    visibleGroup.name = 'DipatiUkurParkedCars';
    const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    boxMesh.castShadow = true;
    visibleGroup.add(boxMesh); // 12 triangles

    const instGroup = new THREE.Group();
    instGroup.name = 'BandungStreetBotanicalCanopies';
    const inst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial(),
      100
    ); // 2 tris * 100 = 200 triangles
    instGroup.add(inst);

    const hiddenGroup = new THREE.Group();
    hiddenGroup.name = 'CulledLabInterior';
    hiddenGroup.visible = false;
    hiddenGroup.add(
      new THREE.Mesh(new THREE.SphereGeometry(1, 16, 16), new THREE.MeshBasicMaterial())
    );

    root.add(visibleGroup, instGroup, hiddenGroup);

    expect(countGeometryTriangles(boxMesh.geometry)).toBe(12);

    const results = scanHeaviestSceneGroups([{ label: 'Courtyard', object: root }], 5);
    expect(results).toHaveLength(2);
    expect(results[0].name).toBe('BandungStreetBotanicalCanopies');
    expect(results[0].triangles).toBe(200);
    expect(results[0].meshes).toBe(1);
    expect(results[1].name).toBe('DipatiUkurParkedCars');
    expect(results[1].triangles).toBe(12);
    expect(results[1].shadowCasters).toBe(1);
  });

  it('counts only meshes inside the camera frustum when a camera is given', () => {
    const root = new THREE.Group();
    root.name = 'LabCourtyardGroup';

    const ahead = new THREE.Group();
    ahead.name = 'AheadBlock';
    const aheadMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    aheadMesh.position.set(0, 0, -10);
    ahead.add(aheadMesh);

    const behind = new THREE.Group();
    behind.name = 'BehindBlock';
    const behindMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    behindMesh.position.set(0, 0, 10);
    behind.add(behindMesh);

    const sky = new THREE.Group();
    sky.name = 'SkyNoCull';
    const skyMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    skyMesh.position.set(0, 0, 50);
    skyMesh.frustumCulled = false;
    sky.add(skyMesh);

    root.add(ahead, behind, sky);
    root.updateMatrixWorld(true);

    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 0); // looks down -Z

    const all = scanHeaviestSceneGroups([{ label: 'Courtyard', object: root }], 5);
    expect(all.map((g) => g.name).sort()).toEqual(['AheadBlock', 'BehindBlock', 'SkyNoCull']);

    const inView = scanHeaviestSceneGroups([{ label: 'Courtyard', object: root }], 5, camera);
    expect(inView.map((g) => g.name).sort()).toEqual(['AheadBlock', 'SkyNoCull']);
  });

  it('classifies bottlenecks accurately across smooth, draw-call, triangle, CPU, and GPU regimes', () => {
    expect(
      classifyPerfBottleneck({ avgFrameMs: 16.5, totalCpuMs: 6, calls: 140, triangles: 120_000 })
        .kind
    ).toBe('SMOOTH');
    expect(
      classifyPerfBottleneck({ avgFrameMs: 42, totalCpuMs: 12, calls: 420, triangles: 120_000 })
        .kind
    ).toBe('HIGH_DRAW_CALLS');
    expect(
      classifyPerfBottleneck({ avgFrameMs: 45, totalCpuMs: 10, calls: 150, triangles: 520_000 })
        .kind
    ).toBe('HIGH_TRIANGLES');
    expect(
      classifyPerfBottleneck({ avgFrameMs: 40, totalCpuMs: 30, calls: 180, triangles: 180_000 })
        .kind
    ).toBe('CPU_BOUND');
    expect(
      classifyPerfBottleneck({ avgFrameMs: 55, totalCpuMs: 9, calls: 160, triangles: 220_000 })
        .kind
    ).toBe('GPU_BOUND');
  });

  it('formats a readable plain-text diagnostic report with heavy groups and logs', () => {
    const snap: PerfSnapshot = {
      enabled: true,
      initSceneMs: 420,
      fps: 24.5,
      low1PctFps: 14.2,
      avgFrameMs: 40.8,
      p95FrameMs: 52.1,
      lastFrameMs: 41.0,
      frameHistory: [38, 41, 44],
      bottleneck: 'GPU_BOUND',
      bottleneckReason: 'Berat di GPU/Fillrate/Shader',
      phases: {
        moveMs: 0.4,
        labMs: 0.0,
        courtyardMs: 2.1,
        betuahMs: 1.5,
        renderMs: 5.2,
        css3dMs: 0.1,
        totalCpuMs: 9.8,
      },
      render: {
        calls: 210,
        triangles: 245_000,
        geometries: 180,
        textures: 64,
        programs: 18,
        shadowUpdatesPerSec: 2,
      },
      memory: { heapUsedMb: 184.5, heapLimitMb: 4096 },
      viewport: {
        width: 1920,
        height: 1080,
        pixelRatio: 1.5,
        quality: 'HIGH',
        postProcessBypassed: false,
      },
      player: { x: -41.0, y: 3.3, z: -255.0, location: 'BETUAH' },
      zones: [
        { name: 'Lab + 36 PC', visible: false },
        { name: 'Warmindo Betuah', visible: true, detail: '110ms' },
      ],
      heavyGroups: [
        { name: 'BetuahL1MotorcycleParking', meshes: 24, triangles: 88_000, shadowCasters: 0 },
      ],
      logs: [
        { id: 1, timeStr: '09:30:01.123', level: 'SPIKE', tag: 'FRAME', message: 'Hitch 68ms' },
      ],
    };

    const report = formatPerfReportText(snap);
    expect(report).toContain('FPS: 24.5');
    expect(report).toContain('[GPU_BOUND]');
    expect(report).toContain('BetuahL1MotorcycleParking');
    expect(report).toContain('Hitch 68ms');
  });
});
