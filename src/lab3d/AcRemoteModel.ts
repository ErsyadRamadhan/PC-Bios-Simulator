import * as THREE from 'three';

export interface AcRemoteModelHandle {
  group: THREE.Group;
  updateScreen: (on: boolean, temp: number, swing: boolean, mainPowerOn: boolean) => void;
  triggerIrPulse: (nowMs: number) => void;
  updateIrPulse: (nowMs: number) => void;
  dispose: () => void;
}

function createRemoteLcdTexture(): {
  texture: THREE.CanvasTexture | null;
  redraw: (on: boolean, temp: number, swing: boolean, mainPowerOn: boolean) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 96;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) {
    return { texture: null, redraw: () => {} };
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const redraw = (on: boolean, temp: number, swing: boolean, mainPowerOn: boolean) => {
    if (!ctx) return;
    // Classic greenish-silver AC remote LCD background
    ctx.fillStyle = on && mainPowerOn ? '#c8d6c3' : '#9aa697';
    ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 92);

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (!mainPowerOn) {
      ctx.font = 'bold 20px "Consolas", monospace';
      ctx.fillText('AC REMOTE', 64, 34);
      ctx.font = 'bold 14px "Consolas", monospace';
      ctx.fillText('MCB OFF', 64, 62);
    } else if (!on) {
      ctx.font = 'bold 26px "Consolas", monospace';
      ctx.fillText('OFF', 64, 42);
      ctx.font = 'bold 12px "Consolas", monospace';
      ctx.fillText('PRESS POWER', 64, 72);
    } else {
      ctx.font = 'bold 12px "Consolas", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('COOL', 10, 18);
      ctx.textAlign = 'right';
      ctx.fillText(swing ? 'SWING' : 'FIX', 118, 18);

      ctx.textAlign = 'center';
      ctx.font = 'bold 38px "Consolas", monospace';
      ctx.fillText(`${Math.round(temp)}°C`, 64, 52);

      ctx.font = 'bold 11px "Consolas", monospace';
      ctx.fillText('FAN AUTO', 64, 80);
    }

    texture.needsUpdate = true;
  };

  redraw(true, 22, true, true);
  return { texture, redraw };
}

/**
 * Builds a realistic 3D handheld AC remote controller (also mountable on the wall cradle).
 */
export function createAcRemoteModel(includeLcdCanvas = true): AcRemoteModelHandle {
  const group = new THREE.Group();
  group.name = 'AcRemoteModel';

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

  const shellMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.06 })
  );
  const bezelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.38, metalness: 0.12 })
  );
  const irMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b0714,
      emissive: 0xff2244,
      emissiveIntensity: 0,
      roughness: 0.18,
    })
  );
  const powerBtnMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.32, metalness: 0.08 })
  );
  const tempBtnMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0046a8, roughness: 0.35, metalness: 0.1 })
  );
  const auxBtnMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.1 })
  );

  const lcd = includeLcdCanvas ? createRemoteLcdTexture() : { texture: null, redraw: () => {} };
  const lcdMat = trackMat(
    new THREE.MeshStandardMaterial({
      ...(lcd.texture ? { map: lcd.texture } : { color: 0xc8d6c3 }),
      emissive: 0x1e293b,
      emissiveIntensity: 0.12,
      roughness: 0.25,
    })
  );

  // Main pearl-white remote body (0.056m W x 0.148m H x 0.017m D, +Z is front face)
  const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.148, 0.017)), shellMat);
  body.castShadow = true;
  const sideTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.058, 0.14, 0.008)), bezelMat);
  sideTrim.position.set(0, 0, -0.002);

  // Top dark-ruby IR emitter diode
  const irDome = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.0045, 0.005, 0.008, 12)),
    irMat
  );
  irDome.position.set(0, 0.075, 0);

  // LCD recess & monochrome screen
  const lcdFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.044, 0.036, 0.002)), bezelMat);
  lcdFrame.position.set(0, 0.042, 0.0082);
  const lcdScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.04, 0.031)), lcdMat);
  lcdScreen.position.set(0, 0.042, 0.0096);

  // Orange-red circular Power button
  const powerBtn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 14)),
    powerBtnMat
  );
  powerBtn.rotation.x = Math.PI / 2;
  powerBtn.position.set(-0.014, 0.012, 0.0095);

  // Blue Temp Up / Down rocker buttons
  const tempBtnGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.012, 0.004));
  const tempUpBtn = new THREE.Mesh(tempBtnGeo, tempBtnMat);
  tempUpBtn.position.set(0.012, 0.015, 0.0095);
  const tempDownBtn = new THREE.Mesh(tempBtnGeo, tempBtnMat);
  tempDownBtn.position.set(0.012, -0.002, 0.0095);

  // Lower compact MODE / SWING / FAN keys
  const auxBtnGeo = trackGeo(new THREE.BoxGeometry(0.013, 0.008, 0.0035));
  [-0.015, 0, 0.015].forEach((bx) => {
    const k = new THREE.Mesh(auxBtnGeo, auxBtnMat);
    k.position.set(bx, -0.025, 0.0093);
    group.add(k);
  });
  const lowerBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.034, 0.016, 0.0025)), bezelMat);
  lowerBar.position.set(0, -0.05, 0.009);

  group.add(
    body,
    sideTrim,
    irDome,
    lcdFrame,
    lcdScreen,
    powerBtn,
    tempUpBtn,
    tempDownBtn,
    lowerBar
  );

  let lastScreenKey = '';
  let irFlashUntilMs = 0;

  const updateScreen = (on: boolean, temp: number, swing: boolean, mainPowerOn: boolean) => {
    const key = `${on ? 1 : 0}|${Math.round(temp)}|${swing ? 1 : 0}|${mainPowerOn ? 1 : 0}`;
    if (key === lastScreenKey) return;
    lastScreenKey = key;
    lcd.redraw(on, temp, swing, mainPowerOn);
  };

  const triggerIrPulse = (nowMs: number) => {
    irFlashUntilMs = nowMs + 170;
    irMat.emissiveIntensity = 3.2;
  };

  const updateIrPulse = (nowMs: number) => {
    if (nowMs < irFlashUntilMs) {
      const rem = (irFlashUntilMs - nowMs) / 170;
      irMat.emissiveIntensity = 3.2 * rem;
    } else if (irMat.emissiveIntensity !== 0) {
      irMat.emissiveIntensity = 0;
    }
  };

  return {
    group,
    updateScreen,
    triggerIrPulse,
    updateIrPulse,
    dispose: () => {
      lcd.texture?.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
