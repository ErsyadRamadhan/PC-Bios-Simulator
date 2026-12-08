import * as THREE from 'three';
import { buildKebabMonsterBuilding } from './KebabMonsterBuilder';
import { buildMixuePahlawanGadgetBuilding } from './MixuePahlawanGadgetBuilder';
import { buildHannaraUdaUjangBuilding } from './HannaraUdaUjangBuilder';
import { buildAragonNusaKameraBuilding } from './AragonNusaKameraBuilder';
import { buildKabobsRedDoorzNspBuilding } from './KabobsRedDoorzNspBuilder';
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
  const weatheredZincMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x777670, roughness: 0.84, metalness: 0.25 }));
  const brightRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc81e2b, roughness: 0.48 }));
  const forestGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d6847, roughness: 0.72 }));
  const orangeSculptMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97226, roughness: 0.56 }));
  const yellowRailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdca514, roughness: 0.52, metalness: 0.2 }));
  const hannaraYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b43c, roughness: 0.68 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7b4f2b, roughness: 0.74 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.8 }));
  const acpGreyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa4af, roughness: 0.44, metalness: 0.32 }));
  const acpWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdce1e7, roughness: 0.42, metalness: 0.25 }));
  const tealGateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f6c78, roughness: 0.62, metalness: 0.3 }));
  const blueStoolMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b6cb0, roughness: 0.45 }));
  const maroonWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b1d22, roughness: 0.72 }));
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

  // =========================================================================
  // SEGMENT 1: 2-STORY RUKO STRIP 1 (z = -147.2 .. -192.0, Photos 1 & 2)
  //   Kebab Monster + Mixue/Pahlawan Gadget + Soto Padang Uda Ujang/Hannara + Aragon Transport/Nusa Kamera
  // =========================================================================
  const rukoStrip1Group = new THREE.Group();
  rukoStrip1Group.name = 'DipatiUkurNorthRukoStrip1';

  // Rear structural shell, L2 slabs & roof parapet for Ruko Strip 1 (z = -147.2 .. -172.6, open-sky Gang Kecil at -172.6 .. -174.6)
  addBox(rukoStrip1Group, 5.8, 8.2, 25.4, -56.6, SW_Y + 4.1, -159.9, whiteWallMat);
  addBox(rukoStrip1Group, 7.5, 0.34, 7.4, -52.85, SW_Y + 3.85, -150.9, whiteWallMat);
  addBox(rukoStrip1Group, 11.2, 0.34, 18.0, -53.9, SW_Y + 3.85, -163.6, darkConcreteMat);
  addBox(rukoStrip1Group, 12.0, 0.48, 25.4, -53.6, SW_Y + 8.34, -159.9, darkSteelMat);
  // Concrete forecourt apron connecting flush to West sidewalk (-47.2)
  addBox(rukoStrip1Group, 6.8, 0.12, 27.4, -50.6, SW_Y - 0.06, -160.9, concreteFloorMat);

  // Party walls dividing the 4 ruko bays (x = -53.8 .. -48.0; open-sky Gang Kecil at -172.6 .. -174.6)
  for (const pz of [-147.3, -154.6, -160.6, -166.6, -172.6]) {
    addBox(rukoStrip1Group, 5.8, 8.15, 0.28, -50.9, SW_Y + 4.08, pz, whiteWallMat, true);
  }

  // --- 1A. STAIRWAY + 1:1 PHOTO-DETAILED WALK-IN KEBAB MONSTER + L2 DIKONTRAKAN & NBA 2K24 (z = -147.2 .. -154.6, Photos 1-4!) ---
  const kebabMonster = buildKebabMonsterBuilding({ groundY: SW_Y });
  rukoStrip1Group.add(kebabMonster.group);

  // --- 1B. 1:1 PHOTO-DETAILED WALK-IN MIXUE (L1) + PAHLAWAN GADGET (L2) (z = -154.6 .. -160.6) ---
  const mixuePahlawan = buildMixuePahlawanGadgetBuilding({ groundY: SW_Y });
  rukoStrip1Group.add(mixuePahlawan.group);

  // --- 1C. 1:1 PHOTO-DETAILED WALK-IN HANNARA (L2) + GALERI PESTA / WEBSTATION (Mid) + SOTO PADANG UDA UJANG (L1) (z = -160.6 .. -166.6) ---
  const hannaraUdaUjang = buildHannaraUdaUjangBuilding({ groundY: SW_Y });
  rukoStrip1Group.add(hannaraUdaUjang.group);

  // --- 1D. 1:1 PHOTO-DETAILED ARAGON TRANSPORT (L1) + NUSA KAMERA (L2) + STACKED SIGN TOWER & WALKABLE GANG KECIL (z = -166.6 .. -174.6) ---
  const aragonNusa = buildAragonNusaKameraBuilding({ groundY: SW_Y });
  rukoStrip1Group.add(aragonNusa.group);

  group.add(rukoStrip1Group);

  // =========================================================================
  // SEGMENT 2: 1:1 PHOTO-DETAILED 4-STORY KABOBS PREMIUM KEBAB + REDDOORZ PLUS + BLUE NSP TOWER (z = -174.6 .. -194.6)
  // =========================================================================
  const kabobsRedDoorzGroup = new THREE.Group();
  kabobsRedDoorzGroup.name = 'DipatiUkurNorthKabobsRedDoorz';
  const kabobsRedDoorz = buildKabobsRedDoorzNspBuilding({ groundY: SW_Y });
  kabobsRedDoorzGroup.add(kabobsRedDoorz.group);
  group.add(kabobsRedDoorzGroup);

  // =========================================================================
  // SEGMENT 3: REZ HAIRCUT + LAUNDRYDAY + KUE PUKIS + DIPATI UKUR COMMERCIAL + HERITAGE HOUSE 90 + KIOS DU (z = -194.6 .. -253.8)
  // =========================================================================
  const rezHeritageKiosGroup = new THREE.Group();
  rezHeritageKiosGroup.name = 'DipatiUkurNorthRezHeritageKios';

  // Concrete apron strip along Rez/LaundryDay/Kue Pukis & Kios DU (-194.6 .. -253.8)
  addBox(rezHeritageKiosGroup, 6.8, 0.12, 59.2, -50.6, SW_Y - 0.06, -224.2, concreteFloorMat);

  // --- 3A. REZ Haircut & Shaves + LaundryDay + KUE PUKIS KOTA BARU shifted flush North of RedDoorz Pylon (z = -194.6 .. -211.6) ---
  const rezLowStrip = new THREE.Group();
  rezLowStrip.position.z = 19.4;
  rezHeritageKiosGroup.add(rezLowStrip);
  // Rear body & sloped corrugated zinc roof behind the 3 low 1-story shops
  addBox(rezLowStrip, 5.2, 4.4, 17.0, -56.0, SW_Y + 2.2, -222.5, whiteWallMat);
  const lowStripRoof = addBox(rezLowStrip, 6.4, 0.14, 17.2, -52.8, SW_Y + 4.35, -222.5, weatheredZincMat);
  lowStripRoof.rotation.z = -0.18;
  for (const dz of [-214.1, -219.8, -225.4, -230.9]) {
    addBox(rezLowStrip, 5.2, 3.6, 0.22, -51.2, SW_Y + 1.8, dz, whiteWallMat);
  }

  // (i) REZ Haircut & Shaves
  addBox(rezLowStrip, 0.22, 2.3, 5.6, -48.6, SW_Y + 4.15, -216.9, darkSteelMat, true);
  addBox(rezLowStrip, 0.12, 2.95, 5.2, -51.2, SW_Y + 1.5, -216.9, glassMat);
  addBox(rezLowStrip, 0.16, 2.9, 5.2, -53.2, SW_Y + 1.5, -216.9, warmInteriorMat);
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
  addSignPlane(rezLowStrip, 3.4, 2.1, -48.46, SW_Y + 4.18, -216.9, rezSignMat);
  // Protruding white rounded side lightbox + corrugated awning + red 40K strip + barber pole + green bench
  addBox(rezLowStrip, 1.3, 1.25, 0.22, -47.95, SW_Y + 4.1, -214.6, acpWhiteMat, true);
  const rezAwning = addBox(rezLowStrip, 1.8, 0.08, 5.7, -48.1, SW_Y + 2.9, -216.9, weatheredZincMat);
  rezAwning.rotation.z = -0.14;
  addBox(rezLowStrip, 0.08, 0.44, 1.65, -47.9, SW_Y + 2.55, -215.6, brightRedMat);
  addBox(rezLowStrip, 0.55, 0.48, 2.2, -49.2, SW_Y + 0.24, -215.8, forestGreenMat);

  // (ii) LaundryDay
  addBox(rezLowStrip, 0.16, 3.0, 5.2, -53.2, SW_Y + 1.5, -222.6, creamWallMat);
  addBox(rezLowStrip, 0.9, 0.96, 3.4, -52.4, SW_Y + 0.48, -222.6, woodMat);
  // Open teal folding iron gate leaves + 3 blue plastic stools lined up inside!
  addBox(rezLowStrip, 0.14, 2.6, 0.55, -50.1, SW_Y + 1.3, -220.2, tealGateMat);
  addBox(rezLowStrip, 0.14, 2.6, 0.55, -50.1, SW_Y + 1.3, -225.0, tealGateMat);
  for (const sz of [-221.6, -222.6, -223.6]) {
    addBox(rezLowStrip, 0.34, 0.46, 0.34, -51.45, SW_Y + 0.23, sz, blueStoolMat);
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
  addBox(rezLowStrip, 0.2, 1.05, 5.2, -48.55, SW_Y + 3.68, -222.6, acpWhiteMat, true);
  addSignPlane(rezLowStrip, 5.1, 0.96, -48.43, SW_Y + 3.68, -222.6, laundrySignMat);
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
  const ldAwning = addBox(rezLowStrip, 1.75, 0.08, 5.6, -48.1, SW_Y + 2.92, -222.6, weatheredZincMat);
  ldAwning.rotation.z = -0.14;
  addSignPlane(rezLowStrip, 5.1, 0.92, -47.42, SW_Y + 2.38, -222.6, laundryBannerMat);

  // (iii) KUE PUKIS KOTA BARU
  addBox(rezLowStrip, 0.16, 3.0, 5.2, -53.2, SW_Y + 1.5, -228.2, darkInteriorMat);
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
  addBox(rezLowStrip, 0.2, 1.25, 5.3, -48.55, SW_Y + 3.72, -228.2, hannaraYellowMat, true);
  addSignPlane(rezLowStrip, 5.15, 1.16, -48.43, SW_Y + 3.72, -228.2, pukisSignMat);
  // Open dark-steel 2nd-floor frame above Kue Pukis
  for (const fz of [-225.8, -230.6]) {
    addBox(rezLowStrip, 0.08, 2.6, 0.08, -48.9, SW_Y + 5.65, fz, darkSteelMat);
  }
  addBox(rezLowStrip, 3.8, 0.1, 5.2, -50.8, SW_Y + 6.9, -228.2, weatheredZincMat);
  // Projecting glass-and-yellow KUE PUKIS street showcase counter
  addBox(rezLowStrip, 1.05, 0.96, 2.35, -48.4, SW_Y + 0.48, -228.4, hannaraYellowMat, true);
  addBox(rezLowStrip, 0.95, 0.72, 2.25, -48.4, SW_Y + 1.32, -228.4, glassMat);
  addSignPlane(rezLowStrip, 2.25, 0.88, -47.86, SW_Y + 0.48, -228.4, pukisSignMat);

  // --- 3A-North: Dipati Ukur 2-Story Commercial Ruko Continuation (z = -211.6 .. -231.0) ---
  addBox(rezHeritageKiosGroup, 6.2, 7.6, 19.4, -54.8, SW_Y + 3.8, -221.3, creamWallMat, true);
  addBox(rezHeritageKiosGroup, 5.2, 0.34, 19.4, -50.8, SW_Y + 3.7, -221.3, darkConcreteMat);
  addBox(rezHeritageKiosGroup, 5.6, 0.44, 19.6, -50.6, SW_Y + 7.75, -221.3, darkSteelMat);
  addBox(rezHeritageKiosGroup, 0.14, 2.8, 17.8, -51.4, SW_Y + 1.45, -221.3, glassMat);
  addBox(rezHeritageKiosGroup, 0.14, 2.6, 17.8, -52.2, SW_Y + 5.4, -221.3, darkInteriorMat);
  const duKopiPrintMat = makeBannerMat(640, 176, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f4c81';
    ctx.fillRect(0, h - 46, w, 46);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f4c81';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.fillText('KOPI & PRINT DIPATI UKUR', w / 2, 84, 590);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px Arial, sans-serif';
    ctx.fillText('FOTOKOPI • JILID • WARUNG MAKAN • 24 JAM', w / 2, h - 15, 590);
  });
  addBox(rezHeritageKiosGroup, 0.22, 1.35, 18.8, -48.35, SW_Y + 3.7, -221.3, acpWhiteMat, true);
  addSignPlane(rezHeritageKiosGroup, 18.6, 1.26, -48.22, SW_Y + 3.7, -221.3, duKopiPrintMat);
  addBox(rezHeritageKiosGroup, 0.22, 1.2, 18.8, -48.35, SW_Y + 6.95, -221.3, acpGreyMat, true);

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
  vanRoot.position.set(-49.35, SW_Y + 0.02, -169.85);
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
    targetLength: 4.9,
  });

  const bikeSlots: NorthToBetuahBikeSlot[] = [];
  const bikeHelmetShellGeo = trackGeo(new THREE.SphereGeometry(0.135, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.64));
  const bikeHelmetVisorGeo = trackGeo(
    new THREE.CylinderGeometry(0.138, 0.142, 0.068, 10, 1, true, -Math.PI * 0.42, Math.PI * 0.84)
  );
  const bikeHelmetVisorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.16, metalness: 0.55, side: THREE.DoubleSide })
  );
  const addBikeSlot = (
    parent: THREE.Group,
    x: number,
    z: number,
    rotY: number,
    variant: OpenSourceBikeVariant,
    bodyHex: number,
    leanZ: number,
    helmetHex?: number
  ) => {
    const bikeRoot = new THREE.Group();
    bikeRoot.position.set(x, SW_Y + 0.02, z);
    bikeRoot.rotation.y = rotY;
    const fallbackGroup = new THREE.Group();
    const fbMat = trackMat(new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42, metalness: 0.32 }));
    addBox(fallbackGroup, 0.42, 0.52, 1.45, 0, 0.54, 0, fbMat);
    bikeRoot.add(fallbackGroup);
    if (helmetHex !== undefined) {
      const hMat = trackMat(new THREE.MeshStandardMaterial({ color: helmetHex, roughness: 0.26, metalness: 0.18 }));
      const hGrp = new THREE.Group();
      hGrp.position.set(0.18, 1.08, 0.42);
      hGrp.rotation.set(0.16, 0.4, -0.2);
      const hShell = new THREE.Mesh(bikeHelmetShellGeo, hMat);
      const hVisor = new THREE.Mesh(bikeHelmetVisorGeo, bikeHelmetVisorMat);
      hVisor.position.y = -0.015;
      hGrp.add(hShell, hVisor);
      bikeRoot.add(hGrp);
    }
    parent.add(bikeRoot);
    bikeSlots.push({ bikeRoot, fallbackGroup, variant, bodyHex, leanZ });
  };

  // Scooters in front of Kebab Monster (flanking open monster-mouth doorway with glossy helmets!), Mixue & Soto Padang Uda Ujang
  addBikeSlot(rukoStrip1Group, -47.45, -149.1, -Math.PI / 2 + 0.34, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(rukoStrip1Group, -47.45, -153.2, -Math.PI / 2 + 0.22, 'MATIC', 0x18181b, 0.08, 0x18181b);
  addBikeSlot(rukoStrip1Group, -47.45, -153.95, -Math.PI / 2 + 0.16, 'SCOOPY_RETRO', 0x27272a, -0.07, 0x5c3a21);
  addBikeSlot(rukoStrip1Group, -47.45, -155.15, -Math.PI / 2 + 0.14, 'MAXI', 0x1e293b, -0.07);
  addBikeSlot(rukoStrip1Group, -47.45, -156.25, -Math.PI / 2 + 0.18, 'MATIC', 0x991b1b, 0.08, 0x3b82f6);
  addBikeSlot(rukoStrip1Group, -47.45, -160.35, -Math.PI / 2 - 0.12, 'SCOOPY_RETRO', 0x111827, -0.08, 0xfef08a);
  addBikeSlot(rukoStrip1Group, -47.55, -165.45, -Math.PI / 2 + 0.36, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(rukoStrip1Group, -50.65, -167.35, Math.PI / 2 - 0.14, 'STREET', 0xf1f5f9, 0.08);

  // Scooters in front of KABOBS Premium Kebab (flanking open central walk-in path z = -183.6 .. -181.8 clear!)
  addBikeSlot(kabobsRedDoorzGroup, -48.3, -178.7, -Math.PI / 2 + 0.22, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(kabobsRedDoorzGroup, -48.2, -179.8, -Math.PI / 2 + 0.14, 'MATIC', 0x27272a, -0.07);
  addBikeSlot(kabobsRedDoorzGroup, -48.1, -180.9, -Math.PI / 2 + 0.1, 'SCOOPY_RETRO', 0xbfdbfe, -0.07, 0xfef3c7);
  addBikeSlot(kabobsRedDoorzGroup, -48.3, -185.2, -Math.PI / 2 - 0.15, 'MAXI', 0x1e293b, 0.08);
  addBikeSlot(kabobsRedDoorzGroup, -48.2, -186.4, -Math.PI / 2 + 0.12, 'STREET', 0x991b1b, -0.08);

  // Scooters in front of REZ Haircut & LaundryDay (immediately North of RedDoorz Pylon)
  addBikeSlot(rezHeritageKiosGroup, -47.55, -196.8, -Math.PI / 2 + 0.28, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(rezHeritageKiosGroup, -47.55, -198.1, -Math.PI / 2 + 0.18, 'SCOOPY_RETRO', 0xf8fafc, -0.07);

  // Scooters in front of Akhbar Printing (Photo 8 right)
  addBikeSlot(akhbarPrintingGroup, -47.55, -267.4, -Math.PI / 2 + 0.16, 'MATIC', 0x1d4ed8, 0.08);
  addBikeSlot(akhbarPrintingGroup, -47.55, -273.6, -Math.PI / 2 - 0.1, 'MAXI', 0x18181b, -0.07);

  const cullZones: NorthToBetuahCullZone[] = [
    { group: rukoStrip1Group, minZ: -175.5, maxZ: -147.0, name: 'DipatiUkurNorthRukoStrip1' },
    { group: kabobsRedDoorzGroup, minZ: -195.5, maxZ: -174.0, name: 'DipatiUkurNorthKabobsRedDoorz' },
    { group: rezHeritageKiosGroup, minZ: -254.0, maxZ: -194.0, name: 'DipatiUkurNorthRezHeritageKios' },
    { group: akhbarPrintingGroup, minZ: -279.0, maxZ: -264.0, name: 'DipatiUkurNorthAkhbarPrinting' },
  ];

  const dispose = () => {
    kebabMonster.dispose();
    mixuePahlawan.dispose();
    hannaraUdaUjang.dispose();
    aragonNusa.dispose();
    kabobsRedDoorz.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, carSlots, bikeSlots, cullZones, dispose };
}
