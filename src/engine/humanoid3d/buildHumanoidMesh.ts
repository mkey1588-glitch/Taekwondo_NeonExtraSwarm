import * as THREE from 'three';
import {
  HUMAN_RIG_METRICS,
  type BeltAppearanceUpdate,
  type DobokCollarStyle,
  type FacialExpression,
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
import { buildSkinnedDobokSkeletonAndMeshes } from './skinnedDobokBuilder';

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
  const sgn = side === 'left' ? 1 : -1;
  const group = new THREE.Group();
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };

  // --- 1. FIST (Jumeok) ---
  const fistGroup = new THREE.Group();
  const metacarpal = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.032, 0.034, 8, 12)), skinMat);
  metacarpal.scale.set(1.12, 1.0, 0.82);
  metacarpal.position.set(0, -0.038, 0.002);
  metacarpal.castShadow = true;
  fistGroup.add(metacarpal);

  const knuckleBar = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.017, 0.044, 6, 12)), skinMat);
  knuckleBar.rotation.z = Math.PI * 0.5;
  knuckleBar.position.set(0, -0.068, 0.016);
  knuckleBar.castShadow = true;
  fistGroup.add(knuckleBar);

  const curledFingers = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.015, 0.042, 6, 10)),
    skinShadeMat
  );
  curledFingers.rotation.z = Math.PI * 0.5;
  curledFingers.position.set(0, -0.056, 0.030);
  fistGroup.add(curledFingers);

  const fistThumb = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.0125, 0.034, 6, 10)), skinMat);
  fistThumb.rotation.z = sgn * 1.18;
  fistThumb.rotation.x = 0.22;
  fistThumb.position.set(-sgn * 0.022, -0.048, 0.038);
  fistGroup.add(fistThumb);

  // --- 2. KNIFEHAND (Sonnal) ---
  const knifeGroup = new THREE.Group();
  const knifePalm = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.015, 0.056, 6, 12)), skinMat);
  knifePalm.scale.set(0.88, 1.0, 2.35);
  knifePalm.position.set(0, -0.048, 0.002);
  knifePalm.castShadow = true;
  knifeGroup.add(knifePalm);

  const knifeFingers = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.0105, 0.064, 6, 12)),
    skinMat
  );
  knifeFingers.scale.set(0.86, 1.0, 2.55);
  knifeFingers.position.set(0, -0.104, 0.003);
  knifeFingers.castShadow = true;
  knifeGroup.add(knifeFingers);

  const knifeThumb = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.0105, 0.032, 6, 8)),
    skinShadeMat
  );
  knifeThumb.rotation.x = -0.62;
  knifeThumb.position.set(-sgn * 0.011, -0.044, 0.035);
  knifeGroup.add(knifeThumb);

  // --- 3. SPEARHAND (Pyeonsonkkeut) ---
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

  // --- 4. PALM STRIKE (Batangson) ---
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
/*  Main v4.0 True Continuous SkinnedMesh Taekwondo Humanoid Builder          */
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

  // --- 1. Procedural Woven Cotton Dobok & Quilted Hogu PBR Materials ---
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
      side: THREE.DoubleSide,
    })
  );

  const dobokTrouserMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf3f5fa,
      map: dobokPbr.map,
      bumpMap: dobokPbr.bumpMap,
      bumpScale: 0.0042,
      roughnessMap: dobokPbr.roughnessMap,
      roughness: 0.88,
      metalness: 0.01,
    })
  );

  const baseSkinColor = new THREE.Color(config.skinTone ?? '#dfa988');
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: baseSkinColor,
      roughness: 0.60,
      metalness: 0.02,
    })
  );
  const skinShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: baseSkinColor.clone().multiplyScalar(0.90),
      roughness: 0.66,
      metalness: 0.02,
    })
  );
  const lipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: baseSkinColor.clone().lerp(new THREE.Color('#b66f5d'), 0.45),
      roughness: 0.56,
      metalness: 0.02,
    })
  );
  const mouthCavityMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b151a,
      roughness: 0.85,
      metalness: 0.0,
    })
  );
  const teethMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf5f2ec,
      roughness: 0.35,
      metalness: 0.05,
    })
  );

  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.hairColor ?? '#1b1d25'),
      roughness: 0.76,
      metalness: 0.06,
    })
  );
  const hairHighlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.hairColor ?? '#1b1d25').offsetHSL(0, 0, 0.045),
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const browMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.hairColor ?? '#221e1d'),
      roughness: 0.74,
      metalness: 0.04,
    })
  );
  const scleraMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f1eb,
      roughness: 0.34,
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

  // Dynamic Kukkiwon V-neck collar lapels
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

  // Dynamic Belt Fabric Materials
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

  // Kyorugi Gear Materials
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
      collarMatLeft.color.setHex(0x161922);
      collarMatRight.color.setHex(0xdc2626);
    } else {
      collarMatLeft.color.setHex(0xf7f8fc);
      collarMatRight.color.setHex(0xf7f8fc);
    }
  };
  applyCollarStyle(config.collarStyle ?? 'white');

  /* ---------------------------------------------------------------------- */
  /*  2. BUILD TRUE CONTINUOUS SKINNEDMESH DOBOK & 26-BONE SKELETON         */
  /* ---------------------------------------------------------------------- */

  const skinned = buildSkinnedDobokSkeletonAndMeshes({
    name: isKyorugi ? `taekwondo-kyorugi-${corner}` : 'taekwondo-poomsae-athlete',
    dobokMat,
    dobokTrouserMat,
    skinMat,
    isKyorugi,
    darkAnkleMat: darkTrimMat,
  });
  for (const g of skinned.geometries) geometries.push(g);

  const { root, skeleton, bones, jointNodes } = skinned;

  /* ---------------------------------------------------------------------- */
  /*  3. 3D WRAPPED BELT, SQUARE KNOT & 4-SEGMENT DRAPING PHYSICS TAILS     */
  /* ---------------------------------------------------------------------- */

  const beltWrapGeo = trackGeo(
    latheFromProfile(
      [
        [0.150, 0.016],
        [0.167, 0.023],
        [0.171, 0.048],
        [0.167, 0.073],
        [0.150, 0.080],
      ],
      30
    )
  );
  const beltWrap = new THREE.Mesh(beltWrapGeo, beltWrapMat);
  beltWrap.scale.set(1.06, 1.0, 0.82);
  beltWrap.castShadow = true;
  beltWrap.receiveShadow = true;
  bones.pelvis.add(beltWrap);

  const knotGroup = new THREE.Group();
  knotGroup.position.set(0, 0.048, 0.143);
  bones.pelvis.add(knotGroup);

  const knotCore = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.026, 0.025, 6, 12)),
    beltWrapMat
  );
  knotCore.rotation.z = Math.PI * 0.5;
  knotCore.scale.set(1.0, 1.06, 0.78);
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
  /*  4. FLUSH KOREAN V-NECK CROSSOVER LAPELS & KYORUGI QUILTED PSS HOGU    */
  /* ---------------------------------------------------------------------- */

  const vNeckSkin = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.058, 0.148, 10)),
    skinMat
  );
  vNeckSkin.rotation.x = Math.PI;
  vNeckSkin.scale.set(1.0, 1.0, 0.28);
  vNeckSkin.position.set(0, 0.068, 0.136);
  bones.chest.add(vNeckSkin);

  const lapelGeo = trackGeo(new THREE.CapsuleGeometry(0.0155, 0.180, 6, 12));
  const lapelLeft = new THREE.Mesh(lapelGeo, collarMatLeft);
  lapelLeft.scale.set(1.20, 1.0, 0.42);
  lapelLeft.position.set(0.039, 0.042, 0.146);
  lapelLeft.rotation.z = -0.34;
  lapelLeft.rotation.x = -0.11;
  lapelLeft.castShadow = true;
  bones.chest.add(lapelLeft);

  const lapelRight = new THREE.Mesh(lapelGeo, collarMatRight);
  lapelRight.scale.set(1.20, 1.0, 0.42);
  lapelRight.position.set(-0.039, 0.042, 0.143);
  lapelRight.rotation.z = 0.34;
  lapelRight.rotation.x = -0.11;
  lapelRight.castShadow = true;
  bones.chest.add(lapelRight);

  const backCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.078, 0.015, 10, 22, Math.PI * 1.18)),
    collarMatLeft
  );
  backCollar.rotation.x = Math.PI * 0.52;
  backCollar.rotation.z = Math.PI * 0.91;
  backCollar.position.set(0, 0.120, -0.008);
  bones.chest.add(backCollar);

  if (isKyorugi) {
    const hoguGroup = new THREE.Group();
    hoguGroup.name = 'pss_hogu';
    bones.spineUpper.add(hoguGroup);

    const hoguVestGeo = trackGeo(
      latheFromProfile(
        [
          [0.186, -0.175],
          [0.198, -0.105],
          [0.208, -0.015],
          [0.214, 0.095],
          [0.210, 0.188],
          [0.194, 0.238],
        ],
        30
      )
    );
    const hoguVest = new THREE.Mesh(hoguVestGeo, hoguMat);
    hoguVest.scale.set(1.08, 1.0, 0.82);
    hoguVest.position.set(0, 0.025, 0.008);
    hoguVest.castShadow = true;
    hoguVest.receiveShadow = true;
    hoguGroup.add(hoguVest);

    for (const side of [-1, 1]) {
      const shoulderStrap = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.094, 0.022, 10, 20, Math.PI)),
        hoguSolidMat
      );
      shoulderStrap.rotation.y = Math.PI * 0.5;
      shoulderStrap.position.set(side * 0.152, 0.232, 0.0);
      shoulderStrap.castShadow = true;
      hoguGroup.add(shoulderStrap);

      const strapTrim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.098, 0.007, 8, 18, Math.PI)),
        guardWhiteMat
      );
      strapTrim.rotation.y = Math.PI * 0.5;
      strapTrim.position.set(side * 0.172, 0.232, 0.0);
      hoguGroup.add(strapTrim);
    }

    for (let i = 0; i < 3; i++) {
      const lace = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.007, 0.130, 4, 8)),
        guardWhiteMat
      );
      lace.rotation.z = Math.PI * 0.5;
      lace.position.set(0, -0.06 + i * 0.105, -0.168);
      hoguGroup.add(lace);
    }
  }

  /* ---------------------------------------------------------------------- */
  /*  5. SCULPTED HEAD, FULL LAYERED KOREAN HAIR & EXPRESSIVE KIHAP FACE    */
  /* ---------------------------------------------------------------------- */

  const neckGeo = trackGeo(
    latheFromProfile(
      [
        [0.068, -0.022],
        [0.056, 0.022],
        [0.051, 0.066],
        [0.055, 0.104],
      ],
      22
    )
  );
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.castShadow = true;
  neckMesh.receiveShadow = true;
  bones.neck.add(neckMesh);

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
      34
    )
  );
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.scale.set(0.92, 1.0, 1.05);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  bones.head.add(headMesh);

  const noseBridge = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.0085, 0.028, 6, 10)),
    skinShadeMat
  );
  noseBridge.position.set(0, 0.074, 0.088);
  noseBridge.rotation.x = -0.26;
  bones.head.add(noseBridge);

  const noseTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.010, 10, 8)), skinMat);
  noseTip.scale.set(1.12, 0.86, 0.92);
  noseTip.position.set(0, 0.060, 0.094);
  bones.head.add(noseTip);

  // --- Expressive Facial Rig Nodes (Brows, Eyes, Closed Mouth, Kihap Open Shout Mouth) ---
  const closedMouth = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0038, 0.024, 4, 8)), lipMat);
  closedMouth.rotation.z = Math.PI * 0.5;
  closedMouth.position.set(0, 0.030, 0.083);
  bones.head.add(closedMouth);

  // Articulated Kihap / Effort Open-Mouth Group (visibly opens during Kihap shouts!)
  const openMouthGroup = new THREE.Group();
  openMouthGroup.name = 'expr_open_mouth';
  openMouthGroup.position.set(0, 0.027, 0.082);
  openMouthGroup.visible = false;
  bones.head.add(openMouthGroup);

  const mouthCavity = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.016, 12, 10)), mouthCavityMat);
  mouthCavity.scale.set(1.15, 1.0, 0.42);
  openMouthGroup.add(mouthCavity);

  const upperTeeth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.006, 0.006)), teethMat);
  upperTeeth.position.set(0, 0.007, 0.004);
  openMouthGroup.add(upperTeeth);

  const lowerLipRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.0155, 0.0032, 6, 14)), lipMat);
  lowerLipRim.scale.set(1.15, 0.98, 0.5);
  lowerLipRim.position.set(0, 0, 0.002);
  openMouthGroup.add(lowerLipRim);

  const browNodes: [THREE.Mesh, THREE.Mesh] = [] as unknown as [THREE.Mesh, THREE.Mesh];
  const eyelidNodes: [THREE.Mesh, THREE.Mesh] = [] as unknown as [THREE.Mesh, THREE.Mesh];

  for (const [idx, side] of ([-1, 1] as const).entries()) {
    const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0088, 10, 8)), scleraMat);
    sclera.scale.set(1.38, 0.68, 0.45);
    sclera.position.set(side * 0.027, 0.087, 0.084);
    sclera.rotation.y = side * 0.16;
    bones.head.add(sclera);

    const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0054, 10, 8)), irisMat);
    iris.scale.set(1.0, 0.95, 0.48);
    iris.position.set(side * 0.027, 0.087, 0.087);
    iris.rotation.y = side * 0.16;
    bones.head.add(iris);

    // Subtle upper eyelid contour (flinches/squints during effort/hit!)
    const eyelid = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0028, 0.017, 4, 8)), skinShadeMat);
    eyelid.rotation.z = Math.PI * 0.5;
    eyelid.position.set(side * 0.027, 0.093, 0.087);
    bones.head.add(eyelid);
    eyelidNodes[idx] = eyelid;

    const brow = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0034, 0.024, 4, 8)), browMat);
    brow.rotation.z = Math.PI * 0.5 - side * 0.10;
    brow.position.set(side * 0.028, 0.102, 0.086);
    bones.head.add(brow);
    browNodes[idx] = brow;

    const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.019, 10, 10)), skinShadeMat);
    ear.scale.set(0.42, 1.24, 0.72);
    ear.position.set(side * 0.080, 0.078, -0.006);
    ear.rotation.y = -side * 0.14;
    bones.head.add(ear);
  }

  // --- Full Layered Natural Korean Athletic Hairstyle (Lower Natural Hairline, NOT Swim Cap!) ---
  const hairGroup = new THREE.Group();
  hairGroup.name = 'sculpted_korean_hair';
  bones.head.add(hairGroup);

  // Full voluminous crown dome sitting naturally lower on the skull
  const hairCrown = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.096, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.49)),
    hairMat
  );
  hairCrown.scale.set(0.98, 1.04, 1.10);
  hairCrown.position.set(0, 0.096, -0.008);
  hairCrown.rotation.x = -0.18;
  hairCrown.castShadow = true;
  hairGroup.add(hairCrown);

  // Full textured occiput & temple layers strictly covering back/sides (phi ∈ [0.85π .. 2.15π], NEVER crossing face!)
  const hairBackSides = new THREE.Mesh(
    trackGeo(
      new THREE.SphereGeometry(
        0.092,
        26,
        16,
        Math.PI * 0.85,
        Math.PI * 1.30,
        Math.PI * 0.24,
        Math.PI * 0.48
      )
    ),
    hairMat
  );
  hairBackSides.scale.set(0.98, 1.03, 1.09);
  hairBackSides.position.set(0, 0.092, -0.010);
  hairBackSides.castShadow = true;
  hairGroup.add(hairBackSides);

  // Natural tapered nape layer hugging back of neck
  const hairNape = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.078, 18, 12, Math.PI * 1.05, Math.PI * 0.90, Math.PI * 0.45, Math.PI * 0.36)),
    hairMat
  );
  hairNape.position.set(0, 0.056, -0.022);
  hairGroup.add(hairNape);

  // Layered Korean athletic side-parted textured bangs / fringe sweeping gracefully over upper forehead
  const fringeLocks: Array<{ pos: Vec3Tuple; rot: Vec3Tuple; r: number; len: number; scaleZ: number; hi?: boolean }> = [
    { pos: [-0.036, 0.132, 0.074], rot: [0.34, -0.28, 0.56], r: 0.018, len: 0.048, scaleZ: 0.56 },
    { pos: [-0.012, 0.138, 0.079], rot: [0.32, -0.08, 0.42], r: 0.020, len: 0.054, scaleZ: 0.55, hi: true },
    { pos: [0.016, 0.136, 0.078], rot: [0.30, 0.12, 0.28], r: 0.019, len: 0.052, scaleZ: 0.54 },
    { pos: [0.042, 0.128, 0.070], rot: [0.28, 0.36, -0.32], r: 0.017, len: 0.046, scaleZ: 0.55, hi: true },
    // Crown volume sweep lock
    { pos: [-0.008, 0.168, 0.044], rot: [0.85, -0.12, 0.35], r: 0.026, len: 0.064, scaleZ: 0.58, hi: true },
  ];
  for (const lock of fringeLocks) {
    const m = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(lock.r, lock.len, 6, 12)),
      lock.hi ? hairHighlightMat : hairMat
    );
    m.position.set(lock.pos[0], lock.pos[1], lock.pos[2]);
    m.rotation.set(lock.rot[0], lock.rot[1], lock.rot[2]);
    m.scale.set(0.95, 1.0, lock.scaleZ);
    m.castShadow = true;
    hairGroup.add(m);
  }

  // Full sculpted temple & sideburn locks framing face cleanly in front of ears
  for (const side of [-1, 1]) {
    const templeSweep = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.016, 0.044, 6, 10)),
      hairMat
    );
    templeSweep.scale.set(0.62, 1.0, 0.96);
    templeSweep.position.set(side * 0.077, 0.106, 0.022);
    templeSweep.rotation.x = 0.16;
    hairGroup.add(templeSweep);

    const sideburnTip = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.009, 0.028, 4, 8)),
      hairMat
    );
    sideburnTip.scale.set(0.55, 1.0, 0.85);
    sideburnTip.position.set(side * 0.077, 0.076, 0.016);
    hairGroup.add(sideburnTip);
  }

  // Kyorugi Sculpted Vented Olympic Headgear
  if (isKyorugi) {
    const helmetGroup = new THREE.Group();
    helmetGroup.name = 'pss_headgear';
    bones.head.add(helmetGroup);

    const helmetCrown = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.114, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      headgearMat
    );
    helmetCrown.scale.set(1.01, 1.04, 1.12);
    helmetCrown.position.set(0, 0.100, -0.010);
    helmetCrown.rotation.x = -0.22;
    helmetCrown.castShadow = true;
    helmetCrown.receiveShadow = true;
    helmetGroup.add(helmetCrown);

    const helmetBackWrap = new THREE.Mesh(
      trackGeo(
        new THREE.SphereGeometry(
          0.112,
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
    helmetBackWrap.scale.set(1.01, 1.02, 1.11);
    helmetBackWrap.position.set(0, 0.092, -0.012);
    helmetBackWrap.castShadow = true;
    helmetGroup.add(helmetBackWrap);

    const browBumper = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.092, 0.022, 10, 20, Math.PI * 0.84)),
      headgearMat
    );
    browBumper.rotation.x = Math.PI * 0.52;
    browBumper.rotation.z = Math.PI * 0.08;
    browBumper.position.set(0, 0.126, 0.018);
    browBumper.castShadow = true;
    helmetGroup.add(browBumper);

    for (const side of [-1, 1]) {
      const vent = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.008, 0.044, 4, 8)),
        darkTrimMat
      );
      vent.rotation.x = Math.PI * 0.48;
      vent.position.set(side * 0.036, 0.207, -0.008);
      helmetGroup.add(vent);

      const earCup = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.026, 16)),
        headgearMat
      );
      earCup.rotation.z = Math.PI * 0.5;
      earCup.position.set(side * 0.106, 0.076, -0.006);
      earCup.castShadow = true;
      helmetGroup.add(earCup);

      const earVent = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.029, 12)),
        darkTrimMat
      );
      earVent.rotation.z = Math.PI * 0.5;
      earVent.position.set(side * 0.107, 0.076, -0.006);
      helmetGroup.add(earVent);

      const cheekGuard = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.021, 0.052, 6, 10)),
        headgearMat
      );
      cheekGuard.position.set(side * 0.088, 0.052, 0.048);
      cheekGuard.rotation.x = 0.24;
      cheekGuard.rotation.z = side * 0.18;
      helmetGroup.add(cheekGuard);
    }

    const chinStrap = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.076, 0.0085, 6, 18, Math.PI)),
      darkTrimMat
    );
    chinStrap.rotation.x = Math.PI * 0.80;
    chinStrap.position.set(0, 0.018, 0.012);
    helmetGroup.add(chinStrap);
  }

  /* ---------------------------------------------------------------------- */
  /*  6. ARTICULATED HANDS, FOREFOOT-ROLL ANATOMICAL FEET & KYORUGI GUARDS  */
  /* ---------------------------------------------------------------------- */

  const handL = buildArticulatedHand('left', skinMat, skinShadeMat, isKyorugi, guardWhiteMat, darkTrimMat, geometries);
  bones.wristL.add(handL.group);
  const handR = buildArticulatedHand('right', skinMat, skinShadeMat, isKyorugi, guardWhiteMat, darkTrimMat, geometries);
  bones.wristR.add(handR.group);

  if (isKyorugi) {
    for (const side of ['left', 'right'] as const) {
      const sgn = side === 'left' ? 1 : -1;
      const elb = side === 'left' ? bones.elbowL : bones.elbowR;
      const kn = side === 'left' ? bones.kneeL : bones.kneeR;

      const fGuard = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.043, 0.145, 8, 14)),
        guardWhiteMat
      );
      fGuard.scale.set(0.94, 1.0, 0.76);
      fGuard.position.set(sgn * 0.008, -M.FOREARM_LEN * 0.56, -0.018);
      fGuard.castShadow = true;
      elb.add(fGuard);

      for (const yOff of [-0.088, -0.195]) {
        const strap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.043, 0.041, 0.018, 14)),
          darkTrimMat
        );
        strap.position.set(0, yOff, 0);
        elb.add(strap);
      }

      const shinGuard = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.050, 0.225, 8, 14)),
        guardWhiteMat
      );
      shinGuard.scale.set(0.94, 1.0, 0.72);
      shinGuard.position.set(0, -M.SHIN_LEN * 0.52, 0.052);
      shinGuard.castShadow = true;
      kn.add(shinGuard);

      for (const yOff of [-0.11, -0.29]) {
        const sStrap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.076, 0.074, 0.020, 14)),
          darkTrimMat
        );
        sStrap.position.set(0, yOff, 0.004);
        kn.add(sStrap);
      }
    }
  }

  // Anatomical Contoured Bare Feet / PSS Foot Socks mounted on ankle & toe bones for genuine forefoot roll!
  for (const side of ['left', 'right'] as const) {
    const sgn = side === 'left' ? 1 : -1;
    const ankle = side === 'left' ? bones.ankleL : bones.ankleR;
    const toe = side === 'left' ? bones.toeL : bones.toeR;

    const footMat = isKyorugi ? guardWhiteMat : skinMat;
    const footSoleMat = isKyorugi ? darkTrimMat : skinShadeMat;

    const heelDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 14, 12)), footMat);
    heelDome.scale.set(0.92, 0.90, 1.18);
    heelDome.position.set(0, -0.036, -0.022);
    heelDome.castShadow = true;
    heelDome.receiveShadow = true;
    ankle.add(heelDome);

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

    const ankleBone = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.039, 12, 10)),
      isKyorugi ? darkTrimMat : skinShadeMat
    );
    ankleBone.scale.set(1.04, 0.72, 0.88);
    ankleBone.position.set(0, -0.008, 0);
    ankle.add(ankleBone);

    const solePad = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.036, 0.115, 6, 12)),
      footSoleMat
    );
    solePad.rotation.x = Math.PI * 0.5;
    solePad.scale.set(1.06, 1.0, 0.24);
    solePad.position.set(0, -M.ANKLE_HEIGHT + 0.009, 0.045);
    solePad.receiveShadow = true;
    ankle.add(solePad);

    if (isKyorugi) {
      const ankleNeoprene = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.044, 0.048, 0.088, 14)),
        darkTrimMat
      );
      ankleNeoprene.position.set(0, 0.012, 0);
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

    const ballPad = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 14, 10)), footMat);
    ballPad.scale.set(1.14, 0.44, 0.96);
    ballPad.position.set(0, -0.006, 0.016);
    ballPad.castShadow = true;
    ballPad.receiveShadow = true;
    toe.add(ballPad);

    const toeSpecs: Array<[number, number, number]> = [
      [-sgn * 0.024, 0.048, 0.0125],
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
  }

  /* ---------------------------------------------------------------------- */
  /*  7. SECONDARY CLOTH / BELT PHYSICS, FACIAL EXPRESSIONS & HIT-FLASH     */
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

  let activeExpression: FacialExpression = 'focused';
  let targetExprIntensity = 0;
  let currentExprIntensity = 0;

  const updateFacialRig = () => {
    const k = clamp(currentExprIntensity, 0, 1);
    const browL = browNodes[1]; // side +1 (athlete left)
    const browR = browNodes[0]; // side -1 (athlete right)
    const lidL = eyelidNodes[1];
    const lidR = eyelidNodes[0];

    if (activeExpression === 'kihap' && k > 0.05) {
      // Fierce martial shout: mouth visibly open wide + intense angled brows!
      closedMouth.visible = false;
      openMouthGroup.visible = true;
      openMouthGroup.scale.set(0.75 + 0.42 * k, 0.45 + 0.85 * k, 1.0);
      browL.rotation.z = Math.PI * 0.5 - 0.10 - 0.24 * k;
      browR.rotation.z = Math.PI * 0.5 + 0.10 + 0.24 * k;
      browL.position.y = 0.102 - 0.005 * k;
      browR.position.y = 0.102 - 0.005 * k;
      lidL.position.y = 0.093 - 0.002 * k;
      lidR.position.y = 0.093 - 0.002 * k;
    } else if (activeExpression === 'effort' && k > 0.05) {
      // Clenched athletic determination: tense slit mouth + furrowed brows
      closedMouth.visible = false;
      openMouthGroup.visible = true;
      openMouthGroup.scale.set(0.88 + 0.20 * k, 0.22 + 0.26 * k, 1.0);
      browL.rotation.z = Math.PI * 0.5 - 0.10 - 0.18 * k;
      browR.rotation.z = Math.PI * 0.5 + 0.10 + 0.18 * k;
      browL.position.y = 0.102 - 0.004 * k;
      browR.position.y = 0.102 - 0.004 * k;
      lidL.position.y = 0.093 - 0.0025 * k;
      lidR.position.y = 0.093 - 0.0025 * k;
    } else if (activeExpression === 'hit' && k > 0.05) {
      // Impact recoil flinch: wincing tight eyelids + grimace mouth!
      closedMouth.visible = false;
      openMouthGroup.visible = true;
      openMouthGroup.scale.set(0.95 + 0.25 * k, 0.35 + 0.35 * k, 1.0);
      browL.rotation.z = Math.PI * 0.5 - 0.10 + 0.22 * k;
      browR.rotation.z = Math.PI * 0.5 + 0.10 - 0.18 * k;
      browL.position.y = 0.102 - 0.005 * k;
      browR.position.y = 0.102 - 0.005 * k;
      lidL.position.y = 0.093 - 0.005 * k;
      lidR.position.y = 0.093 - 0.005 * k;
    } else {
      // Calm composed Kukkiwon focus
      closedMouth.visible = true;
      openMouthGroup.visible = false;
      browL.rotation.z = Math.PI * 0.5 - 0.10;
      browR.rotation.z = Math.PI * 0.5 + 0.10;
      browL.position.y = 0.102;
      browR.position.y = 0.102;
      lidL.position.y = 0.093;
      lidR.position.y = 0.093;
    }
  };

  const setExpression = (expr: FacialExpression, intensity = 1.0) => {
    activeExpression = expr;
    targetExprIntensity = expr === 'focused' ? 0 : clamp(intensity, 0, 1);
    currentExprIntensity = targetExprIntensity;
    updateFacialRig();
  };

  const applyEuler = (node: THREE.Object3D | undefined, rot: Vec3Tuple) => {
    if (!node) return;
    node.rotation.set(rot[0], rot[1], rot[2]);
  };

  const applyPose = (pose: HumanoidPose3D, dt = 1 / 60) => {
    const safeDt = clamp(Number.isFinite(dt) && dt > 0 ? dt : 1 / 60, 0.001, 0.08);

    // 1. Apply exact 24 anatomical THREE.Bone transforms
    bones.pelvis.position.set(pose.pelvisPos[0], pose.pelvisPos[1], pose.pelvisPos[2]);
    applyEuler(bones.pelvis, pose.pelvisRot);

    applyEuler(bones.spineLower, pose.spineLower);
    applyEuler(bones.spineUpper, pose.spineUpper);
    applyEuler(bones.chest, pose.chest);
    applyEuler(bones.neck, pose.neck);
    applyEuler(bones.head, pose.head);

    applyEuler(bones.clavicleL, pose.clavicleL);
    applyEuler(bones.clavicleR, pose.clavicleR);
    applyEuler(bones.shoulderL, pose.shoulderL);
    applyEuler(bones.shoulderR, pose.shoulderR);
    applyEuler(bones.elbowL, pose.elbowL);
    applyEuler(bones.elbowR, pose.elbowR);
    applyEuler(bones.wristL, pose.wristL);
    applyEuler(bones.wristR, pose.wristR);

    handL.setHandPose(pose.handPoseL);
    handR.setHandPose(pose.handPoseR);

    applyEuler(bones.hipL, pose.hipL);
    applyEuler(bones.hipR, pose.hipR);
    applyEuler(bones.kneeL, pose.kneeL);
    applyEuler(bones.kneeR, pose.kneeR);
    applyEuler(bones.ankleL, pose.ankleL);
    applyEuler(bones.ankleR, pose.ankleR);
    applyEuler(bones.toeL, pose.toeL);
    applyEuler(bones.toeR, pose.toeR);

    // 2. Simulate secondary spring-damped belt tail & Dobok skirt-hem cloth motion!
    let angularVelYaw = 0;
    let linearVelZ = 0;
    let linearVelY = 0;
    if (hasPrevFrame) {
      let dYaw = pose.pelvisRot[1] - prevPelvisYaw;
      if (dYaw > Math.PI) dYaw -= Math.PI * 2;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      angularVelYaw = clamp(dYaw / safeDt, -14, 14);
      linearVelZ = clamp((pose.pelvisPos[2] - prevPelvisPos[2]) / safeDt, -8, 8);
      linearVelY = clamp((pose.pelvisPos[1] - prevPelvisPos[1]) / safeDt, -6, 6);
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

    const lagAlpha = 1 - Math.exp(-10 * safeDt);
    beltSim.lagX += (beltSim.swayX - beltSim.lagX) * lagAlpha;
    beltSim.lagZ += (beltSim.swayZ - beltSim.lagZ) * lagAlpha;

    // Subtle organic Dobok lower skirt flare reacting to hip kicks & vertical hops!
    const forwardLegLift = Math.max(0, -pose.hipL[0], -pose.hipR[0]);
    const backLegLift = Math.max(0, pose.hipL[0], pose.hipR[0]);
    bones.skirtFront.rotation.set(
      clamp(-forwardLegLift * 0.34 - linearVelY * 0.04, -0.58, 0.24),
      0,
      clamp(beltSim.swayZ * 0.16, -0.22, 0.22)
    );
    bones.skirtBack.rotation.set(
      clamp(backLegLift * 0.30 + linearVelY * 0.04, -0.24, 0.52),
      0,
      clamp(beltSim.swayZ * 0.16, -0.22, 0.22)
    );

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

    // 3. Smooth facial expression interpolation
    if (Math.abs(currentExprIntensity - targetExprIntensity) > 0.005) {
      const exprAlpha = 1 - Math.exp(-14 * safeDt);
      currentExprIntensity += (targetExprIntensity - currentExprIntensity) * exprAlpha;
      updateFacialRig();
    }

    // 4. Decay Olympic PSS Hogu & Headgear hit-flash glow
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
    skeleton.dispose();
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const fn of disposables) fn();
    if (beltWrapTex) beltWrapTex.dispose();
    if (beltTailTex) beltTailTex.dispose();
  };

  return {
    root,
    mode: config.mode,
    isSkinned: true,
    skeleton,
    applyPose,
    setBelt,
    setExpression,
    triggerHitFlash,
    getJointWorldPosition,
    dispose,
  };
}
