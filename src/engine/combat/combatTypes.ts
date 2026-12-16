import type { Corner, KyorugiTechniqueId } from '../../types/taekwondo';

export type CombatCorner = Corner;

export type CombatTechniqueId = KyorugiTechniqueId;

export type TargetZone = 'body' | 'head';

export type GuardState = 'none' | 'body' | 'high';

export type ActionPhase = 'windup' | 'active' | 'recovery';

export type AiArchetypeId = 'novice' | 'counter' | 'tactician' | 'olympian';

export type TrainingPartnerMode = 'passive' | 'guard' | 'spar';

export type DistanceZone = 'clinch' | 'punch' | 'sweet-spot' | 'cut-kick' | 'out-of-range';

export interface TechniqueSpec {
  id: CombatTechniqueId;
  hotkey: string;
  hangul: string;
  romanization: string;
  english: string;
  shortLabel: string;
  points: 1 | 2 | 3 | 4 | 5;
  target: TargetZone;
  isTurning: boolean;
  /** Maximum effective reach in meters */
  range: number;
  /** Minimum optimal distance (closer than this jams power) */
  minOptimalRange: number;
  /** Peak power sweet spot distance in meters */
  sweetSpotRange: number;
  /** Seconds before hit window opens */
  windup: number;
  /** Seconds hit window stays active */
  active: number;
  /** Seconds recovery after active window */
  recovery: number;
  /** Stamina cost */
  staminaCost: number;
  /** Base PSS impact power (0-100 scale) */
  basePower: number;
  /** Horizontal knockback impulse (m/s) */
  pushback: number;
  /** Forward lunge velocity during windup/active (m/s) */
  lungeSpeed: number;
  /** Hitstun inflicted on clean hit (s) */
  hitstun: number;
  /** Risk of falling if countered or exhausted during whiff (0..1) */
  fallRisk: number;
  /** Accent color for VFX trails & UI badge */
  accentColor: string;
  /** Tactical tooltip */
  tacticalNote: string;
}

export interface FighterAction {
  techniqueId: CombatTechniqueId;
  phase: ActionPhase;
  elapsed: number;
  totalDuration: number;
  hasEvaluatedHit: boolean;
  hasLanded: boolean;
  isCounter: boolean;
}

export interface FighterState {
  corner: CombatCorner;
  /** Position in meters along primary arena axis (-4.4 .. +4.4, contest octagon boundary at ±4.0m) */
  x: number;
  /** Lateral depth offset in meters (-2.2 .. +2.2) */
  z: number;
  vx: number;
  vz: number;
  /** 1 = facing right (+x), -1 = facing left (-x) */
  facing: 1 | -1;
  stamina: number;
  maxStamina: number;
  guard: GuardState;
  action: FighterAction | null;
  hitstun: number;
  knockdown: number;
  /** Seconds in tight chest-to-chest clinch */
  clinchTimer: number;
  /** Seconds without advancing or executing an attack (WT passivity enforcement) */
  passivityTimer: number;
  /** Warning flag when passivity >= 4.2s */
  passivityWarning: boolean;
  /** Cumulative recent cut-kick holding/spam timer (>3.0s triggers Gam-jeom) */
  cutKickHoldTimer: number;
  cutKickWarning: boolean;
  /** Dash / clinch-break state */
  dashTimer: number;
  dashCooldown: number;
  /** Hit flash visual timer */
  hitFlashTimer: number;
  hitFlashZone: TargetZone | null;
  /** Ambient bounce phase (radians) */
  bouncePhase: number;
  /** Belt color hex for visual flair */
  beltColor: string;
}

export interface PlayerInputState {
  moveLeft: boolean;
  moveRight: boolean;
  moveUp: boolean;
  moveDown: boolean;
  guard: boolean;
  dash: boolean;
  queuedTechnique: CombatTechniqueId | null;
}

export interface PssImpactEvent {
  id: number;
  timestamp: number;
  roundNumber: number;
  roundClockRemaining: number;
  attacker: CombatCorner;
  defender: CombatCorner;
  techniqueId: CombatTechniqueId;
  targetZone: TargetZone;
  power: number;
  threshold: number;
  scored: boolean;
  pointsAwarded: number;
  isCounter: boolean;
  isTurning: boolean;
  blocked: boolean;
  contactX: number;
  contactY: number;
  sweetSpotRatio: number;
}

export interface CombatVfx {
  id: number;
  kind: 'spark' | 'pss-ring' | 'popup' | 'dust' | 'arc';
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
  tone: 'neutral' | 'chung' | 'hong' | 'penalty' | 'gold';
  timer: number;
  duration: number;
}

export interface ReplayFighterSnapshot {
  x: number;
  z: number;
  facing: 1 | -1;
  guard: GuardState;
  techniqueId: CombatTechniqueId | null;
  actionPhase: ActionPhase | null;
  actionProgress: number;
  hitstun: number;
  knockdown: number;
  bouncePhase: number;
  hitFlashTimer: number;
  hitFlashZone: TargetZone | null;
}

export interface ReplayFrameSnapshot {
  simTime: number;
  roundClock: number;
  chung: ReplayFighterSnapshot;
  hong: ReplayFighterSnapshot;
  contactEvent?: {
    attacker: CombatCorner;
    techniqueId: CombatTechniqueId;
    power: number;
    threshold: number;
    scored: boolean;
    targetZone: TargetZone;
    x: number;
    yOffset: number;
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
  summary: string;
  technicalClaim: string;
  /** Whether the telemetry confirms the challenger's appeal should succeed */
  willOverturn: boolean;
  /** Exact official ruling explanation shown during IVR review */
  verdictDetail: string;
  /** Point adjustment for challenger if overturned */
  pointsToAward?: {
    corner: CombatCorner;
    techniqueId: CombatTechniqueId;
    points: number;
  };
  /** Gam-jeom reversal if overturned */
  reverseGamJeom?: {
    penalizedCorner: CombatCorner;
  };
  /** Captured replay clip frames surrounding the incident */
  frames: ReplayFrameSnapshot[];
  /** Telemetry readouts rendered in the IVR modal */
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
  name: string;
  koreanTitle: string;
  rankLabel: string;
  beltColor: string;
  eloRating: number;
  description: string;
  tacticalStyle: string;
  difficultyStars: 1 | 2 | 3 | 4;
  /** Decision cadence in seconds */
  decisionInterval: number;
  /** Preferred sparring range in meters */
  preferredRange: number;
  /** Reaction speed for blocking/countering (0..1) */
  reactionSkill: number;
  /** Likelihood to pressure opponent toward octagon red line (0..1) */
  ringCutAggression: number;
  /** Likelihood to attempt 4pt/5pt turning counters (0..1) */
  turningKickRate: number;
  /** Guard accuracy when player attacks (0..1) */
  guardRate: number;
  /** Probability of deliberate feint / step-back bait (0..1) */
  feintRate: number;
  /** Base movement multiplier */
  speedMultiplier: number;
  /** Stamina management discipline (0..1) */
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
    | 'fanfare';
  points?: number;
  speakKorean?: string;
}
