import type * as THREE from 'three';
import type {
  BlockZone,
  CombatMoveId,
  Corner,
  FacialExpression,
  FeintId,
  FootworkId,
  HandOrFoot,
  KyorugiTechniqueId,
  PoomsaeFaultType,
  StanceId,
  StepTempo,
  TargetZone,
} from '../../types/taekwondo';

export type { FacialExpression };

/* -------------------------------------------------------------------------- */
/*  Core 3D Anatomical Rig Types                                              */
/* -------------------------------------------------------------------------- */

/** 3D tuple: meters for positions, radians for Euler joint rotations. */
export type Vec3Tuple = [number, number, number];

/** Articulated hand pose shapes rendered by the 3D humanoid rig. */
export type HandPose = 'fist' | 'knifehand' | 'spearhand' | 'palm' | 'open';

/** Which foot (or both/none) anchors to floor y = 0 during ground solving. */
export type GroundSupportMode = 'both' | 'left' | 'right' | 'none';

/** Active striking/blocking limb for 3D motion trails and visual emphasis. */
export type ActiveLimbId =
  | 'left-arm'
  | 'right-arm'
  | 'both-arms'
  | 'left-leg'
  | 'right-leg'
  | 'none';

/**
 * Full 24+ joint hierarchical 3D biomechanical pose specification.
 *
 * Local Right-Handed Coordinate Convention (Y-up, athlete facing +Z):
 * - +Y: Up (floor is y = 0, standing pelvis ≈ 0.94m, head crown ≈ 1.76m)
 * - +Z: Forward (direction of athlete gaze/chest when pelvis yaw = 0)
 * - +X: Athlete's LEFT side (-X is athlete's RIGHT side)
 *
 * Joint Rotation Sign Conventions (Right-Hand Rule):
 * - Pelvis / Spine / Neck / Head (order 'YXZ'):
 *     rx > 0 leans/pitches FORWARD (+Y toward +Z); rx < 0 leans BACKWARD
 *     ry > 0 turns/yaws toward athlete's LEFT (+Z toward +X); ry < 0 turns RIGHT
 *     rz > 0 tilts toward athlete's RIGHT; rz < 0 tilts toward athlete's LEFT
 * - Arms & Legs (hanging along -Y in neutral T/A-down posture):
 *     Hip / Shoulder (order 'YXZ'):
 *       rx < 0 raises limb FORWARD (+Z); rx > 0 extends limb BACKWARD (-Z)
 *       ry > 0 rotates limb externally on LEFT / internally on RIGHT
 *       rz > 0 moves limb toward +X (abducts LEFT / adducts RIGHT)
 *       rz < 0 moves limb toward -X (abducts RIGHT / adducts LEFT)
 *     Elbow (order 'XYZ'):
 *       [flexion, forearmPronationTwist, 0]
 *       flexion <= 0 bends forearm FORWARD toward shoulder (0 = straight, -1.57 = 90°)
 *       forearmPronationTwist rotates radius/ulna around limb axis (-Y) for Taekwondo corkscrew!
 *     Knee (order 'XYZ'):
 *       [flexion, 0, 0]
 *       flexion >= 0 bends shin BACKWARD toward hamstring (0 = straight, +1.57 = 90°, +2.25 = tight chamber)
 *     Ankle (order 'XYZ'):
 *       [pitch, yaw, roll]
 *       pitch > 0 plantarflexes (points toes/instep down for roundhouse/back-kick);
 *       pitch < 0 dorsiflexes (pulls toes back for Ap-chagi ball / Yeop-chagi foot blade)
 */
export interface HumanoidPose3D {
  pelvisPos: Vec3Tuple;
  pelvisRot: Vec3Tuple; // [pitch, yaw, roll]

  spineLower: Vec3Tuple;
  spineUpper: Vec3Tuple;
  chest: Vec3Tuple;
  neck: Vec3Tuple;
  head: Vec3Tuple;

  clavicleL: Vec3Tuple;
  clavicleR: Vec3Tuple;
  shoulderL: Vec3Tuple;
  shoulderR: Vec3Tuple;
  elbowL: Vec3Tuple; // [flexion (<=0), forearmPronationTwist, 0]
  elbowR: Vec3Tuple; // [flexion (<=0), forearmPronationTwist, 0]
  wristL: Vec3Tuple;
  wristR: Vec3Tuple;
  handPoseL: HandPose;
  handPoseR: HandPose;

  hipL: Vec3Tuple;
  hipR: Vec3Tuple;
  kneeL: Vec3Tuple; // [flexion (>=0), 0, 0]
  kneeR: Vec3Tuple; // [flexion (>=0), 0, 0]
  ankleL: Vec3Tuple;
  ankleR: Vec3Tuple;
  toeL: Vec3Tuple;
  toeR: Vec3Tuple;

  /** Grounding hint for foot-to-floor solver (default: 'both'). */
  groundMode?: GroundSupportMode;
  /** Primary striking limb for 3D trails / overlays. */
  activeLimb?: ActiveLimbId;
}

/** Partial joint-delta overlay used for blending upper-body techniques or faults. */
export type PartialHumanoidPose3D = Partial<HumanoidPose3D>;

/* -------------------------------------------------------------------------- */
/*  Appearance, Belt & Camera Presets                                         */
/* -------------------------------------------------------------------------- */

export type DobokCollarStyle = 'white' | 'poom' | 'black';

export interface BeltAppearanceUpdate {
  primary: string;
  secondary?: string;
  stripe?: string;
  danBars?: number;
  collarStyle?: DobokCollarStyle;
}

export interface HumanoidAppearanceConfig {
  mode: 'poomsae' | 'kyorugi';
  corner?: Corner;
  collarStyle?: DobokCollarStyle;
  beltPrimary: string;
  beltSecondary?: string;
  beltStripe?: string;
  danBars?: number;
  skinTone?: string;
  hairColor?: string;
}

export type CameraPreset =
  | 'dojang-34'
  | 'front-judge'
  | 'side-bio'
  | 'back-angle'
  | 'top-down'
  | 'broadcast'
  | 'isometric'
  | 'over-chung'
  | 'tactical-top';

export type JointName =
  | 'pelvis'
  | 'spineLower'
  | 'spineUpper'
  | 'chest'
  | 'hoguCenter'
  | 'neck'
  | 'head'
  | 'headTop'
  | 'clavicleL'
  | 'clavicleR'
  | 'shoulderL'
  | 'shoulderR'
  | 'elbowL'
  | 'elbowR'
  | 'wristL'
  | 'wristR'
  | 'handTipL'
  | 'handTipR'
  | 'hipL'
  | 'hipR'
  | 'kneeL'
  | 'kneeR'
  | 'ankleL'
  | 'ankleR'
  | 'heelL'
  | 'heelR'
  | 'toeL'
  | 'toeR'
  | 'toeTipL'
  | 'toeTipR';

export interface HumanoidRigController {
  readonly root: THREE.Group;
  readonly mode: 'poomsae' | 'kyorugi';
  readonly isSkinned: boolean;
  readonly skeleton: THREE.Skeleton;
  applyPose: (pose: HumanoidPose3D, dt?: number) => void;
  setBelt: (belt: BeltAppearanceUpdate) => void;
  setExpression: (expr: FacialExpression, intensity?: number) => void;
  triggerHitFlash: (zone: 'head' | 'body', intensity?: number) => void;
  getJointWorldPosition: (joint: JointName | string, target?: THREE.Vector3) => THREE.Vector3;
  dispose: () => void;
}

/* -------------------------------------------------------------------------- */
/*  Anatomical Proportions (1.76m Athletic Human — Shared by Mesh & FK)       */
/* -------------------------------------------------------------------------- */

export const HUMAN_RIG_METRICS = {
  /** Neutral standing pelvis height above floor (m) */
  PELVIS_STAND_Y: 0.94,
  /** Hip socket lateral half-width from pelvis center */
  HIP_OFFSET_X: 0.098,
  HIP_OFFSET_Y: -0.042,
  /** Femur length (hip to knee) */
  THIGH_LEN: 0.435,
  /** Tibia length (knee to ankle) */
  SHIN_LEN: 0.415,
  /** Ankle center vertical height above flat sole */
  ANKLE_HEIGHT: 0.072,
  /** Heel offset backward from ankle */
  HEEL_OFFSET_Z: -0.058,
  /** Ball-of-foot (toe joint) forward offset from ankle */
  TOE_OFFSET_Z: 0.135,
  TOE_OFFSET_Y: -0.052,
  /** Distal toe tip forward from toe joint */
  TOE_TIP_Z: 0.068,
  TOE_SOLE_Y: -0.02,

  /** Torso chain upward from pelvis */
  SPINE_LOWER_Y: 0.11,
  SPINE_UPPER_Y: 0.145,
  CHEST_Y: 0.155,
  NECK_Y: 0.125,
  HEAD_Y: 0.088,
  HEAD_CROWN_Y: 0.165,

  /** Shoulder girdle from chest joint */
  CLAVICLE_OFFSET_X: 0.052,
  CLAVICLE_OFFSET_Y: 0.085,
  SHOULDER_OFFSET_X: 0.158,
  SHOULDER_OFFSET_Y: -0.015,
  UPPER_ARM_LEN: 0.285,
  FOREARM_LEN: 0.262,
  HAND_TIP_LEN: 0.125,
} as const;

/* -------------------------------------------------------------------------- */
/*  Poomsae & Kyorugi Pose Query Inputs                                       */
/* -------------------------------------------------------------------------- */

export interface PoomsaeStepInput {
  stepNumber?: number;
  directionDeg?: number;
  stanceId: StanceId;
  techniqueId: string;
  secondaryTechniqueId?: string;
  targetZone?: TargetZone;
  handOrFoot?: HandOrFoot;
  isKihap?: boolean;
  tempo?: StepTempo;
}

export type ExtendedPoomsaeFaultType =
  | PoomsaeFaultType
  | 'wrong-height-block'
  | 'off-balance-lean'
  | 'wrong-hand-or-stance'
  | 'dropped-chamber'
  | 'hesitation-pause';

export type KyorugiPoseAction =
  | 'idle'
  | 'fighting-idle'
  | CombatMoveId
  | KyorugiTechniqueId
  | 'just-block'
  | 'hitstun'
  | 'knockdown'
  | 'victory'
  | 'bow';

export interface KyorugiPoseParams {
  /** Active combat action, footwork, feint, block, attack, or state. */
  action: KyorugiPoseAction | string;
  /** Normalized progress within current action [0..1]. */
  phase?: number;
  /** Continuous simulation time in seconds for rhythmic bouncing & breathing. */
  timeSec?: number;
  /** Which leg/side is leading ('left' = orthodox left leg forward, 'right' = southpaw). */
  stanceSide?: 'left' | 'right';
  /** Active 3-zone guard overlay when idle/moving or holding block. */
  blockZone?: BlockZone | null;
  /** True during crisp Just-Block parry window. */
  justBlock?: boolean;
  /** Active feint overlay if blended with movement. */
  feint?: FeintId | null;
  /** Active footwork overlay if applicable. */
  footwork?: FootworkId | null;
  /** Recoil target zone during hitstun. */
  hitZone?: 'head' | 'body' | null;
  /** Horizontal movement speed normalized [-1..1] (+1 advancing, -1 retreating) for subtle lean & gait. */
  moveSpeed?: number;
  /** Lateral velocity normalized [-1..1] for diagonal angle-cut lean. */
  lateralSpeed?: number;
  /** Continuous stepping gait phase (radians or cycles) when advancing/retreating on mat. */
  gaitPhase?: number;
  /** Discrete movement direction (-1 retreating, 0 stationary, 1 advancing). */
  moveDir?: number;
  /** Sub-beat index (0 or 1) for double-beat 2x slides. */
  footworkSubBeat?: number;
  /** Stamina ratio [0..1] (low stamina slightly deepens breathing heave). */
  staminaRatio?: number;
}
