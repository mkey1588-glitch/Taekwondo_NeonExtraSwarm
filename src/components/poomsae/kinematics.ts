// 2.5D Articulated Martial Artist Kinematic Rig & Kukkiwon Pose Engine
// Pure 3D local-space coordinates (meters: +x forward, +y up, +z athlete's right)
// solved via analytical 2-bone Inverse Kinematics so planted feet never float
// and kicks/strikes animate through authentic chamber -> snap -> kime phases.

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type HandShape = 'fist' | 'knifehand' | 'spearhand' | 'palm' | 'arc';

export type CameraMode = 'three-quarter' | 'side-profile';

export type VisualFaultType =
  | 'none'
  | 'shallow-stance'
  | 'wrong-height-block'
  | 'off-balance-lean'
  | 'wrong-hand-or-stance'
  | 'wrong-direction'
  | 'missed-kihap'
  | 'dropped-chamber'
  | 'hesitation-pause';

export interface StanceBiomechanicsSpec {
  canonicalId: string;
  displayName: string;
  footLengthRatio: string; // e.g. "4.5 foot lengths"
  weightDistribution: string; // e.g. "60% Front / 40% Rear"
  rearFootAngleDeg: number; // e.g. 30, 90, 0
  frontFootAngleDeg: number;
  frontKneePlumb: boolean;
  stanceLengthM: number; // forward-back separation
  stanceWidthM: number; // lateral separation
  pelvisHeightM: number;
  pelvisShiftX: number; // + toward front foot, - toward rear foot
  hipYawDeg: number; // 0 = square forward, + = turned right
  frontHeelLifted?: boolean;
  rearHeelLifted?: boolean;
  oneLegRaised?: 'left' | 'right' | null;
  crossedRear?: boolean;
}

export interface SkeletonPose {
  pelvis: Vec3;
  waist: Vec3;
  chest: Vec3;
  neck: Vec3;
  head: Vec3;

  leftShoulder: Vec3;
  leftElbow: Vec3;
  leftWrist: Vec3;
  leftHandTip: Vec3;

  rightShoulder: Vec3;
  rightElbow: Vec3;
  rightWrist: Vec3;
  rightHandTip: Vec3;

  leftHip: Vec3;
  leftKnee: Vec3;
  leftAnkle: Vec3;
  leftFootTip: Vec3;
  leftHeel: Vec3;

  rightHip: Vec3;
  rightKnee: Vec3;
  rightAnkle: Vec3;
  rightFootTip: Vec3;
  rightHeel: Vec3;

  torsoYawDeg: number;
  torsoPitchDeg: number;
  torsoRollDeg: number;
  handShapeLeft: HandShape;
  handShapeRight: HandShape;
  activeLimb: 'left-arm' | 'right-arm' | 'both-arms' | 'left-leg' | 'right-leg' | 'none';
  isAirborne: boolean;
  stanceSpec: StanceBiomechanicsSpec;
}

export interface PoseQueryInput {
  stanceId: string;
  stanceRoman?: string;
  stanceKo?: string;
  techniqueId: string;
  targetZone?: 'low' | 'middle' | 'high' | 'neutral';
  handOrFoot?: 'left' | 'right' | 'both';
  stepNumber?: number;
  isKihap?: boolean;
  tempo?: 'normal' | 'slow' | 'fast' | 'explosive';
  fault?: VisualFaultType;
}

// Anatomical constants (in meters for a ~1.76m athlete)
const SEG = {
  THIGH: 0.44,
  SHIN: 0.43,
  ANKLE_H: 0.065,
  FOOT_LEN: 0.24,
  PELVIS_HALF_W: 0.105,
  WAIST_H: 0.11,
  CHEST_H: 0.27,
  NECK_H: 0.13,
  HEAD_OFFSET: 0.145,
  SHOULDER_HALF_W: 0.215,
  UPPER_ARM: 0.295,
  FOREARM: 0.275,
  HAND_FIST: 0.085,
  HAND_OPEN: 0.135,
};

// --- Vector Helpers ---
export function v3(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

export function add3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scale3(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

export function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function len3(a: Vec3): number {
  return Math.hypot(a.x, a.y, a.z);
}

export function norm3(a: Vec3): Vec3 {
  const l = len3(a);
  if (l < 1e-6) return { x: 0, y: 1, z: 0 };
  return { x: a.x / l, y: a.y / l, z: a.z / l };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

export function rotateY(p: Vec3, deg: number): Vec3 {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    x: p.x * c + p.z * s,
    y: p.y,
    z: -p.x * s + p.z * c,
  };
}

export function shortestAngleDeg(fromDeg: number, toDeg: number): number {
  const diff = ((((toDeg - fromDeg) % 360) + 540) % 360) - 180;
  return diff;
}

/**
 * Analytical 3D 2-Bone Inverse Kinematics Solver
 * Given root joint (hip/shoulder), target joint (ankle/wrist), segment lengths (L1, L2),
 * and a pole direction hint (where knee/elbow prefers to point), returns exact mid & end positions.
 */
export function solveTwoBoneIK(
  root: Vec3,
  target: Vec3,
  L1: number,
  L2: number,
  poleHint: Vec3
): { mid: Vec3; end: Vec3 } {
  const toTarget = sub3(target, root);
  const rawDist = len3(toTarget);
  const maxReach = L1 + L2 - 0.004;
  const minReach = Math.abs(L1 - L2) + 0.02;
  const dist = clamp(rawDist, minReach, maxReach);
  const dir = norm3(toTarget);

  const clampedEnd = add3(root, scale3(dir, dist));

  // Law of cosines for angle at root
  const cosAngle = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  // Compute bend plane normal orthogonal to `dir` guided by `poleHint`
  const poleProj = sub3(poleHint, scale3(dir, dot3(poleHint, dir)));
  let bendDir = norm3(poleProj);
  if (len3(poleProj) < 1e-4) {
    bendDir = norm3(cross3(dir, v3(0, 0, 1)));
  }

  const along = scale3(dir, L1 * cosAngle);
  const perp = scale3(bendDir, L1 * sinAngle);
  const mid = add3(root, add3(along, perp));

  return { mid, end: clampedEnd };
}

// --- Canonical Stance Normalizer & Biomechanics Library ---

const STANCE_SPECS: Record<string, StanceBiomechanicsSpec> = {
  'naranhi-seogi': {
    canonicalId: 'naranhi-seogi',
    displayName: 'Naranhi-seogi (Parallel Ready)',
    footLengthRatio: '1.0 foot width',
    weightDistribution: '50% Left / 50% Right',
    rearFootAngleDeg: 0,
    frontFootAngleDeg: 0,
    frontKneePlumb: false,
    stanceLengthM: 0.0,
    stanceWidthM: 0.28,
    pelvisHeightM: 0.915,
    pelvisShiftX: 0,
    hipYawDeg: 0,
  },
  'moa-seogi': {
    canonicalId: 'moa-seogi',
    displayName: 'Moa-seogi (Closed Stance)',
    footLengthRatio: '0 (Feet Together)',
    weightDistribution: '50% / 50%',
    rearFootAngleDeg: 0,
    frontFootAngleDeg: 0,
    frontKneePlumb: false,
    stanceLengthM: 0.0,
    stanceWidthM: 0.11,
    pelvisHeightM: 0.925,
    pelvisShiftX: 0,
    hipYawDeg: 0,
  },
  'ap-seogi': {
    canonicalId: 'ap-seogi',
    displayName: 'Ap-seogi (Walking Stance)',
    footLengthRatio: '2.5–3.0 foot lengths',
    weightDistribution: '50% Front / 50% Rear',
    rearFootAngleDeg: 25,
    frontFootAngleDeg: 0,
    frontKneePlumb: false,
    stanceLengthM: 0.50,
    stanceWidthM: 0.22,
    pelvisHeightM: 0.875,
    pelvisShiftX: 0.03,
    hipYawDeg: 10,
  },
  'ap-kubi': {
    canonicalId: 'ap-kubi',
    displayName: 'Ap-kubi (Forward Stance)',
    footLengthRatio: '4.5 foot lengths',
    weightDistribution: '60% Front / 40% Rear',
    rearFootAngleDeg: 30,
    frontFootAngleDeg: 0,
    frontKneePlumb: true,
    stanceLengthM: 0.94,
    stanceWidthM: 0.25,
    pelvisHeightM: 0.725,
    pelvisShiftX: 0.14,
    hipYawDeg: 12,
  },
  'dwit-kubi': {
    canonicalId: 'dwit-kubi',
    displayName: 'Dwit-kubi (Back L-Stance)',
    footLengthRatio: '3.5 foot lengths',
    weightDistribution: '30% Front / 70% Rear',
    rearFootAngleDeg: 90,
    frontFootAngleDeg: 0,
    frontKneePlumb: false,
    stanceLengthM: 0.72,
    stanceWidthM: 0.06,
    pelvisHeightM: 0.74,
    pelvisShiftX: -0.17,
    hipYawDeg: 58,
  },
  'juchum-seogi': {
    canonicalId: 'juchum-seogi',
    displayName: 'Juchum-seogi (Horse Stance)',
    footLengthRatio: '2.0 shoulder widths',
    weightDistribution: '50% Left / 50% Right',
    rearFootAngleDeg: 0,
    frontFootAngleDeg: 0,
    frontKneePlumb: true,
    stanceLengthM: 0.04,
    stanceWidthM: 0.76,
    pelvisHeightM: 0.69,
    pelvisShiftX: 0,
    hipYawDeg: 0,
  },
  'beom-seogi': {
    canonicalId: 'beom-seogi',
    displayName: 'Beom-seogi (Tiger Stance)',
    footLengthRatio: '1.5 foot lengths',
    weightDistribution: '10% Front / 90% Rear',
    rearFootAngleDeg: 30,
    frontFootAngleDeg: 0,
    frontKneePlumb: false,
    stanceLengthM: 0.36,
    stanceWidthM: 0.14,
    pelvisHeightM: 0.715,
    pelvisShiftX: -0.13,
    hipYawDeg: 28,
    frontHeelLifted: true,
  },
  'hakdari-seogi': {
    canonicalId: 'hakdari-seogi',
    displayName: 'Hakdari-seogi (Crane Stance)',
    footLengthRatio: 'Single-Leg Balance',
    weightDistribution: '100% Supporting Leg',
    rearFootAngleDeg: 15,
    frontFootAngleDeg: 0,
    frontKneePlumb: false,
    stanceLengthM: 0.0,
    stanceWidthM: 0.18,
    pelvisHeightM: 0.85,
    pelvisShiftX: -0.02,
    hipYawDeg: 18,
    oneLegRaised: 'right',
  },
  'kkoa-seogi': {
    canonicalId: 'kkoa-seogi',
    displayName: 'Kkoa-seogi (Cross Stance)',
    footLengthRatio: 'Crossed Tight Base',
    weightDistribution: '80% Front / 20% Ball of Rear',
    rearFootAngleDeg: 45,
    frontFootAngleDeg: 15,
    frontKneePlumb: false,
    stanceLengthM: 0.24,
    stanceWidthM: 0.08,
    pelvisHeightM: 0.74,
    pelvisShiftX: 0.04,
    hipYawDeg: 32,
    rearHeelLifted: true,
    crossedRear: true,
  },
  'ogeum-seogi': {
    canonicalId: 'ogeum-seogi',
    displayName: 'Ogeum-seogi (Behind-Knee Stance)',
    footLengthRatio: 'Single-Leg Tucked',
    weightDistribution: '100% Supporting Leg',
    rearFootAngleDeg: 15,
    frontFootAngleDeg: 0,
    frontKneePlumb: false,
    stanceLengthM: 0.0,
    stanceWidthM: 0.16,
    pelvisHeightM: 0.84,
    pelvisShiftX: -0.02,
    hipYawDeg: 22,
    oneLegRaised: 'right',
  },
  'wen-seogi': {
    canonicalId: 'wen-seogi',
    displayName: 'Wen-seogi (Left Stance)',
    footLengthRatio: '2.5 foot lengths',
    weightDistribution: '50% / 50%',
    rearFootAngleDeg: 90,
    frontFootAngleDeg: 0,
    frontKneePlumb: false,
    stanceLengthM: 0.56,
    stanceWidthM: 0.16,
    pelvisHeightM: 0.85,
    pelvisShiftX: 0,
    hipYawDeg: 45,
  },
  'oreun-seogi': {
    canonicalId: 'oreun-seogi',
    displayName: 'Oreun-seogi (Right Stance)',
    footLengthRatio: '2.5 foot lengths',
    weightDistribution: '50% / 50%',
    rearFootAngleDeg: 90,
    frontFootAngleDeg: 0,
    frontKneePlumb: false,
    stanceLengthM: 0.56,
    stanceWidthM: 0.16,
    pelvisHeightM: 0.85,
    pelvisShiftX: 0,
    hipYawDeg: 45,
  },
  'gyeotdari-seogi': {
    canonicalId: 'gyeotdari-seogi',
    displayName: 'Gyeotdari-seogi (Assisted Stance)',
    footLengthRatio: 'Compact Support',
    weightDistribution: '90% Primary / 10% Assist',
    rearFootAngleDeg: 30,
    frontFootAngleDeg: 0,
    frontKneePlumb: false,
    stanceLengthM: 0.28,
    stanceWidthM: 0.18,
    pelvisHeightM: 0.82,
    pelvisShiftX: 0.08,
    hipYawDeg: 18,
    rearHeelLifted: true,
  },
};

export function normalizeStanceId(raw: string | undefined): string {
  if (!raw) return 'naranhi-seogi';
  const s = raw.toLowerCase().replace(/[_\s]+/g, '-');
  if (STANCE_SPECS[s]) return s;
  if (s.includes('ap-kubi') || s.includes('apkubi') || s.includes('forward')) return 'ap-kubi';
  if (s.includes('dwit-kubi') || s.includes('dwitkubi') || s.includes('back-stance') || s.includes('l-stance')) return 'dwit-kubi';
  if (s.includes('ap-seogi') || s.includes('apseogi') || s.includes('walking')) return 'ap-seogi';
  if (s.includes('juchum') || s.includes('horse') || s.includes('riding')) return 'juchum-seogi';
  if (s.includes('beom') || s.includes('tiger')) return 'beom-seogi';
  if (s.includes('hakdari') || s.includes('crane')) return 'hakdari-seogi';
  if (s.includes('ogeum')) return 'ogeum-seogi';
  if (s.includes('kkoa') || s.includes('cross') || s.includes('dwit-kkoa') || s.includes('ap-kkoa')) return 'kkoa-seogi';
  if (s.includes('moa') || s.includes('closed') || s.includes('charyeot')) return 'moa-seogi';
  if (s.includes('naranhi') || s.includes('junbi') || s.includes('ready') || s.includes('pyeonhi')) return 'naranhi-seogi';
  if (s.includes('wen-seogi')) return 'wen-seogi';
  if (s.includes('oreun-seogi')) return 'oreun-seogi';
  if (s.includes('gyeotdari')) return 'gyeotdari-seogi';
  return 'ap-seogi';
}

export function getStanceSpec(stanceId: string): StanceBiomechanicsSpec {
  const norm = normalizeStanceId(stanceId);
  return STANCE_SPECS[norm] ?? STANCE_SPECS['ap-seogi'];
}

export function isKickTechnique(techniqueId: string): boolean {
  const t = (techniqueId || '').toLowerCase();
  return (
    t.includes('chagi') ||
    t.includes('kick') ||
    t.includes('mureup') // knee strike also raises leg dynamically
  );
}

export type TechniqueArchetype =
  | 'junbi'
  | 'bo-jumeok'
  | 'arae-makgi'
  | 'momtong-makgi'
  | 'momtong-bakkat-makgi'
  | 'olgul-makgi'
  | 'sonnal-makgi'
  | 'hansonnal-makgi'
  | 'batangson-makgi'
  | 'hechyeo-makgi'
  | 'gawi-makgi'
  | 'eokgeoreo-makgi'
  | 'keumgang-makgi'
  | 'santeul-makgi'
  | 'wesanteul-makgi'
  | 'geodeureo-makgi'
  | 'momtong-jireugi'
  | 'olgul-jireugi'
  | 'dubeon-jireugi'
  | 'yeop-jireugi'
  | 'uppercut-jireugi'
  | 'jeocho-jireugi'
  | 'sonnal-mok-chigi'
  | 'jebipoom-mok-chigi'
  | 'deung-jumeok-chigi'
  | 'me-jumeok-chigi'
  | 'palkup-chigi'
  | 'pyeonsonkeut-tzireugi'
  | 'pyeonsonkeut-arae'
  | 'agwison-chigi'
  | 'keun-doltzeogi'
  | 'tongmilgi'
  | 'ap-chagi'
  | 'dollyeo-chagi'
  | 'yeop-chagi'
  | 'dwit-chagi'
  | 'pyojeok-chagi'
  | 'twieo-ap-chagi'
  | 'mureup-chigi';

export function classifyTechnique(raw: string | undefined, targetZone?: string): TechniqueArchetype {
  const t = (raw || '').toLowerCase().replace(/[_\s]+/g, '-');

  // Kicks first (canonical kukkiwon-data IDs)
  if (t.includes('dubal-dangsang') || t.includes('twieo') || t.includes('jump')) return 'twieo-ap-chagi';
  if (t.includes('pyojeok-chagi') || t.includes('crescent') || t.includes('an-chagi')) return 'pyojeok-chagi';
  if (t.includes('dollyeo-chagi') || t.includes('roundhouse')) return 'dollyeo-chagi';
  if (t.includes('dwit-chagi') || t.includes('back-kick')) return 'dwit-chagi';
  if (t.includes('yeop-chagi') || t.includes('side-kick') || t.includes('geodeup-yeop')) return 'yeop-chagi';
  if (t.includes('ap-chagi') || t.includes('front-kick') || t.includes('chagi') || t.includes('kick')) return 'ap-chagi';
  if (t.includes('mureup') || t.includes('knee')) return 'mureup-chigi';

  // Iconic composite / Dan / advanced blocks
  if (t.includes('jebipoom') || t.includes('swallow')) return 'jebipoom-mok-chigi';
  if (t.includes('keumgang') || t.includes('geumgang') || t.includes('diamond')) return 'keumgang-makgi';
  if (t.includes('wesanteul') || t.includes('oe-santeul')) return 'wesanteul-makgi';
  if (t.includes('santeul') || t.includes('mountain')) return 'santeul-makgi';
  if (t.includes('gawi') || t.includes('scissor')) return 'gawi-makgi';
  if (t.includes('otgeoreo') || t.includes('eokgeoreo') || t.includes('x-block') || t.includes('cross-block')) return 'eokgeoreo-makgi';
  if (t.includes('hechyeo') || t.includes('wedge') || t.includes('spreading')) return 'hechyeo-makgi';
  if (t.includes('geodeureo') || t.includes('assisted')) return 'geodeureo-makgi';
  if (t.includes('keun-doltzeogi') || t.includes('doltzeogi') || t.includes('hinge')) return 'keun-doltzeogi';
  if (t.includes('tongmilgi') || t.includes('push') || t.includes('nalgae')) return 'tongmilgi';
  if (t.includes('bojumeok') || t.includes('bo-jumeok') || t.includes('covered-fist')) return 'bo-jumeok';

  // Strikes & Spearhands
  if (t.includes('pyeonsonkkeut-arae') || t.includes('pyeonsonkeut-arae')) return 'pyeonsonkeut-arae';
  if (t.includes('pyeonsonkkeut') || t.includes('pyeonsonkeut') || t.includes('spearhand') || t.includes('tzireugi')) return 'pyeonsonkeut-tzireugi';
  if (t.includes('agwison') || t.includes('kaljaebi') || t.includes('arc-hand')) return 'agwison-chigi';
  if (t.includes('palkup') || t.includes('elbow')) return 'palkup-chigi';
  if (t.includes('deungjumeok') || t.includes('deung-jumeok') || t.includes('backfist')) return 'deung-jumeok-chigi';
  if (t.includes('mejumeok') || t.includes('me-jumeok') || t.includes('hammer')) return 'me-jumeok-chigi';
  if (t.includes('mok-chigi') || t.includes('sonnal-chigi') || t.includes('neck-strike')) return 'sonnal-mok-chigi';

  // Knifehand & palm blocks
  if (t.includes('hansonnal') || t.includes('single-knifehand')) return 'hansonnal-makgi';
  if (t.includes('sonnal-arae')) return 'hansonnal-makgi';
  if (t.includes('sonnal') || t.includes('knifehand')) return 'sonnal-makgi';
  if (t.includes('batangson') || t.includes('palm')) return 'batangson-makgi';

  // Standard Blocks
  if (t.includes('olgul-bakkat-makgi')) return 'olgul-makgi';
  if (t.includes('olgul-makgi') || t.includes('high-block') || t.includes('rising-block')) return 'olgul-makgi';
  if (t.includes('arae-makgi') || t.includes('low-block')) return 'arae-makgi';
  if (t.includes('bakkat-makgi') || t.includes('outer-block') || t.includes('outside-block')) return 'momtong-bakkat-makgi';
  if (t.includes('momtong-makgi') || t.includes('an-makgi') || t.includes('middle-block') || t.includes('makgi')) {
    if (targetZone === 'high') return 'olgul-makgi';
    if (targetZone === 'low') return 'arae-makgi';
    return 'momtong-makgi';
  }

  // Punches
  if (t.includes('jechin') || t.includes('jeocho') || t.includes('upset')) return 'jeocho-jireugi';
  if (t.includes('teok') || t.includes('danggyeo') || t.includes('uppercut')) return 'uppercut-jireugi';
  if (t.includes('dubeon') || t.includes('double-punch')) return 'dubeon-jireugi';
  if (t.includes('yeop-jireugi') || t.includes('side-punch')) return 'yeop-jireugi';
  if (t.includes('olgul-jireugi') || t.includes('high-punch')) return 'olgul-jireugi';
  if (t.includes('jireugi') || t.includes('punch')) {
    if (targetZone === 'high') return 'olgul-jireugi';
    return 'momtong-jireugi';
  }

  if (t.includes('junbi') || t.includes('ready') || t.includes('charyeot')) return 'junbi';

  // Fallback by targetZone
  if (targetZone === 'high') return 'olgul-makgi';
  if (targetZone === 'low') return 'arae-makgi';
  return 'momtong-jireugi';
}

// --- Pose Synthesis Engine ---

interface ArmTarget {
  wrist: Vec3; // Relative to chest center (local athlete space before yaw)
  pole: Vec3; // Elbow preference vector
  handShape: HandShape;
  handDirOffset?: Vec3; // Optional override for fingertip direction
}

/**
 * Generates an anatomically accurate 3D SkeletonPose for a given Kukkiwon step,
 * optionally at a specific motion phase `animProgress` (0 = chamber, 0.55 = peak strike/kick, 1 = crisp kime hold).
 */
export function synthesizePose(
  input: PoseQueryInput,
  animProgress = 1.0,
  breathePhase = 0
): SkeletonPose {
  const fault: VisualFaultType = input.fault ?? 'none';
  const rawSpec = getStanceSpec(input.stanceId);
  // Clone spec so fault modifiers can adjust cleanly
  const spec: StanceBiomechanicsSpec = { ...rawSpec };

  const tech = classifyTechnique(input.techniqueId, input.targetZone);
  const kickMode = isKickTechnique(input.techniqueId);

  // Determine lead side (left = -z, right = +z).
  // Convention: if handOrFoot === 'left', left side leads/strikes.
  let leadSide: 'left' | 'right' = input.handOrFoot === 'right' ? 'right' : 'left';
  if (fault === 'wrong-hand-or-stance') {
    leadSide = leadSide === 'left' ? 'right' : 'left';
    // Also noticeably corrupt stance into shallow neutral walking stance
    if (spec.canonicalId === 'ap-kubi' || spec.canonicalId === 'dwit-kubi' || spec.canonicalId === 'beom-seogi') {
      spec.stanceLengthM = 0.34;
      spec.pelvisHeightM = 0.89;
      spec.pelvisShiftX = 0;
      spec.hipYawDeg = 0;
      spec.frontHeelLifted = false;
    }
  }

  // Apply shallow-stance visual fault (classic WT Poomsae minor/major deduction!)
  if (fault === 'shallow-stance') {
    spec.stanceLengthM *= 0.54;
    spec.pelvisHeightM = Math.min(0.91, spec.pelvisHeightM + 0.145);
    spec.pelvisShiftX *= 0.35;
  }

  const sideSign = leadSide === 'right' ? 1 : -1; // +1 = right (+z), -1 = left (-z)

  // Determine exact front foot from Kukkiwon stance name ("Oen" / "왼" = Left, "Oreun" / "오른" = Right),
  // falling back cleanly to reverse-technique or lead-side convention.
  const stanceHint = `${input.stanceRoman ?? ''} ${input.stanceKo ?? ''}`.toLowerCase();
  const techRaw = (input.techniqueId || '').toLowerCase();
  const isReverseTechnique =
    techRaw.includes('baro') ||
    techRaw.includes('reverse') ||
    (tech === 'momtong-jireugi' && !techRaw.includes('bandae') && input.handOrFoot !== 'both');

  let frontFootSide: 'left' | 'right' = isReverseTechnique
    ? leadSide === 'left'
      ? 'right'
      : 'left'
    : leadSide;
  if (stanceHint.includes('oen') || stanceHint.includes('wen') || stanceHint.includes('왼') || stanceHint.includes('left')) {
    frontFootSide = 'left';
  } else if (stanceHint.includes('oreun') || stanceHint.includes('오른') || stanceHint.includes('right')) {
    frontFootSide = 'right';
  }
  const frontSign = frontFootSide === 'right' ? 1 : -1;

  // Breathing & off-balance wobble
  const breatheY = Math.sin(breathePhase * 2.1) * 0.006;
  let torsoPitchDeg = 0;
  let torsoRollDeg = 0;

  if (fault === 'off-balance-lean') {
    torsoPitchDeg = 17 + Math.sin(breathePhase * 6.5) * 4.5;
    torsoRollDeg = 11 * sideSign + Math.cos(breathePhase * 5.2) * 5.0;
  } else if (fault === 'missed-kihap') {
    torsoPitchDeg = 6; // slumped low-energy posture
  }

  // --- Kick / Jump Motion Envelopes ---
  let jumpY = 0;
  let kickExtension = 0; // 0 = planted, 0.35 = chambered, 1.0 = full extension
  let kickChamber = 0;

  if (kickMode) {
    // During playback/execution (0 -> 1):
    // 0.00 -> 0.28: crisp knee chamber
    // 0.28 -> 0.65: explosive full extension (holds peak around 0.55..0.72 so viewer sees the kick clearly!)
    // 0.65 -> 1.00: hold impressive kick peak at ~0.88 if paused/studying a kick step!
    // Wait: in Study Mode, when a step IS a kick, pausing at progress=1.0 should display the iconic extended kick silhouette!
    // So 0 -> 0.32 = chamber, 0.32 -> 0.72 = snap to 1.0, 0.72 -> 1.0 = crisp 0.96 kime hold!
    if (animProgress < 0.32) {
      kickChamber = animProgress / 0.32;
      kickExtension = 0;
    } else if (animProgress < 0.7) {
      kickChamber = 1.0;
      const k = (animProgress - 0.32) / 0.38;
      kickExtension = 1 - Math.pow(1 - k, 3);
    } else {
      kickChamber = 1.0;
      kickExtension = 0.97;
    }

    if (fault === 'dropped-chamber') {
      kickExtension *= 0.62;
      kickChamber *= 0.55;
    }

    if (tech === 'twieo-ap-chagi') {
      // Airborne jumping arc — holds airborne peak when viewing kick frame
      const airEnv = animProgress < 0.7 ? Math.sin(clamp(animProgress / 0.7, 0, 1) * (Math.PI * 0.5)) : 0.92;
      jumpY = airEnv * (fault === 'dropped-chamber' ? 0.14 : 0.38);
    }
  }

  // --- Pelvis & Spine ---
  let hipYawDeg = spec.hipYawDeg * -frontSign;
  if (tech === 'yeop-chagi' || tech === 'dollyeo-chagi' || tech === 'dwit-chagi') {
    hipYawDeg = lerp(hipYawDeg, tech === 'dwit-chagi' ? -135 * sideSign : -78 * sideSign, kickChamber);
    torsoPitchDeg += lerp(0, tech === 'dwit-chagi' ? 20 : -18, kickExtension);
    torsoRollDeg += lerp(0, -14 * sideSign, kickExtension);
  } else if (tech === 'ap-chagi' || tech === 'twieo-ap-chagi' || tech === 'pyojeok-chagi') {
    hipYawDeg = lerp(hipYawDeg, -18 * sideSign, kickChamber);
    torsoPitchDeg += lerp(0, -10, kickExtension);
  } else if (tech === 'momtong-jireugi' || tech === 'olgul-jireugi' || tech === 'dubeon-jireugi') {
    // Square hips for full Kukkiwon punch power!
    hipYawDeg *= 0.35;
  } else if (tech === 'yeop-jireugi') {
    hipYawDeg = -75 * sideSign;
  } else if (tech === 'sonnal-makgi' || spec.canonicalId === 'dwit-kubi') {
    hipYawDeg = -58 * frontSign;
  }

  const pelvisY = (kickMode ? Math.max(0.84, spec.pelvisHeightM) : spec.pelvisHeightM) + jumpY + breatheY;
  const pelvisX = kickMode ? lerp(spec.pelvisShiftX, -0.06, kickChamber) : spec.pelvisShiftX;
  const pelvis = v3(pelvisX, pelvisY, 0);

  // Spine leaning from torsoPitchDeg & torsoRollDeg
  const pitchRad = (torsoPitchDeg * Math.PI) / 180;
  const rollRad = (torsoRollDeg * Math.PI) / 180;
  const spineUp = v3(Math.sin(pitchRad), Math.cos(pitchRad) * Math.cos(rollRad), Math.sin(rollRad));

  const waist = add3(pelvis, scale3(spineUp, SEG.WAIST_H));
  const chest = add3(waist, scale3(spineUp, SEG.CHEST_H));
  const neck = add3(chest, scale3(spineUp, SEG.NECK_H));
  const head = add3(neck, v3(spineUp.x * 0.4 * SEG.HEAD_OFFSET, SEG.HEAD_OFFSET, spineUp.z * 0.3 * SEG.HEAD_OFFSET));

  // Hip & Shoulder sockets rotated by hipYawDeg / torsoYawDeg
  const torsoYawDeg = hipYawDeg * 0.85;
  const leftHipOffset = rotateY(v3(0, -0.02, -SEG.PELVIS_HALF_W), hipYawDeg);
  const rightHipOffset = rotateY(v3(0, -0.02, SEG.PELVIS_HALF_W), hipYawDeg);
  const leftHip = add3(pelvis, leftHipOffset);
  const rightHip = add3(pelvis, rightHipOffset);

  const leftShoulderOffset = rotateY(v3(0, 0.08, -SEG.SHOULDER_HALF_W), torsoYawDeg);
  const rightShoulderOffset = rotateY(v3(0, 0.08, SEG.SHOULDER_HALF_W), torsoYawDeg);
  const leftShoulder = add3(chest, leftShoulderOffset);
  const rightShoulder = add3(chest, rightShoulderOffset);

  // --- Lower Body (Planted Stance Feet OR Dynamic Kicks) ---
  const halfLen = spec.stanceLengthM * 0.5;
  const halfWid = spec.stanceWidthM * 0.5;

  // Compute default foot placements (front vs rear)
  const frontFootX = halfLen;
  const rearFootX = -halfLen;
  let frontFootZ = frontSign * halfWid;
  let rearFootZ = -frontSign * halfWid;

  if (spec.canonicalId === 'dwit-kubi') {
    // Heels aligned on same line (authentic L-stance!)
    frontFootZ = 0;
    rearFootZ = 0;
  } else if (spec.crossedRear) {
    // Kkoa-seogi: rear foot crosses behind front leg to the front leg's side
    rearFootZ = frontSign * (halfWid + 0.12);
    frontFootZ = frontSign * 0.02;
  }

  let leftAnkleTarget =
    frontFootSide === 'left'
      ? v3(frontFootX, SEG.ANKLE_H + (spec.frontHeelLifted ? 0.06 : 0), frontFootZ)
      : v3(rearFootX, SEG.ANKLE_H + (spec.rearHeelLifted ? 0.055 : 0), rearFootZ);

  let rightAnkleTarget =
    frontFootSide === 'right'
      ? v3(frontFootX, SEG.ANKLE_H + (spec.frontHeelLifted ? 0.06 : 0), frontFootZ)
      : v3(rearFootX, SEG.ANKLE_H + (spec.rearHeelLifted ? 0.055 : 0), rearFootZ);

  let leftFootYaw = frontFootSide === 'left' ? spec.frontFootAngleDeg : -spec.rearFootAngleDeg;
  let rightFootYaw = frontFootSide === 'right' ? -spec.frontFootAngleDeg : spec.rearFootAngleDeg;

  // Pole hints for knees (forward & slightly outward)
  let leftKneePole = rotateY(v3(0.8, 0.08, -0.35), leftFootYaw * 0.5);
  let rightKneePole = rotateY(v3(0.8, 0.08, 0.35), rightFootYaw * 0.5);

  if (spec.canonicalId === 'juchum-seogi') {
    leftKneePole = v3(0.75, 0.1, -0.65);
    rightKneePole = v3(0.75, 0.1, 0.65);
  }

  // Hakdari-seogi (Crane Stance — raised foot tucked cleanly to supporting knee!)
  if (spec.oneLegRaised) {
    const raiseRight = leadSide === 'right';
    if (raiseRight) {
      leftAnkleTarget = v3(0, SEG.ANKLE_H, -0.04);
      rightAnkleTarget = v3(0.06, 0.48, 0.09);
      rightKneePole = v3(0.6, 0.5, 0.7);
      rightFootYaw = -20;
    } else {
      rightAnkleTarget = v3(0, SEG.ANKLE_H, 0.04);
      leftAnkleTarget = v3(0.06, 0.48, -0.09);
      leftKneePole = v3(0.6, 0.5, -0.7);
      leftFootYaw = 20;
    }
  }

  // Dynamic Kicks!
  let activeLimb: SkeletonPose['activeLimb'] =
    input.handOrFoot === 'both' ? 'both-arms' : leadSide === 'left' ? 'left-arm' : 'right-arm';

  if (kickMode) {
    const kickingRight = leadSide === 'right';
    activeLimb = kickingRight ? 'right-leg' : 'left-leg';
    const kSign = kickingRight ? 1 : -1;

    // Supporting foot grounds squarely beneath pelvis (or tucks cleanly on jumping kick!)
    const supportTarget =
      tech === 'twieo-ap-chagi'
        ? v3(-0.18, 0.44 + jumpY * 0.45, -kSign * 0.14)
        : v3(-0.08, SEG.ANKLE_H, -kSign * 0.06);

    // Kicking ankle moves from chamber -> peak target
    const targetH =
      input.targetZone === 'high'
        ? 1.54
        : input.targetZone === 'low'
        ? 0.78
        : 1.24;
    const faultHeightDrop = fault === 'dropped-chamber' ? -0.34 : 0;

    let chamberAnkle = v3(0.24, 0.74 + jumpY, kSign * 0.14);
    let peakAnkle = v3(0.84, targetH + jumpY * 0.5 + faultHeightDrop, kSign * 0.05);
    let kickPole = v3(0.55, 0.85, kSign * 0.15);

    if (tech === 'dollyeo-chagi') {
      // Sweeping roundhouse chamber (horizontal shin!) -> diagonal whip!
      chamberAnkle = v3(0.18, 0.88, kSign * 0.36);
      peakAnkle = v3(0.82, targetH + 0.14 + faultHeightDrop, -kSign * 0.14);
      kickPole = v3(0.25, 0.45, kSign * 0.92);
    } else if (tech === 'yeop-chagi' || tech === 'dwit-chagi') {
      // Side / Spinning Back kick: tight knee chamber -> linear heel thrust!
      chamberAnkle = v3(0.12, 0.82, kSign * 0.22);
      peakAnkle = v3(0.90, Math.max(1.12, targetH + faultHeightDrop), kSign * 0.04);
      kickPole = v3(0.15, 0.88, kSign * 0.45);
    } else if (tech === 'pyojeok-chagi') {
      // Crescent target kick sweeping up to opposite palm!
      chamberAnkle = v3(0.32, 0.76, kSign * 0.32);
      peakAnkle = v3(0.68, 1.38 + faultHeightDrop, -kSign * 0.08);
      kickPole = v3(0.45, 0.75, kSign * 0.35);
    } else if (tech === 'mureup-chigi') {
      // Explosive knee strike!
      chamberAnkle = v3(0.16, 0.62, kSign * 0.12);
      peakAnkle = v3(0.26, 0.82, kSign * 0.08);
      kickPole = v3(0.9, 0.55, 0);
    }

    const kickAnkle =
      kickExtension > 0
        ? lerp3(chamberAnkle, peakAnkle, kickExtension)
        : lerp3(kickingRight ? rightAnkleTarget : leftAnkleTarget, chamberAnkle, kickChamber);

    if (kickingRight) {
      leftAnkleTarget = supportTarget;
      rightAnkleTarget = kickAnkle;
      rightKneePole = kickPole;
      leftFootYaw = tech === 'dollyeo-chagi' || tech === 'yeop-chagi' ? -125 : -35;
      rightFootYaw = tech === 'yeop-chagi' ? 90 : 0;
    } else {
      rightAnkleTarget = supportTarget;
      leftAnkleTarget = kickAnkle;
      leftKneePole = kickPole;
      rightFootYaw = tech === 'dollyeo-chagi' || tech === 'yeop-chagi' ? 125 : 35;
      leftFootYaw = tech === 'yeop-chagi' ? -90 : 0;
    }
  }

  // Solve Leg IK
  const leftLegIK = solveTwoBoneIK(leftHip, leftAnkleTarget, SEG.THIGH, SEG.SHIN, leftKneePole);
  const rightLegIK = solveTwoBoneIK(rightHip, rightAnkleTarget, SEG.THIGH, SEG.SHIN, rightKneePole);

  // Foot geometry (heel + toes oriented cleanly)
  const buildFoot = (
    ankle: Vec3,
    knee: Vec3,
    yawDeg: number,
    heelLifted: boolean,
    isKicking: boolean
  ): { tip: Vec3; heel: Vec3 } => {
    if (isKicking) {
      const shinDir = norm3(sub3(ankle, knee));
      const tip = add3(ankle, scale3(shinDir, SEG.FOOT_LEN * 0.85));
      const heel = add3(ankle, scale3(shinDir, -0.05));
      return { tip, heel };
    }
    const fwd = rotateY(v3(1, 0, 0), yawDeg);
    const groundY = 0.012;
    if (heelLifted) {
      const tip = v3(ankle.x + fwd.x * (SEG.FOOT_LEN * 0.65), groundY, ankle.z + fwd.z * (SEG.FOOT_LEN * 0.65));
      const heel = v3(ankle.x - fwd.x * 0.06, ankle.y - 0.02, ankle.z - fwd.z * 0.06);
      return { tip, heel };
    }
    const tip = v3(ankle.x + fwd.x * (SEG.FOOT_LEN * 0.78), groundY, ankle.z + fwd.z * (SEG.FOOT_LEN * 0.78));
    const heel = v3(ankle.x - fwd.x * (SEG.FOOT_LEN * 0.25), groundY, ankle.z - fwd.z * (SEG.FOOT_LEN * 0.25));
    return { tip, heel };
  };

  const leftFoot = buildFoot(
    leftLegIK.end,
    leftLegIK.mid,
    leftFootYaw,
    (frontFootSide === 'left' && !!spec.frontHeelLifted) || (frontFootSide === 'right' && !!spec.rearHeelLifted),
    kickMode && leadSide === 'left' && kickChamber > 0.2
  );
  const rightFoot = buildFoot(
    rightLegIK.end,
    rightLegIK.mid,
    rightFootYaw,
    (frontFootSide === 'right' && !!spec.frontHeelLifted) || (frontFootSide === 'left' && !!spec.rearHeelLifted),
    kickMode && leadSide === 'right' && kickChamber > 0.2
  );

  // --- Upper Body (Arms, Blocks, Punches, Strikes & Chamber Motion) ---
  // Compute both final pose (`finalLead`, `finalSupport`) and chamber pose (`chamberLead`, `chamberSupport`)
  // in chest-relative coordinates, then blend via crisp martial-arts kime curve!
  const { leadFinal, supportFinal, leadChamber, supportChamber, bothActive } = buildArmTargets(
    tech,
    sideSign,
    input.targetZone,
    fault
  );

  if (bothActive && !kickMode) {
    activeLimb = 'both-arms';
  }

  // Crisp kime animation curve for upper body
  let armT = animProgress;
  if (fault === 'hesitation-pause') {
    // Noticeable awkward freeze/stutter mid-motion
    armT = animProgress < 0.35 ? animProgress * 1.1 : animProgress < 0.62 ? 0.38 : 0.38 + ((animProgress - 0.62) / 0.38) * 0.62;
  } else {
    // Martial arts snap: slight chamber prep (0..0.22), rapid explosive acceleration (0.22..0.72), solid kime hold
    if (animProgress < 0.22) {
      armT = (animProgress / 0.22) * 0.14;
    } else if (animProgress < 0.75) {
      const k = (animProgress - 0.22) / 0.53;
      const easeOut = 1 - Math.pow(1 - k, 3.2);
      armT = 0.14 + easeOut * 0.86;
    } else {
      armT = 1.0;
    }
  }

  const leadCurrWristRel = lerp3(leadChamber.wrist, leadFinal.wrist, armT);
  const supportCurrWristRel = lerp3(supportChamber.wrist, supportFinal.wrist, armT);
  const leadPole = lerp3(leadChamber.pole, leadFinal.pole, armT);
  const supportPole = lerp3(supportChamber.pole, supportFinal.pole, armT);

  // Apply mild torso yaw rotation to chest-relative targets so arm targets stay cohesive with rotated torso
  const leadWorldWrist = add3(chest, rotateY(leadCurrWristRel, torsoYawDeg * 0.35));
  const supportWorldWrist = add3(chest, rotateY(supportCurrWristRel, torsoYawDeg * 0.35));

  const leftWristTarget = leadSide === 'left' ? leadWorldWrist : supportWorldWrist;
  const rightWristTarget = leadSide === 'right' ? leadWorldWrist : supportWorldWrist;
  const leftArmPole = rotateY(leadSide === 'left' ? leadPole : supportPole, torsoYawDeg * 0.35);
  const rightArmPole = rotateY(leadSide === 'right' ? leadPole : supportPole, torsoYawDeg * 0.35);

  const leftArmIK = solveTwoBoneIK(leftShoulder, leftWristTarget, SEG.UPPER_ARM, SEG.FOREARM, leftArmPole);
  const rightArmIK = solveTwoBoneIK(rightShoulder, rightWristTarget, SEG.UPPER_ARM, SEG.FOREARM, rightArmPole);

  const handShapeLeft = leadSide === 'left' ? leadFinal.handShape : supportFinal.handShape;
  const handShapeRight = leadSide === 'right' ? leadFinal.handShape : supportFinal.handShape;

  const leftHandLen = handShapeLeft === 'fist' ? SEG.HAND_FIST : SEG.HAND_OPEN;
  const rightHandLen = handShapeRight === 'fist' ? SEG.HAND_FIST : SEG.HAND_OPEN;

  const leftForearmDir = norm3(sub3(leftArmIK.end, leftArmIK.mid));
  const rightForearmDir = norm3(sub3(rightArmIK.end, rightArmIK.mid));

  const leftHandTip = add3(leftArmIK.end, scale3(leftForearmDir, leftHandLen));
  const rightHandTip = add3(rightArmIK.end, scale3(rightForearmDir, rightHandLen));

  return {
    pelvis,
    waist,
    chest,
    neck,
    head,
    leftShoulder,
    leftElbow: leftArmIK.mid,
    leftWrist: leftArmIK.end,
    leftHandTip,
    rightShoulder,
    rightElbow: rightArmIK.mid,
    rightWrist: rightArmIK.end,
    rightHandTip,
    leftHip,
    leftKnee: leftLegIK.mid,
    leftAnkle: leftLegIK.end,
    leftFootTip: leftFoot.tip,
    leftHeel: leftFoot.heel,
    rightHip,
    rightKnee: rightLegIK.mid,
    rightAnkle: rightLegIK.end,
    rightFootTip: rightFoot.tip,
    rightHeel: rightFoot.heel,
    torsoYawDeg,
    torsoPitchDeg,
    torsoRollDeg,
    handShapeLeft,
    handShapeRight,
    activeLimb,
    isAirborne: jumpY > 0.05,
    stanceSpec: spec,
  };
}

function buildArmTargets(
  tech: TechniqueArchetype,
  s: number, // +1 if lead is right, -1 if lead is left
  targetZone: 'low' | 'middle' | 'high' | 'neutral' | undefined,
  fault: VisualFaultType
): {
  leadFinal: ArmTarget;
  supportFinal: ArmTarget;
  leadChamber: ArmTarget;
  supportChamber: ArmTarget;
  bothActive: boolean;
} {
  // Standard Kukkiwon pulling hand (Hikite / Dang-gigi) locked tight above belt hip
  const hikite = (side: number): ArmTarget => ({
    wrist: v3(-0.02, -0.22, side * 0.21),
    pole: v3(-0.85, -0.25, side * 0.45),
    handShape: 'fist',
  });

  // Compact sparring / kicking guard
  const guardArm = (side: number, front: boolean): ArmTarget => ({
    wrist: v3(front ? 0.32 : 0.22, front ? 0.04 : -0.04, side * 0.16),
    pole: v3(-0.2, -0.85, side * 0.45),
    handShape: 'fist',
  });

  // Default chamber poses
  let leadChamber: ArmTarget = {
    wrist: v3(0.14, 0.06, -s * 0.12),
    pole: v3(-0.1, -0.7, s * 0.5),
    handShape: 'fist',
  };
  let supportChamber: ArmTarget = {
    wrist: v3(0.32, -0.06, -s * 0.08),
    pole: v3(-0.1, -0.6, -s * 0.5),
    handShape: 'fist',
  };

  let leadFinal: ArmTarget;
  let supportFinal: ArmTarget = hikite(-s);
  let bothActive = false;

  switch (tech) {
    case 'junbi':
      bothActive = true;
      leadFinal = {
        wrist: v3(0.24, -0.24, s * 0.07),
        pole: v3(0.1, -0.6, s * 0.8),
        handShape: 'fist',
      };
      supportFinal = {
        wrist: v3(0.24, -0.24, -s * 0.07),
        pole: v3(0.1, -0.6, -s * 0.8),
        handShape: 'fist',
      };
      leadChamber = { ...leadFinal, wrist: v3(0.2, -0.02, s * 0.08) };
      supportChamber = { ...supportFinal, wrist: v3(0.2, -0.02, -s * 0.08) };
      break;

    case 'bo-jumeok':
      // Covered fist ready stance at chin/philtrum height (Taegeuk 7 / Koryo)
      bothActive = true;
      leadFinal = {
        wrist: v3(0.26, 0.12, 0.01 * s),
        pole: v3(0.05, -0.7, s * 0.85),
        handShape: 'fist',
      };
      supportFinal = {
        wrist: v3(0.28, 0.12, -0.01 * s),
        pole: v3(0.05, -0.7, -s * 0.85),
        handShape: 'palm',
      };
      leadChamber = { ...leadFinal, wrist: v3(0.22, -0.2, s * 0.08) };
      supportChamber = { ...supportFinal, wrist: v3(0.22, -0.2, -s * 0.08) };
      break;

    case 'arae-makgi':
      leadChamber = {
        wrist: v3(0.12, 0.18, -s * 0.16), // Opposite shoulder chamber
        pole: v3(0.2, -0.5, s * 0.7),
        handShape: 'fist',
      };
      leadFinal = {
        wrist: v3(0.42, -0.34, s * 0.13), // Crisp diagonal sweep over front thigh
        pole: v3(0.05, -0.4, s * 0.8),
        handShape: 'fist',
      };
      break;

    case 'momtong-makgi':
      leadChamber = {
        wrist: v3(0.08, 0.08, s * 0.34), // Outer ear/shoulder chamber
        pole: v3(-0.1, -0.7, s * 0.8),
        handShape: 'fist',
      };
      leadFinal = {
        wrist: v3(0.38, 0.07, -s * 0.02), // Centerline solar plexus block, fist at shoulder height
        pole: v3(0.05, -0.88, s * 0.45),
        handShape: 'fist',
      };
      break;

    case 'momtong-bakkat-makgi':
      leadChamber = {
        wrist: v3(0.14, -0.14, -s * 0.18),
        pole: v3(-0.1, -0.7, s * 0.5),
        handShape: 'fist',
      };
      leadFinal = {
        wrist: v3(0.36, 0.09, s * 0.24), // Sweeping outer forearm block to shoulder width
        pole: v3(0.0, -0.82, s * 0.55),
        handShape: 'fist',
      };
      break;

    case 'olgul-makgi':
      leadChamber = {
        wrist: v3(0.18, -0.22, -s * 0.12), // Low cross-waist chamber
        pole: v3(0.1, -0.6, s * 0.6),
        handShape: 'fist',
      };
      leadFinal = {
        wrist: v3(0.30, 0.44, -s * 0.03), // Diagonal bar above forehead!
        pole: v3(0.22, 0.35, s * 0.92),
        handShape: 'fist',
      };
      break;

    case 'sonnal-makgi':
      // Iconic Double Knifehand Guarding Block (Dwit-kubi)
      bothActive = true;
      leadChamber = {
        wrist: v3(0.06, 0.16, -s * 0.18),
        pole: v3(-0.2, -0.5, s * 0.6),
        handShape: 'knifehand',
      };
      supportChamber = {
        wrist: v3(0.10, -0.14, -s * 0.22),
        pole: v3(-0.2, -0.6, -s * 0.6),
        handShape: 'knifehand',
      };
      leadFinal = {
        wrist: v3(0.45, 0.06, s * 0.12),
        pole: v3(0.05, -0.8, s * 0.6),
        handShape: 'knifehand',
      };
      supportFinal = {
        wrist: v3(0.24, -0.08, -s * 0.02), // Guarding solar plexus!
        pole: v3(-0.25, -0.7, -s * 0.7),
        handShape: 'knifehand',
      };
      break;

    case 'hansonnal-makgi':
      leadFinal = {
        wrist:
          targetZone === 'low'
            ? v3(0.43, -0.32, s * 0.14)
            : targetZone === 'high'
            ? v3(0.30, 0.42, -s * 0.02)
            : v3(0.38, 0.08, s * 0.22),
        pole: targetZone === 'high' ? v3(0.2, 0.35, s * 0.9) : v3(0.0, -0.8, s * 0.6),
        handShape: 'knifehand',
      };
      break;

    case 'batangson-makgi':
      leadFinal = {
        wrist: v3(0.38, 0.02, -s * 0.01),
        pole: v3(0.0, -0.88, s * 0.5),
        handShape: 'palm',
      };
      break;

    case 'hechyeo-makgi':
      // Symmetrical double wedge block
      bothActive = true;
      const hY = targetZone === 'low' ? -0.32 : 0.08;
      leadChamber = { wrist: v3(0.22, -0.02, -s * 0.05), pole: v3(0, -0.8, s * 0.6), handShape: 'fist' };
      supportChamber = { wrist: v3(0.22, -0.02, s * 0.05), pole: v3(0, -0.8, -s * 0.6), handShape: 'fist' };
      leadFinal = { wrist: v3(0.38, hY, s * 0.30), pole: v3(0.0, -0.75, s * 0.8), handShape: 'fist' };
      supportFinal = { wrist: v3(0.38, hY, -s * 0.30), pole: v3(0.0, -0.75, -s * 0.8), handShape: 'fist' };
      break;

    case 'gawi-makgi':
      // Taegeuk 7 Scissor Block: one middle outer block + one low block simultaneously!
      bothActive = true;
      leadFinal = { wrist: v3(0.38, 0.08, s * 0.22), pole: v3(0, -0.8, s * 0.65), handShape: 'fist' };
      supportFinal = { wrist: v3(0.42, -0.33, -s * 0.14), pole: v3(0.05, -0.4, -s * 0.75), handShape: 'fist' };
      leadChamber = { wrist: v3(0.2, -0.05, -s * 0.12), pole: v3(0, -0.8, s * 0.5), handShape: 'fist' };
      supportChamber = { wrist: v3(0.18, 0.16, s * 0.12), pole: v3(0, -0.6, -s * 0.5), handShape: 'fist' };
      break;

    case 'eokgeoreo-makgi':
      // X-Fist Cross Block
      bothActive = true;
      const xY = targetZone === 'high' ? 0.42 : -0.32;
      leadFinal = { wrist: v3(0.36, xY, -s * 0.02), pole: v3(0.1, xY > 0 ? 0.2 : -0.7, s * 0.85), handShape: 'fist' };
      supportFinal = { wrist: v3(0.34, xY, s * 0.02), pole: v3(0.1, xY > 0 ? 0.2 : -0.7, -s * 0.85), handShape: 'fist' };
      break;

    case 'keumgang-makgi':
      // Iconic Diamond Block: high rising block + low/middle outer block!
      bothActive = true;
      leadFinal = {
        wrist: v3(0.30, 0.44, -s * 0.02),
        pole: v3(0.22, 0.35, s * 0.92),
        handShape: 'fist',
      };
      supportFinal = {
        wrist: targetZone === 'low' ? v3(0.40, -0.34, -s * 0.18) : v3(0.36, 0.06, -s * 0.26),
        pole: v3(0, -0.7, -s * 0.85),
        handShape: 'fist',
      };
      break;

    case 'santeul-makgi':
      // Iconic Mountain Block (山): wide twin outer raised blocks!
      bothActive = true;
      leadFinal = { wrist: v3(0.16, 0.32, s * 0.40), pole: v3(-0.05, -0.4, s * 0.95), handShape: 'fist' };
      supportFinal = { wrist: v3(0.16, 0.32, -s * 0.40), pole: v3(-0.05, -0.4, -s * 0.95), handShape: 'fist' };
      leadChamber = { wrist: v3(0.22, -0.05, -s * 0.08), pole: v3(0, -0.8, s * 0.6), handShape: 'fist' };
      supportChamber = { wrist: v3(0.22, -0.05, s * 0.08), pole: v3(0, -0.8, -s * 0.6), handShape: 'fist' };
      break;

    case 'wesanteul-makgi':
      // Single Mountain Block (Taegeuk 8 / Dan): one wide outer high-mid block + opposite low outer block!
      bothActive = true;
      leadFinal = { wrist: v3(0.24, 0.30, s * 0.36), pole: v3(-0.05, -0.35, s * 0.92), handShape: 'fist' };
      supportFinal = { wrist: v3(0.40, -0.34, -s * 0.16), pole: v3(0.05, -0.4, -s * 0.8), handShape: 'fist' };
      break;

    case 'keun-doltzeogi':
      // Keumgang Large Hinge: dramatic twin vertical sweep pushing one high palm + one low palm!
      bothActive = true;
      leadFinal = { wrist: v3(0.42, 0.24, s * 0.16), pole: v3(0.05, -0.5, s * 0.85), handShape: 'palm' };
      supportFinal = { wrist: v3(0.38, -0.26, -s * 0.14), pole: v3(0.05, -0.6, -s * 0.85), handShape: 'palm' };
      break;

    case 'pyeonsonkeut-arae':
      // Low downward spearhand thrust (Koryo / Dan forms)
      bothActive = true;
      leadFinal = { wrist: v3(0.46, -0.36, s * 0.06), pole: v3(0.05, -0.5, s * 0.7), handShape: 'spearhand' };
      supportFinal = { wrist: v3(0.22, 0.06, -s * 0.16), pole: v3(-0.2, -0.7, -s * 0.7), handShape: 'knifehand' };
      break;

    case 'geodeureo-makgi':
      // Assisted Forearm Block (Taegeuk 8): lead forearm backed by support fist at elbow!
      bothActive = true;
      leadFinal = {
        wrist: targetZone === 'low' ? v3(0.42, -0.30, s * 0.14) : v3(0.40, 0.08, s * 0.20),
        pole: v3(0, -0.8, s * 0.65),
        handShape: 'fist',
      };
      supportFinal = {
        wrist: targetZone === 'low' ? v3(0.24, -0.14, s * 0.04) : v3(0.26, -0.08, s * 0.10),
        pole: v3(-0.15, -0.8, -s * 0.6),
        handShape: 'fist',
      };
      break;

    case 'tongmilgi':
      // Koryo Slow Concentric Push
      bothActive = true;
      leadFinal = { wrist: v3(0.46, 0.04, s * 0.10), pole: v3(-0.1, -0.65, s * 0.7), handShape: 'palm' };
      supportFinal = { wrist: v3(0.46, 0.04, -s * 0.10), pole: v3(-0.1, -0.65, -s * 0.7), handShape: 'palm' };
      leadChamber = { wrist: v3(0.16, 0.02, s * 0.14), pole: v3(-0.4, -0.5, s * 0.8), handShape: 'palm' };
      supportChamber = { wrist: v3(0.16, 0.02, -s * 0.14), pole: v3(-0.4, -0.5, -s * 0.8), handShape: 'palm' };
      break;

    case 'momtong-jireugi':
      leadChamber = hikite(s);
      supportChamber = { wrist: v3(0.42, -0.02, -s * 0.08), pole: v3(0, -0.7, -s * 0.5), handShape: 'fist' };
      leadFinal = {
        wrist: v3(0.54, -0.03, 0.0), // Full straight extension to solar plexus centerline!
        pole: v3(-0.15, -0.85, s * 0.45),
        handShape: 'fist',
      };
      break;

    case 'olgul-jireugi':
      leadChamber = hikite(s);
      leadFinal = {
        wrist: v3(0.52, 0.22, 0.0), // High punch aimed squarely at philtrum!
        pole: v3(-0.15, -0.75, s * 0.45),
        handShape: 'fist',
      };
      break;

    case 'dubeon-jireugi':
      bothActive = true;
      // Chamber shows first punch extended while second chambers, then snaps into second punch!
      leadChamber = hikite(s);
      supportChamber = { wrist: v3(0.52, -0.02, 0), pole: v3(-0.15, -0.85, -s * 0.45), handShape: 'fist' };
      leadFinal = { wrist: v3(0.55, -0.02, 0), pole: v3(-0.15, -0.85, s * 0.45), handShape: 'fist' };
      supportFinal = hikite(-s);
      break;

    case 'yeop-jireugi':
      leadChamber = hikite(s);
      leadFinal = {
        wrist: v3(0.10, -0.02, s * 0.56), // Side punch along lateral plane!
        pole: v3(-0.35, -0.75, s * 0.25),
        handShape: 'fist',
      };
      break;

    case 'uppercut-jireugi':
      bothActive = true;
      leadChamber = { wrist: v3(0.14, -0.26, s * 0.16), pole: v3(-0.3, -0.8, s * 0.5), handShape: 'fist' };
      leadFinal = { wrist: v3(0.38, 0.20, 0.0), pole: v3(0.0, -0.95, s * 0.35), handShape: 'fist' };
      supportFinal = { wrist: v3(0.20, 0.08, -s * 0.18), pole: v3(-0.4, -0.5, -s * 0.8), handShape: 'fist' };
      break;

    case 'jeocho-jireugi':
      bothActive = true;
      leadFinal = { wrist: v3(0.46, -0.08, s * 0.11), pole: v3(-0.2, -0.9, s * 0.45), handShape: 'fist' };
      supportFinal = { wrist: v3(0.46, -0.08, -s * 0.11), pole: v3(-0.2, -0.9, -s * 0.45), handShape: 'fist' };
      leadChamber = hikite(s);
      supportChamber = hikite(-s);
      break;

    case 'sonnal-mok-chigi':
      leadChamber = { wrist: v3(0.10, 0.20, -s * 0.18), pole: v3(0.1, 0.1, s * 0.8), handShape: 'knifehand' };
      leadFinal = { wrist: v3(0.48, 0.19, s * 0.06), pole: v3(0.05, -0.35, s * 0.9), handShape: 'knifehand' };
      break;

    case 'jebipoom-mok-chigi':
      // Iconic Swallow-Form Strike (Taegeuk 4 / Taebaek): High knifehand block + Neck knifehand strike!
      bothActive = true;
      leadFinal = { wrist: v3(0.48, 0.18, s * 0.06), pole: v3(0.05, -0.3, s * 0.9), handShape: 'knifehand' };
      supportFinal = { wrist: v3(0.30, 0.44, s * 0.03), pole: v3(0.22, 0.35, -s * 0.92), handShape: 'knifehand' };
      leadChamber = { wrist: v3(0.12, 0.14, -s * 0.14), pole: v3(0, -0.3, s * 0.8), handShape: 'knifehand' };
      supportChamber = { wrist: v3(0.16, -0.16, s * 0.10), pole: v3(0, -0.6, -s * 0.7), handShape: 'knifehand' };
      break;

    case 'deung-jumeok-chigi':
      leadChamber = { wrist: v3(0.20, 0.05, -s * 0.14), pole: v3(0.25, -0.6, s * 0.6), handShape: 'fist' };
      leadFinal = { wrist: v3(0.50, 0.22, s * 0.04), pole: v3(0.15, -0.5, s * 0.85), handShape: 'fist' };
      break;

    case 'me-jumeok-chigi':
      leadChamber = { wrist: v3(0.18, 0.42, s * 0.14), pole: v3(0.2, 0.6, s * 0.7), handShape: 'fist' };
      leadFinal = { wrist: v3(0.42, -0.02, 0.0), pole: v3(0.05, -0.7, s * 0.7), handShape: 'fist' };
      break;

    case 'palkup-chigi':
      bothActive = true;
      leadChamber = { wrist: v3(0.16, 0.10, s * 0.36), pole: v3(-0.1, 0.1, s * 0.95), handShape: 'fist' };
      // Bent elbow driving forcefully forward-inward across chest!
      leadFinal = { wrist: v3(0.22, 0.06, -s * 0.12), pole: v3(0.85, 0.15, s * 0.5), handShape: 'fist' };
      supportFinal = { wrist: v3(0.38, 0.07, -s * 0.02), pole: v3(0.1, -0.7, -s * 0.75), handShape: 'palm' };
      break;

    case 'pyeonsonkeut-tzireugi':
      bothActive = true;
      leadChamber = { wrist: v3(0.04, -0.18, s * 0.20), pole: v3(-0.8, -0.3, s * 0.5), handShape: 'spearhand' };
      leadFinal = { wrist: v3(0.56, -0.03, 0.0), pole: v3(-0.15, -0.85, s * 0.45), handShape: 'spearhand' };
      // Support palm neatly under thrusting elbow!
      supportFinal = { wrist: v3(0.26, -0.10, s * 0.06), pole: v3(-0.2, -0.85, -s * 0.6), handShape: 'palm' };
      break;

    case 'agwison-chigi':
      leadChamber = hikite(s);
      leadFinal = { wrist: v3(0.52, 0.19, 0.0), pole: v3(-0.1, -0.75, s * 0.55), handShape: 'arc' };
      break;

    case 'pyojeok-chagi':
      // Open target palm held out for crescent kick slap!
      bothActive = true;
      leadFinal = guardArm(s, false);
      supportFinal = { wrist: v3(0.48, 0.08, -s * 0.06), pole: v3(0, -0.7, -s * 0.65), handShape: 'palm' };
      leadChamber = leadFinal;
      supportChamber = supportFinal;
      break;

    case 'ap-chagi':
    case 'dollyeo-chagi':
    case 'yeop-chagi':
    case 'twieo-ap-chagi':
    case 'mureup-chigi':
    default:
      leadFinal = guardArm(s, true);
      supportFinal = guardArm(-s, false);
      leadChamber = leadFinal;
      supportChamber = supportFinal;
      break;
  }

  // Apply wrong-height-block visual fault cleanly (dramatically off target zone!)
  if (fault === 'wrong-height-block') {
    const shiftY = targetZone === 'high' ? -0.38 : targetZone === 'low' ? 0.42 : 0.36;
    leadFinal = {
      ...leadFinal,
      wrist: v3(leadFinal.wrist.x, leadFinal.wrist.y + shiftY, leadFinal.wrist.z),
    };
  }

  return { leadFinal, supportFinal, leadChamber, supportChamber, bothActive };
}

/**
 * Smoothly interpolates every joint between two SkeletonPoses.
 */
export function lerpSkeletonPose(a: SkeletonPose, b: SkeletonPose, t: number): SkeletonPose {
  const k = clamp(t, 0, 1);
  return {
    pelvis: lerp3(a.pelvis, b.pelvis, k),
    waist: lerp3(a.waist, b.waist, k),
    chest: lerp3(a.chest, b.chest, k),
    neck: lerp3(a.neck, b.neck, k),
    head: lerp3(a.head, b.head, k),
    leftShoulder: lerp3(a.leftShoulder, b.leftShoulder, k),
    leftElbow: lerp3(a.leftElbow, b.leftElbow, k),
    leftWrist: lerp3(a.leftWrist, b.leftWrist, k),
    leftHandTip: lerp3(a.leftHandTip, b.leftHandTip, k),
    rightShoulder: lerp3(a.rightShoulder, b.rightShoulder, k),
    rightElbow: lerp3(a.rightElbow, b.rightElbow, k),
    rightWrist: lerp3(a.rightWrist, b.rightWrist, k),
    rightHandTip: lerp3(a.rightHandTip, b.rightHandTip, k),
    leftHip: lerp3(a.leftHip, b.leftHip, k),
    leftKnee: lerp3(a.leftKnee, b.leftKnee, k),
    leftAnkle: lerp3(a.leftAnkle, b.leftAnkle, k),
    leftFootTip: lerp3(a.leftFootTip, b.leftFootTip, k),
    leftHeel: lerp3(a.leftHeel, b.leftHeel, k),
    rightHip: lerp3(a.rightHip, b.rightHip, k),
    rightKnee: lerp3(a.rightKnee, b.rightKnee, k),
    rightAnkle: lerp3(a.rightAnkle, b.rightAnkle, k),
    rightFootTip: lerp3(a.rightFootTip, b.rightFootTip, k),
    rightHeel: lerp3(a.rightHeel, b.rightHeel, k),
    torsoYawDeg: lerp(a.torsoYawDeg, b.torsoYawDeg, k),
    torsoPitchDeg: lerp(a.torsoPitchDeg, b.torsoPitchDeg, k),
    torsoRollDeg: lerp(a.torsoRollDeg, b.torsoRollDeg, k),
    handShapeLeft: k < 0.5 ? a.handShapeLeft : b.handShapeLeft,
    handShapeRight: k < 0.5 ? a.handShapeRight : b.handShapeRight,
    activeLimb: k < 0.35 ? a.activeLimb : b.activeLimb,
    isAirborne: k < 0.5 ? a.isAirborne : b.isAirborne,
    stanceSpec: k < 0.5 ? a.stanceSpec : b.stanceSpec,
  };
}

/**
 * Projects a 3D world-space joint onto 2D canvas coordinates with depth value for painter's-algorithm Z-sorting.
 */
export interface ProjectedPoint {
  sx: number;
  sy: number;
  depth: number; // Higher = closer to camera
  scale: number;
}

export interface CameraProjection {
  project: (p: Vec3) => ProjectedPoint;
  worldScale: number;
  floorOriginX: number;
  floorOriginY: number;
  yawDeg: number;
  pitchDeg: number;
}

export function createCameraProjection(
  canvasWidth: number,
  canvasHeight: number,
  cameraMode: CameraMode,
  athleteFacingDeg: number
): CameraProjection {
  // Base scale calibrated so ~1.76m athlete fills ~62% of canvas height cleanly
  const worldScale = Math.min(canvasHeight * 0.37, canvasWidth * 0.28);
  const floorOriginX = canvasWidth * 0.5;
  const floorOriginY = canvasHeight * 0.805;

  // In Side Biomechanics Profile: camera is locked dead-perpendicular to athlete's local +X forward axis
  // (+X goes straight right on screen, +Y goes straight up, +Z goes toward viewer).
  // In Dojang 3/4 View: camera sits at a heroic 3/4 front-right angle with subtle dynamic yaw tracking
  // so every 90/180 turn visibly rotates the athlete & floor compass without occluding their technique!
  const pitchDeg = cameraMode === 'side-profile' ? 4 : 15;
  // In local space, yaw=0 means athlete's +X faces right; yaw=52 means athlete faces 3/4 front-right!
  // We subtly modulate 3/4 yaw by athleteFacingDeg so turns feel alive while keeping silhouette readable.
  const facingRad = (athleteFacingDeg * Math.PI) / 180;
  const dynamicOffset =
    cameraMode === 'side-profile'
      ? 0
      : Math.sin(facingRad) * 28 + Math.cos(facingRad) * -10;
  const yawDeg = cameraMode === 'side-profile' ? 2 : 34 + dynamicOffset;

  const yawRad = (yawDeg * Math.PI) / 180;
  const pitchRad = (pitchDeg * Math.PI) / 180;
  const cy = Math.cos(yawRad);
  const sy = Math.sin(yawRad);
  const cp = Math.cos(pitchRad);
  const sp = Math.sin(pitchRad);

  const camDist = 5.4; // Subtle perspective foreshortening

  const project = (p: Vec3): ProjectedPoint => {
    // Rotate around Y by yawDeg
    const rx = p.x * cy - p.z * sy;
    const rz = p.x * sy + p.z * cy;
    const ry = p.y;

    // Slight elevation pitch around X
    const py = ry * cp - rz * sp;
    const pz = ry * sp + rz * cp;

    const persp = camDist / Math.max(2.2, camDist - pz * 0.42);
    const sx = floorOriginX + rx * worldScale * persp;
    const syScreen = floorOriginY - py * worldScale * persp;

    return {
      sx,
      sy: syScreen,
      depth: pz,
      scale: persp,
    };
  };

  return {
    project,
    worldScale,
    floorOriginX,
    floorOriginY,
    yawDeg,
    pitchDeg,
  };
}
