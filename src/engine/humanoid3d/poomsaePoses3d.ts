import type {
  CanonicalStanceId,
  HandOrFoot,
  PoomsaeFaultType,
  PoomsaeStep,
  TargetZone,
} from '../../types/taekwondo';
import {
  addPoseOffset,
  blendPoses,
  clamp,
  clonePose,
  createNeutralPose,
  easeInOutCubic,
  easeOutExpo,
  easeOutQuart,
  evaluateKeyframes,
  groundPoseToFloor,
  mergePose,
  mirrorPose,
  type PoseKeyframe,
} from './poseMath';
import type {
  ActiveLimbId,
  ExtendedPoomsaeFaultType,
  HandPose,
  HumanoidPose3D,
  PartialHumanoidPose3D,
  PoomsaeStepInput,
} from './types';

/* -------------------------------------------------------------------------- */
/*  Canonical Stance Normalization & Kukkiwon Biomechanics Metadata           */
/* -------------------------------------------------------------------------- */

export interface PoomsaeStanceBioInfo {
  canonicalId: CanonicalStanceId;
  footLengthRatio: string;
  weightDistribution: string;
  rearFootAngleDeg: number;
  frontFootAngleDeg: number;
  stanceLengthM: number;
  stanceWidthM: number;
  frontKneePlumb: boolean;
  frontHeelLifted?: boolean;
  singleLeg?: boolean;
}

export const STANCE_BIOMECHANICS_INFO: Record<CanonicalStanceId, PoomsaeStanceBioInfo> = {
  'charyeot-seogi': {
    canonicalId: 'charyeot-seogi',
    footLengthRatio: '0 (Heels Touching)',
    weightDistribution: '50% / 50%',
    rearFootAngleDeg: 0,
    frontFootAngleDeg: 0,
    stanceLengthM: 0,
    stanceWidthM: 0.14,
    frontKneePlumb: false,
  },
  'moa-seogi': {
    canonicalId: 'moa-seogi',
    footLengthRatio: '0 (Feet Closed)',
    weightDistribution: '50% / 50%',
    rearFootAngleDeg: 0,
    frontFootAngleDeg: 0,
    stanceLengthM: 0,
    stanceWidthM: 0.12,
    frontKneePlumb: false,
  },
  'naranhi-seogi': {
    canonicalId: 'naranhi-seogi',
    footLengthRatio: '1.0 Foot Width',
    weightDistribution: '50% / 50%',
    rearFootAngleDeg: 0,
    frontFootAngleDeg: 0,
    stanceLengthM: 0,
    stanceWidthM: 0.28,
    frontKneePlumb: false,
  },
  'pyeonhi-seogi': {
    canonicalId: 'pyeonhi-seogi',
    footLengthRatio: '1.0 Foot Width (22.5° Out)',
    weightDistribution: '50% / 50%',
    rearFootAngleDeg: 22,
    frontFootAngleDeg: 22,
    stanceLengthM: 0,
    stanceWidthM: 0.30,
    frontKneePlumb: false,
  },
  'ap-seogi': {
    canonicalId: 'ap-seogi',
    footLengthRatio: '2.5–3.0 Foot Lengths',
    weightDistribution: '50% Front / 50% Rear',
    rearFootAngleDeg: 25,
    frontFootAngleDeg: 0,
    stanceLengthM: 0.52,
    stanceWidthM: 0.22,
    frontKneePlumb: false,
  },
  'ap-kubi': {
    canonicalId: 'ap-kubi',
    footLengthRatio: '4.5 Foot Lengths',
    weightDistribution: '60% Front / 40% Rear',
    rearFootAngleDeg: 30,
    frontFootAngleDeg: 0,
    stanceLengthM: 0.94,
    stanceWidthM: 0.26,
    frontKneePlumb: true,
  },
  'dwit-kubi': {
    canonicalId: 'dwit-kubi',
    footLengthRatio: '3.5 Foot Lengths (L-Stance)',
    weightDistribution: '30% Front / 70% Rear',
    rearFootAngleDeg: 90,
    frontFootAngleDeg: 0,
    stanceLengthM: 0.72,
    stanceWidthM: 0.08,
    frontKneePlumb: false,
  },
  'juchum-seogi': {
    canonicalId: 'juchum-seogi',
    footLengthRatio: '2.0 Shoulder Widths',
    weightDistribution: '50% Left / 50% Right',
    rearFootAngleDeg: 0,
    frontFootAngleDeg: 0,
    stanceLengthM: 0.04,
    stanceWidthM: 0.76,
    frontKneePlumb: true,
  },
  'beom-seogi': {
    canonicalId: 'beom-seogi',
    footLengthRatio: '1.5 Foot Lengths (Tiger)',
    weightDistribution: '10% Front Ball / 90% Rear',
    rearFootAngleDeg: 30,
    frontFootAngleDeg: 0,
    stanceLengthM: 0.38,
    stanceWidthM: 0.16,
    frontKneePlumb: false,
    frontHeelLifted: true,
  },
  'hakdari-seogi': {
    canonicalId: 'hakdari-seogi',
    footLengthRatio: 'Single-Leg Crane Balance',
    weightDistribution: '100% Supporting Leg',
    rearFootAngleDeg: 10,
    frontFootAngleDeg: 0,
    stanceLengthM: 0,
    stanceWidthM: 0.18,
    frontKneePlumb: false,
    singleLeg: true,
  },
  'ogeum-seogi': {
    canonicalId: 'ogeum-seogi',
    footLengthRatio: 'Single-Leg Behind-Knee',
    weightDistribution: '100% Supporting Leg',
    rearFootAngleDeg: 10,
    frontFootAngleDeg: 0,
    stanceLengthM: 0,
    stanceWidthM: 0.18,
    frontKneePlumb: false,
    singleLeg: true,
  },
  'kkoa-seogi': {
    canonicalId: 'kkoa-seogi',
    footLengthRatio: 'Tight Crossed Stance',
    weightDistribution: '80% Front / 20% Rear Ball',
    rearFootAngleDeg: 45,
    frontFootAngleDeg: 15,
    stanceLengthM: 0.28,
    stanceWidthM: 0.10,
    frontKneePlumb: false,
  },
  'wen-seogi': {
    canonicalId: 'wen-seogi',
    footLengthRatio: '2.5 Foot Lengths (Left)',
    weightDistribution: '50% / 50%',
    rearFootAngleDeg: 90,
    frontFootAngleDeg: 0,
    stanceLengthM: 0.56,
    stanceWidthM: 0.16,
    frontKneePlumb: false,
  },
  'oreun-seogi': {
    canonicalId: 'oreun-seogi',
    footLengthRatio: '2.5 Foot Lengths (Right)',
    weightDistribution: '50% / 50%',
    rearFootAngleDeg: 90,
    frontFootAngleDeg: 0,
    stanceLengthM: 0.56,
    stanceWidthM: 0.16,
    frontKneePlumb: false,
  },
  'gyeotdari-seogi': {
    canonicalId: 'gyeotdari-seogi',
    footLengthRatio: 'Compact Assisted Stance',
    weightDistribution: '90% Primary / 10% Assist',
    rearFootAngleDeg: 30,
    frontFootAngleDeg: 0,
    stanceLengthM: 0.28,
    stanceWidthM: 0.18,
    frontKneePlumb: false,
  },
};

export function normalizeStanceId3D(raw: string | undefined): CanonicalStanceId {
  if (!raw) return 'naranhi-seogi';
  const s = raw.toLowerCase().replace(/[_\s]+/g, '-');
  if (s in STANCE_BIOMECHANICS_INFO) return s as CanonicalStanceId;
  if (s.includes('ap-kubi') || s.includes('apkubi') || s.includes('forward')) return 'ap-kubi';
  if (s.includes('dwit-kubi') || s.includes('dwitkubi') || s.includes('back-stance') || s.includes('l-stance')) return 'dwit-kubi';
  if (s.includes('ap-seogi') || s.includes('apseogi') || s.includes('walking')) return 'ap-seogi';
  if (s.includes('juchum') || s.includes('horse') || s.includes('riding')) return 'juchum-seogi';
  if (s.includes('beom') || s.includes('tiger')) return 'beom-seogi';
  if (s.includes('hakdari') || s.includes('crane')) return 'hakdari-seogi';
  if (s.includes('ogeum')) return 'ogeum-seogi';
  if (s.includes('kkoa') || s.includes('cross')) return 'kkoa-seogi';
  if (s.includes('charyeot') || s.includes('attention')) return 'charyeot-seogi';
  if (s.includes('moa') || s.includes('closed')) return 'moa-seogi';
  if (s.includes('pyeonhi')) return 'pyeonhi-seogi';
  if (s.includes('naranhi') || s.includes('junbi') || s.includes('ready')) return 'naranhi-seogi';
  if (s.includes('wen')) return 'wen-seogi';
  if (s.includes('oreun')) return 'oreun-seogi';
  if (s.includes('gyeotdari')) return 'gyeotdari-seogi';
  return 'ap-seogi';
}

export function getPoomsaeStanceBiomechanics(stanceId: string): PoomsaeStanceBioInfo {
  return STANCE_BIOMECHANICS_INFO[normalizeStanceId3D(stanceId)];
}

/* -------------------------------------------------------------------------- */
/*  Canonical 3D Kukkiwon Stance Base Poses (Default: Left Foot Leading)      */
/* -------------------------------------------------------------------------- */

function makeStanceBase(overrides: PartialHumanoidPose3D): HumanoidPose3D {
  return groundPoseToFloor(mergePose(createNeutralPose(), overrides));
}

export const STANCE_BASES_3D: Record<CanonicalStanceId, HumanoidPose3D> = {
  'charyeot-seogi': makeStanceBase({
    pelvisRot: [0, 0, 0],
    hipL: [-0.01, 0.14, -0.02],
    hipR: [-0.01, -0.14, 0.02],
    kneeL: [0.03, 0, 0],
    kneeR: [0.03, 0, 0],
    ankleL: [-0.02, 0, 0.02],
    ankleR: [-0.02, 0, -0.02],
    shoulderL: [0.02, 0, 0.05],
    shoulderR: [0.02, 0, -0.05],
    elbowL: [-0.08, 0, 0],
    elbowR: [-0.08, 0, 0],
  }),

  'moa-seogi': makeStanceBase({
    pelvisRot: [0, 0, 0],
    hipL: [-0.01, 0.0, -0.04],
    hipR: [-0.01, 0.0, 0.04],
    kneeL: [0.03, 0, 0],
    kneeR: [0.03, 0, 0],
    ankleL: [-0.02, 0, 0.04],
    ankleR: [-0.02, 0, -0.04],
  }),

  'naranhi-seogi': makeStanceBase({
    pelvisRot: [0, 0, 0],
    hipL: [-0.03, 0.0, 0.07],
    hipR: [-0.03, 0.0, -0.07],
    kneeL: [0.06, 0, 0],
    kneeR: [0.06, 0, 0],
    ankleL: [-0.03, 0, -0.07],
    ankleR: [-0.03, 0, 0.07],
    shoulderL: [-0.14, 0.12, 0.16],
    shoulderR: [-0.14, -0.12, -0.16],
    elbowL: [-0.36, 0.55, 0],
    elbowR: [-0.36, -0.55, 0],
  }),

  'pyeonhi-seogi': makeStanceBase({
    pelvisRot: [0, 0, 0],
    hipL: [-0.02, 0.35, 0.09],
    hipR: [-0.02, -0.35, -0.09],
    kneeL: [0.05, 0, 0],
    kneeR: [0.05, 0, 0],
    ankleL: [-0.03, 0, -0.08],
    ankleR: [-0.03, 0, 0.08],
  }),

  // Walking stance: natural stride (~2.7 foot lengths), 50/50 weight, slight rear turnout
  'ap-seogi': makeStanceBase({
    pelvisRot: [0.02, -0.08, 0],
    spineLower: [-0.01, 0.04, 0],
    spineUpper: [-0.01, 0.04, 0],
    hipL: [-0.38, 0.04, 0.06],
    kneeL: [0.28, 0, 0],
    ankleL: [0.08, 0, -0.05],
    hipR: [0.34, -0.06, -0.06],
    kneeR: [0.02, 0, 0],
    ankleR: [-0.36, -0.34, 0.06],
  }),

  // Authentic Kukkiwon Ap-kubi (4.5 foot lengths ~1.05m, front shin vertical over toes,
  // rear knee 0° completely straight, rear heel flat & foot turned 30° outward, ~18cm pelvis drop!)
  'ap-kubi': makeStanceBase({
    pelvisRot: [0.04, -0.10, 0],
    spineLower: [-0.02, 0.05, 0],
    spineUpper: [-0.02, 0.05, 0],
    // Front left leg: deep thigh flexion, shin strictly vertical (plumb over toes!)
    hipL: [-1.02, 0.04, 0.12],
    kneeL: [1.06, 0, 0],
    ankleL: [-0.08, 0, -0.10],
    // Rear right leg: 0° completely straight locked knee, foot turned 30° outward via ankle yaw!
    hipR: [0.71, -0.08, -0.11],
    kneeR: [0.0, 0, 0],
    ankleR: [-0.71, -0.44, 0.11],
  }),

  // Authentic Kukkiwon Dwit-kubi (Back L-stance: 70% rear weight, 90° L-foot alignment, 45° half-facing torso)
  'dwit-kubi': makeStanceBase({
    pelvisRot: [0.04, -0.82, 0],
    spineLower: [-0.02, 0.16, 0],
    spineUpper: [-0.02, 0.22, 0],
    neck: [0, 0.24, 0],
    head: [0, 0.22, 0],
    // Front left leg light (30% weight), toes aimed straight forward along +Z
    hipL: [-0.52, 0.72, 0.36],
    kneeL: [0.46, 0, 0],
    ankleL: [0.04, 0.06, -0.24],
    // Rear right leg deeply seated (70% weight), knee aligned over 90° perpendicular foot
    hipR: [-0.26, -0.62, -0.48],
    kneeR: [1.02, 0, 0],
    ankleR: [-0.74, -0.12, 0.34],
  }),

  // Authentic Kukkiwon Juchum-seogi (Deep wide 2-shoulder horse stance, feet parallel straight ahead)
  'juchum-seogi': makeStanceBase({
    pelvisRot: [0.04, 0, 0],
    spineLower: [-0.02, 0, 0],
    spineUpper: [-0.02, 0, 0],
    hipL: [-0.64, 0.10, 0.54],
    kneeL: [1.18, 0, 0],
    ankleL: [-0.54, -0.10, -0.48],
    hipR: [-0.64, -0.10, -0.54],
    kneeR: [1.18, 0, 0],
    ankleR: [-0.54, 0.10, 0.48],
  }),

  // Authentic Kukkiwon Beom-seogi (Tiger stance: 90% rear weight, FRONT HEEL LIFTED on ball of foot!)
  'beom-seogi': makeStanceBase({
    pelvisRot: [0.05, -0.36, 0],
    spineLower: [-0.02, 0.14, 0],
    spineUpper: [-0.03, 0.18, 0],
    neck: [0, 0.04, 0],
    // Front left leg light on ball of foot (Ap-chuk) with heel visibly raised ~9cm!
    hipL: [-0.94, 0.30, 0.12],
    kneeL: [1.14, 0, 0],
    ankleL: [0.62, 0, -0.06],
    toeL: [-0.64, 0, 0],
    // Rear right leg deeply flexed holding 90% bodyweight, flat on floor
    hipR: [-0.50, -0.40, -0.14],
    kneeR: [1.14, 0, 0],
    ankleR: [-0.64, -0.12, 0.12],
    groundMode: 'both',
  }),

  // Authentic Kukkiwon Hakdari-seogi (Single-leg Crane balance: raised instep tucked behind/beside knee!)
  'hakdari-seogi': makeStanceBase({
    pelvisRot: [0.03, -0.16, 0.03],
    spineLower: [-0.02, 0.08, -0.02],
    spineUpper: [-0.01, 0.08, -0.02],
    // Supporting left leg slightly bent & anchored
    hipL: [-0.22, 0.14, 0.04],
    kneeL: [0.40, 0, 0],
    ankleL: [-0.18, 0, -0.04],
    // Raised right leg tucked neatly against supporting knee!
    hipR: [-1.12, -0.32, 0.16],
    kneeR: [2.04, 0, 0],
    ankleR: [0.52, 0, 0.15],
    groundMode: 'left',
  }),

  'ogeum-seogi': makeStanceBase({
    pelvisRot: [0.04, -0.20, 0.03],
    spineLower: [-0.02, 0.10, -0.02],
    spineUpper: [-0.02, 0.10, -0.02],
    hipL: [-0.26, 0.16, 0.04],
    kneeL: [0.46, 0, 0],
    ankleL: [-0.20, 0, -0.04],
    hipR: [-0.92, -0.45, 0.24],
    kneeR: [2.15, 0, 0],
    ankleR: [0.60, 0, 0.18],
    groundMode: 'left',
  }),

  // Cross stance (Kkoa-seogi: front foot planted, rear foot crossed behind on ball of foot)
  'kkoa-seogi': makeStanceBase({
    pelvisRot: [0.05, -0.38, 0],
    spineLower: [-0.02, 0.18, 0],
    spineUpper: [-0.03, 0.18, 0],
    hipL: [-0.56, 0.34, 0.10],
    kneeL: [0.94, 0, 0],
    ankleL: [-0.38, 0, -0.08],
    hipR: [-0.48, 0.32, 0.34],
    kneeR: [1.08, 0, 0],
    ankleR: [0.46, 0, -0.22],
    toeR: [-0.48, 0, 0],
    groundMode: 'both',
  }),

  'wen-seogi': makeStanceBase({
    pelvisRot: [0.03, -0.48, 0],
    spineLower: [-0.02, 0.22, 0],
    spineUpper: [-0.01, 0.24, 0],
    hipL: [-0.36, 0.46, 0.16],
    kneeL: [0.34, 0, 0],
    ankleL: [0.02, 0, -0.14],
    hipR: [0.16, -0.78, -0.24],
    kneeR: [0.22, 0, 0],
    ankleR: [-0.36, 0, 0.20],
  }),

  'oreun-seogi': makeStanceBase({
    pelvisRot: [0.03, 0.48, 0],
    spineLower: [-0.02, -0.22, 0],
    spineUpper: [-0.01, -0.24, 0],
    hipR: [-0.36, -0.46, -0.16],
    kneeR: [0.34, 0, 0],
    ankleR: [0.02, 0, 0.14],
    hipL: [0.16, 0.78, 0.24],
    kneeL: [0.22, 0, 0],
    ankleL: [-0.36, 0, -0.20],
  }),

  'gyeotdari-seogi': makeStanceBase({
    pelvisRot: [0.04, -0.20, 0],
    spineLower: [-0.02, 0.10, 0],
    spineUpper: [-0.02, 0.10, 0],
    hipL: [-0.42, 0.16, 0.08],
    kneeL: [0.62, 0, 0],
    ankleL: [-0.20, 0, -0.06],
    hipR: [0.10, -0.35, -0.10],
    kneeR: [0.66, 0, 0],
    ankleR: [0.42, 0, 0.08],
    toeR: [-0.42, 0, 0],
    groundMode: 'both',
  }),
};

/* -------------------------------------------------------------------------- */
/*  Upper-Body Technique Archetypes (Authored for LEFT-SIDE Execution)        */
/*  Each defines a Chamber pose & Final Kime pose with authentic corkscrew    */
/*  forearm twist (`elbow[1]`), Hikite pulling fist, and thoracic counter-yaw */
/* -------------------------------------------------------------------------- */

interface UpperBodyTemplate {
  chamber: PartialHumanoidPose3D;
  kime: PartialHumanoidPose3D;
  /** Optional subtle torso yaw during block/punch (radians, added to pelvis/spine) */
  torsoYawKime?: number;
  activeLimb: ActiveLimbId;
}

// Reusable Left/Right Kukkiwon Hikite (pulling fist locked crisply above waist belt, palm UP!)
const HIKITE_LEFT: PartialHumanoidPose3D = {
  clavicleL: [0, 0.08, -0.04],
  shoulderL: [0.58, -0.12, 0.16],
  elbowL: [-1.96, -1.48, 0],
  wristL: [0.06, 0, 0],
  handPoseL: 'fist',
};

const HIKITE_RIGHT: PartialHumanoidPose3D = {
  clavicleR: [0, -0.08, 0.04],
  shoulderR: [0.58, 0.12, -0.16],
  elbowR: [-1.96, 1.48, 0],
  wristR: [0.06, 0, 0],
  handPoseR: 'fist',
};

// Pulling arm pre-extended forward during chamber (ready to whip explosively back into Hikite!)
const REACH_RIGHT_CHAMBER: PartialHumanoidPose3D = {
  clavicleR: [0, 0.08, 0.03],
  shoulderR: [-1.24, 0.12, 0.06],
  elbowR: [-0.36, -0.95, 0],
  wristR: [0, 0, 0],
  handPoseR: 'fist',
};

const UPPER_TECHNIQUES: Record<string, UpperBodyTemplate> = {
  // --- READY / BOJUMEOK ---
  'bojumeok-junbi': {
    chamber: {
      shoulderL: [-0.42, -0.24, 0.22],
      elbowL: [-1.18, -0.65, 0],
      handPoseL: 'open',
      shoulderR: [-0.42, 0.24, -0.22],
      elbowR: [-1.18, 0.65, 0],
      handPoseR: 'fist',
    },
    kime: {
      shoulderL: [-0.88, -0.34, -0.14],
      elbowL: [-1.52, -0.92, 0],
      wristL: [0.12, 0, 0],
      handPoseL: 'open',
      shoulderR: [-0.86, 0.34, 0.14],
      elbowR: [-1.52, 0.92, 0],
      wristR: [0, 0, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  // --- BLOCKS (MAKGI) ---
  'arae-makgi': {
    chamber: {
      ...REACH_RIGHT_CHAMBER,
      clavicleL: [0, -0.12, 0.06],
      shoulderL: [-1.42, -0.56, -0.58],
      elbowL: [-1.84, -1.32, 0],
      handPoseL: 'fist',
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, 0.10, -0.03],
      // Authentic Kukkiwon Arae-makgi: fist locked 2 fists cleanly above lead knee!
      shoulderL: [-0.66, -0.12, -0.06],
      elbowL: [-0.22, 1.52, 0], // Crisp final-20% forearm corkscrew snap!
      wristL: [0.04, 0, 0],
      handPoseL: 'fist',
    },
    torsoYawKime: -0.30,
    activeLimb: 'left-arm',
  },

  'momtong-makgi': {
    chamber: {
      ...REACH_RIGHT_CHAMBER,
      clavicleL: [0, 0.14, 0.06],
      shoulderL: [-0.56, 0.44, 0.94],
      elbowL: [-1.10, -0.92, 0],
      handPoseL: 'fist',
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, -0.08, 0.04],
      // Authentic Kukkiwon Momtong-an-makgi: locks at solar plexus centerline, 95-105° elbow!
      shoulderL: [-0.98, -0.34, 0.08],
      elbowL: [-1.62, -1.24, 0],
      wristL: [0.05, 0, 0],
      handPoseL: 'fist',
    },
    torsoYawKime: -0.28,
    activeLimb: 'left-arm',
  },

  'momtong-bakkat-makgi': {
    chamber: {
      ...REACH_RIGHT_CHAMBER,
      clavicleL: [0, -0.12, -0.04],
      shoulderL: [-0.56, -0.56, -0.60],
      elbowL: [-1.48, 0.88, 0],
      handPoseL: 'fist',
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, 0.08, 0.04],
      shoulderL: [-0.94, 0.18, 0.44],
      elbowL: [-1.58, 1.20, 0],
      wristL: [0.04, 0, 0],
      handPoseL: 'fist',
    },
    torsoYawKime: -0.26,
    activeLimb: 'left-arm',
  },

  'olgul-makgi': {
    chamber: {
      clavicleR: [0, 0.08, 0.06],
      shoulderR: [-1.66, 0.14, 0.06],
      elbowR: [-0.48, -0.82, 0],
      handPoseR: 'fist',
      clavicleL: [0, -0.10, -0.04],
      shoulderL: [-0.50, -0.48, -0.44],
      elbowL: [-1.54, -1.10, 0],
      handPoseL: 'fist',
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, -0.06, 0.16],
      // Authentic Kukkiwon Olgul-makgi: 1 fist above & in front of forehead at crisp 45° deflecting slope!
      shoulderL: [-2.32, -0.24, -0.06],
      elbowL: [-1.34, 1.46, 0],
      wristL: [0.04, 0, 0],
      handPoseL: 'fist',
    },
    torsoYawKime: -0.26,
    activeLimb: 'left-arm',
  },

  'olgul-bakkat-makgi': {
    chamber: {
      ...REACH_RIGHT_CHAMBER,
      shoulderL: [-0.66, -0.48, -0.46],
      elbowL: [-1.42, 0.85, 0],
      handPoseL: 'fist',
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, 0.08, 0.10],
      shoulderL: [-1.58, 0.22, 0.44],
      elbowL: [-1.46, 1.24, 0],
      handPoseL: 'fist',
    },
    torsoYawKime: -0.24,
    activeLimb: 'left-arm',
  },

  'sonnal-momtong-makgi': {
    chamber: {
      shoulderL: [-0.62, -0.42, -0.52],
      elbowL: [-1.62, 0.55, 0],
      handPoseL: 'knifehand',
      shoulderR: [-0.45, -0.22, -0.58],
      elbowR: [-1.25, -0.65, 0],
      handPoseR: 'knifehand',
    },
    kime: {
      clavicleL: [0, 0.06, 0.04],
      shoulderL: [-1.06, 0.06, 0.22],
      elbowL: [-1.32, 0.92, 0],
      wristL: [0, 0, -0.06],
      handPoseL: 'knifehand',
      // Guarding rear knifehand flat over solar plexus
      clavicleR: [0, -0.06, 0],
      shoulderR: [-0.42, 0.28, -0.22],
      elbowR: [-1.72, 1.38, 0],
      wristR: [0.08, 0, 0],
      handPoseR: 'knifehand',
    },
    torsoYawKime: -0.34,
    activeLimb: 'both-arms',
  },

  'sonnal-arae-makgi': {
    chamber: {
      shoulderL: [-1.35, -0.52, -0.54],
      elbowL: [-1.76, -0.95, 0],
      handPoseL: 'knifehand',
      shoulderR: [-0.72, 0.22, -0.28],
      elbowR: [-1.35, 0.85, 0],
      handPoseR: 'knifehand',
    },
    kime: {
      shoulderL: [-0.54, -0.14, -0.10],
      elbowL: [-0.28, 1.25, 0],
      handPoseL: 'knifehand',
      shoulderR: [-0.44, 0.28, -0.20],
      elbowR: [-1.72, 1.38, 0],
      handPoseR: 'knifehand',
    },
    torsoYawKime: -0.30,
    activeLimb: 'both-arms',
  },

  'hansonnal-momtong-bakkat-makgi': {
    chamber: {
      ...REACH_RIGHT_CHAMBER,
      shoulderL: [-0.58, -0.52, -0.56],
      elbowL: [-1.48, 0.72, 0],
      handPoseL: 'knifehand',
    },
    kime: {
      ...HIKITE_RIGHT,
      shoulderL: [-0.94, 0.16, 0.40],
      elbowL: [-1.46, 1.05, 0],
      handPoseL: 'knifehand',
    },
    torsoYawKime: -0.26,
    activeLimb: 'left-arm',
  },

  'hansonnal-olgul-biteureo-makgi': {
    chamber: {
      ...REACH_RIGHT_CHAMBER,
      shoulderL: [-0.62, -0.42, -0.38],
      elbowL: [-1.45, -0.75, 0],
      handPoseL: 'knifehand',
    },
    kime: {
      ...HIKITE_RIGHT,
      shoulderL: [-1.96, -0.36, -0.16],
      elbowL: [-1.22, 1.32, 0],
      handPoseL: 'knifehand',
    },
    torsoYawKime: 0.28, // Twist-block reverses hip torque!
    activeLimb: 'left-arm',
  },

  'batangson-momtong-makgi': {
    chamber: {
      ...REACH_RIGHT_CHAMBER,
      shoulderL: [-0.65, 0.34, 0.76],
      elbowL: [-1.22, -0.72, 0],
      handPoseL: 'palm',
    },
    kime: {
      ...HIKITE_RIGHT,
      shoulderL: [-0.96, -0.28, 0.08],
      elbowL: [-1.48, -0.45, 0],
      wristL: [-0.62, 0, 0], // Heel of palm angled firmly forward!
      handPoseL: 'palm',
    },
    torsoYawKime: -0.22,
    activeLimb: 'left-arm',
  },

  'batangson-geodeureo-makgi': {
    chamber: {
      shoulderL: [-0.62, 0.34, 0.72],
      elbowL: [-1.22, -0.72, 0],
      handPoseL: 'palm',
      shoulderR: [-0.52, 0.22, -0.44],
      elbowR: [-1.18, 0.75, 0],
      handPoseR: 'fist',
    },
    kime: {
      shoulderL: [-0.98, -0.28, 0.06],
      elbowL: [-1.46, -0.45, 0],
      wristL: [-0.62, 0, 0],
      handPoseL: 'palm',
      shoulderR: [-0.72, 0.42, 0.16],
      elbowR: [-1.48, 0.95, 0],
      handPoseR: 'fist',
    },
    torsoYawKime: -0.26,
    activeLimb: 'both-arms',
  },

  'geodeureo-momtong-makgi': {
    chamber: {
      shoulderL: [-0.58, -0.52, -0.52],
      elbowL: [-1.45, 0.75, 0],
      handPoseL: 'fist',
      shoulderR: [-0.36, -0.28, -0.42],
      elbowR: [-1.18, -0.65, 0],
      handPoseR: 'fist',
    },
    kime: {
      shoulderL: [-0.94, 0.12, 0.34],
      elbowL: [-1.52, 1.12, 0],
      handPoseL: 'fist',
      shoulderR: [-0.64, 0.38, 0.18],
      elbowR: [-1.62, 1.05, 0],
      handPoseR: 'fist',
    },
    torsoYawKime: -0.28,
    activeLimb: 'both-arms',
  },

  'geodeureo-arae-makgi': {
    chamber: {
      shoulderL: [-1.30, -0.48, -0.52],
      elbowL: [-1.72, -1.10, 0],
      handPoseL: 'fist',
      shoulderR: [-0.68, 0.22, -0.30],
      elbowR: [-1.32, 0.85, 0],
      handPoseR: 'fist',
    },
    kime: {
      shoulderL: [-0.54, -0.14, -0.10],
      elbowL: [-0.28, 1.40, 0],
      handPoseL: 'fist',
      shoulderR: [-0.54, 0.32, 0.08],
      elbowR: [-1.56, 1.15, 0],
      handPoseR: 'fist',
    },
    torsoYawKime: -0.26,
    activeLimb: 'both-arms',
  },

  'arae-hechyeo-makgi': {
    chamber: {
      shoulderL: [-1.06, -0.38, -0.34],
      elbowL: [-1.62, -0.95, 0],
      handPoseL: 'fist',
      shoulderR: [-1.06, 0.38, 0.34],
      elbowR: [-1.62, 0.95, 0],
      handPoseR: 'fist',
    },
    kime: {
      shoulderL: [-0.46, 0.18, 0.38],
      elbowL: [-0.26, 1.38, 0],
      handPoseL: 'fist',
      shoulderR: [-0.46, -0.18, -0.38],
      elbowR: [-0.26, -1.38, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  'momtong-hechyeo-makgi': {
    chamber: {
      shoulderL: [-0.88, -0.44, -0.38],
      elbowL: [-1.66, -0.82, 0],
      handPoseL: 'fist',
      shoulderR: [-0.88, 0.44, 0.38],
      elbowR: [-1.66, 0.82, 0],
      handPoseR: 'fist',
    },
    kime: {
      shoulderL: [-0.88, 0.24, 0.56],
      elbowL: [-1.52, 1.24, 0],
      handPoseL: 'fist',
      shoulderR: [-0.88, -0.24, -0.56],
      elbowR: [-1.52, -1.24, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  'gawi-makgi': {
    chamber: {
      shoulderL: [-1.22, -0.42, -0.44],
      elbowL: [-1.68, -0.9, 0],
      handPoseL: 'fist',
      shoulderR: [-0.62, 0.46, 0.46],
      elbowR: [-1.42, -0.8, 0],
      handPoseR: 'fist',
    },
    kime: {
      shoulderL: [-0.52, -0.14, -0.08],
      elbowL: [-0.26, 1.40, 0],
      handPoseL: 'fist',
      shoulderR: [-0.90, -0.18, -0.42],
      elbowR: [-1.54, -1.12, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  'otgeoreo-arae-makgi': {
    chamber: {
      shoulderL: [-1.14, 0.16, 0.42],
      elbowL: [-1.32, 0.65, 0],
      handPoseL: 'fist',
      shoulderR: [-1.14, -0.16, -0.42],
      elbowR: [-1.32, -0.65, 0],
      handPoseR: 'fist',
    },
    kime: {
      shoulderL: [-0.62, -0.34, -0.26],
      elbowL: [-0.42, 1.32, 0],
      handPoseL: 'fist',
      shoulderR: [-0.62, 0.34, 0.26],
      elbowR: [-0.42, -1.32, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  'wesanteul-makgi': {
    chamber: {
      shoulderL: [-1.05, -0.36, -0.34],
      elbowL: [-1.56, 0.72, 0],
      handPoseL: 'fist',
      shoulderR: [-0.74, 0.34, 0.32],
      elbowR: [-1.42, -0.72, 0],
      handPoseR: 'fist',
    },
    kime: {
      shoulderL: [-0.54, -0.10, -0.06],
      elbowL: [-0.26, 1.38, 0],
      handPoseL: 'fist',
      shoulderR: [-1.32, -0.28, -0.84],
      elbowR: [-1.48, -1.25, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  'keumgang-makgi': {
    chamber: {
      shoulderL: [-1.18, -0.42, -0.36],
      elbowL: [-1.62, -0.95, 0],
      handPoseL: 'fist',
      shoulderR: [-0.72, 0.44, 0.36],
      elbowR: [-1.48, 0.85, 0],
      handPoseR: 'fist',
    },
    kime: {
      shoulderL: [-0.54, -0.14, -0.10],
      elbowL: [-0.28, 1.40, 0],
      handPoseL: 'fist',
      shoulderR: [-2.22, 0.20, 0.12],
      elbowR: [-1.26, -1.38, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  'santeul-makgi': {
    chamber: {
      shoulderL: [-0.88, -0.40, -0.32],
      elbowL: [-1.62, 0.7, 0],
      handPoseL: 'fist',
      shoulderR: [-0.88, 0.40, 0.32],
      elbowR: [-1.62, -0.7, 0],
      handPoseR: 'fist',
    },
    kime: {
      shoulderL: [-0.34, 0.24, 1.24],
      elbowL: [-1.46, 1.18, 0],
      handPoseL: 'fist',
      shoulderR: [-0.34, -0.24, -1.24],
      elbowR: [-1.46, -1.18, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  // --- PUNCHES & THRUSTS (JIREUGI) ---
  'momtong-jireugi': {
    chamber: {
      ...HIKITE_LEFT,
      ...REACH_RIGHT_CHAMBER,
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, -0.10, 0.02],
      shoulderL: [-1.42, -0.14, -0.10],
      elbowL: [-0.08, 1.56, 0], // Full 180° Kukkiwon punch corkscrew!
      wristL: [0.02, 0, 0],
      handPoseL: 'fist',
    },
    torsoYawKime: 0.10,
    activeLimb: 'left-arm',
  },

  'olgul-jireugi': {
    chamber: {
      ...HIKITE_LEFT,
      ...REACH_RIGHT_CHAMBER,
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, -0.10, 0.06],
      shoulderL: [-1.74, -0.16, -0.12],
      elbowL: [-0.08, 1.56, 0],
      wristL: [0.04, 0, 0],
      handPoseL: 'fist',
    },
    torsoYawKime: 0.12,
    activeLimb: 'left-arm',
  },

  'yeop-jireugi': {
    chamber: {
      ...HIKITE_LEFT,
      shoulderR: [-0.45, -0.22, -0.75],
      elbowR: [-0.95, -0.6, 0],
      handPoseR: 'fist',
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, 0.08, 0.06],
      shoulderL: [-0.14, 0.06, 1.46],
      elbowL: [-0.08, 1.52, 0],
      handPoseL: 'fist',
      neck: [0, 0.45, 0],
      head: [0, 0.45, 0],
    },
    activeLimb: 'left-arm',
  },

  'danggyeo-teok-jireugi': {
    chamber: {
      ...HIKITE_LEFT,
      shoulderR: [-1.48, 0.16, 0.08],
      elbowR: [-0.28, 0.45, 0],
      handPoseR: 'open',
    },
    kime: {
      ...HIKITE_RIGHT,
      shoulderL: [-1.05, -0.28, -0.12],
      elbowL: [-1.42, -1.45, 0], // Rising palm-in jaw uppercut!
      handPoseL: 'fist',
    },
    activeLimb: 'left-arm',
  },

  'jechin-dujumeok-jireugi': {
    chamber: {
      ...HIKITE_LEFT,
      ...HIKITE_RIGHT,
    },
    kime: {
      shoulderL: [-1.14, -0.06, -0.06],
      elbowL: [-0.36, -1.42, 0], // Palm-up upturned double punch!
      handPoseL: 'fist',
      shoulderR: [-1.14, 0.06, 0.06],
      elbowR: [-0.36, 1.42, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  'pyeonsonkkeut-sewo-jireugi': {
    chamber: {
      ...HIKITE_LEFT,
      handPoseL: 'spearhand',
      shoulderR: [-1.22, 0.14, 0.08],
      elbowR: [-0.55, 1.25, 0],
      handPoseR: 'open',
    },
    kime: {
      clavicleL: [0, -0.10, 0.02],
      shoulderL: [-1.42, -0.12, -0.10],
      elbowL: [-0.06, 0.15, 0], // Vertical blade spearhand!
      handPoseL: 'spearhand',
      // Opposite palm supporting beneath striking elbow!
      shoulderR: [-0.88, 0.44, 0.24],
      elbowR: [-1.32, -1.35, 0],
      handPoseR: 'open',
    },
    torsoYawKime: 0.12,
    activeLimb: 'left-arm',
  },

  // --- STRIKES (CHIGI) ---
  'sonnal-mok-chigi': {
    chamber: {
      ...REACH_RIGHT_CHAMBER,
      handPoseR: 'knifehand',
      shoulderL: [-1.24, -0.44, -0.46],
      elbowL: [-1.68, -0.85, 0],
      handPoseL: 'knifehand',
    },
    kime: {
      ...HIKITE_RIGHT,
      shoulderL: [-1.52, -0.18, 0.06],
      elbowL: [-0.46, -1.25, 0], // Palm-up slicing neck strike!
      handPoseL: 'knifehand',
    },
    torsoYawKime: -0.18,
    activeLimb: 'left-arm',
  },

  'jebipoom-mok-chigi': {
    chamber: {
      shoulderL: [-0.72, -0.42, -0.44],
      elbowL: [-1.52, -0.85, 0],
      handPoseL: 'knifehand',
      shoulderR: [-1.28, 0.42, 0.42],
      elbowR: [-1.62, 0.85, 0],
      handPoseR: 'knifehand',
    },
    kime: {
      // High rising knifehand block (Left) + Simultaneous neck strike (Right)!
      shoulderL: [-2.22, -0.22, -0.06],
      elbowL: [-1.28, 1.32, 0],
      handPoseL: 'knifehand',
      shoulderR: [-1.50, 0.16, -0.04],
      elbowR: [-0.42, 1.25, 0],
      handPoseR: 'knifehand',
    },
    activeLimb: 'both-arms',
  },

  'deungjumeok-ap-chigi': {
    chamber: {
      ...REACH_RIGHT_CHAMBER,
      shoulderL: [-0.92, -0.48, -0.46],
      elbowL: [-1.72, -0.95, 0],
      handPoseL: 'fist',
    },
    kime: {
      ...HIKITE_RIGHT,
      shoulderL: [-1.68, -0.14, 0.04],
      elbowL: [-0.34, 1.46, 0],
      wristL: [0.18, 0, 0],
      handPoseL: 'fist',
    },
    activeLimb: 'left-arm',
  },

  'deungjumeok-bakkat-chigi': {
    chamber: {
      ...REACH_RIGHT_CHAMBER,
      shoulderL: [-0.94, -0.52, -0.52],
      elbowL: [-1.68, -0.92, 0],
      handPoseL: 'fist',
    },
    kime: {
      ...HIKITE_RIGHT,
      shoulderL: [-1.34, 0.22, 0.56],
      elbowL: [-0.38, 1.35, 0],
      handPoseL: 'fist',
    },
    activeLimb: 'left-arm',
  },

  'mejumeok-naeryeo-chigi': {
    chamber: {
      ...REACH_RIGHT_CHAMBER,
      shoulderL: [-2.55, -0.24, 0.22],
      elbowL: [-1.42, 0.4, 0],
      handPoseL: 'fist',
    },
    kime: {
      ...HIKITE_RIGHT,
      shoulderL: [-1.18, -0.14, -0.06],
      elbowL: [-0.52, 0.15, 0],
      handPoseL: 'fist',
    },
    activeLimb: 'left-arm',
  },

  'palkup-dollyeo-chigi': {
    chamber: {
      shoulderL: [-0.62, 0.34, 0.92],
      elbowL: [-1.52, -0.5, 0],
      handPoseL: 'fist',
      shoulderR: [-1.32, 0.14, 0.08],
      elbowR: [-0.35, 0.3, 0],
      handPoseR: 'open',
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, -0.16, 0.06],
      shoulderL: [-1.48, -0.42, 0.72], // Horizontal swinging elbow smash!
      elbowL: [-1.96, 1.25, 0],
      handPoseL: 'fist',
    },
    torsoYawKime: 0.26,
    activeLimb: 'left-arm',
  },

  'palkup-pyojeok-chigi': {
    chamber: {
      shoulderL: [-0.62, 0.34, 0.88],
      elbowL: [-1.48, -0.45, 0],
      handPoseL: 'fist',
      shoulderR: [-1.34, 0.16, 0.06],
      elbowR: [-0.34, 0.55, 0],
      handPoseR: 'open',
    },
    kime: {
      shoulderL: [-1.42, -0.36, 0.58],
      elbowL: [-1.94, 1.18, 0],
      handPoseL: 'fist',
      // Open palm target catching the smashing elbow!
      shoulderR: [-1.24, 0.36, 0.22],
      elbowR: [-1.12, -0.45, 0],
      handPoseR: 'open',
    },
    torsoYawKime: 0.20,
    activeLimb: 'both-arms',
  },

  'agwison-kaljaebi': {
    chamber: {
      ...HIKITE_LEFT,
      handPoseL: 'open',
      ...REACH_RIGHT_CHAMBER,
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, -0.10, 0.04],
      // Arc-hand throat strike aimed cleanly at neck centerline!
      shoulderL: [-1.62, -0.14, -0.10],
      elbowL: [-0.14, 1.48, 0],
      wristL: [-0.16, 0, 0],
      handPoseL: 'open',
    },
    torsoYawKime: 0.14,
    activeLimb: 'left-arm',
  },

  // --- HIGH-DAN SIGNATURE TECHNIQUES (PYONGWON -> ILYEO) ---
  'meongye-chigi': {
    // Twin Yoke Lateral Elbow Strike (Pyongwon / Sipjin)
    chamber: {
      shoulderL: [-0.88, -0.34, -0.28],
      elbowL: [-1.88, 0.65, 0],
      handPoseL: 'fist',
      shoulderR: [-0.88, 0.34, 0.28],
      elbowR: [-1.88, -0.65, 0],
      handPoseR: 'fist',
    },
    kime: {
      clavicleL: [0, 0, 0.08],
      shoulderL: [-0.20, 0.04, 1.48],
      elbowL: [-2.06, 1.12, 0],
      handPoseL: 'fist',
      clavicleR: [0, 0, -0.08],
      shoulderR: [-0.20, -0.04, -1.48],
      elbowR: [-2.06, -1.12, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  'palkup-ollyeo-chigi': {
    // Rising Uppercut Elbow Strike (Pyongwon)
    chamber: {
      ...HIKITE_LEFT,
      shoulderR: [-1.32, 0.14, 0.06],
      elbowR: [-0.36, 0.35, 0],
      handPoseR: 'open',
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, -0.12, 0.12],
      shoulderL: [-2.02, -0.18, -0.10],
      elbowL: [-2.12, -1.20, 0],
      handPoseL: 'fist',
    },
    torsoYawKime: 0.18,
    activeLimb: 'left-arm',
  },

  'hechyeo-santeul-makgi': {
    // Spreading Mountain Block (Pyongwon / Sipjin)
    chamber: {
      shoulderL: [-0.96, -0.44, -0.36],
      elbowL: [-1.66, -0.82, 0],
      handPoseL: 'fist',
      shoulderR: [-0.96, 0.44, 0.36],
      elbowR: [-1.66, 0.82, 0],
      handPoseR: 'fist',
    },
    kime: {
      clavicleL: [0, 0, 0.08],
      shoulderL: [-0.28, 0.16, 1.36],
      elbowL: [-1.52, 1.28, 0],
      handPoseL: 'fist',
      clavicleR: [0, 0, -0.08],
      shoulderR: [-0.28, -0.16, -1.36],
      elbowR: [-1.52, -1.28, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  'hwangso-makgi': {
    // Ox/Bull Horn Double High Forearm Block (Sipjin / Jitae)
    chamber: {
      shoulderL: [-0.68, -0.36, -0.26],
      elbowL: [-1.56, -0.92, 0],
      handPoseL: 'fist',
      shoulderR: [-0.68, 0.36, 0.26],
      elbowR: [-1.56, 0.92, 0],
      handPoseR: 'fist',
    },
    kime: {
      clavicleL: [0, 0, 0.14],
      shoulderL: [-2.28, -0.14, 0.36],
      elbowL: [-1.22, 1.35, 0],
      handPoseL: 'fist',
      clavicleR: [0, 0, -0.14],
      shoulderR: [-2.28, 0.14, -0.36],
      elbowR: [-1.22, -1.35, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },

  'bawi-milgi': {
    // Slow Double-Palm Boulder Push (Sipjin)
    chamber: {
      shoulderL: [0.34, -0.14, 0.18],
      elbowL: [-1.92, -0.42, 0],
      wristL: [-0.52, 0, 0],
      handPoseL: 'palm',
      shoulderR: [0.34, 0.14, -0.18],
      elbowR: [-1.92, 0.42, 0],
      wristR: [-0.52, 0, 0],
      handPoseR: 'palm',
    },
    kime: {
      shoulderL: [-1.36, -0.12, -0.06],
      elbowL: [-0.14, 0.18, 0],
      wristL: [-0.72, 0, 0],
      handPoseL: 'palm',
      shoulderR: [-1.36, 0.12, 0.06],
      elbowR: [-0.14, -0.18, 0],
      wristR: [-0.72, 0, 0],
      handPoseR: 'palm',
    },
    activeLimb: 'both-arms',
  },

  'sonbadak-geodeureo-makgi': {
    // Palm-Assisted Outer Forearm Block (Sipjin)
    chamber: {
      shoulderL: [-0.58, -0.52, -0.52],
      elbowL: [-1.46, 0.78, 0],
      handPoseL: 'fist',
      shoulderR: [-0.40, -0.26, -0.40],
      elbowR: [-1.22, -0.55, 0],
      handPoseR: 'open',
    },
    kime: {
      shoulderL: [-0.94, 0.14, 0.36],
      elbowL: [-1.54, 1.15, 0],
      handPoseL: 'fist',
      shoulderR: [-0.66, 0.40, 0.18],
      elbowR: [-1.58, 0.92, 0],
      wristR: [-0.36, 0, 0],
      handPoseR: 'open',
    },
    torsoYawKime: -0.26,
    activeLimb: 'both-arms',
  },

  'nalgae-pyeogi': {
    // Slow Sweeping Eagle-Wings Spread (Chonkwon)
    chamber: {
      shoulderL: [-0.64, -0.36, -0.26],
      elbowL: [-0.78, -0.65, 0],
      handPoseL: 'open',
      shoulderR: [-0.64, 0.36, 0.26],
      elbowR: [-0.78, 0.65, 0],
      handPoseR: 'open',
    },
    kime: {
      clavicleL: [0, 0, 0.12],
      shoulderL: [-0.34, 0.14, 1.44],
      elbowL: [-0.36, -0.82, 0],
      wristL: [-0.24, 0, 0],
      handPoseL: 'open',
      clavicleR: [0, 0, -0.12],
      shoulderR: [-0.34, -0.14, -1.44],
      elbowR: [-0.36, 0.82, 0],
      wristR: [-0.24, 0, 0],
      handPoseR: 'open',
    },
    activeLimb: 'both-arms',
  },

  'sosum-jireugi': {
    // Soaring Rising Punch (Chonkwon)
    chamber: {
      ...HIKITE_LEFT,
      ...REACH_RIGHT_CHAMBER,
    },
    kime: {
      ...HIKITE_RIGHT,
      clavicleL: [0, -0.12, 0.10],
      shoulderL: [-1.92, -0.16, -0.08],
      elbowL: [-0.56, -1.35, 0],
      handPoseL: 'fist',
    },
    torsoYawKime: 0.16,
    activeLimb: 'left-arm',
  },

  'taesan-milgi': {
    // High + Low Double-Palm Great Mountain Push (Chonkwon)
    chamber: {
      shoulderL: [-0.66, -0.44, -0.36],
      elbowL: [-1.72, -0.55, 0],
      handPoseL: 'palm',
      shoulderR: [-0.42, 0.42, 0.28],
      elbowR: [-1.66, 0.55, 0],
      handPoseR: 'palm',
    },
    kime: {
      shoulderL: [-1.72, -0.14, -0.04],
      elbowL: [-0.22, 0.20, 0],
      wristL: [-0.68, 0, 0],
      handPoseL: 'palm',
      shoulderR: [-0.88, 0.14, 0.04],
      elbowR: [-0.26, -0.20, 0],
      wristR: [-0.68, 0, 0],
      handPoseR: 'palm',
    },
    torsoYawKime: -0.20,
    activeLimb: 'both-arms',
  },

  'sonnal-deung-hechyeo-makgi': {
    // Ridgehand Middle Opening Block (Hansoo)
    chamber: {
      shoulderL: [-0.90, -0.44, -0.38],
      elbowL: [-1.62, -0.82, 0],
      handPoseL: 'knifehand',
      shoulderR: [-0.90, 0.44, 0.38],
      elbowR: [-1.62, 0.82, 0],
      handPoseR: 'knifehand',
    },
    kime: {
      shoulderL: [-0.94, 0.22, 0.56],
      elbowL: [-1.38, -0.65, 0],
      handPoseL: 'knifehand',
      shoulderR: [-0.94, -0.22, -0.56],
      elbowR: [-1.38, 0.65, 0],
      handPoseR: 'knifehand',
    },
    activeLimb: 'both-arms',
  },

  'jageun-doltzeogi': {
    // Compact High/Low Hinge Block (Hansoo)
    chamber: {
      shoulderL: [-0.72, -0.36, -0.28],
      elbowL: [-1.56, -0.72, 0],
      handPoseL: 'palm',
      shoulderR: [-0.72, 0.36, 0.28],
      elbowR: [-1.56, 0.72, 0],
      handPoseR: 'palm',
    },
    kime: {
      shoulderL: [-1.96, -0.22, 0.12],
      elbowL: [-1.34, 0.90, 0],
      wristL: [-0.52, 0, 0],
      handPoseL: 'palm',
      shoulderR: [-0.62, 0.24, 0.06],
      elbowR: [-0.72, -1.10, 0],
      wristR: [-0.52, 0, 0],
      handPoseR: 'palm',
    },
    torsoYawKime: -0.22,
    activeLimb: 'both-arms',
  },

  'otgeoreo-olgul-makgi': {
    // High X-Fist Cross Block (Ilyeo)
    chamber: {
      shoulderL: [-0.54, 0.14, 0.26],
      elbowL: [-1.42, 0.55, 0],
      handPoseL: 'fist',
      shoulderR: [-0.54, -0.14, -0.26],
      elbowR: [-1.42, -0.55, 0],
      handPoseR: 'fist',
    },
    kime: {
      clavicleL: [0, 0, 0.14],
      shoulderL: [-2.22, -0.32, -0.22],
      elbowL: [-0.68, 1.15, 0],
      handPoseL: 'fist',
      clavicleR: [0, 0, -0.14],
      shoulderR: [-2.22, 0.32, 0.22],
      elbowR: [-0.68, -1.15, 0],
      handPoseR: 'fist',
    },
    activeLimb: 'both-arms',
  },
};

function resolveUpperTechniqueKey(techniqueId: string, targetZone?: TargetZone): string {
  const t = (techniqueId || '').toLowerCase();
  if (UPPER_TECHNIQUES[t]) return t;
  if (t.includes('bojumeok')) return 'bojumeok-junbi';
  if (t.includes('jebipoom')) return 'jebipoom-mok-chigi';
  if (t.includes('sonnal') && t.includes('mok')) return 'sonnal-mok-chigi';
  if (t.includes('hansonnal') && t.includes('olgul')) return 'hansonnal-olgul-biteureo-makgi';
  if (t.includes('hansonnal')) return 'hansonnal-momtong-bakkat-makgi';
  if (t.includes('sonnal') && t.includes('arae')) return 'sonnal-arae-makgi';
  if (t.includes('sonnal')) return 'sonnal-momtong-makgi';
  if (t.includes('batangson') && t.includes('geodeureo')) return 'batangson-geodeureo-makgi';
  if (t.includes('batangson')) return 'batangson-momtong-makgi';
  if (t.includes('geodeureo') && t.includes('arae')) return 'geodeureo-arae-makgi';
  if (t.includes('geodeureo')) return 'geodeureo-momtong-makgi';
  if (t.includes('hechyeo') && t.includes('arae')) return 'arae-hechyeo-makgi';
  if (t.includes('hechyeo')) return 'momtong-hechyeo-makgi';
  if (t.includes('gawi')) return 'gawi-makgi';
  if (t.includes('otgeoreo')) return 'otgeoreo-arae-makgi';
  if (t.includes('wesanteul')) return 'wesanteul-makgi';
  if (t.includes('santeul')) return 'santeul-makgi';
  if (t.includes('keumgang')) return 'keumgang-makgi';
  if (t.includes('olgul') && t.includes('bakkat')) return 'olgul-bakkat-makgi';
  if (t.includes('olgul') && t.includes('makgi')) return 'olgul-makgi';
  if (t.includes('momtong') && t.includes('bakkat')) return 'momtong-bakkat-makgi';
  if (t.includes('momtong') && t.includes('makgi')) return 'momtong-makgi';
  if (t.includes('arae') && t.includes('makgi')) return 'arae-makgi';
  if (t.includes('pyeonsonkkeut')) return 'pyeonsonkkeut-sewo-jireugi';
  if (t.includes('jechin')) return 'jechin-dujumeok-jireugi';
  if (t.includes('danggyeo')) return 'danggyeo-teok-jireugi';
  if (t.includes('yeop-jireugi')) return 'yeop-jireugi';
  if (t.includes('olgul') && t.includes('jireugi')) return 'olgul-jireugi';
  if (t.includes('jireugi') || t.includes('punch')) return 'momtong-jireugi';
  if (t.includes('deungjumeok') && t.includes('bakkat')) return 'deungjumeok-bakkat-chigi';
  if (t.includes('deungjumeok')) return 'deungjumeok-ap-chigi';
  if (t.includes('mejumeok')) return 'mejumeok-naeryeo-chigi';
  if (t.includes('palkup') && t.includes('pyojeok')) return 'palkup-pyojeok-chigi';
  if (t.includes('palkup')) return 'palkup-dollyeo-chigi';
  if (t.includes('sonnal-deung')) return 'sonnal-deung-hechyeo-makgi';
  if (t.includes('sonbadak-geodeureo')) return 'sonbadak-geodeureo-makgi';
  if (t.includes('hechyeo-santeul')) return 'hechyeo-santeul-makgi';
  if (t.includes('hwangso')) return 'hwangso-makgi';
  if (t.includes('bawi-milgi')) return 'bawi-milgi';
  if (t.includes('taesan-milgi')) return 'taesan-milgi';
  if (t.includes('nalgae')) return 'nalgae-pyeogi';
  if (t.includes('sosum')) return 'sosum-jireugi';
  if (t.includes('meongye')) return 'meongye-chigi';
  if (t.includes('palkup') && t.includes('ollyeo')) return 'palkup-ollyeo-chigi';
  if (t.includes('jageun-doltzeogi')) return 'jageun-doltzeogi';
  if (t.includes('otgeoreo') && t.includes('olgul')) return 'otgeoreo-olgul-makgi';
  if (t.includes('tongmilgi')) return 'batangson-momtong-makgi';
  if (t.includes('agwison') || t.includes('kaljaebi')) return 'agwison-kaljaebi';
  if (t.includes('doltzeogi')) return 'momtong-hechyeo-makgi';
  if (targetZone === 'high') return 'olgul-makgi';
  if (targetZone === 'low') return 'arae-makgi';
  return 'momtong-jireugi';
}

/* -------------------------------------------------------------------------- */
/*  Poomsae Kick Sequences (Authored for RIGHT LEG KICKING on LEFT SUPPORT)   */
/*  Mirrored cleanly when handOrFoot === 'left'!                              */
/* -------------------------------------------------------------------------- */

function isKickOrKneeTech(techId: string): boolean {
  const t = (techId || '').toLowerCase();
  return t.includes('chagi') || t.includes('kick') || t.includes('mureup');
}

function buildPoomsaeKickPose(
  stanceBase: HumanoidPose3D,
  techId: string,
  phase: number,
  targetZone: TargetZone | undefined
): HumanoidPose3D {
  const t = (techId || '').toLowerCase();
  const isHigh = targetZone === 'high';

  const guardArms: PartialHumanoidPose3D = {
    shoulderL: [-0.72, -0.22, 0.24],
    elbowL: [-1.62, 0.65, 0],
    handPoseL: 'fist',
    shoulderR: [-0.62, 0.24, -0.24],
    elbowR: [-1.72, -0.65, 0],
    handPoseR: 'fist',
  };

  // --- 1. AP-CHAGI (Front Snap Kick) ---
  if (t.includes('dubal-dangsang')) {
    // Jumping Double Front Kick (Taegeuk 8 Jang!): airborne scissor kick!
    const takeoff = mergePose(stanceBase, {
      ...guardArms,
      pelvisPos: [0, 0.80, 0],
      hipL: [-0.65, 0.08, 0.08],
      kneeL: [1.18, 0, 0],
      hipR: [-0.45, -0.08, -0.08],
      kneeR: [1.05, 0, 0],
      groundMode: 'both',
      activeLimb: 'left-leg',
    });
    const kick1 = mergePose(createNeutralPose(), {
      ...guardArms,
      pelvisPos: [0, 1.24, 0.06],
      pelvisRot: [-0.14, -0.14, 0],
      hipL: [-1.52, 0.08, 0.06],
      kneeL: [0.16, 0, 0],
      ankleL: [0.58, 0, 0],
      hipR: [-1.18, -0.08, -0.06],
      kneeR: [1.92, 0, 0],
      groundMode: 'none',
      activeLimb: 'left-leg',
    });
    const kick2 = mergePose(createNeutralPose(), {
      ...guardArms,
      pelvisPos: [0, 1.32, 0.12],
      pelvisRot: [-0.20, 0.14, 0],
      hipL: [-0.55, 0.08, 0.06],
      kneeL: [1.65, 0, 0],
      hipR: [-1.86, -0.06, -0.06],
      kneeR: [0.06, 0, 0],
      ankleR: [0.62, 0, 0],
      toeR: [-0.52, 0, 0],
      groundMode: 'none',
      activeLimb: 'right-leg',
    });
    return evaluateKeyframes(
      [
        { t: 0.0, pose: stanceBase },
        { t: 0.18, pose: groundPoseToFloor(takeoff), ease: easeInOutCubic },
        { t: 0.44, pose: kick1, ease: easeOutQuart },
        { t: 0.72, pose: kick2, ease: easeOutExpo },
        { t: 1.0, pose: stanceBase, ease: easeInOutCubic },
      ],
      phase
    );
  }

  if (t.includes('mureup')) {
    // Knee Break Strike (Mureup-chigi): hands pull target down into smashing knee!
    const chamber = groundPoseToFloor(
      mergePose(stanceBase, {
        pelvisRot: [-0.08, -0.12, 0],
        shoulderL: [-2.18, -0.18, 0.16],
        elbowL: [-0.42, 0.3, 0],
        handPoseL: 'open',
        shoulderR: [-2.18, 0.18, -0.16],
        elbowR: [-0.42, -0.3, 0],
        handPoseR: 'open',
        hipL: [-0.20, 0.08, 0.04],
        kneeL: [0.34, 0, 0],
        ankleL: [-0.14, 0, 0],
        hipR: [0.32, -0.10, -0.06],
        kneeR: [0.82, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    const smash = groundPoseToFloor(
      mergePose(stanceBase, {
        pelvisRot: [-0.18, 0.16, 0],
        spineUpper: [0.22, 0, 0],
        shoulderL: [-0.88, -0.24, -0.08],
        elbowL: [-1.42, 0.65, 0],
        handPoseL: 'fist',
        shoulderR: [-0.88, 0.24, 0.08],
        elbowR: [-1.42, -0.65, 0],
        handPoseR: 'fist',
        hipL: [-0.12, 0.14, 0.04],
        kneeL: [0.18, 0, 0],
        ankleL: [-0.06, 0, 0],
        hipR: [-1.74, -0.06, -0.04],
        kneeR: [2.22, 0, 0],
        ankleR: [0.68, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    return evaluateKeyframes(
      [
        { t: 0.0, pose: stanceBase },
        { t: 0.28, pose: chamber, ease: easeInOutCubic },
        { t: 0.62, pose: smash, ease: easeOutExpo },
        { t: 0.82, pose: smash },
        { t: 1.0, pose: stanceBase, ease: easeInOutCubic },
      ],
      phase
    );
  }

  if (t.includes('dollyeo')) {
    // Authentic Kukkiwon Dollyeo-chagi: 150-180° support-foot pivot, ~82° horizontal hip turnover, plantarflexed instep whip & crisp rechamber!
    const chamber = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        ...guardArms,
        pelvisRot: [-0.10, 0.76, -0.26],
        spineUpper: [0.04, -0.24, 0.14],
        head: [0, -0.52, 0.10],
        hipL: [-0.14, 0.62, 0.12],
        kneeL: [0.24, 0, 0],
        ankleL: [-0.10, 0.26, -0.08],
        // Tight horizontal tucked knee chamber
        hipR: [-1.32, -0.48, -0.82],
        kneeR: [2.22, 0, 0],
        ankleR: [0.78, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    const snap = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        ...guardArms,
        pelvisRot: [-0.16, 1.44, isHigh ? -0.60 : -0.48],
        spineLower: [0, -0.18, 0.16],
        spineUpper: [0.06, -0.28, 0.20],
        neck: [0, -0.48, 0.10],
        head: [0, -0.50, 0.12],
        // Support foot fully pivoted ~165° on ball of foot!
        hipL: [-0.06, 0.88, 0.16],
        kneeL: [0.12, 0, 0],
        ankleL: [-0.06, 0.34, -0.14],
        // Full hip turnover & snapping plantarflexed instep whip!
        hipR: [isHigh ? -1.90 : -1.62, -0.36, -0.78],
        kneeR: [0.04, 0, 0],
        ankleR: [0.88, 0, 0],
        toeR: [0.24, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    return evaluateKeyframes(
      [
        { t: 0.0, pose: stanceBase },
        { t: 0.26, pose: chamber, ease: easeInOutCubic },
        { t: 0.56, pose: snap, ease: easeOutExpo },
        { t: 0.76, pose: chamber, ease: easeOutQuart },
        { t: 1.0, pose: stanceBase, ease: easeInOutCubic },
      ],
      phase
    );
  }

  if (t.includes('twieo-yeop')) {
    // Jumping Airborne Side Kick (Chonkwon / Ilyeo): true mid-air leap with horizontal side-blade extension!
    const takeoff = groundPoseToFloor(
      mergePose(stanceBase, {
        ...guardArms,
        hipL: [-0.62, 0.10, 0.08],
        kneeL: [1.14, 0, 0],
        hipR: [-0.46, -0.10, -0.08],
        kneeR: [1.06, 0, 0],
        groundMode: 'both',
        activeLimb: 'right-leg',
      })
    );
    const airborneSide = mergePose(createNeutralPose(), {
      ...guardArms,
      pelvisPos: [0, 1.32, 0.14],
      pelvisRot: [-0.10, 1.54, -0.58],
      spineLower: [0, -0.18, 0.18],
      spineUpper: [0.04, -0.26, 0.22],
      neck: [0, -0.54, 0.14],
      head: [0, -0.54, 0.14],
      // Trailing leg tucked cleanly tight in midair!
      hipL: [-1.18, 0.28, 0.30],
      kneeL: [2.06, 0, 0],
      ankleL: [0.58, 0, 0],
      // Full horizontal flying side-blade thrust!
      hipR: [-0.14, 0.24, -1.72],
      kneeR: [0.04, 0, 0],
      ankleR: [-0.46, 0, 0.46],
      groundMode: 'none',
      activeLimb: 'right-leg',
    });
    return evaluateKeyframes(
      [
        { t: 0.0, pose: stanceBase },
        { t: 0.20, pose: takeoff, ease: easeInOutCubic },
        { t: 0.54, pose: airborneSide, ease: easeOutExpo },
        { t: 0.76, pose: airborneSide },
        { t: 1.0, pose: stanceBase, ease: easeInOutCubic },
      ],
      phase
    );
  }

  if (t.includes('yeop')) {
    // Authentic Kukkiwon Yeop-chagi: 180° heel-to-target support pivot + lateral counter-lean + straight horizontal foot-blade thrust (발날)!
    const chamber = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        ...guardArms,
        pelvisRot: [-0.08, 1.04, -0.30],
        spineUpper: [0.04, -0.28, 0.16],
        neck: [0, -0.42, 0.08],
        head: [0, -0.36, 0.08],
        hipL: [-0.14, 0.72, 0.14],
        kneeL: [0.24, 0, 0],
        ankleL: [-0.10, 0.28, -0.10],
        hipR: [-1.48, 0.24, -0.68],
        kneeR: [2.24, 0, 0],
        ankleR: [-0.42, 0, 0.38], // Foot blade sharply cocked!
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    const thrust = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        ...guardArms,
        pelvisRot: [-0.12, 1.56, isHigh ? -0.66 : -0.52],
        spineLower: [0, -0.18, 0.18],
        spineUpper: [0.04, -0.26, 0.24],
        neck: [0, -0.56, 0.14],
        head: [0, -0.54, 0.14],
        hipL: [-0.06, 0.94, 0.18],
        kneeL: [0.10, 0, 0],
        ankleL: [-0.04, 0.42, -0.16],
        // Straight horizontal piston blade-of-foot extension!
        hipR: [-0.16, 0.26, isHigh ? -1.90 : -1.66],
        kneeR: [0.04, 0, 0],
        ankleR: [-0.46, 0, 0.46],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    return evaluateKeyframes(
      [
        { t: 0.0, pose: stanceBase },
        { t: 0.28, pose: chamber, ease: easeInOutCubic },
        { t: 0.56, pose: thrust, ease: easeOutExpo },
        { t: 0.76, pose: chamber, ease: easeOutQuart },
        { t: 1.0, pose: stanceBase, ease: easeInOutCubic },
      ],
      phase
    );
  }

  if (t.includes('dwit-chagi')) {
    // Authentic Kukkiwon Dwit-chagi: 180° spin + head snaps over shoulder first + tight grazing knee -> linear backward heel thrust -> rechamber!
    const spinChamber = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        ...guardArms,
        pelvisRot: [0.22, -Math.PI * 0.94, -0.06],
        spineUpper: [0.12, -0.26, 0.04],
        neck: [-0.08, -0.58, 0],
        head: [-0.08, -0.68, 0],
        hipL: [-0.20, 0.14, 0.06],
        kneeL: [0.34, 0, 0],
        ankleL: [-0.14, 0, 0],
        hipR: [-0.38, 0.06, -0.08],
        kneeR: [2.22, 0, 0],
        ankleR: [-0.36, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    const thrust = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        ...guardArms,
        pelvisRot: [0.54, -Math.PI * 0.96, -0.10],
        spineLower: [0.16, -0.16, 0.06],
        spineUpper: [0.18, -0.24, 0.08],
        neck: [-0.18, -0.62, 0.06],
        head: [-0.14, -0.72, 0.06],
        hipL: [-0.46, 0.18, 0.06],
        kneeL: [0.22, 0, 0],
        ankleL: [0.12, 0, 0],
        hipR: [1.18, 0.04, -0.06],
        kneeR: [0.04, 0, 0],
        ankleR: [-0.44, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    return evaluateKeyframes(
      [
        { t: 0.0, pose: stanceBase },
        { t: 0.28, pose: spinChamber, ease: easeOutQuart },
        { t: 0.58, pose: thrust, ease: easeOutExpo },
        { t: 0.78, pose: spinChamber, ease: easeOutQuart },
        { t: 1.0, pose: stanceBase, ease: easeInOutCubic },
      ],
      phase
    );
  }

  if (t.includes('naeryeo')) {
    // Authentic Kukkiwon Naeryeo-chagi (Axe Kick): sky-high crescent rise -> crisp downward heel chop!
    const rise = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        ...guardArms,
        pelvisRot: [-0.26, 0.36, -0.20],
        spineLower: [-0.08, -0.12, 0.08],
        spineUpper: [0.06, -0.12, 0.08],
        hipL: [-0.10, 0.38, 0.06],
        kneeL: [0.14, 0, 0],
        ankleL: [-0.04, 0, -0.06],
        hipR: [-2.44, -0.16, -0.28],
        kneeR: [0.10, 0, 0],
        ankleR: [0.64, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    const chop = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        ...guardArms,
        pelvisRot: [-0.14, 0.44, -0.14],
        spineUpper: [0.16, -0.16, 0.06],
        hipL: [-0.12, 0.42, 0.06],
        kneeL: [0.18, 0, 0],
        ankleL: [-0.06, 0, -0.06],
        hipR: [-1.68, -0.12, -0.10],
        kneeR: [0.05, 0, 0],
        ankleR: [-0.28, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    return evaluateKeyframes(
      [
        { t: 0.0, pose: stanceBase },
        { t: 0.36, pose: rise, ease: easeOutQuart },
        { t: 0.62, pose: chop, ease: easeOutExpo },
        { t: 0.80, pose: chop },
        { t: 1.0, pose: stanceBase, ease: easeInOutCubic },
      ],
      phase
    );
  }

  if (t.includes('huryeo')) {
    // Authentic Kukkiwon Dwi-huryeo-chagi (Spinning Hook Kick): 180° spin + head spot -> high sweeping heel hook!
    const spinCoil = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        ...guardArms,
        pelvisRot: [0.24, -Math.PI * 0.94, -0.14],
        spineUpper: [0.14, -0.28, 0.08],
        neck: [-0.10, -0.62, 0.06],
        head: [-0.10, -0.72, 0.06],
        hipL: [-0.20, 0.16, 0.06],
        kneeL: [0.34, 0, 0],
        ankleL: [-0.14, 0, 0],
        hipR: [-0.46, 0.14, -0.28],
        kneeR: [1.96, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    const highSweep = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        ...guardArms,
        pelvisRot: [0.46, -Math.PI * 1.18, -0.56],
        spineLower: [0.14, -0.22, 0.22],
        spineUpper: [0.16, -0.28, 0.24],
        neck: [-0.16, -0.58, 0.14],
        head: [-0.12, -0.62, 0.14],
        hipL: [-0.36, 0.24, 0.14],
        kneeL: [0.18, 0, 0],
        ankleL: [0.06, 0, -0.12],
        hipR: [0.76, 0.28, -1.76],
        kneeR: [0.06, 0, 0],
        ankleR: [0.56, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    const hookSnap = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        ...guardArms,
        pelvisRot: [0.38, -Math.PI * 1.56, -0.46],
        spineLower: [0.10, -0.18, 0.18],
        spineUpper: [0.12, -0.22, 0.18],
        neck: [-0.12, -0.46, 0.10],
        head: [-0.10, -0.48, 0.10],
        hipL: [-0.28, 0.34, 0.12],
        kneeL: [0.22, 0, 0],
        ankleL: [0.02, 0, -0.10],
        hipR: [0.42, -0.24, -1.86],
        kneeR: [1.18, 0, 0],
        ankleR: [0.42, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    const finish = clonePose(stanceBase);
    finish.pelvisRot[1] -= Math.PI * 2;
    return evaluateKeyframes(
      [
        { t: 0.0, pose: stanceBase },
        { t: 0.24, pose: spinCoil, ease: easeOutQuart },
        { t: 0.48, pose: highSweep, ease: easeOutExpo },
        { t: 0.68, pose: hookSnap, ease: easeOutExpo },
        { t: 1.0, pose: finish, ease: easeInOutCubic },
      ],
      phase
    );
  }

  if (t.includes('pyojeok')) {
    // Target Crescent Kick (Pyojeok-chagi): inside-to-outside crescent slapping outstretched left palm!
    const chamber = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        shoulderL: [-1.42, -0.18, 0.22],
        elbowL: [-0.24, -0.65, 0],
        handPoseL: 'open',
        ...HIKITE_RIGHT,
        pelvisRot: [-0.08, -0.22, -0.06],
        hipL: [-0.12, 0.16, 0.04],
        kneeL: [0.22, 0, 0],
        ankleL: [-0.10, 0, 0],
        hipR: [-1.18, 0.22, -0.54],
        kneeR: [1.10, 0, 0],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    const slap = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        shoulderL: [-1.46, -0.24, 0.04],
        elbowL: [-0.18, -0.92, 0],
        handPoseL: 'open',
        ...HIKITE_RIGHT,
        pelvisRot: [-0.16, 0.34, -0.12],
        spineUpper: [0.06, -0.18, 0.06],
        hipL: [-0.08, 0.26, 0.06],
        kneeL: [0.14, 0, 0],
        ankleL: [-0.06, 0, 0],
        hipR: [-1.72, 0.38, 0.22],
        kneeR: [0.08, 0, 0],
        ankleR: [-0.28, 0, -0.26],
        groundMode: 'left',
        activeLimb: 'right-leg',
      })
    );
    return evaluateKeyframes(
      [
        { t: 0.0, pose: stanceBase },
        { t: 0.28, pose: chamber, ease: easeInOutCubic },
        { t: 0.56, pose: slap, ease: easeOutExpo },
        { t: 0.76, pose: chamber, ease: easeOutQuart },
        { t: 1.0, pose: stanceBase, ease: easeInOutCubic },
      ],
      phase
    );
  }

  // Default Kick: AP-CHAGI (Kukkiwon Front Snap Kick — high vertical knee chamber -> ball-of-foot snap -> rechamber!)
  const chamber = groundPoseToFloor(
    mergePose(createNeutralPose(), {
      ...guardArms,
      pelvisRot: [-0.08, 0.10, -0.04],
      spineUpper: [0.05, -0.08, 0],
      hipL: [-0.14, 0.22, 0.04],
      kneeL: [0.24, 0, 0],
      ankleL: [-0.10, 0, 0],
      hipR: [-1.52, -0.06, -0.06],
      kneeR: [2.22, 0, 0],
      ankleR: [0.58, 0, 0],
      toeR: [-0.52, 0, 0], // Ball of foot (Ap-chuk) pulled back!
      groundMode: 'left',
      activeLimb: 'right-leg',
    })
  );
  const snap = groundPoseToFloor(
    mergePose(createNeutralPose(), {
      ...guardArms,
      pelvisRot: [isHigh ? -0.24 : -0.16, 0.16, -0.08],
      spineLower: [-0.06, -0.08, 0],
      spineUpper: [0.10, -0.08, 0],
      hipL: [-0.08, 0.30, 0.04],
      kneeL: [0.14, 0, 0],
      ankleL: [-0.06, 0, 0],
      hipR: [isHigh ? -2.02 : -1.68, -0.04, -0.04],
      kneeR: [0.05, 0, 0],
      ankleR: [0.68, 0, 0],
      toeR: [-0.62, 0, 0],
      groundMode: 'left',
      activeLimb: 'right-leg',
    })
  );
  return evaluateKeyframes(
    [
      { t: 0.0, pose: stanceBase },
      { t: 0.28, pose: chamber, ease: easeInOutCubic },
      { t: 0.56, pose: snap, ease: easeOutExpo },
      { t: 0.76, pose: chamber, ease: easeOutQuart },
      { t: 1.0, pose: stanceBase, ease: easeInOutCubic },
    ],
    phase
  );
}

/* -------------------------------------------------------------------------- */
/*  Single Upper-Body Multi-Phase Synthesizer (Chamber -> Snap -> Kime)       */
/* -------------------------------------------------------------------------- */

function buildUpperTechniquePose(
  stanceBase: HumanoidPose3D,
  techId: string,
  phase: number,
  handOrFoot: HandOrFoot,
  targetZone: TargetZone | undefined
): HumanoidPose3D {
  const t = (techId || '').toLowerCase();

  // Special case: Double Middle Punch (Dubeon-momtong-jireugi) — crisp left-then-right 1-2 snap!
  if (t.includes('dubeon')) {
    const p1 = buildUpperTechniquePose(stanceBase, 'momtong-jireugi', clamp(phase * 2, 0, 1), handOrFoot, targetZone);
    if (phase <= 0.48) return p1;
    const altSide: HandOrFoot = handOrFoot === 'right' ? 'left' : 'right';
    const p2 = buildUpperTechniquePose(stanceBase, 'momtong-jireugi', clamp((phase - 0.48) / 0.52, 0, 1), altSide, targetZone);
    return p2;
  }

  const key = resolveUpperTechniqueKey(techId, targetZone);
  const tmpl = UPPER_TECHNIQUES[key] ?? UPPER_TECHNIQUES['momtong-jireugi'];

  // Author on left side, then mirror upper-body deltas cleanly if executing with right side!
  const isRightSide = handOrFoot === 'right';
  const prepareTemplatePose = (override: PartialHumanoidPose3D, yawBoost = 0): HumanoidPose3D => {
    const neutralWithUpper = mergePose(createNeutralPose(), override);
    const orientedUpper = isRightSide ? mirrorPose(neutralWithUpper) : neutralWithUpper;

    const merged = clonePose(stanceBase);
    merged.clavicleL = orientedUpper.clavicleL;
    merged.clavicleR = orientedUpper.clavicleR;
    merged.shoulderL = orientedUpper.shoulderL;
    merged.shoulderR = orientedUpper.shoulderR;
    merged.elbowL = orientedUpper.elbowL;
    merged.elbowR = orientedUpper.elbowR;
    merged.wristL = orientedUpper.wristL;
    merged.wristR = orientedUpper.wristR;
    merged.handPoseL = orientedUpper.handPoseL;
    merged.handPoseR = orientedUpper.handPoseR;
    merged.activeLimb = orientedUpper.activeLimb ?? tmpl.activeLimb;

    if (yawBoost !== 0) {
      const signedYaw = isRightSide ? -yawBoost : yawBoost;
      merged.spineLower[1] += signedYaw * 0.45;
      merged.spineUpper[1] += signedYaw * 0.55;
      // Head counter-rotates so athlete eyes stay locked cleanly on target!
      merged.neck[1] -= signedYaw * 0.45;
      merged.head[1] -= signedYaw * 0.55;
    }

    if (override.neck) merged.neck = isRightSide ? [override.neck[0], -override.neck[1], -override.neck[2]] : [...override.neck];
    if (override.head) merged.head = isRightSide ? [override.head[0], -override.head[1], -override.head[2]] : [...override.head];

    return groundPoseToFloor(merged);
  };

  const chamberYaw = -(tmpl.torsoYawKime ?? 0.14) * 0.65;
  const chamberPose = prepareTemplatePose(tmpl.chamber, chamberYaw);
  const kimePose = prepareTemplatePose(tmpl.kime, tmpl.torsoYawKime ?? 0);

  // Authentic Kukkiwon 3-phase timing:
  // 0.00..0.30: tight chamber windup -> 0.30..0.68: explosive snap & corkscrew -> 0.68..1.00: crisp Kime hold!
  return evaluateKeyframes(
    [
      { t: 0.0, pose: chamberPose },
      { t: 0.28, pose: chamberPose, ease: easeInOutCubic },
      { t: 0.66, pose: kimePose, ease: easeOutExpo },
      { t: 1.0, pose: kimePose },
    ],
    phase
  );
}

/* -------------------------------------------------------------------------- */
/*  Referee Eye 3D Biomechanical Fault Distortions                            */
/* -------------------------------------------------------------------------- */

function applyPoomsaeFault(
  pose: HumanoidPose3D,
  fault: ExtendedPoomsaeFaultType | null | undefined,
  phase: number
): HumanoidPose3D {
  if (!fault || fault === 'none') return pose;

  let out = clonePose(pose);

  switch (fault) {
    case 'shallow-stance':
      // Straightens knees visibly & raises hips ~14cm (classic -0.1 / -0.3 accuracy fault!)
      out.hipL[0] *= 0.48;
      out.hipR[0] *= 0.48;
      out.kneeL[0] *= 0.32;
      out.kneeR[0] *= 0.32;
      out.ankleL[0] *= 0.4;
      out.ankleR[0] *= 0.4;
      return groundPoseToFloor(out);

    case 'wrong-height':
    case 'wrong-height-block':
      // Drops/flares blocking or punching arm noticeably off target zone
      out.shoulderL[0] += 0.42;
      out.shoulderR[0] += 0.36;
      out.elbowL[2] += 0.25;
      return out;

    case 'off-balance':
    case 'off-balance-lean': {
      // Visibly unstable torso pitch & sideways roll wobble!
      const wobble = Math.sin(phase * Math.PI * 3) * 0.16;
      out = addPoseOffset(out, {
        pelvisRot: [0.16, 0, 0.22 + wobble],
        spineUpper: [0.14, 0, 0.18 + wobble * 0.5],
        shoulderL: [0, 0, 0.35],
        shoulderR: [0, 0, -0.35],
      });
      return groundPoseToFloor(out);
    }

    case 'wrong-direction':
      // Faces ~42° off the correct Yeonmuseon axis!
      out.pelvisRot[1] += 0.74;
      return out;

    case 'wrong-hand-or-stance':
      // Mirrors execution onto the incorrect hand/stance side!
      return groundPoseToFloor(mirrorPose(out));

    case 'dropped-chamber':
      // Lazy hanging Hikite pulling elbow & collapsed guard
      out.shoulderL[0] += 0.35;
      out.elbowL[0] *= 0.45;
      out.shoulderR[0] += 0.35;
      out.elbowR[0] *= 0.45;
      return out;

    case 'timing-rush':
    case 'hesitation-pause':
      // Subtle premature shrug / slumped upper-body posture during hold
      out = addPoseOffset(out, {
        spineUpper: [0.10, 0, 0],
        neck: [0.14, 0, 0],
      });
      return out;

    case 'missed-kihap':
      // Visibly muted/slack finish lacking crisp Kime extension
      out.spineUpper[0] += 0.08;
      out.elbowL[0] -= 0.16;
      out.elbowR[0] -= 0.16;
      return out;

    default:
      return out;
  }
}

/* -------------------------------------------------------------------------- */
/*  Public API: getPoomsaeStepPose3D                                          */
/* -------------------------------------------------------------------------- */

/**
 * Generates a 100% biomechanically faithful 3D Kukkiwon Poomsae pose for any
 * canonical step across all 17 Poomsae forms (Taegeuk 1–8 & 9 Black Belt Dan forms).
 *
 * @param step  PoomsaeStep (or minimal PoomsaeStepInput)
 * @param phase Normalized animation phase in [0..1] (0..0.30 chamber -> 0.30..0.68 snap -> 0.68..1.0 hold)
 * @param fault Optional Referee Eye fault distortion
 */
export function getPoomsaeStepPose3D(
  step: PoomsaeStep | PoomsaeStepInput,
  phase: number,
  fault?: ExtendedPoomsaeFaultType | PoomsaeFaultType | null
): HumanoidPose3D {
  const safePhase = clamp(Number.isFinite(phase) ? phase : 1, 0, 1);
  const canonicalStance = normalizeStanceId3D(step.stanceId);
  const handOrFoot: HandOrFoot = step.handOrFoot ?? 'left';

  // Determine stance base & mirror stance naturally when right side leads asymmetric stances
  let stanceBase = clonePose(STANCE_BASES_3D[canonicalStance]);
  const asymmetricStances: CanonicalStanceId[] = [
    'ap-seogi',
    'ap-kubi',
    'dwit-kubi',
    'beom-seogi',
    'hakdari-seogi',
    'ogeum-seogi',
    'kkoa-seogi',
    'gyeotdari-seogi',
  ];
  if (handOrFoot === 'right' && asymmetricStances.includes(canonicalStance)) {
    stanceBase = mirrorPose(stanceBase);
  }

  let pose: HumanoidPose3D;

  // Handle two-part combo steps (e.g. Ap-chagi followed by Momtong-jireugi!)
  if (step.secondaryTechniqueId && step.secondaryTechniqueId.trim().length > 0) {
    if (safePhase < 0.50) {
      const subP = clamp(safePhase / 0.50, 0, 1);
      if (isKickOrKneeTech(step.techniqueId)) {
        const rawKick = buildPoomsaeKickPose(stanceBase, step.techniqueId, subP, step.targetZone);
        pose = handOrFoot === 'left' ? mirrorPose(rawKick) : rawKick;
      } else {
        pose = buildUpperTechniquePose(stanceBase, step.techniqueId, subP, handOrFoot, step.targetZone);
      }
    } else {
      const subP = clamp((safePhase - 0.50) / 0.50, 0, 1);
      const secondaryPose = isKickOrKneeTech(step.secondaryTechniqueId)
        ? buildPoomsaeKickPose(stanceBase, step.secondaryTechniqueId, subP, step.targetZone)
        : buildUpperTechniquePose(stanceBase, step.secondaryTechniqueId, subP, handOrFoot, step.targetZone);

      // Smoothly blend the handoff seam across [0.50..0.58]
      if (safePhase < 0.58) {
        const prevEnd = isKickOrKneeTech(step.techniqueId)
          ? (handOrFoot === 'left' ? mirrorPose(buildPoomsaeKickPose(stanceBase, step.techniqueId, 1, step.targetZone)) : buildPoomsaeKickPose(stanceBase, step.techniqueId, 1, step.targetZone))
          : buildUpperTechniquePose(stanceBase, step.techniqueId, 1, handOrFoot, step.targetZone);
        pose = blendPoses(prevEnd, secondaryPose, (safePhase - 0.50) / 0.08, easeInOutCubic);
      } else {
        pose = secondaryPose;
      }
    }
  } else if (isKickOrKneeTech(step.techniqueId)) {
    // Primary kick: authored for right leg kicking; mirror when left leg kicks!
    const kickBase = handOrFoot === 'left' ? mirrorPose(stanceBase) : stanceBase;
    const rawKick = buildPoomsaeKickPose(kickBase, step.techniqueId, safePhase, step.targetZone);
    pose = handOrFoot === 'left' ? mirrorPose(rawKick) : rawKick;
  } else {
    pose = buildUpperTechniquePose(stanceBase, step.techniqueId, safePhase, handOrFoot, step.targetZone);
  }

  // Subtle Kihap energy chest lift & firm stance lock during explosive climax
  if (step.isKihap && safePhase > 0.55) {
    const kihapBoost = Math.sin(clamp((safePhase - 0.55) / 0.45, 0, 1) * Math.PI) * 0.05;
    pose.spineUpper[0] -= kihapBoost;
    pose.head[0] -= kihapBoost * 0.6;
  }

  return applyPoomsaeFault(pose, fault, safePhase);
}
