import * as THREE from 'three';

/* -------------------------------------------------------------------------- */
/*  Safe Offscreen Canvas Helper (Browser + Headless Node/Vitest Safe)        */
/* -------------------------------------------------------------------------- */

function makeCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  try {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  } catch {
    return null;
  }
}

export interface DobokPbrTextureSet {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
  dispose: () => void;
}

/**
 * Generates authentic Kukkiwon ribbed/diamond-weave Taekwondo cotton Dobok PBR maps
 * (albedo + cloth-weave bump + soft cotton roughness) so 3-point studio lighting
 * brings out crisp uniform tailoring without shiny plastic highlights.
 */
export function createDobokPbrTextures(): DobokPbrTextureSet {
  const size = 256;
  const albedoCanvas = makeCanvas(size, size);
  const bumpCanvas = makeCanvas(size, size);
  const roughCanvas = makeCanvas(size, size);

  if (!albedoCanvas || !bumpCanvas || !roughCanvas) {
    return {
      map: null,
      bumpMap: null,
      roughnessMap: null,
      dispose: () => {},
    };
  }

  const aCtx = albedoCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  if (!aCtx || !bCtx || !rCtx) {
    return {
      map: null,
      bumpMap: null,
      roughnessMap: null,
      dispose: () => {},
    };
  }

  // Warm-crisp Kukkiwon bleached cotton base
  aCtx.fillStyle = '#f6f7fb';
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // High natural cotton roughness (~0.84) with subtle weave variation
  rCtx.fillStyle = '#d8d8d8';
  rCtx.fillRect(0, 0, size, size);

  // Signature Kukkiwon vertical-ribbed + subtle micro-diamond cotton dobok weave
  for (let x = 0; x < size; x += 4) {
    const isMajor = x % 8 === 0;
    aCtx.fillStyle = isMajor ? 'rgba(218, 224, 236, 0.24)' : 'rgba(255, 255, 255, 0.26)';
    aCtx.fillRect(x, 0, 2, size);

    bCtx.fillStyle = isMajor ? '#9a9a9a' : '#6c6c6c';
    bCtx.fillRect(x, 0, 2, size);

    rCtx.fillStyle = isMajor ? '#e4e4e4' : '#cccccc';
    rCtx.fillRect(x, 0, 2, size);
  }

  // Fine cross-diamond warp stitching
  bCtx.strokeStyle = 'rgba(210, 210, 210, 0.28)';
  bCtx.lineWidth = 1;
  aCtx.strokeStyle = 'rgba(200, 208, 222, 0.14)';
  aCtx.lineWidth = 1;
  const step = 16;
  for (let y = -size; y < size * 2; y += step) {
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(size, y + size);
    bCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(size, y);
    bCtx.lineTo(0, y + size);
    bCtx.stroke();

    aCtx.beginPath();
    aCtx.moveTo(0, y);
    aCtx.lineTo(size, y + size);
    aCtx.stroke();
  }

  // Subtle horizontal press-fold shading lines
  for (let y = 0; y < size; y += 32) {
    aCtx.fillStyle = 'rgba(182, 192, 210, 0.08)';
    aCtx.fillRect(0, y, size, 2);
  }

  const configureTex = (c: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3.5, 3.5);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  const map = configureTex(albedoCanvas, true);
  const bumpMap = configureTex(bumpCanvas, false);
  const roughnessMap = configureTex(roughCanvas, false);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export interface HoguPbrTextureSet {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
  dispose: () => void;
}

/**
 * Generates quilted Olympic WT Electronic PSS Hogu textures (stitched padded foam
 * squares, crisp white edge piping, central PSS chest diamond & side rib target zones).
 */
export function createHoguPbrTextures(corner: 'chung' | 'hong'): HoguPbrTextureSet {
  const size = 512;
  const colorCanvas = makeCanvas(size, size);
  const bumpCanvas = makeCanvas(size, size);

  if (!colorCanvas || !bumpCanvas) {
    return { map: null, bumpMap: null, dispose: () => {} };
  }

  const ctx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  if (!ctx || !bCtx) {
    return { map: null, bumpMap: null, dispose: () => {} };
  }

  const isChung = corner === 'chung';
  const topHex = isChung ? '#246ef5' : '#eb3345';
  const midHex = isChung ? '#1253d4' : '#cf2032';
  const botHex = isChung ? '#0a338c' : '#8d111e';

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, midHex);
  grad.addColorStop(1, botHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  // Quilted padded foam diamond-stitch panels
  const cell = 36;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.lineWidth = 2.5;
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 4;

  for (let i = -size; i < size * 2; i += cell) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i + size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(size, i);
    ctx.lineTo(0, i + size);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(0, i);
    bCtx.lineTo(size, i + size);
    bCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(size, i);
    bCtx.lineTo(0, i + size);
    bCtx.stroke();
  }

  // Subtle puffed foam highlight in each quilted cell center
  bCtx.fillStyle = '#c8c8c8';
  for (let y = 18; y < size; y += cell) {
    for (let x = 18; x < size; x += cell) {
      bCtx.beginPath();
      bCtx.arc(x, y, 7, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  // Crisp Olympic white leatherette upper & lower edge piping
  ctx.fillStyle = 'rgba(248, 250, 255, 0.96)';
  ctx.fillRect(0, 0, size, 26);
  ctx.fillRect(0, size - 26, size, 26);

  // Thin dark stitching accent along piping borders
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillRect(0, 26, size, 4);
  ctx.fillRect(0, size - 30, size, 4);

  // Central WT PSS chest target silhouette + Olympic side rib sensors
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(256, 98);
  ctx.lineTo(324, 212);
  ctx.lineTo(256, 332);
  ctx.lineTo(188, 212);
  ctx.closePath();
  ctx.stroke();

  // Inner concentric PSS electronics target diamond
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(256, 134);
  ctx.lineTo(298, 212);
  ctx.lineTo(256, 294);
  ctx.lineTo(214, 212);
  ctx.closePath();
  ctx.stroke();

  // Left & Right rib scoring zone shields
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 6;
  ctx.strokeRect(58, 152, 82, 180);
  ctx.strokeRect(372, 152, 82, 180);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates crisp stitched martial arts belt textures supporting:
 * - Solid Geup/Dan belts
 * - Intermediate Geup longitudinal center stripes (9/7/5/3 Geup)
 * - Half-and-half Poom / 1st Geup Red-Black split
 * - Embroidered metallic gold Dan bars (1–9 Dan) near belt tail tips
 */
export function createBeltFabricTexture(belt: {
  primary: string;
  secondary?: string;
  stripe?: string;
  danBars?: number;
  isTail?: boolean;
}): THREE.CanvasTexture | null {
  const canvas = makeCanvas(256, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const w = 256;
  const h = 512;

  ctx.fillStyle = belt.primary || '#f3f4f6';
  ctx.fillRect(0, 0, w, h);

  if (belt.secondary) {
    ctx.fillStyle = belt.secondary;
    ctx.fillRect(w * 0.5, 0, w * 0.5, h);
  }

  if (belt.stripe) {
    ctx.fillStyle = belt.stripe;
    ctx.fillRect(w * 0.30, 0, w * 0.40, h);
    // Crisp dark seam lines separating stripe from outer belt edge
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(w * 0.30 - 2, 0, 2, h);
    ctx.fillRect(w * 0.70, 0, 2, h);
  }

  // Subtle woven cotton grain & edge shading for fabric thickness feel
  const edgeShade = ctx.createLinearGradient(0, 0, w, 0);
  edgeShade.addColorStop(0, 'rgba(0,0,0,0.18)');
  edgeShade.addColorStop(0.12, 'rgba(255,255,255,0.06)');
  edgeShade.addColorStop(0.5, 'rgba(255,255,255,0.08)');
  edgeShade.addColorStop(0.88, 'rgba(255,255,255,0.06)');
  edgeShade.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = edgeShade;
  ctx.fillRect(0, 0, w, h);

  // Authentic Kukkiwon 8-row parallel heavy cotton stitching
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.lineWidth = 2.5;
  const cols = [0.09, 0.19, 0.31, 0.44, 0.56, 0.69, 0.81, 0.91];
  for (const col of cols) {
    ctx.beginPath();
    ctx.setLineDash([10, 7]);
    ctx.moveTo(w * col, 0);
    ctx.lineTo(w * col, h);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Metallic embroidered gold Dan bars near bottom tail tips
  const bars = Math.max(0, Math.min(9, belt.danBars ?? 0));
  if (belt.isTail && bars > 0) {
    const barH = bars > 5 ? 11 : 15;
    const gap = bars > 5 ? 8 : 11;
    let y = h - 42;
    for (let i = 0; i < bars; i++) {
      const gold = ctx.createLinearGradient(0, y, w, y);
      gold.addColorStop(0, '#b58014');
      gold.addColorStop(0.35, '#ffdf78');
      gold.addColorStop(0.65, '#f6c844');
      gold.addColorStop(1, '#b58014');
      ctx.fillStyle = gold;
      ctx.fillRect(10, y, w - 20, barH);
      ctx.strokeStyle = 'rgba(72, 42, 4, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(10, y, w - 20, barH);
      y -= barH + gap;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
