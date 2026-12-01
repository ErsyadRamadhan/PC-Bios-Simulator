import * as THREE from 'three';

export type RealisticPortalVariant = 'BETUAH_DOORWAY' | 'UNIKOM_LOBBY';

export interface RealisticPortalOptions {
  variant: RealisticPortalVariant;
  width: number;
  height: number;
  /** Facing direction along local Z (+1 = toward +Z, -1 = toward -Z). Default -1 (into Lab). */
  facingZ?: 1 | -1;
  /** Whether to include the animated floor caustic light projection in front of the doorway. */
  includeFloorCaustics?: boolean;
  /** Whether to attach a dynamic breathing PointLight (default true; disable outdoors to preserve GPU light budget). */
  includePointLight?: boolean;
  /** Optional custom name for the root group. */
  name?: string;
}

export interface RealisticPortalHandle {
  group: THREE.Group;
  pointLight: THREE.PointLight | null;
  update: (timeSec: number, openRatio: number) => void;
  dispose: () => void;
}

const PORTAL_VORTEX_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

// Volumetric multi-octave FBM dimensional vortex with gravitational lensing,
// deep parallax tunnel, chromatic rim dispersion & warm destination core.
const PORTAL_VORTEX_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpenRatio;
  uniform vec3 uOuterColor;
  uniform vec3 uMidColor;
  uniform vec3 uCoreColor;
  uniform vec3 uEdgeSparkColor;
  uniform float uVariant;

  varying vec2 vUv;
  varying vec3 vViewPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = rot * p * 2.04;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    // Centered coordinates with subtle oval doorway framing
    vec2 p = (vUv - 0.5) * 2.0;
    vec2 oval = vec2(p.x * 1.04, p.y * 0.96);
    float r = length(oval);

    // Smooth rectangular-oval doorway aperture mask
    vec2 rectDist = abs(p);
    float boxMask = 1.0 - smoothstep(0.86, 1.0, max(rectDist.x, rectDist.y));
    if (boxMask <= 0.001 || uOpenRatio <= 0.005) discard;

    float angle = atan(oval.y, oval.x);

    // Perspective tunnel depth coordinate (gives genuine 3D corridor-into-vortex depth)
    float depth = 1.15 / (r + 0.16);
    float swirlAngle = angle + depth * 1.55 - uTime * 1.15;

    // Domain-warped FBM plasma streams spiraling inward
    vec2 flowUv1 = vec2(cos(swirlAngle) * 1.35 + uTime * 0.18, sin(swirlAngle) * 1.35 + depth * 0.65 - uTime * 0.92);
    float n1 = fbm(flowUv1 * 1.85);
    vec2 flowUv2 = vec2(
      cos(angle - depth * 1.1 + uTime * 0.72) * 1.6 + n1 * 0.85,
      sin(angle - depth * 1.1 + uTime * 0.72) * 1.6 + depth * 0.85 - uTime * 1.35
    );
    float n2 = fbm(flowUv2 * 2.25);
    float plasma = mix(n1, n2, 0.55);

    // Fine gravitational lensing ripples (subtle refraction waves)
    float ripples = sin(r * 24.0 - uTime * 4.4 + n1 * 4.5) * 0.5 + 0.5;
    ripples *= smoothstep(0.08, 0.55, r) * (1.0 - smoothstep(0.68, 1.0, r));

    // Luminous event-horizon ring hugging doorway contour
    float ringPos = 0.78 + 0.025 * sin(angle * 6.0 - uTime * 3.1 + n1 * 3.2);
    float ringBand = exp(-pow((r - ringPos) / 0.085, 2.0));
    float innerRing = exp(-pow((r - 0.54) / 0.13, 2.0)) * (0.45 + 0.55 * n2);

    // Subtle chromatic dispersion near the event-horizon rim
    float rimR = exp(-pow((r - (ringPos + 0.022)) / 0.06, 2.0));
    float rimB = exp(-pow((r - (ringPos - 0.022)) / 0.06, 2.0));

    // Deep dark cosmic backdrop fading into glowing plasma & warm destination core
    float coreGlow = exp(-r * r * (uVariant > 0.5 ? 4.2 : 3.2));
    float tunnelGlow = smoothstep(1.05, 0.12, r) * (0.32 + 0.68 * plasma);

    vec3 col = mix(vec3(0.015, 0.03, 0.085), uOuterColor, tunnelGlow * 0.88);
    col = mix(col, uMidColor, clamp(plasma * 0.92 + innerRing * 0.55 + ripples * 0.22, 0.0, 1.0));

    // Warm sunlit destination light shining through the event horizon center
    float corePulse = 0.88 + 0.12 * sin(uTime * 3.2 + n1 * 2.4);
    col += uCoreColor * coreGlow * (1.05 + 0.45 * n2) * corePulse;

    // Bright crackling plasma rim with realistic subtle RGB dispersion
    float arcFlicker = 0.72 + 0.28 * sin(angle * 11.0 + uTime * 6.5 + n2 * 5.0);
    col += uEdgeSparkColor * ringBand * (0.95 + 0.65 * plasma) * arcFlicker;
    col.r += rimR * 0.26 * uEdgeSparkColor.r;
    col.b += rimB * 0.34 * max(0.6, uMidColor.b);

    // Subtle Fresnel-like sheen from viewing angle
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - clamp(abs(viewDir.z), 0.0, 1.0), 2.2);
    col += uMidColor * fresnel * 0.35;

    // Vignette softly toward doorway frame edges
    float alpha = boxMask * uOpenRatio * clamp(0.92 + ringBand * 0.15, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Additive swirling plasma halo & spark arcs hovering slightly in front of the vortex
const PORTAL_HALO_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpenRatio;
  uniform vec3 uPrimaryColor;
  uniform vec3 uAccentColor;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p * vec2(1.04, 0.96));
    float angle = atan(p.y, p.x);

    float n = noise(vec2(angle * 4.5 + uTime * 2.2, r * 7.0 - uTime * 2.8));
    float n2 = noise(vec2(angle * 9.0 - uTime * 3.6, r * 11.0 + uTime * 1.9));

    // Crisp outer plasma corona ring + drifting tangent spark filaments
    float ringR = 0.80 + (n - 0.5) * 0.07;
    float corona = exp(-pow((r - ringR) / 0.048, 2.0));
    float filament = exp(-pow((r - (0.72 + (n2 - 0.5) * 0.14)) / 0.032, 2.0)) * smoothstep(0.35, 0.88, n2);

    // Subtle volumetric god-ray streaks radiating from center
    float rays = pow(max(0.0, sin(angle * 8.0 - uTime * 1.4 + n * 1.6) * 0.5 + 0.5), 4.0);
    rays *= smoothstep(0.95, 0.2, r) * smoothstep(0.05, 0.35, r) * 0.28;

    float edgeFade = 1.0 - smoothstep(0.88, 1.0, max(abs(p.x), abs(p.y)));
    float energy = (corona * (0.85 + 0.45 * n2) + filament * 0.8 + rays) * edgeFade * uOpenRatio;
    if (energy <= 0.002) discard;

    vec3 col = mix(uPrimaryColor, uAccentColor, clamp(filament * 1.2 + n * 0.45, 0.0, 1.0));
    gl_FragColor = vec4(col * 1.15, clamp(energy * 0.85, 0.0, 0.92));
  }
`;

// Animated swirling caustics projected onto the floor directly outside the portal doorway
const PORTAL_FLOOR_CAUSTIC_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpenRatio;
  uniform vec3 uPrimaryColor;
  uniform vec3 uAccentColor;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(41.1, 289.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    // vUv.y = 0 at doorway threshold, 1 extending outward into the room
    float x = (vUv.x - 0.5) * 2.0;
    float y = vUv.y;

    float spread = exp(-x * x * (2.6 - y * 1.1)) * (1.0 - smoothstep(0.08, 0.98, y)) * smoothstep(0.0, 0.06, y);
    if (spread <= 0.002 || uOpenRatio <= 0.005) discard;

    vec2 cUv = vec2(x * 2.8, y * 4.2 - uTime * 0.85);
    float n1 = noise(cUv * 1.6);
    float n2 = noise(cUv * 3.1 + vec2(n1 * 1.4, -uTime * 0.65));
    float caustic = pow(clamp(1.0 - abs(n1 - n2) * 2.4, 0.0, 1.0), 3.0);

    float intensity = spread * (0.28 + 0.72 * caustic) * uOpenRatio;
    vec3 col = mix(uPrimaryColor, uAccentColor, clamp(caustic * 0.85 * (1.0 - y * 0.6), 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(intensity * 0.52, 0.0, 0.62));
  }
`;

interface OrbitingSpark {
  mesh: THREE.Mesh;
  angleOffset: number;
  orbitRadiusX: number;
  orbitRadiusY: number;
  orbitSpeed: number;
  depthPhase: number;
  baseScale: number;
}

/**
 * Builds a high-craft, volumetric 3D dimensional portal with custom GLSL vortex shader,
 * chromatic rim corona, brushed dark-metallic energy frame, animated floor caustics,
 * 3D orbiting plasma sparks, and dynamic breathing PointLight.
 */
export function createRealisticPortal(options: RealisticPortalOptions): RealisticPortalHandle {
  const {
    variant,
    width,
    height,
    facingZ = -1,
    includeFloorCaustics = true,
    includePointLight = true,
    name = variant === 'BETUAH_DOORWAY' ? 'LabBetuahDoorPortal' : 'UnikomLobbyPortalVisual',
  } = options;

  const isUnikom = variant === 'UNIKOM_LOBBY';
  const group = new THREE.Group();
  group.name = name;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const outerColor = isUnikom ? new THREE.Color(0x00338d) : new THREE.Color(0x0f2d7a);
  const midColor = isUnikom ? new THREE.Color(0x38bdf8) : new THREE.Color(0x0ea5e9);
  const coreColor = isUnikom ? new THREE.Color(0xe0f2fe) : new THREE.Color(0xfbbf24);
  const sparkColor = isUnikom ? new THREE.Color(0x7dd3fc) : new THREE.Color(0xfde047);

  // 1. Sleek brushed dark-metallic recessed portal conduit frame (hugging doorway perimeter)
  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.34,
      metalness: 0.78,
    })
  );
  const conduitGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: isUnikom ? 0x38bdf8 : 0x7dd3fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const frameT = Math.min(0.055, width * 0.045);
  const frameD = 0.085;
  const sideGeo = trackGeo(new THREE.BoxGeometry(frameT, height, frameD));
  const topGeo = trackGeo(new THREE.BoxGeometry(width + frameT, frameT, frameD));

  const leftRail = new THREE.Mesh(sideGeo, frameMat);
  leftRail.position.set(-width / 2 + frameT * 0.35, 0, -facingZ * 0.015);
  const rightRail = new THREE.Mesh(sideGeo, frameMat);
  rightRail.position.set(width / 2 - frameT * 0.35, 0, -facingZ * 0.015);
  const topRail = new THREE.Mesh(topGeo, frameMat);
  topRail.position.set(0, height / 2 - frameT * 0.35, -facingZ * 0.015);
  const botRail = new THREE.Mesh(topGeo, frameMat);
  botRail.position.set(0, -height / 2 + frameT * 0.35, -facingZ * 0.015);
  group.add(leftRail, rightRail, topRail, botRail);

  // Fine inner plasma emitter strips inlaid cleanly along the metallic frame
  const stripSideGeo = trackGeo(new THREE.BoxGeometry(0.014, height - frameT * 1.4, 0.018));
  const stripTopGeo = trackGeo(new THREE.BoxGeometry(width - frameT * 1.4, 0.014, 0.018));
  const stripL = new THREE.Mesh(stripSideGeo, conduitGlowMat);
  stripL.position.set(-width / 2 + frameT * 0.72, 0, facingZ * 0.014);
  const stripR = new THREE.Mesh(stripSideGeo, conduitGlowMat);
  stripR.position.set(width / 2 - frameT * 0.72, 0, facingZ * 0.014);
  const stripT = new THREE.Mesh(stripTopGeo, conduitGlowMat);
  stripT.position.set(0, height / 2 - frameT * 0.72, facingZ * 0.014);
  const stripB = new THREE.Mesh(stripTopGeo, conduitGlowMat);
  stripB.position.set(0, -height / 2 + frameT * 0.72, facingZ * 0.014);
  group.add(stripL, stripR, stripT, stripB);

  // 2. Main Custom GLSL Volumetric Vortex Event Horizon
  const vortexUniforms = {
    uTime: { value: 0 },
    uOpenRatio: { value: 0 },
    uOuterColor: { value: outerColor.clone() },
    uMidColor: { value: midColor.clone() },
    uCoreColor: { value: coreColor.clone() },
    uEdgeSparkColor: { value: sparkColor.clone() },
    uVariant: { value: isUnikom ? 1.0 : 0.0 },
  };
  const vortexMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: vortexUniforms,
      vertexShader: PORTAL_VORTEX_VERTEX_SHADER,
      fragmentShader: PORTAL_VORTEX_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const vortexMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(width - frameT * 0.8, height - frameT * 0.8)),
    vortexMat
  );
  vortexMesh.name = `${name}_VortexShader`;
  vortexMesh.rotation.y = facingZ < 0 ? Math.PI : 0;
  vortexMesh.position.z = -facingZ * 0.025;
  group.add(vortexMesh);

  // 3. Layered Additive Plasma Corona & God-Ray Halo Plane (adds parallax depth in front)
  const haloUniforms = {
    uTime: { value: 0 },
    uOpenRatio: { value: 0 },
    uPrimaryColor: { value: midColor.clone() },
    uAccentColor: { value: sparkColor.clone() },
  };
  const haloMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: haloUniforms,
      vertexShader: PORTAL_VORTEX_VERTEX_SHADER,
      fragmentShader: PORTAL_HALO_FRAGMENT_SHADER,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const haloMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(width * 0.98, height * 0.96)),
    haloMat
  );
  haloMesh.name = `${name}_PlasmaHalo`;
  haloMesh.rotation.y = facingZ < 0 ? Math.PI : 0;
  haloMesh.position.z = facingZ * 0.022;
  group.add(haloMesh);

  // 4. Sculpted 3D Elliptical Energy Ring (subtle tilting physical ring hovering in portal depth)
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: isUnikom ? 0x7dd3fc : 0xfef08a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const ringRadius = Math.min(width, height) * 0.36;
  const energyRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(ringRadius, 0.01, 10, 48)),
    ringMat
  );
  energyRing.name = `${name}_EnergyRing`;
  energyRing.scale.set(
    (width * 0.4) / Math.max(0.01, ringRadius),
    (height * 0.41) / Math.max(0.01, ringRadius),
    1
  );
  energyRing.position.z = facingZ * 0.012;
  group.add(energyRing);

  // 5. Animated Floor Caustic Light Projection spilling cleanly onto tiles in front of the doorway
  let causticUniforms: {
    uTime: { value: number };
    uOpenRatio: { value: number };
    uPrimaryColor: { value: THREE.Color };
    uAccentColor: { value: THREE.Color };
  } | null = null;
  if (includeFloorCaustics) {
    causticUniforms = {
      uTime: { value: 0 },
      uOpenRatio: { value: 0 },
      uPrimaryColor: { value: midColor.clone() },
      uAccentColor: { value: sparkColor.clone() },
    };
    const causticMat = trackMat(
      new THREE.ShaderMaterial({
        uniforms: causticUniforms,
        vertexShader: PORTAL_VORTEX_VERTEX_SHADER,
        fragmentShader: PORTAL_FLOOR_CAUSTIC_FRAGMENT_SHADER,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const spillLength = Math.min(2.6, Math.max(1.5, width * 1.45));
    const causticPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(width * 1.45, spillLength)),
      causticMat
    );
    causticPlane.name = `${name}_FloorCaustics`;
    causticPlane.rotation.x = -Math.PI / 2;
    if (facingZ > 0) {
      causticPlane.rotation.z = Math.PI;
    }
    causticPlane.position.set(0, -height / 2 + 0.016, facingZ * (spillLength / 2 + 0.04));
    group.add(causticPlane);
  }

  // 6. 3D Orbiting Plasma Sparks & Golden Embers swirling around the event horizon
  const sparkCount = isUnikom ? 20 : 28;
  const sparkCyanMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const sparkGoldMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: isUnikom ? 0x38bdf8 : 0xfde047,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.016, 0));
  const sparks: OrbitingSpark[] = [];
  for (let i = 0; i < sparkCount; i++) {
    const mat = i % 2 === 0 ? sparkCyanMat : sparkGoldMat;
    const mesh = new THREE.Mesh(sparkGeo, mat);
    const frac = i / sparkCount;
    const rx = width * (0.14 + (i % 5) * 0.075);
    const ry = height * (0.14 + ((i + 2) % 5) * 0.078);
    const baseScale = 0.65 + (i % 4) * 0.3;
    mesh.scale.set(baseScale, baseScale * 1.7, baseScale);
    group.add(mesh);
    sparks.push({
      mesh,
      angleOffset: frac * Math.PI * 2,
      orbitRadiusX: rx,
      orbitRadiusY: ry,
      orbitSpeed: (i % 2 === 0 ? 1 : -0.82) * (0.65 + (i % 4) * 0.22),
      depthPhase: i * 0.73,
      baseScale,
    });
  }

  // 7. Dynamic Portal PointLight casting realistic breathing cyan-gold glow onto surroundings
  let pointLight: THREE.PointLight | null = null;
  if (includePointLight) {
    pointLight = new THREE.PointLight(
      isUnikom ? 0x38bdf8 : 0x60a5fa,
      0,
      isUnikom ? 9.0 : 6.2,
      1.5
    );
    pointLight.name = isUnikom ? 'UnikomPortalLight' : 'ExteriorHallLight';
    pointLight.position.set(0, height * 0.06, facingZ * 0.35);
    group.add(pointLight);
  }

  const colorA = new THREE.Color(isUnikom ? 0x0ea5e9 : 0x38bdf8);
  const colorB = new THREE.Color(isUnikom ? 0x93c5fd : 0xf59e0b);
  const blendedLightColor = new THREE.Color();

  const update = (timeSec: number, openRatio: number) => {
    const clamped = THREE.MathUtils.clamp(openRatio, 0, 1);
    const visible = clamped > 0.02;
    group.visible = visible;
    if (!visible) {
      if (pointLight) pointLight.intensity = 0;
      return;
    }

    const pulse = 0.88 + 0.12 * Math.sin(timeSec * 3.4);
    vortexUniforms.uTime.value = timeSec;
    vortexUniforms.uOpenRatio.value = clamped;
    haloUniforms.uTime.value = timeSec;
    haloUniforms.uOpenRatio.value = clamped;
    if (causticUniforms) {
      causticUniforms.uTime.value = timeSec;
      causticUniforms.uOpenRatio.value = clamped;
    }

    conduitGlowMat.opacity = clamped * (0.58 + 0.28 * Math.sin(timeSec * 4.1));
    ringMat.opacity = clamped * 0.54 * pulse;
    energyRing.rotation.z = timeSec * 0.55;
    energyRing.rotation.x = Math.sin(timeSec * 1.4) * 0.12;
    energyRing.rotation.y = Math.cos(timeSec * 1.1) * 0.14;

    sparkCyanMat.opacity = clamped * 0.88;
    sparkGoldMat.opacity = clamped * 0.82;
    for (let i = 0; i < sparks.length; i++) {
      const sp = sparks[i];
      const a = sp.angleOffset + timeSec * sp.orbitSpeed;
      const pull = 0.72 + 0.28 * Math.sin(timeSec * 1.65 + sp.depthPhase);
      sp.mesh.position.set(
        Math.cos(a) * sp.orbitRadiusX * pull,
        Math.sin(a) * sp.orbitRadiusY * pull,
        facingZ * (0.04 + 0.075 * Math.sin(timeSec * 2.1 + sp.depthPhase))
      );
      sp.mesh.rotation.z = a + Math.PI / 2;
      const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 5.2 + sp.depthPhase);
      sp.mesh.scale.set(
        sp.baseScale * twinkle,
        sp.baseScale * 1.85 * twinkle,
        sp.baseScale * twinkle
      );
    }

    if (pointLight) {
      const colorMix = 0.5 + 0.5 * Math.sin(timeSec * 1.8);
      blendedLightColor.copy(colorA).lerp(colorB, colorMix * 0.42);
      pointLight.color.copy(blendedLightColor);
      pointLight.intensity =
        clamped * ((isUnikom ? 2.6 : 2.35) + 0.42 * Math.sin(timeSec * 4.2));
    }
  };

  return {
    group,
    pointLight,
    update,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
