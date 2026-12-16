import type {
  Corner,
  GamJeomReason,
  IVRAppealRequest,
  IVRAppealResult,
  KyorugiTechniqueId,
  MatchState,
} from '../../types/taekwondo';
import type {
  AiArchetypeId,
  CombatAudioEvent,
  CombatVfx,
  FighterState,
  PlayerInputState,
  PssImpactEvent,
  RefereeCallout,
  ReplayFighterSnapshot,
  ReplayFrameSnapshot,
  ReviewableIncident,
  TrainingPartnerMode,
} from './combatTypes';
import {
  AI_ARCHETYPES,
  computeAiInput,
  createAiMemory,
  type AiBrainMemory,
} from './aiBrains';
import { computePssStrikePower, KYORUGI_TECHNIQUES } from './techniques';
import {
  advanceToNextRound as wtAdvanceToNextRound,
  createMatchState as wtCreateMatchState,
  recordGamJeom as wtRecordGamJeom,
  recordScoringTechnique as wtRecordScoringTechnique,
  resolveIVRAppeal as wtResolveIVRAppeal,
  startRound as wtStartRound,
  tickRoundClock as wtTickRoundClock,
} from '../rules/kyorugiRulesEngine';
import { computeOctagonDistance } from '../../components/kyorugi/fighterRenderer';

/**
 * Pure bridge interface to kukkiwon-data's `kyorugiRulesEngine.ts` so every scoring event,
 * Gam-jeom, 12-pt PTG, 5-Gam-jeom PUN, Best-of-3 round end, tiebreaker, and IVR resolution
 * uses `kyorugiRulesEngine.ts` as the single source of truth.
 */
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

/**
 * Default bridge bound directly to kukkiwon-data's pure WT Kyorugi Rules Engine
 * (`src/engine/rules/kyorugiRulesEngine.ts`) as the single source of truth.
 */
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
const MAX_REPLAY_FRAMES = 96; // ~4.8s rolling buffer at 20Hz

export interface SparringSimulationState {
  simTime: number;
  mode: 'match' | 'training';
  trainingPartnerMode: TrainingPartnerMode;
  aiArchetypeId: AiArchetypeId;
  weightClassId: string;
  pssThresholds: { body: number; head: number };
  matchState: MatchState;
  chung: FighterState;
  hong: FighterState;
  aiMemory: AiBrainMemory;
  vfx: CombatVfx[];
  nextId: number;
  hitStopTimer: number;
  screenShake: number;
  kalYeoFreezeTimer: number;
  betweenRoundsTimer: number;
  refereeCallout: RefereeCallout | null;
  lastImpact: PssImpactEvent | null;
  replayBuffer: ReplayFrameSnapshot[];
  replaySampleAccum: number;
  reviewableIncident: ReviewableIncident | null;
  /** Live stats for training & post-match highlights */
  trainingHits: number;
  trainingBestPower: number;
  chungSpinningLanded: number;
  chungTotalScored: number;
  /** Queued audio cues drained by the UI host loop */
  pendingAudio: CombatAudioEvent[];
  /** Callback tag when player lands a technique in training combo drills */
  lastChungScoredTech: { id: number; techniqueId: KyorugiTechniqueId } | null;
}

export function createInitialFighter(
  corner: Corner,
  beltColor: string
): FighterState {
  return {
    corner,
    x: corner === 'chung' ? -1.15 : 1.15,
    z: 0,
    vx: 0,
    vz: 0,
    facing: corner === 'chung' ? 1 : -1,
    stamina: 100,
    maxStamina: 100,
    guard: 'none',
    action: null,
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
    beltColor,
  };
}

export function createSparringSimulation(params: {
  mode: 'match' | 'training';
  aiArchetypeId: AiArchetypeId;
  weightClassId: string;
  roundDurationSec: number;
  pssThresholds: { body: number; head: number };
  playerBeltColor: string;
  rules: KyorugiRulesBridge;
  trainingPartnerMode?: TrainingPartnerMode;
}): SparringSimulationState {
  const {
    mode,
    aiArchetypeId,
    weightClassId,
    roundDurationSec,
    pssThresholds,
    playerBeltColor,
    rules,
    trainingPartnerMode = 'passive',
  } = params;

  const aiProfile = AI_ARCHETYPES[aiArchetypeId];
  let matchState = rules.createMatch({ weightClassId, roundDurationSec });
  matchState = rules.startRound(matchState);

  return {
    simTime: 0,
    mode,
    trainingPartnerMode,
    aiArchetypeId,
    weightClassId,
    pssThresholds,
    matchState,
    chung: createInitialFighter('chung', playerBeltColor),
    hong: createInitialFighter('hong', aiProfile.beltColor),
    aiMemory: createAiMemory(),
    vfx: [],
    nextId: 1,
    hitStopTimer: 0,
    screenShake: 0,
    kalYeoFreezeTimer: mode === 'match' ? 0.9 : 0,
    betweenRoundsTimer: 0,
    refereeCallout:
      mode === 'match'
        ? {
            korean: '시작!',
            roman: 'SI-JAK!',
            english: 'ROUND 1 · FIGHT!',
            tone: 'gold',
            timer: 1.25,
            duration: 1.25,
          }
        : {
            korean: '수련 시작!',
            roman: 'DOJO PSS LAB',
            english: 'FREE SPARRING TRAINING',
            tone: 'neutral',
            timer: 1.2,
            duration: 1.2,
          },
    lastImpact: null,
    replayBuffer: [],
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
  };
}

function resetFightersToMarks(state: SparringSimulationState) {
  const cb = state.chung.beltColor;
  const hb = state.hong.beltColor;
  state.chung = {
    ...createInitialFighter('chung', cb),
    stamina: Math.max(55, state.chung.stamina),
  };
  state.hong = {
    ...createInitialFighter('hong', hb),
    stamina: Math.max(55, state.hong.stamina),
  };
}

function snapshotFighter(f: FighterState): ReplayFighterSnapshot {
  return {
    x: f.x,
    z: f.z,
    facing: f.facing,
    guard: f.guard,
    techniqueId: f.action?.techniqueId ?? null,
    actionPhase: f.action?.phase ?? null,
    actionProgress: f.action
      ? Math.min(1, f.action.elapsed / Math.max(0.01, f.action.totalDuration))
      : 0,
    hitstun: f.hitstun,
    knockdown: f.knockdown,
    bouncePhase: f.bouncePhase,
    hitFlashTimer: f.hitFlashTimer,
    hitFlashZone: f.hitFlashZone,
  };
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
  duration = 1.25
) {
  state.refereeCallout = {
    korean,
    roman,
    english,
    tone,
    timer: duration,
    duration,
  };
}

export function getActiveRound(match: MatchState) {
  return (
    match.rounds[match.currentRound - 1] ??
    match.rounds[match.rounds.length - 1]
  );
}

/**
 * Advances the real-time 60fps sparring simulation by `rawDt` seconds.
 * Mutates `state` in place for zero GC stutter at 60fps.
 */
export function stepSparringSimulation(
  state: SparringSimulationState,
  playerInput: PlayerInputState,
  rawDt: number,
  rules: KyorugiRulesBridge
): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  state.simTime += dt;

  // Decay visual timers always
  state.screenShake = Math.max(0, state.screenShake - dt * 4.5);
  if (state.refereeCallout) {
    state.refereeCallout.timer -= dt;
    if (state.refereeCallout.timer <= 0) {
      state.refereeCallout = null;
    }
  }
  for (let i = state.vfx.length - 1; i >= 0; i--) {
    state.vfx[i].age += dt;
    if (state.vfx[i].age >= state.vfx[i].maxAge) {
      state.vfx.splice(i, 1);
    }
  }

  // Match finished: idle bounce only
  if (state.mode === 'match' && state.matchState.status === 'finished') {
    state.chung.bouncePhase += dt * 4.2;
    state.hong.bouncePhase += dt * 4.2;
    return;
  }

  // Between-rounds rest countdown
  if (state.mode === 'match' && state.matchState.status === 'between-rounds') {
    state.betweenRoundsTimer -= dt;
    state.chung.bouncePhase += dt * 5;
    state.hong.bouncePhase += dt * 5;
    if (state.betweenRoundsTimer <= 0) {
      startNextMatchRound(state, rules);
    }
    return;
  }

  // Hit-stop impact freeze frames (AAA fighting feel!)
  if (state.hitStopTimer > 0) {
    state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
    return;
  }

  // Referee Kal-yeo / Si-jak pause freeze
  if (state.kalYeoFreezeTimer > 0) {
    state.kalYeoFreezeTimer = Math.max(0, state.kalYeoFreezeTimer - dt);
    state.chung.bouncePhase += dt * 5.2;
    state.hong.bouncePhase += dt * 5.2;
    return;
  }

  // Advance official round clock in match mode
  if (state.mode === 'match') {
    const prevRoundNum = state.matchState.currentRound;
    const prevStatus = state.matchState.status;
    state.matchState = rules.tickRoundTimer(state.matchState, dt);
    if (handleRoundOrMatchTransition(state, prevRoundNum, prevStatus)) {
      return;
    }
  }

  // Compute AI input for Hong (Red)
  const aiProfile = AI_ARCHETYPES[state.aiArchetypeId];
  const aiInput = computeAiInput({
    ai: state.hong,
    opponent: state.chung,
    profile: aiProfile,
    memory: state.aiMemory,
    dt,
    boundaryRadius: OCTAGON_BOUNDARY_RADIUS,
    trainingMode: state.mode === 'training' ? state.trainingPartnerMode : undefined,
  });

  // Update both fighters' movement, stamina, actions, and guard
  updateFighter(state, state.chung, state.hong, playerInput, dt, 1.0);
  updateFighter(
    state,
    state.hong,
    state.chung,
    aiInput,
    dt,
    aiProfile.speedMultiplier
  );

  // Resolve fighter body collision (prevent overlap, track clinch timer)
  resolveSpacingAndClinch(state, dt);

  // Evaluate strike hitboxes during active windows
  const contactThisFrame =
    evaluateStrikeHit(state, state.chung, state.hong, rules) ||
    evaluateStrikeHit(state, state.hong, state.chung, rules);

  // Check if a strike ended the round (12-pt PTG) or match!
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

  // Live WT Referee Rule Enforcement (Boundary Out, Passivity, Cut-kick >3s)
  if (state.mode === 'match') {
    enforceWtRefereeRules(state, dt, rules);
  } else {
    // Training mode: keep inside octagon softly
    clampInsideTrainingMat(state.chung);
    clampInsideTrainingMat(state.hong);
  }

  // Record 20Hz rolling IVR replay ring buffer
  state.replaySampleAccum += dt;
  if (state.replaySampleAccum >= 0.05 || contactThisFrame) {
    state.replaySampleAccum = 0;
    const activeRound = getActiveRound(state.matchState);
    state.replayBuffer.push({
      simTime: state.simTime,
      roundClock: activeRound.timeRemainingSec,
      chung: snapshotFighter(state.chung),
      hong: snapshotFighter(state.hong),
      contactEvent: contactThisFrame
        ? {
            attacker: contactThisFrame.attacker,
            techniqueId: contactThisFrame.techniqueId,
            power: contactThisFrame.power,
            threshold: contactThisFrame.threshold,
            scored: contactThisFrame.scored,
            targetZone: contactThisFrame.targetZone,
            x: contactThisFrame.contactX,
            yOffset: contactThisFrame.contactY,
          }
        : undefined,
      boundaryDistChung: computeOctagonDistance(state.chung.x, state.chung.z),
      boundaryDistHong: computeOctagonDistance(state.hong.x, state.hong.z),
    });
    if (state.replayBuffer.length > MAX_REPLAY_FRAMES) {
      state.replayBuffer.shift();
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
  state.kalYeoFreezeTimer = 0.9;
  state.betweenRoundsTimer = 0;
  setCallout(
    state,
    '시작!',
    `SI-JAK! · ROUND ${state.matchState.currentRound}`,
    'FIGHT!',
    'gold',
    1.25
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
    setCallout(
      state,
      won ? '청 승!' : '홍 승!',
      won ? 'CHUNG SEUNG!' : 'HONG SEUNG!',
      `${state.matchState.winReason ?? 'PTF'} · MATCH COMPLETE`,
      won ? 'chung' : 'hong',
      2.4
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
          : endedRound?.winReason === 'TIEBREAKER'
            ? endedRound.tiebreakerReason ?? 'WT TIEBREAKER WIN'
            : 'ROUND WON ON POINTS',
      rWinner === 'chung' ? 'chung' : 'hong',
      2.2
    );
    state.pendingAudio.push({ kind: 'whistle', speakKorean: '그만' });
    return true;
  }
  return false;
}

function updateFighter(
  state: SparringSimulationState,
  fighter: FighterState,
  opponent: FighterState,
  input: PlayerInputState,
  dt: number,
  speedMult: number
) {
  fighter.bouncePhase += dt * (fighter.action ? 2.5 : 8.4);
  fighter.hitFlashTimer = Math.max(0, fighter.hitFlashTimer - dt);
  if (fighter.hitFlashTimer <= 0) fighter.hitFlashZone = null;
  fighter.dashCooldown = Math.max(0, fighter.dashCooldown - dt);
  fighter.dashTimer = Math.max(0, fighter.dashTimer - dt);

  // Decay cut-kick hold timer naturally when not actively throwing cut-kicks
  if (fighter.action?.techniqueId !== 'cut-kick') {
    fighter.cutKickHoldTimer = Math.max(0, fighter.cutKickHoldTimer - dt * 0.62);
  }
  fighter.cutKickWarning = fighter.cutKickHoldTimer >= 2.05;

  // Knockdown state
  if (fighter.knockdown > 0) {
    fighter.knockdown = Math.max(0, fighter.knockdown - dt);
    fighter.vx *= Math.pow(0.06, dt);
    fighter.vz *= Math.pow(0.06, dt);
    fighter.x += fighter.vx * dt;
    fighter.z += fighter.vz * dt;
    fighter.guard = 'none';
    fighter.action = null;
    return;
  }

  // Hitstun state
  if (fighter.hitstun > 0) {
    fighter.hitstun = Math.max(0, fighter.hitstun - dt);
    fighter.vx *= Math.pow(0.08, dt);
    fighter.vz *= Math.pow(0.08, dt);
    fighter.x += fighter.vx * dt;
    fighter.z += fighter.vz * dt;
    fighter.guard = 'none';
    return;
  }

  // Always face opponent when neutral
  if (!fighter.action) {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  // Explosive Dash / Clinch-Break (`Space`) — can dash-cancel late recovery too!
  if (
    input.dash &&
    fighter.dashCooldown <= 0 &&
    fighter.stamina >= 12 &&
    (!fighter.action || fighter.action.phase === 'recovery')
  ) {
    fighter.action = null;
    fighter.guard = 'none';
    fighter.stamina = Math.max(0, fighter.stamina - 12);
    fighter.dashTimer = 0.17;
    fighter.dashCooldown = 0.85;

    let dashDir = 0;
    if (input.moveLeft) dashDir = -1;
    else if (input.moveRight) dashDir = 1;
    else if (fighter.clinchTimer > 0.25) {
      // Clinch break hops briskly backward to reset kicking range
      dashDir = -fighter.facing;
    } else {
      // Quick forward burst step-in
      dashDir = fighter.facing;
    }

    fighter.vx = dashDir * 6.4 * speedMult;
    fighter.passivityTimer = Math.max(0, fighter.passivityTimer - 1.5);
    pushVfx(state, {
      kind: 'dust',
      x: fighter.x,
      z: fighter.z,
      yOffset: 0.05,
      age: 0,
      maxAge: 0.34,
      color: 'rgba(226, 232, 240, 0.7)',
    });
    state.pendingAudio.push({ kind: 'whoosh' });
  }

  // Active technique timeline advancement
  if (fighter.action) {
    const spec = KYORUGI_TECHNIQUES[fighter.action.techniqueId];
    fighter.action.elapsed += dt;
    fighter.guard = 'none';

    const windupEnd = spec.windup;
    const activeEnd = spec.windup + spec.active;
    if (fighter.action.elapsed < windupEnd) {
      fighter.action.phase = 'windup';
      fighter.vx = fighter.facing * spec.lungeSpeed * 0.65;
    } else if (fighter.action.elapsed < activeEnd) {
      fighter.action.phase = 'active';
      fighter.vx = fighter.facing * spec.lungeSpeed * 0.28;
    } else if (fighter.action.elapsed < fighter.action.totalDuration) {
      if (fighter.action.phase === 'active' && !fighter.action.hasLanded) {
        // Check rare exhausted whiff fall on high-risk spinning/head kicks
        if (
          state.mode === 'match' &&
          spec.fallRisk > 0.14 &&
          fighter.stamina < 13 &&
          Math.random() < spec.fallRisk * 0.65
        ) {
          fighter.knockdown = 0.9;
          fighter.action = null;
          fighter.vx = fighter.facing * 0.6;
          pushVfx(state, {
            kind: 'dust',
            x: fighter.x,
            z: fighter.z,
            yOffset: 0.05,
            age: 0,
            maxAge: 0.45,
            color: 'rgba(248, 250, 252, 0.85)',
          });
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

  // Trigger new queued technique
  if (input.queuedTechnique) {
    const spec = KYORUGI_TECHNIQUES[input.queuedTechnique];
    if (fighter.stamina >= spec.staminaCost) {
      fighter.stamina = Math.max(0, fighter.stamina - spec.staminaCost);
      fighter.guard = 'none';
      fighter.facing = opponent.x >= fighter.x ? 1 : -1;
      fighter.passivityTimer = 0;
      fighter.passivityWarning = false;

      if (input.queuedTechnique === 'cut-kick') {
        fighter.cutKickHoldTimer += 1.45;
      }

      const oppVulnerable =
        opponent.action !== null &&
        (opponent.action.phase === 'windup' || opponent.action.phase === 'recovery');

      fighter.action = {
        techniqueId: input.queuedTechnique,
        phase: 'windup',
        elapsed: 0,
        totalDuration: spec.windup + spec.active + spec.recovery,
        hasEvaluatedHit: false,
        hasLanded: false,
        isCounter: oppVulnerable,
      };

      state.pendingAudio.push({
        kind: spec.isTurning ? 'kihap' : 'whoosh',
      });
      return;
    }
  }

  // Guard state (`S`) — smartly checks High if opponent throws a head kick, Body otherwise
  if (input.guard && fighter.dashTimer <= 0) {
    const oppSpec = opponent.action
      ? KYORUGI_TECHNIQUES[opponent.action.techniqueId]
      : null;
    fighter.guard = oppSpec?.target === 'head' ? 'high' : 'body';
    fighter.vx *= Math.pow(0.04, dt);
    fighter.vz *= Math.pow(0.04, dt);
    fighter.stamina = Math.min(fighter.maxStamina, fighter.stamina + dt * 7);
    fighter.passivityTimer += dt * 0.7;
  } else {
    fighter.guard = 'none';

    if (fighter.dashTimer <= 0) {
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
      const moveSpeed = (advancing ? 2.85 : 2.35) * speedMult;
      const targetVx = mx * moveSpeed;
      const targetVz = mz * 1.85 * speedMult;

      const accel = Math.min(1, dt * 16);
      fighter.vx += (targetVx - fighter.vx) * accel;
      fighter.vz += (targetVz - fighter.vz) * accel;

      // Advancing reduces passivity timer; backing up or stalling increases it
      if (advancing) {
        fighter.passivityTimer = Math.max(0, fighter.passivityTimer - dt * 0.85);
      } else {
        fighter.passivityTimer += dt * (mx * fighter.facing < -0.1 ? 1.15 : 0.85);
      }
    } else {
      fighter.vx *= Math.pow(0.25, dt);
    }

    // Natural stamina recovery
    fighter.stamina = Math.min(fighter.maxStamina, fighter.stamina + dt * 15.5);
  }

  fighter.passivityWarning = fighter.passivityTimer >= 4.2;

  fighter.x += fighter.vx * dt;
  fighter.z = Math.max(-1.8, Math.min(1.8, fighter.z + fighter.vz * dt));
}

function resolveSpacingAndClinch(state: SparringSimulationState, dt: number) {
  const dx = state.hong.x - state.chung.x;
  const dz = state.hong.z - state.chung.z;
  const dist = Math.hypot(dx, dz);
  const minSep = 0.56;

  if (dist < minSep) {
    const nx = dist > 0.001 ? dx / dist : 1;
    const overlap = (minSep - dist) * 0.5;
    state.chung.x -= nx * overlap;
    state.hong.x += nx * overlap;
    state.chung.clinchTimer += dt;
    state.hong.clinchTimer += dt;

    // Referee breaks prolonged clinch (>2.5s) cleanly with KAL-YEO!
    if (state.mode === 'match' && state.chung.clinchTimer > 2.5) {
      state.chung.clinchTimer = 0;
      state.hong.clinchTimer = 0;
      const midX = (state.chung.x + state.hong.x) * 0.5;
      state.chung.x = Math.max(-3.1, midX - 0.95);
      state.hong.x = Math.min(3.1, midX + 0.95);
      state.chung.action = null;
      state.hong.action = null;
      state.kalYeoFreezeTimer = 0.65;
      setCallout(state, '갈려!', 'KAL-YEO!', 'CLINCH BREAK · RESET', 'neutral', 0.9);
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
  if (!act || act.phase !== 'active' || act.hasEvaluatedHit) return null;
  if (defender.knockdown > 0) return null;

  const spec = KYORUGI_TECHNIQUES[act.techniqueId];
  const dx = defender.x - attacker.x;
  const dz = defender.z - attacker.z;
  const inFront = dx * attacker.facing > -0.15;
  const dist = Math.hypot(dx, dz);

  if (!inFront || dist > spec.range || Math.abs(dz) > 0.82) {
    return null;
  }

  act.hasEvaluatedHit = true;
  act.hasLanded = true;

  const closingSpeed = (attacker.vx - defender.vx) * attacker.facing;
  const jitter = (Math.random() - 0.5) * 7;
  const { power, sweetSpotRatio, blocked } = computePssStrikePower({
    spec,
    distance: dist,
    closingSpeed,
    isCounter: act.isCounter,
    attackerStamina: attacker.stamina,
    defenderGuard: defender.guard,
    deterministicJitter: jitter,
  });

  const threshold =
    spec.target === 'head'
      ? state.pssThresholds.head
      : spec.id === 'punch'
        ? Math.min(state.pssThresholds.body - 8, 52)
        : state.pssThresholds.body;
  const scored = power >= threshold;
  const activeRound = getActiveRound(state.matchState);
  const contactX = defender.x - attacker.facing * 0.14;
  const contactY = spec.target === 'head' ? 1.54 : 1.12;

  const event: PssImpactEvent = {
    id: state.nextId++,
    timestamp: state.simTime,
    roundNumber: activeRound.roundNumber,
    roundClockRemaining: activeRound.timeRemainingSec,
    attacker: attacker.corner,
    defender: defender.corner,
    techniqueId: spec.id,
    targetZone: spec.target,
    power,
    threshold,
    scored,
    pointsAwarded: scored ? spec.points : 0,
    isCounter: act.isCounter,
    isTurning: spec.isTurning,
    blocked,
    contactX,
    contactY,
    sweetSpotRatio,
  };

  state.lastImpact = event;
  defender.hitFlashTimer = 0.24;
  defender.hitFlashZone = spec.target;

  if (scored) {
    // Official Olympic PSS Scoring Impact!
    state.hitStopTimer = spec.isTurning ? 0.085 : spec.points >= 3 ? 0.068 : 0.048;
    state.screenShake = spec.isTurning ? 1.2 : spec.points >= 3 ? 0.85 : 0.5;
    defender.hitstun = Math.max(defender.hitstun, spec.hitstun);
    defender.vx = attacker.facing * (spec.pushback * 3.1);
    defender.action = null;

    if (state.mode === 'match') {
      state.matchState = rules.recordScore(
        state.matchState,
        attacker.corner,
        spec.id,
        `${spec.romanization} (${spec.points}pt)`
      );
    } else if (attacker.corner === 'chung') {
      state.trainingHits += 1;
      state.trainingBestPower = Math.max(state.trainingBestPower, power);
    }

    if (attacker.corner === 'chung') {
      state.chungTotalScored += spec.points;
      if (spec.isTurning) state.chungSpinningLanded += 1;
      state.lastChungScoredTech = { id: state.nextId++, techniqueId: spec.id };
    }

    // Spectacular VFX: PSS Ring + Sparks + Floating Score Popup
    const cornerHex = attacker.corner === 'chung' ? '#38BDF8' : '#FF5A67';
    const goldOrCorner = spec.points >= 4 ? '#F0B93A' : cornerHex;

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
      subtext: act.isCounter ? 'COUNTER · PSS HIT' : spec.shortLabel.toUpperCase(),
    });

    state.pendingAudio.push({ kind: 'hogu-thud' });
    state.pendingAudio.push({ kind: 'pss-score', points: spec.points });

    // Heavy counter knockdown check (power >= 86 + low defender stamina)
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
    // Contact registered below calibrated Olympic PSS threshold
    defender.vx = attacker.facing * (spec.pushback * 1.15);
    if (!blocked) {
      defender.hitstun = Math.max(defender.hitstun, 0.08);
    }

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

    // Flag exciting IVR Reviewable Close Call on near-threshold Head Kick or Turning Kick!
    if (
      state.mode === 'match' &&
      attacker.corner === 'chung' &&
      state.matchState.ivrRemaining.chung > 0 &&
      (spec.target === 'head' || spec.isTurning) &&
      power >= threshold - 12
    ) {
      const willOverturn = power >= threshold - 6 || Math.random() < 0.62;
      const clip = state.replayBuffer.slice(-32);
      state.reviewableIncident = {
        id: state.nextId++,
        kind: spec.target === 'head' ? 'head-kick-review' : 'turning-bonus-review',
        simTime: state.simTime,
        roundNumber: activeRound.roundNumber,
        roundClock: activeRound.timeRemainingSec,
        challengerBenefitCorner: 'chung',
        summary: `Close ${spec.romanization} (${power}/${threshold} PSS)`,
        technicalClaim:
          spec.target === 'head'
            ? `Headgear contact grazed sensor (${spec.points} pts claimed)`
            : `Full turning hip rotation & Hogu impact (${spec.points} pts claimed)`,
        willOverturn,
        verdictDetail: willOverturn
          ? `Slow-motion angle confirms clean valid foot contact on ${
              spec.target === 'head' ? 'Headgear' : 'Hogu'
            } sensor. +${spec.points} pts awarded to Chung!`
          : `Slow-motion confirms forearm guard absorbed the strike below valid PSS contact standard. Original non-score stands.`,
        pointsToAward: {
          corner: 'chung',
          techniqueId: spec.id,
          points: spec.points,
        },
        frames: clip.length > 0 ? clip : [buildCurrentFrameSnapshot(state)],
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
  const fighters: FighterState[] = [state.chung, state.hong];

  for (const f of fighters) {
    // 1. Boundary Line Violation (> 8m × 8m octagonal outer boundary)
    const bDist = computeOctagonDistance(f.x, f.z);
    if (bDist >= OUT_OF_BOUNDS_LIMIT) {
      const overshootCm = Math.round((OCTAGON_BOUNDARY_RADIUS - bDist) * 100);
      // Capture boundary IVR opportunity if Chung gets penalized on a close foot-line step
      if (f.corner === 'chung' && state.matchState.ivrRemaining.chung > 0) {
        const willOverturn = Math.abs(overshootCm) <= 12 && Math.random() < 0.55;
        state.reviewableIncident = {
          id: state.nextId++,
          kind: 'boundary-line-review',
          simTime: state.simTime,
          roundNumber: state.matchState.currentRound,
          roundClock: getActiveRound(state.matchState).timeRemainingSec,
          challengerBenefitCorner: 'chung',
          summary: 'Boundary Line Crossing Review (Out of Bounds)',
          technicalClaim: 'Chung coach appeals: rear heel remained touching red boundary line',
          willOverturn,
          verdictDetail: willOverturn
            ? 'Laser line-check shows trailing foot remained on boundary line before Kal-yeo. Gam-jeom cancelled!'
            : 'Laser line-check confirms both feet fully crossed the 8m × 8m boundary line. Gam-jeom upheld.',
          reverseGamJeom: { penalizedCorner: 'chung' },
          frames:
            state.replayBuffer.length > 0
              ? state.replayBuffer.slice(-30)
              : [buildCurrentFrameSnapshot(state)],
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

    // 2. Cut-Kick Leg-Check / Lifting Leg > 3 seconds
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

    // 3. Passivity / Avoiding Combat (> 6.5s)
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

  pushVfx(state, {
    kind: 'popup',
    x: targetF.x,
    z: targetF.z,
    yOffset: 1.75,
    age: 0,
    maxAge: 1.15,
    color: '#F59E0B',
    text: 'GAM-JEOM!',
    subtext: `+1 PT ${oppCorner.toUpperCase()} · ${label.toUpperCase()}`,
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
      1.35
    );
  }
}

function clampInsideTrainingMat(f: FighterState) {
  const limit = 3.72;
  const dist = computeOctagonDistance(f.x, f.z);
  if (dist > limit) {
    const scale = limit / dist;
    f.x *= scale;
    f.z *= scale;
    f.vx = 0;
    f.vz = 0;
  }
}

export function buildCurrentFrameSnapshot(
  state: SparringSimulationState
): ReplayFrameSnapshot {
  return {
    simTime: state.simTime,
    roundClock: getActiveRound(state.matchState).timeRemainingSec,
    chung: snapshotFighter(state.chung),
    hong: snapshotFighter(state.hong),
    boundaryDistChung: computeOctagonDistance(state.chung.x, state.chung.z),
    boundaryDistHong: computeOctagonDistance(state.hong.x, state.hong.z),
  };
}

/**
 * Builds an on-demand IVR reviewable incident if the player clicks their IVR Card
 * even without a pre-flagged borderline event (reviews the most recent exchange!).
 */
export function buildOnDemandIvrIncident(
  state: SparringSimulationState
): ReviewableIncident {
  if (state.reviewableIncident) {
    return state.reviewableIncident;
  }
  const activeRound = getActiveRound(state.matchState);
  const last = state.lastImpact;
  const clip =
    state.replayBuffer.length > 0
      ? state.replayBuffer.slice(-30)
      : [buildCurrentFrameSnapshot(state)];

  if (last && last.attacker === 'chung' && !last.scored) {
    const spec = KYORUGI_TECHNIQUES[last.techniqueId];
    const willOverturn = last.power >= last.threshold - 7;
    return {
      id: state.nextId++,
      kind: spec.target === 'head' ? 'head-kick-review' : 'turning-bonus-review',
      simTime: state.simTime,
      roundNumber: activeRound.roundNumber,
      roundClock: activeRound.timeRemainingSec,
      challengerBenefitCorner: 'chung',
      summary: `Coach Appeal: ${spec.romanization} Contact Check`,
      technicalClaim: `Reviewing ${spec.shortLabel} (${last.power}/${last.threshold} PSS)`,
      willOverturn,
      verdictDetail: willOverturn
        ? `Video jury confirmed clean scoring contact on ${spec.target === 'head' ? 'headgear' : 'Hogu'}. +${spec.points} pts awarded to Chung!`
        : `Video jury confirmed strike impact (${last.power}) did not meet Olympic threshold (${last.threshold}).`,
      pointsToAward: {
        corner: 'chung',
        techniqueId: spec.id,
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

  // Fallback: review opponent's recent boundary foot position / possible Gam-jeom
  const hongDist = computeOctagonDistance(state.hong.x, state.hong.z);
  const hongCloseToLine = hongDist > 3.35;
  return {
    id: state.nextId++,
    kind: 'gamjeom-review',
    simTime: state.simTime,
    roundNumber: activeRound.roundNumber,
    roundClock: activeRound.timeRemainingSec,
    challengerBenefitCorner: 'chung',
    summary: 'Coach Appeal: Hong Boundary & Stalling Review',
    technicalClaim: 'Requesting Gam-jeom review on Hong footwork near red warning zone',
    willOverturn: hongCloseToLine,
    verdictDetail: hongCloseToLine
      ? 'Slow-motion replay confirms Hong stepped over the red boundary while evading. Gam-jeom awarded (+1pt Chung)!'
      : 'Replay confirms Hong remained cleanly inside the 8m × 8m octagon boundary. Appeal rejected.',
    frames: clip,
    telemetry: {
      sensorPeak: state.lastImpact?.power ?? 0,
      sensorThreshold: state.pssThresholds.body,
      footLineDistanceCm: Math.round((OCTAGON_BOUNDARY_RADIUS - hongDist) * 100),
      contactConfirmed: false,
    },
  };
}
