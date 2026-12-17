import * as THREE from 'three';
import { clamp } from './poseMath';
import { HUMAN_RIG_METRICS, type JointName, type Vec3Tuple } from './types';

/* -------------------------------------------------------------------------- */
/*  Canonical 26-Bone Hierarchical Skeleton (24 Anatomical + 2 Skirt Cloth)   */
/* -------------------------------------------------------------------------- */

export const BONE_INDEX = {
  pelvis: 0,
  spineLower: 1,
  spineUpper: 2,
  chest: 3,
  neck: 4,
  head: 5,
  clavicleL: 6,
  shoulderL: 7,
  elbowL: 8,
  wristL: 9,
  clavicleR: 10,
  shoulderR: 11,
  elbowR: 12,
  wristR: 13,
  hipL: 14,
  kneeL: 15,
  ankleL: 16,
  toeL: 17,
  hipR: 18,
  kneeR: 19,
  ankleR: 20,
  toeR: 21,
  skirtFront: 22,
  skirtBack: 23,
} as const;

export type SkeletonBoneKey = keyof typeof BONE_INDEX;

export interface SkinnedDobokRigData {
  root: THREE.Group;
  skeleton: THREE.Skeleton;
  bones: Record<SkeletonBoneKey, THREE.Bone>;
  jointNodes: Partial<Record<JointName, THREE.Object3D>>;
  skinnedMeshes: THREE.SkinnedMesh[];
  geometries: THREE.BufferGeometry[];
}

/* -------------------------------------------------------------------------- */
/*  Clean Non-Intersecting A-Pose Bind Constants                              */
/* -------------------------------------------------------------------------- */

// Arms abducted 26° outward & hips 5° parted in bind pose so sleeves & thighs
// never intersect torso/crotch during geometry generation. Three.js LBS
// boneInverses cleanly map any target pose from this A-pose with zero seams!
const BIND_SHOULDER_ABDUCT = 0.46; // rad (~26.4°)
const BIND_HIP_ABDUCT = 0.09; // rad (~5.2°)

/* -------------------------------------------------------------------------- */
/*  Continuous Manifold Tube / Loft Builder with Smooth 4-Bone Skin Weights   */
/* -------------------------------------------------------------------------- */

interface RingSection {
  /** World-space ring center in bind pose */
  center: THREE.Vector3;
  /** Orthonormal frame: right (+X-like), forward (+Z-like) */
  axisX: THREE.Vector3;
  axisZ: THREE.Vector3;
  /** Semi-axes (rx along axisX, rz along axisZ) */
  rx: number;
  rz: number;
  /** Vertical UV coordinate */
  v: number;
  /** 4-bone skinning influences (auto-normalized to sum strictly to 1.0) */
  influences: Array<[number, number]>;
  /** Optional subtle radial shaping fn(theta) -> multiplier for organic pleats/vents */
  shapeFn?: (theta: number) => number;
}

interface MeshAccumulator {
  positions: number[];
  uvs: number[];
  skinIndices: number[];
  skinWeights: number[];
  indices: number[];
}

function createAccumulator(): MeshAccumulator {
  return {
    positions: [],
    uvs: [],
    skinIndices: [],
    skinWeights: [],
    indices: [],
  };
}

function packNormalizedInfluences(
  influences: Array<[number, number]>
): { idx: [number, number, number, number]; w: [number, number, number, number] } {
  const merged = new Map<number, number>();
  for (const [b, weight] of influences) {
    if (weight <= 1e-6) continue;
    merged.set(b, (merged.get(b) ?? 0) + weight);
  }

  const sorted = [...merged.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  if (sorted.length === 0) {
    return { idx: [0, 0, 0, 0], w: [1, 0, 0, 0] };
  }

  let sum = 0;
  for (const [, wt] of sorted) sum += wt;
  if (sum <= 1e-8) {
    return { idx: [sorted[0][0], 0, 0, 0], w: [1, 0, 0, 0] };
  }

  const idx: [number, number, number, number] = [0, 0, 0, 0];
  const w: [number, number, number, number] = [0, 0, 0, 0];
  let running = 0;
  for (let i = 0; i < sorted.length; i++) {
    idx[i] = sorted[i][0];
    if (i === sorted.length - 1) {
      w[i] = Math.max(0, 1 - running);
    } else {
      const norm = sorted[i][1] / sum;
      w[i] = norm;
      running += norm;
    }
  }
  return { idx, w };
}

/**
 * Appends a smooth watertight skinned loft tube into `acc`, optionally capping ends.
 * Every vertex is assigned smooth, strictly normalized 4-bone LBS skin weights.
 */
function appendSkinnedLoft(
  acc: MeshAccumulator,
  rings: RingSection[],
  radialSegments: number,
  options: {
    capStart?: boolean;
    capEnd?: boolean;
    invertWinding?: boolean;
    perVertexWeightFn?: (ringIdx: number, theta: number, base: Array<[number, number]>) => Array<[number, number]>;
  } = {}
): void {
  if (rings.length < 2) return;
  const cols = radialSegments + 1;
  const baseVertex = acc.positions.length / 3;

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    for (let s = 0; s <= radialSegments; s++) {
      const u = s / radialSegments;
      const theta = u * Math.PI * 2;
      const shape = ring.shapeFn ? ring.shapeFn(theta) : 1.0;
      const cx = Math.cos(theta) * ring.rx * shape;
      const cz = Math.sin(theta) * ring.rz * shape;

      const px = ring.center.x + ring.axisX.x * cx + ring.axisZ.x * cz;
      const py = ring.center.y + ring.axisX.y * cx + ring.axisZ.y * cz;
      const pz = ring.center.z + ring.axisX.z * cx + ring.axisZ.z * cz;

      acc.positions.push(px, py, pz);
      acc.uvs.push(u, ring.v);

      const rawInf = options.perVertexWeightFn
        ? options.perVertexWeightFn(r, theta, ring.influences)
        : ring.influences;
      const packed = packNormalizedInfluences(rawInf);
      acc.skinIndices.push(packed.idx[0], packed.idx[1], packed.idx[2], packed.idx[3]);
      acc.skinWeights.push(packed.w[0], packed.w[1], packed.w[2], packed.w[3]);
    }
  }

  // Mathematically determine outward winding via (axisX x axisZ) · ringProgression:
  // At theta=0, dTheta points along +axisZ and dRing points along (rings[1]-rings[0]).
  // Normal of (a,b,c) is dTheta x dRing = axisZ x dRing.
  // Outward normal at theta=0 MUST point along +axisX -> dot(axisZ x dRing, axisX) > 0,
  // which equals dot(axisX x axisZ, dRing) > 0!
  const dRing0 = rings[1].center.clone().sub(rings[0].center);
  const frameCross = new THREE.Vector3().crossVectors(rings[0].axisX, rings[0].axisZ);
  const autoInvert = frameCross.dot(dRing0) < 0;
  const flipWinding = options.invertWinding !== undefined ? options.invertWinding : autoInvert;

  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < radialSegments; s++) {
      const a = baseVertex + r * cols + s;
      const b = a + 1;
      const c = baseVertex + (r + 1) * cols + s;
      const d = c + 1;
      if (flipWinding) {
        acc.indices.push(a, c, b, b, c, d);
      } else {
        acc.indices.push(a, b, c, b, d, c);
      }
    }
  }

  // Optional smooth end caps so cuffs/necks never expose hollow interior polygons
  const pushCap = (ringIdx: number, isEnd: boolean) => {
    const ring = rings[ringIdx];
    const centerIdx = acc.positions.length / 3;
    acc.positions.push(ring.center.x, ring.center.y, ring.center.z);
    acc.uvs.push(0.5, ring.v);
    const packed = packNormalizedInfluences(ring.influences);
    acc.skinIndices.push(packed.idx[0], packed.idx[1], packed.idx[2], packed.idx[3]);
    acc.skinWeights.push(packed.w[0], packed.w[1], packed.w[2], packed.w[3]);

    // End cap outward normal aligns with +dRing; start cap aligns with -dRing
    const wantReverse = isEnd ? flipWinding : !flipWinding;
    const ringBase = baseVertex + ringIdx * cols;
    for (let s = 0; s < radialSegments; s++) {
      const v0 = ringBase + s;
      const v1 = ringBase + s + 1;
      if (wantReverse) {
        acc.indices.push(centerIdx, v1, v0);
      } else {
        acc.indices.push(centerIdx, v0, v1);
      }
    }
  };

  if (options.capStart) pushCap(0, false);
  if (options.capEnd) pushCap(rings.length - 1, true);
}

function finalizeSkinnedGeometry(acc: MeshAccumulator): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(acc.positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(acc.skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(acc.skinWeights, 4));
  geo.setIndex(acc.indices);
  geo.computeVertexNormals();
  return geo;
}

/* -------------------------------------------------------------------------- */
/*  Smooth Bone Chain Frame Sampler (Evaluated in Bind Pose)                  */
/* -------------------------------------------------------------------------- */

function getBoneWorldPos(bone: THREE.Object3D): THREE.Vector3 {
  return new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld);
}

function buildOrthogonalFrame(tangent: THREE.Vector3, forwardHint: THREE.Vector3): {
  axisX: THREE.Vector3;
  axisZ: THREE.Vector3;
} {
  const t = tangent.clone().normalize();
  const axisX = new THREE.Vector3().crossVectors(forwardHint, t);
  if (axisX.lengthSq() < 1e-4) {
    axisX.set(1, 0, 0);
  } else {
    axisX.normalize();
  }
  const axisZ = new THREE.Vector3().crossVectors(t, axisX).normalize();
  return { axisX, axisZ };
}

/* -------------------------------------------------------------------------- */
/*  Main Builder: True 24+ Bone Skeleton + Continuous SkinnedMesh Dobok       */
/* -------------------------------------------------------------------------- */

export function buildSkinnedDobokSkeletonAndMeshes(options: {
  name: string;
  dobokMat: THREE.Material;
  dobokTrouserMat: THREE.Material;
  skinMat: THREE.Material;
  isKyorugi: boolean;
  darkAnkleMat?: THREE.Material;
}): SkinnedDobokRigData {
  const M = HUMAN_RIG_METRICS;
  const root = new THREE.Group();
  root.name = options.name;

  const jointNodes: Partial<Record<JointName, THREE.Object3D>> = {};
  const orderedBones: THREE.Bone[] = new Array(24);

  const makeBone = (
    key: SkeletonBoneKey,
    order: THREE.EulerOrder,
    pos: Vec3Tuple,
    registerJoint?: JointName
  ): THREE.Bone => {
    const b = new THREE.Bone();
    b.name = `bone_${key}`;
    b.rotation.order = order;
    b.position.set(pos[0], pos[1], pos[2]);
    orderedBones[BONE_INDEX[key]] = b;
    if (registerJoint) {
      jointNodes[registerJoint] = b;
    }
    return b;
  };

  // --- 1. Build Exact 24+ Anatomical THREE.Bone Hierarchy ---
  const pelvis = makeBone('pelvis', 'YXZ', [0, M.PELVIS_STAND_Y, 0], 'pelvis');
  root.add(pelvis);

  const spineLower = makeBone('spineLower', 'YXZ', [0, M.SPINE_LOWER_Y, 0], 'spineLower');
  pelvis.add(spineLower);

  const spineUpper = makeBone('spineUpper', 'YXZ', [0, M.SPINE_UPPER_Y, 0], 'spineUpper');
  spineLower.add(spineUpper);

  const hoguCenter = new THREE.Group();
  hoguCenter.name = 'marker_hoguCenter';
  hoguCenter.position.set(0, 0.08, 0.12);
  spineUpper.add(hoguCenter);
  jointNodes.hoguCenter = hoguCenter;

  const chest = makeBone('chest', 'YXZ', [0, M.CHEST_Y, 0], 'chest');
  spineUpper.add(chest);

  const neck = makeBone('neck', 'YXZ', [0, M.NECK_Y, 0], 'neck');
  chest.add(neck);

  const head = makeBone('head', 'YXZ', [0, M.HEAD_Y, 0], 'head');
  neck.add(head);

  const headTop = new THREE.Group();
  headTop.name = 'marker_headTop';
  headTop.position.set(0, M.HEAD_CROWN_Y, 0);
  head.add(headTop);
  jointNodes.headTop = headTop;

  // Arms
  const clavicleL = makeBone('clavicleL', 'YXZ', [M.CLAVICLE_OFFSET_X, M.CLAVICLE_OFFSET_Y, 0], 'clavicleL');
  chest.add(clavicleL);
  const shoulderL = makeBone('shoulderL', 'YXZ', [M.SHOULDER_OFFSET_X, M.SHOULDER_OFFSET_Y, 0], 'shoulderL');
  clavicleL.add(shoulderL);
  const elbowL = makeBone('elbowL', 'XYZ', [0, -M.UPPER_ARM_LEN, 0], 'elbowL');
  shoulderL.add(elbowL);
  const wristL = makeBone('wristL', 'XYZ', [0, -M.FOREARM_LEN, 0], 'wristL');
  elbowL.add(wristL);
  const handTipL = new THREE.Group();
  handTipL.name = 'marker_handTipL';
  handTipL.position.set(0, -M.HAND_TIP_LEN, 0);
  wristL.add(handTipL);
  jointNodes.handTipL = handTipL;

  const clavicleR = makeBone('clavicleR', 'YXZ', [-M.CLAVICLE_OFFSET_X, M.CLAVICLE_OFFSET_Y, 0], 'clavicleR');
  chest.add(clavicleR);
  const shoulderR = makeBone('shoulderR', 'YXZ', [-M.SHOULDER_OFFSET_X, M.SHOULDER_OFFSET_Y, 0], 'shoulderR');
  clavicleR.add(shoulderR);
  const elbowR = makeBone('elbowR', 'XYZ', [0, -M.UPPER_ARM_LEN, 0], 'elbowR');
  shoulderR.add(elbowR);
  const wristR = makeBone('wristR', 'XYZ', [0, -M.FOREARM_LEN, 0], 'wristR');
  elbowR.add(wristR);
  const handTipR = new THREE.Group();
  handTipR.name = 'marker_handTipR';
  handTipR.position.set(0, -M.HAND_TIP_LEN, 0);
  wristR.add(handTipR);
  jointNodes.handTipR = handTipR;

  // Legs
  const hipL = makeBone('hipL', 'YXZ', [M.HIP_OFFSET_X, M.HIP_OFFSET_Y, 0], 'hipL');
  pelvis.add(hipL);
  const kneeL = makeBone('kneeL', 'XYZ', [0, -M.THIGH_LEN, 0], 'kneeL');
  hipL.add(kneeL);
  const ankleL = makeBone('ankleL', 'XYZ', [0, -M.SHIN_LEN, 0], 'ankleL');
  kneeL.add(ankleL);
  const heelL = new THREE.Group();
  heelL.position.set(0, -M.ANKLE_HEIGHT, M.HEEL_OFFSET_Z);
  ankleL.add(heelL);
  jointNodes.heelL = heelL;
  const toeL = makeBone('toeL', 'XYZ', [0, M.TOE_OFFSET_Y, M.TOE_OFFSET_Z], 'toeL');
  ankleL.add(toeL);
  const toeTipL = new THREE.Group();
  toeTipL.position.set(0, M.TOE_SOLE_Y, M.TOE_TIP_Z);
  toeL.add(toeTipL);
  jointNodes.toeTipL = toeTipL;

  const hipR = makeBone('hipR', 'YXZ', [-M.HIP_OFFSET_X, M.HIP_OFFSET_Y, 0], 'hipR');
  pelvis.add(hipR);
  const kneeR = makeBone('kneeR', 'XYZ', [0, -M.THIGH_LEN, 0], 'kneeR');
  hipR.add(kneeR);
  const ankleR = makeBone('ankleR', 'XYZ', [0, -M.SHIN_LEN, 0], 'ankleR');
  kneeR.add(ankleR);
  const heelR = new THREE.Group();
  heelR.position.set(0, -M.ANKLE_HEIGHT, M.HEEL_OFFSET_Z);
  ankleR.add(heelR);
  jointNodes.heelR = heelR;
  const toeR = makeBone('toeR', 'XYZ', [0, M.TOE_OFFSET_Y, M.TOE_OFFSET_Z], 'toeR');
  ankleR.add(toeR);
  const toeTipR = new THREE.Group();
  toeTipR.position.set(0, M.TOE_SOLE_Y, M.TOE_TIP_Z);
  toeR.add(toeTipR);
  jointNodes.toeTipR = toeTipR;

  // Dynamic secondary cloth bones for Dobok flared lower tunic hem!
  const skirtFront = makeBone('skirtFront', 'XYZ', [0, -0.02, 0.06]);
  pelvis.add(skirtFront);
  const skirtBack = makeBone('skirtBack', 'XYZ', [0, -0.02, -0.06]);
  pelvis.add(skirtBack);

  const bones: Record<SkeletonBoneKey, THREE.Bone> = {
    pelvis,
    spineLower,
    spineUpper,
    chest,
    neck,
    head,
    clavicleL,
    shoulderL,
    elbowL,
    wristL,
    clavicleR,
    shoulderR,
    elbowR,
    wristR,
    hipL,
    kneeL,
    ankleL,
    toeL,
    hipR,
    kneeR,
    ankleR,
    toeR,
    skirtFront,
    skirtBack,
  };

  // --- 2. Put Skeleton Into Clean A-Pose Bind Pose & Sample Exact World Bone Coordinates ---
  shoulderL.rotation.set(0, 0, BIND_SHOULDER_ABDUCT);
  shoulderR.rotation.set(0, 0, -BIND_SHOULDER_ABDUCT);
  hipL.rotation.set(0, 0, BIND_HIP_ABDUCT);
  hipR.rotation.set(0, 0, -BIND_HIP_ABDUCT);
  root.updateMatrixWorld(true);

  const skeleton = new THREE.Skeleton(orderedBones);

  const pPelvis = getBoneWorldPos(pelvis);
  const pSpineLower = getBoneWorldPos(spineLower);
  const pSpineUpper = getBoneWorldPos(spineUpper);
  const pChest = getBoneWorldPos(chest);
  const pNeck = getBoneWorldPos(neck);

  const pClavL = getBoneWorldPos(clavicleL);
  const pShL = getBoneWorldPos(shoulderL);
  const pElbL = getBoneWorldPos(elbowL);
  const pWrL = getBoneWorldPos(wristL);

  const pClavR = getBoneWorldPos(clavicleR);
  const pShR = getBoneWorldPos(shoulderR);
  const pElbR = getBoneWorldPos(elbowR);
  const pWrR = getBoneWorldPos(wristR);

  const pHipL = getBoneWorldPos(hipL);
  const pKneeL = getBoneWorldPos(kneeL);
  const pAnkL = getBoneWorldPos(ankleL);

  const pHipR = getBoneWorldPos(hipR);
  const pKneeR = getBoneWorldPos(kneeR);
  const pAnkR = getBoneWorldPos(ankleR);

  const worldX = new THREE.Vector3(1, 0, 0);
  const worldZ = new THREE.Vector3(0, 0, 1);

  /* ---------------------------------------------------------------------- */
  /*  3. CONTINUOUS SKINNED DOBOK JACKET + SEAMLESS SLEEVES + FLARED SKIRT  */
  /* ---------------------------------------------------------------------- */

  const jacketAcc = createAccumulator();

  // 3A. Continuous Torso & Flared Skirt Hem (from lower jacket hem y = pelvis - 0.195 up to collar base y = neck + 0.015)
  const torsoProfile: Array<{
    y: number;
    rx: number;
    rz: number;
    zShift: number;
    v: number;
    inf: Array<[number, number]>;
    pleatAmp?: number;
  }> = [
    // Flared lower tunic skirt hem with gentle cloth drape pleats
    { y: pPelvis.y - 0.192, rx: 0.214, rz: 0.168, zShift: 0.004, v: 0.0, inf: [[BONE_INDEX.pelvis, 0.35]], pleatAmp: 0.032 },
    { y: pPelvis.y - 0.132, rx: 0.200, rz: 0.156, zShift: 0.004, v: 0.12, inf: [[BONE_INDEX.pelvis, 0.55]], pleatAmp: 0.024 },
    { y: pPelvis.y - 0.068, rx: 0.184, rz: 0.144, zShift: 0.002, v: 0.24, inf: [[BONE_INDEX.pelvis, 0.78]], pleatAmp: 0.014 },
    // Waist tucked neatly under martial arts belt
    { y: pPelvis.y + 0.008, rx: 0.160, rz: 0.126, zShift: 0.0, v: 0.36, inf: [[BONE_INDEX.pelvis, 0.75], [BONE_INDEX.spineLower, 0.25]] },
    { y: pPelvis.y + 0.065, rx: 0.156, rz: 0.122, zShift: 0.0, v: 0.44, inf: [[BONE_INDEX.pelvis, 0.42], [BONE_INDEX.spineLower, 0.58]] },
    // Athletic mid-torso ribcage expansion
    { y: pSpineLower.y + 0.04, rx: 0.168, rz: 0.128, zShift: 0.003, v: 0.54, inf: [[BONE_INDEX.spineLower, 0.65], [BONE_INDEX.spineUpper, 0.35]] },
    { y: pSpineUpper.y - 0.01, rx: 0.184, rz: 0.136, zShift: 0.006, v: 0.66, inf: [[BONE_INDEX.spineLower, 0.24], [BONE_INDEX.spineUpper, 0.68], [BONE_INDEX.chest, 0.08]] },
    { y: pSpineUpper.y + 0.08, rx: 0.202, rz: 0.142, zShift: 0.008, v: 0.78, inf: [[BONE_INDEX.spineUpper, 0.44], [BONE_INDEX.chest, 0.56]] },
    // Broad athletic pectoral & tailored shoulder yoke
    { y: pChest.y + 0.015, rx: 0.220, rz: 0.144, zShift: 0.005, v: 0.88, inf: [[BONE_INDEX.spineUpper, 0.12], [BONE_INDEX.chest, 0.88]] },
    { y: pChest.y + 0.072, rx: 0.224, rz: 0.132, zShift: 0.0, v: 0.96, inf: [[BONE_INDEX.chest, 0.92], [BONE_INDEX.neck, 0.08]] },
    { y: pChest.y + 0.112, rx: 0.168, rz: 0.104, zShift: -0.004, v: 1.04, inf: [[BONE_INDEX.chest, 0.76], [BONE_INDEX.neck, 0.24]] },
    { y: pNeck.y + 0.006, rx: 0.078, rz: 0.072, zShift: -0.004, v: 1.12, inf: [[BONE_INDEX.chest, 0.42], [BONE_INDEX.neck, 0.58]] },
  ];

  const torsoRings: RingSection[] = torsoProfile.map((p) => ({
    center: new THREE.Vector3(0, p.y, p.zShift),
    axisX: worldX,
    axisZ: worldZ,
    rx: p.rx,
    rz: p.rz,
    v: p.v,
    influences: p.inf,
    shapeFn: p.pleatAmp
      ? (theta: number) => 1 + Math.sin(theta * 6) * p.pleatAmp! + Math.cos(theta * 2) * 0.03
      : undefined,
  }));

  // Per-vertex dynamic weighting on skirt hem (front/back skirt cloth bones + hip follow!)
  // and on upper chest shoulders (subtle smooth pull toward clavicles for seamless arm raising!)
  appendSkinnedLoft(jacketAcc, torsoRings, 32, {
    capStart: false,
    capEnd: true,
    perVertexWeightFn: (ringIdx, theta, base) => {
      const cosT = Math.cos(theta); // +1 = athlete LEFT (+X), -1 = athlete RIGHT (-X)
      const sinT = Math.sin(theta); // +1 = FRONT (+Z), -1 = BACK (-Z)

      // Skirt hem rings (0, 1, 2): distribute smoothly to skirtFront/skirtBack + subtle thigh lift!
      if (ringIdx <= 2) {
        const skirtFactor = ringIdx === 0 ? 0.65 : ringIdx === 1 ? 0.45 : 0.22;
        const pelvisW = 1 - skirtFactor;
        const isFront = sinT >= 0;
        const skirtBone = isFront ? BONE_INDEX.skirtFront : BONE_INDEX.skirtBack;
        const legBone = cosT >= 0 ? BONE_INDEX.hipL : BONE_INDEX.hipR;
        const legFollow = skirtFactor * 0.28 * Math.abs(cosT);
        return [
          [BONE_INDEX.pelvis, pelvisW],
          [skirtBone, skirtFactor - legFollow],
          [legBone, legFollow],
        ];
      }

      // Upper chest shoulder rings (8, 9, 10): smoothly blend outer vertices toward clavicle & shoulder!
      if (ringIdx >= 8 && ringIdx <= 10) {
        const sideFactor = clamp((Math.abs(cosT) - 0.45) / 0.55, 0, 1);
        if (sideFactor > 0.02) {
          const clavBone = cosT >= 0 ? BONE_INDEX.clavicleL : BONE_INDEX.clavicleR;
          const shBone = cosT >= 0 ? BONE_INDEX.shoulderL : BONE_INDEX.shoulderR;
          const pull = sideFactor * (ringIdx === 9 ? 0.46 : 0.26);
          return [
            ...base.map(([b, w]): [number, number] => [b, w * (1 - pull)]),
            [clavBone, pull * 0.68],
            [shBone, pull * 0.32],
          ];
        }
      }
      return base;
    },
  });

  // 3B. Continuous Seamless Tailored Sleeves (rooted deeply inside chest/clavicle yoke -> smooth shoulder blend -> elbow blend -> flared 3/4 cuff!)
  const buildSkinnedSleeve = (side: 'left' | 'right') => {
    const sgn = side === 'left' ? 1 : -1;
    const pClav = side === 'left' ? pClavL : pClavR;
    const pSh = side === 'left' ? pShL : pShR;
    const pElb = side === 'left' ? pElbL : pElbR;
    const pWr = side === 'left' ? pWrL : pWrR;

    const bClav = side === 'left' ? BONE_INDEX.clavicleL : BONE_INDEX.clavicleR;
    const bSh = side === 'left' ? BONE_INDEX.shoulderL : BONE_INDEX.shoulderR;
    const bElb = side === 'left' ? BONE_INDEX.elbowL : BONE_INDEX.elbowR;

    // 13 rings along a smooth Catmull-Rom curve from inner shoulder yoke -> shoulder -> elbow -> 3/4 forearm cuff!
    const rootAnchor = new THREE.Vector3(sgn * 0.135, pClav.y - 0.008, 0.002);
    const deltoidShoulder = pSh.clone().add(new THREE.Vector3(-sgn * 0.008, 0.012, 0));
    const midBicep = pSh.clone().lerp(pElb, 0.5);
    const cuffEnd = pElb.clone().lerp(pWr, 0.58);

    const sleeveCurve = new THREE.CatmullRomCurve3([
      rootAnchor,
      deltoidShoulder,
      midBicep,
      pElb.clone(),
      cuffEnd,
    ]);

    const sleeveSteps: Array<{
      u: number;
      rx: number;
      rz: number;
      inf: Array<[number, number]>;
    }> = [
      // Rooted seamlessly inside torso chest/clavicle (eliminates all shoulder gap/ball seams!)
      { u: 0.00, rx: 0.098, rz: 0.108, inf: [[BONE_INDEX.chest, 0.68], [bClav, 0.28], [bSh, 0.04]] },
      { u: 0.10, rx: 0.092, rz: 0.098, inf: [[BONE_INDEX.chest, 0.36], [bClav, 0.44], [bSh, 0.20]] },
      { u: 0.22, rx: 0.082, rz: 0.086, inf: [[BONE_INDEX.chest, 0.12], [bClav, 0.36], [bSh, 0.52]] },
      { u: 0.34, rx: 0.074, rz: 0.076, inf: [[bClav, 0.12], [bSh, 0.88]] },
      { u: 0.48, rx: 0.070, rz: 0.072, inf: [[bSh, 0.96], [bElb, 0.04]] },
      // Generous smooth elbow blend zone (zero detached elbow sphere!)
      { u: 0.62, rx: 0.068, rz: 0.070, inf: [[bSh, 0.74], [bElb, 0.26]] },
      { u: 0.72, rx: 0.067, rz: 0.068, inf: [[bSh, 0.46], [bElb, 0.54]] },
      { u: 0.80, rx: 0.068, rz: 0.068, inf: [[bSh, 0.18], [bElb, 0.82]] },
      // Authentic slightly flared Korean Dobok 3/4 sleeve cuff
      { u: 0.92, rx: 0.072, rz: 0.072, inf: [[bElb, 1.0]] },
      { u: 1.00, rx: 0.074, rz: 0.074, inf: [[bElb, 1.0]] },
      // Inner rolled cuff return rim so sleeve opening looks thick & tailored (not paper thin!)
      { u: 0.985, rx: 0.056, rz: 0.056, inf: [[bElb, 1.0]] },
    ];

    const rings: RingSection[] = sleeveSteps.map((st, idx) => {
      const center = sleeveCurve.getPoint(st.u);
      const tangent = sleeveCurve.getTangent(st.u);
      const { axisX, axisZ } = buildOrthogonalFrame(tangent, worldZ);
      return {
        center,
        axisX,
        axisZ,
        rx: st.rx,
        rz: st.rz,
        v: idx * 0.14,
        influences: st.inf,
      };
    });

    appendSkinnedLoft(jacketAcc, rings, 22, {
      capStart: true,
      capEnd: true,
    });
  };

  buildSkinnedSleeve('left');
  buildSkinnedSleeve('right');

  const jacketGeo = finalizeSkinnedGeometry(jacketAcc);
  const jacketMesh = new THREE.SkinnedMesh(jacketGeo, options.dobokMat);
  jacketMesh.name = 'skinned_dobok_jacket';
  jacketMesh.castShadow = true;
  jacketMesh.receiveShadow = true;
  jacketMesh.frustumCulled = false;
  jacketMesh.bind(skeleton);
  root.add(jacketMesh);

  /* ---------------------------------------------------------------------- */
  /*  4. CONTINUOUS SKINNED DOBOK TROUSERS (ZERO HIP OR KNEE SEAMS!)        */
  /* ---------------------------------------------------------------------- */

  const trouserAcc = createAccumulator();

  // 4A. Upper pelvic waist/seat core seamlessly joining both trouser legs
  const seatRings: RingSection[] = [
    { center: new THREE.Vector3(0, pPelvis.y - 0.105, 0), axisX: worldX, axisZ: worldZ, rx: 0.156, rz: 0.122, v: 0.0, influences: [[BONE_INDEX.pelvis, 0.85]] },
    { center: new THREE.Vector3(0, pPelvis.y - 0.042, 0), axisX: worldX, axisZ: worldZ, rx: 0.164, rz: 0.126, v: 0.15, influences: [[BONE_INDEX.pelvis, 0.92]] },
    { center: new THREE.Vector3(0, pPelvis.y + 0.032, 0), axisX: worldX, axisZ: worldZ, rx: 0.154, rz: 0.120, v: 0.30, influences: [[BONE_INDEX.pelvis, 1.0]] },
  ];

  appendSkinnedLoft(trouserAcc, seatRings, 26, {
    capStart: true,
    capEnd: true,
    perVertexWeightFn: (ringIdx, theta, base) => {
      if (ringIdx === 0) {
        const cosT = Math.cos(theta);
        const legBone = cosT >= 0 ? BONE_INDEX.hipL : BONE_INDEX.hipR;
        const wLeg = clamp(Math.abs(cosT) * 0.42, 0, 0.42);
        return [
          [BONE_INDEX.pelvis, 1 - wLeg],
          [legBone, wLeg],
        ];
      }
      return base;
    },
  });

  // 4B. Continuous Skinned Trouser Legs (Pelvis -> Hip -> Thigh -> Smooth Knee -> Calf -> Ankle Cuff!)
  const buildSkinnedTrouserLeg = (side: 'left' | 'right') => {
    const sgn = side === 'left' ? 1 : -1;
    const pHip = side === 'left' ? pHipL : pHipR;
    const pKnee = side === 'left' ? pKneeL : pKneeR;
    const pAnk = side === 'left' ? pAnkL : pAnkR;

    const bHip = side === 'left' ? BONE_INDEX.hipL : BONE_INDEX.hipR;
    const bKnee = side === 'left' ? BONE_INDEX.kneeL : BONE_INDEX.kneeR;
    const bAnk = side === 'left' ? BONE_INDEX.ankleL : BONE_INDEX.ankleR;

    const topAnchor = new THREE.Vector3(sgn * 0.078, pPelvis.y + 0.015, 0);
    const midThigh = pHip.clone().lerp(pKnee, 0.50);
    const hemEnd = pKnee.clone().lerp(pAnk, 0.88);

    const legCurve = new THREE.CatmullRomCurve3([
      topAnchor,
      pHip.clone().add(new THREE.Vector3(sgn * 0.004, -0.025, 0)),
      midThigh,
      pKnee.clone(),
      hemEnd,
    ]);

    const legSteps: Array<{
      u: number;
      rx: number;
      rz: number;
      inf: Array<[number, number]>;
    }> = [
      // Rooted smoothly into pelvic girdle (ZERO hip gap even during 180° Naeryeo-chagi!)
      { u: 0.00, rx: 0.114, rz: 0.118, inf: [[BONE_INDEX.pelvis, 0.82], [bHip, 0.18]] },
      { u: 0.10, rx: 0.116, rz: 0.120, inf: [[BONE_INDEX.pelvis, 0.56], [bHip, 0.44]] },
      { u: 0.20, rx: 0.112, rz: 0.116, inf: [[BONE_INDEX.pelvis, 0.26], [bHip, 0.74]] },
      { u: 0.34, rx: 0.104, rz: 0.108, inf: [[BONE_INDEX.pelvis, 0.06], [bHip, 0.94]] },
      { u: 0.48, rx: 0.096, rz: 0.100, inf: [[bHip, 0.94], [bKnee, 0.06]] },
      // Generous smooth knee crease blending (ZERO knee ball-joints peeking through!)
      { u: 0.57, rx: 0.091, rz: 0.094, inf: [[bHip, 0.72], [bKnee, 0.28]] },
      { u: 0.64, rx: 0.089, rz: 0.092, inf: [[bHip, 0.46], [bKnee, 0.54]] },
      { u: 0.71, rx: 0.088, rz: 0.090, inf: [[bHip, 0.18], [bKnee, 0.82]] },
      // Wide flowing Taekwondo trouser calf tapering cleanly to ankle cuff
      { u: 0.84, rx: 0.083, rz: 0.084, inf: [[bKnee, 0.96], [bAnk, 0.04]] },
      { u: 0.96, rx: 0.076, rz: 0.076, inf: [[bKnee, 0.86], [bAnk, 0.14]] },
      { u: 1.00, rx: 0.075, rz: 0.075, inf: [[bKnee, 0.82], [bAnk, 0.18]] },
      // Rolled inner hem cuff lip
      { u: 0.985, rx: 0.056, rz: 0.056, inf: [[bKnee, 0.84], [bAnk, 0.16]] },
    ];

    const rings: RingSection[] = legSteps.map((st, idx) => {
      const center = legCurve.getPoint(st.u);
      const tangent = legCurve.getTangent(st.u);
      const { axisX, axisZ } = buildOrthogonalFrame(tangent, worldZ);
      return {
        center,
        axisX,
        axisZ,
        rx: st.rx,
        rz: st.rz,
        v: idx * 0.14,
        influences: st.inf,
      };
    });

    appendSkinnedLoft(trouserAcc, rings, 24, {
      capStart: true,
      capEnd: true,
    });
  };

  buildSkinnedTrouserLeg('left');
  buildSkinnedTrouserLeg('right');

  const trouserGeo = finalizeSkinnedGeometry(trouserAcc);
  const trouserMesh = new THREE.SkinnedMesh(trouserGeo, options.dobokTrouserMat);
  trouserMesh.name = 'skinned_dobok_trousers';
  trouserMesh.castShadow = true;
  trouserMesh.receiveShadow = true;
  trouserMesh.frustumCulled = false;
  trouserMesh.bind(skeleton);
  root.add(trouserMesh);

  /* ---------------------------------------------------------------------- */
  /*  5. CONTINUOUS SKINNED ATHLETIC FOREARMS & LOWER ANKLES                */
  /* ---------------------------------------------------------------------- */

  const limbSkinAcc = createAccumulator();

  const buildSkinnedForearm = (side: 'left' | 'right') => {
    const pElb = side === 'left' ? pElbL : pElbR;
    const pWr = side === 'left' ? pWrL : pWrR;
    const bElb = side === 'left' ? BONE_INDEX.elbowL : BONE_INDEX.elbowR;
    const bWr = side === 'left' ? BONE_INDEX.wristL : BONE_INDEX.wristR;

    const dir = pWr.clone().sub(pElb).normalize();
    const { axisX, axisZ } = buildOrthogonalFrame(dir, worldZ);
    const steps: Array<[number, number, number, Array<[number, number]>]> = [
      [0.36, 0.044, 0.042, [[bElb, 1.0]]],
      [0.58, 0.041, 0.038, [[bElb, 0.92], [bWr, 0.08]]],
      [0.80, 0.034, 0.031, [[bElb, 0.64], [bWr, 0.36]]],
      [0.98, 0.029, 0.026, [[bElb, 0.24], [bWr, 0.76]]],
      [1.04, 0.028, 0.025, [[bWr, 1.0]]],
    ];
    const rings: RingSection[] = steps.map(([t, rx, rz, inf], i) => ({
      center: pElb.clone().lerp(pWr, t),
      axisX,
      axisZ,
      rx,
      rz,
      v: i * 0.25,
      influences: inf,
    }));
    appendSkinnedLoft(limbSkinAcc, rings, 16, { capStart: true, capEnd: true });
  };

  buildSkinnedForearm('left');
  buildSkinnedForearm('right');

  // Lower bare ankles (only in Poomsae mode; in Kyorugi mode neoprene sock covers ankle cleanly)
  if (!options.isKyorugi) {
    const buildSkinnedAnkle = (side: 'left' | 'right') => {
      const pKnee = side === 'left' ? pKneeL : pKneeR;
      const pAnk = side === 'left' ? pAnkL : pAnkR;
      const bKnee = side === 'left' ? BONE_INDEX.kneeL : BONE_INDEX.kneeR;
      const bAnk = side === 'left' ? BONE_INDEX.ankleL : BONE_INDEX.ankleR;

      const dir = pAnk.clone().sub(pKnee).normalize();
      const { axisX, axisZ } = buildOrthogonalFrame(dir, worldZ);
      const steps: Array<[number, number, number, Array<[number, number]>]> = [
        [0.74, 0.048, 0.048, [[bKnee, 0.92], [bAnk, 0.08]]],
        [0.88, 0.040, 0.041, [[bKnee, 0.62], [bAnk, 0.38]]],
        [1.00, 0.036, 0.038, [[bKnee, 0.18], [bAnk, 0.82]]],
      ];
      const rings: RingSection[] = steps.map(([t, rx, rz, inf], i) => ({
        center: pKnee.clone().lerp(pAnk, t),
        axisX,
        axisZ,
        rx,
        rz,
        v: i * 0.4,
        influences: inf,
      }));
      appendSkinnedLoft(limbSkinAcc, rings, 16, { capStart: true, capEnd: true });
    };
    buildSkinnedAnkle('left');
    buildSkinnedAnkle('right');
  }

  const limbSkinGeo = finalizeSkinnedGeometry(limbSkinAcc);
  const limbSkinMesh = new THREE.SkinnedMesh(limbSkinGeo, options.skinMat);
  limbSkinMesh.name = 'skinned_limbs_skin';
  limbSkinMesh.castShadow = true;
  limbSkinMesh.receiveShadow = true;
  limbSkinMesh.frustumCulled = false;
  limbSkinMesh.bind(skeleton);
  root.add(limbSkinMesh);

  // Reset bind-pose abduction angles back to neutral zero before returning so initial pose is clean
  shoulderL.rotation.set(0, 0, 0);
  shoulderR.rotation.set(0, 0, 0);
  hipL.rotation.set(0, 0, 0);
  hipR.rotation.set(0, 0, 0);
  root.updateMatrixWorld(true);

  return {
    root,
    skeleton,
    bones,
    jointNodes,
    skinnedMeshes: [jacketMesh, trouserMesh, limbSkinMesh],
    geometries: [jacketGeo, trouserGeo, limbSkinGeo],
  };
}

/**
 * Auditing helper verifying that every single vertex of a SkinnedMesh has
 * finite bone indices within skeleton bounds and normalized weights summing to 1.0 ± eps.
 */
export function verifySkinnedMeshWeights(
  mesh: THREE.SkinnedMesh,
  tolerance = 1e-4
): { valid: boolean; vertexCount: number; maxWeightError: number } {
  const skinWeight = mesh.geometry.getAttribute('skinWeight');
  const skinIndex = mesh.geometry.getAttribute('skinIndex');
  const boneCount = mesh.skeleton?.bones.length ?? 0;

  if (!skinWeight || !skinIndex || boneCount === 0) {
    return { valid: false, vertexCount: 0, maxWeightError: Infinity };
  }

  let maxErr = 0;
  let valid = true;
  const count = skinWeight.count;
  for (let i = 0; i < count; i++) {
    const w0 = skinWeight.getX(i);
    const w1 = skinWeight.getY(i);
    const w2 = skinWeight.getZ(i);
    const w3 = skinWeight.getW(i);
    const sum = w0 + w1 + w2 + w3;
    const err = Math.abs(sum - 1.0);
    if (err > maxErr) maxErr = err;
    if (!Number.isFinite(sum) || err > tolerance) valid = false;

    const i0 = skinIndex.getX(i);
    const i1 = skinIndex.getY(i);
    const i2 = skinIndex.getZ(i);
    const i3 = skinIndex.getW(i);
    if (
      i0 < 0 || i0 >= boneCount ||
      i1 < 0 || i1 >= boneCount ||
      i2 < 0 || i2 >= boneCount ||
      i3 < 0 || i3 >= boneCount
    ) {
      valid = false;
    }
  }

  return { valid, vertexCount: count, maxWeightError: maxErr };
}
