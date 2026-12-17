import type {
  AdaptiveHabitTelemetry,
  BlockZone,
  CombatAttackId,
  CombatMoveId,
  ControlMode,
  Corner,
  FeintId,
  FootworkId,
  GamJeomReason,
  IVRAppealRequest,
  IVRAppealResult,
  KyorugiTechniqueId,
  LocalizedText,
  MatchReplayRecording,
  MatchState,
  ReplayFighterSnapshot,
  ReplayFrame3D,
  ReplayTimelineEvent,
} from '../../types/taekwondo';
import {
  advanceToNextRound as wtAdvanceToNextRound,
  createMatchState as wtCreateMatchState,
  recordGamJeom as wtRecordGamJeom,
  recordScoringTechnique as wtRecordScoringTechnique,
  resolveIVRAppeal as wtResolveIVRAppeal,
  startRound as wtStartRound,
  tickRoundClock as wtTickRoundClock,
} from '../rules/kyorugiRulesEngine';
import type {
  AiArchetypeId,
  CombatAudioEvent,
  CombatVfx,
  FighterState,
  FootPlantEvent,
  PlayerInputState,
  PssImpactEvent,
  RefereeCallout,
  ReviewableIncident,
  TrainingPartnerMode,
} from './combatTypes';
import {
  AI_ARCHETYPES,
  computeAiInput,
  createAiMemory,
  type AiBrainMemory,
} from './aiBrains';
import {
  COMBAT_ATTACKS,
  computePssStrikePower,
  FEINT_PHYSICS,
  FOOTWORK_PHYSICS,
  JUST_BLOCK_WINDOW_SEC,
} from './techniques';
import { analyzeMatchReplay } from './replayAnalyzer';

export interface KyorugiRulesBridge {
  createMatch: (opts: {
    weightClassId: string;
    roundDurationSec: number;
  }) => MatchState;
  startRound: (match: MatchState) => MatchState;
  recordScore: (
    match: MatchState,
    corner: Corner,
    techniqueId: KyorugiTechniqueId,
    description?: string
  ) => MatchState;
  recordGamJeom: (
    match: MatchState,
    penalizedCorner: Corner,
    reason: GamJeomReason,
    description?: string
  ) => MatchState;
  tickRoundTimer: (match: MatchState, dtSec: number) => MatchState;
  advanceToNextRound: (match: MatchState) => MatchState;
  resolveIvrAppeal: (
    match: MatchState,
    request: IVRAppealRequest,
    upholdAppeal: boolean
  ) => { match: MatchState; result: IVRAppealResult };
}

export const WT_RULES_BRIDGE: KyorugiRulesBridge = {
  createMatch: ({ weightClassId, roundDurationSec }) =>
    wtCreateMatchState({ weightClassId, roundDurationSec, startImmediately: false }),
  startRound: (match) => wtStartRound(match),
  recordScore: (match, corner, techniqueId, description) =>
    wtRecordScoringTechnique(match, corner, techniqueId, { description }),
  recordGamJeom: (match, penalizedCorner, reason, description) =>
    wtRecordGamJeom(match, penalizedCorner, reason, description),
  tickRoundTimer: (match, dtSec) => wtTickRoundClock(match, dtSec),
  advanceToNextRound: (match) => wtAdvanceToNextRound(match, false),
  resolveIvrAppeal: (match, request, upholdAppeal) =>
    wtResolveIVRAppeal(match, request, upholdAppeal),
};

export const OCTAGON_INNER_RADIUS = 3.2;
export const OCTAGON_BOUNDARY_RADIUS = 4.0;
const OUT_OF_BOUNDS_LIMIT = 3.92;
const MAX_MATCH_REPLAY_FRAMES = 650; // ~43s @ 15Hz for crisp localStorage & smooth 3D review

export function computeOctagonDistance(x: number, z: number): number {
  return Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2);
}

/**
 * Pure non-sliding biomechanical displacement impulse curve for all 9 Taekwondo footworks.
 * Eliminates robotic uniform gliding:
 * - 1× Slides & Diagonals: knee load (0..0.16) -> explosive airborne hop (0.16..0.74) -> zero-slide plant (0.74..1.0)
 * - 2× Double Slides: Beat 1 hop (0.06..0.44) -> micro-plant reload (0.44..0.55) -> Beat 2 hop (0.55..0.90) -> plant (0.90..1.0)
 * - Step-Throughs: weight shift (0..0.14) -> alternating leg swing (0.14..0.78) -> planted swapped stance (0.78..1.0)
 * - Switch-Hop: knee coil (0..0.18) -> vertical mid-air scissor (0.18..0.76) -> soft landing (0.76..1.0)
 */
export function evaluateFootworkImpulse(
  id: FootworkId,
  rawProgress: number
): { displacementRatio: number; subBeat: 0 | 1; isAirborne: boolean } {
  const u = Math.max(0, Math.min(1, rawProgress));
  const smoothBell = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, t)));

  if (id === 'forward-slide-2' || id === 'back-slide-2') {
    const subBeat: 0 | 1 = u < 0.5 ? 0 : 1;
    if (u < 0.06) {
      return { displacementRatio: 0.01 * (u / 0.06), subBeat: 0, isAirborne: false };
    }
    if (u < 0.44) {
      const t1 = (u - 0.06) / 0.38;
      return {
        displacementRatio: 0.01 + 0.48 * smoothBell(t1),
        subBeat: 0,
        isAirborne: true,
      };
    }
    if (u < 0.55) {
      // Micro-plant reload between Beat 1 and Beat 2 — zero sliding!
      return { displacementRatio: 0.49, subBeat, isAirborne: false };
    }
    if (u < 0.9) {
      const t2 = (u - 0.55) / 0.35;
      return {
        displacementRatio: 0.49 + 0.51 * smoothBell(t2),
        subBeat: 1,
        isAirborne: true,
      };
    }
    return { displacementRatio: 1.0, subBeat: 1, isAirborne: false };
  }

  if (id === 'forward-step' || id === 'back-step') {
    if (u < 0.14) {
      return { displacementRatio: 0.04 * (u / 0.14), subBeat: 0, isAirborne: false };
    }
    if (u < 0.78) {
      const t = (u - 0.14) / 0.64;
      return {
        displacementRatio: 0.04 + 0.96 * smoothBell(t),
        subBeat: 0,
        isAirborne: true,
      };
    }
    return { displacementRatio: 1.0, subBeat: 0, isAirborne: false };
  }

  if (id === 'switch-hop') {
    if (u < 0.18) {
      return { displacementRatio: 0, subBeat: 0, isAirborne: false };
    }
    if (u < 0.76) {
      const t = (u - 0.18) / 0.58;
      return { displacementRatio: smoothBell(t), subBeat: 0, isAirborne: true };
    }
    return { displacementRatio: 1.0, subBeat: 0, isAirborne: false };
  }

  // 1× Forward/Back Slide & Diagonal Angle-In / Angle-Out
  if (u < 0.16) {
    return { displacementRatio: 0.03 * (u / 0.16), subBeat: 0, isAirborne: false };
  }
  if (u < 0.74) {
    const t = (u - 0.16) / 0.58;
    return {
      displacementRatio: 0.03 + 0.97 * smoothBell(t),
      subBeat: 0,
      isAirborne: true,
    };
  }
  return { displacementRatio: 1.0, subBeat: 0, isAirborne: false };
}

export const EMPTY_PLAYER_INPUT: PlayerInputState = {
  moveLeft: false,
  moveRight: false,
  moveUp: false,
  moveDown: false,
  blockZone: null,
  dash: false,
  queuedAttack: null,
  queuedFootwork: null,
  queuedFeint: null,
};

export function createInitialAdaptiveTelemetry(): AdaptiveHabitTelemetry {
  return {
    zoneCounts: { high: 0, mid: 0, low: 0 },
    repeatedAttackId: null,
    adaptationLevel: 0,
    aiGuardBias: { high: 0.33, mid: 0.34, low: 0.33 },
    isAdapted: false,
    brokenByFeint: false,
  };
}

function buildAdaptiveCounterHint(
  dominantZone: BlockZone,
  repeatedAttackId: CombatAttackId | null
): LocalizedText {
  const repeatedLabel = repeatedAttackId
    ? COMBAT_ATTACKS[repeatedAttackId].shortName
    : null;
  if (dominantZone === 'high') {
    return {
      zh: repeatedLabel
        ? `AI 已识破上段「${repeatedLabel.zh}」！立即用晃肩假动作(C)、斜切步(E/Q)或中/下段踢击(K/L/I)破防！`
        : 'AI 已锁定你的上段进攻！立即用晃肩假动作(C)、斜角切线(E/Q)或中/下段攻击(K/L/I)破防！',
      en: repeatedLabel
        ? `AI read your High "${repeatedLabel.en}"! Break it with Shoulder Feint (C), Diagonal Flank (E/Q), or Mid/Low kicks (K/L/I)!`
        : 'AI locked onto your High attacks! Mix Shoulder Feint (C), Diagonal Flank (E/Q), or Body/Low strikes (K/L/I)!',
      ko: repeatedLabel
        ? `AI가 상단 "${repeatedLabel.ko}" 패턴을 읽었습니다! 어깨 페이크(C), 사선 스텝(E/Q), 중단·하단(K/L/I)으로 돌파하세요!`
        : 'AI가 상단 공격을 예측 중입니다! 어깨 페이크(C), 사선 스텝(E/Q), 중단·하단(K/L/I)으로 흔드세요!',
    };
  }
  if (dominantZone === 'low') {
    return {
      zh: repeatedLabel
        ? `AI 已预判下段「${repeatedLabel.zh}」！用提膝假动作(X)、斜上步(E)或上/中段横踢(L/U/O)变线破局！`
        : 'AI 已锁定下段截踢！用假动作(X/C)、斜上步(E)或转踢中/上段(L/U/O)撕开防线！',
      en: repeatedLabel
        ? `AI read your Low "${repeatedLabel.en}"! Break it with Knee Feint (X), Diagonal Angle-In (E), or Mid/Head kicks (L/U/O)!`
        : 'AI locked onto your Low kicks! Break it with Feints (X/C), Diagonal Cut (E), or Mid/Head kicks (L/U/O)!',
      ko: repeatedLabel
        ? `AI가 하단 "${repeatedLabel.ko}" 패턴을 읽었습니다! 무릎 페이크(X), 사선 스텝(E), 중단·상단(L/U/O)으로 전환하세요!`
        : 'AI가 하단 커트킥을 읽고 있습니다! 페이크(X/C), 사선 스텝(E), 중단·상단(L/U/O)으로 전환하세요!',
    };
  }
  return {
    zh: repeatedLabel
      ? `AI 已识破中段「${repeatedLabel.zh}」！立即用提膝假动作(X)、斜角切线(E/Q)或转踢上段头部(U/O)破防！`
      : 'AI 已预判你的中段套路！立即用提膝假动作(X)、斜角切线(E/Q)或高段头踢(U/O)破防！',
    en: repeatedLabel
      ? `AI read your Mid "${repeatedLabel.en}"! Break it with Knee Feint (X), Diagonal Flank (E/Q), or Head Kick (U/O)!`
      : 'AI read your Mid-zone pattern! Break it with Knee Feint (X), Diagonal Flank (E/Q), or Head Kick (U/O)!',
    ko: repeatedLabel
      ? `AI가 중단 "${repeatedLabel.ko}" 패턴을 간파했습니다! 무릎 페이크(X), 사선 스텝(E/Q) 또는 상단 발차기(U/O)로 돌파하세요!`
      : 'AI가 중단 패턴을 간파했습니다! 무릎 페이크(X), 사선 스텝(E/Q) 또는 상단 공격(U/O)으로 돌파하세요!',
  };
}

function getDominantZoneFromBias(bias: {
  high: number;
  mid: number;
  low: number;
}): BlockZone {
  if (bias.high >= bias.mid && bias.high >= bias.low) return 'high';
  if (bias.low >= bias.mid && bias.low >= bias.high) return 'low';
  return 'mid';
}

function updateAdaptiveHabitOnAttack(
  state: SparringSimulationState,
  attackId: CombatAttackId
): void {
  if (state.controlMode !== 'solo-ai' || state.mode !== 'match') return;

  const spec = COMBAT_ATTACKS[attackId];
  const zone = spec.blockZoneRequired;

  // Switching away from an adapted target height breaks AI's read!
  if (state.adaptiveTelemetry.isAdapted) {
    const prevDom = getDominantZoneFromBias(state.adaptiveTelemetry.aiGuardBias);
    if (zone !== prevDom) {
      const nextLevel = Number(
        (state.adaptiveTelemetry.adaptationLevel * 0.3).toFixed(2)
      );
      state.chungAttackHistory = [{ zone, attackId }];
      state.adaptiveBreakBonusTimer = 2.2;
      state.adaptiveTelemetry = {
        zoneCounts: {
          high: zone === 'high' ? 1 : 0,
          mid: zone === 'mid' ? 1 : 0,
          low: zone === 'low' ? 1 : 0,
        },
        repeatedAttackId: null,
        adaptationLevel: nextLevel,
        aiGuardBias: { high: 0.33, mid: 0.34, low: 0.33 },
        isAdapted: false,
        brokenByFeint: true,
        counterHint: {
          zh: '高低变线成功破读！AI 格挡预判失效，享受迎击加成！',
          en: 'Level-change broke AI adaptation! Timing Counter bonus active!',
          ko: '상하단 전환으로 AI 예측 돌파! 타이밍 카운터 보너스 활성!',
        },
      };
      return;
    }
  }

  state.chungAttackHistory = [
    ...state.chungAttackHistory,
    { zone, attackId },
  ].slice(-8);

  const zoneCounts = { high: 0, mid: 0, low: 0 };
  const attackCounts: Partial<Record<CombatAttackId, number>> = {};
  for (const entry of state.chungAttackHistory) {
    zoneCounts[entry.zone] += 1;
    attackCounts[entry.attackId] = (attackCounts[entry.attackId] ?? 0) + 1;
  }

  // Rolling last 5 attacks drive immediate zone adaptation
  const recent5 = state.chungAttackHistory.slice(-5);
  const recentZoneCounts = { high: 0, mid: 0, low: 0 };
  for (const entry of recent5) {
    recentZoneCounts[entry.zone] += 1;
  }

  let dominantZone: BlockZone = 'mid';
  let maxRecentZoneCount = recentZoneCounts.mid;
  if (recentZoneCounts.high > maxRecentZoneCount) {
    dominantZone = 'high';
    maxRecentZoneCount = recentZoneCounts.high;
  }
  if (recentZoneCounts.low > maxRecentZoneCount) {
    dominantZone = 'low';
    maxRecentZoneCount = recentZoneCounts.low;
  }

  let repeatedAttackId: CombatAttackId | null = null;
  let maxAttackCount = 0;
  for (const [id, count] of Object.entries(attackCounts)) {
    if (count && count > maxAttackCount) {
      maxAttackCount = count;
      if (count >= 3) {
        repeatedAttackId = id as CombatAttackId;
      }
    }
  }

  let zoneAdapt = 0.1;
  if (maxRecentZoneCount >= 5) zoneAdapt = 0.98;
  else if (maxRecentZoneCount === 4) zoneAdapt = 0.84;
  else if (maxRecentZoneCount === 3) zoneAdapt = 0.64;
  else if (maxRecentZoneCount === 2) zoneAdapt = 0.32;

  const attackAdapt =
    maxAttackCount >= 3 ? Math.min(1, 0.72 + (maxAttackCount - 3) * 0.14) : 0;
  const adaptationLevel = Number(
    Math.min(1, Math.max(zoneAdapt, attackAdapt)).toFixed(2)
  );
  const isAdapted = adaptationLevel >= 0.55;

  const domBias =
    adaptationLevel >= 0.35
      ? Number(Math.min(0.84, 0.34 + adaptationLevel * 0.48).toFixed(2))
      : 0.34;
  const otherBias = Number(((1 - domBias) * 0.5).toFixed(2));
  const aiGuardBias = {
    high: dominantZone === 'high' ? domBias : otherBias,
    mid: dominantZone === 'mid' ? domBias : otherBias,
    low: dominantZone === 'low' ? domBias : otherBias,
  };

  state.adaptiveTelemetry = {
    zoneCounts,
    repeatedAttackId,
    adaptationLevel,
    aiGuardBias,
    isAdapted,
    brokenByFeint: false,
    counterHint:
      adaptationLevel >= 0.35
        ? buildAdaptiveCounterHint(dominantZone, repeatedAttackId)
        : undefined,
  };
}

function breakAdaptiveHabit(
  state: SparringSimulationState,
  reason: 'feint' | 'diagonal'
): void {
  if (state.controlMode !== 'solo-ai' || state.mode !== 'match') return;
  if (
    state.adaptiveTelemetry.adaptationLevel < 0.25 &&
    !state.adaptiveTelemetry.isAdapted
  ) {
    return;
  }

  const wasAdapted = state.adaptiveTelemetry.isAdapted;
  const nextLevel = Number(
    (state.adaptiveTelemetry.adaptationLevel * 0.2).toFixed(2)
  );
  state.chungAttackHistory = [];
  state.adaptiveBreakBonusTimer = 2.6;
  state.adaptiveTelemetry = {
    zoneCounts: { high: 0, mid: 0, low: 0 },
    repeatedAttackId: null,
    adaptationLevel: nextLevel,
    aiGuardBias: { high: 0.33, mid: 0.34, low: 0.33 },
    isAdapted: false,
    brokenByFeint: true,
    counterHint:
      reason === 'feint'
        ? {
            zh: '假动作成功破除 AI 预判！立即接腿享额外迎击爆发加成！',
            en: 'Feint shattered AI habit-read! Follow-up strike gains Timing Counter boost!',
            ko: '페이크로 AI 예측을 깨뜨렸습니다! 후속 공격에 타이밍 카운터 보너스!',
          }
        : {
            zh: '斜角切线成功绕开 AI 预判防线！立即抢攻享受迎击加成！',
            en: 'Diagonal flank broke AI guard read! Strike now for Timing Counter boost!',
            ko: '사선 각도 전환으로 AI 가드 예측 돌파! 지금 반격 보너스 활성!',
          },
  };

  if (wasAdapted) {
    pushVfx(state, {
      kind: 'popup',
      x: state.chung.x,
      z: state.chung.z,
      yOffset: 1.92,
      age: 0,
      maxAge: 0.9,
      color: '#38BDF8',
      text: 'READ BROKEN!',
      subtext: reason === 'feint' ? 'FEINT COUNTER+' : 'ANGLE FLANK+',
    });
  }
}

export interface SparringSimulationState {
  simTime: number;
  mode: 'match' | 'training';
  controlMode: ControlMode;
  trainingPartnerMode: TrainingPartnerMode;
  drillIncomingSequence?: CombatAttackId[];
  aiArchetypeId: AiArchetypeId;
  opponentSignatureMove?: CombatAttackId;
  weightClassId: string;
  pssThresholds: { body: number; head: number };
  matchState: MatchState;
  chung: FighterState;
  hong: FighterState;
  aiMemory: AiBrainMemory;
  chungAttackHistory: Array<{ zone: BlockZone; attackId: CombatAttackId }>;
  adaptiveTelemetry: AdaptiveHabitTelemetry;
  adaptiveBreakBonusTimer: number;
  vfx: CombatVfx[];
  nextId: number;
  hitStopTimer: number;
  screenShake: number;
  kalYeoFreezeTimer: number;
  betweenRoundsTimer: number;
  refereeCallout: RefereeCallout | null;
  lastImpact: PssImpactEvent | null;
  /** Latest foot-plant impact event consumed by 3D renderer for crisp mat dust bursts */
  lastFootPlant: FootPlantEvent | null;
  /** Full 3D match recording buffer (15Hz ReplayFrame3D + tagged tactical events) */
  replayFrames: ReplayFrame3D[];
  replayEvents: ReplayTimelineEvent[];
  replaySampleAccum: number;
  reviewableIncident: ReviewableIncident | null;
  /** Live counters & Drill Academy telemetry hooks */
  trainingHits: number;
  trainingBestPower: number;
  chungSpinningLanded: number;
  chungTotalScored: number;
  pendingAudio: CombatAudioEvent[];
  lastChungScoredTech: { id: number; attackId: CombatAttackId; techniqueId: KyorugiTechniqueId } | null;
  lastChungMoveEvent: { id: number; moveId: CombatMoveId; distanceM: number } | null;
  lastChungBlockEvent: {
    id: number;
    zone: BlockZone;
    outcome: 'just-block' | 'block-success' | 'wrong-zone';
    attackId: CombatAttackId;
  } | null;
}

export function createInitialFighter(
  corner: Corner,
  beltColor: string,
  beltStripeColor?: string,
  danBars?: number
): FighterState {
  return {
    corner,
    x: corner === 'chung' ? -1.2 : 1.2,
    z: 0,
    vx: 0,
    vz: 0,
    facing: corner === 'chung' ? 1 : -1,
    stanceSide: corner === 'chung' ? 'left' : 'right',
    stamina: 100,
    maxStamina: 100,
    activeBlockZone: null,
    blockStartedAt: -10,
    justBlockCounterTimer: 0,
    footwork: null,
    feint: null,
    feintBaitTimer: 0,
    lastFeintId: null,
    action: null,
    comboChain: [],
    comboResetTimer: 0,
    hitstun: 0,
    knockdown: 0,
    clinchTimer: 0,
    passivityTimer: 0,
    passivityWarning: false,
    cutKickHoldTimer: 0,
    cutKickWarning: false,
    dashTimer: 0,
    dashCooldown: 0,
    hitFlashTimer: 0,
    hitFlashZone: null,
    bouncePhase: corner === 'chung' ? 0 : Math.PI * 0.7,
    gaitPhase: 0,
    moveDir: 0,
    beltColor,
    beltStripeColor,
    danBars,
  };
}

export function createSparringSimulation(params: {
  mode: 'match' | 'training';
  controlMode?: ControlMode;
  aiArchetypeId: AiArchetypeId;
  opponentSignatureMove?: CombatAttackId;
  weightClassId: string;
  roundDurationSec: number;
  pssThresholds: { body: number; head: number };
  playerBeltColor: string;
  playerBeltStripeColor?: string;
  playerDanBars?: number;
  rules: KyorugiRulesBridge;
  trainingPartnerMode?: TrainingPartnerMode;
  drillIncomingSequence?: CombatAttackId[];
}): SparringSimulationState {
  const {
    mode,
    controlMode = 'solo-ai',
    aiArchetypeId,
    opponentSignatureMove,
    weightClassId,
    roundDurationSec,
    pssThresholds,
    playerBeltColor,
    playerBeltStripeColor,
    playerDanBars,
    rules,
    trainingPartnerMode = 'passive',
    drillIncomingSequence,
  } = params;

  const aiProfile = AI_ARCHETYPES[aiArchetypeId];
  let matchState = rules.createMatch({ weightClassId, roundDurationSec });
  matchState = rules.startRound(matchState);

  return {
    simTime: 0,
    mode,
    controlMode,
    trainingPartnerMode,
    drillIncomingSequence,
    aiArchetypeId,
    opponentSignatureMove,
    weightClassId,
    pssThresholds,
    matchState,
    chung: createInitialFighter(
      'chung',
      playerBeltColor,
      playerBeltStripeColor,
      playerDanBars
    ),
    hong: createInitialFighter(
      'hong',
      controlMode === 'local-2p' ? '#18181B' : aiProfile.beltColor,
      undefined,
      controlMode === 'local-2p' ? 2 : aiProfile.difficultyStars
    ),
    aiMemory: createAiMemory(),
    chungAttackHistory: [],
    adaptiveTelemetry: createInitialAdaptiveTelemetry(),
    adaptiveBreakBonusTimer: 0,
    vfx: [],
    nextId: 1,
    hitStopTimer: 0,
    screenShake: 0,
    kalYeoFreezeTimer: mode === 'match' ? 0.85 : 0,
    betweenRoundsTimer: 0,
    refereeCallout:
      mode === 'match'
        ? {
            korean: '시작!',
            roman: 'SI-JAK!',
            english: 'ROUND 1 · FIGHT!',
            chinese: '第1局 · 开始！',
            tone: 'gold',
            timer: 1.2,
            duration: 1.2,
          }
        : {
            korean: '수련 시작!',
            roman: 'BELT DRILL ACADEMY',
            english: 'FUNDAMENTALS & COMBOS',
            chinese: '考级专项训练开始！',
            tone: 'neutral',
            timer: 1.1,
            duration: 1.1,
          },
    lastImpact: null,
    lastFootPlant: null,
    replayFrames: [],
    replayEvents: [],
    replaySampleAccum: 0,
    reviewableIncident: null,
    trainingHits: 0,
    trainingBestPower: 0,
    chungSpinningLanded: 0,
    chungTotalScored: 0,
    pendingAudio:
      mode === 'match'
        ? [{ kind: 'whistle', speakKorean: '시작' }]
        : [{ kind: 'clapper' }],
    lastChungScoredTech: null,
    lastChungMoveEvent: null,
    lastChungBlockEvent: null,
  };
}

function resetFightersToMarks(state: SparringSimulationState) {
  const c = state.chung;
  const h = state.hong;
  state.chung = {
    ...createInitialFighter('chung', c.beltColor, c.beltStripeColor, c.danBars),
    stamina: Math.max(58, c.stamina),
  };
  state.hong = {
    ...createInitialFighter('hong', h.beltColor, h.beltStripeColor, h.danBars),
    stamina: Math.max(58, h.stamina),
  };
}

export function getActiveRound(match: MatchState) {
  return (
    match.rounds[match.currentRound - 1] ??
    match.rounds[match.rounds.length - 1]
  );
}

export function snapshotFighter3D(
  f: FighterState,
  score: number,
  gamJeom: number
): ReplayFighterSnapshot {
  let actionName = 'idle';
  let actionPhase = 0;

  if (f.knockdown > 0) {
    actionName = 'knockdown';
    actionPhase = 1;
  } else if (f.hitstun > 0) {
    actionName = 'hitstun';
    actionPhase = Math.min(1, f.hitstun * 3);
  } else if (f.action) {
    actionName = f.action.attackId;
    actionPhase = Math.min(
      1,
      f.action.elapsed / Math.max(0.01, f.action.totalDuration)
    );
  } else if (f.feint) {
    actionName = f.feint.id;
    actionPhase = Math.min(1, f.feint.elapsed / Math.max(0.01, f.feint.duration));
  } else if (f.footwork) {
    actionName = f.footwork.id;
    actionPhase = Math.min(
      1,
      f.footwork.elapsed / Math.max(0.01, f.footwork.duration)
    );
  } else if (f.activeBlockZone) {
    actionName = `block-${f.activeBlockZone}`;
    actionPhase = 0.6;
  }

  const recordedStanceSide: 'left' | 'right' = f.footwork?.hasFlippedStance
    ? f.stanceSide === 'left'
      ? 'right'
      : 'left'
    : f.stanceSide;

  return {
    x: Number(f.x.toFixed(3)),
    z: Number(f.z.toFixed(3)),
    facing: f.facing,
    stanceSide: recordedStanceSide,
    stamina: Math.round(f.stamina),
    action: actionName,
    actionPhase: Number(actionPhase.toFixed(3)),
    activeBlockZone: f.activeBlockZone,
    feintActive: f.feint?.id ?? null,
    hitstun: Number(f.hitstun.toFixed(3)),
    knockdown: Number(f.knockdown.toFixed(3)),
    score,
    gamJeom,
    gaitPhase: Number(f.gaitPhase.toFixed(3)),
    moveDir: f.moveDir,
  };
}

export function buildCurrentFrame3D(state: SparringSimulationState): ReplayFrame3D {
  const round = getActiveRound(state.matchState);
  const dist = Math.hypot(state.hong.x - state.chung.x, state.hong.z - state.chung.z);
  return {
    timeSec: Number(state.simTime.toFixed(3)),
    round: round.roundNumber,
    clockRemaining: Number(round.timeRemainingSec.toFixed(2)),
    distanceM: Number(dist.toFixed(2)),
    chung: snapshotFighter3D(state.chung, round.chung.score, round.chung.gamJeom),
    hong: snapshotFighter3D(state.hong, round.hong.score, round.hong.gamJeom),
  };
}

function recordTimelineEvent(
  state: SparringSimulationState,
  ev: Omit<ReplayTimelineEvent, 'id' | 'timeSec' | 'round'>
) {
  const round = getActiveRound(state.matchState);
  state.replayEvents.push({
    ...ev,
    id: `re-${state.nextId++}`,
    timeSec: Number(state.simTime.toFixed(3)),
    round: round.roundNumber,
  });
  if (state.replayEvents.length > 180) {
    state.replayEvents.shift();
  }
}

function pushVfx(state: SparringSimulationState, vfx: Omit<CombatVfx, 'id'>) {
  state.vfx.push({ ...vfx, id: state.nextId++ });
  if (state.vfx.length > 56) {
    state.vfx.splice(0, state.vfx.length - 56);
  }
}

function setCallout(
  state: SparringSimulationState,
  korean: string,
  roman: string,
  english: string,
  tone: RefereeCallout['tone'],
  duration = 1.25,
  chinese?: string
) {
  state.refereeCallout = {
    korean,
    roman,
    english,
    chinese,
    tone,
    timer: duration,
    duration,
  };
}

function pushComboMove(
  state: SparringSimulationState,
  fighter: FighterState,
  moveId: CombatMoveId,
  label: LocalizedText
) {
  if (fighter.comboResetTimer > 0 && fighter.comboChain.length > 0) {
    fighter.comboChain = [...fighter.comboChain, moveId].slice(-6);
    if (fighter.comboChain.length >= 2) {
      state.pendingAudio.push({
        kind: 'combo-chain',
        comboStep: fighter.comboChain.length - 1,
      });
      if (fighter.corner === 'chung') {
        recordTimelineEvent(state, {
          corner: 'chung',
          type: 'combo-link',
          moveId,
          label: {
            zh: `连招衔接 (${fighter.comboChain.length}连)：${label.zh}`,
            en: `Combo Link (${fighter.comboChain.length}×): ${label.en}`,
            ko: `콤보 연결 (${fighter.comboChain.length}연속): ${label.ko}`,
          },
        });
      }
    }
  } else {
    fighter.comboChain = [moveId];
  }
  fighter.comboResetTimer = 1.45;
}

/**
 * Steps the full 60fps 3D Kyorugi combat simulation.
 */
export function stepSparringSimulation(
  state: SparringSimulationState,
  playerInput: PlayerInputState,
  rawDt: number,
  rules: KyorugiRulesBridge,
  player2Input?: PlayerInputState | null
): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  state.simTime += dt;
  state.adaptiveBreakBonusTimer = Math.max(0, state.adaptiveBreakBonusTimer - dt);

  state.screenShake = Math.max(0, state.screenShake - dt * 4.5);
  if (state.refereeCallout) {
    state.refereeCallout.timer -= dt;
    if (state.refereeCallout.timer <= 0) state.refereeCallout = null;
  }
  for (let i = state.vfx.length - 1; i >= 0; i--) {
    state.vfx[i].age += dt;
    if (state.vfx[i].age >= state.vfx[i].maxAge) {
      state.vfx.splice(i, 1);
    }
  }

  if (state.mode === 'match' && state.matchState.status === 'finished') {
    state.chung.bouncePhase += dt * 4.2;
    state.hong.bouncePhase += dt * 4.2;
    return;
  }

  if (state.mode === 'match' && state.matchState.status === 'between-rounds') {
    state.betweenRoundsTimer -= dt;
    state.chung.bouncePhase += dt * 5;
    state.hong.bouncePhase += dt * 5;
    if (state.betweenRoundsTimer <= 0) {
      startNextMatchRound(state, rules);
    }
    return;
  }

  if (state.hitStopTimer > 0) {
    state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
    return;
  }

  if (state.kalYeoFreezeTimer > 0) {
    state.kalYeoFreezeTimer = Math.max(0, state.kalYeoFreezeTimer - dt);
    state.chung.bouncePhase += dt * 5.2;
    state.hong.bouncePhase += dt * 5.2;
    return;
  }

  if (state.mode === 'match') {
    const prevRoundNum = state.matchState.currentRound;
    const prevStatus = state.matchState.status;
    state.matchState = rules.tickRoundTimer(state.matchState, dt);
    if (handleRoundOrMatchTransition(state, prevRoundNum, prevStatus)) {
      return;
    }
  }

  const aiProfile = AI_ARCHETYPES[state.aiArchetypeId];
  const isLocal2P = state.mode === 'match' && state.controlMode === 'local-2p';
  const hongInput = isLocal2P
    ? (player2Input ?? EMPTY_PLAYER_INPUT)
    : computeAiInput({
        ai: state.hong,
        opponent: state.chung,
        profile: aiProfile,
        memory: state.aiMemory,
        dt,
        boundaryRadius: OCTAGON_BOUNDARY_RADIUS,
        trainingMode:
          state.mode === 'training' ? state.trainingPartnerMode : undefined,
        drillIncomingSequence: state.drillIncomingSequence,
        adaptiveTelemetry:
          state.mode === 'match' ? state.adaptiveTelemetry : undefined,
        signatureMove: state.opponentSignatureMove,
      });

  updateFighter(state, state.chung, state.hong, playerInput, dt, 1.0);
  updateFighter(
    state,
    state.hong,
    state.chung,
    hongInput,
    dt,
    isLocal2P ? 1.0 : aiProfile.speedMultiplier
  );

  resolveSpacingAndClinch(state, dt);

  const hitChung = evaluateStrikeHit(state, state.chung, state.hong, rules);
  const hitHong = evaluateStrikeHit(state, state.hong, state.chung, rules);
  const contactThisFrame = hitChung || hitHong;

  if (state.mode === 'match') {
    const activeRound = getActiveRound(state.matchState);
    if (
      state.matchState.status === 'between-rounds' ||
      state.matchState.status === 'finished' ||
      activeRound.status === 'ended'
    ) {
      handleRoundOrMatchTransition(state, state.matchState.currentRound, 'in-progress');
      return;
    }
  }

  if (state.mode === 'match') {
    enforceWtRefereeRules(state, dt, rules);
  } else {
    clampInsideTrainingMat(state.chung);
    clampInsideTrainingMat(state.hong);
  }

  // Record 15Hz 3D Replay frames (plus immediate frame on any contact!)
  state.replaySampleAccum += dt;
  if (state.replaySampleAccum >= 1 / 15 || contactThisFrame) {
    state.replaySampleAccum = 0;
    state.replayFrames.push(buildCurrentFrame3D(state));
    if (state.replayFrames.length > MAX_MATCH_REPLAY_FRAMES) {
      state.replayFrames.shift();
    }
  }
}

export function startNextMatchRound(
  state: SparringSimulationState,
  rules: KyorugiRulesBridge
): void {
  if (state.matchState.status !== 'between-rounds') return;
  state.matchState = rules.advanceToNextRound(state.matchState);
  state.matchState = rules.startRound(state.matchState);
  resetFightersToMarks(state);
  state.kalYeoFreezeTimer = 0.85;
  state.betweenRoundsTimer = 0;
  setCallout(
    state,
    '시작!',
    `SI-JAK! · ROUND ${state.matchState.currentRound}`,
    'FIGHT!',
    'gold',
    1.2,
    `第${state.matchState.currentRound}局 · 开始！`
  );
  state.pendingAudio.push({ kind: 'whistle', speakKorean: '시작' });
}

function handleRoundOrMatchTransition(
  state: SparringSimulationState,
  _prevRound: number,
  prevStatus: MatchState['status']
): boolean {
  if (prevStatus === 'in-progress' && state.matchState.status === 'finished') {
    const won = state.matchState.winner === 'chung';
    recordTimelineEvent(state, {
      corner: won ? 'chung' : 'hong',
      type: 'round-end',
      label: won
        ? { zh: '青方获胜！', en: 'CHUNG VICTORY!', ko: '청 승!' }
        : { zh: '红方获胜！', en: 'HONG VICTORY!', ko: '홍 승!' },
    });
    setCallout(
      state,
      won ? '청 승!' : '홍 승!',
      won ? 'CHUNG SEUNG!' : 'HONG SEUNG!',
      `${state.matchState.winReason ?? 'PTF'} · MATCH COMPLETE`,
      won ? 'chung' : 'hong',
      2.4,
      won ? '青方获胜！比赛结束' : '红方获胜！比赛结束'
    );
    state.pendingAudio.push({
      kind: won ? 'fanfare' : 'whistle',
      speakKorean: won ? '청 승' : '홍 승',
    });
    return true;
  }

  if (
    prevStatus === 'in-progress' &&
    state.matchState.status === 'between-rounds'
  ) {
    const endedRound = state.matchState.rounds[state.matchState.currentRound - 1];
    const rWinner = endedRound?.winner;
    state.betweenRoundsTimer = 3.2;
    setCallout(
      state,
      '그만!',
      `GEUMAN! · R${state.matchState.currentRound} ${
        rWinner === 'chung' ? 'CHUNG' : 'HONG'
      }`,
      endedRound?.winReason === 'PTG'
        ? '12-POINT GAP (PTG)!'
        : endedRound?.winReason === 'PUN'
          ? '5 GAM-JEOM FORFEIT (PUN)!'
          : 'ROUND COMPLETE',
      rWinner === 'chung' ? 'chung' : 'hong',
      2.2,
      endedRound?.winReason === 'PTG' ? '12分分差提前胜局 (PTG)!' : '本局结束'
    );
    state.pendingAudio.push({ kind: 'whistle', speakKorean: '그만' });
    return true;
  }
  return false;
}

function emitFootPlant(
  state: SparringSimulationState,
  fighter: FighterState,
  intensity = 0.85
) {
  state.lastFootPlant = {
    id: state.nextId++,
    corner: fighter.corner,
    x: fighter.x,
    z: fighter.z,
    intensity,
  };
  pushVfx(state, {
    kind: 'dust',
    x: fighter.x,
    z: fighter.z,
    yOffset: 0.03,
    age: 0,
    maxAge: 0.34,
    color: 'rgba(226, 232, 240, 0.72)',
    scale: intensity,
  });
  state.pendingAudio.push({ kind: 'foot-plant', intensity });
}

function startFootwork(
  state: SparringSimulationState,
  fighter: FighterState,
  opponent: FighterState,
  fwId: FootworkId
): boolean {
  const fw = FOOTWORK_PHYSICS[fwId];
  if (fighter.stamina < fw.staminaCost) return false;

  fighter.stamina = Math.max(0, fighter.stamina - fw.staminaCost);
  fighter.action = null;
  fighter.feint = null;
  fighter.activeBlockZone = null;
  fighter.moveDir = 0;
  fighter.passivityTimer = Math.max(0, fighter.passivityTimer - 1.4);
  fighter.passivityWarning = false;

  // Compute direction vector toward opponent on 2D octagon floor
  const dx = opponent.x - fighter.x;
  const dz = opponent.z - fighter.z;
  const dist = Math.hypot(dx, dz) || 1;
  const ux = dx / dist;
  const uz = dz / dist;

  // Choose lateral side that stays cleaner inside the 8m×8m octagon
  let lateralSign: 1 | -1 = fighter.z >= 0 ? -1 : 1;
  if (Math.abs(fighter.z) < 0.25) {
    lateralSign = fighter.stanceSide === 'left' ? 1 : -1;
  }

  let targetX = fighter.x + ux * fw.distanceDelta;
  let targetZ = fighter.z + uz * fw.distanceDelta;
  let orbital:
    | {
        pivotX: number;
        pivotZ: number;
        startRadius: number;
        endRadius: number;
        startAngle: number;
        endAngle: number;
      }
    | undefined;

  // True curved orbital flank arc around opponent's world (x, z) for Diagonal Angle-In / Angle-Out!
  if (fwId === 'diag-advance' || fwId === 'diag-retreat') {
    const startAngle = Math.atan2(fighter.z - opponent.z, fighter.x - opponent.x);
    const startRadius = Math.max(0.72, dist);
    const endRadius =
      fwId === 'diag-advance'
        ? Math.max(0.78, Math.min(3.45, startRadius - 0.56))
        : Math.max(1.15, Math.min(3.55, startRadius + 0.54));
    const arcSweep = lateralSign * (fwId === 'diag-advance' ? 0.64 : 0.6);
    const endAngle = startAngle + arcSweep;
    orbital = {
      pivotX: opponent.x,
      pivotZ: opponent.z,
      startRadius,
      endRadius,
      startAngle,
      endAngle,
    };
    targetX = opponent.x + Math.cos(endAngle) * endRadius;
    targetZ = Math.max(-3.35, Math.min(3.35, opponent.z + Math.sin(endAngle) * endRadius));
  } else {
    targetZ = Math.max(-3.35, Math.min(3.35, targetZ));
  }

  fighter.footwork = {
    id: fwId,
    elapsed: 0,
    duration: fw.duration,
    startX: fighter.x,
    startZ: fighter.z,
    targetX,
    targetZ,
    lateralSign,
    hasFlippedStance: false,
    plantCount: 0,
    subBeat: 0,
    orbital,
  };

  pushComboMove(state, fighter, fwId, fw.shortName);

  // Takeoff push-off puff (lighter than landing plant)
  pushVfx(state, {
    kind: 'dust',
    x: fighter.x,
    z: fighter.z,
    yOffset: 0.03,
    age: 0,
    maxAge: 0.28,
    color: 'rgba(226, 232, 240, 0.52)',
  });

  if (fwId === 'switch-hop') {
    state.pendingAudio.push({ kind: 'switch-hop' });
  } else if (fwId === 'forward-slide-2' || fwId === 'back-slide-2') {
    state.pendingAudio.push({ kind: 'footwork-double' });
  } else {
    state.pendingAudio.push({ kind: 'footwork-slide' });
  }

  if (fighter.corner === 'chung') {
    if (fwId === 'diag-advance' || fwId === 'diag-retreat') {
      breakAdaptiveHabit(state, 'diagonal');
    }
    const newDist = Math.hypot(opponent.x - targetX, opponent.z - targetZ);
    state.lastChungMoveEvent = {
      id: state.nextId++,
      moveId: fwId,
      distanceM: Number(newDist.toFixed(2)),
    };
    recordTimelineEvent(state, {
      corner: 'chung',
      type: 'footwork',
      moveId: fwId,
      label: fw.name,
    });
  }

  return true;
}

function startFeint(
  state: SparringSimulationState,
  fighter: FighterState,
  opponent: FighterState,
  feintId: FeintId
): boolean {
  const fe = FEINT_PHYSICS[feintId];
  if (fighter.stamina < fe.staminaCost) return false;

  fighter.stamina = Math.max(0, fighter.stamina - fe.staminaCost);
  fighter.action = null;
  fighter.footwork = null;
  fighter.activeBlockZone = null;
  fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  fighter.passivityTimer = Math.max(0, fighter.passivityTimer - 1.2);
  fighter.feint = { id: feintId, elapsed: 0, duration: fe.duration };
  fighter.feintBaitTimer = fe.baitWindowSec;
  fighter.lastFeintId = feintId;

  pushComboMove(state, fighter, feintId, fe.shortName);
  state.pendingAudio.push({ kind: 'feint-whoosh' });

  pushVfx(state, {
    kind: 'popup',
    x: fighter.x,
    z: fighter.z,
    yOffset: 1.72,
    age: 0,
    maxAge: 0.65,
    color: '#38BDF8',
    text: fe.shortName.en.toUpperCase(),
    subtext: 'FEINT BAIT!',
  });

  if (fighter.corner === 'chung') {
    breakAdaptiveHabit(state, 'feint');
    state.lastChungMoveEvent = {
      id: state.nextId++,
      moveId: feintId,
      distanceM: Number(
        Math.hypot(opponent.x - fighter.x, opponent.z - fighter.z).toFixed(2)
      ),
    };
    recordTimelineEvent(state, {
      corner: 'chung',
      type: 'feint',
      moveId: feintId,
      label: fe.name,
    });
  }

  return true;
}

function startAttack(
  state: SparringSimulationState,
  fighter: FighterState,
  opponent: FighterState,
  attackId: CombatAttackId
): boolean {
  const spec = COMBAT_ATTACKS[attackId];
  if (fighter.stamina < spec.staminaCost) return false;

  fighter.stamina = Math.max(0, fighter.stamina - spec.staminaCost);
  fighter.footwork = null;
  fighter.feint = null;
  fighter.activeBlockZone = null;
  fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  fighter.passivityTimer = 0;
  fighter.passivityWarning = false;

  if (attackId === 'cut-kick') {
    fighter.cutKickHoldTimer += 1.45;
  }

  const oppVulnerable =
    opponent.action !== null &&
    (opponent.action.phase === 'windup' || opponent.action.phase === 'recovery');
  const fromFeintBait = fighter.feintBaitTimer > 0;
  const fromJustBlock = fighter.justBlockCounterTimer > 0;
  fighter.feintBaitTimer = 0;
  fighter.justBlockCounterTimer = 0;

  pushComboMove(state, fighter, attackId, spec.shortName);

  // Just-block counter attacks get crisper startup speed!
  const speedScale = fromJustBlock ? 0.84 : fromFeintBait ? 0.92 : 1.0;

  fighter.action = {
    attackId,
    techniqueId: spec.wtScoreId,
    phase: 'windup',
    elapsed: 0,
    totalDuration: (spec.windup + spec.active + spec.recovery) * speedScale,
    hasEvaluatedHit: false,
    secondHitEvaluated: false,
    hasLanded: false,
    isCounter: oppVulnerable || fromFeintBait || fromJustBlock,
    fromFeintBait,
    fromJustBlock,
    comboIndex: Math.max(0, fighter.comboChain.length - 1),
  };

  if (fighter.corner === 'chung') {
    updateAdaptiveHabitOnAttack(state, attackId);
    state.lastChungMoveEvent = {
      id: state.nextId++,
      moveId: attackId,
      distanceM: Number(
        Math.hypot(opponent.x - fighter.x, opponent.z - fighter.z).toFixed(2)
      ),
    };
  }

  state.pendingAudio.push({
    kind: spec.isTurning ? 'kihap' : 'whoosh',
  });
  if (spec.isTurning || spec.points >= 3 || spec.id === 'punch') {
    state.pendingAudio.push({
      kind: 'dobok-snap',
      intensity: spec.isTurning ? 1.15 : 0.85,
    });
  }
  return true;
}

function updateFighter(
  state: SparringSimulationState,
  fighter: FighterState,
  opponent: FighterState,
  input: PlayerInputState,
  dt: number,
  speedMult: number
) {
  fighter.bouncePhase += dt * (fighter.action ? 2.6 : 8.5);
  fighter.hitFlashTimer = Math.max(0, fighter.hitFlashTimer - dt);
  if (fighter.hitFlashTimer <= 0) fighter.hitFlashZone = null;
  fighter.dashCooldown = Math.max(0, fighter.dashCooldown - dt);
  fighter.dashTimer = Math.max(0, fighter.dashTimer - dt);
  fighter.feintBaitTimer = Math.max(0, fighter.feintBaitTimer - dt);
  fighter.justBlockCounterTimer = Math.max(0, fighter.justBlockCounterTimer - dt);

  if (fighter.comboResetTimer > 0) {
    fighter.comboResetTimer = Math.max(0, fighter.comboResetTimer - dt);
    if (fighter.comboResetTimer <= 0) {
      fighter.comboChain = [];
    }
  }

  if (fighter.action?.attackId !== 'cut-kick') {
    fighter.cutKickHoldTimer = Math.max(0, fighter.cutKickHoldTimer - dt * 0.62);
  }
  fighter.cutKickWarning = fighter.cutKickHoldTimer >= 2.05;

  // Knockdown / Hitstun lockouts
  if (fighter.knockdown > 0) {
    fighter.knockdown = Math.max(0, fighter.knockdown - dt);
    fighter.vx *= Math.pow(0.06, dt);
    fighter.vz *= Math.pow(0.06, dt);
    fighter.x += fighter.vx * dt;
    fighter.z += fighter.vz * dt;
    fighter.activeBlockZone = null;
    fighter.action = null;
    fighter.footwork = null;
    fighter.feint = null;
    return;
  }

  if (fighter.hitstun > 0) {
    fighter.hitstun = Math.max(0, fighter.hitstun - dt);
    fighter.vx *= Math.pow(0.08, dt);
    fighter.vz *= Math.pow(0.08, dt);
    fighter.x += fighter.vx * dt;
    fighter.z += fighter.vz * dt;
    fighter.activeBlockZone = null;
    fighter.footwork = null;
    fighter.feint = null;
    return;
  }

  if (!fighter.action) {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  // Check cancelability of active Footwork / Feint / Attack into follow-ups!
  const canCancelFootwork =
    fighter.footwork !== null &&
    fighter.footwork.elapsed / Math.max(0.01, fighter.footwork.duration) >= 0.42;
  const canCancelFeint =
    fighter.feint !== null &&
    fighter.feint.elapsed / Math.max(0.01, fighter.feint.duration) >= 0.38;
  const canCancelAttack =
    fighter.action !== null &&
    fighter.action.elapsed / Math.max(0.01, fighter.action.totalDuration) >=
      COMBAT_ATTACKS[fighter.action.attackId].cancelableAfter;

  const isFree = !fighter.action && !fighter.footwork && !fighter.feint;

  // Dash / Clinch-Break quick cancel (Space) -> maps cleanly into back-slide-1 or forward-slide-1!
  if (input.dash && fighter.dashCooldown <= 0 && (isFree || canCancelAttack)) {
    fighter.dashCooldown = 0.65;
    const fwId: FootworkId =
      input.moveLeft
        ? fighter.facing === 1
          ? 'back-slide-1'
          : 'forward-slide-1'
        : input.moveRight
          ? fighter.facing === 1
            ? 'forward-slide-1'
            : 'back-slide-1'
          : fighter.clinchTimer > 0.25
            ? 'back-slide-1'
            : 'forward-slide-1';
    if (startFootwork(state, fighter, opponent, fwId)) {
      return;
    }
  }

  // Queued Attack (can cancel out of footwork, feints, or late kick recovery!)
  if (
    input.queuedAttack &&
    (isFree || canCancelFootwork || canCancelFeint || canCancelAttack)
  ) {
    if (startAttack(state, fighter, opponent, input.queuedAttack)) {
      return;
    }
  }

  // Queued Footwork (can cancel out of feints or late kick recovery!)
  if (input.queuedFootwork && (isFree || canCancelFeint || canCancelAttack)) {
    if (startFootwork(state, fighter, opponent, input.queuedFootwork)) {
      return;
    }
  }

  // Queued Feint
  if (input.queuedFeint && (isFree || canCancelFootwork)) {
    if (startFeint(state, fighter, opponent, input.queuedFeint)) {
      return;
    }
  }

  // Advance Active Footwork motion with authentic non-sliding impulse curves!
  if (fighter.footwork) {
    const fw = fighter.footwork;
    const fwSpec = FOOTWORK_PHYSICS[fw.id];
    fw.elapsed += dt;
    const p = Math.min(1, fw.elapsed / Math.max(0.01, fw.duration));
    const { displacementRatio, subBeat } = evaluateFootworkImpulse(fw.id, p);
    fw.subBeat = subBeat;

    // Mid-stride stance toggle for Step-Throughs & Switch-Hop (zero frame-0 teleport!)
    if (fwSpec.flipsStance && !fw.hasFlippedStance && p >= 0.5) {
      fw.hasFlippedStance = true;
      fighter.stanceSide = fighter.stanceSide === 'left' ? 'right' : 'left';
    }

    const prevX = fighter.x;
    const prevZ = fighter.z;

    if (fw.orbital) {
      // Curved orbital flank arc around opponent's world (x, z)
      const r =
        fw.orbital.startRadius +
        (fw.orbital.endRadius - fw.orbital.startRadius) * displacementRatio;
      const angle =
        fw.orbital.startAngle +
        (fw.orbital.endAngle - fw.orbital.startAngle) * displacementRatio;
      fighter.x = fw.orbital.pivotX + Math.cos(angle) * r;
      fighter.z = Math.max(
        -3.4,
        Math.min(3.4, fw.orbital.pivotZ + Math.sin(angle) * r)
      );
    } else {
      fighter.x = fw.startX + (fw.targetX - fw.startX) * displacementRatio;
      fighter.z = fw.startZ + (fw.targetZ - fw.startZ) * displacementRatio;
    }

    fighter.vx = (fighter.x - prevX) / dt;
    fighter.vz = (fighter.z - prevZ) / dt;

    // Emit crisp foot-plant dust & foley at authentic landing moments!
    const isDoubleSlide = fw.id === 'forward-slide-2' || fw.id === 'back-slide-2';
    if (isDoubleSlide) {
      if (fw.plantCount === 0 && p >= 0.44) {
        fw.plantCount = 1;
        emitFootPlant(state, fighter, 0.85);
      } else if (fw.plantCount === 1 && p >= 0.9) {
        fw.plantCount = 2;
        emitFootPlant(state, fighter, 1.0);
      }
    } else {
      const plantAt =
        fw.id === 'forward-step' || fw.id === 'back-step'
          ? 0.78
          : fw.id === 'switch-hop'
            ? 0.76
            : 0.74;
      if (fw.plantCount === 0 && p >= plantAt) {
        fw.plantCount = 1;
        emitFootPlant(state, fighter, fw.id === 'switch-hop' ? 0.95 : 0.85);
      }
    }

    if (p >= 1) {
      fighter.vx = 0;
      fighter.vz = 0;
      fighter.footwork = null;
    }
    return;
  }

  // Advance Active Feint motion
  if (fighter.feint) {
    fighter.feint.elapsed += dt;
    fighter.vx *= Math.pow(0.06, dt);
    fighter.vz *= Math.pow(0.06, dt);
    if (fighter.feint.elapsed >= fighter.feint.duration) {
      fighter.feint = null;
    }
    return;
  }

  // Advance Active Attack timeline
  if (fighter.action) {
    const spec = COMBAT_ATTACKS[fighter.action.attackId];
    fighter.action.elapsed += dt;
    fighter.activeBlockZone = null;

    const total = fighter.action.totalDuration;
    const scale = total / (spec.windup + spec.active + spec.recovery);
    const windupEnd = spec.windup * scale;
    const activeEnd = (spec.windup + spec.active) * scale;

    if (fighter.action.elapsed < windupEnd) {
      fighter.action.phase = 'windup';
      fighter.vx = fighter.facing * spec.lungeSpeed * 0.62;
    } else if (fighter.action.elapsed < activeEnd) {
      fighter.action.phase = 'active';
      fighter.vx = fighter.facing * spec.lungeSpeed * 0.25;
    } else if (fighter.action.elapsed < total) {
      if (fighter.action.phase === 'active') {
        // Kick foot lands cleanly back onto the EVA mat as recovery begins!
        if (spec.id !== 'punch') {
          emitFootPlant(state, fighter, 0.72);
        }
        if (
          !fighter.action.hasLanded &&
          state.mode === 'match' &&
          spec.fallRisk > 0.14 &&
          fighter.stamina < 13 &&
          Math.random() < spec.fallRisk * 0.6
        ) {
          fighter.knockdown = 0.85;
          fighter.action = null;
          fighter.vx = fighter.facing * 0.55;
          return;
        }
      }
      fighter.action.phase = 'recovery';
      fighter.vx *= Math.pow(0.05, dt);
    } else {
      fighter.action = null;
    }

    fighter.x += fighter.vx * dt;
    fighter.z += fighter.vz * dt;
    return;
  }

  // 3-Zone Active Blocking (`high` | `mid` | `low`)
  if (input.blockZone) {
    if (fighter.activeBlockZone !== input.blockZone) {
      fighter.activeBlockZone = input.blockZone;
      fighter.blockStartedAt = state.simTime;
      if (fighter.corner === 'chung') {
        state.lastChungMoveEvent = {
          id: state.nextId++,
          moveId: `block-${input.blockZone}`,
          distanceM: Number(
            Math.hypot(opponent.x - fighter.x, opponent.z - fighter.z).toFixed(2)
          ),
        };
      }
    }
    fighter.vx *= Math.pow(0.04, dt);
    fighter.vz *= Math.pow(0.04, dt);
    fighter.stamina = Math.min(fighter.maxStamina, fighter.stamina + dt * 8);
    fighter.passivityTimer += dt * 0.6;
  } else {
    fighter.activeBlockZone = null;

    let mx = 0;
    let mz = 0;
    if (input.moveLeft) mx -= 1;
    if (input.moveRight) mx += 1;
    if (input.moveUp) mz -= 1;
    if (input.moveDown) mz += 1;
    const mag = Math.hypot(mx, mz);
    if (mag > 0) {
      mx /= mag;
      mz /= mag;
    }

    const advancing = mx * fighter.facing > 0.1;
    const retreating = mx * fighter.facing < -0.1;
    fighter.moveDir = advancing ? 1 : retreating ? -1 : 0;

    // Continuous rhythmic Taekwondo step-and-gather walking gait (zero ice-skating!)
    if (mag > 0.05) {
      const prevStep = Math.floor(fighter.gaitPhase);
      fighter.gaitPhase += dt * 2.75 * speedMult;
      if (Math.floor(fighter.gaitPhase) > prevStep) {
        emitFootPlant(state, fighter, 0.45);
      }
      // Subtle step-gather velocity pulse: accelerates on push-off, grounds briefly at plant
      const stridePulse = 0.58 + 0.42 * Math.sin(fighter.gaitPhase * Math.PI) ** 2;
      const moveSpeed = (advancing ? 2.85 : 2.35) * speedMult * stridePulse;
      const accel = Math.min(1, dt * 16);
      fighter.vx += (mx * moveSpeed - fighter.vx) * accel;
      fighter.vz += (mz * 2.1 * speedMult * stridePulse - fighter.vz) * accel;
    } else {
      const decel = Math.min(1, dt * 18);
      fighter.vx += (0 - fighter.vx) * decel;
      fighter.vz += (0 - fighter.vz) * decel;
      // Gently align gaitPhase toward nearest integer rest plant
      const nearestRest = Math.round(fighter.gaitPhase);
      fighter.gaitPhase += (nearestRest - fighter.gaitPhase) * Math.min(1, dt * 10);
    }

    if (advancing) {
      fighter.passivityTimer = Math.max(0, fighter.passivityTimer - dt * 0.85);
    } else {
      fighter.passivityTimer += dt * (mx * fighter.facing < -0.1 ? 1.15 : 0.82);
    }
    fighter.stamina = Math.min(fighter.maxStamina, fighter.stamina + dt * 16.5);
  }

  fighter.passivityWarning = fighter.passivityTimer >= 4.2;
  fighter.x += fighter.vx * dt;
  fighter.z = Math.max(-3.4, Math.min(3.4, fighter.z + fighter.vz * dt));
}

function resolveSpacingAndClinch(state: SparringSimulationState, dt: number) {
  const dx = state.hong.x - state.chung.x;
  const dz = state.hong.z - state.chung.z;
  const dist = Math.hypot(dx, dz);
  const minSep = 0.58;

  if (dist < minSep) {
    const nx = dist > 0.001 ? dx / dist : 1;
    const nz = dist > 0.001 ? dz / dist : 0;
    const overlap = (minSep - dist) * 0.5;
    state.chung.x -= nx * overlap;
    state.chung.z -= nz * overlap;
    state.hong.x += nx * overlap;
    state.hong.z += nz * overlap;
    state.chung.clinchTimer += dt;
    state.hong.clinchTimer += dt;

    if (state.mode === 'match' && state.chung.clinchTimer > 2.5) {
      state.chung.clinchTimer = 0;
      state.hong.clinchTimer = 0;
      const midX = (state.chung.x + state.hong.x) * 0.5;
      state.chung.x = Math.max(-3.1, midX - 0.95);
      state.hong.x = Math.min(3.1, midX + 0.95);
      state.chung.action = null;
      state.hong.action = null;
      state.kalYeoFreezeTimer = 0.65;
      setCallout(state, '갈려!', 'KAL-YEO!', 'CLINCH BREAK · RESET', 'neutral', 0.9, '分开！重置距离');
      state.pendingAudio.push({ kind: 'whistle', speakKorean: '갈려' });
    }
  } else {
    state.chung.clinchTimer = Math.max(0, state.chung.clinchTimer - dt * 1.5);
    state.hong.clinchTimer = Math.max(0, state.hong.clinchTimer - dt * 1.5);
  }
}

function evaluateStrikeHit(
  state: SparringSimulationState,
  attacker: FighterState,
  defender: FighterState,
  rules: KyorugiRulesBridge
): PssImpactEvent | null {
  const act = attacker.action;
  if (!act || act.phase !== 'active') return null;
  if (defender.knockdown > 0) return null;

  const spec = COMBAT_ATTACKS[act.attackId];
  const isDoubleSecondHit =
    spec.multiHitCount === 2 &&
    act.hasEvaluatedHit &&
    !act.secondHitEvaluated &&
    act.elapsed >= spec.windup + spec.active * 0.55;

  if (act.hasEvaluatedHit && !isDoubleSecondHit) return null;

  const dx = defender.x - attacker.x;
  const dz = defender.z - attacker.z;
  const inFront = dx * attacker.facing > -0.15;
  const dist = Math.hypot(dx, dz);

  // True 3D lateral tolerance: diagonal angle-cuts genuinely dodge straight kicks!
  const lateralTolerance = spec.isTurning ? 0.98 : 0.76;
  if (!inFront || dist > spec.range || Math.abs(dz) > lateralTolerance) {
    return null;
  }

  if (isDoubleSecondHit) {
    act.secondHitEvaluated = true;
  } else {
    act.hasEvaluatedHit = true;
  }
  act.hasLanded = true;

  const closingSpeed = (attacker.vx - defender.vx) * attacker.facing;
  const jitter = (Math.random() - 0.5) * 6;
  const isJustBlockTiming =
    defender.activeBlockZone !== null &&
    state.simTime - defender.blockStartedAt <= JUST_BLOCK_WINDOW_SEC;

  const hasAdaptiveBreakBonus =
    attacker.corner === 'chung' && state.adaptiveBreakBonusTimer > 0;
  if (hasAdaptiveBreakBonus) {
    state.adaptiveBreakBonusTimer = 0;
  }

  const { power, sweetSpotRatio, blocked, justBlocked, wrongZoneBlock } =
    computePssStrikePower({
      spec,
      distance: dist,
      closingSpeed,
      isCounter: act.isCounter || hasAdaptiveBreakBonus,
      fromFeintBait: act.fromFeintBait || hasAdaptiveBreakBonus,
      fromJustBlock: act.fromJustBlock,
      comboIndex: act.comboIndex,
      attackerStamina: attacker.stamina,
      defenderBlockZone: defender.activeBlockZone,
      isJustBlockTiming,
      deterministicJitter: jitter,
    });

  const threshold =
    spec.target === 'head'
      ? state.pssThresholds.head
      : spec.id === 'punch'
        ? Math.min(state.pssThresholds.body - 8, 52)
        : state.pssThresholds.body;

  const scored = !justBlocked && power >= threshold;
  const activeRound = getActiveRound(state.matchState);
  const contactX = defender.x - attacker.facing * 0.14;
  const contactY =
    spec.blockZoneRequired === 'high'
      ? 1.56
      : spec.blockZoneRequired === 'low'
        ? 0.92
        : 1.16;

  const event: PssImpactEvent = {
    id: state.nextId++,
    timestamp: state.simTime,
    roundNumber: activeRound.roundNumber,
    roundClockRemaining: activeRound.timeRemainingSec,
    attacker: attacker.corner,
    defender: defender.corner,
    attackId: spec.id,
    techniqueId: spec.wtScoreId,
    targetZone: spec.target,
    requiredBlockZone: spec.blockZoneRequired,
    defenderBlockZone: defender.activeBlockZone,
    power,
    threshold,
    scored,
    pointsAwarded: scored ? spec.points : 0,
    isCounter: act.isCounter,
    isTurning: spec.isTurning,
    blocked,
    justBlocked,
    wrongZoneBlock,
    fromFeint: act.fromFeintBait,
    comboCount: attacker.comboChain.length,
    contactX,
    contactY,
    contactZ: defender.z,
    sweetSpotRatio,
  };

  state.lastImpact = event;

  // Record Defender 3-Zone Block telemetry (for Replay Analysis & Blocking Drills!)
  if (defender.activeBlockZone !== null) {
    if (justBlocked) {
      defender.justBlockCounterTimer = 1.05;
      defender.stamina = Math.min(defender.maxStamina, defender.stamina + 14);
      state.hitStopTimer = 0.06;
      state.pendingAudio.push({
        kind: 'block-parry',
        blockZone: defender.activeBlockZone,
        perfectBlock: true,
      });
      state.pendingAudio.push({ kind: 'dobok-snap', intensity: 1.1 });
      pushVfx(state, {
        kind: 'parry',
        x: contactX,
        z: defender.z,
        yOffset: contactY,
        age: 0,
        maxAge: 0.4,
        color: '#FFD466',
        scale: 1.25,
      });
      pushVfx(state, {
        kind: 'popup',
        x: contactX,
        z: defender.z,
        yOffset: contactY + 0.34,
        age: 0,
        maxAge: 0.95,
        color: '#FFD466',
        text: 'JUST BLOCK!',
        subtext: 'COUNTER READY',
      });
      if (defender.corner === 'chung') {
        state.lastChungBlockEvent = {
          id: state.nextId++,
          zone: defender.activeBlockZone,
          outcome: 'just-block',
          attackId: spec.id,
        };
        recordTimelineEvent(state, {
          corner: 'chung',
          type: 'just-block',
          moveId: `block-${defender.activeBlockZone}`,
          blockZone: defender.activeBlockZone,
          label: {
            zh: `完美格挡！(${defender.activeBlockZone.toUpperCase()})`,
            en: `JUST BLOCK! (${defender.activeBlockZone.toUpperCase()})`,
            ko: `저스트 블록! (${defender.activeBlockZone.toUpperCase()})`,
          },
        });
      }
      return event;
    } else if (blocked) {
      state.pendingAudio.push({
        kind: 'block-parry',
        blockZone: defender.activeBlockZone,
        perfectBlock: false,
      });
      if (defender.corner === 'chung') {
        state.lastChungBlockEvent = {
          id: state.nextId++,
          zone: defender.activeBlockZone,
          outcome: 'block-success',
          attackId: spec.id,
        };
        recordTimelineEvent(state, {
          corner: 'chung',
          type: 'block-success',
          moveId: `block-${defender.activeBlockZone}`,
          blockZone: defender.activeBlockZone,
          label: {
            zh: `格挡成功 (${defender.activeBlockZone.toUpperCase()})`,
            en: `Clean Block (${defender.activeBlockZone.toUpperCase()})`,
            ko: `막기 성공 (${defender.activeBlockZone.toUpperCase()})`,
          },
        });
      }
    } else if (wrongZoneBlock && defender.corner === 'chung') {
      state.lastChungBlockEvent = {
        id: state.nextId++,
        zone: defender.activeBlockZone,
        outcome: 'wrong-zone',
        attackId: spec.id,
      };
      recordTimelineEvent(state, {
        corner: 'chung',
        type: 'block-wrong-zone',
        moveId: `block-${defender.activeBlockZone}`,
        blockZone: defender.activeBlockZone,
        label: {
          zh: `格挡分区错误 (需 ${spec.blockZoneRequired.toUpperCase()})`,
          en: `Wrong Block Zone (needed ${spec.blockZoneRequired.toUpperCase()})`,
          ko: `막기 구역 오류 (${spec.blockZoneRequired.toUpperCase()} 필요)`,
        },
      });
    }
  }

  defender.hitFlashTimer = 0.26;
  defender.hitFlashZone = spec.target;

  if (scored) {
    state.hitStopTimer = spec.isTurning ? 0.08 : spec.points >= 3 ? 0.065 : 0.045;
    state.screenShake = spec.isTurning ? 1.15 : spec.points >= 3 ? 0.8 : 0.48;
    defender.hitstun = Math.max(defender.hitstun, spec.hitstun);
    defender.vx = attacker.facing * (spec.pushback * 2.9);
    defender.action = null;

    if (state.mode === 'match') {
      state.matchState = rules.recordScore(
        state.matchState,
        attacker.corner,
        spec.wtScoreId,
        `${spec.romanization} (+${spec.points})`
      );
    } else if (attacker.corner === 'chung') {
      state.trainingHits += 1;
      state.trainingBestPower = Math.max(state.trainingBestPower, power);
    }

    if (attacker.corner === 'chung') {
      state.chungTotalScored += spec.points;
      if (spec.isTurning) state.chungSpinningLanded += 1;
      state.lastChungScoredTech = {
        id: state.nextId++,
        attackId: spec.id,
        techniqueId: spec.wtScoreId,
      };

      recordTimelineEvent(state, {
        corner: 'chung',
        type: act.isCounter ? 'counter-timing' : 'pss-hit',
        moveId: spec.id,
        points: spec.points,
        label: {
          zh: `+${spec.points} ${spec.shortName.zh}${act.isCounter ? ' (迎击!)' : ''}`,
          en: `+${spec.points} ${spec.shortName.en}${act.isCounter ? ' (COUNTER!)' : ''}`,
          ko: `+${spec.points} ${spec.shortName.ko}${act.isCounter ? ' (카운터!)' : ''}`,
        },
      });
    }

    const cornerHex = attacker.corner === 'chung' ? '#38BDF8' : '#FF5A67';
    const goldOrCorner = spec.points >= 4 || act.fromJustBlock ? '#F0B93A' : cornerHex;

    pushVfx(state, {
      kind: 'pss-ring',
      x: contactX,
      z: defender.z,
      yOffset: contactY,
      age: 0,
      maxAge: 0.42,
      color: goldOrCorner,
      scale: spec.points >= 4 ? 1.35 : 1.0,
    });
    pushVfx(state, {
      kind: 'spark',
      x: contactX,
      z: defender.z,
      yOffset: contactY,
      age: 0,
      maxAge: 0.28,
      color: '#FEF08A',
      scale: spec.points >= 4 ? 1.3 : 0.95,
      angle: Math.random() * Math.PI,
    });
    pushVfx(state, {
      kind: 'popup',
      x: contactX,
      z: defender.z,
      yOffset: contactY + 0.3,
      age: 0,
      maxAge: 0.95,
      color: goldOrCorner,
      text:
        spec.points === 5
          ? '+5 HEAD SPIN!'
          : spec.points === 4
            ? '+4 SPIN!'
            : spec.points === 3
              ? '+3 HEAD!'
              : `+${spec.points}`,
      subtext: act.fromJustBlock
        ? 'JUST-BLOCK COUNTER!'
        : act.fromFeintBait
          ? 'FEINT COUNTER!'
          : act.isCounter
            ? 'TIMING COUNTER'
            : spec.shortName.en.toUpperCase(),
    });

    state.pendingAudio.push({ kind: 'hogu-thud' });
    state.pendingAudio.push({ kind: 'pss-score', points: spec.points });

    if (
      state.mode === 'match' &&
      spec.isTurning &&
      power >= 86 &&
      defender.stamina < 24
    ) {
      defender.knockdown = 0.85;
      awardGamJeomWithCallout(
        state,
        defender.corner,
        'falling-down',
        'Knockdown fall after heavy counter',
        rules
      );
    }
  } else {
    defender.vx = attacker.facing * (spec.pushback * 1.05);
    if (!blocked) defender.hitstun = Math.max(defender.hitstun, 0.08);

    pushVfx(state, {
      kind: 'spark',
      x: contactX,
      z: defender.z,
      yOffset: contactY,
      age: 0,
      maxAge: 0.2,
      color: '#94A3B8',
      scale: 0.65,
      angle: Math.random() * Math.PI,
    });
    pushVfx(state, {
      kind: 'popup',
      x: contactX,
      z: defender.z,
      yOffset: contactY + 0.26,
      age: 0,
      maxAge: 0.78,
      color: '#CBD5E1',
      text: blocked ? 'BLOCKED' : 'BELOW PSS',
      subtext: `${power}/${threshold}`,
    });

    state.pendingAudio.push({ kind: 'hogu-thud' });

    if (
      state.mode === 'match' &&
      attacker.corner === 'chung' &&
      state.matchState.ivrRemaining.chung > 0 &&
      (spec.target === 'head' || spec.isTurning) &&
      power >= threshold - 12
    ) {
      const willOverturn = power >= threshold - 6 || Math.random() < 0.62;
      const clip = state.replayFrames.slice(-36);
      state.reviewableIncident = {
        id: state.nextId++,
        kind: spec.target === 'head' ? 'head-kick-review' : 'turning-bonus-review',
        simTime: state.simTime,
        roundNumber: activeRound.roundNumber,
        roundClock: activeRound.timeRemainingSec,
        challengerBenefitCorner: 'chung',
        summary: {
          zh: `争议 ${spec.name.zh} (${power}/${threshold} PSS)`,
          en: `Close ${spec.romanization} (${power}/${threshold} PSS)`,
          ko: `근접 ${spec.hangul} (${power}/${threshold} PSS)`,
        },
        technicalClaim: {
          zh: `申诉确认${spec.target === 'head' ? '电子护头' : '转身电子护具'}有效击中 (${spec.points}分)`,
          en: `Claiming clean ${spec.target === 'head' ? 'Headgear' : 'Turning Hogu'} contact (${spec.points} pts)`,
          ko: `${spec.target === 'head' ? '헤드기어' : '회전 호구'} 유효 타격 확인 요청 (${spec.points}점)`,
        },
        willOverturn,
        verdictDetail: willOverturn
          ? {
              zh: `3D慢镜确认脚背清晰擦中电子感应区，改判青方得 +${spec.points} 分并保留申诉卡！`,
              en: `Slow-motion 3D angle confirms valid sensor contact. +${spec.points} pts awarded to Chung; IVR card retained!`,
              ko: `3D 슬로모션 판독 결과 유효 타격 확인. 청 +${spec.points}점 인정 및 IVR 카드 유지!`,
            }
          : {
              zh: `慢镜确认格挡护臂吸收了冲击未达门槛，维持原判并扣除申诉卡。`,
              en: `Replay confirms guard absorbed force below PSS threshold. Original non-score stands; IVR card forfeited.`,
              ko: `판독 결과 가드에 막혀 PSS 기준 미달. 원심 유지 및 IVR 카드 회수.`,
            },
        pointsToAward: {
          corner: 'chung',
          techniqueId: spec.wtScoreId,
          points: spec.points,
        },
        frames: clip.length > 0 ? clip : [buildCurrentFrame3D(state)],
        telemetry: {
          sensorPeak: willOverturn ? Math.max(threshold, power + 4) : power,
          sensorThreshold: threshold,
          footLineDistanceCm: Math.round(
            (OCTAGON_BOUNDARY_RADIUS - computeOctagonDistance(attacker.x, attacker.z)) * 100
          ),
          contactConfirmed: willOverturn,
          turningAngleDeg: spec.isTurning ? (willOverturn ? 192 : 148) : undefined,
        },
      };
    }
  }

  return event;
}

function enforceWtRefereeRules(
  state: SparringSimulationState,
  _dt: number,
  rules: KyorugiRulesBridge
) {
  for (const f of [state.chung, state.hong]) {
    const bDist = computeOctagonDistance(f.x, f.z);
    if (bDist >= OUT_OF_BOUNDS_LIMIT) {
      const overshootCm = Math.round((OCTAGON_BOUNDARY_RADIUS - bDist) * 100);
      if (f.corner === 'chung' && state.matchState.ivrRemaining.chung > 0) {
        const willOverturn = Math.abs(overshootCm) <= 12 && Math.random() < 0.55;
        state.reviewableIncident = {
          id: state.nextId++,
          kind: 'boundary-line-review',
          simTime: state.simTime,
          roundNumber: state.matchState.currentRound,
          roundClock: getActiveRound(state.matchState).timeRemainingSec,
          challengerBenefitCorner: 'chung',
          summary: {
            zh: '出界红线踩线复核',
            en: 'Boundary Line Crossing Review',
            ko: '경기장 경계선 이탈 판독',
          },
          technicalClaim: {
            zh: '青方教练申诉：后脚跟仍留在8m×8m边界线内',
            en: 'Chung coach appeals: rear heel remained touching red boundary line',
            ko: '청 코치 항의: 뒷발이 경계선에 걸쳐 있음',
          },
          willOverturn,
          verdictDetail: willOverturn
            ? {
                zh: '3D边界激光确认后脚未完全出线，撤销感点并保留申诉卡！',
                en: '3D laser line-check confirms heel touched line. Gam-jeom cancelled!',
                ko: '3D 라인 판독 결과 경계선 접촉 확인. 감점 취소!',
              }
            : {
                zh: '3D边界激光确认双脚已完全越过边界线，维持感点原判。',
                en: '3D laser confirms both feet exited boundary. Gam-jeom upheld.',
                ko: '양발 완전 이탈 확인. 감점 원심 유지.',
              },
          reverseGamJeom: { penalizedCorner: 'chung' },
          frames:
            state.replayFrames.length > 0
              ? state.replayFrames.slice(-32)
              : [buildCurrentFrame3D(state)],
          telemetry: {
            sensorPeak: 0,
            sensorThreshold: state.pssThresholds.body,
            footLineDistanceCm: willOverturn ? 3 : Math.min(-4, overshootCm),
            contactConfirmed: false,
          },
        };
      }

      awardGamJeomWithCallout(
        state,
        f.corner,
        'boundary-out',
        'Crossed 8m × 8m Boundary Line',
        rules
      );
      resetFightersToMarks(state);
      return;
    }

    if (f.cutKickHoldTimer >= 3.15) {
      f.cutKickHoldTimer = 0;
      f.cutKickWarning = false;
      awardGamJeomWithCallout(
        state,
        f.corner,
        'lifting-leg-3s',
        'Cut-Kick / Leg-Check Hold > 3s',
        rules
      );
      return;
    }

    if (f.passivityTimer >= 6.5) {
      f.passivityTimer = 0;
      f.passivityWarning = false;
      awardGamJeomWithCallout(
        state,
        f.corner,
        'avoiding-combat',
        'Passivity / Avoiding Combat',
        rules
      );
      return;
    }
  }
}

function awardGamJeomWithCallout(
  state: SparringSimulationState,
  penalizedCorner: Corner,
  reason: GamJeomReason,
  label: string,
  rules: KyorugiRulesBridge
) {
  const prevStatus = state.matchState.status;
  state.matchState = rules.recordGamJeom(
    state.matchState,
    penalizedCorner,
    reason,
    label
  );

  const oppCorner: Corner = penalizedCorner === 'chung' ? 'hong' : 'chung';
  const targetF = penalizedCorner === 'chung' ? state.chung : state.hong;

  recordTimelineEvent(state, {
    corner: penalizedCorner,
    type: 'gam-jeom',
    points: 1,
    label: {
      zh: `感点 Gam-jeom (${penalizedCorner === 'chung' ? '青' : '红'})：${label}`,
      en: `Gam-jeom on ${penalizedCorner.toUpperCase()}: ${label}`,
      ko: `감점 (${penalizedCorner === 'chung' ? '청' : '홍'}): ${label}`,
    },
  });

  pushVfx(state, {
    kind: 'popup',
    x: targetF.x,
    z: targetF.z,
    yOffset: 1.75,
    age: 0,
    maxAge: 1.15,
    color: '#F59E0B',
    text: 'GAM-JEOM!',
    subtext: `+1 PT ${oppCorner.toUpperCase()}`,
  });

  state.pendingAudio.push({ kind: 'gamjeom', speakKorean: '감점' });
  state.kalYeoFreezeTimer = 0.85;

  if (!handleRoundOrMatchTransition(state, state.matchState.currentRound, prevStatus)) {
    setCallout(
      state,
      '감점!',
      `GAM-JEOM · ${penalizedCorner.toUpperCase()}`,
      `${label} (+1pt to ${oppCorner.toUpperCase()})`,
      'penalty',
      1.35,
      `感点判罚！对手得 +1 分`
    );
  }
}

function clampInsideTrainingMat(f: FighterState) {
  const limit = 3.68;
  const dist = computeOctagonDistance(f.x, f.z);
  if (dist > limit) {
    const scale = limit / dist;
    f.x *= scale;
    f.z *= scale;
    f.vx = 0;
    f.vz = 0;
  }
}

export function buildOnDemandIvrIncident(
  state: SparringSimulationState
): ReviewableIncident {
  if (state.reviewableIncident) return state.reviewableIncident;
  const activeRound = getActiveRound(state.matchState);
  const last = state.lastImpact;
  const clip =
    state.replayFrames.length > 0
      ? state.replayFrames.slice(-34)
      : [buildCurrentFrame3D(state)];

  if (last && last.attacker === 'chung' && !last.scored) {
    const spec = COMBAT_ATTACKS[last.attackId];
    const willOverturn = last.power >= last.threshold - 7;
    return {
      id: state.nextId++,
      kind: spec.target === 'head' ? 'head-kick-review' : 'turning-bonus-review',
      simTime: state.simTime,
      roundNumber: activeRound.roundNumber,
      roundClock: activeRound.timeRemainingSec,
      challengerBenefitCorner: 'chung',
      summary: {
        zh: `录像申诉：${spec.name.zh} 击中复核`,
        en: `Coach Appeal: ${spec.romanization} Contact Check`,
        ko: `비디오 판독: ${spec.hangul} 타격 확인`,
      },
      technicalClaim: {
        zh: `复核 ${spec.shortName.zh} (${last.power}/${last.threshold} PSS)`,
        en: `Reviewing ${spec.shortName.en} (${last.power}/${last.threshold} PSS)`,
        ko: `${spec.hangul} 확인 (${last.power}/${last.threshold} PSS)`,
      },
      willOverturn,
      verdictDetail: willOverturn
        ? {
            zh: `视频裁判团确认有效得分部位击中，改判青方 +${spec.points} 分并保留申诉卡！`,
            en: `Video jury confirms valid scoring contact. +${spec.points} pts awarded to Chung!`,
            ko: `비디오 판독단 유효 타격 확인. 청 +${spec.points}점 인정!`,
          }
        : {
            zh: `视频裁判团确认力度 (${last.power}) 未达奥运门槛 (${last.threshold})，申诉驳回。`,
            en: `Video jury confirms impact (${last.power}) below Olympic threshold (${last.threshold}).`,
            ko: `충격량(${last.power})이 기준(${last.threshold}) 미달로 기각.`,
          },
      pointsToAward: {
        corner: 'chung',
        techniqueId: spec.wtScoreId,
        points: spec.points,
      },
      frames: clip,
      telemetry: {
        sensorPeak: last.power,
        sensorThreshold: last.threshold,
        footLineDistanceCm: Math.round(
          (OCTAGON_BOUNDARY_RADIUS - computeOctagonDistance(state.chung.x, state.chung.z)) * 100
        ),
        contactConfirmed: willOverturn,
      },
    };
  }

  const hongDist = computeOctagonDistance(state.hong.x, state.hong.z);
  const hongCloseToLine = hongDist > 3.35;
  return {
    id: state.nextId++,
    kind: 'gamjeom-review',
    simTime: state.simTime,
    roundNumber: activeRound.roundNumber,
    roundClock: activeRound.timeRemainingSec,
    challengerBenefitCorner: 'chung',
    summary: {
      zh: '录像申诉：红方边界线踩线复核',
      en: 'Coach Appeal: Hong Boundary & Stalling Review',
      ko: '비디오 판독: 홍 경계선 이탈 확인',
    },
    technicalClaim: {
      zh: '请求视频复核红方在红区边缘是否出界犯规',
      en: 'Requesting Gam-jeom review on Hong footwork near boundary line',
      ko: '홍 선수의 빨간 경계선 이탈 여부 판독 요청',
    },
    willOverturn: hongCloseToLine,
    verdictDetail: hongCloseToLine
      ? {
          zh: '3D慢镜确认红方后撤踩出边界线，补判红方感点（青方 +1 分）！',
          en: '3D replay confirms Hong stepped out while evading. Gam-jeom awarded (+1pt Chung)!',
          ko: '3D 판독 결과 홍 이탈 확인. 감점 부여(청 +1점)!',
        }
      : {
          zh: '3D慢镜确认红方始终位于8m×8m八角台内，申诉驳回。',
          en: '3D replay confirms Hong remained cleanly inside the 8m×8m octagon.',
          ko: '홍 선수가 경기장 내에 머무름 확인. 항의 기각.',
        },
    frames: clip,
    telemetry: {
      sensorPeak: state.lastImpact?.power ?? 0,
      sensorThreshold: state.pssThresholds.body,
      footLineDistanceCm: Math.round((OCTAGON_BOUNDARY_RADIUS - hongDist) * 100),
      contactConfirmed: false,
    },
  };
}

/**
 * Packages a finished match into a complete 3D MatchReplayRecording with
 * automated TacticalAnalysisSummary for `useDojangStore.saveMatchReplay`.
 */
export function buildMatchReplayRecording(
  state: SparringSimulationState,
  opponentName: string,
  opponentTier: string
): MatchReplayRecording {
  const frames =
    state.replayFrames.length > 0
      ? state.replayFrames
      : [buildCurrentFrame3D(state)];
  const events = [...state.replayEvents];
  const analysis = analyzeMatchReplay(frames, events);
  const lastRound = getActiveRound(state.matchState);
  const totalChungScore = state.matchState.rounds.reduce(
    (s, r) => s + r.chung.score,
    0
  );
  const totalHongScore = state.matchState.rounds.reduce(
    (s, r) => s + r.hong.score,
    0
  );

  return {
    id: `replay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: {
      zh: `实战录像 · vs ${opponentName} (${state.matchState.roundsWon.chung}-${state.matchState.roundsWon.hong})`,
      en: `Match Replay · vs ${opponentName} (${state.matchState.roundsWon.chung}-${state.matchState.roundsWon.hong})`,
      ko: `경기 리플레이 · vs ${opponentName} (${state.matchState.roundsWon.chung}-${state.matchState.roundsWon.hong})`,
    },
    createdAt: new Date().toISOString(),
    weightClassId: state.weightClassId,
    opponentName,
    opponentTier,
    winner: state.matchState.winner,
    winReason: state.matchState.winReason ?? lastRound.winReason,
    finalScore: { chung: totalChungScore, hong: totalHongScore },
    roundsWon: { ...state.matchState.roundsWon },
    durationSec: Number(
      (frames[frames.length - 1]?.timeSec ?? state.simTime).toFixed(2)
    ),
    frames,
    events,
    analysis,
  };
}
