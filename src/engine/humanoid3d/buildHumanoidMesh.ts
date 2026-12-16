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
import {
  createBeltFabricTexture,
  createDobokPbrTextures,
  createHoguPbrTextures,
} from './dobokTextures';
import { clamp } from './poseMath';

/* -------------------------------------------------------------------------- */
/*  Sculpted Lathe Geometry Helper                                            */
/* -------------------------------------------------------------------------- */

function latheFromProfile(
  profile: Array<[number, number]>,
  radialSegments = 24
): THREE.LatheGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

/* -------------------------------------------------------------------------- */
/*  Sculpted 5-State Articulated Taekwondo Hand Builder                       */
/* -------------------------------------------------------------------------- */

function buildArticulatedHand(
  side: 'left' | 'right',
  skinMat: THREE.MeshStandardMaterial,
  skinShadeMat: THREE.MeshStandardMaterial,
  isKyorugi: boolean,
  guardMat: THREE.MeshStandardMaterial,
  darkTrimMat: THREE.MeshStandardMaterial,
  geometriesToDispose: THREE.BufferGeometry[]
): {
  group: THREE.Group;
  setHandPose: (pose: HandPose) => void;
} {
  // Left hand sits at +X (medial thumb faces -X = -sgn); right hand sits at -X (medial thumb faces +X = -sgn)
  const sgn = side === 'left' ? 1 : -1;
  const group = new THREE.Group();
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };

  // --- 1. FIST (Jumeok) — Flat Kukkiwon striking knuckle plane + tucked thumb ---
  const fistGroup = new THREE.Group();
  const metacarpal = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.032, 0.034, 8, 12)), skinMat);
  metacarpal.scale.set(1.12, 1.0, 0.82);
  metacarpal.position.set(0, -0.038, 0.002);
  metacarpal.castShadow = true;
  fistGroup.add(metacarpal);

  // Sculpted flat striking knuckle ridge (index + middle prime contact plane!)
  const knuckleBar = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.017, 0.044, 6, 12)), skinMat);
  knuckleBar.rotation.z = Math.PI * 0.5;
  knuckleBar.position.set(0, -0.068, 0.016);
  knuckleBar.castShadow = true;
  fistGroup.add(knuckleBar);

  // Curled proximal fingers tucked snugly into palm
  const curledFingers = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.015, 0.042, 6, 10)),
    skinShadeMat
  );
  curledFingers.rotation.z = Math.PI * 0.5;
  curledFingers.position.set(0, -0.056, 0.030);
  fistGroup.add(curledFingers);

  // Wrapped Kukkiwon thumb locked tightly across middle phalanges
  const fistThumb = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.0125, 0.034, 6, 10)), skinMat);
  fistThumb.rotation.z = sgn * 1.18;
  fistThumb.rotation.x = 0.22;
  fistThumb.position.set(-sgn * 0.022, -0.048, 0.038);
  fistGroup.add(fistThumb);

  // --- 2. KNIFEHAND (Sonnal) — Razor-aligned blade edge + tightly bent thumb ---
  const knifeGroup = new THREE.Group();
  const knifePalm = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.015, 0.056, 6, 12)), skinMat);
  knifePalm.scale.set(0.88, 1.0, 2.35);
  knifePalm.position.set(0, -0.048, 0.002);
  knifePalm.castShadow = true;
  knifeGroup.add(knifePalm);

  // Sleek aligned 4-finger blade (slightly tapered toward fingertips)
  const knifeFingers = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.0105, 0.064, 6, 12)),
    skinMat
  );
  knifeFingers.scale.set(0.86, 1.0, 2.55);
  knifeFingers.position.set(0, -0.104, 0.003);
  knifeFingers.castShadow = true;
  knifeGroup.add(knifeFingers);

  // Bent Kukkiwon thumb pressed tightly against palm edge
  const knifeThumb = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.0105, 0.032, 6, 8)),
    skinShadeMat
  );
  knifeThumb.rotation.x = -0.62;
  knifeThumb.position.set(-sgn * 0.011, -0.044, 0.035);
  knifeGroup.add(knifeThumb);

  // --- 3. SPEARHAND (Pyeonsonkkeut) — Extended rigid vertical fingertips ---
  const spearGroup = new THREE.Group();
  const spearPalm = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.015, 0.054, 6, 12)), skinMat);
  spearPalm.scale.set(2.35, 1.0, 0.85);
  spearPalm.position.set(0, -0.046, 0);
  spearPalm.castShadow = true;
  spearGroup.add(spearPalm);

  const spearBlade = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.0105, 0.068, 6, 12)),
    skinMat
  );
  spearBlade.scale.set(2.45, 1.0, 0.78);
  spearBlade.position.set(0, -0.106, 0);
  spearBlade.castShadow = true;
  spearGroup.add(spearBlade);

  const spearThumb = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.010, 0.030, 6, 8)),
    skinShadeMat
  );
  spearThumb.rotation.z = sgn * 0.75;
  spearThumb.position.set(-sgn * 0.022, -0.050, 0.014);
  spearGroup.add(spearThumb);

  // --- 4. PALM STRIKE (Batangson) — Prominent palm heel + flexed-back fingers ---
  const palmGroup = new THREE.Group();
  const palmHeel = new THREE.Mesh(track(new THREE.SphereGeometry(0.038, 14, 12)), skinMat);
  palmHeel.scale.set(1.06, 0.88, 0.78);
  palmHeel.position.set(0, -0.036, 0.016);
  palmHeel.castShadow = true;
  palmGroup.add(palmHeel);

  const palmFingers = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.011, 0.058, 6, 10)),
    skinMat
  );
  palmFingers.scale.set(2.5, 1.0, 0.74);
  palmFingers.rotation.x = -0.82;
  palmFingers.position.set(0, -0.066, -0.020);
  palmFingers.castShadow = true;
  palmGroup.add(palmFingers);

  // --- 5. OPEN ATHLETIC HAND ---
  const openGroup = new THREE.Group();
  const openPalm = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.015, 0.052, 6, 12)), skinMat);
  openPalm.scale.set(2.28, 1.0, 0.82);
  openPalm.position.set(0, -0.044, 0);
  openPalm.castShadow = true;
  openGroup.add(openPalm);

  const fingerLens = [0.044, 0.054, 0.056, 0.042];
  for (let i = 0; i < 4; i++) {
    const fLen = fingerLens[i];
    const finger = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.0075, fLen, 4, 8)), skinMat);
    const fx = (-0.023 + i * 0.0155) * sgn;
    finger.position.set(fx, -0.086 - fLen * 0.32, 0.005);
    finger.rotation.x = 0.14;
    openGroup.add(finger);
  }
  const openThumb = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.0095, 0.034, 4, 8)), skinMat);
  openThumb.position.set(-sgn * 0.038, -0.046, 0.014);
  openThumb.rotation.z = sgn * 0.56;
  openGroup.add(openThumb);

  group.add(fistGroup, knifeGroup, spearGroup, palmGroup, openGroup);

  // Kyorugi WT padded hand protector mitten
  if (isKyorugi) {
    const gloveShell = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.042, 0.036, 8, 14)),
      guardMat
    );
    gloveShell.scale.set(1.06, 1.0, 0.88);
    gloveShell.position.set(0, -0.048, -0.006);
    gloveShell.castShadow = true;
    group.add(gloveShell);

    const wristVelcro = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.035, 0.034, 0.032, 14)),
      darkTrimMat
    );
    wristVelcro.position.set(0, -0.008, 0);
    group.add(wristVelcro);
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
/*  Main Refined Sculpted 3D Taekwondo Humanoid Builder (v3.0 AAA)            */
/* -------------------------------------------------------------------------- */

export function createTaekwondoHumanoid(
  config: HumanoidAppearanceConfig
): HumanoidRigController {
  const M = HUMAN_RIG_METRICS;
  const isKyorugi = config.mode === 'kyorugi';
  const corner: 'chung' | 'hong' = config.corner ?? 'chung';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const disposables: Array<() => void> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // --- Procedural PBR Materials (Woven Dobok, Quilted Hogu, Warm Natural Skin & Hair) ---
  const dobokPbr = createDobokPbrTextures();
  disposables.push(dobokPbr.dispose);

  const dobokMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f8fc,
      map: dobokPbr.map,
      bumpMap: dobokPbr.bumpMap,
      bumpScale: 0.0045,
      roughnessMap: dobokPbr.roughnessMap,
      roughness: 0.86,
      metalness: 0.01,
    })
  );

  const dobokInnerShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe9edf5,
      map: dobokPbr.map,
      bumpMap: dobokPbr.bumpMap,
      bumpScale: 0.004,
      roughness: 0.90,
      metalness: 0.01,
    })
  );

  const baseSkinColor = new THREE.Color(config.skinTone ?? '#dfa988');
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: baseSkinColor,
      roughness: 0.62,
      metalness: 0.02,
    })
  );
  const skinShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: baseSkinColor.clone().multiplyScalar(0.90),
      roughness: 0.68,
      metalness: 0.02,
    })
  );
  const lipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: baseSkinColor.clone().lerp(new THREE.Color('#b66f5d'), 0.45),
      roughness: 0.58,
      metalness: 0.02,
    })
  );

  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.hairColor ?? '#1c1d24'),
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const browMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.hairColor ?? '#24201f'),
      roughness: 0.75,
      metalness: 0.04,
    })
  );
  const scleraMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f1eb,
      roughness: 0.35,
      metalness: 0.0,
    })
  );
  const irisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d1817,
      roughness: 0.22,
      metalness: 0.12,
    })
  );

  // Dynamic Kukkiwon V-neck collar lapels (White / Poom Split / Black Dan)
  const collarMatLeft = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f8fc,
      map: dobokPbr.map,
      bumpMap: dobokPbr.bumpMap,
      bumpScale: 0.003,
      roughness: 0.80,
      metalness: 0.03,
    })
  );
  const collarMatRight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f8fc,
      map: dobokPbr.map,
      bumpMap: dobokPbr.bumpMap,
      bumpScale: 0.003,
      roughness: 0.80,
      metalness: 0.03,
    })
  );

  // Dynamic Belt Fabric Textures
  let beltWrapTex = createBeltFabricTexture({
    primary: config.beltPrimary,
    secondary: config.beltSecondary,
    stripe: config.beltStripe,
    danBars: 0,
    isTail: false,
  });
  let beltTailTex = createBeltFabricTexture({
    primary: config.beltPrimary,
    secondary: config.beltSecondary,
    stripe: config.beltStripe,
    danBars: config.danBars ?? 0,
    isTail: true,
  });

  const beltWrapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: beltWrapTex ? 0xffffff : new THREE.Color(config.beltPrimary),
      map: beltWrapTex,
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  const beltTailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: beltTailTex ? 0xffffff : new THREE.Color(config.beltPrimary),
      map: beltTailTex,
      roughness: 0.76,
      metalness: 0.06,
    })
  );

  // Kyorugi Olympic Protective Gear Materials
  const cornerHex = corner === 'chung' ? 0x1258e8 : 0xd92638;
  const hoguPbr = isKyorugi ? createHoguPbrTextures(corner) : null;
  if (hoguPbr) disposables.push(hoguPbr.dispose);

  const hoguMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: hoguPbr?.map ? 0xffffff : cornerHex,
      map: hoguPbr?.map ?? null,
      bumpMap: hoguPbr?.bumpMap ?? null,
      bumpScale: 0.009,
      roughness: 0.46,
      metalness: 0.08,
      emissive: new THREE.Color(corner === 'chung' ? 0x38bdf8 : 0xff6b81),
      emissiveIntensity: 0,
    })
  );
  const hoguSolidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: cornerHex,
      roughness: 0.44,
      metalness: 0.08,
      emissive: new THREE.Color(corner === 'chung' ? 0x38bdf8 : 0xff6b81),
      emissiveIntensity: 0,
    })
  );
  const headgearMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: cornerHex,
      roughness: 0.34,
      metalness: 0.08,
      emissive: new THREE.Color(0xfff3b0),
      emissiveIntensity: 0,
    })
  );
  const guardWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f6fb,
      roughness: 0.52,
      metalness: 0.04,
    })
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x191f2c,
      roughness: 0.65,
      metalness: 0.14,
    })
  );
  const pssSensorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.30,
      metalness: 0.68,
    })
  );

  const applyCollarStyle = (style: DobokCollarStyle) => {
    if (style === 'black') {
      collarMatLeft.color.setHex(0x161922);
      collarMatRight.color.setHex(0x161922);
    } else if (style === 'poom') {
      // Authentic Kukkiwon Poom collar: red on right / black on left split
      collarMatLeft.color.setHex(0x161922);
      collarMatRight.color.setHex(0xdc2626);
    } else {
      collarMatLeft.color.setHex(0xf7f8fc);
      collarMatRight.color.setHex(0xf7f8fc);
    }
  };
  applyCollarStyle(config.collarStyle ?? 'white');

  // --- Root & Joint Node Registry (Matches HUMAN_RIG_METRICS 1:1) ---
  const root = new THREE.Group();
  root.name = isKyorugi ? `taekwondo-kyorugi-${corner}` : 'taekwondo-poomsae-athlete';

  const jointNodes: Partial<Record<JointName, THREE.Object3D>> = {};
  const makeJoint = (name: JointName, order: THREE.EulerOrder, pos: Vec3Tuple): THREE.Group => {
    const g = new THREE.Group();
    g.name = `joint_${name}`;
    g.rotation.order = order;
    g.position.set(pos[0], pos[1], pos[2]);
    jointNodes[name] = g;
    return g;
  };

  /* ---------------------------------------------------------------------- */
  /*  1. PELVIS, FLARED DOBOK SKIRT PANELS & 4-SEGMENT DRAPING BELT         */
  /* ---------------------------------------------------------------------- */

  const pelvis = makeJoint('pelvis', 'YXZ', [0, M.PELVIS_STAND_Y, 0]);
  root.add(pelvis);

  // Smooth tailored pelvic trouser core
  const pelvisCoreGeo = trackGeo(
    latheFromProfile(
      [
        [0.01, -0.095],
        [0.142, -0.082],
        [0.156, -0.025],
        [0.146, 0.045],
        [0.136, 0.112],
        [0.01, 0.116],
      ],
      26
    )
  );
  const pelvisMesh = new THREE.Mesh(pelvisCoreGeo, dobokMat);
  pelvisMesh.scale.set(1.06, 1.0, 0.78);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  pelvis.add(pelvisMesh);

  // Tailored Flared Dobok Jacket Skirt (Front + Back vented drape panels moving with pelvis!)
  const skirtFrontGeo = trackGeo(
    new THREE.CylinderGeometry(0.152, 0.192, 0.21, 18, 1, false, -Math.PI * 0.42, Math.PI * 0.84)
  );
  const skirtFront = new THREE.Mesh(skirtFrontGeo, dobokMat);
  skirtFront.scale.set(1.06, 1.0, 0.84);
  skirtFront.position.set(0, -0.068, 0.008);
  skirtFront.castShadow = true;
  skirtFront.receiveShadow = true;
  pelvis.add(skirtFront);

  const skirtBackGeo = trackGeo(
    new THREE.CylinderGeometry(0.152, 0.192, 0.21, 18, 1, false, Math.PI * 0.58, Math.PI * 0.84)
  );
  const skirtBack = new THREE.Mesh(skirtBackGeo, dobokInnerShadeMat);
  skirtBack.scale.set(1.06, 1.0, 0.84);
  skirtBack.position.set(0, -0.068, -0.006);
  skirtBack.castShadow = true;
  skirtBack.receiveShadow = true;
  pelvis.add(skirtBack);

  // 3D Double-Wrapped Martial Arts Belt around Waist (snug beveled thickness)
  const beltWrapGeo = trackGeo(
    latheFromProfile(
      [
        [0.148, 0.018],
        [0.164, 0.024],
        [0.167, 0.048],
        [0.164, 0.072],
        [0.148, 0.078],
      ],
      28
    )
  );
  const beltWrap = new THREE.Mesh(beltWrapGeo, beltWrapMat);
  beltWrap.scale.set(1.06, 1.0, 0.82);
  beltWrap.castShadow = true;
  beltWrap.receiveShadow = true;
  pelvis.add(beltWrap);

  // Layered 3D Martial Arts Square Knot (Ti-maedeup)
  const knotGroup = new THREE.Group();
  knotGroup.position.set(0, 0.048, 0.140);
  pelvis.add(knotGroup);

  const knotCore = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.026, 0.024, 6, 12)),
    beltWrapMat
  );
  knotCore.rotation.z = Math.PI * 0.5;
  knotCore.scale.set(1.0, 1.05, 0.78);
  knotCore.castShadow = true;
  knotGroup.add(knotCore);

  const knotCross = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.022, 0.024, 6, 10)),
    beltWrapMat
  );
  knotCross.rotation.z = 0.25;
  knotCross.position.set(0, 0.002, 0.009);
  knotCross.scale.set(1.05, 1.0, 0.65);
  knotGroup.add(knotCross);

  // Dual 4-Segment Smoothly Curved Draping Belt Tails!
  const tailSegLen = 0.088;
  const tailUpperGeo = trackGeo(new THREE.BoxGeometry(0.046, tailSegLen, 0.010));
  const tailTipGeo = trackGeo(new THREE.BoxGeometry(0.048, tailSegLen + 0.012, 0.009));

  const buildBeltTailChain = (sideSign: 1 | -1): THREE.Group[] => {
    const pivots: THREE.Group[] = [];
    let parent: THREE.Object3D = knotGroup;
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Group();
      if (i === 0) {
        p.position.set(sideSign * 0.020, -0.012, 0.010);
      } else {
        p.position.set(0, -tailSegLen + 0.004, 0);
      }
      const isTip = i >= 2;
      const segMesh = new THREE.Mesh(isTip ? tailTipGeo : tailUpperGeo, isTip ? beltTailMat : beltWrapMat);
      segMesh.position.set(0, -tailSegLen * 0.48, 0);
      segMesh.castShadow = true;
      p.add(segMesh);
      parent.add(p);
      pivots.push(p);
      parent = p;
    }
    return pivots;
  };

  const beltTailL = buildBeltTailChain(1);
  const beltTailR = buildBeltTailChain(-1);

  /* ---------------------------------------------------------------------- */
  /*  2. ATHLETIC SPINE, SEAMLESS TAILORED DOBOK CHEST & QUILTED PSS HOGU   */
  /* ---------------------------------------------------------------------- */

  const spineLower = makeJoint('spineLower', 'YXZ', [0, M.SPINE_LOWER_Y, 0]);
  pelvis.add(spineLower);

  const waistTorsoGeo = trackGeo(
    latheFromProfile(
      [
        [0.142, -0.024],
        [0.148, 0.055],
        [0.160, 0.145],
        [0.165, 0.172],
      ],
      24
    )
  );
  const waistTorso = new THREE.Mesh(waistTorsoGeo, dobokMat);
  waistTorso.scale.set(1.06, 1.0, 0.78);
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
        [0.158, -0.028],
        [0.176, 0.058],
        [0.192, 0.142],
        [0.184, 0.198],
      ],
      26
    )
  );
  const ribcage = new THREE.Mesh(ribcageGeo, dobokMat);
  ribcage.scale.set(1.10, 1.0, 0.76);
  ribcage.castShadow = true;
  ribcage.receiveShadow = true;
  spineUpper.add(ribcage);

  // Kyorugi Sculpted Contoured Quilted Wrap-Around Electronic PSS Hogu (ZERO boxy corners!)
  if (isKyorugi) {
    const hoguGroup = new THREE.Group();
    hoguGroup.name = 'pss_hogu';
    spineUpper.add(hoguGroup);

    // Single continuous sculpted quilted armor vest curving smoothly around chest & rib flanks
    const hoguVestGeo = trackGeo(
      latheFromProfile(
        [
          [0.178, -0.175],
          [0.190, -0.11],
          [0.198, -0.02],
          [0.205, 0.09],
          [0.202, 0.185],
          [0.188, 0.235],
        ],
        28
      )
    );
    const hoguVest = new THREE.Mesh(hoguVestGeo, hoguMat);
    hoguVest.scale.set(1.08, 1.0, 0.84);
    hoguVest.position.set(0, 0.025, 0.008);
    hoguVest.castShadow = true;
    hoguVest.receiveShadow = true;
    hoguGroup.add(hoguVest);

    // Smooth curved Olympic Hogu shoulder harness arches + crisp white piping
    for (const side of [-1, 1]) {
      const shoulderStrap = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.090, 0.022, 10, 20, Math.PI)),
        hoguSolidMat
      );
      shoulderStrap.rotation.y = Math.PI * 0.5;
      shoulderStrap.position.set(side * 0.148, 0.228, 0.0);
      shoulderStrap.castShadow = true;
      hoguGroup.add(shoulderStrap);

      const strapTrim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.094, 0.007, 8, 18, Math.PI)),
        guardWhiteMat
      );
      strapTrim.rotation.y = Math.PI * 0.5;
      strapTrim.position.set(side * 0.168, 0.228, 0.0);
      hoguGroup.add(strapTrim);
    }

    // Back tie-strap laces
    for (let i = 0; i < 3; i++) {
      const lace = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.007, 0.125, 4, 8)),
        guardWhiteMat
      );
      lace.rotation.z = Math.PI * 0.5;
      lace.position.set(0, -0.06 + i * 0.105, -0.162);
      hoguGroup.add(lace);
    }
  }

  const chest = makeJoint('chest', 'YXZ', [0, M.CHEST_Y, 0]);
  spineUpper.add(chest);

  // Broad, athletic, seamlessly tapered shoulder-yoke torso (eliminates detached ball joints!)
  const upperChestGeo = trackGeo(
    latheFromProfile(
      [
        [0.180, -0.032],
        [0.198, 0.032],
        [0.194, 0.082],
        [0.156, 0.114],
        [0.082, 0.130],
        [0.056, 0.132],
      ],
      28
    )
  );
  const upperChest = new THREE.Mesh(upperChestGeo, dobokMat);
  upperChest.scale.set(1.18, 1.0, 0.72);
  upperChest.castShadow = true;
  upperChest.receiveShadow = true;
  chest.add(upperChest);

  // Subtle sternum skin V inside open Korean Dobok neckline
  const vNeckSkin = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.056, 0.145, 8)),
    skinMat
  );
  vNeckSkin.rotation.x = Math.PI;
  vNeckSkin.scale.set(1.0, 1.0, 0.28);
  vNeckSkin.position.set(0, 0.070, 0.132);
  chest.add(vNeckSkin);

  // Flush Contoured Korean V-Neck Crossover Lapels (깃) — curved closely along chest!
  const lapelGeo = trackGeo(new THREE.CapsuleGeometry(0.015, 0.175, 6, 12));
  const lapelLeft = new THREE.Mesh(lapelGeo, collarMatLeft);
  lapelLeft.scale.set(1.18, 1.0, 0.42);
  lapelLeft.position.set(0.038, 0.042, 0.142);
  lapelLeft.rotation.z = -0.34;
  lapelLeft.rotation.x = -0.12;
  lapelLeft.castShadow = true;
  chest.add(lapelLeft);

  const lapelRight = new THREE.Mesh(lapelGeo, collarMatRight);
  lapelRight.scale.set(1.18, 1.0, 0.42);
  lapelRight.position.set(-0.038, 0.042, 0.139); // Subtle realistic left-over-right crossover!
  lapelRight.rotation.z = 0.34;
  lapelRight.rotation.x = -0.12;
  lapelRight.castShadow = true;
  chest.add(lapelRight);

  // Back V-neck collar wrap smoothly hugging base of neck
  const backCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.074, 0.015, 10, 22, Math.PI * 1.18)),
    collarMatLeft
  );
  backCollar.rotation.x = Math.PI * 0.52;
  backCollar.rotation.z = Math.PI * 0.91;
  backCollar.position.set(0, 0.120, -0.008);
  chest.add(backCollar);

  /* ---------------------------------------------------------------------- */
  /*  3. REFINED SCULPTED HEAD, NATURAL ATHLETIC HAIR & VENTED HEADGEAR     */
  /* ---------------------------------------------------------------------- */

  const neck = makeJoint('neck', 'YXZ', [0, M.NECK_Y, 0]);
  chest.add(neck);

  // Sternocleidomastoid tapered athletic neck
  const neckGeo = trackGeo(
    latheFromProfile(
      [
        [0.068, -0.022],
        [0.056, 0.022],
        [0.051, 0.066],
        [0.055, 0.104],
      ],
      20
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

  // High-resolution sculpted athletic cranium + defined jawline + tapered chin
  const headGeo = trackGeo(
    latheFromProfile(
      [
        [0.004, -0.024],
        [0.038, -0.016],
        [0.060, 0.006],
        [0.074, 0.034],
        [0.081, 0.066],
        [0.084, 0.098],
        [0.086, 0.130],
        [0.076, 0.158],
        [0.050, 0.176],
        [0.003, 0.184],
      ],
      32
    )
  );
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.scale.set(0.92, 1.0, 1.05);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Refined subtle nose bridge & rounded tip
  const noseBridge = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.0085, 0.028, 6, 10)),
    skinShadeMat
  );
  noseBridge.position.set(0, 0.074, 0.088);
  noseBridge.rotation.x = -0.26;
  head.add(noseBridge);

  const noseTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.010, 10, 8)), skinMat);
  noseTip.scale.set(1.12, 0.86, 0.92);
  noseTip.position.set(0, 0.060, 0.094);
  head.add(noseTip);

  // Subtle calm athletic mouth contour
  const mouth = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0038, 0.024, 4, 8)), lipMat);
  mouth.rotation.z = Math.PI * 0.5;
  mouth.position.set(0, 0.030, 0.083);
  head.add(mouth);

  // Refined almond eyes, natural irises, subtle eyebrows & sculpted ears (ZERO black face-stripe!)
  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0088, 10, 8)), scleraMat);
    sclera.scale.set(1.38, 0.68, 0.45);
    sclera.position.set(side * 0.027, 0.087, 0.084);
    sclera.rotation.y = side * 0.16;
    head.add(sclera);

    const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0054, 10, 8)), irisMat);
    iris.scale.set(1.0, 0.95, 0.48);
    iris.position.set(side * 0.027, 0.087, 0.087);
    iris.rotation.y = side * 0.16;
    head.add(iris);

    const brow = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0032, 0.022, 4, 8)), browMat);
    brow.rotation.z = Math.PI * 0.5 - side * 0.10;
    brow.position.set(side * 0.028, 0.102, 0.086);
    head.add(brow);

    const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.019, 10, 10)), skinShadeMat);
    ear.scale.set(0.42, 1.24, 0.72);
    ear.position.set(side * 0.080, 0.078, -0.006);
    ear.rotation.y = -side * 0.14;
    head.add(ear);
  }

  // Natural Sculpted Layered Korean Athletic Hair (ONLY crown, back, temples & clean forehead fringe!)
  // NOTE: In Three.js SphereGeometry, +Z (front face) is at phi = 0.5*PI; back (-Z) is at phi = 1.5*PI.
  const hairCrown = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.091, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.44)),
    hairMat
  );
  hairCrown.scale.set(0.95, 1.03, 1.08);
  hairCrown.position.set(0, 0.102, -0.008);
  hairCrown.rotation.x = -0.22;
  hairCrown.castShadow = true;
  head.add(hairCrown);

  // Back & side hair strictly covering phi ∈ [0.88π .. 2.12π] so it NEVER crosses the face!
  const hairBackSides = new THREE.Mesh(
    trackGeo(
      new THREE.SphereGeometry(
        0.088,
        24,
        14,
        Math.PI * 0.88,
        Math.PI * 1.24,
        Math.PI * 0.28,
        Math.PI * 0.44
      )
    ),
    hairMat
  );
  hairBackSides.scale.set(0.95, 1.02, 1.07);
  hairBackSides.position.set(0, 0.096, -0.010);
  hairBackSides.castShadow = true;
  head.add(hairBackSides);

  // Clean cropped swept-front martial-arts bangs sitting well above eyebrows
  const hairFringe = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.022, 0.072, 6, 12)),
    hairMat
  );
  hairFringe.rotation.z = Math.PI * 0.46;
  hairFringe.rotation.x = 0.28;
  hairFringe.scale.set(0.85, 1.0, 0.52);
  hairFringe.position.set(0.004, 0.146, 0.068);
  hairFringe.castShadow = true;
  head.add(hairFringe);

  // Tapered athletic sideburns just above & in front of ears
  for (const side of [-1, 1]) {
    const sideburn = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.010, 0.032, 4, 8)),
      hairMat
    );
    sideburn.scale.set(0.55, 1.0, 0.92);
    sideburn.position.set(side * 0.078, 0.102, 0.014);
    head.add(sideburn);
  }

  // Kyorugi Sculpted Vented Olympic Headgear (leaves refined sculpted face clearly visible!)
  if (isKyorugi) {
    const helmetGroup = new THREE.Group();
    helmetGroup.name = 'pss_headgear';
    head.add(helmetGroup);

    // Dipped-foam crown & occipital shell
    const helmetCrown = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.112, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      headgearMat
    );
    helmetCrown.scale.set(1.01, 1.04, 1.11);
    helmetCrown.position.set(0, 0.100, -0.010);
    helmetCrown.rotation.x = -0.22;
    helmetCrown.castShadow = true;
    helmetCrown.receiveShadow = true;
    helmetGroup.add(helmetCrown);

    // Back & temple dipped-foam wrap (strictly open across front face window!)
    const helmetBackWrap = new THREE.Mesh(
      trackGeo(
        new THREE.SphereGeometry(
          0.110,
          24,
          14,
          Math.PI * 0.82,
          Math.PI * 1.36,
          Math.PI * 0.30,
          Math.PI * 0.44
        )
      ),
      headgearMat
    );
    helmetBackWrap.scale.set(1.01, 1.02, 1.10);
    helmetBackWrap.position.set(0, 0.092, -0.012);
    helmetBackWrap.castShadow = true;
    helmetGroup.add(helmetBackWrap);

    // Contoured forehead bumper arch
    const browBumper = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.090, 0.022, 10, 20, Math.PI * 0.84)),
      headgearMat
    );
    browBumper.rotation.x = Math.PI * 0.52;
    browBumper.rotation.z = Math.PI * 0.08;
    browBumper.position.set(0, 0.126, 0.018);
    browBumper.castShadow = true;
    helmetGroup.add(browBumper);

    // Crown ventilation dark slots
    for (const side of [-1, 1]) {
      const vent = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.008, 0.044, 4, 8)),
        darkTrimMat
      );
      vent.rotation.x = Math.PI * 0.48;
      vent.position.set(side * 0.036, 0.205, -0.008);
      helmetGroup.add(vent);

      // Circular molded ear cups + recessed vent hole
      const earCup = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.026, 16)),
        headgearMat
      );
      earCup.rotation.z = Math.PI * 0.5;
      earCup.position.set(side * 0.104, 0.076, -0.006);
      earCup.castShadow = true;
      helmetGroup.add(earCup);

      const earVent = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.029, 12)),
        darkTrimMat
      );
      earVent.rotation.z = Math.PI * 0.5;
      earVent.position.set(side * 0.105, 0.076, -0.006);
      helmetGroup.add(earVent);

      // Contoured cheekbone foam bumpers
      const cheekGuard = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.021, 0.052, 6, 10)),
        headgearMat
      );
      cheekGuard.position.set(side * 0.086, 0.052, 0.048);
      cheekGuard.rotation.x = 0.24;
      cheekGuard.rotation.z = side * 0.18;
      helmetGroup.add(cheekGuard);
    }

    // Snug dark elastic chin strap
    const chinStrap = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.076, 0.0085, 6, 18, Math.PI)),
      darkTrimMat
    );
    chinStrap.rotation.x = Math.PI * 0.80;
    chinStrap.position.set(0, 0.018, 0.012);
    helmetGroup.add(chinStrap);
  }

  /* ---------------------------------------------------------------------- */
  /*  4. SEAMLESS TAILORED DOBOK SLEEVES, ATHLETIC FOREARMS & HANDS         */
  /* ---------------------------------------------------------------------- */

  // Smooth tailored upper sleeve tapering organically from shoulder seam without bulbous ball bump!
  const upperSleeveGeo = trackGeo(
    latheFromProfile(
      [
        [0.068, -M.UPPER_ARM_LEN + 0.008],
        [0.066, -M.UPPER_ARM_LEN * 0.52],
        [0.071, -0.038],
        [0.062, 0.012],
        [0.036, 0.034],
        [0.008, 0.040],
      ],
      20
    )
  );

  // Flared Korean martial-arts 3/4 forearm sleeve with subtle crisp cuff ring
  const lowerSleeveGeo = trackGeo(
    latheFromProfile(
      [
        [0.064, -M.FOREARM_LEN * 0.56],
        [0.067, -M.FOREARM_LEN * 0.50],
        [0.062, -M.FOREARM_LEN * 0.22],
        [0.064, -0.006],
        [0.048, 0.024],
      ],
      20
    )
  );

  // Sculpted athletic forearm muscle taper into slim wrist
  const forearmSkinGeo = trackGeo(
    latheFromProfile(
      [
        [0.028, -M.FOREARM_LEN],
        [0.034, -M.FOREARM_LEN * 0.72],
        [0.044, -M.FOREARM_LEN * 0.36],
        [0.042, -0.012],
      ],
      18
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

    // Seamless tailored Dobok clavicle-to-shoulder drape bridge (eliminates joint seams!)
    const shoulderBridge = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.062, 0.115, 8, 14)),
      dobokMat
    );
    shoulderBridge.rotation.z = Math.PI * 0.5 + sgn * 0.14;
    shoulderBridge.scale.set(0.92, 1.0, 0.88);
    shoulderBridge.position.set(sgn * 0.088, -0.010, 0);
    shoulderBridge.castShadow = true;
    shoulderBridge.receiveShadow = true;
    clav.add(shoulderBridge);

    const shoulder = makeJoint(
      side === 'left' ? 'shoulderL' : 'shoulderR',
      'YXZ',
      [sgn * M.SHOULDER_OFFSET_X, M.SHOULDER_OFFSET_Y, 0]
    );
    clav.add(shoulder);

    const upperSleeve = new THREE.Mesh(upperSleeveGeo, dobokMat);
    upperSleeve.scale.set(0.96, 1.0, 0.94);
    upperSleeve.castShadow = true;
    upperSleeve.receiveShadow = true;
    shoulder.add(upperSleeve);

    const elbow = makeJoint(
      side === 'left' ? 'elbowL' : 'elbowR',
      'XYZ',
      [0, -M.UPPER_ARM_LEN, 0]
    );
    shoulder.add(elbow);

    const elbowFold = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.059, 14, 12)),
      dobokInnerShadeMat
    );
    elbowFold.scale.set(0.96, 0.96, 0.94);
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

    // Kyorugi Contoured Ribbed Forearm Guard with Velcro Straps
    if (isKyorugi) {
      const fGuard = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.043, 0.145, 8, 14)),
        guardWhiteMat
      );
      fGuard.scale.set(0.94, 1.0, 0.76);
      fGuard.position.set(sgn * 0.008, -M.FOREARM_LEN * 0.56, -0.018);
      fGuard.castShadow = true;
      elbow.add(fGuard);

      for (const yOff of [-0.088, -0.195]) {
        const strap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.043, 0.041, 0.018, 14)),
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
      skinShadeMat,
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
  /*  5. WIDE TAILORED DOBOK TROUSERS & SCULPTED ANATOMICAL BARE FEET       */
  /* ---------------------------------------------------------------------- */

  const trouserThighGeo = trackGeo(
    latheFromProfile(
      [
        [0.088, -M.THIGH_LEN + 0.012],
        [0.098, -M.THIGH_LEN * 0.52],
        [0.112, -0.075],
        [0.102, 0.018],
        [0.025, 0.056],
      ],
      22
    )
  );

  // Flowing Korean martial arts pant leg tapering neatly to crisp hem cuff above ankle
  const trouserShinGeo = trackGeo(
    latheFromProfile(
      [
        [0.072, -M.SHIN_LEN + 0.046],
        [0.076, -M.SHIN_LEN + 0.062],
        [0.084, -M.SHIN_LEN * 0.52],
        [0.089, -0.055],
        [0.076, 0.022],
      ],
      22
    )
  );

  const ankleSkinGeo = trackGeo(
    latheFromProfile(
      [
        [0.034, -M.SHIN_LEN - 0.005],
        [0.040, -M.SHIN_LEN + 0.062],
        [0.046, -M.SHIN_LEN + 0.115],
      ],
      16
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

    const kneeFold = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.084, 16, 12)),
      dobokInnerShadeMat
    );
    kneeFold.scale.set(0.95, 1.0, 1.02);
    kneeFold.castShadow = true;
    knee.add(kneeFold);

    const shinMesh = new THREE.Mesh(trouserShinGeo, dobokMat);
    shinMesh.castShadow = true;
    shinMesh.receiveShadow = true;
    knee.add(shinMesh);

    const lowerAnkle = new THREE.Mesh(ankleSkinGeo, isKyorugi ? darkTrimMat : skinMat);
    lowerAnkle.castShadow = true;
    knee.add(lowerAnkle);

    // Kyorugi Contoured Ribbed Shin Guard with Velcro Straps
    if (isKyorugi) {
      const shinGuard = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.050, 0.225, 8, 14)),
        guardWhiteMat
      );
      shinGuard.scale.set(0.94, 1.0, 0.72);
      shinGuard.position.set(0, -M.SHIN_LEN * 0.52, 0.048);
      shinGuard.castShadow = true;
      knee.add(shinGuard);

      for (const yOff of [-0.11, -0.29]) {
        const sStrap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.072, 0.070, 0.020, 14)),
          darkTrimMat
        );
        sStrap.position.set(0, yOff, 0.004);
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
    const footSoleMat = isKyorugi ? darkTrimMat : skinShadeMat;

    // Anatomical Sculpted Foot (smooth rounded heel + arched midfoot bridge + flat planted sole — ZERO blocky boxes!)
    const heelDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 14, 12)), footMat);
    heelDome.scale.set(0.92, 0.90, 1.18);
    heelDome.position.set(0, -0.036, -0.022);
    heelDome.castShadow = true;
    heelDome.receiveShadow = true;
    ankle.add(heelDome);

    // Organic sculpted midfoot arch & instep slope
    const midfootBridge = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.034, 0.092, 8, 14)),
      footMat
    );
    midfootBridge.rotation.x = Math.PI * 0.44;
    midfootBridge.scale.set(1.06, 1.0, 0.72);
    midfootBridge.position.set(0, -0.044, 0.056);
    midfootBridge.castShadow = true;
    midfootBridge.receiveShadow = true;
    ankle.add(midfootBridge);

    // Subtle ankle bone malleoli contour
    const ankleBone = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.039, 12, 10)),
      isKyorugi ? darkTrimMat : skinShadeMat
    );
    ankleBone.scale.set(1.04, 0.72, 0.88);
    ankleBone.position.set(0, -0.008, 0);
    ankle.add(ankleBone);

    // Sleek contoured sole pad flush with y = -M.ANKLE_HEIGHT (-0.072)
    const solePad = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.036, 0.115, 6, 12)),
      footSoleMat
    );
    solePad.rotation.x = Math.PI * 0.5;
    solePad.scale.set(1.06, 1.0, 0.24);
    solePad.position.set(0, -M.ANKLE_HEIGHT + 0.009, 0.045);
    solePad.receiveShadow = true;
    ankle.add(solePad);

    // Kyorugi Electronic Scoring Foot Sock Sensor Plates
    if (isKyorugi) {
      const ankleNeoprene = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.044, 0.046, 0.072, 14)),
        darkTrimMat
      );
      ankleNeoprene.position.set(0, 0.006, 0);
      ankle.add(ankleNeoprene);

      const instepSensor = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.026, 0.068, 6, 10)),
        pssSensorMat
      );
      instepSensor.rotation.x = Math.PI * 0.41;
      instepSensor.scale.set(1.16, 1.0, 0.28);
      instepSensor.position.set(0, -0.024, 0.066);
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

    // Sculpted Ball-of-Foot (Ap-chuk) & Rounded Forefoot Toe Arc
    const ballPad = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 14, 10)), footMat);
    ballPad.scale.set(1.14, 0.44, 0.96);
    ballPad.position.set(0, -0.006, 0.016);
    ballPad.castShadow = true;
    ballPad.receiveShadow = true;
    toe.add(ballPad);

    // Anatomical tapered toe contours (prominent medial big toe + smooth lateral taper)
    const toeSpecs: Array<[number, number, number]> = [
      [-sgn * 0.024, 0.048, 0.0125], // Hallux (big toe)
      [-sgn * 0.006, 0.046, 0.0095],
      [sgn * 0.010, 0.042, 0.0088],
      [sgn * 0.024, 0.036, 0.0080],
    ];
    for (const [tx, tz, tr] of toeSpecs) {
      const toeMesh = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(tr, 8, 8)),
        isKyorugi ? darkTrimMat : skinMat
      );
      toeMesh.scale.set(0.95, 0.78, 1.55);
      toeMesh.position.set(tx, -0.009, tz);
      toe.add(toeMesh);
    }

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
  /*  6. CASCADING 4-SEGMENT BELT PHYSICS & PSS HIT-FLASH ENGINE            */
  /* ---------------------------------------------------------------------- */

  let prevPelvisYaw = 0;
  let prevPelvisPos: Vec3Tuple = [0, M.PELVIS_STAND_Y, 0];
  let hasPrevFrame = false;

  const beltSim = {
    swayX: -0.1,
    swayZ: 0,
    velX: 0,
    velZ: 0,
    lagX: -0.05,
    lagZ: 0,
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

    // 1. Apply exact 24+ anatomical joint translations & rotations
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

    // 2. Simulate 4-segment smoothly curved draping physics on belt tails!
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

    beltSim.phase += safeDt * 2.5;
    const gravityPitch = -pose.pelvisRot[0] * 0.72 - 0.12;
    const gravityRoll = -pose.pelvisRot[2] * 0.72;
    const targetX = clamp(gravityPitch - Math.abs(angularVelYaw) * 0.042 - linearVelZ * 0.075, -1.1, 0.52);
    const targetZ = clamp(gravityRoll + angularVelYaw * 0.088, -0.92, 0.92);

    const stiffness = 64;
    const damping = 9.8;
    beltSim.velX += ((targetX - beltSim.swayX) * stiffness - beltSim.velX * damping) * safeDt;
    beltSim.velZ += ((targetZ - beltSim.swayZ) * stiffness - beltSim.velZ * damping) * safeDt;
    beltSim.swayX = clamp(beltSim.swayX + beltSim.velX * safeDt, -1.2, 0.7);
    beltSim.swayZ = clamp(beltSim.swayZ + beltSim.velZ * safeDt, -1.05, 1.05);

    // Secondary delayed curvature for lower segments
    const lagAlpha = 1 - Math.exp(-10 * safeDt);
    beltSim.lagX += (beltSim.swayX - beltSim.lagX) * lagAlpha;
    beltSim.lagZ += (beltSim.swayZ - beltSim.lagZ) * lagAlpha;

    const breath = Math.sin(beltSim.phase) * 0.018;
    const applyTail = (chain: THREE.Group[], sideSign: 1 | -1) => {
      chain[0].rotation.x = beltSim.swayX + breath * sideSign;
      chain[0].rotation.z = sideSign * 0.24 + beltSim.swayZ * 0.55;

      chain[1].rotation.x = (beltSim.lagX - beltSim.swayX) * 0.45 - 0.04;
      chain[1].rotation.z = -sideSign * 0.06 + beltSim.lagZ * 0.35;

      chain[2].rotation.x = beltSim.lagX * 0.22 - 0.03;
      chain[2].rotation.z = -sideSign * 0.05 + beltSim.lagZ * 0.28;

      chain[3].rotation.x = beltSim.lagX * 0.16 - 0.02;
      chain[3].rotation.z = beltSim.lagZ * 0.22;
    };
    applyTail(beltTailL, 1);
    applyTail(beltTailR, -1);

    // 3. Decay Olympic PSS Hogu & Headgear hit-flash glow
    if (bodyFlashIntensity > 0) {
      bodyFlashIntensity = Math.max(0, bodyFlashIntensity - safeDt * 3.1);
      hoguMat.emissiveIntensity = bodyFlashIntensity * 1.45;
      hoguSolidMat.emissiveIntensity = bodyFlashIntensity * 1.15;
    }
    if (headFlashIntensity > 0) {
      headFlashIntensity = Math.max(0, headFlashIntensity - safeDt * 2.8);
      headgearMat.emissiveIntensity = headFlashIntensity * 1.65;
    }
  };

  const setBelt = (belt: BeltAppearanceUpdate) => {
    const newWrapTex = createBeltFabricTexture({
      primary: belt.primary,
      secondary: belt.secondary,
      stripe: belt.stripe,
      danBars: 0,
      isTail: false,
    });
    const newTailTex = createBeltFabricTexture({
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
      hoguSolidMat.emissiveIntensity = bodyFlashIntensity * 1.15;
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
    for (const fn of disposables) fn();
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
