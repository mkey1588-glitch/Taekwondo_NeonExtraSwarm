/**
 * Kukkiwon Neo-Dojang & World Taekwondo (WT) Olympic Academy
 * Shared TypeScript Contract (v2.0 — Trilingual ZH/EN/KO, 3D Humanoid, Full Combat & Replay)
 * Owned by @architect
 */

/* -------------------------------------------------------------------------- */
/*  Internationalization (Trilingual ZH / EN / KO)                            */
/* -------------------------------------------------------------------------- */

export type Locale = 'zh' | 'en' | 'ko';

export interface LocalizedText {
  zh: string;
  en: string;
  ko: string;
}

/* -------------------------------------------------------------------------- */
/*  v3.0 Official Kukkiwon Instructional Video & 4-Phase Reference Contracts  */
/* -------------------------------------------------------------------------- */

export type KukkiwonPhaseKey = 'chamber' | 'rotation' | 'impact' | 'rechamber';

export type FacialExpression = 'focused' | 'kihap' | 'effort' | 'hit';

export interface KukkiwonPhaseBreakdown {
  phaseKey: KukkiwonPhaseKey;
  label: LocalizedText;
  startRatio: number; // 0..1
  endRatio: number; // 0..1
  cue: LocalizedText;
}

export interface KukkiwonVideoRef {
  videoId?: string;
  youtubeUrl: string;
  titleKo: string;
  titleEn: string;
  titleZh: string;
  startSeconds?: number;
  officialChannel: string;
  verified: boolean;
  referenceNote?: LocalizedText;
  phases: KukkiwonPhaseBreakdown[];
}

/* -------------------------------------------------------------------------- */
/*  Navigation & Page Shell                                                   */
/* -------------------------------------------------------------------------- */

export type PageId = 'hub' | 'poomsae' | 'kyorugi' | 'codex' | 'simsa';

export interface PageNavigateOptions {
  formId?: string;
  tab?: string;
  techniqueId?: string;
  examId?: string;
  drillId?: string;
  beltId?: BeltRankId;
}

export interface PageProps {
  onNavigate: (page: PageId, opts?: PageNavigateOptions) => void;
  initialFormId?: string;
  initialTab?: string;
  initialTechniqueId?: string;
  initialExamId?: string;
  initialDrillId?: string;
  initialBeltId?: BeltRankId;
}

/* -------------------------------------------------------------------------- */
/*  Belt Ranks & Curriculum Progression (Full 10 Geup + 9 Dan = 19 Ranks)     */
/* -------------------------------------------------------------------------- */

export type BeltRankId =
  | '10-geup'
  | '9-geup'
  | '8-geup'
  | '7-geup'
  | '6-geup'
  | '5-geup'
  | '4-geup'
  | '3-geup'
  | '2-geup'
  | '1-geup'
  | '1-dan'
  | '2-dan'
  | '3-dan'
  | '4-dan'
  | '5-dan'
  | '6-dan'
  | '7-dan'
  | '8-dan'
  | '9-dan';

export interface BeltRank {
  id: BeltRankId;
  order: number; // 0 (10-geup) .. 18 (9-dan)
  tier: 'geup' | 'dan';
  gradeNumber: number; // 10..1 for geup, 1..9 for dan
  englishName: string;
  chineseName?: string;
  shortName: string;
  shortNameZh?: string;
  koreanName: string;
  romanizedName: string;
  title: string;
  titleZh?: string;
  titleKo?: string;
  primaryColor: string;
  secondaryColor?: string;
  stripeColor?: string;
  danBars?: number;
  dobokCollar: 'white' | 'poom' | 'black';
  requiredXP: number;
  requiredPoomsaeId?: string;
  simsaExamId?: string;
  philosophy: string;
  philosophyZh?: string;
  philosophyKo?: string;
  unlocks: string[];
  unlocksZh?: string[];
  unlocksKo?: string[];
}

/* -------------------------------------------------------------------------- */
/*  Poomsae (Kukkiwon Official Forms & WT 10.00 Scoring)                      */
/* -------------------------------------------------------------------------- */

export type CanonicalStanceId =
  | 'charyeot-seogi'
  | 'naranhi-seogi'
  | 'moa-seogi'
  | 'ap-seogi'
  | 'ap-kubi'
  | 'dwit-kubi'
  | 'juchum-seogi'
  | 'beom-seogi'
  | 'hakdari-seogi'
  | 'kkoa-seogi'
  | 'wen-seogi'
  | 'oreun-seogi'
  | 'pyeonhi-seogi'
  | 'gyeotdari-seogi'
  | 'ogeum-seogi';

export type StanceId = CanonicalStanceId | (string & {});

export type TargetZone = 'low' | 'middle' | 'high' | 'neutral';

export type HandOrFoot = 'left' | 'right' | 'both';

export type StepTempo = 'normal' | 'slow' | 'fast' | 'explosive';

export type PoomsaeTier = 'taegeuk' | 'dan';

export interface PoomsaeCommonError {
  type: 'minor' | 'major';
  desc: string;
  descZh?: string;
  descKo?: string;
}

export interface PoomsaeStep {
  stepNumber: number; // 1-indexed Kukkiwon movement number
  actionCount: number; // sub-actions within step (e.g. 1, or 2 for kick+punch)
  directionDeg: number; // 0=North(12:00), 90=East(3:00), 180=South(6:00), 270=West(9:00)
  floorX: number; // 0..100 normalized Yeonmuseon X coordinate
  floorY: number; // 0..100 normalized Yeonmuseon Y coordinate
  stanceId: StanceId;
  stanceKo: string;
  stanceRoman: string;
  stanceEn: string;
  stanceZh?: string;
  techniqueId: string;
  techniqueKo: string;
  techniqueRoman: string;
  techniqueEn: string;
  techniqueZh?: string;
  secondaryTechniqueId?: string;
  secondaryTechniqueEn?: string;
  secondaryTechniqueZh?: string;
  secondaryTechniqueKo?: string;
  targetZone: TargetZone;
  handOrFoot: HandOrFoot;
  isKihap: boolean;
  tempo: StepTempo;
  keyCheckpoints: string[];
  keyCheckpointsZh?: string[];
  keyCheckpointsKo?: string[];
  commonErrors: PoomsaeCommonError[];
}

export interface PoomsaeTrigramSummary {
  id: string;
  symbol: string;
  hangul: string;
  romanization: string;
  zh?: string;
  element: string;
  elementZh?: string;
  elementKo?: string;
  meaning: string;
  meaningZh?: string;
  meaningKo?: string;
}

export interface PoomsaeForm {
  id: string;
  order: number; // 1..17
  tier: PoomsaeTier;
  nameEn: string;
  nameZh?: string;
  nameKo: string;
  nameRoman: string;
  beltRankId: BeltRankId;
  requiredBeltLabel: string;
  requiredBeltLabelZh?: string;
  requiredBeltLabelKo?: string;
  trigram?: PoomsaeTrigramSummary;
  yeonmuseonGlyph: string;
  yeonmuseonName: string;
  yeonmuseonNameZh?: string;
  yeonmuseonNameKo?: string;
  movementCount: number;
  kihapSteps: number[];
  durationSec: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  philosophy: string;
  philosophyZh?: string;
  philosophyKo?: string;
  summary: string;
  summaryZh?: string;
  summaryKo?: string;
  judgeFocus: string[];
  judgeFocusZh?: string[];
  judgeFocusKo?: string[];
  isFullSequence: boolean;
  steps: PoomsaeStep[];
  kukkiwonVideo?: KukkiwonVideoRef;
}

export interface PoomsaeDeduction {
  stepNumber: number;
  type: 'minor' | 'major';
  amount: 0.1 | 0.3;
  reason: string;
}

export interface PoomsaePresentationScore {
  speedPower: number; // 0..2.0
  rhythmTempo: number; // 0..2.0
  expressionEnergy: number; // 0..2.0
  subtotal: number; // 0..6.0
}

export type PoomsaeGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export interface PoomsaeScoreBreakdown {
  accuracy: number; // 0..4.00
  presentation: PoomsaePresentationScore;
  total: number; // 0..10.00
  deductions: PoomsaeDeduction[];
  minorCount: number;
  majorCount: number;
  stars: 0 | 1 | 2 | 3;
  grade: PoomsaeGrade;
  passed: boolean;
}

export type PoomsaeFaultType =
  | 'none'
  | 'shallow-stance'
  | 'wrong-height'
  | 'off-balance'
  | 'wrong-direction'
  | 'missed-kihap'
  | 'timing-rush';

export interface PoomsaeDeductionGuideItem {
  id: string;
  category: 'accuracy' | 'presentation';
  severity: 'minor' | 'major' | 'criterion';
  points: string;
  title: string;
  titleZh?: string;
  titleKo?: string;
  description: string;
  descriptionZh?: string;
  descriptionKo?: string;
  examples: string[];
  examplesZh?: string[];
  examplesKo?: string[];
}

/* -------------------------------------------------------------------------- */
/*  Kyorugi (World Taekwondo Olympic & World Championship Sparring Rules)     */
/* -------------------------------------------------------------------------- */

export type Corner = 'chung' | 'hong';

export type KyorugiTechniqueId =
  | 'punch'
  | 'body-kick'
  | 'head-kick'
  | 'turn-body-kick'
  | 'turn-head-kick'
  | 'cut-kick';

export interface KyorugiPointRule {
  id: KyorugiTechniqueId;
  points: 1 | 2 | 3 | 4 | 5;
  nameEn: string;
  nameZh?: string;
  nameKo: string;
  nameRoman: string;
  target: 'hogu' | 'head';
  isTurning: boolean;
  pssThreshold: number;
  description: string;
  descriptionZh?: string;
  descriptionKo?: string;
  kukkiwonVideo?: KukkiwonVideoRef;
}

export type GamJeomReason =
  | 'boundary-out'
  | 'falling-down'
  | 'avoiding-combat'
  | 'grabbing-pushing'
  | 'lifting-leg-3s'
  | 'attack-below-waist'
  | 'attack-after-kalyeo'
  | 'attack-fallen-opponent'
  | 'face-punch'
  | 'misconduct';

export interface GamJeomRule {
  id: GamJeomReason;
  nameEn: string;
  nameZh?: string;
  nameKo: string;
  wtArticle: string;
  description: string;
  descriptionZh?: string;
  descriptionKo?: string;
  penaltyPointsToOpponent: 1;
}

export type WinReason = 'PTF' | 'PTG' | 'PUN' | 'RSC' | 'TIEBREAKER' | 'WDR';

export interface HighValueCounts {
  pt5: number;
  pt4: number;
  pt3: number;
  pt2: number;
  pt1: number;
}

export interface FighterRoundStats {
  score: number;
  gamJeom: number;
  pssHits: number;
  turningKickPoints: number;
  highValueCounts: HighValueCounts;
  techPoints: number;
}

export interface RoundLogEvent {
  id: string;
  round: 1 | 2 | 3;
  timeRemainingSec: number;
  corner: Corner;
  type:
    | 'score'
    | 'gam-jeom'
    | 'ivr-overturn'
    | 'ivr-upheld'
    | 'round-end'
    | 'referee-call';
  techniqueId?: KyorugiTechniqueId;
  gamJeomReason?: GamJeomReason;
  pointsAwarded?: number;
  description: string;
}

export interface RoundState {
  roundNumber: 1 | 2 | 3;
  durationSec: number;
  timeRemainingSec: number;
  status: 'ready' | 'active' | 'paused' | 'ended';
  chung: FighterRoundStats;
  hong: FighterRoundStats;
  winner: Corner | null;
  winReason: WinReason | null;
  tiebreakerReason?: string;
}

export interface IVRAppealRequest {
  corner: Corner;
  eventId?: string;
  appealType:
    | 'add-head-kick'
    | 'add-turning-bonus'
    | 'cancel-gam-jeom'
    | 'add-gam-jeom-opponent'
    | 'boundary-review';
  pointsDelta?: number;
  targetCorner?: Corner;
  reason: string;
}

export interface IVRAppealResult {
  upheld: boolean; // true = appeal succeeded (call overturned), quota retained
  summary: string;
  quotaRemaining: number;
}

export interface MatchState {
  matchId: string;
  weightClassId: string;
  roundDurationSec: number;
  currentRound: 1 | 2 | 3;
  rounds: RoundState[];
  roundsWon: { chung: number; hong: number };
  ivrRemaining: { chung: number; hong: number };
  status: 'setup' | 'in-progress' | 'between-rounds' | 'finished';
  winner: Corner | null;
  winReason: WinReason | null;
  log: RoundLogEvent[];
}

export interface OlympicWeightClass {
  id: string;
  division: 'men' | 'women';
  label: string;
  labelZh?: string;
  labelKo?: string;
  maxKg: number | null;
  minKg?: number;
  pssHoguThreshold: number;
  pssHeadThreshold: number;
  archetypeNote: string;
  archetypeNoteZh?: string;
  archetypeNoteKo?: string;
}

export interface RefereeCommand {
  id: string;
  hangul: string;
  romanization: string;
  english: string;
  chinese?: string;
  context: string;
  contextZh?: string;
  contextKo?: string;
  handSignal: string;
  handSignalZh?: string;
  handSignalKo?: string;
}

export interface KyorugiScenarioOption {
  id: string;
  label: string;
  labelZh?: string;
  labelKo?: string;
  sublabel?: string;
  sublabelZh?: string;
  sublabelKo?: string;
}

export interface KyorugiScenario {
  id: string;
  title: string;
  titleZh?: string;
  titleKo?: string;
  difficulty: 'cadet' | 'national' | 'olympic';
  wtArticle: string;
  situation: string;
  situationZh?: string;
  situationKo?: string;
  round: 1 | 2 | 3;
  clock: string;
  scoreBefore: { chung: number; hong: number };
  gamJeomBefore: { chung: number; hong: number };
  visualCue: {
    chungPos: { x: number; y: number };
    hongPos: { x: number; y: number };
    actionLabel: string;
    actionLabelZh?: string;
    actionLabelKo?: string;
    zoneHighlight?: 'boundary' | 'center' | 'head' | 'hogu' | 'clinch';
  };
  question: string;
  questionZh?: string;
  questionKo?: string;
  options: KyorugiScenarioOption[];
  correctOptionId: string;
  explanation: string;
  explanationZh?: string;
  explanationKo?: string;
  xpReward: number;
}

/* -------------------------------------------------------------------------- */
/*  v2.0 Complete Combat System: Footwork, Feints, 3-Zone Blocks, Combos,     */
/*  White→Black Belt Drills & 3D Match Replay / Tactical Analysis             */
/* -------------------------------------------------------------------------- */

export type FootworkId =
  | 'forward-slide-1'
  | 'forward-slide-2'
  | 'back-slide-1'
  | 'back-slide-2'
  | 'forward-step'
  | 'back-step'
  | 'switch-hop'
  | 'diag-advance'
  | 'diag-retreat';

export type FeintId = 'bounce-feint' | 'knee-feint' | 'shoulder-feint';

export type BlockZone = 'high' | 'mid' | 'low';

export type BlockMoveId = 'block-high' | 'block-mid' | 'block-low';

export type CombatAttackId =
  | 'punch'
  | 'ap-chagi'
  | 'cut-kick'
  | 'dollyeo-chagi'
  | 'double-roundhouse'
  | 'naeryeo-chagi'
  | 'dwit-chagi'
  | 'tornado-kick'
  | 'dwi-huryeo-chagi';

export type CombatMoveId = CombatAttackId | FootworkId | FeintId | BlockMoveId;

export type DistanceZone =
  | 'clinch'
  | 'close'
  | 'mid'
  | 'long'
  | 'out-of-range';

export interface FootworkDef {
  id: FootworkId;
  name: LocalizedText;
  hangul: string;
  romanization: string;
  hotkey: string;
  beltLevel: BeltRankId;
  distanceDeltaM: number; // positive advances toward opponent, negative retreats
  lateralDeltaM: number; // lateral angle-cut magnitude (m)
  durationMs: number;
  staminaCost: number;
  purpose: LocalizedText;
  tacticalTip: LocalizedText;
  kukkiwonVideo?: KukkiwonVideoRef;
}

export interface FeintDef {
  id: FeintId;
  name: LocalizedText;
  hangul: string;
  romanization: string;
  hotkey: string;
  beltLevel: BeltRankId;
  durationMs: number;
  staminaCost: number;
  baitWindowMs: number;
  counterBonusPct: number;
  purpose: LocalizedText;
  tacticalTip: LocalizedText;
  kukkiwonVideo?: KukkiwonVideoRef;
}

export interface BlockDef {
  id: BlockMoveId;
  zone: BlockZone;
  name: LocalizedText;
  hangul: string;
  romanization: string;
  hotkey: string;
  beltLevel: BeltRankId;
  countersAttacks: CombatAttackId[];
  justBlockWindowMs: number;
  description: LocalizedText;
  biomechanics: LocalizedText;
  kukkiwonVideo?: KukkiwonVideoRef;
}

export interface ComboDefinition {
  id: string;
  beltLevel: BeltRankId;
  difficulty: 1 | 2 | 3 | 4 | 5;
  name: LocalizedText;
  hangul: string;
  romanization: string;
  sequence: CombatMoveId[];
  targetDistance: DistanceZone;
  maxPoints: number;
  cancelWindowMs: number;
  tacticalGoal: LocalizedText;
  coachingCue: LocalizedText;
  kukkiwonVideo?: KukkiwonVideoRef;
}

export type DrillPillar = 'footwork' | 'blocking' | 'combo';

export interface BeltDrillDefinition {
  id: string;
  beltLevel: BeltRankId;
  order: number;
  pillar: DrillPillar;
  name: LocalizedText;
  hangul: string;
  romanization: string;
  description: LocalizedText;
  objective: LocalizedText;
  requiredMoves: CombatMoveId[];
  targetReps: number;
  targetDistance?: DistanceZone;
  incomingAttackSequence?: CombatAttackId[];
  comboId?: string;
  xpReward: number;
}

export interface ReplayFighterSnapshot {
  x: number; // meters in 8m x 8m octagon (-4..+4)
  z: number; // lateral meters (-4..+4)
  facing: 1 | -1;
  stanceSide: 'left' | 'right';
  gaitPhase?: number;
  moveDir?: number;
  stamina: number;
  action: string; // e.g. 'idle' | CombatMoveId | 'hitstun' | 'knockdown'
  actionPhase: number; // 0..1
  activeBlockZone: BlockZone | null;
  feintActive: FeintId | null;
  hitstun: number;
  knockdown: number;
  score: number;
  gamJeom: number;
}

export interface ReplayFrame3D {
  timeSec: number;
  round: 1 | 2 | 3;
  clockRemaining: number;
  distanceM: number;
  chung: ReplayFighterSnapshot;
  hong: ReplayFighterSnapshot;
}

export type ReplayEventType =
  | 'footwork'
  | 'feint'
  | 'block-success'
  | 'block-wrong-zone'
  | 'just-block'
  | 'combo-link'
  | 'pss-hit'
  | 'counter-timing'
  | 'gam-jeom'
  | 'round-end';

export interface ReplayTimelineEvent {
  id: string;
  timeSec: number;
  round: 1 | 2 | 3;
  corner: Corner;
  type: ReplayEventType;
  moveId?: CombatMoveId;
  blockZone?: BlockZone;
  points?: number;
  label: LocalizedText;
  detail?: LocalizedText;
}

export interface TacticalAnalysisSummary {
  overallGrade: 'S' | 'A' | 'B' | 'C' | 'D';
  overallScore: number; // 0..100
  distanceControlScore: number; // 0..100
  footworkVarietyScore: number; // 0..100
  footworkUsedCount: number;
  feintAttempts: number;
  feintConversions: number;
  blockAttempts: number;
  blockSuccesses: number;
  justBlocks: number;
  wrongZoneBlocks: number;
  blockAccuracyByZone: {
    high: number;
    mid: number;
    low: number;
  };
  maxComboLength: number;
  comboTimingScore: number; // 0..100
  counterHits: number;
  coachingTips: LocalizedText[];
}

export interface MatchReplayRecording {
  id: string;
  title: LocalizedText;
  createdAt: string;
  weightClassId: string;
  opponentName: string;
  opponentTier: string;
  winner: Corner | null;
  winReason: WinReason | null;
  finalScore: { chung: number; hong: number };
  roundsWon: { chung: number; hong: number };
  durationSec: number;
  isShowcase?: boolean;
  frames: ReplayFrame3D[];
  events: ReplayTimelineEvent[];
  analysis: TacticalAnalysisSummary;
}

export interface DrillCompletionRecord {
  drillId: string;
  bestAccuracy: number; // 0..100
  stars: 0 | 1 | 2 | 3;
  attempts: number;
  completedAt: string;
}

/* -------------------------------------------------------------------------- */
/*  v5.0 Olympic 16-Bracket Tournament, Adaptive AI, Local 2P & Gamepad       */
/* -------------------------------------------------------------------------- */

export type TournamentStage = 'r16' | 'qf' | 'sf' | 'final';

export interface TournamentSeed {
  id: string;
  name: string;
  nameZh: string;
  nameKo: string;
  countryCode: string;
  countryFlag: string;
  seedNumber: number;
  aiTier: 'novice' | 'national' | 'grand-prix' | 'olympic';
  fightingStyle: LocalizedText;
  signatureMove: CombatAttackId;
  worldRankPoints: number;
  beltRankId: BeltRankId;
  isPlayer?: boolean;
}

export interface TournamentMatchSlot {
  matchId: string;
  stage: TournamentStage;
  slotIndex: number;
  chungSeedId: string | null;
  hongSeedId: string | null;
  winnerSeedId: string | null;
  scoreSummary?: string;
  isPlayerMatch?: boolean;
}

export type TournamentPlacement = 'gold' | 'silver' | 'bronze' | 'qf' | 'r16';

export interface OlympicTournamentState {
  id: string;
  weightClassId: string;
  stage: TournamentStage;
  seeds: TournamentSeed[];
  matches: TournamentMatchSlot[];
  playerSeedId: string;
  currentMatchId: string | null;
  status: 'weigh-in' | 'active' | 'champion' | 'eliminated';
  placement?: TournamentPlacement;
  startedAt: string;
}

export interface MedalRecord {
  id: string;
  weightClassId: string;
  weightClassLabel: LocalizedText;
  medal: 'gold' | 'silver' | 'bronze';
  worldRankingPointsEarned: number;
  earnedAt: string;
  finalsScore: string;
}

export type ControlMode = 'solo-ai' | 'local-2p';

export interface AdaptiveHabitTelemetry {
  zoneCounts: { high: number; mid: number; low: number };
  repeatedAttackId: CombatAttackId | null;
  adaptationLevel: number; // 0..1
  aiGuardBias: { high: number; mid: number; low: number };
  isAdapted: boolean;
  brokenByFeint?: boolean;
  counterHint?: LocalizedText;
}

/* -------------------------------------------------------------------------- */
/*  v6.0 Browser-Local AI Webcam Pose Coach & Profile JSON Backup             */
/* -------------------------------------------------------------------------- */

export type PoseCoachTargetId =
  | 'ap-kubi'
  | 'dwit-kubi'
  | 'juchum-seogi'
  | 'ap-chagi'
  | 'dollyeo-chagi'
  | 'yeop-chagi'
  | 'olgul-makgi'
  | 'momtong-jireugi';

export interface PoseLandmark2D {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface PoseCoachMetric {
  key: string;
  label: LocalizedText;
  measuredDeg: number;
  targetRange: string;
  passed: boolean;
}

export interface PoseCoachEvaluation {
  targetId: PoseCoachTargetId;
  overallScore: number; // 0..100
  status: 'excellent' | 'good' | 'adjust';
  metrics: PoseCoachMetric[];
  coachingTips: LocalizedText[];
  timestamp: number;
}

export interface DojangProfileBackup {
  schemaVersion: number;
  exportedAt: string;
  app: 'kukkiwon-academy';
  state: DojangState;
}

/* -------------------------------------------------------------------------- */
/*  Technique Codex, Palgwae Philosophy & Tenets                              */
/* -------------------------------------------------------------------------- */

export type TechniqueCategory =
  | 'seogi'
  | 'makgi'
  | 'jireugi'
  | 'chigi'
  | 'chagi';

export interface TechniqueCategoryMeta {
  id: TechniqueCategory;
  hangul: string;
  romanization: string;
  english: string;
  chinese?: string;
  description: string;
  descriptionZh?: string;
  descriptionKo?: string;
  kukkiwonVideo?: KukkiwonVideoRef;
}

export interface TechniqueCodexEntry {
  id: string;
  category: TechniqueCategory;
  hangul: string;
  romanization: string;
  english: string;
  chinese?: string;
  beltLevel: BeltRankId;
  targetZone: TargetZone;
  biomechanics: string[];
  biomechanicsZh?: string[];
  biomechanicsKo?: string[];
  commonErrors: string[];
  commonErrorsZh?: string[];
  commonErrorsKo?: string[];
  kyorugiPoints?: 1 | 2 | 3 | 4 | 5;
  featuredInPoomsae?: string[];
  description: string;
  descriptionZh?: string;
  descriptionKo?: string;
  kukkiwonVideo?: KukkiwonVideoRef;
}

export interface PalgwaeTrigram {
  id: string;
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  symbol: string;
  lines: [boolean, boolean, boolean]; // bottom to top: true=solid(yang), false=broken(yin)
  hangul: string;
  romanization: string;
  hanja: string;
  chinese?: string;
  element: string;
  elementZh?: string;
  elementKo?: string;
  meaning: string;
  meaningZh?: string;
  meaningKo?: string;
  philosophy: string;
  philosophyZh?: string;
  philosophyKo?: string;
  poomsaeId: string;
  poomsaeName: string;
  poomsaeNameZh?: string;
  poomsaeNameKo?: string;
  accentColor: string;
}

export interface TaekwondoTenet {
  id: string;
  hangul: string;
  romanization: string;
  hanja: string;
  english: string;
  chinese?: string;
  meaning: string;
  meaningZh?: string;
  meaningKo?: string;
  dojangApplication: string;
  dojangApplicationZh?: string;
  dojangApplicationKo?: string;
}

/* -------------------------------------------------------------------------- */
/*  Simsa Promotion Exams, Quests & Player Dojang Profile                     */
/* -------------------------------------------------------------------------- */

export interface SimsaQuestion {
  id: string;
  stage: 'theory' | 'poomsae' | 'kyorugi';
  prompt: string;
  promptZh?: string;
  promptKo?: string;
  koreanCue?: string;
  options: string[];
  optionsZh?: string[];
  optionsKo?: string[];
  correctIndex: number;
  explanation: string;
  explanationZh?: string;
  explanationKo?: string;
}

export interface SimsaExam {
  id: string;
  targetBeltId: BeltRankId;
  title: string;
  titleZh?: string;
  koreanTitle: string;
  requiredPoomsaeId: string;
  minPoomsaeScore: number;
  passingPercent: number;
  xpReward: number;
  questions: SimsaQuestion[];
}

export type DailyQuestType =
  | 'poomsae'
  | 'kyorugi'
  | 'referee'
  | 'codex'
  | 'simsa';

export interface DailyQuest {
  id: string;
  title: string;
  titleZh?: string;
  titleKo?: string;
  description: string;
  descriptionZh?: string;
  descriptionKo?: string;
  type: DailyQuestType;
  targetPage: PageId;
  targetCount: number;
  xpReward: number;
}

export interface PoomsaeRecord {
  formId: string;
  bestScore: number;
  bestAccuracy: number;
  bestPresentation: number;
  stars: 0 | 1 | 2 | 3;
  attempts: number;
  lastPlayedAt: string;
}

export interface KyorugiMatchRecord {
  id: string;
  date: string;
  opponentName: string;
  opponentTier: string;
  weightClassId: string;
  won: boolean;
  roundsWon: number;
  roundsLost: number;
  winReason: WinReason;
  totalPointsScored: number;
  spinningKicksLanded: number;
  ratingDelta: number;
}

export interface AudioSettings {
  muted: boolean;
  volume: number; // 0..1
  sfxEnabled: boolean;
  voiceEnabled: boolean;
}

export interface SimsaCertificate {
  examId: string;
  beltRankId: BeltRankId;
  playerName: string;
  scorePercent: number;
  passedAt: string;
  certificateNo: string;
}

export interface DojangState {
  locale: Locale;
  playerName: string;
  currentBeltId: BeltRankId;
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  olympicRating: number;
  poomsaeRecords: Record<string, PoomsaeRecord>;
  kyorugiHistory: KyorugiMatchRecord[];
  kyorugiWins: number;
  kyorugiLosses: number;
  refereeCorrect: number;
  refereeAttempted: number;
  refereeBestStreak: number;
  masteredTechniqueIds: string[];
  passedExamIds: string[];
  certificates: SimsaCertificate[];
  completedQuestIds: string[];
  questProgress: Record<string, number>;
  completedDrills: Record<string, DrillCompletionRecord>;
  lastReplays: MatchReplayRecording[];
  activeTournament: OlympicTournamentState | null;
  olympicMedals: MedalRecord[];
  worldRankingPoints: number;
  bestPoseCoachScores: Record<string, number>;
  terminologyBestScore: number;
  audio: AudioSettings;
}
