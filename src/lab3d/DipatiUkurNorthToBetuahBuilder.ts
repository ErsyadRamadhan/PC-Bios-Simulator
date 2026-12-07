import * as THREE from 'three';
import type { OpenSourceCarVariant } from './OpenSourceCarLoader';
import type { OpenSourceBikeVariant } from './OpenSourceMotorcycleLoader';

export interface NorthToBetuahCarSlot {
  carRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  variant: OpenSourceCarVariant;
  bodyHex: number;
  targetLength: number;
}

export interface NorthToBetuahBikeSlot {
  bikeRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  variant: OpenSourceBikeVariant;
  bodyHex: number;
  leanZ: number;
}

export interface NorthToBetuahCullZone {
  group: THREE.Group;
  minZ: number;
  maxZ: number;
  name: string;
}

export interface DipatiUkurNorthToBetuahHandle {
  group: THREE.Group;
  carSlots: NorthToBetuahCarSlot[];
  bikeSlots: NorthToBetuahBikeSlot[];
  cullZones: NorthToBetuahCullZone[];
  dispose: () => void;
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function makeTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1:1 Photo-faithful West-side Jl. Dipati Ukur building row stretching from North of Warkop Suka Rasa
 * (z = -147.2) all the way up to Warmindo Betuah (z = -253.8) and Akhbar Digital Printing (z = -264.2..-278.5).
 * Every single building features recessed ground-floor interiors/verandas, 2nd-4th floor open balconies,
 * corrugated canopies, pitched genteng roofs, realistic signage, and GLB vehicle slots (ZERO solid plain boxes!).
 */
export function buildDipatiUkurNorthToBetuahRow(options: { groundY: number }): DipatiUkurNorthToBetuahHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'DipatiUkurNorthToBetuahWestRow';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture | null>(t: T): T => {
    if (t) textures.push(t);
    return t;
  };

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = false
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addSignPlane = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rotY = Math.PI / 2
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
    return mesh;
  };

  const makeBannerMat = (
    w: number,
    h: number,
    drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    opts?: { roughness?: number; emissiveHex?: number; emissiveIntensity?: number; doubleSide?: boolean }
  ): THREE.MeshStandardMaterial => {
    const res = makeCanvas(w, h);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      drawFn(res.ctx, w, h);
      tex = trackTex(makeTex(res.canvas));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: opts?.roughness ?? 0.52,
        emissive: opts?.emissiveHex ?? 0x000000,
        emissiveIntensity: opts?.emissiveIntensity ?? 0,
        side: opts?.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      })
    );
  };

  // =========================================================================
  // SHARED ARCHITECTURAL MATERIALS
  // =========================================================================
  const whiteWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.84 }));
  const creamWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1e7d0, roughness: 0.82 }));
  const warmInteriorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.86 }));
  const darkInteriorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.9 }));
  const concreteFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ea2a6, roughness: 0.9 }));
  const darkConcreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b5058, roughness: 0.88 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.58, metalness: 0.42 }));
  const rustyMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4435, roughness: 0.85, metalness: 0.35 }));
  const zincMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ba3ac, roughness: 0.68, metalness: 0.35 }));
  const weatheredZincMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x777670, roughness: 0.84, metalness: 0.25 }));
  const redShutterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f1d24, roughness: 0.64, metalness: 0.2 }));
  const brightRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc81e2b, roughness: 0.48 }));
  const forestGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d6847, roughness: 0.72 }));
  const orangeSculptMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97226, roughness: 0.56 }));
  const kebabWrapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9b37c, roughness: 0.74 }));
  const yellowRailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdca514, roughness: 0.52, metalness: 0.2 }));
  const hannaraYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b43c, roughness: 0.68 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7b4f2b, roughness: 0.74 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.8 }));
  const mintConcreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xaed4d3, roughness: 0.74 }));
  const acpGreyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa4af, roughness: 0.44, metalness: 0.32 }));
  const acpWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdce1e7, roughness: 0.42, metalness: 0.25 }));
  const tealGateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f6c78, roughness: 0.62, metalness: 0.3 }));
  const blueStoolMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b6cb0, roughness: 0.45 }));
  const maroonWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b1d22, roughness: 0.72 }));
  const blueUmbrellaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2952a3, roughness: 0.65, side: THREE.DoubleSide }));
  const leafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x234f24, roughness: 0.78 }));
  const leafMidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3a7331, roughness: 0.74 }));
  const leafLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c943e, roughness: 0.72 }));
  const warmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      emissive: 0xfde68a,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2b3a,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.56,
    })
  );
  const polyCanopyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6eef2,
      roughness: 0.34,
      metalness: 0.08,
      transparent: true,
      opacity: 0.74,
      side: THREE.DoubleSide,
    })
  );

  // Procedural Cobalt-Blue ACP grid texture for 4-story NSP / RedDoorz corner tower (Photos 3 & 4)
  const blueAcpTowerMat = (() => {
    const res = makeCanvas(512, 512);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      const g = ctx.createLinearGradient(0, 0, 512, 512);
      g.addColorStop(0, '#1360a8');
      g.addColorStop(0.5, '#1970bd');
      g.addColorStop(1, '#10508f');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(220, 236, 255, 0.55)';
      ctx.lineWidth = 3;
      for (let x = 0; x <= 512; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
      }
      for (let y = 0; y <= 512; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
      tex = trackTex(makeTex(canvas, 1, 2, true));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.36, metalness: 0.42 })
    );
  })();

  // Procedural weathered clay-terracotta genteng roof texture for Heritage House No. 90 (Photo 6)
  const gentengRoofMat = (() => {
    const res = makeCanvas(512, 512);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.fillStyle = '#9e4e2d';
      ctx.fillRect(0, 0, 512, 512);
      const rowH = 22;
      const colW = 28;
      for (let r = 0; r < 512 / rowH; r += 1) {
        for (let c = 0; c < 512 / colW; c += 1) {
          const jitter = ((r * 37 + c * 19) % 21) - 10;
          ctx.fillStyle = `rgb(${168 + jitter}, ${86 + Math.round(jitter * 0.6)}, ${52 + Math.round(jitter * 0.4)})`;
          ctx.fillRect(c * colW + 1, r * rowH + 1, colW - 2, rowH - 3);
          ctx.fillStyle = 'rgba(35, 18, 10, 0.35)';
          ctx.fillRect(c * colW, r * rowH + rowH - 3, colW, 3);
        }
      }
      tex = trackTex(makeTex(canvas, 4, 3, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.88 }));
  })();

  // Procedural weathered red-brick wall for Heritage House No. 90 South neighbor (Photo 6 left)
  const redBrickMat = (() => {
    const res = makeCanvas(256, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.fillStyle = '#8b4e38';
      ctx.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 16; r += 1) {
        const off = (r % 2) * 16;
        for (let c = -1; c < 9; c += 1) {
          const shade = ((r * 17 + c * 29) % 24) - 12;
          ctx.fillStyle = `rgb(${144 + shade}, ${76 + Math.round(shade * 0.5)}, ${54 + Math.round(shade * 0.4)})`;
          ctx.fillRect(c * 32 + off + 1, r * 16 + 1, 30, 14);
        }
      }
      tex = trackTex(makeTex(canvas, 3, 2, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.92 }));
  })();

  // Procedural weathered mustard-yellow corrugated kiosk panels with black "AKS1" graffiti (Photo 7)
  const kiosYellowGraffitiMat = (() => {
    const res = makeCanvas(512, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.fillStyle = '#d3b232';
      ctx.fillRect(0, 0, 512, 256);
      for (let x = 0; x < 512; x += 16) {
        ctx.fillStyle = x % 32 === 0 ? 'rgba(60,48,12,0.22)' : 'rgba(255,245,180,0.16)';
        ctx.fillRect(x, 0, 7, 256);
      }
      // Grunge bottom dirt
      const dirt = ctx.createLinearGradient(0, 170, 0, 256);
      dirt.addColorStop(0, 'rgba(55,46,24,0)');
      dirt.addColorStop(1, 'rgba(55,46,24,0.52)');
      ctx.fillStyle = dirt;
      ctx.fillRect(0, 170, 512, 86);
      // Black hand-sprayed street graffiti "AKS1"
      ctx.strokeStyle = 'rgba(20,20,22,0.82)';
      ctx.lineWidth = 8;
      ctx.font = 'italic 900 96px Arial, sans-serif';
      ctx.strokeText('AKS1', 120, 192);
      tex = trackTex(makeTex(canvas));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.84 }));
  })();

  // Procedural black concrete gate pillar with white graffiti tag (Photo 6 bottom-left)
  const graffitiPillarMat = (() => {
    const res = makeCanvas(256, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.fillStyle = '#242528';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(235,235,230,0.72)';
      ctx.lineWidth = 5;
      ctx.font = 'italic 800 56px Arial, sans-serif';
      ctx.strokeText('WAB', 24, 155);
      ctx.strokeText('DU', 126, 210);
      tex = trackTex(makeTex(canvas));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.9 }));
  })();

  // Procedural green/white vertical corrugated fascia for Akhbar Printing (Photo 8 right)
  const akhbarGreenCorrugMat = (() => {
    const res = makeCanvas(256, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.fillStyle = '#1d7a46';
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 12) {
        ctx.fillStyle = x % 24 === 0 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.12)';
        ctx.fillRect(x, 0, 6, 256);
      }
      tex = trackTex(makeTex(canvas, 3, 1, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.62 }));
  })();

  // Helper: compact white AC outdoor unit mounted on balconies/walls
  const addAcUnit = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    addBox(parent, 0.34, 0.56, 0.78, x, y, z, acpWhiteMat);
    const fan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 14)), darkSteelMat);
    fan.rotation.z = Math.PI / 2;
    fan.position.set(x + 0.17, y, z - 0.1);
    parent.add(fan);
  };

  // Helper: small dining table + 2 stools inside recessed open ground-floor cafes/warungs
  const addCafeTableSet = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    topMat: THREE.Material,
    stoolMat: THREE.Material
  ) => {
    addBox(parent, 0.78, 0.05, 1.05, x, SW_Y + 0.74, z, topMat);
    for (const dx of [-0.32, 0.32]) {
      for (const dz of [-0.44, 0.44]) {
        addBox(parent, 0.04, 0.72, 0.04, x + dx, SW_Y + 0.36, z + dz, darkSteelMat);
      }
    }
    for (const dz of [-0.68, 0.68]) {
      addBox(parent, 0.32, 0.44, 0.32, x, SW_Y + 0.22, z + dz, stoolMat);
    }
  };

  // =========================================================================
  // SEGMENT 1: 2-STORY RUKO STRIP 1 (z = -147.2 .. -192.0, Photos 1 & 2)
  //   Kebab Monster + Mixue/Pahlawan Gadget + Soto Padang Uda Ujang/Hannara + Aragon Transport/Nusa Kamera
  // =========================================================================
  const rukoStrip1Group = new THREE.Group();
  rukoStrip1Group.name = 'DipatiUkurNorthRukoStrip1';

  // Continuous rear structural shell + L2 slab + roof parapet behind recessed bays (x = -59.5 .. -53.8)
  addBox(rukoStrip1Group, 5.8, 8.2, 44.8, -56.6, SW_Y + 4.1, -169.6, whiteWallMat);
  addBox(rukoStrip1Group, 11.2, 0.34, 44.8, -53.9, SW_Y + 3.85, -169.6, darkConcreteMat);
  addBox(rukoStrip1Group, 12.0, 0.48, 45.0, -53.6, SW_Y + 8.34, -169.6, darkSteelMat);
  // Concrete forecourt apron connecting flush to West sidewalk (-47.2)
  addBox(rukoStrip1Group, 6.8, 0.12, 44.8, -50.6, SW_Y - 0.06, -169.6, concreteFloorMat);

  // Party walls dividing the 4 ruko bays (x = -53.8 .. -48.0)
  for (const pz of [-147.3, -154.6, -166.0, -178.4, -191.9]) {
    addBox(rukoStrip1Group, 5.8, 8.15, 0.28, -50.9, SW_Y + 4.08, pz, whiteWallMat, true);
  }

  // --- 1A. STAIRWAY + KEBAB MONSTER + L2 NBA 2K24 (z = -147.2 .. -154.6, Photo 1 left) ---
  // Exterior white-tiled concrete stairs climbing up to L2 on far-South edge (-147.4 .. -148.6)
  for (let st = 0; st < 10; st += 1) {
    addBox(
      rukoStrip1Group,
      0.52,
      0.26,
      1.12,
      -47.9 - st * 0.46,
      SW_Y + 0.13 + st * 0.34,
      -148.0,
      whiteWallMat
    );
  }
  addBox(rukoStrip1Group, 3.6, 2.4, 0.16, -49.8, SW_Y + 1.2, -147.42, brightRedMat);
  // Forest-green lower storefront wall with OPEN monster-mouth doorway (-148.7 .. -154.5)
  addBox(rukoStrip1Group, 0.34, 3.25, 1.55, -48.35, SW_Y + 1.625, -149.45, forestGreenMat, true);
  addBox(rukoStrip1Group, 0.34, 3.25, 1.55, -48.35, SW_Y + 1.625, -153.75, forestGreenMat, true);
  addBox(rukoStrip1Group, 0.34, 0.95, 2.85, -48.35, SW_Y + 2.78, -151.6, forestGreenMat, true);
  // Warm lit recessed Kebab Monster interior visible through open monster mouth
  addBox(rukoStrip1Group, 0.16, 2.6, 4.4, -53.6, SW_Y + 1.4, -151.6, warmInteriorMat);
  addBox(rukoStrip1Group, 0.9, 0.95, 3.2, -52.4, SW_Y + 0.48, -151.6, woodMat);
  const kmGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.55, 2.4)), warmGlowMat);
  kmGlow.position.set(-53.45, SW_Y + 2.25, -151.6);
  rukoStrip1Group.add(kmGlow);
  // Iconic 3D rounded orange Monster-Mouth Arch + row of white teeth + flanking 3D Kebab Wrap sculptures!
  const archRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.22, 0.24, 12, 24, Math.PI)),
    orangeSculptMat
  );
  archRing.rotation.y = Math.PI / 2;
  archRing.position.set(-48.12, SW_Y + 1.98, -151.6);
  rukoStrip1Group.add(archRing);
  for (const side of [-1, 1] as const) {
    addBox(rukoStrip1Group, 0.42, 2.02, 0.42, -48.12, SW_Y + 1.01, -151.6 + side * 1.22, orangeSculptMat, true);
    // Giant 3D kebab wrap cylinder + cartoon orange fingers gripping it
    const wrapCyl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.19, 0.15, 0.92, 12)),
      kebabWrapMat
    );
    wrapCyl.position.set(-47.92, SW_Y + 1.38, -151.6 + side * 1.28);
    wrapCyl.rotation.z = side * 0.12;
    rukoStrip1Group.add(wrapCyl);
    for (let f = 0; f < 3; f += 1) {
      const finger = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 8, 8)), orangeSculptMat);
      finger.position.set(-47.82, SW_Y + 1.06 + f * 0.18, -151.6 + side * 1.44);
      rukoStrip1Group.add(finger);
    }
  }
  // White 3D monster teeth along upper arch lip
  for (let ti = 0; ti < 7; ti += 1) {
    const tz = -152.35 + ti * 0.25;
    addBox(rukoStrip1Group, 0.16, 0.18, 0.18, -48.12, SW_Y + 2.38, tz, whiteWallMat);
  }
  // Corrugated metal canopy eave + raised orange "KEBAB MONSTER" sign with twin eye rings
  const kmRoof = addBox(rukoStrip1Group, 1.3, 0.08, 5.9, -48.0, SW_Y + 3.28, -151.6, weatheredZincMat);
  kmRoof.rotation.z = -0.14;
  const kmSignMat = makeBannerMat(512, 140, (ctx, w, h) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f97316';
    ctx.font = '900 62px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KEBAB MONSTER', w / 2, 102);
    // Twin googly eyes above text
    for (const ex of [w * 0.42, w * 0.58]) {
      ctx.beginPath();
      ctx.arc(ex, 30, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#f97316';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, 30, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, 30, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#111827';
      ctx.fill();
    }
  });
  addBox(rukoStrip1Group, 0.12, 0.92, 5.4, -48.12, SW_Y + 3.72, -151.6, darkSteelMat);
  addSignPlane(rukoStrip1Group, 5.3, 0.86, -48.05, SW_Y + 3.72, -151.6, kmSignMat);
  // L2 recessed balcony with yellow railings, red shutter & NBA 2K24 upper header
  addBox(rukoStrip1Group, 0.12, 2.7, 5.6, -52.8, SW_Y + 5.4, -151.6, redShutterMat);
  addBox(rukoStrip1Group, 0.08, 0.08, 5.8, -48.6, SW_Y + 4.95, -151.6, yellowRailMat);
  for (let rz = -154.2; rz <= -148.8; rz += 0.65) {
    addBox(rukoStrip1Group, 0.05, 0.95, 0.05, -48.6, SW_Y + 4.48, rz, yellowRailMat);
  }
  const nbaHeaderMat = makeBannerMat(512, 144, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(0.5, '#1e3a5f');
    g.addColorStop(1, '#111827');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '900 54px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NBA 2K24 • PS5 LOUNGE', w / 2, 92);
  });
  addBox(rukoStrip1Group, 0.22, 1.38, 7.1, -48.12, SW_Y + 7.5, -150.9, darkSteelMat);
  addSignPlane(rukoStrip1Group, 6.95, 1.28, -48.0, SW_Y + 7.5, -150.9, nbaHeaderMat);

  // --- 1B. MIXUE (L1) + PAHLAWAN GADGET (L2) (z = -154.6 .. -166.0, Photo 1 center) ---
  // Deep open recessed Mixue cafe interior
  addBox(rukoStrip1Group, 0.16, 3.6, 10.8, -53.65, SW_Y + 1.85, -160.3, whiteWallMat);
  addBox(rukoStrip1Group, 0.14, 1.45, 5.6, -53.52, SW_Y + 2.35, -160.3, warmGlowMat);
  addBox(rukoStrip1Group, 1.05, 0.98, 4.8, -52.35, SW_Y + 0.5, -160.3, brightRedMat);
  // Long red-frame side counters & black high stools on both sides of open Mixue porch
  for (const sideZ of [-155.8, -164.8]) {
    addBox(rukoStrip1Group, 3.4, 0.06, 0.65, -50.2, SW_Y + 0.96, sideZ, whiteWallMat);
    addBox(rukoStrip1Group, 3.4, 0.06, 0.06, -50.2, SW_Y + 0.9, sideZ + 0.3, brightRedMat);
    for (let sx = -48.9; sx >= -51.6; sx -= 0.9) {
      addBox(rukoStrip1Group, 0.3, 0.68, 0.3, sx, SW_Y + 0.34, sideZ + (sideZ > -160 ? -0.45 : 0.45), darkSteelMat);
    }
  }
  // Corrugated canopy + bright-red MIXUE fascia with procedural Snow King mascot + hanging BOOYAH banner
  const mixueCanopy = addBox(rukoStrip1Group, 1.55, 0.09, 11.1, -48.0, SW_Y + 3.02, -160.3, zincMat);
  mixueCanopy.rotation.z = -0.15;
  const mixueFasciaMat = makeBannerMat(768, 256, (ctx, w, h) => {
    ctx.fillStyle = '#cf242a';
    ctx.fillRect(0, 0, w, h);
    // Snow King mascot on left
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(145, 168, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(145, 96, 36, 0, Math.PI * 2);
    ctx.fill();
    // Red cape & crown
    ctx.fillStyle = '#facc15';
    ctx.fillRect(126, 48, 38, 16);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(134, 92, 5, 0, Math.PI * 2);
    ctx.arc(156, 92, 5, 0, Math.PI * 2);
    ctx.fill();
    // Ice cream staff
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(88, 92, 10, 128);
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(93, 82, 16, 0, Math.PI * 2);
    ctx.fill();
    // MIXUE wordmark
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 116px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('MIXUE', 245, 152);
    ctx.font = '700 30px Arial, sans-serif';
    ctx.fillText('SINCE 1997 • ICE CREAM & TEA', 252, 204);
  });
  addBox(rukoStrip1Group, 0.24, 1.72, 10.9, -48.12, SW_Y + 4.02, -160.3, brightRedMat, true);
  addSignPlane(rukoStrip1Group, 10.75, 1.62, -47.99, SW_Y + 4.02, -160.3, mixueFasciaMat);
  const booyahMat = makeBannerMat(512, 144, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#0284c7');
    g.addColorStop(0.5, '#38bdf8');
    g.addColorStop(1, '#facc15');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MIXUE BOOYAH! • 10K - 18K', w / 2, 92);
  }, { doubleSide: true });
  addSignPlane(rukoStrip1Group, 7.6, 0.92, -47.42, SW_Y + 2.48, -160.3, booyahMat);
  // Tall red roadside pole sign ("← MIXUE ICE CREAM & TEA") on North corner (-165.6) + 2 black/yellow cones
  addBox(rukoStrip1Group, 0.11, 5.8, 0.11, -47.32, SW_Y + 2.9, -165.65, brightRedMat, true);
  addBox(rukoStrip1Group, 0.12, 1.15, 2.25, -47.32, SW_Y + 5.15, -164.65, brightRedMat, true);
  const mixueBladeMat = makeBannerMat(384, 192, (ctx, w, h) => {
    ctx.fillStyle = '#cf242a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MIXUE', w / 2, 102);
    ctx.font = '700 28px Arial, sans-serif';
    ctx.fillText('← ICE CREAM & TEA', w / 2, 152);
  }, { doubleSide: true });
  addSignPlane(rukoStrip1Group, 2.15, 1.05, -47.25, SW_Y + 5.15, -164.65, mixueBladeMat);
  addSignPlane(rukoStrip1Group, 2.15, 1.05, -47.39, SW_Y + 5.15, -164.65, mixueBladeMat, -Math.PI / 2);
  for (const cz of [-162.8, -164.2]) {
    addBox(rukoStrip1Group, 0.32, 0.62, 0.32, -47.6, SW_Y + 0.31, cz, darkSteelMat);
    addBox(rukoStrip1Group, 0.34, 0.16, 0.34, -47.6, SW_Y + 0.44, cz, yellowRailMat);
  }
  // L2 Pahlawan Gadget recessed balcony + grey ACP upper header + "RUKO INI DIKONTRAKAN" hanging sign
  addBox(rukoStrip1Group, 0.12, 2.8, 10.6, -52.8, SW_Y + 5.45, -160.3, redShutterMat);
  const pahlawanMat = makeBannerMat(640, 224, (ctx, w, h) => {
    ctx.fillStyle = '#8b95a0';
    ctx.fillRect(0, 0, w, h);
    // Red lightning '7' logo
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(64, 42);
    ctx.lineTo(148, 42);
    ctx.lineTo(98, 186);
    ctx.lineTo(80, 122);
    ctx.lineTo(114, 122);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.font = '900 58px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PAHLAWAN', 180, 96);
    ctx.fillStyle = '#dc2626';
    ctx.fillText('GADGET', 180, 154);
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 22px Arial, sans-serif';
    ctx.fillText('SERVICE | REPAIR | UPGRADE | SPAREPARTS', 180, 194);
  });
  addBox(rukoStrip1Group, 0.24, 1.56, 10.8, -48.12, SW_Y + 7.45, -160.3, acpGreyMat, true);
  addSignPlane(rukoStrip1Group, 10.65, 1.48, -47.99, SW_Y + 7.45, -160.3, pahlawanMat);
  const kontrakMat = makeBannerMat(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111827';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RUKO INI', w / 2, 74);
    ctx.fillStyle = '#b91c1c';
    ctx.fillText('DIKONTRAKAN', w / 2, 128);
    ctx.fillStyle = '#334155';
    ctx.font = '700 22px Arial, sans-serif';
    ctx.fillText('HUBUNGI', w / 2, 180);
    ctx.fillText('0895-3563-40580', w / 2, 214);
  });
  addSignPlane(rukoStrip1Group, 1.7, 1.45, -48.55, SW_Y + 5.75, -160.3, kontrakMat);

  // --- 1C. SOTO PADANG UDA UJANG (L1) + HANNARA / GALERI PESTA / WEBSTATION (L2) (z = -166.0 .. -178.4, Photo 2 left) ---
  // Deep open cream-yellow dining room with folding wood doors & 4 dining table sets
  addBox(rukoStrip1Group, 0.16, 3.6, 11.8, -53.65, SW_Y + 1.85, -172.2, creamWallMat);
  addBox(rukoStrip1Group, 0.18, 1.2, 4.8, -53.5, SW_Y + 2.3, -172.2, warmGlowMat);
  addBox(rukoStrip1Group, 0.9, 1.0, 3.8, -52.5, SW_Y + 0.5, -172.2, woodMat);
  for (const [tx, tz] of [
    [-49.0, -168.4],
    [-49.0, -175.8],
    [-51.2, -169.5],
    [-51.2, -174.6],
  ] as const) {
    addCafeTableSet(rukoStrip1Group, tx, tz, woodMat, darkSteelMat);
  }
  const udaUjangMat = makeBannerMat(768, 224, (ctx, w, h) => {
    ctx.fillStyle = '#f2e077';
    ctx.fillRect(0, 0, w, h);
    // Red decorative ribbons
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(28, 72, 210, 42);
    ctx.fillRect(w - 238, 72, 210, 42);
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RASO NAN KHAS', 133, 100);
    ctx.fillText('SALERO NAN PAS', w - 133, 100);
    // Center Minang crest & title
    ctx.fillStyle = '#991b1b';
    ctx.font = '900 48px Georgia, serif';
    ctx.fillText('UDA UJANG', w / 2, 112);
    ctx.font = '700 24px Arial, sans-serif';
    ctx.fillText('SOTO PADANG • DIPATI UKUR', w / 2, 152);
    // Lower appetizing red food banner strip
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 174, w, 50);
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 22px Arial, sans-serif';
    ctx.fillText('SOTO PADANG • NASI GORENG PADANG • TEH TALUA • ES JERUK', w / 2, 206);
  });
  addBox(rukoStrip1Group, 0.24, 1.52, 12.1, -48.12, SW_Y + 3.45, -172.2, hannaraYellowMat, true);
  addSignPlane(rukoStrip1Group, 11.95, 1.44, -47.99, SW_Y + 3.45, -172.2, udaUjangMat);
  // Mid-tier Galeri Pesta (blue) + webstation (white/black) signboard
  const galeriWebMat = makeBannerMat(768, 160, (ctx, w, h) => {
    ctx.fillStyle = '#2589d0';
    ctx.fillRect(0, 0, w * 0.48, h);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(w * 0.48, 0, w * 0.52, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 800 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Galeri Pesta', w * 0.24, 86);
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillText('SPESIALIS PERSEWAAN ALAT PESTA', w * 0.24, 126);
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 48px Arial, sans-serif';
    ctx.fillText('webstation', w * 0.74, 84);
    ctx.fillStyle = '#111827';
    ctx.fillRect(w * 0.48, 114, w * 0.52, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillText('ONE STOP WEB DESIGN SOLUTIONS', w * 0.74, 144);
  });
  addBox(rukoStrip1Group, 0.2, 1.02, 12.0, -48.14, SW_Y + 4.78, -172.2, darkSteelMat);
  addSignPlane(rukoStrip1Group, 11.85, 0.96, -48.03, SW_Y + 4.78, -172.2, galeriWebMat);
  // L2 Hannara recessed golden-yellow balcony + Hannara 한나라 upper header
  addBox(rukoStrip1Group, 0.14, 2.2, 11.6, -52.6, SW_Y + 6.0, -172.2, darkInteriorMat);
  addBox(rukoStrip1Group, 0.24, 1.56, 12.1, -48.12, SW_Y + 7.45, -172.2, hannaraYellowMat, true);
  const hannaraMat = makeBannerMat(640, 192, (ctx, w, h) => {
    ctx.fillStyle = '#ebba42';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#292524';
    ctx.font = 'italic 700 92px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Hannara', 54, 128);
    ctx.fillStyle = '#292524';
    ctx.fillRect(438, 44, 152, 92);
    ctx.fillStyle = '#ebba42';
    ctx.font = '800 44px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('한나라', 514, 108);
  });
  addSignPlane(rukoStrip1Group, 11.95, 1.48, -47.99, SW_Y + 7.45, -172.2, hannaraMat);

  // --- 1D. ARAGON TRANSPORT (L1) + NUSA KAMERA (L2) + STACKED SIGN TOWER (z = -178.4 .. -192.0, Photo 2 right) ---
  // Deep open shuttle garage bay hosting the white GLB Toyota HiAce van!
  addBox(rukoStrip1Group, 0.16, 3.6, 11.2, -55.0, SW_Y + 1.85, -184.4, darkConcreteMat);
  addBox(rukoStrip1Group, 0.16, 2.2, 4.4, -54.85, SW_Y + 1.4, -184.4, glassMat);
  addBox(rukoStrip1Group, 0.12, 0.7, 3.6, -54.75, SW_Y + 2.8, -184.4, warmGlowMat);
  const aragonMat = makeBannerMat(768, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w * 0.56, h * 0.68);
    ctx.fillStyle = '#d42029';
    ctx.fillRect(w * 0.56, 0, w * 0.44, h * 0.68);
    ctx.fillStyle = '#d42029';
    ctx.font = 'italic 900 58px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ARAGON', w * 0.28, 86);
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 28px Arial, sans-serif';
    ctx.fillText('T R A N S P O R T', w * 0.28, 128);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillText('SHUTTLE • TRAVEL • CHARTER', w * 0.78, 54);
    ctx.font = '900 34px Arial, sans-serif';
    ctx.fillText('0811 2222 9600', w * 0.78, 108);
    ctx.font = '600 18px Arial, sans-serif';
    ctx.fillText('www.aragontrans.com', w * 0.78, 146);
    // Lower red route valance
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('BOGOR • DEPOK • BSD SERPONG • PULOMAS • TASIKMALAYA • PURWOKERTO', w / 2, h * 0.88);
  });
  addBox(rukoStrip1Group, 0.24, 1.85, 11.4, -48.12, SW_Y + 3.65, -184.4, brightRedMat, true);
  addSignPlane(rukoStrip1Group, 11.25, 1.76, -47.99, SW_Y + 3.65, -184.4, aragonMat);
  // L2 Nusa Kamera recessed balcony + AC unit + dark camera banner + matte-black upper header
  addBox(rukoStrip1Group, 0.14, 2.6, 11.0, -52.8, SW_Y + 5.5, -184.4, redShutterMat);
  addAcUnit(rukoStrip1Group, -52.4, SW_Y + 6.1, -188.2);
  const nusaSubMat = makeBannerMat(640, 128, (ctx, w, h) => {
    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 26px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PHOTOGRAPHY • VIDEOGRAPHY • RENTAL EQUIPMENT', w / 2, 76);
  });
  addSignPlane(rukoStrip1Group, 11.1, 0.85, -48.05, SW_Y + 5.05, -184.4, nusaSubMat);
  const nusaHeaderMat = makeBannerMat(640, 192, (ctx, w, h) => {
    ctx.fillStyle = '#20242a';
    ctx.fillRect(0, 0, w, h);
    // Orange camera icon
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 8;
    ctx.strokeRect(58, 60, 76, 56);
    ctx.beginPath();
    ctx.arc(96, 88, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 62px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('NUSA', 158, 116);
    ctx.fillStyle = '#ea580c';
    ctx.fillText('KAMERA', 338, 116);
  });
  addBox(rukoStrip1Group, 0.24, 1.56, 11.4, -48.12, SW_Y + 7.45, -184.4, darkSteelMat, true);
  addSignPlane(rukoStrip1Group, 11.25, 1.48, -47.99, SW_Y + 7.45, -184.4, nusaHeaderMat);

  // Far-North stacked vertical sign tower (ARS / PAHLAWAN GADGET / NUSA KAMERA / ARAGON) + blue-umbrella snack stall
  addBox(rukoStrip1Group, 0.14, 7.6, 0.14, -47.55, SW_Y + 3.8, -190.4, rustyMetalMat, true);
  addBox(rukoStrip1Group, 0.14, 7.6, 0.14, -48.85, SW_Y + 3.8, -190.4, rustyMetalMat, true);
  const towerSigns: Array<{ y: number; h: number; bg: string; fg: string; t1: string; t2: string }> = [
    { y: 6.9, h: 1.05, bg: '#d4d8dd', fg: '#334155', t1: 'ARS', t2: 'COMMUNICATION' },
    { y: 5.55, h: 1.32, bg: '#1e2228', fg: '#ffffff', t1: 'PAHLAWAN GADGET', t2: 'DI LANTAI 2 ↗' },
    { y: 4.15, h: 1.08, bg: '#20242a', fg: '#f97316', t1: 'NUSA KAMERA', t2: 'KAMI ADA DI LANTAI 2' },
    { y: 2.85, h: 1.08, bg: '#f8fafc', fg: '#c81e2b', t1: 'ARAGON TRANSPORT', t2: '0811 2222 9600' },
  ];
  for (const ts of towerSigns) {
    const sMat = makeBannerMat(320, 160, (ctx, w, h) => {
      ctx.fillStyle = ts.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ts.fg;
      ctx.font = '900 32px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ts.t1, w / 2, 72);
      ctx.font = '700 22px Arial, sans-serif';
      ctx.fillText(ts.t2, w / 2, 118);
    }, { doubleSide: true });
    addBox(rukoStrip1Group, 1.45, ts.h, 0.14, -48.2, SW_Y + ts.y, -190.4, darkSteelMat);
    addSignPlane(rukoStrip1Group, 1.38, ts.h - 0.08, -48.2, SW_Y + ts.y, -190.32, sMat, 0);
  }
  // Tiny blue-umbrella street snack/sachet cart tucked beneath stacked sign tower
  addBox(rukoStrip1Group, 0.72, 1.15, 1.25, -48.25, SW_Y + 0.58, -191.1, woodMat);
  const snackUmb = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.95, 0.35, 8)), blueUmbrellaMat);
  snackUmb.position.set(-48.25, SW_Y + 2.08, -191.1);
  rukoStrip1Group.add(snackUmb);
  addBox(rukoStrip1Group, 0.05, 1.95, 0.05, -48.25, SW_Y + 1.02, -191.1, darkSteelMat);

  group.add(rukoStrip1Group);

  // =========================================================================
  // SEGMENT 2: 4-STORY REDDOORZ / KABOBS PREMIUM KEBAB + BLUE ACP TOWER (z = -192.0 .. -214.0, Photos 3 & 4)
  // =========================================================================
  const kabobsRedDoorzGroup = new THREE.Group();
  kabobsRedDoorzGroup.name = 'DipatiUkurNorthKabobsRedDoorz';

  // Concrete parking apron (-47.2 .. -53.8)
  addBox(kabobsRedDoorzGroup, 6.8, 0.12, 22.0, -50.6, SW_Y - 0.06, -203.0, concreteFloorMat);

  // 2A. Utility PLN Transformer Bay & Hanging KABOBS Chicken Kebab Banner (z = -192.0 .. -195.8, Photo 3 left)
  for (const [px, pz] of [
    [-47.95, -192.8],
    [-48.55, -194.9],
  ] as const) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 9.6, 10)), concreteFloorMat);
    pole.position.set(px, SW_Y + 4.8, pz);
    kabobsRedDoorzGroup.add(pole);
  }
  // Elevated grey ribbed PLN transformer box ("trafo tiang") + steel platform & insulators
  addBox(kabobsRedDoorzGroup, 1.15, 0.12, 2.6, -48.25, SW_Y + 5.15, -193.85, darkSteelMat);
  addBox(kabobsRedDoorzGroup, 0.92, 1.12, 1.38, -48.25, SW_Y + 5.78, -193.85, acpGreyMat, true);
  for (let rf = -0.55; rf <= 0.55; rf += 0.22) {
    addBox(kabobsRedDoorzGroup, 0.98, 0.92, 0.06, -48.25, SW_Y + 5.78, -193.85 + rf, darkConcreteMat);
  }
  // Wire-mesh fence & hanging yellow-red KABOBS CHICKEN KEBAB street banner
  addBox(kabobsRedDoorzGroup, 0.08, 2.8, 3.6, -49.2, SW_Y + 1.4, -193.85, darkSteelMat);
  const kabobsVertMat = makeBannerMat(256, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f5d04c');
    g.addColorStop(0.6, '#f59e0b');
    g.addColorStop(1, '#c81e2b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#991b1b';
    ctx.font = '900 40px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CHICKEN', w / 2, 102);
    ctx.fillText('KEBAB', w / 2, 152);
    // Stylized wrap
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(72, 195, 112, 175);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px Arial, sans-serif';
    ctx.fillText('KABOBS', w / 2, 445);
  }, { doubleSide: true });
  addSignPlane(kabobsRedDoorzGroup, 1.45, 3.45, -47.72, SW_Y + 2.75, -193.45, kabobsVertMat);

  // 2B. Main 4-Story Recessed Building Shell (z = -195.8 .. -208.8, h = 13.8m)
  addBox(kabobsRedDoorzGroup, 6.2, 13.8, 13.0, -56.4, SW_Y + 6.9, -202.3, creamWallMat);
  // Floor slabs for L2, L3, L4 & silver-white ACP roof parapet box
  addBox(kabobsRedDoorzGroup, 5.2, 0.42, 13.0, -50.8, SW_Y + 3.72, -202.3, hannaraYellowMat);
  addBox(kabobsRedDoorzGroup, 5.0, 0.36, 13.0, -50.9, SW_Y + 7.18, -202.3, mintConcreteMat);
  addBox(kabobsRedDoorzGroup, 5.0, 0.48, 13.0, -50.9, SW_Y + 10.35, -202.3, mintConcreteMat);
  addBox(kabobsRedDoorzGroup, 5.4, 1.35, 13.2, -50.7, SW_Y + 13.35, -202.3, acpWhiteMat, true);

  // Ground floor: open recessed KABOBS shopfront + bar stools + lobby glass
  addBox(kabobsRedDoorzGroup, 0.16, 3.4, 12.6, -53.3, SW_Y + 1.75, -202.3, warmInteriorMat);
  addBox(kabobsRedDoorzGroup, 0.12, 3.2, 4.2, -51.6, SW_Y + 1.65, -198.2, glassMat);
  addBox(kabobsRedDoorzGroup, 0.12, 3.2, 4.2, -51.6, SW_Y + 1.65, -206.4, glassMat);
  addBox(kabobsRedDoorzGroup, 0.95, 1.0, 3.6, -52.4, SW_Y + 0.5, -202.3, woodMat);
  addBox(kabobsRedDoorzGroup, 0.14, 0.55, 2.8, -53.15, SW_Y + 2.9, -202.3, brightRedMat);
  for (let sz = -203.2; sz >= -205.2; sz -= 0.72) {
    addBox(kabobsRedDoorzGroup, 0.32, 0.75, 0.32, -50.2, SW_Y + 0.38, sz, whiteWallMat);
  }
  // Slender white structural columns spanning L1..L4
  for (const cz of [-196.1, -200.2, -204.4, -208.5]) {
    addBox(kabobsRedDoorzGroup, 0.32, 13.0, 0.32, -48.6, SW_Y + 6.5, cz, whiteWallMat, true);
  }
  // L2 recessed glass windows + giant square yellow KABOBS PREMIUM KEBAB billboard!
  addBox(kabobsRedDoorzGroup, 0.12, 2.6, 12.4, -52.2, SW_Y + 5.35, -202.3, glassMat);
  const kabobsBigMat = makeBannerMat(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ecc857';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(220, 34, 240, 62);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.strokeRect(220, 34, 240, 62);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KABOBS', 340, 74);
    // Appetizing kebab wrap graphic center-left
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.ellipse(205, 295, 115, 85, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.ellipse(215, 285, 78, 56, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(225, 292, 52, 34, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // 3 circular badges on right: MORE MEAT / MORE VEGGIES / MORE FUN
    const badges = ['MORE\nMEAT', 'MORE\nVEGGIES', 'MORE\nFUN'];
    badges.forEach((b, idx) => {
      const cy = 185 + idx * 112;
      ctx.beginPath();
      ctx.arc(415, cy, 44, 0, Math.PI * 2);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#7c2d12';
      ctx.font = '900 18px Arial, sans-serif';
      const lines = b.split('\n');
      ctx.fillText(lines[0], 415, cy - 4);
      ctx.fillText(lines[1], 415, cy + 18);
    });
  });
  addBox(kabobsRedDoorzGroup, 0.16, 3.25, 5.2, -48.35, SW_Y + 5.45, -202.3, hannaraYellowMat, true);
  addSignPlane(kabobsRedDoorzGroup, 5.1, 3.15, -48.25, SW_Y + 5.45, -202.3, kabobsBigMat);

  // Projecting translucent ribbed polycarbonate skylight awning on white steel truss (y = 7.25m, Photos 3 & 4!)
  const polyCanopy = addBox(kabobsRedDoorzGroup, 2.35, 0.08, 12.6, -47.45, SW_Y + 7.28, -202.3, polyCanopyMat);
  polyCanopy.rotation.z = -0.14;
  for (let tz = -208.4; tz <= -196.0; tz += 2.05) {
    const rib = addBox(kabobsRedDoorzGroup, 2.38, 0.09, 0.07, -47.45, SW_Y + 7.22, tz, acpWhiteMat);
    rib.rotation.z = -0.14;
  }

  // L3 & L4 recessed open-air balconies with dark iron railings, warm soffit downlights & centered pink-red RedDoorz sign!
  for (const by of [7.38, 10.6]) {
    addBox(kabobsRedDoorzGroup, 0.14, 2.6, 12.4, -52.6, SW_Y + by + 1.3, -202.3, glassMat);
    addBox(kabobsRedDoorzGroup, 0.06, 0.06, 12.6, -48.55, SW_Y + by + 1.02, -202.3, darkSteelMat);
    for (let rz = -208.2; rz <= -196.2; rz += 0.72) {
      addBox(kabobsRedDoorzGroup, 0.04, 0.98, 0.04, -48.55, SW_Y + by + 0.52, rz, darkSteelMat);
    }
    for (const lz of [-206.0, -202.3, -198.6]) {
      const dl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12)), warmGlowMat);
      dl.position.set(-49.8, SW_Y + by + 2.75, lz);
      kabobsRedDoorzGroup.add(dl);
    }
  }
  const redDoorzMat = makeBannerMat(384, 112, (ctx, w, h) => {
    ctx.fillStyle = '#e05363';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RedDoorz', w / 2, 74);
  });
  addBox(kabobsRedDoorzGroup, 0.14, 0.88, 3.1, -48.42, SW_Y + 10.6, -202.3, brightRedMat);
  addSignPlane(kabobsRedDoorzGroup, 3.0, 0.8, -48.34, SW_Y + 10.6, -202.3, redDoorzMat);

  // 2C. Iconic 4-Story Projecting Cobalt-Blue ACP Grid Tower (z = -208.8 .. -214.0, Photos 3 & 4 right!)
  addBox(kabobsRedDoorzGroup, 4.6, 13.4, 5.2, -50.2, SW_Y + 6.7, -211.4, blueAcpTowerMat, true);
  // KOST PREMIUM NSP sign on lower front face of blue tower
  const nspTowerSignMat = makeBannerMat(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KOST PREMIUM', w / 2, 42);
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 68px Arial, sans-serif';
    ctx.fillText('NSP', w / 2, 114);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillText('WA 081221006554', w / 2, 160);
  });
  addSignPlane(kabobsRedDoorzGroup, 1.35, 1.08, -47.88, SW_Y + 3.25, -210.1, nspTowerSignMat);
  // Red RedDoorz vertical amenity board on North edge + potted tropical plants at base
  addBox(kabobsRedDoorzGroup, 0.2, 2.2, 1.3, -47.82, SW_Y + 2.8, -213.45, brightRedMat);
  addSignPlane(kabobsRedDoorzGroup, 1.2, 0.5, -47.7, SW_Y + 3.45, -213.45, redDoorzMat);
  for (const pz of [-209.6, -211.4, -213.0]) {
    addBox(kabobsRedDoorzGroup, 0.55, 0.42, 0.55, -47.55, SW_Y + 0.21, pz, darkConcreteMat);
    const bush = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.42, 0)), leafMidMat);
    bush.position.set(-47.55, SW_Y + 0.68, pz);
    kabobsRedDoorzGroup.add(bush);
  }

  group.add(kabobsRedDoorzGroup);

  // =========================================================================
  // SEGMENT 3: REZ HAIRCUT + LAUNDRYDAY + KUE PUKIS + HERITAGE HOUSE 90 + KIOS DU (z = -214.0 .. -253.8, Photos 5, 6, 7)
  // =========================================================================
  const rezHeritageKiosGroup = new THREE.Group();
  rezHeritageKiosGroup.name = 'DipatiUkurNorthRezHeritageKios';

  // Concrete apron strip along Rez/LaundryDay/Kue Pukis & Kios DU
  addBox(rezHeritageKiosGroup, 6.8, 0.12, 39.8, -50.6, SW_Y - 0.06, -233.9, concreteFloorMat);

  // --- 3A. REZ Haircut & Shaves + LaundryDay + KUE PUKIS KOTA BARU (z = -214.0 .. -231.0, Photo 5) ---
  // Rear body & sloped corrugated zinc roof behind the 3 low 1-story shops
  addBox(rezHeritageKiosGroup, 5.2, 4.4, 17.0, -56.0, SW_Y + 2.2, -222.5, whiteWallMat);
  const lowStripRoof = addBox(rezHeritageKiosGroup, 6.4, 0.14, 17.2, -52.8, SW_Y + 4.35, -222.5, weatheredZincMat);
  lowStripRoof.rotation.z = -0.18;
  for (const dz of [-214.1, -219.8, -225.4, -230.9]) {
    addBox(rezHeritageKiosGroup, 5.2, 3.6, 0.22, -51.2, SW_Y + 1.8, dz, whiteWallMat);
  }

  // (i) REZ Haircut & Shaves (-214.0 .. -219.8)
  addBox(rezHeritageKiosGroup, 0.22, 2.3, 5.6, -48.6, SW_Y + 4.15, -216.9, darkSteelMat, true);
  addBox(rezHeritageKiosGroup, 0.12, 2.95, 5.2, -51.2, SW_Y + 1.5, -216.9, glassMat);
  addBox(rezHeritageKiosGroup, 0.16, 2.9, 5.2, -53.2, SW_Y + 1.5, -216.9, warmInteriorMat);
  const rezSignMat = makeBannerMat(384, 384, (ctx, w, h) => {
    ctx.fillStyle = '#2f4538';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 72px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('REZ', w / 2, 108);
    // Crossed gold scissors
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(120, 140);
    ctx.lineTo(264, 248);
    ctx.moveTo(264, 140);
    ctx.lineTo(120, 248);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 32px Georgia, serif';
    ctx.fillText('Haircut & Shaves', w / 2, 325);
  });
  addSignPlane(rezHeritageKiosGroup, 3.4, 2.1, -48.46, SW_Y + 4.18, -216.9, rezSignMat);
  // Protruding white rounded side lightbox + corrugated awning + red 40K strip + barber pole + green bench
  addBox(rezHeritageKiosGroup, 1.3, 1.25, 0.22, -47.95, SW_Y + 4.1, -214.6, acpWhiteMat, true);
  const rezAwning = addBox(rezHeritageKiosGroup, 1.8, 0.08, 5.7, -48.1, SW_Y + 2.9, -216.9, weatheredZincMat);
  rezAwning.rotation.z = -0.14;
  addBox(rezHeritageKiosGroup, 0.08, 0.44, 1.65, -47.9, SW_Y + 2.55, -215.6, brightRedMat);
  addBox(rezHeritageKiosGroup, 0.55, 0.48, 2.2, -49.2, SW_Y + 0.24, -215.8, forestGreenMat);

  // (ii) LaundryDay (-219.8 .. -225.4)
  addBox(rezHeritageKiosGroup, 0.16, 3.0, 5.2, -53.2, SW_Y + 1.5, -222.6, creamWallMat);
  addBox(rezHeritageKiosGroup, 0.9, 0.96, 3.4, -52.4, SW_Y + 0.48, -222.6, woodMat);
  // Open teal folding iron gate leaves + 3 blue plastic stools lined up inside!
  addBox(rezHeritageKiosGroup, 0.14, 2.6, 0.55, -50.1, SW_Y + 1.3, -220.2, tealGateMat);
  addBox(rezHeritageKiosGroup, 0.14, 2.6, 0.55, -50.1, SW_Y + 1.3, -225.0, tealGateMat);
  for (const sz of [-221.6, -222.6, -223.6]) {
    addBox(rezHeritageKiosGroup, 0.34, 0.46, 0.34, -51.45, SW_Y + 0.23, sz, blueStoolMat);
  }
  const laundrySignMat = makeBannerMat(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    // Blue/green washing machine mascot icon
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(34, 34, 86, 94);
    ctx.fillStyle = '#84cc16';
    ctx.fillRect(34, 26, 86, 18);
    ctx.beginPath();
    ctx.arc(77, 88, 26, 0, Math.PI * 2);
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#3b82f6';
    ctx.font = '900 54px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LaundryDay', 142, 86);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('PICK UP DELIVERY SERVICE', 146, 126);
  });
  addBox(rezHeritageKiosGroup, 0.2, 1.05, 5.2, -48.55, SW_Y + 3.68, -222.6, acpWhiteMat, true);
  addSignPlane(rezHeritageKiosGroup, 5.1, 0.96, -48.43, SW_Y + 3.68, -222.6, laundrySignMat);
  const laundryBannerMat = makeBannerMat(512, 160, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#bae6fd');
    g.addColorStop(0.6, '#86efac');
    g.addColorStop(1, '#16a34a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#14532d';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LAUNDRY KILOAN 5000/kg • BED COVER 30K', w / 2, 92);
  }, { doubleSide: true });
  const ldAwning = addBox(rezHeritageKiosGroup, 1.75, 0.08, 5.6, -48.1, SW_Y + 2.92, -222.6, weatheredZincMat);
  ldAwning.rotation.z = -0.14;
  addSignPlane(rezHeritageKiosGroup, 5.1, 0.92, -47.42, SW_Y + 2.38, -222.6, laundryBannerMat);

  // (iii) KUE PUKIS KOTA BARU (-225.4 .. -231.0)
  addBox(rezHeritageKiosGroup, 0.16, 3.0, 5.2, -53.2, SW_Y + 1.5, -228.2, darkInteriorMat);
  const pukisSignMat = makeBannerMat(512, 176, (ctx, w, h) => {
    ctx.fillStyle = '#e7d083';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3f2a1d';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#291c14';
    ctx.font = '900 28px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KUE PUKIS', w / 2 + 25, 58);
    ctx.font = '900 46px Arial, sans-serif';
    ctx.fillText('KOTA BARU', w / 2 + 25, 112);
    ctx.font = '700 22px Arial, sans-serif';
    ctx.fillText('CABANG ASLI YOGYAKARTA', w / 2 + 25, 148);
  });
  addBox(rezHeritageKiosGroup, 0.2, 1.25, 5.3, -48.55, SW_Y + 3.72, -228.2, hannaraYellowMat, true);
  addSignPlane(rezHeritageKiosGroup, 5.15, 1.16, -48.43, SW_Y + 3.72, -228.2, pukisSignMat);
  // Open dark-steel 2nd-floor frame above Kue Pukis (Photo 5 upper right!)
  for (const fz of [-225.8, -230.6]) {
    addBox(rezHeritageKiosGroup, 0.08, 2.6, 0.08, -48.9, SW_Y + 5.65, fz, darkSteelMat);
  }
  addBox(rezHeritageKiosGroup, 3.8, 0.1, 5.2, -50.8, SW_Y + 6.9, -228.2, weatheredZincMat);
  // Projecting glass-and-yellow KUE PUKIS street showcase counter (Photo 5 bottom-right!)
  addBox(rezHeritageKiosGroup, 1.05, 0.96, 2.35, -48.4, SW_Y + 0.48, -228.4, hannaraYellowMat, true);
  addBox(rezHeritageKiosGroup, 0.95, 0.72, 2.25, -48.4, SW_Y + 1.32, -228.4, glassMat);
  addSignPlane(rezHeritageKiosGroup, 2.25, 0.88, -47.86, SW_Y + 0.48, -228.4, pukisSignMat);

  // --- 3B. VINTAGE BANDUNG HERITAGE HOUSE NO. 90 (z = -231.0 .. -244.6, Photo 6) ---
  // Exposed weathered red-brick neighbor gable wall on South edge (-231.1)
  addBox(rezHeritageKiosGroup, 6.4, 5.8, 0.32, -53.8, SW_Y + 2.9, -231.15, redBrickMat, true);
  // Set-back vintage cream residence (x = -51.6 .. -58.8) with recessed veranda, garage door '90' & slatted porch screen
  addBox(rezHeritageKiosGroup, 7.2, 3.35, 13.0, -55.2, SW_Y + 1.68, -237.8, creamWallMat, true);
  // Dark brown wooden garage door on South/left bay (-232.0 .. -235.2) + yellow "90" plaque
  addBox(rezHeritageKiosGroup, 0.18, 2.45, 3.1, -51.62, SW_Y + 1.24, -233.6, darkWoodMat);
  const plaque90Mat = makeBannerMat(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#facc15';
    ctx.font = '900 72px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('90', w / 2, 92);
  });
  addSignPlane(rezHeritageKiosGroup, 0.34, 0.34, -51.5, SW_Y + 2.38, -235.4, plaque90Mat);
  // Recessed dark slatted wooden porch screen on right/North half (-238.0 .. -243.4)
  addBox(rezHeritageKiosGroup, 0.2, 2.25, 5.2, -51.65, SW_Y + 1.15, -240.6, darkWoodMat);
  addBox(rezHeritageKiosGroup, 0.14, 0.55, 5.2, -51.65, SW_Y + 2.58, -240.6, glassMat);
  // Authentic sloped weathered clay-terracotta genteng pitched roof (front & rear slopes + ridge cap!)
  const frontGenteng = addBox(rezHeritageKiosGroup, 4.9, 0.18, 13.5, -53.0, SW_Y + 4.25, -237.8, gentengRoofMat, true);
  frontGenteng.rotation.z = -0.44;
  const backGenteng = addBox(rezHeritageKiosGroup, 4.9, 0.18, 13.5, -57.2, SW_Y + 4.25, -237.8, gentengRoofMat);
  backGenteng.rotation.z = 0.44;
  addBox(rezHeritageKiosGroup, 0.34, 0.24, 13.6, -55.1, SW_Y + 5.28, -237.8, gentengRoofMat);
  // Black wrought-iron front fence on low mossy stone curb + graffiti-tagged black concrete gate pillar!
  addBox(rezHeritageKiosGroup, 0.32, 0.34, 9.6, -48.35, SW_Y + 0.17, -239.6, concreteFloorMat);
  addBox(rezHeritageKiosGroup, 0.1, 0.1, 13.4, -48.35, SW_Y + 1.25, -237.8, darkSteelMat);
  addBox(rezHeritageKiosGroup, 0.1, 0.1, 13.4, -48.35, SW_Y + 0.48, -237.8, darkSteelMat);
  for (let fz = -244.4; fz <= -231.2; fz += 0.34) {
    addBox(rezHeritageKiosGroup, 0.04, 1.15, 0.04, -48.35, SW_Y + 0.78, fz, darkSteelMat);
  }
  addBox(rezHeritageKiosGroup, 0.68, 1.52, 1.12, -48.35, SW_Y + 0.76, -235.5, graffitiPillarMat, true);
  // Lush overgrown Bandung garden bushes & tall wispy tree inside fence (Photo 6!)
  const bushSpecs: Array<[number, number, number, number]> = [
    [-49.5, 1.35, -237.4, 1.25],
    [-49.8, 0.95, -238.8, 0.92],
    [-49.2, 0.78, -240.4, 0.85],
    [-49.3, 0.82, -242.0, 0.9],
    [-49.1, 0.72, -243.4, 0.78],
  ];
  bushSpecs.forEach(([bx, by, bz, r], idx) => {
    const b = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(r, 1)),
      idx % 2 === 0 ? leafMidMat : leafDarkMat
    );
    b.position.set(bx, SW_Y + by, bz);
    b.scale.set(0.95, 0.85, 1.1);
    rezHeritageKiosGroup.add(b);
  });
  const yardTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8)), woodMat);
  yardTrunk.position.set(-50.1, SW_Y + 1.8, -242.6);
  rezHeritageKiosGroup.add(yardTrunk);
  const yardCrown = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.15, 1)), leafLightMat);
  yardCrown.position.set(-50.1, SW_Y + 3.6, -242.6);
  rezHeritageKiosGroup.add(yardCrown);

  // --- 3C. KIOS DU (CLAS MILD PURPLE DUO / BLUETEA DUO) + NARROW ALLEY INTO WARMINDO BETUAH (z = -244.6 .. -253.8, Photo 7) ---
  // Weathered mustard-yellow corrugated metal kiosk (-245.5 .. -251.0) with open serving window!
  addBox(rezHeritageKiosGroup, 3.4, 1.12, 5.4, -50.2, SW_Y + 0.56, -248.25, kiosYellowGraffitiMat, true);
  addBox(rezHeritageKiosGroup, 3.4, 1.55, 0.18, -50.2, SW_Y + 1.9, -245.64, kiosYellowGraffitiMat);
  addBox(rezHeritageKiosGroup, 3.4, 1.55, 0.18, -50.2, SW_Y + 1.9, -250.86, kiosYellowGraffitiMat);
  addBox(rezHeritageKiosGroup, 0.18, 1.55, 5.4, -51.8, SW_Y + 1.9, -248.25, darkInteriorMat);
  // Open serving counter maroon wooden ledge + bottled water row + hanging colorful snack/coffee sachets + glass vitrine!
  addBox(rezHeritageKiosGroup, 0.42, 0.08, 4.2, -48.45, SW_Y + 1.14, -248.25, maroonWoodMat);
  addBox(rezHeritageKiosGroup, 0.58, 0.85, 1.35, -49.1, SW_Y + 1.58, -249.65, glassMat);
  addBox(rezHeritageKiosGroup, 0.22, 0.65, 1.25, -49.25, SW_Y + 1.55, -249.65, warmGlowMat);
  const sachetColors = [brightRedMat, yellowRailMat, blueStoolMat, forestGreenMat, orangeSculptMat];
  for (let si = 0; si < 10; si += 1) {
    addBox(
      rezHeritageKiosGroup,
      0.06,
      0.56,
      0.24,
      -48.62,
      SW_Y + 2.02,
      -246.35 - si * 0.36,
      sachetColors[si % sachetColors.length]
    );
  }
  for (let bi = 0; bi < 6; bi += 1) {
    const btl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8)), acpWhiteMat);
    btl.position.set(-48.42, SW_Y + 1.28, -247.3 - bi * 0.18);
    rezHeritageKiosGroup.add(btl);
  }
  // Corrugated zinc overhang canopy + dark navy/purple "CLAS MILD PURPLE DUO / BLUETEA DUO • KIOS DU" header!
  const kiosRoof = addBox(rezHeritageKiosGroup, 4.6, 0.1, 6.2, -49.8, SW_Y + 2.75, -248.25, weatheredZincMat, true);
  kiosRoof.rotation.z = -0.08;
  const clasMildMat = makeBannerMat(640, 224, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w * 0.82, 0);
    g.addColorStop(0, '#1e1b4b');
    g.addColorStop(0.5, '#0f172a');
    g.addColorStop(1, '#1e3a5f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w * 0.82, h);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(w * 0.82, 0, w * 0.18, h);
    // Purple & Blue neon circles
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(145, 112, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(375, 112, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CLAS MILD', 145, 116);
    ctx.fillText('CLAS MILD', 375, 116);
    ctx.fillStyle = '#c084fc';
    ctx.font = '800 18px Arial, sans-serif';
    ctx.fillText('PURPLE DUO', 145, 186);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('BLUETEA DUO', 375, 186);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillText('KIOS', w * 0.91, 102);
    ctx.fillText('DU', w * 0.91, 142);
  });
  addBox(rezHeritageKiosGroup, 0.22, 1.38, 5.6, -48.32, SW_Y + 3.55, -248.25, darkSteelMat, true);
  addSignPlane(rezHeritageKiosGroup, 5.45, 1.28, -48.2, SW_Y + 3.55, -248.25, clasMildMat);
  // Weathered grey-white wooden L-bench at front-South corner of Kios DU
  addBox(rezHeritageKiosGroup, 0.56, 0.08, 2.35, -47.72, SW_Y + 0.44, -246.5, concreteFloorMat);
  addBox(rezHeritageKiosGroup, 1.55, 0.08, 0.52, -48.25, SW_Y + 0.44, -245.55, concreteFloorMat);
  for (const lz of [-247.4, -245.6]) {
    addBox(rezHeritageKiosGroup, 0.08, 0.42, 0.08, -47.72, SW_Y + 0.21, lz, woodMat);
  }
  // Open yellow side door + narrow gritty alley gap (-251.0 .. -253.8) with Betuah's black-tiled side bench & trash bags!
  addBox(rezHeritageKiosGroup, 0.65, 2.15, 0.08, -48.55, SW_Y + 1.08, -251.1, kiosYellowGraffitiMat);
  addBox(rezHeritageKiosGroup, 1.6, 0.52, 0.62, -48.95, SW_Y + 0.26, -252.95, darkSteelMat);
  const trashBag = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.32, 0)), darkSteelMat);
  trashBag.position.set(-48.35, SW_Y + 0.26, -253.35);
  rezHeritageKiosGroup.add(trashBag);

  group.add(rezHeritageKiosGroup);

  // =========================================================================
  // SEGMENT 4: AKHBAR DIGITAL PRINTING & ADJACENT GLASS SHOPFRONT NORTH OF WARMINDO BETUAH (z = -264.2 .. -278.5, Photo 8 right)
  // =========================================================================
  const akhbarPrintingGroup = new THREE.Group();
  akhbarPrintingGroup.name = 'DipatiUkurNorthAkhbarPrinting';

  addBox(akhbarPrintingGroup, 6.8, 0.12, 14.3, -50.6, SW_Y - 0.06, -271.35, concreteFloorMat);
  addBox(akhbarPrintingGroup, 6.4, 5.2, 14.2, -55.8, SW_Y + 2.6, -271.35, whiteWallMat);
  addBox(akhbarPrintingGroup, 11.4, 0.36, 14.4, -53.2, SW_Y + 5.38, -271.35, darkSteelMat);

  // 4A. Akhbar Digital Printing (-264.2 .. -272.2): white/green corrugated upper fascia + bright yellow banner + recessed glass print shop
  addBox(akhbarPrintingGroup, 0.18, 2.05, 8.0, -48.25, SW_Y + 4.18, -268.2, acpWhiteMat, true);
  addBox(akhbarPrintingGroup, 0.14, 3.1, 7.6, -50.4, SW_Y + 1.58, -268.2, glassMat);
  addBox(akhbarPrintingGroup, 0.16, 3.1, 7.6, -52.6, SW_Y + 1.58, -268.2, warmInteriorMat);
  addBox(akhbarPrintingGroup, 0.9, 0.92, 3.6, -51.6, SW_Y + 0.46, -268.2, whiteWallMat);
  addBox(akhbarPrintingGroup, 0.18, 0.6, 3.2, -52.45, SW_Y + 2.4, -268.2, warmGlowMat);
  const akhbarBannerMat = makeBannerMat(768, 224, (ctx, w, h) => {
    ctx.fillStyle = '#f3e34c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111827';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STICKER • ARTPAPER', 28, 52);
    ctx.fillText('NAMETAG • BUKU', 28, 86);
    ctx.fillText('KEYCHAIN', 28, 120);
    ctx.textAlign = 'right';
    ctx.fillText('X-BANNER • ROLL BANNER', w - 28, 52);
    ctx.fillText('HOLOGRAM • TUMBLER', w - 28, 86);
    ctx.fillText('PLAKAT', w - 28, 120);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'italic 900 72px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Akhbar', w / 2, 118);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '800 26px Arial, sans-serif';
    ctx.fillText('DIGITAL PRINTING • WA 0812 1423 2144', w / 2, 178);
  });
  addBox(akhbarPrintingGroup, 0.22, 1.52, 7.8, -48.12, SW_Y + 3.45, -268.2, hannaraYellowMat, true);
  addSignPlane(akhbarPrintingGroup, 7.65, 1.44, -47.99, SW_Y + 3.45, -268.2, akhbarBannerMat);

  // 4B. Adjacent White-Framed Glass Shopfront (-272.2 .. -278.5, Photo 8 far-right!)
  addBox(akhbarPrintingGroup, 0.22, 2.05, 6.2, -48.25, SW_Y + 4.18, -275.3, akhbarGreenCorrugMat, true);
  addBox(akhbarPrintingGroup, 0.14, 3.1, 5.8, -49.2, SW_Y + 1.58, -275.3, glassMat);
  for (const mz of [-272.4, -274.3, -276.2, -278.1]) {
    addBox(akhbarPrintingGroup, 0.16, 3.15, 0.1, -49.18, SW_Y + 1.58, mz, acpWhiteMat);
  }
  addBox(akhbarPrintingGroup, 0.16, 0.12, 5.8, -49.18, SW_Y + 2.48, -275.3, acpWhiteMat);

  group.add(akhbarPrintingGroup);

  // =========================================================================
  // REALISTIC GLB VEHICLE SLOTS (White Aragon Toyota HiAce Van + 14 Parked Scooters!)
  // =========================================================================
  const carSlots: NorthToBetuahCarSlot[] = [];
  const vanRoot = new THREE.Group();
  vanRoot.position.set(-50.8, SW_Y + 0.02, -184.2);
  vanRoot.rotation.y = Math.PI / 2;
  const vanFb = new THREE.Group();
  const vanWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.28 }));
  addBox(vanFb, 1.82, 1.38, 4.5, 0, 0.96, 0, vanWhiteMat);
  vanRoot.add(vanFb);
  rukoStrip1Group.add(vanRoot);
  carSlots.push({
    carRoot: vanRoot,
    fallbackGroup: vanFb,
    variant: 'VAN',
    bodyHex: 0xf8fafc,
    targetLength: 4.8,
  });

  const bikeSlots: NorthToBetuahBikeSlot[] = [];
  const addBikeSlot = (
    parent: THREE.Group,
    x: number,
    z: number,
    rotY: number,
    variant: OpenSourceBikeVariant,
    bodyHex: number,
    leanZ: number
  ) => {
    const bikeRoot = new THREE.Group();
    bikeRoot.position.set(x, SW_Y + 0.02, z);
    bikeRoot.rotation.y = rotY;
    const fallbackGroup = new THREE.Group();
    const fbMat = trackMat(new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42, metalness: 0.32 }));
    addBox(fallbackGroup, 0.42, 0.52, 1.45, 0, 0.54, 0, fbMat);
    bikeRoot.add(fallbackGroup);
    parent.add(bikeRoot);
    bikeSlots.push({ bikeRoot, fallbackGroup, variant, bodyHex, leanZ });
  };

  // Scooters in front of Kebab Monster, Mixue & Soto Padang Uda Ujang (Photos 1 & 2)
  addBikeSlot(rukoStrip1Group, -47.45, -153.2, -Math.PI / 2 + 0.22, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(rukoStrip1Group, -47.45, -155.4, -Math.PI / 2 + 0.14, 'MAXI', 0x1e293b, -0.07);
  addBikeSlot(rukoStrip1Group, -47.45, -158.6, -Math.PI / 2 + 0.18, 'MATIC', 0x991b1b, 0.08);
  addBikeSlot(rukoStrip1Group, -47.45, -160.2, -Math.PI / 2 - 0.12, 'SCOOPY_RETRO', 0x111827, -0.08);
  addBikeSlot(rukoStrip1Group, -47.45, -165.0, -Math.PI / 2 + 0.25, 'SCOOPY_RETRO', 0xe2e8f0, 0.07);
  addBikeSlot(rukoStrip1Group, -47.45, -176.6, -Math.PI / 2 + 0.15, 'MATIC', 0x27272a, -0.08);

  // Scooters in front of Kabobs & Cobalt-Blue NSP Tower (Photo 3)
  addBikeSlot(kabobsRedDoorzGroup, -47.55, -197.4, -Math.PI / 2 + 0.2, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(kabobsRedDoorzGroup, -47.55, -198.6, -Math.PI / 2 + 0.1, 'SCOOPY_RETRO', 0xcbd5e1, -0.07);
  addBikeSlot(kabobsRedDoorzGroup, -47.55, -206.4, -Math.PI / 2 - 0.15, 'MAXI', 0x1e293b, 0.08);
  addBikeSlot(kabobsRedDoorzGroup, -47.55, -212.2, -Math.PI / 2 + 0.12, 'STREET', 0x991b1b, -0.08);

  // Scooters in front of REZ Haircut & LaundryDay (Photo 5)
  addBikeSlot(rezHeritageKiosGroup, -47.55, -216.2, -Math.PI / 2 + 0.28, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(rezHeritageKiosGroup, -47.55, -217.5, -Math.PI / 2 + 0.18, 'SCOOPY_RETRO', 0xf8fafc, -0.07);

  // Scooters in front of Akhbar Printing (Photo 8 right)
  addBikeSlot(akhbarPrintingGroup, -47.55, -267.4, -Math.PI / 2 + 0.16, 'MATIC', 0x1d4ed8, 0.08);
  addBikeSlot(akhbarPrintingGroup, -47.55, -273.6, -Math.PI / 2 - 0.1, 'MAXI', 0x18181b, -0.07);

  const cullZones: NorthToBetuahCullZone[] = [
    { group: rukoStrip1Group, minZ: -192.5, maxZ: -147.0, name: 'DipatiUkurNorthRukoStrip1' },
    { group: kabobsRedDoorzGroup, minZ: -214.5, maxZ: -191.5, name: 'DipatiUkurNorthKabobsRedDoorz' },
    { group: rezHeritageKiosGroup, minZ: -254.0, maxZ: -213.5, name: 'DipatiUkurNorthRezHeritageKios' },
    { group: akhbarPrintingGroup, minZ: -279.0, maxZ: -264.0, name: 'DipatiUkurNorthAkhbarPrinting' },
  ];

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, carSlots, bikeSlots, cullZones, dispose };
}
