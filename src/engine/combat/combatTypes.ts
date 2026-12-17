import type {
  AdaptiveHabitTelemetry,
  BlockMoveId,
  BlockZone,
  CombatAttackId,
  CombatMoveId,
  ControlMode,
  Corner,
  DistanceZone,
  FeintId,
  FootworkId,
  KyorugiTechniqueId,
  LocalizedText,
  MatchReplayRecording,
  ReplayFrame3D,
  ReplayTimelineEvent,
} from '../../types/taekwondo';

export type CombatCorner = Corner;
export type CombatTechniqueId = KyorugiTechniqueId;
export type TargetZone = 'body' | 'head';
export type ActionPhase = 'windup' | 'active' | 'recovery';
export type AiArchetypeId = 'novice' | 'counter' | 'tactician' | 'olympian';
export type TrainingPartnerMode = 'passive' | 'guard' | 'spar' | 'drill-attacker';

export type {
  AdaptiveHabitTelemetry,
  BlockMoveId,
  BlockZone,
  CombatAttackId,
  CombatMoveId,
  ControlMode,
  DistanceZone,
  FeintId,
  FootworkId,
  MatchReplayRecording,
  ReplayFrame3D,
  ReplayTimelineEvent,
};

export interface CombatAttackSpec {
  id: CombatAttackId;
  /** Official WT scoring category mapped into kyorugiRulesEngine */
  wtScoreId: KyorugiTechniqueId;
  hotkey: string;
  hangul: string;
  romanization: string;
  name: LocalizedText;
  shortName: LocalizedText;
  points: 1 | 2 | 3 | 4 | 5;
  /** Double Roundhouse lands two 2pt kicks in sequence */
  multiHitCount?: number;
  target: TargetZone;
  /** Which 3-zone block stops this strike cleanly */
  blockZoneRequired: BlockZone;
  isTurning: boolean;
  range: number;
  minOptimalRange: number;
  sweetSpotRange: number;
  windup: number;
  active: number;
  recovery: number;
  /** Normalized progress (0..1) when attack can cancel into follow-up kick/footwork */
  cancelableAfter: number;
  staminaCost: number;
  basePower: number;
  pushback: number;
  lungeSpeed: number;
  hitstun: number;
  fallRisk: number;
  accentColor: string;
  tacticalNote: LocalizedText;
}

export interface ActiveFootworkState {
  id: FootworkId;
  elapsed: number;
  duration: number;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  lateralSign: 1 | -1;
  /** True once stanceSide flipped mid-stride (for forward-step / back-step / switch-hop) */
  hasFlippedStance: boolean;
  /** Number of foot-plant dust/audio impacts already triggered (1 for single, 2 for 2× slide) */
  plantCount: number;
  /** Sub-beat index for 2× double slides (0 = beat 1, 1 = beat 2) */
  subBeat: 0 | 1;
  /** Optional orbital arc parameters around opponent for curved diagonal angle cuts */
  orbital?: {
    pivotX: number;
    pivotZ: number;
    startRadius: number;
    endRadius: number;
    startAngle: number;
    endAngle: number;
  };
}

export interface ActiveFeintState {
  id: FeintId;
  elapsed: number;
  duration: number;
}

export interface FighterAction {
  attackId: CombatAttackId;
  /** Legacy WT technique id alias */
  techniqueId: KyorugiTechniqueId;
  phase: ActionPhase;
  elapsed: number;
  totalDuration: number;
  hasEvaluatedHit: boolean;
  secondHitEvaluated?: boolean;
  hasLanded: boolean;
  isCounter: boolean;
  fromFeintBait: boolean;
  fromJustBlock: boolean;
  comboIndex: number;
}

export interface FighterState {
  corner: CombatCorner;
  /** Position in meters along primary axis (-4.4 .. +4.4) */
  x: number;
  /** Lateral depth position in meters (-4.4 .. +4.4) — true 2D floor inside 8m×8m octagon */
  z: number;
  vx: number;
  vz: number;
  facing: 1 | -1;
  stanceSide: 'left' | 'right';
  stamina: number;
  maxStamina: number;
  /** Active 3-zone block ('high' | 'mid' | 'low' | null) */
  activeBlockZone: BlockZone | null;
  /** Timestamp (simTime) when current block started — used for Just-Block parry window */
  blockStartedAt: number;
  /** Seconds remaining in instant counter-attack boost after a Just Block */
  justBlockCounterTimer: number;
  /** Active footwork impulse (9 tactical footwork patterns) */
  footwork: ActiveFootworkState | null;
  /** Active feint animation (3 feint patterns) */
  feint: ActiveFeintState | null;
  /** Seconds remaining where follow-up strike gets Timing Counter bonus from a feint */
  feintBaitTimer: number;
  lastFeintId: FeintId | null;
  /** Active attack timeline */
  action: FighterAction | null;
  /** Live cancelable combo chain tracking */
  comboChain: CombatMoveId[];
  comboResetTimer: number;
  hitstun: number;
  knockdown: number;
  clinchTimer: number;
  passivityTimer: number;
  passivityWarning: boolean;
  cutKickHoldTimer: number;
  cutKickWarning: boolean;
  dashTimer: number;
  dashCooldown: number;
  hitFlashTimer: number;
  hitFlashZone: TargetZone | null;
  bouncePhase: number;
  /** Continuous Taekwondo step-and-gather walking gait phase (cycles) */
  gaitPhase: number;
  /** Normalized movement intent relative to facing (+1 advancing, -1 retreating, 0 idle) */
  moveDir: -1 | 0 | 1;
  beltColor: string;
  beltStripeColor?: string;
  danBars?: number;
}

export interface PlayerInputState {
  moveLeft: boolean;
  moveRight: boolean;
  moveUp: boolean;
  moveDown: boolean;
  /** Held block zone (High / Mid / Low) */
  blockZone: BlockZone | null;
  /** Optional quick dash / clinch break */
  dash: boolean;
  /** Queued one-shot attack (all 9 strikes + legacy KyorugiTechniqueId mapped cleanly) */
  queuedAttack: CombatAttackId | null;
  /** Queued one-shot tactical footwork */
  queuedFootwork: FootworkId | null;
  /** Queued one-shot feint */
  queuedFeint: FeintId | null;
}

export interface PssImpactEvent {
  id: number;
  timestamp: number;
  roundNumber: number;
  roundClockRemaining: number;
  attacker: CombatCorner;
  defender: CombatCorner;
  attackId: CombatAttackId;
  techniqueId: KyorugiTechniqueId;
  targetZone: TargetZone;
  requiredBlockZone: BlockZone;
  defenderBlockZone: BlockZone | null;
  power: number;
  threshold: number;
  scored: boolean;
  pointsAwarded: number;
  isCounter: boolean;
  isTurning: boolean;
  blocked: boolean;
  justBlocked: boolean;
  wrongZoneBlock: boolean;
  fromFeint: boolean;
  comboCount: number;
  contactX: number;
  contactY: number;
  contactZ: number;
  sweetSpotRatio: number;
}

export interface CombatVfx {
  id: number;
  kind: 'spark' | 'pss-ring' | 'popup' | 'dust' | 'parry' | 'arc';
  x: number;
  z: number;
  yOffset: number;
  age: number;
  maxAge: number;
  color: string;
  secondaryColor?: string;
  text?: string;
  subtext?: string;
  scale?: number;
  facing?: 1 | -1;
  angle?: number;
}

export interface RefereeCallout {
  korean: string;
  roman: string;
  english: string;
  chinese?: string;
  tone: 'neutral' | 'chung' | 'hong' | 'penalty' | 'gold';
  timer: number;
  duration: number;
}

export interface IvrFrameClipEntry {
  frame: ReplayFrame3D;
  contactEvent?: {
    attacker: CombatCorner;
    attackId: CombatAttackId;
    power: number;
    threshold: number;
    scored: boolean;
    targetZone: TargetZone;
    x: number;
    yOffset: number;
    z: number;
  };
  boundaryDistChung: number;
  boundaryDistHong: number;
}

export type IvrAppealKind =
  | 'head-kick-review'
  | 'turning-bonus-review'
  | 'boundary-line-review'
  | 'gamjeom-review';

export interface ReviewableIncident {
  id: number;
  kind: IvrAppealKind;
  simTime: number;
  roundNumber: number;
  roundClock: number;
  challengerBenefitCorner: CombatCorner;
  summary: LocalizedText;
  technicalClaim: LocalizedText;
  willOverturn: boolean;
  verdictDetail: LocalizedText;
  pointsToAward?: {
    corner: CombatCorner;
    techniqueId: KyorugiTechniqueId;
    points: number;
  };
  reverseGamJeom?: {
    penalizedCorner: CombatCorner;
  };
  frames: ReplayFrame3D[];
  telemetry: {
    sensorPeak: number;
    sensorThreshold: number;
    footLineDistanceCm: number;
    contactConfirmed: boolean;
    turningAngleDeg?: number;
  };
}

export interface AiArchetypeProfile {
  id: AiArchetypeId;
  name: LocalizedText;
  koreanTitle: string;
  rankLabel: LocalizedText;
  beltColor: string;
  eloRating: number;
  description: LocalizedText;
  tacticalStyle: LocalizedText;
  difficultyStars: 1 | 2 | 3 | 4;
  decisionInterval: number;
  preferredRange: number;
  reactionSkill: number;
  ringCutAggression: number;
  turningKickRate: number;
  guardRate: number;
  feintRate: number;
  footworkRate: number;
  speedMultiplier: number;
  staminaDiscipline: number;
}

export interface CombatAudioEvent {
  kind:
    | 'whoosh'
    | 'hogu-thud'
    | 'pss-score'
    | 'gamjeom'
    | 'whistle'
    | 'kihap'
    | 'clapper'
    | 'fanfare'
    | 'footwork-slide'
    | 'footwork-double'
    | 'switch-hop'
    | 'feint-whoosh'
    | 'block-parry'
    | 'combo-chain'
    | 'foot-plant'
    | 'dobok-snap';
  points?: number;
  intensity?: number;
  blockZone?: BlockZone;
  perfectBlock?: boolean;
  comboStep?: number;
  speakKorean?: string;
}

export interface FootPlantEvent {
  id: number;
  corner: CombatCorner;
  x: number;
  z: number;
  intensity: number;
}
