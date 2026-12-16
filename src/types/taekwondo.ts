/**
 * Kukkiwon Neo-Dojang & World Taekwondo (WT) Olympic Academy
 * Shared TypeScript Contract — Owned by @architect
 */

/* -------------------------------------------------------------------------- */
/*  Navigation & Page Shell                                                   */
/* -------------------------------------------------------------------------- */

export type PageId = 'hub' | 'poomsae' | 'kyorugi' | 'codex' | 'simsa';

export interface PageNavigateOptions {
  formId?: string;
  tab?: string;
  techniqueId?: string;
  examId?: string;
}

export interface PageProps {
  onNavigate: (page: PageId, opts?: PageNavigateOptions) => void;
  initialFormId?: string;
  initialTab?: string;
  initialTechniqueId?: string;
  initialExamId?: string;
}

/* -------------------------------------------------------------------------- */
/*  Belt Ranks & Curriculum Progression                                       */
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
  shortName: string;
  koreanName: string;
  romanizedName: string;
  title: string;
  primaryColor: string;
  secondaryColor?: string;
  stripeColor?: string;
  danBars?: number;
  dobokCollar: 'white' | 'poom' | 'black';
  requiredXP: number;
  requiredPoomsaeId?: string;
  simsaExamId?: string;
  philosophy: string;
  unlocks: string[];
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
  techniqueId: string;
  techniqueKo: string;
  techniqueRoman: string;
  techniqueEn: string;
  secondaryTechniqueId?: string;
  secondaryTechniqueEn?: string;
  targetZone: TargetZone;
  handOrFoot: HandOrFoot;
  isKihap: boolean;
  tempo: StepTempo;
  keyCheckpoints: string[];
  commonErrors: PoomsaeCommonError[];
}

export interface PoomsaeTrigramSummary {
  id: string;
  symbol: string;
  hangul: string;
  romanization: string;
  element: string;
  meaning: string;
}

export interface PoomsaeForm {
  id: string;
  order: number; // 1..17
  tier: PoomsaeTier;
  nameEn: string;
  nameKo: string;
  nameRoman: string;
  beltRankId: BeltRankId;
  requiredBeltLabel: string;
  trigram?: PoomsaeTrigramSummary;
  yeonmuseonGlyph: string;
  yeonmuseonName: string;
  movementCount: number;
  kihapSteps: number[];
  durationSec: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  philosophy: string;
  summary: string;
  judgeFocus: string[];
  isFullSequence: boolean;
  steps: PoomsaeStep[];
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
  description: string;
  examples: string[];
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
  nameKo: string;
  nameRoman: string;
  target: 'hogu' | 'head';
  isTurning: boolean;
  pssThreshold: number;
  description: string;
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
  nameKo: string;
  wtArticle: string;
  description: string;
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
  maxKg: number | null;
  minKg?: number;
  pssHoguThreshold: number;
  pssHeadThreshold: number;
  archetypeNote: string;
}

export interface RefereeCommand {
  id: string;
  hangul: string;
  romanization: string;
  english: string;
  context: string;
  handSignal: string;
}

export interface KyorugiScenario {
  id: string;
  title: string;
  difficulty: 'cadet' | 'national' | 'olympic';
  wtArticle: string;
  situation: string;
  round: 1 | 2 | 3;
  clock: string;
  scoreBefore: { chung: number; hong: number };
  gamJeomBefore: { chung: number; hong: number };
  visualCue: {
    chungPos: { x: number; y: number };
    hongPos: { x: number; y: number };
    actionLabel: string;
    zoneHighlight?: 'boundary' | 'center' | 'head' | 'hogu' | 'clinch';
  };
  question: string;
  options: { id: string; label: string; sublabel?: string }[];
  correctOptionId: string;
  explanation: string;
  xpReward: number;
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
  description: string;
}

export interface TechniqueCodexEntry {
  id: string;
  category: TechniqueCategory;
  hangul: string;
  romanization: string;
  english: string;
  beltLevel: BeltRankId;
  targetZone: TargetZone;
  biomechanics: string[];
  commonErrors: string[];
  kyorugiPoints?: 1 | 2 | 3 | 4 | 5;
  featuredInPoomsae?: string[];
  description: string;
}

export interface PalgwaeTrigram {
  id: string;
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  symbol: string;
  lines: [boolean, boolean, boolean]; // bottom to top: true=solid(yang), false=broken(yin)
  hangul: string;
  romanization: string;
  hanja: string;
  element: string;
  meaning: string;
  philosophy: string;
  poomsaeId: string;
  poomsaeName: string;
  accentColor: string;
}

export interface TaekwondoTenet {
  id: string;
  hangul: string;
  romanization: string;
  hanja: string;
  english: string;
  meaning: string;
  dojangApplication: string;
}

/* -------------------------------------------------------------------------- */
/*  Simsa Promotion Exams, Quests & Player Dojang Profile                     */
/* -------------------------------------------------------------------------- */

export interface SimsaQuestion {
  id: string;
  stage: 'theory' | 'poomsae' | 'kyorugi';
  prompt: string;
  koreanCue?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SimsaExam {
  id: string;
  targetBeltId: BeltRankId;
  title: string;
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
  description: string;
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
  terminologyBestScore: number;
  audio: AudioSettings;
}
