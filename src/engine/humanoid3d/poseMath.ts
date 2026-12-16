import {
  HUMAN_RIG_METRICS,
  type GroundSupportMode,
  type HumanoidPose3D,
  type JointName,
  type PartialHumanoidPose3D,
  type Vec3Tuple,
} from './types';

/* -------------------------------------------------------------------------- */
/*  Scalar & Vector Utilities                                                 */
/* -------------------------------------------------------------------------- */

export const DEG = Math.PI / 180;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutQuart(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 4);
}

export function easeOutExpo(t: number): number {
  const x = clamp(t, 0, 1);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function easeInQuad(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x;
}

export function easeOutBack(t: number, overshoot = 1.15): number {
  const x = clamp(t, 0, 1);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

export function lerpVec3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export function addVec3(a: Vec3Tuple, b: Vec3Tuple): Vec3Tuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function scaleVec3(a: Vec3Tuple, s: number): Vec3Tuple {
  return [a[0] * s, a[1] * s, a[2] * s];
}

export function cloneVec3(v: Vec3Tuple): Vec3Tuple {
  return [v[0], v[1], v[2]];
}

export function mirrorRot(v: Vec3Tuple): Vec3Tuple {
  // Reflecting across sagittal YZ plane (x -> -x) preserves rx, negates ry and rz.
  return [v[0], -v[1], -v[2]];
}

/** Smoothly interpolates an angle in radians along the shortest arc. */
export function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/* -------------------------------------------------------------------------- */
/*  Neutral Anatomical Pose Factory & Operations                              */
/* -------------------------------------------------------------------------- */

export function createNeutralPose(): HumanoidPose3D {
  return {
    pelvisPos: [0, HUMAN_RIG_METRICS.PELVIS_STAND_Y, 0],
    pelvisRot: [0, 0, 0],

    spineLower: [0, 0, 0],
    spineUpper: [0, 0, 0],
    chest: [0, 0, 0],
    neck: [0, 0, 0],
    head: [0, 0, 0],

    clavicleL: [0, 0, 0],
    clavicleR: [0, 0, 0],
    shoulderL: [0.04, 0, 0.1],
    shoulderR: [0.04, 0, -0.1],
    elbowL: [-0.14, 0, 0],
    elbowR: [-0.14, 0, 0],
    wristL: [0, 0, 0],
    wristR: [0, 0, 0],
    handPoseL: 'fist',
    handPoseR: 'fist',

    hipL: [-0.02, 0.04, 0.04],
    hipR: [-0.02, -0.04, -0.04],
    kneeL: [0.05, 0, 0],
    kneeR: [0.05, 0, 0],
    ankleL: [-0.03, 0, 0],
    ankleR: [-0.03, 0, 0],
    toeL: [0, 0, 0],
    toeR: [0, 0, 0],

    groundMode: 'both',
    activeLimb: 'none',
  };
}

export function clonePose(pose: HumanoidPose3D): HumanoidPose3D {
  return {
    pelvisPos: cloneVec3(pose.pelvisPos),
    pelvisRot: cloneVec3(pose.pelvisRot),
    spineLower: cloneVec3(pose.spineLower),
    spineUpper: cloneVec3(pose.spineUpper),
    chest: cloneVec3(pose.chest),
    neck: cloneVec3(pose.neck),
    head: cloneVec3(pose.head),
    clavicleL: cloneVec3(pose.clavicleL),
    clavicleR: cloneVec3(pose.clavicleR),
    shoulderL: cloneVec3(pose.shoulderL),
    shoulderR: cloneVec3(pose.shoulderR),
    elbowL: cloneVec3(pose.elbowL),
    elbowR: cloneVec3(pose.elbowR),
    wristL: cloneVec3(pose.wristL),
    wristR: cloneVec3(pose.wristR),
    handPoseL: pose.handPoseL,
    handPoseR: pose.handPoseR,
    hipL: cloneVec3(pose.hipL),
    hipR: cloneVec3(pose.hipR),
    kneeL: cloneVec3(pose.kneeL),
    kneeR: cloneVec3(pose.kneeR),
    ankleL: cloneVec3(pose.ankleL),
    ankleR: cloneVec3(pose.ankleR),
    toeL: cloneVec3(pose.toeL),
    toeR: cloneVec3(pose.toeR),
    groundMode: pose.groundMode ?? 'both',
    activeLimb: pose.activeLimb ?? 'none',
  };
}

/**
 * Replaces specified fields onto a base pose, returning a fresh HumanoidPose3D.
 */
export function mergePose(
  base: HumanoidPose3D,
  overrides: PartialHumanoidPose3D
): HumanoidPose3D {
  const out = clonePose(base);
  if (overrides.pelvisPos) out.pelvisPos = cloneVec3(overrides.pelvisPos);
  if (overrides.pelvisRot) out.pelvisRot = cloneVec3(overrides.pelvisRot);
  if (overrides.spineLower) out.spineLower = cloneVec3(overrides.spineLower);
  if (overrides.spineUpper) out.spineUpper = cloneVec3(overrides.spineUpper);
  if (overrides.chest) out.chest = cloneVec3(overrides.chest);
  if (overrides.neck) out.neck = cloneVec3(overrides.neck);
  if (overrides.head) out.head = cloneVec3(overrides.head);
  if (overrides.clavicleL) out.clavicleL = cloneVec3(overrides.clavicleL);
  if (overrides.clavicleR) out.clavicleR = cloneVec3(overrides.clavicleR);
  if (overrides.shoulderL) out.shoulderL = cloneVec3(overrides.shoulderL);
  if (overrides.shoulderR) out.shoulderR = cloneVec3(overrides.shoulderR);
  if (overrides.elbowL) out.elbowL = cloneVec3(overrides.elbowL);
  if (overrides.elbowR) out.elbowR = cloneVec3(overrides.elbowR);
  if (overrides.wristL) out.wristL = cloneVec3(overrides.wristL);
  if (overrides.wristR) out.wristR = cloneVec3(overrides.wristR);
  if (overrides.handPoseL) out.handPoseL = overrides.handPoseL;
  if (overrides.handPoseR) out.handPoseR = overrides.handPoseR;
  if (overrides.hipL) out.hipL = cloneVec3(overrides.hipL);
  if (overrides.hipR) out.hipR = cloneVec3(overrides.hipR);
  if (overrides.kneeL) out.kneeL = cloneVec3(overrides.kneeL);
  if (overrides.kneeR) out.kneeR = cloneVec3(overrides.kneeR);
  if (overrides.ankleL) out.ankleL = cloneVec3(overrides.ankleL);
  if (overrides.ankleR) out.ankleR = cloneVec3(overrides.ankleR);
  if (overrides.toeL) out.toeL = cloneVec3(overrides.toeL);
  if (overrides.toeR) out.toeR = cloneVec3(overrides.toeR);
  if (overrides.groundMode) out.groundMode = overrides.groundMode;
  if (overrides.activeLimb) out.activeLimb = overrides.activeLimb;
  return out;
}

/**
 * Adds Euler angle / position offsets additively onto a base pose.
 */
export function addPoseOffset(
  base: HumanoidPose3D,
  delta: PartialHumanoidPose3D,
  weight = 1
): HumanoidPose3D {
  const out = clonePose(base);
  const addIf = (key: keyof HumanoidPose3D) => {
    const dv = delta[key];
    if (Array.isArray(dv)) {
      const bv = out[key] as Vec3Tuple;
      (out[key] as Vec3Tuple) = [
        bv[0] + dv[0] * weight,
        bv[1] + dv[1] * weight,
        bv[2] + dv[2] * weight,
      ];
    }
  };
  addIf('pelvisPos');
  addIf('pelvisRot');
  addIf('spineLower');
  addIf('spineUpper');
  addIf('chest');
  addIf('neck');
  addIf('head');
  addIf('clavicleL');
  addIf('clavicleR');
  addIf('shoulderL');
  addIf('shoulderR');
  addIf('elbowL');
  addIf('elbowR');
  addIf('wristL');
  addIf('wristR');
  addIf('hipL');
  addIf('hipR');
  addIf('kneeL');
  addIf('kneeR');
  addIf('ankleL');
  addIf('ankleR');
  addIf('toeL');
  addIf('toeR');
  if (delta.handPoseL && weight > 0.35) out.handPoseL = delta.handPoseL;
  if (delta.handPoseR && weight > 0.35) out.handPoseR = delta.handPoseR;
  if (delta.groundMode && weight > 0.35) out.groundMode = delta.groundMode;
  if (delta.activeLimb && weight > 0.35) out.activeLimb = delta.activeLimb;
  return out;
}

/**
 * Smoothly interpolates between two 3D anatomical poses with an optional easing function.
 */
export function blendPoses(
  a: HumanoidPose3D,
  b: HumanoidPose3D,
  t: number,
  easeFn: (x: number) => number = (x) => x
): HumanoidPose3D {
  const u = easeFn(clamp(t, 0, 1));
  return {
    pelvisPos: lerpVec3(a.pelvisPos, b.pelvisPos, u),
    pelvisRot: lerpVec3(a.pelvisRot, b.pelvisRot, u),
    spineLower: lerpVec3(a.spineLower, b.spineLower, u),
    spineUpper: lerpVec3(a.spineUpper, b.spineUpper, u),
    chest: lerpVec3(a.chest, b.chest, u),
    neck: lerpVec3(a.neck, b.neck, u),
    head: lerpVec3(a.head, b.head, u),
    clavicleL: lerpVec3(a.clavicleL, b.clavicleL, u),
    clavicleR: lerpVec3(a.clavicleR, b.clavicleR, u),
    shoulderL: lerpVec3(a.shoulderL, b.shoulderL, u),
    shoulderR: lerpVec3(a.shoulderR, b.shoulderR, u),
    elbowL: lerpVec3(a.elbowL, b.elbowL, u),
    elbowR: lerpVec3(a.elbowR, b.elbowR, u),
    wristL: lerpVec3(a.wristL, b.wristL, u),
    wristR: lerpVec3(a.wristR, b.wristR, u),
    handPoseL: u < 0.35 ? a.handPoseL : b.handPoseL,
    handPoseR: u < 0.35 ? a.handPoseR : b.handPoseR,
    hipL: lerpVec3(a.hipL, b.hipL, u),
    hipR: lerpVec3(a.hipR, b.hipR, u),
    kneeL: lerpVec3(a.kneeL, b.kneeL, u),
    kneeR: lerpVec3(a.kneeR, b.kneeR, u),
    ankleL: lerpVec3(a.ankleL, b.ankleL, u),
    ankleR: lerpVec3(a.ankleR, b.ankleR, u),
    toeL: lerpVec3(a.toeL, b.toeL, u),
    toeR: lerpVec3(a.toeR, b.toeR, u),
    groundMode: u < 0.5 ? (a.groundMode ?? 'both') : (b.groundMode ?? 'both'),
    activeLimb: u < 0.35 ? (a.activeLimb ?? 'none') : (b.activeLimb ?? 'none'),
  };
}

/**
 * Exact sagittal YZ mirror (left <-> right) for bilateral martial arts execution.
 * Guaranteed involution: mirrorPose(mirrorPose(pose)) === pose.
 */
export function mirrorPose(pose: HumanoidPose3D): HumanoidPose3D {
  const mirrorGround = (g?: GroundSupportMode): GroundSupportMode => {
    if (g === 'left') return 'right';
    if (g === 'right') return 'left';
    return g ?? 'both';
  };
  const mirrorActive = (a?: HumanoidPose3D['activeLimb']): HumanoidPose3D['activeLimb'] => {
    if (a === 'left-arm') return 'right-arm';
    if (a === 'right-arm') return 'left-arm';
    if (a === 'left-leg') return 'right-leg';
    if (a === 'right-leg') return 'left-leg';
    return a ?? 'none';
  };

  return {
    pelvisPos: [-pose.pelvisPos[0], pose.pelvisPos[1], pose.pelvisPos[2]],
    pelvisRot: mirrorRot(pose.pelvisRot),
    spineLower: mirrorRot(pose.spineLower),
    spineUpper: mirrorRot(pose.spineUpper),
    chest: mirrorRot(pose.chest),
    neck: mirrorRot(pose.neck),
    head: mirrorRot(pose.head),

    clavicleL: mirrorRot(pose.clavicleR),
    clavicleR: mirrorRot(pose.clavicleL),
    shoulderL: mirrorRot(pose.shoulderR),
    shoulderR: mirrorRot(pose.shoulderL),
    elbowL: mirrorRot(pose.elbowR),
    elbowR: mirrorRot(pose.elbowL),
    wristL: mirrorRot(pose.wristR),
    wristR: mirrorRot(pose.wristL),
    handPoseL: pose.handPoseR,
    handPoseR: pose.handPoseL,

    hipL: mirrorRot(pose.hipR),
    hipR: mirrorRot(pose.hipL),
    kneeL: mirrorRot(pose.kneeR),
    kneeR: mirrorRot(pose.kneeL),
    ankleL: mirrorRot(pose.ankleR),
    ankleR: mirrorRot(pose.ankleL),
    toeL: mirrorRot(pose.toeR),
    toeR: mirrorRot(pose.toeL),

    groundMode: mirrorGround(pose.groundMode),
    activeLimb: mirrorActive(pose.activeLimb),
  };
}

/* -------------------------------------------------------------------------- */
/*  Multi-Phase Keyframe Evaluator                                            */
/* -------------------------------------------------------------------------- */

export interface PoseKeyframe {
  /** Normalized progress in [0..1] */
  t: number;
  pose: HumanoidPose3D;
  /** Optional easing curve applied when transitioning INTO this keyframe */
  ease?: (u: number) => number;
}

/**
 * Evaluates a sorted timeline of pose keyframes at normalized progress in [0..1].
 */
export function evaluateKeyframes(
  keyframes: readonly PoseKeyframe[],
  progress: number
): HumanoidPose3D {
  if (keyframes.length === 0) return createNeutralPose();
  if (keyframes.length === 1) return clonePose(keyframes[0].pose);

  const p = clamp(Number.isFinite(progress) ? progress : 0, 0, 1);

  if (p <= keyframes[0].t) return clonePose(keyframes[0].pose);
  const last = keyframes[keyframes.length - 1];
  if (p >= last.t) return clonePose(last.pose);

  for (let i = 0; i < keyframes.length - 1; i++) {
    const kfA = keyframes[i];
    const kfB = keyframes[i + 1];
    if (p >= kfA.t && p <= kfB.t) {
      const span = Math.max(1e-6, kfB.t - kfA.t);
      const localT = (p - kfA.t) / span;
      return blendPoses(kfA.pose, kfB.pose, localT, kfB.ease ?? easeInOutCubic);
    }
  }
  return clonePose(last.pose);
}

/* -------------------------------------------------------------------------- */
/*  Pure-Math Forward Kinematics (1:1 Mirror of Three.js Bone Graph)          */
/* -------------------------------------------------------------------------- */

type Mat3 = [
  number, number, number,
  number, number, number,
  number, number, number
];

function mat3Mul(a: Mat3, b: Mat3): Mat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],

    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],

    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

function mat3Vec(m: Mat3, v: Vec3Tuple): Vec3Tuple {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

function eulerToMat3YXZ(r: Vec3Tuple): Mat3 {
  // Matches Three.js Euler(rx, ry, rz, 'YXZ'): M = Ry * Rx * Rz
  const cx = Math.cos(r[0]);
  const sx = Math.sin(r[0]);
  const cy = Math.cos(r[1]);
  const sy = Math.sin(r[1]);
  const cz = Math.cos(r[2]);
  const sz = Math.sin(r[2]);

  return [
    cy * cz + sy * sx * sz,
    sy * sx * cz - cy * sz,
    sy * cx,

    cx * sz,
    cx * cz,
    -sx,

    cy * sx * sz - sy * cz,
    sy * sz + cy * sx * cz,
    cy * cx,
  ];
}

function eulerToMat3XYZ(r: Vec3Tuple): Mat3 {
  // Matches Three.js Euler(rx, ry, rz, 'XYZ'): M = Rx * Ry * Rz
  const cx = Math.cos(r[0]);
  const sx = Math.sin(r[0]);
  const cy = Math.cos(r[1]);
  const sy = Math.sin(r[1]);
  const cz = Math.cos(r[2]);
  const sz = Math.sin(r[2]);

  return [
    cy * cz,
    -cy * sz,
    sy,

    cx * sz + sx * sy * cz,
    cx * cz - sx * sy * sz,
    -sx * cy,

    sx * sz - cx * sy * cz,
    sx * cz + cx * sy * sz,
    cx * cy,
  ];
}

function transformPoint(origin: Vec3Tuple, rot: Mat3, local: Vec3Tuple): Vec3Tuple {
  const offset = mat3Vec(rot, local);
  return [origin[0] + offset[0], origin[1] + offset[1], origin[2] + offset[2]];
}

/**
 * Evaluates exact 3D joint positions for all 24+ anatomical nodes + foot/hand endpoints.
 * Identical bone offsets & Euler rotation orders to `buildHumanoidMesh.ts`.
 */
export function computeJointPositionsFK(pose: HumanoidPose3D): Record<JointName, Vec3Tuple> {
  const M = HUMAN_RIG_METRICS;

  const pelvis = cloneVec3(pose.pelvisPos);
  const rPelvis = eulerToMat3YXZ(pose.pelvisRot);

  // Spine -> Head chain
  const spineLower = transformPoint(pelvis, rPelvis, [0, M.SPINE_LOWER_Y, 0]);
  const rSpineLower = mat3Mul(rPelvis, eulerToMat3YXZ(pose.spineLower));

  const spineUpper = transformPoint(spineLower, rSpineLower, [0, M.SPINE_UPPER_Y, 0]);
  const rSpineUpper = mat3Mul(rSpineLower, eulerToMat3YXZ(pose.spineUpper));

  const chest = transformPoint(spineUpper, rSpineUpper, [0, M.CHEST_Y, 0]);
  const rChest = mat3Mul(rSpineUpper, eulerToMat3YXZ(pose.chest));

  const hoguCenter = transformPoint(spineUpper, rSpineUpper, [0, 0.08, 0.12]);

  const neck = transformPoint(chest, rChest, [0, M.NECK_Y, 0]);
  const rNeck = mat3Mul(rChest, eulerToMat3YXZ(pose.neck));

  const head = transformPoint(neck, rNeck, [0, M.HEAD_Y, 0]);
  const rHead = mat3Mul(rNeck, eulerToMat3YXZ(pose.head));
  const headTop = transformPoint(head, rHead, [0, M.HEAD_CROWN_Y, 0]);

  // Arms
  const clavicleL = transformPoint(chest, rChest, [M.CLAVICLE_OFFSET_X, M.CLAVICLE_OFFSET_Y, 0]);
  const rClavL = mat3Mul(rChest, eulerToMat3YXZ(pose.clavicleL));
  const shoulderL = transformPoint(clavicleL, rClavL, [M.SHOULDER_OFFSET_X, M.SHOULDER_OFFSET_Y, 0]);
  const rShL = mat3Mul(rClavL, eulerToMat3YXZ(pose.shoulderL));
  const elbowL = transformPoint(shoulderL, rShL, [0, -M.UPPER_ARM_LEN, 0]);
  const rElbL = mat3Mul(rShL, eulerToMat3XYZ(pose.elbowL));
  const wristL = transformPoint(elbowL, rElbL, [0, -M.FOREARM_LEN, 0]);
  const rWrL = mat3Mul(rElbL, eulerToMat3XYZ(pose.wristL));
  const handTipL = transformPoint(wristL, rWrL, [0, -M.HAND_TIP_LEN, 0]);

  const clavicleR = transformPoint(chest, rChest, [-M.CLAVICLE_OFFSET_X, M.CLAVICLE_OFFSET_Y, 0]);
  const rClavR = mat3Mul(rChest, eulerToMat3YXZ(pose.clavicleR));
  const shoulderR = transformPoint(clavicleR, rClavR, [-M.SHOULDER_OFFSET_X, M.SHOULDER_OFFSET_Y, 0]);
  const rShR = mat3Mul(rClavR, eulerToMat3YXZ(pose.shoulderR));
  const elbowR = transformPoint(shoulderR, rShR, [0, -M.UPPER_ARM_LEN, 0]);
  const rElbR = mat3Mul(rShR, eulerToMat3XYZ(pose.elbowR));
  const wristR = transformPoint(elbowR, rElbR, [0, -M.FOREARM_LEN, 0]);
  const rWrR = mat3Mul(rElbR, eulerToMat3XYZ(pose.wristR));
  const handTipR = transformPoint(wristR, rWrR, [0, -M.HAND_TIP_LEN, 0]);

  // Legs
  const hipL = transformPoint(pelvis, rPelvis, [M.HIP_OFFSET_X, M.HIP_OFFSET_Y, 0]);
  const rHipL = mat3Mul(rPelvis, eulerToMat3YXZ(pose.hipL));
  const kneeL = transformPoint(hipL, rHipL, [0, -M.THIGH_LEN, 0]);
  const rKneeL = mat3Mul(rHipL, eulerToMat3XYZ(pose.kneeL));
  const ankleL = transformPoint(kneeL, rKneeL, [0, -M.SHIN_LEN, 0]);
  const rAnkL = mat3Mul(rKneeL, eulerToMat3XYZ(pose.ankleL));
  const heelL = transformPoint(ankleL, rAnkL, [0, -M.ANKLE_HEIGHT, M.HEEL_OFFSET_Z]);
  const toeL = transformPoint(ankleL, rAnkL, [0, M.TOE_OFFSET_Y, M.TOE_OFFSET_Z]);
  const rToeL = mat3Mul(rAnkL, eulerToMat3XYZ(pose.toeL));
  const toeTipL = transformPoint(toeL, rToeL, [0, M.TOE_SOLE_Y, M.TOE_TIP_Z]);

  const hipR = transformPoint(pelvis, rPelvis, [-M.HIP_OFFSET_X, M.HIP_OFFSET_Y, 0]);
  const rHipR = mat3Mul(rPelvis, eulerToMat3YXZ(pose.hipR));
  const kneeR = transformPoint(hipR, rHipR, [0, -M.THIGH_LEN, 0]);
  const rKneeR = mat3Mul(rHipR, eulerToMat3XYZ(pose.kneeR));
  const ankleR = transformPoint(kneeR, rKneeR, [0, -M.SHIN_LEN, 0]);
  const rAnkR = mat3Mul(rKneeR, eulerToMat3XYZ(pose.ankleR));
  const heelR = transformPoint(ankleR, rAnkR, [0, -M.ANKLE_HEIGHT, M.HEEL_OFFSET_Z]);
  const toeR = transformPoint(ankleR, rAnkR, [0, M.TOE_OFFSET_Y, M.TOE_OFFSET_Z]);
  const rToeR = mat3Mul(rAnkR, eulerToMat3XYZ(pose.toeR));
  const toeTipR = transformPoint(toeR, rToeR, [0, M.TOE_SOLE_Y, M.TOE_TIP_Z]);

  return {
    pelvis,
    spineLower,
    spineUpper,
    chest,
    hoguCenter,
    neck,
    head,
    headTop,
    clavicleL,
    clavicleR,
    shoulderL,
    shoulderR,
    elbowL,
    elbowR,
    wristL,
    wristR,
    handTipL,
    handTipR,
    hipL,
    hipR,
    kneeL,
    kneeR,
    ankleL,
    ankleR,
    heelL,
    heelR,
    toeL,
    toeR,
    toeTipL,
    toeTipR,
  };
}

/**
 * Foot-Grounding Solver:
 * Computes exact lowest foot contact point via Forward Kinematics and shifts
 * `pelvisPos[1]` so the planted support foot/feet rest cleanly at `floorY` (0.0m)
 * without floating or penetrating through the dojang/octagon floor.
 *
 * When `groundMode === 'none'` (airborne jump kicks / switch-hops), only prevents
 * any body part from sinking below `floorY`.
 */
export function groundPoseToFloor(
  pose: HumanoidPose3D,
  floorY = 0
): HumanoidPose3D {
  const out = clonePose(pose);
  const mode = out.groundMode ?? 'both';
  const joints = computeJointPositionsFK(out);

  const leftMinY = Math.min(joints.heelL[1], joints.toeL[1] - 0.02, joints.toeTipL[1]);
  const rightMinY = Math.min(joints.heelR[1], joints.toeR[1] - 0.02, joints.toeTipR[1]);

  if (mode === 'none') {
    const overallMinY = Math.min(leftMinY, rightMinY);
    if (overallMinY < floorY) {
      out.pelvisPos[1] += floorY - overallMinY;
    }
    return out;
  }

  let anchorMinY: number;
  if (mode === 'left') {
    anchorMinY = leftMinY;
  } else if (mode === 'right') {
    anchorMinY = rightMinY;
  } else {
    anchorMinY = Math.min(leftMinY, rightMinY);
  }

  out.pelvisPos[1] += floorY - anchorMinY;
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Pose Finite Validation (Runtime Guard & Unit Test Helper)                 */
/* -------------------------------------------------------------------------- */

const VEC3_POSE_KEYS: readonly (keyof HumanoidPose3D)[] = [
  'pelvisPos',
  'pelvisRot',
  'spineLower',
  'spineUpper',
  'chest',
  'neck',
  'head',
  'clavicleL',
  'clavicleR',
  'shoulderL',
  'shoulderR',
  'elbowL',
  'elbowR',
  'wristL',
  'wristR',
  'hipL',
  'hipR',
  'kneeL',
  'kneeR',
  'ankleL',
  'ankleR',
  'toeL',
  'toeR',
];

export function validatePoseFinite(pose: HumanoidPose3D): { valid: boolean; invalidFields: string[] } {
  const invalidFields: string[] = [];
  for (const key of VEC3_POSE_KEYS) {
    const val = pose[key];
    if (!Array.isArray(val) || val.length !== 3) {
      invalidFields.push(String(key));
      continue;
    }
    if (!Number.isFinite(val[0]) || !Number.isFinite(val[1]) || !Number.isFinite(val[2])) {
      invalidFields.push(String(key));
    }
  }
  return { valid: invalidFields.length === 0, invalidFields };
}
