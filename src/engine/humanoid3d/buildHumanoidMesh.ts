import * as THREE from 'three';
import {
  HUMAN_RIG_METRICS,
  type BeltAppearanceUpdate,
  type DobokCollarStyle,
  type HandPose,
  type HumanoidAppearanceConfig,
  type HumanoidPose3D,
  type HumanoidRigController,
  type JointName,
  type Vec3Tuple,
} from './types';
import { clamp } from './poseMath';

/* -------------------------------------------------------------------------- */
/*  Procedural PBR Texture Generators (Browser-safe & Node/Vitest-safe)       */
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

function createDobokTexture(): THREE.CanvasTexture | null {
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f5f6f8';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle ribbed martial arts cotton weave
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(205,212,224,0.22)' : 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = 'rgba(185,195,210,0.09)';
    ctx.fillRect(x, 0, 1, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBeltTexture(belt: {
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

  // Base primary fabric color
  ctx.fillStyle = belt.primary || '#f3f4f6';
  ctx.fillRect(0, 0, w, h);

  // Optional half-and-half secondary (e.g. Poom red/black split)
  if (belt.secondary) {
    ctx.fillStyle = belt.secondary;
    ctx.fillRect(w * 0.5, 0, w * 0.5, h);
  }

  // Intermediate Geup longitudinal center stripe (White-Yellow, Yellow-Green, Green-Blue, Blue-Red, Red-Black!)
  if (belt.stripe) {
    ctx.fillStyle = belt.stripe;
    ctx.fillRect(w * 0.31, 0, w * 0.38, h);
  }

  // Authentic parallel cotton stitching lines along belt length
  ctx.strokeStyle = 'rgba(0,0,0,0.20)';
  ctx.lineWidth = 3;
  const stitchCols = [0.12, 0.24, 0.42, 0.58, 0.76, 0.88];
  for (const col of stitchCols) {
    ctx.beginPath();
    ctx.setLineDash([12, 8]);
    ctx.moveTo(w * col, 0);
    ctx.lineTo(w * col, h);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Embroidered metallic gold Dan bars near the tip of the belt tails
  const bars = Math.max(0, Math.min(9, belt.danBars ?? 0));
  if (belt.isTail && bars > 0) {
    const barHeight = bars > 5 ? 10 : 14;
    const barGap = bars > 5 ? 8 : 11;
    let cursorY = h - 46;
    for (let i = 0; i < bars; i++) {
      const grad = ctx.createLinearGradient(0, cursorY, w, cursorY);
      grad.addColorStop(0, '#c8921e');
      grad.addColorStop(0.5, '#ffe078');
      grad.addColorStop(1, '#c8921e');
      ctx.fillStyle = grad;
      ctx.fillRect(8, cursorY, w - 16, barHeight);
      ctx.strokeStyle = 'rgba(90, 56, 6, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(8, cursorY, w - 16, barHeight);
      cursorY -= barHeight + barGap;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createHoguTexture(corner: 'chung' | 'hong'): THREE.CanvasTexture | null {
  const canvas = makeCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isChung = corner === 'chung';
  const baseHex = isChung ? '#1258e8' : '#d92638';
  const darkHex = isChung ? '#0a338c' : '#8a1420';
  const hiHex = isChung ? '#2a74ff' : '#f23d50';

  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, hiHex);
  bg.addColorStop(0.5, baseHex);
  bg.addColorStop(1, darkHex);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle electronic PSS hexagonal sensor honeycomb texture
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1.5;
  for (let y = 16; y < 512; y += 28) {
    for (let x = 16; x < 512; x += 32) {
      const ox = (Math.floor(y / 28) % 2) * 16;
      ctx.beginPath();
      ctx.arc(x + ox, y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Crisp WT white chest target-zone contour lines
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 10;
  // Upper collar & shoulder border
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.lineTo(512, 26);
  ctx.stroke();

  // Lower skirt border
  ctx.beginPath();
  ctx.moveTo(0, 484);
  ctx.lineTo(512, 484);
  ctx.stroke();

  // Central PSS target diamond (front chest zone mapped around u = 0.5)
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(256, 118);
  ctx.lineTo(332, 232);
  ctx.lineTo(256, 352);
  ctx.lineTo(180, 232);
  ctx.closePath();
  ctx.stroke();

  // Side rib scoring zone arcs
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.strokeRect(66, 165, 86, 175);
  ctx.strokeRect(360, 165, 86, 175);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* -------------------------------------------------------------------------- */
/*  Sculpted Lathe & Compound Geometry Builders                               */
/* -------------------------------------------------------------------------- */

function latheFromProfile(
  profile: Array<[number, number]>,
  radialSegments = 20
): THREE.LatheGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the 5-state articulated Taekwondo hand group mounted at a wrist joint.
 * Local -Y extends from wrist toward fingertips; +Z is dorsal/front according to pronation.
 */
function buildArticulatedHand(
  side: 'left' | 'right',
  skinMat: THREE.MeshStandardMaterial,
  isKyorugi: boolean,
  guardMat: THREE.MeshStandardMaterial,
  darkTrimMat: THREE.MeshStandardMaterial,
  geometriesToDispose: THREE.BufferGeometry[]
): {
  group: THREE.Group;
  setHandPose: (pose: HandPose) => void;
} {
  const sgn = side === 'left' ? 1 : -1; // +1 = medial thumb toward -X on left? Wait: left hand is at +X; thumb faces inward (-X = -sgn) or forward (+Z)
  const group = new THREE.Group();

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };

  // --- 1. FIST (Jumeok) ---
  const fistGroup = new THREE.Group();
  const fistCore = new THREE.Mesh(track(new THREE.SphereGeometry(0.044, 14, 12)), skinMat);
  fistCore.scale.set(0.92, 1.08, 1.06);
  fistCore.position.set(0, -0.046, 0.004);
  fistCore.castShadow = true;
  fistCore.receiveShadow = true;
  fistGroup.add(fistCore);

  // Knuckle ridge for clear fist orientation
  const knuckleRidge = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.018, 0.048, 6, 10)),
    skinMat
  );
  knuckleRidge.rotation.z = Math.PI * 0.5;
  knuckleRidge.position.set(0, -0.072, 0.022);
  knuckleRidge.castShadow = true;
  fistGroup.add(knuckleRidge);

  // Wrapped thumb tucked over index/middle fingers
  const fistThumb = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.013, 0.036, 6, 8)),
    skinMat
  );
  fistThumb.rotation.z = sgn * 1.15;
  fistThumb.rotation.x = 0.25;
  fistThumb.position.set(-sgn * 0.024, -0.048, 0.038);
  fistGroup.add(fistThumb);

  // --- 2. KNIFEHAND (Sonnal) ---
  const knifeGroup = new THREE.Group();
  const knifePalm = new THREE.Mesh(track(new THREE.BoxGeometry(0.024, 0.088, 0.078)), skinMat);
  knifePalm.position.set(0, -0.048, 0.002);
  knifePalm.castShadow = true;
  knifeGroup.add(knifePalm);

  // Tightly aligned 4-finger blade
  const knifeBlade = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.011, 0.072, 6, 10)),
    skinMat
  );
  knifeBlade.scale.set(0.95, 1.0, 2.8);
  knifeBlade.position.set(0, -0.105, 0.004);
  knifeBlade.castShadow = true;
  knifeGroup.add(knifeBlade);

  // Bent tucked thumb along inner palm
  const knifeThumb = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.011, 0.034, 6, 8)),
    skinMat
  );
  knifeThumb.rotation.x = -0.55;
  knifeThumb.position.set(-sgn * 0.012, -0.046, 0.038);
  knifeGroup.add(knifeThumb);

  // --- 3. SPEARHAND (Pyeonsonkkeut) ---
  const spearGroup = new THREE.Group();
  const spearPalm = new THREE.Mesh(track(new THREE.BoxGeometry(0.074, 0.075, 0.024)), skinMat);
  spearPalm.position.set(0, -0.044, 0);
  spearPalm.castShadow = true;
  spearGroup.add(spearPalm);

  const spearFingers = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.011, 0.078, 6, 10)),
    skinMat
  );
  spearFingers.scale.set(2.85, 1.0, 0.85);
  spearFingers.position.set(0, -0.108, 0);
  spearFingers.castShadow = true;
  spearGroup.add(spearFingers);

  const spearThumb = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.010, 0.032, 6, 8)),
    skinMat
  );
  spearThumb.rotation.z = sgn * 0.7;
  spearThumb.position.set(-sgn * 0.025, -0.052, 0.014);
  spearGroup.add(spearThumb);

  // --- 4. PALM STRIKE (Batangson) ---
  const palmGroup = new THREE.Group();
  const palmHeel = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 12, 10)), skinMat);
  palmHeel.scale.set(1.05, 0.9, 0.75);
  palmHeel.position.set(0, -0.036, 0.016);
  palmHeel.castShadow = true;
  palmGroup.add(palmHeel);

  const palmFingers = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.012, 0.064, 6, 10)),
    skinMat
  );
  palmFingers.scale.set(2.8, 1.0, 0.75);
  palmFingers.rotation.x = -0.82; // Flexed back so palm heel leads!
  palmFingers.position.set(0, -0.068, -0.022);
  palmFingers.castShadow = true;
  palmGroup.add(palmFingers);

  // --- 5. OPEN ATHLETIC HAND ---
  const openGroup = new THREE.Group();
  const openPalm = new THREE.Mesh(track(new THREE.BoxGeometry(0.072, 0.078, 0.024)), skinMat);
  openPalm.position.set(0, -0.045, 0);
  openPalm.castShadow = true;
  openGroup.add(openPalm);

  for (let i = 0; i < 4; i++) {
    const fLen = i === 1 || i === 2 ? 0.058 : 0.048;
    const finger = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.0085, fLen, 4, 8)),
      skinMat
    );
    const fx = -0.024 + i * 0.016;
    finger.position.set(fx, -0.088 - fLen * 0.35, 0.006);
    finger.rotation.x = 0.14;
    openGroup.add(finger);
  }
  const openThumb = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.010, 0.038, 4, 8)),
    skinMat
  );
  openThumb.position.set(-sgn * 0.042, -0.048, 0.016);
  openThumb.rotation.z = sgn * 0.55;
  openGroup.add(openThumb);

  group.add(fistGroup, knifeGroup, spearGroup, palmGroup, openGroup);

  // Kyorugi WT padded hand protector mitten wrap over wrist & back of hand
  if (isKyorugi) {
    const glovePad = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.049, 12, 10)),
      guardMat
    );
    glovePad.scale.set(1.06, 1.15, 0.96);
    glovePad.position.set(0, -0.052, -0.004);
    glovePad.castShadow = true;
    group.add(glovePad);

    const wristStrap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.036, 0.034, 0.032, 12)),
      darkTrimMat
    );
    wristStrap.position.set(0, -0.008, 0);
    group.add(wristStrap);
  }

  let currentPose: HandPose = 'fist';
  const setHandPose = (pose: HandPose) => {
    currentPose = pose;
    fistGroup.visible = pose === 'fist';
    knifeGroup.visible = pose === 'knifehand';
    spearGroup.visible = pose === 'spearhand';
    palmGroup.visible = pose === 'palm';
    openGroup.visible = pose === 'open';
  };
  setHandPose(currentPose);

  return { group, setHandPose };
}

/* -------------------------------------------------------------------------- */
/*  Main Sculpted 3D Taekwondo Humanoid Builder                               */
/* -------------------------------------------------------------------------- */

export function createTaekwondoHumanoid(
  config: HumanoidAppearanceConfig
): HumanoidRigController {
  const M = HUMAN_RIG_METRICS;
  const isKyorugi = config.mode === 'kyorugi';
  const corner: 'chung' | 'hong' = config.corner ?? 'chung';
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

  // --- Shared PBR Materials ---
  const dobokTex = trackTex(createDobokTexture());
  const dobokMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f6fa,
      map: dobokTex,
      roughness: 0.76,
      metalness: 0.02,
    })
  );
  const dobokShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe7ebf2,
      map: dobokTex,
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.skinTone ?? '#d8a484'),
      roughness: 0.56,
      metalness: 0.04,
    })
  );
  const skinFeatureMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.skinTone ?? '#d8a484').multiplyScalar(0.88),
      roughness: 0.62,
      metalness: 0.03,
    })
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.hairColor ?? '#1b1d24'),
      roughness: 0.68,
      metalness: 0.08,
    })
  );
  const browEyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161820,
      roughness: 0.45,
      metalness: 0.1,
    })
  );

  // Dynamic V-neck collar materials (left & right lapel strips support Poom split red/black!)
  const collarMatLeft = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.68, metalness: 0.05 })
  );
  const collarMatRight = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.68, metalness: 0.05 })
  );

  // Dynamic Belt materials (waist wrap + knot + swaying tails with Dan bars)
  let beltWrapTex = trackTex(
    createBeltTexture({
      primary: config.beltPrimary,
      secondary: config.beltSecondary,
      stripe: config.beltStripe,
      danBars: 0,
      isTail: false,
    })
  );
  let beltTailTex = trackTex(
    createBeltTexture({
      primary: config.beltPrimary,
      secondary: config.beltSecondary,
      stripe: config.beltStripe,
      danBars: config.danBars ?? 0,
      isTail: true,
    })
  );
  const beltWrapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: beltWrapTex ? 0xffffff : new THREE.Color(config.beltPrimary),
      map: beltWrapTex,
      roughness: 0.72,
      metalness: 0.06,
    })
  );
  const beltTailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: beltTailTex ? 0xffffff : new THREE.Color(config.beltPrimary),
      map: beltTailTex,
      roughness: 0.7,
      metalness: 0.08,
    })
  );

  // Kyorugi protective gear materials
  const cornerHex = corner === 'chung' ? 0x1258e8 : 0xd92638;
  const hoguTex = isKyorugi ? trackTex(createHoguTexture(corner)) : null;
  const hoguMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: hoguTex ? 0xffffff : cornerHex,
      map: hoguTex,
      roughness: 0.42,
      metalness: 0.12,
      emissive: new THREE.Color(corner === 'chung' ? 0x38bdf8 : 0xff6b81),
      emissiveIntensity: 0,
    })
  );
  const headgearMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: cornerHex,
      roughness: 0.36,
      metalness: 0.1,
      emissive: new THREE.Color(0xfff3b0),
      emissiveIntensity: 0,
    })
  );
  const guardWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf3f5fa,
      roughness: 0.48,
      metalness: 0.06,
    })
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b202c,
      roughness: 0.62,
      metalness: 0.15,
    })
  );
  const pssSensorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.32,
      metalness: 0.65,
    })
  );

  // --- Helper for Collar Style Updates ---
  const applyCollarStyle = (style: DobokCollarStyle) => {
    if (style === 'black') {
      collarMatLeft.color.setHex(0x14171f);
      collarMatRight.color.setHex(0x14171f);
    } else if (style === 'poom') {
      // Authentic Kukkiwon Poom V-neck: red on right / black on left split
      collarMatLeft.color.setHex(0x14171f);
      collarMatRight.color.setHex(0xdc2626);
    } else {
      collarMatLeft.color.setHex(0xf4f6fa);
      collarMatRight.color.setHex(0xf4f6fa);
    }
  };
  applyCollarStyle(config.collarStyle ?? 'white');

  // --- Root & Joint Registry ---
  const root = new THREE.Group();
  root.name = isKyorugi ? `taekwondo-kyorugi-${corner}` : 'taekwondo-poomsae-athlete';

  const jointNodes: Partial<Record<JointName, THREE.Object3D>> = {};

  const makeJoint = (
    name: JointName,
    order: THREE.EulerOrder,
    pos: Vec3Tuple
  ): THREE.Group => {
    const g = new THREE.Group();
    g.name = `joint_${name}`;
    g.rotation.order = order;
    g.position.set(pos[0], pos[1], pos[2]);
    jointNodes[name] = g;
    return g;
  };

  /* ---------------------------------------------------------------------- */
  /*  1. PELVIS, DOBOK TUNIC SKIRT & 3D WRAPPED BELT WITH SWAYING TAILS     */
  /* ---------------------------------------------------------------------- */

  const pelvis = makeJoint('pelvis', 'YXZ', [0, M.PELVIS_STAND_Y, 0]);
  root.add(pelvis);

  // Sculpted pelvic block (dobok trouser seat & lower tunic)
  const pelvisCoreGeo = trackGeo(
    latheFromProfile(
      [
        [0.01, -0.095],
        [0.145, -0.08],
        [0.155, -0.02],
        [0.148, 0.05],
        [0.138, 0.11],
        [0.01, 0.115],
      ],
      20
    )
  );
  const pelvisMesh = new THREE.Mesh(pelvisCoreGeo, dobokMat);
  pelvisMesh.scale.set(1.06, 1.0, 0.78);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  pelvis.add(pelvisMesh);

  // Flowing Dobok Tunic Lower Skirt Hem (drops naturally below waist belt over hips)
  const tunicSkirtGeo = trackGeo(
    latheFromProfile(
      [
        [0.186, -0.175],
        [0.175, -0.10],
        [0.162, -0.02],
        [0.148, 0.045],
      ],
      22
    )
  );
  const tunicSkirt = new THREE.Mesh(tunicSkirtGeo, dobokShadeMat);
  tunicSkirt.scale.set(1.06, 1.0, 0.84);
  tunicSkirt.castShadow = true;
  tunicSkirt.receiveShadow = true;
  pelvis.add(tunicSkirt);

  // 3D Wrapped Martial Arts Belt around waist
  const beltWrapGeo = trackGeo(
    latheFromProfile(
      [
        [0.156, 0.015],
        [0.166, 0.026],
        [0.166, 0.072],
        [0.154, 0.082],
      ],
      24
    )
  );
  const beltWrap = new THREE.Mesh(beltWrapGeo, beltWrapMat);
  beltWrap.scale.set(1.06, 1.0, 0.82);
  beltWrap.castShadow = true;
  beltWrap.receiveShadow = true;
  pelvis.add(beltWrap);

  // 3D Center Martial Arts Square Knot (Ti-maedeup)
  const knotGroup = new THREE.Group();
  knotGroup.position.set(0, 0.048, 0.142);
  pelvis.add(knotGroup);

  const knotBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.068, 0.056, 0.046)),
    beltWrapMat
  );
  knotBody.rotation.z = 0.06;
  knotBody.castShadow = true;
  knotGroup.add(knotBody);

  const knotWrapBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.056, 10)),
    beltWrapMat
  );
  knotWrapBand.rotation.z = Math.PI * 0.5;
  knotWrapBand.scale.set(0.85, 1.0, 0.72);
  knotWrapBand.position.set(0, 0, 0.008);
  knotGroup.add(knotWrapBand);

  // Dual 2-segment spring-damped swaying belt tails!
  const tailSegGeo = trackGeo(new THREE.BoxGeometry(0.048, 0.165, 0.011));
  const tailTipGeo = trackGeo(new THREE.BoxGeometry(0.050, 0.175, 0.010));

  const beltTailLPivot = new THREE.Group();
  beltTailLPivot.position.set(0.022, -0.015, 0.012);
  beltTailLPivot.rotation.z = 0.24;
  beltTailLPivot.rotation.x = -0.1;
  knotGroup.add(beltTailLPivot);

  const beltTailLUpper = new THREE.Mesh(tailSegGeo, beltWrapMat);
  beltTailLUpper.position.set(0, -0.082, 0);
  beltTailLUpper.castShadow = true;
  beltTailLPivot.add(beltTailLUpper);

  const beltTailLLowerPivot = new THREE.Group();
  beltTailLLowerPivot.position.set(0, -0.16, 0);
  beltTailLPivot.add(beltTailLLowerPivot);

  const beltTailLLower = new THREE.Mesh(tailTipGeo, beltTailMat);
  beltTailLLower.position.set(0, -0.085, 0);
  beltTailLLower.castShadow = true;
  beltTailLLowerPivot.add(beltTailLLower);

  const beltTailRPivot = new THREE.Group();
  beltTailRPivot.position.set(-0.022, -0.015, 0.012);
  beltTailRPivot.rotation.z = -0.24;
  beltTailRPivot.rotation.x = -0.1;
  knotGroup.add(beltTailRPivot);

  const beltTailRUpper = new THREE.Mesh(tailSegGeo, beltWrapMat);
  beltTailRUpper.position.set(0, -0.082, 0);
  beltTailRUpper.castShadow = true;
  beltTailRPivot.add(beltTailRUpper);

  const beltTailRLowerPivot = new THREE.Group();
  beltTailRLowerPivot.position.set(0, -0.16, 0);
  beltTailRPivot.add(beltTailRLowerPivot);

  const beltTailRLower = new THREE.Mesh(tailTipGeo, beltTailMat);
  beltTailRLower.position.set(0, -0.085, 0);
  beltTailRLower.castShadow = true;
  beltTailRLowerPivot.add(beltTailRLower);

  /* ---------------------------------------------------------------------- */
  /*  2. SPINE, CHEST, KOREAN V-NECK DOBOK & KYORUGI ELECTRONIC PSS HOGU    */
  /* ---------------------------------------------------------------------- */

  const spineLower = makeJoint('spineLower', 'YXZ', [0, M.SPINE_LOWER_Y, 0]);
  pelvis.add(spineLower);

  const waistTorsoGeo = trackGeo(
    latheFromProfile(
      [
        [0.144, -0.02],
        [0.148, 0.06],
        [0.158, 0.145],
        [0.162, 0.17],
      ],
      20
    )
  );
  const waistTorso = new THREE.Mesh(waistTorsoGeo, dobokMat);
  waistTorso.scale.set(1.05, 1.0, 0.78);
  waistTorso.castShadow = true;
  waistTorso.receiveShadow = true;
  spineLower.add(waistTorso);

  const spineUpper = makeJoint('spineUpper', 'YXZ', [0, M.SPINE_UPPER_Y, 0]);
  spineLower.add(spineUpper);

  const hoguCenter = makeJoint('hoguCenter', 'YXZ', [0, 0.08, 0.12]);
  spineUpper.add(hoguCenter);

  const ribcageGeo = trackGeo(
    latheFromProfile(
      [
        [0.156, -0.025],
        [0.172, 0.06],
        [0.184, 0.145],
        [0.174, 0.195],
      ],
      22
    )
  );
  const ribcage = new THREE.Mesh(ribcageGeo, dobokMat);
  ribcage.scale.set(1.08, 1.0, 0.76);
  ribcage.castShadow = true;
  ribcage.receiveShadow = true;
  spineUpper.add(ribcage);

  // Kyorugi 3D Wrap-Around Electronic PSS Hogu Armor Shell
  if (isKyorugi) {
    const hoguGroup = new THREE.Group();
    hoguGroup.name = 'pss_hogu';
    spineUpper.add(hoguGroup);

    // Sculpted wrap-around contoured chest + rib protector shell (open slightly in back for tie straps)
    const hoguShellGeo = trackGeo(
      new THREE.CylinderGeometry(0.196, 0.184, 0.42, 24, 1, false, -Math.PI * 0.78, Math.PI * 1.56)
    );
    const hoguShell = new THREE.Mesh(hoguShellGeo, hoguMat);
    hoguShell.scale.set(1.07, 1.0, 0.84);
    hoguShell.position.set(0, 0.04, 0.008);
    hoguShell.castShadow = true;
    hoguShell.receiveShadow = true;
    hoguGroup.add(hoguShell);

    // Contoured front pectoral armor padding plate
    const hoguFrontPad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.34, 0.055)),
      hoguMat
    );
    hoguFrontPad.position.set(0, 0.055, 0.145);
    hoguFrontPad.castShadow = true;
    hoguGroup.add(hoguFrontPad);

    // Sculpted Olympic Hogu Shoulder Pads / Straps
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.088, 0.024, 8, 16, Math.PI)),
        hoguMat
      );
      strap.rotation.y = Math.PI * 0.5;
      strap.position.set(side * 0.145, 0.215, 0.0);
      strap.castShadow = true;
      hoguGroup.add(strap);

      // White piping trim on outer shoulder cap
      const trim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.092, 0.008, 6, 14, Math.PI)),
        guardWhiteMat
      );
      trim.rotation.y = Math.PI * 0.5;
      trim.position.set(side * 0.165, 0.215, 0.0);
      hoguGroup.add(trim);
    }

    // Rear lace-up straps on back of Hogu
    for (let i = 0; i < 3; i++) {
      const lace = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.018, 0.016)),
        guardWhiteMat
      );
      lace.position.set(0, -0.06 + i * 0.105, -0.155);
      hoguGroup.add(lace);
    }
  }

  const chest = makeJoint('chest', 'YXZ', [0, M.CHEST_Y, 0]);
  spineUpper.add(chest);

  // Upper pectoral / trapezius shoulder yoke
  const upperChestGeo = trackGeo(
    latheFromProfile(
      [
        [0.174, -0.02],
        [0.186, 0.04],
        [0.162, 0.098],
        [0.085, 0.125],
        [0.06, 0.128],
      ],
      22
    )
  );
  const upperChest = new THREE.Mesh(upperChestGeo, dobokMat);
  upperChest.scale.set(1.14, 1.0, 0.72);
  upperChest.castShadow = true;
  upperChest.receiveShadow = true;
  chest.add(upperChest);

  // Visible upper sternum skin triangle inside the Korean V-neck Dobok collar
  const vNeckSkin = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.056, 0.125, 4)),
    skinMat
  );
  vNeckSkin.rotation.x = Math.PI;
  vNeckSkin.rotation.y = Math.PI * 0.25;
  vNeckSkin.scale.set(1.0, 1.0, 0.35);
  vNeckSkin.position.set(0, 0.072, 0.124);
  chest.add(vNeckSkin);

  // Crisp Korean V-Neck Collar Lapels (supports White, Poom Red/Black, Black Dan!)
  const lapelGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.195, 0.022));
  const lapelLeft = new THREE.Mesh(lapelGeo, collarMatLeft);
  lapelLeft.position.set(0.044, 0.038, 0.132);
  lapelLeft.rotation.z = -0.34;
  lapelLeft.rotation.x = -0.14;
  lapelLeft.castShadow = true;
  chest.add(lapelLeft);

  const lapelRight = new THREE.Mesh(lapelGeo, collarMatRight);
  lapelRight.position.set(-0.044, 0.038, 0.132);
  lapelRight.rotation.z = 0.34;
  lapelRight.rotation.x = -0.14;
  lapelRight.castShadow = true;
  chest.add(lapelRight);

  // Back collar band wrapping around neck base
  const backCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.078, 0.017, 8, 18, Math.PI * 1.15)),
    collarMatLeft
  );
  backCollar.rotation.x = Math.PI * 0.5;
  backCollar.rotation.z = Math.PI * 0.92;
  backCollar.position.set(0, 0.118, -0.008);
  chest.add(backCollar);

  /* ---------------------------------------------------------------------- */
  /*  3. NECK, SCULPTED ATHLETIC HEAD & KYORUGI OLYMPIC HEADGEAR            */
  /* ---------------------------------------------------------------------- */

  const neck = makeJoint('neck', 'YXZ', [0, M.NECK_Y, 0]);
  chest.add(neck);

  const neckGeo = trackGeo(
    latheFromProfile(
      [
        [0.062, -0.015],
        [0.054, 0.035],
        [0.052, 0.075],
        [0.056, 0.105],
      ],
      16
    )
  );
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.castShadow = true;
  neckMesh.receiveShadow = true;
  neck.add(neckMesh);

  const head = makeJoint('head', 'YXZ', [0, M.HEAD_Y, 0]);
  neck.add(head);

  const headTop = makeJoint('headTop', 'YXZ', [0, M.HEAD_CROWN_Y, 0]);
  head.add(headTop);

  // Sculpted realistic athletic head profile (chin -> jawline -> cheekbones -> cranium)
  const headGeo = trackGeo(
    latheFromProfile(
      [
        [0.005, -0.025],
        [0.046, -0.015],
        [0.070, 0.015],
        [0.082, 0.055],
        [0.088, 0.095],
        [0.090, 0.132],
        [0.076, 0.162],
        [0.042, 0.178],
        [0.003, 0.184],
      ],
      22
    )
  );
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.scale.set(0.94, 1.0, 1.07);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Subtle sculpted nose bridge & brow ridge so gaze direction is unmistakable in 3D
  const nose = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.015, 0.042, 6)),
    skinFeatureMat
  );
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.066, 0.096);
  head.add(nose);

  const browRidge = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.009, 0.062, 4, 8)),
    skinFeatureMat
  );
  browRidge.rotation.z = Math.PI * 0.5;
  browRidge.position.set(0, 0.092, 0.088);
  head.add(browRidge);

  // Focused martial arts eyes & eyebrows
  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.026, 0.0055, 0.008)),
      browEyeMat
    );
    brow.position.set(side * 0.028, 0.094, 0.092);
    brow.rotation.z = -side * 0.1;
    head.add(brow);

    const eye = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0075, 8, 8)),
      browEyeMat
    );
    eye.scale.set(1.25, 0.72, 0.55);
    eye.position.set(side * 0.028, 0.081, 0.091);
    head.add(eye);

    // Sculpted ears
    const ear = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.021, 8, 8)),
      skinFeatureMat
    );
    ear.scale.set(0.45, 1.15, 0.72);
    ear.position.set(side * 0.084, 0.072, -0.004);
    head.add(ear);
  }

  // Sculpted athletic hair cap (covers crown, sides, and back nape cleanly)
  const hairCap = new THREE.Mesh(
    trackGeo(
      new THREE.SphereGeometry(0.094, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)
    ),
    hairMat
  );
  hairCap.scale.set(0.96, 1.02, 1.09);
  hairCap.position.set(0, 0.096, -0.008);
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = true;
  head.add(hairCap);

  // Back-of-head hair fade block
  const hairBack = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.086, 14, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.45)),
    hairMat
  );
  hairBack.scale.set(0.94, 1.0, 1.04);
  hairBack.position.set(0, 0.086, -0.014);
  head.add(hairBack);

  // Kyorugi Sculpted 3D Olympic Headgear (Chung Blue / Hong Red)
  if (isKyorugi) {
    const helmetGroup = new THREE.Group();
    helmetGroup.name = 'pss_headgear';
    head.add(helmetGroup);

    // Main dipped-foam helmet shell wrapping crown, forehead, sides, and occiput
    const helmetShell = new THREE.Mesh(
      trackGeo(
        new THREE.SphereGeometry(0.114, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62)
      ),
      headgearMat
    );
    helmetShell.scale.set(1.01, 1.02, 1.12);
    helmetShell.position.set(0, 0.094, -0.008);
    helmetShell.rotation.x = -0.18;
    helmetShell.castShadow = true;
    helmetShell.receiveShadow = true;
    helmetGroup.add(helmetShell);

    // Forehead bumper pad
    const browPad = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.092, 0.024, 10, 18, Math.PI * 0.85)),
      headgearMat
    );
    browPad.rotation.x = Math.PI * 0.5;
    browPad.rotation.z = Math.PI * 0.075;
    browPad.position.set(0, 0.116, 0.018);
    browPad.castShadow = true;
    helmetGroup.add(browPad);

    // Cheek/jaw & ear protective foam wings (leaving open central face window!)
    for (const side of [-1, 1]) {
      const earGuard = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.028, 14)),
        headgearMat
      );
      earGuard.rotation.z = Math.PI * 0.5;
      earGuard.position.set(side * 0.105, 0.068, -0.004);
      earGuard.castShadow = true;
      helmetGroup.add(earGuard);

      // Ear ventilation hole dark ring
      const earHole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.017, 0.017, 0.031, 12)),
        darkTrimMat
      );
      earHole.rotation.z = Math.PI * 0.5;
      earHole.position.set(side * 0.106, 0.068, -0.004);
      helmetGroup.add(earHole);

      const cheekPad = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.022, 0.058, 6, 10)),
        headgearMat
      );
      cheekPad.position.set(side * 0.088, 0.046, 0.046);
      cheekPad.rotation.x = 0.25;
      cheekPad.rotation.z = side * 0.18;
      helmetGroup.add(cheekPad);
    }

    // Back occipital cushion
    const occiput = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.104, 16, 12)),
      headgearMat
    );
    occiput.scale.set(0.95, 0.85, 0.72);
    occiput.position.set(0, 0.066, -0.048);
    helmetGroup.add(occiput);

    // Elastic chin strap
    const chinStrap = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.078, 0.009, 6, 16, Math.PI)),
      darkTrimMat
    );
    chinStrap.rotation.x = Math.PI * 0.82;
    chinStrap.position.set(0, 0.022, 0.015);
    helmetGroup.add(chinStrap);
  }

  /* ---------------------------------------------------------------------- */
  /*  4. ARMS (CLAVICLE -> SHOULDER -> ELBOW -> WRIST -> ARTICULATED HAND)  */
  /* ---------------------------------------------------------------------- */

  const upperSleeveGeo = trackGeo(
    latheFromProfile(
      [
        [0.068, -M.UPPER_ARM_LEN + 0.01],
        [0.064, -M.UPPER_ARM_LEN * 0.55],
        [0.068, -0.04],
        [0.056, 0.02],
        [0.01, 0.042],
      ],
      16
    )
  );

  const lowerSleeveGeo = trackGeo(
    latheFromProfile(
      [
        [0.054, -M.FOREARM_LEN * 0.52],
        [0.058, -M.FOREARM_LEN * 0.25],
        [0.062, -0.01],
        [0.045, 0.025],
      ],
      16
    )
  );

  const forearmSkinGeo = trackGeo(
    latheFromProfile(
      [
        [0.031, -M.FOREARM_LEN],
        [0.036, -M.FOREARM_LEN * 0.72],
        [0.046, -M.FOREARM_LEN * 0.32],
        [0.044, -0.01],
      ],
      16
    )
  );

  let setHandL: (p: HandPose) => void = () => {};
  let setHandR: (p: HandPose) => void = () => {};

  const buildArm = (side: 'left' | 'right') => {
    const sgn = side === 'left' ? 1 : -1;
    const clav = makeJoint(
      side === 'left' ? 'clavicleL' : 'clavicleR',
      'YXZ',
      [sgn * M.CLAVICLE_OFFSET_X, M.CLAVICLE_OFFSET_Y, 0]
    );
    chest.add(clav);

    const shoulder = makeJoint(
      side === 'left' ? 'shoulderL' : 'shoulderR',
      'YXZ',
      [sgn * M.SHOULDER_OFFSET_X, M.SHOULDER_OFFSET_Y, 0]
    );
    clav.add(shoulder);

    // Rounded Dobok shoulder cap + upper sleeve
    const deltoidCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.069, 14, 12)),
      dobokMat
    );
    deltoidCap.scale.set(1.02, 1.0, 0.96);
    deltoidCap.castShadow = true;
    shoulder.add(deltoidCap);

    const upperSleeve = new THREE.Mesh(upperSleeveGeo, dobokMat);
    upperSleeve.castShadow = true;
    upperSleeve.receiveShadow = true;
    shoulder.add(upperSleeve);

    const elbow = makeJoint(
      side === 'left' ? 'elbowL' : 'elbowR',
      'XYZ',
      [0, -M.UPPER_ARM_LEN, 0]
    );
    shoulder.add(elbow);

    // Elbow sleeve sphere + tapered dobok sleeve + athletic bare forearm
    const elbowFold = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.056, 12, 10)),
      dobokShadeMat
    );
    elbowFold.castShadow = true;
    elbow.add(elbowFold);

    const lowerSleeve = new THREE.Mesh(lowerSleeveGeo, dobokMat);
    lowerSleeve.castShadow = true;
    lowerSleeve.receiveShadow = true;
    elbow.add(lowerSleeve);

    const forearmSkin = new THREE.Mesh(forearmSkinGeo, skinMat);
    forearmSkin.castShadow = true;
    forearmSkin.receiveShadow = true;
    elbow.add(forearmSkin);

    // Kyorugi White Padded Forearm Guard
    if (isKyorugi) {
      const fGuard = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.044, 0.145, 8, 12)),
        guardWhiteMat
      );
      fGuard.scale.set(0.95, 1.0, 0.78);
      fGuard.position.set(sgn * 0.008, -M.FOREARM_LEN * 0.56, -0.018);
      fGuard.castShadow = true;
      elbow.add(fGuard);

      for (const yOff of [-0.085, -0.195]) {
        const strap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.044, 0.042, 0.018, 12)),
          darkTrimMat
        );
        strap.position.set(0, yOff, 0);
        elbow.add(strap);
      }
    }

    const wrist = makeJoint(
      side === 'left' ? 'wristL' : 'wristR',
      'XYZ',
      [0, -M.FOREARM_LEN, 0]
    );
    elbow.add(wrist);

    const handBuilt = buildArticulatedHand(
      side,
      skinMat,
      isKyorugi,
      guardWhiteMat,
      darkTrimMat,
      geometries
    );
    wrist.add(handBuilt.group);

    if (side === 'left') setHandL = handBuilt.setHandPose;
    else setHandR = handBuilt.setHandPose;

    const handTip = makeJoint(
      side === 'left' ? 'handTipL' : 'handTipR',
      'XYZ',
      [0, -M.HAND_TIP_LEN, 0]
    );
    wrist.add(handTip);
  };

  buildArm('left');
  buildArm('right');

  /* ---------------------------------------------------------------------- */
  /*  5. LEGS (HIP -> KNEE -> ANKLE -> SCULPTED FOOT/PSS SOCK -> TOES)      */
  /* ---------------------------------------------------------------------- */

  const trouserThighGeo = trackGeo(
    latheFromProfile(
      [
        [0.086, -M.THIGH_LEN + 0.015],
        [0.094, -M.THIGH_LEN * 0.55],
        [0.106, -0.08],
        [0.095, 0.02],
        [0.02, 0.055],
      ],
      18
    )
  );

  const trouserShinGeo = trackGeo(
    latheFromProfile(
      [
        [0.068, -M.SHIN_LEN + 0.042],
        [0.076, -M.SHIN_LEN * 0.55],
        [0.084, -0.06],
        [0.072, 0.02],
      ],
      18
    )
  );

  const ankleSkinGeo = trackGeo(
    latheFromProfile(
      [
        [0.036, -M.SHIN_LEN - 0.005],
        [0.042, -M.SHIN_LEN + 0.065],
        [0.048, -M.SHIN_LEN + 0.12],
      ],
      14
    )
  );

  const buildLeg = (side: 'left' | 'right') => {
    const sgn = side === 'left' ? 1 : -1;
    const hip = makeJoint(
      side === 'left' ? 'hipL' : 'hipR',
      'YXZ',
      [sgn * M.HIP_OFFSET_X, M.HIP_OFFSET_Y, 0]
    );
    pelvis.add(hip);

    const thighMesh = new THREE.Mesh(trouserThighGeo, dobokMat);
    thighMesh.scale.set(0.98, 1.0, 1.04);
    thighMesh.castShadow = true;
    thighMesh.receiveShadow = true;
    hip.add(thighMesh);

    const knee = makeJoint(
      side === 'left' ? 'kneeL' : 'kneeR',
      'XYZ',
      [0, -M.THIGH_LEN, 0]
    );
    hip.add(knee);

    const kneeCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.082, 14, 12)),
      dobokShadeMat
    );
    kneeCap.scale.set(0.95, 1.0, 1.02);
    kneeCap.castShadow = true;
    knee.add(kneeCap);

    const shinMesh = new THREE.Mesh(trouserShinGeo, dobokMat);
    shinMesh.castShadow = true;
    shinMesh.receiveShadow = true;
    knee.add(shinMesh);

    const lowerAnkleMesh = new THREE.Mesh(ankleSkinGeo, isKyorugi ? darkTrimMat : skinMat);
    lowerAnkleMesh.castShadow = true;
    knee.add(lowerAnkleMesh);

    // Kyorugi White Padded Shin Guard
    if (isKyorugi) {
      const shinGuard = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.052, 0.22, 8, 12)),
        guardWhiteMat
      );
      shinGuard.scale.set(0.96, 1.0, 0.72);
      shinGuard.position.set(0, -M.SHIN_LEN * 0.52, 0.048);
      shinGuard.castShadow = true;
      knee.add(shinGuard);

      for (const yOff of [-0.11, -0.29]) {
        const sStrap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.072, 0.070, 0.022, 14)),
          darkTrimMat
        );
        sStrap.position.set(0, yOff, 0.005);
        knee.add(sStrap);
      }
    }

    const ankle = makeJoint(
      side === 'left' ? 'ankleL' : 'ankleR',
      'XYZ',
      [0, -M.SHIN_LEN, 0]
    );
    knee.add(ankle);

    const footMat = isKyorugi ? guardWhiteMat : skinMat;
    const footSoleMat = isKyorugi ? darkTrimMat : skinFeatureMat;

    // Sculpted Heel & Arch
    const heelMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.040, 12, 10)),
      footMat
    );
    heelMesh.scale.set(0.92, 0.88, 1.15);
    heelMesh.position.set(0, -0.036, -0.024);
    heelMesh.castShadow = true;
    heelMesh.receiveShadow = true;
    ankle.add(heelMesh);

    // Sculpted Arch / Instep Bridge
    const instepMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.078, 0.048, 0.145)),
      footMat
    );
    instepMesh.position.set(0, -0.044, 0.052);
    instepMesh.rotation.x = 0.12;
    instepMesh.castShadow = true;
    instepMesh.receiveShadow = true;
    ankle.add(instepMesh);

    // Flat sole pad (flushes cleanly with y = 0 at -M.ANKLE_HEIGHT = -0.072)
    const solePad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.082, 0.016, 0.185)),
      footSoleMat
    );
    solePad.position.set(0, -M.ANKLE_HEIGHT + 0.008, 0.042);
    solePad.receiveShadow = true;
    ankle.add(solePad);

    // Kyorugi Electronic Scoring Foot Sock Sensor Pads (metallic silver instep pads!)
    if (isKyorugi) {
      const ankleWrap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.046, 0.048, 0.072, 12)),
        darkTrimMat
      );
      ankleWrap.position.set(0, 0.006, 0);
      ankle.add(ankleWrap);

      const instepSensor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.068, 0.014, 0.115)),
        pssSensorMat
      );
      instepSensor.position.set(0, -0.016, 0.062);
      instepSensor.rotation.x = 0.22;
      ankle.add(instepSensor);
    }

    const heelMarker = makeJoint(
      side === 'left' ? 'heelL' : 'heelR',
      'XYZ',
      [0, -M.ANKLE_HEIGHT, M.HEEL_OFFSET_Z]
    );
    ankle.add(heelMarker);

    const toe = makeJoint(
      side === 'left' ? 'toeL' : 'toeR',
      'XYZ',
      [0, M.TOE_OFFSET_Y, M.TOE_OFFSET_Z]
    );
    ankle.add(toe);

    // Sculpted Forefoot / Toe Block
    const toeBlock = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.080, 0.028, 0.072)),
      footMat
    );
    toeBlock.position.set(0, -0.005, 0.032);
    toeBlock.castShadow = true;
    toeBlock.receiveShadow = true;
    toe.add(toeBlock);

    // Slightly prominent medial big toe contour for anatomical realism
    const bigToe = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.017, 8, 8)),
      isKyorugi ? darkTrimMat : skinMat
    );
    bigToe.scale.set(0.95, 0.72, 1.45);
    bigToe.position.set(-sgn * 0.024, -0.006, 0.064);
    toe.add(bigToe);

    const toeTip = makeJoint(
      side === 'left' ? 'toeTipL' : 'toeTipR',
      'XYZ',
      [0, M.TOE_SOLE_Y, M.TOE_TIP_Z]
    );
    toe.add(toeTip);
  };

  buildLeg('left');
  buildLeg('right');

  /* ---------------------------------------------------------------------- */
  /*  6. SPRING-DAMPED BELT PHYSICS & HIT-FLASH STATE                       */
  /* ---------------------------------------------------------------------- */

  let prevPelvisYaw = 0;
  let prevPelvisPos: Vec3Tuple = [0, M.PELVIS_STAND_Y, 0];
  let hasPrevFrame = false;

  const beltSim = {
    swayX: -0.1,
    swayZ: 0,
    velX: 0,
    velZ: 0,
    phase: 0,
  };

  let bodyFlashIntensity = 0;
  let headFlashIntensity = 0;

  const applyEuler = (node: THREE.Object3D | undefined, rot: Vec3Tuple) => {
    if (!node) return;
    node.rotation.set(rot[0], rot[1], rot[2]);
  };

  const applyPose = (pose: HumanoidPose3D, dt = 1 / 60) => {
    const safeDt = clamp(Number.isFinite(dt) && dt > 0 ? dt : 1 / 60, 0.001, 0.08);

    // 1. Apply exact 24+ joint positions & rotations
    pelvis.position.set(pose.pelvisPos[0], pose.pelvisPos[1], pose.pelvisPos[2]);
    applyEuler(pelvis, pose.pelvisRot);

    applyEuler(jointNodes.spineLower, pose.spineLower);
    applyEuler(jointNodes.spineUpper, pose.spineUpper);
    applyEuler(jointNodes.chest, pose.chest);
    applyEuler(jointNodes.neck, pose.neck);
    applyEuler(jointNodes.head, pose.head);

    applyEuler(jointNodes.clavicleL, pose.clavicleL);
    applyEuler(jointNodes.clavicleR, pose.clavicleR);
    applyEuler(jointNodes.shoulderL, pose.shoulderL);
    applyEuler(jointNodes.shoulderR, pose.shoulderR);
    applyEuler(jointNodes.elbowL, pose.elbowL);
    applyEuler(jointNodes.elbowR, pose.elbowR);
    applyEuler(jointNodes.wristL, pose.wristL);
    applyEuler(jointNodes.wristR, pose.wristR);

    setHandL(pose.handPoseL);
    setHandR(pose.handPoseR);

    applyEuler(jointNodes.hipL, pose.hipL);
    applyEuler(jointNodes.hipR, pose.hipR);
    applyEuler(jointNodes.kneeL, pose.kneeL);
    applyEuler(jointNodes.kneeR, pose.kneeR);
    applyEuler(jointNodes.ankleL, pose.ankleL);
    applyEuler(jointNodes.ankleR, pose.ankleR);
    applyEuler(jointNodes.toeL, pose.toeL);
    applyEuler(jointNodes.toeR, pose.toeR);

    // 2. Simulate spring-damped secondary physics on martial arts belt tails!
    let angularVelYaw = 0;
    let linearVelZ = 0;
    if (hasPrevFrame) {
      let dYaw = pose.pelvisRot[1] - prevPelvisYaw;
      if (dYaw > Math.PI) dYaw -= Math.PI * 2;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      angularVelYaw = clamp(dYaw / safeDt, -14, 14);
      linearVelZ = clamp((pose.pelvisPos[2] - prevPelvisPos[2]) / safeDt, -8, 8);
    }
    prevPelvisYaw = pose.pelvisRot[1];
    prevPelvisPos = [pose.pelvisPos[0], pose.pelvisPos[1], pose.pelvisPos[2]];
    hasPrevFrame = true;

    beltSim.phase += safeDt * 2.6;
    const gravityPitch = -pose.pelvisRot[0] * 0.72 - 0.14;
    const gravityRoll = -pose.pelvisRot[2] * 0.72;
    const targetX = clamp(gravityPitch - Math.abs(angularVelYaw) * 0.045 - linearVelZ * 0.08, -1.15, 0.55);
    const targetZ = clamp(gravityRoll + angularVelYaw * 0.09, -0.95, 0.95);

    const stiffness = 62;
    const damping = 9.5;
    const accX = (targetX - beltSim.swayX) * stiffness - beltSim.velX * damping;
    const accZ = (targetZ - beltSim.swayZ) * stiffness - beltSim.velZ * damping;
    beltSim.velX += accX * safeDt;
    beltSim.velZ += accZ * safeDt;
    beltSim.swayX = clamp(beltSim.swayX + beltSim.velX * safeDt, -1.25, 0.75);
    beltSim.swayZ = clamp(beltSim.swayZ + beltSim.velZ * safeDt, -1.1, 1.1);

    const subtleBreath = Math.sin(beltSim.phase) * 0.025;

    beltTailLPivot.rotation.x = beltSim.swayX + subtleBreath;
    beltTailLPivot.rotation.z = 0.22 + beltSim.swayZ;
    beltTailLLowerPivot.rotation.x = beltSim.swayX * 0.38 - 0.05;
    beltTailLLowerPivot.rotation.z = beltSim.swayZ * 0.45 + 0.04;

    beltTailRPivot.rotation.x = beltSim.swayX - subtleBreath;
    beltTailRPivot.rotation.z = -0.22 + beltSim.swayZ;
    beltTailRLowerPivot.rotation.x = beltSim.swayX * 0.38 - 0.05;
    beltTailRLowerPivot.rotation.z = beltSim.swayZ * 0.45 - 0.04;

    // 3. Smoothly decay PSS Hogu & Headgear hit-flash glow
    if (bodyFlashIntensity > 0) {
      bodyFlashIntensity = Math.max(0, bodyFlashIntensity - safeDt * 3.1);
      hoguMat.emissiveIntensity = bodyFlashIntensity * 1.45;
    }
    if (headFlashIntensity > 0) {
      headFlashIntensity = Math.max(0, headFlashIntensity - safeDt * 2.8);
      headgearMat.emissiveIntensity = headFlashIntensity * 1.65;
    }
  };

  const setBelt = (belt: BeltAppearanceUpdate) => {
    const newWrapTex = createBeltTexture({
      primary: belt.primary,
      secondary: belt.secondary,
      stripe: belt.stripe,
      danBars: 0,
      isTail: false,
    });
    const newTailTex = createBeltTexture({
      primary: belt.primary,
      secondary: belt.secondary,
      stripe: belt.stripe,
      danBars: belt.danBars ?? 0,
      isTail: true,
    });

    if (beltWrapTex) beltWrapTex.dispose();
    if (beltTailTex) beltTailTex.dispose();

    beltWrapTex = newWrapTex;
    beltTailTex = newTailTex;

    beltWrapMat.map = beltWrapTex;
    beltWrapMat.color.set(beltWrapTex ? 0xffffff : belt.primary);
    beltWrapMat.needsUpdate = true;

    beltTailMat.map = beltTailTex;
    beltTailMat.color.set(beltTailTex ? 0xffffff : belt.primary);
    beltTailMat.needsUpdate = true;

    if (belt.collarStyle) {
      applyCollarStyle(belt.collarStyle);
    }
  };

  const triggerHitFlash = (zone: 'head' | 'body', intensity = 1.0) => {
    const clamped = clamp(intensity, 0.1, 2.0);
    if (zone === 'head') {
      headFlashIntensity = clamped;
      headgearMat.emissiveIntensity = headFlashIntensity * 1.65;
    } else {
      bodyFlashIntensity = clamped;
      hoguMat.emissiveIntensity = bodyFlashIntensity * 1.45;
    }
  };

  const getJointWorldPosition = (
    joint: JointName | string,
    target = new THREE.Vector3()
  ): THREE.Vector3 => {
    const node = jointNodes[joint as JointName] ?? root;
    root.updateMatrixWorld(true);
    return node.getWorldPosition(target);
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
    if (beltWrapTex) beltWrapTex.dispose();
    if (beltTailTex) beltTailTex.dispose();
  };

  return {
    root,
    mode: config.mode,
    applyPose,
    setBelt,
    triggerHitFlash,
    getJointWorldPosition,
    dispose,
  };
}
