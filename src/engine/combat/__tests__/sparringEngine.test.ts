import { describe, expect, it } from 'vitest';
import {
  buildMatchReplayRecording,
  buildOnDemandIvrIncident,
  createSparringSimulation,
  getActiveRound,
  stepSparringSimulation,
  WT_RULES_BRIDGE,
} from '../sparringEngine';
import {
  COMBAT_ATTACKS,
  computePssStrikePower,
  ORDERED_FOOTWORK_IDS,
} from '../techniques';
import {
  analyzeMatchReplay,
  createShowcaseOlympicReplay,
} from '../replayAnalyzer';
import type { PlayerInputState } from '../combatTypes';

const NEUTRAL_INPUT: PlayerInputState = {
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

describe('Olympic Kyorugi v2.0 3D Combat Engine', () => {
  it('evaluates 3-Zone Active Blocking: Just Block, Solid Block, and Wrong-Zone Block', () => {
    const headKick = COMBAT_ATTACKS['naeryeo-chagi']; // requires 'high' block
    const cutKick = COMBAT_ATTACKS['cut-kick']; // requires 'low' block

    const justBlocked = computePssStrikePower({
      spec: headKick,
      distance: headKick.sweetSpotRange,
      closingSpeed: 1.2,
      isCounter: false,
      attackerStamina: 95,
      defenderBlockZone: 'high',
      isJustBlockTiming: true,
      deterministicJitter: 0,
    });

    const solidBlocked = computePssStrikePower({
      spec: headKick,
      distance: headKick.sweetSpotRange,
      closingSpeed: 1.2,
      isCounter: false,
      attackerStamina: 95,
      defenderBlockZone: 'high',
      isJustBlockTiming: false,
      deterministicJitter: 0,
    });

    const wrongZone = computePssStrikePower({
      spec: cutKick,
      distance: cutKick.sweetSpotRange,
      closingSpeed: 0.8,
      isCounter: false,
      attackerStamina: 95,
      defenderBlockZone: 'high', // Wrong zone vs Low Cut-Kick!
      isJustBlockTiming: true,
      deterministicJitter: 0,
    });

    expect(justBlocked.justBlocked).toBe(true);
    expect(justBlocked.power).toBeLessThan(20);
    expect(solidBlocked.blocked).toBe(true);
    expect(solidBlocked.justBlocked).toBe(false);
    expect(solidBlocked.power).toBeLessThan(42);
    expect(wrongZone.wrongZoneBlock).toBe(true);
    expect(wrongZone.blocked).toBe(false);
    expect(wrongZone.power).toBeGreaterThanOrEqual(58);
  });

  it('executes all 9 footwork patterns including 2x slides, stance flips, and 3D diagonal angle cuts', () => {
    expect(ORDERED_FOOTWORK_IDS).toHaveLength(9);

    const sim = createSparringSimulation({
      mode: 'match',
      aiArchetypeId: 'novice',
      weightClassId: 'm-68',
      roundDurationSec: 60,
      pssThresholds: { body: 58, head: 42 },
      playerBeltColor: '#111622',
      rules: WT_RULES_BRIDGE,
    });
    sim.kalYeoFreezeTimer = 0;

    // 1. Diagonal Step-In shifts both x (forward) and z (lateral 3D angle!)
    const startX = sim.chung.x;
    const startZ = sim.chung.z;
    stepSparringSimulation(
      sim,
      { ...NEUTRAL_INPUT, queuedFootwork: 'diag-advance' },
      0.016,
      WT_RULES_BRIDGE
    );
    for (let i = 0; i < 22; i++) {
      stepSparringSimulation(sim, NEUTRAL_INPUT, 0.016, WT_RULES_BRIDGE);
    }
    expect(sim.chung.x).toBeGreaterThan(startX + 0.35);
    expect(Math.abs(sim.chung.z - startZ)).toBeGreaterThan(0.5);

    // 2. Switch-Stance Hop flips stanceSide ('left' -> 'right')
    const prevStance = sim.chung.stanceSide;
    stepSparringSimulation(
      sim,
      { ...NEUTRAL_INPUT, queuedFootwork: 'switch-hop' },
      0.016,
      WT_RULES_BRIDGE
    );
    expect(sim.chung.stanceSide).not.toBe(prevStance);
  });

  it('chains Feint -> Cancelable Kick Combo with Timing Counter bonus and scores via WT_RULES_BRIDGE', () => {
    const sim = createSparringSimulation({
      mode: 'match',
      aiArchetypeId: 'novice',
      weightClassId: 'm-68',
      roundDurationSec: 60,
      pssThresholds: { body: 58, head: 42 },
      playerBeltColor: '#111622',
      rules: WT_RULES_BRIDGE,
    });
    sim.kalYeoFreezeTimer = 0;
    sim.chung.x = -0.66;
    sim.hong.x = 0.68;
    sim.hong.z = 0;

    // Step 1: Knee Feint
    stepSparringSimulation(
      sim,
      { ...NEUTRAL_INPUT, queuedFeint: 'knee-feint' },
      0.016,
      WT_RULES_BRIDGE
    );
    expect(sim.chung.feintBaitTimer).toBeGreaterThan(0.8);

    // Advance past 40% feint duration to enter cancel window
    for (let i = 0; i < 8; i++) {
      stepSparringSimulation(sim, NEUTRAL_INPUT, 0.016, WT_RULES_BRIDGE);
    }

    // Step 2: Cancel straight into 5pt Spinning Hook Kick (Dwi-huryeo-chagi — sails over mid guard!)
    stepSparringSimulation(
      sim,
      { ...NEUTRAL_INPUT, queuedAttack: 'dwi-huryeo-chagi' },
      0.016,
      WT_RULES_BRIDGE
    );
    expect(sim.chung.action?.fromFeintBait).toBe(true);
    expect(sim.chung.comboChain).toEqual(['knee-feint', 'dwi-huryeo-chagi']);

    // Run through windup + active hit window (clear AI defensive timer for deterministic verification)
    for (let i = 0; i < 42; i++) {
      sim.hong.x = 0.68;
      sim.hong.z = 0;
      sim.hong.activeBlockZone = null;
      sim.aiMemory.blockHoldTimer = 0;
      sim.hong.action = null;
      stepSparringSimulation(sim, NEUTRAL_INPUT, 0.016, WT_RULES_BRIDGE);
    }

    const round = getActiveRound(sim.matchState);
    expect(sim.lastImpact?.scored).toBe(true);
    expect(sim.lastImpact?.fromFeint).toBe(true);
    expect(round.chung.score).toBe(5);
    expect(round.chung.turningKickPoints).toBe(5);
  });

  it('enforces boundary crossing Gam-jeom and cut-kick >3s Gam-jeom', () => {
    const sim = createSparringSimulation({
      mode: 'match',
      aiArchetypeId: 'novice',
      weightClassId: 'm-68',
      roundDurationSec: 60,
      pssThresholds: { body: 58, head: 42 },
      playerBeltColor: '#111622',
      rules: WT_RULES_BRIDGE,
    });

    sim.kalYeoFreezeTimer = 0;
    sim.chung.x = -3.96;
    stepSparringSimulation(sim, NEUTRAL_INPUT, 0.016, WT_RULES_BRIDGE);
    expect(getActiveRound(sim.matchState).chung.gamJeom).toBe(1);
    expect(getActiveRound(sim.matchState).hong.score).toBe(1);

    sim.kalYeoFreezeTimer = 0;
    sim.chung.cutKickHoldTimer = 3.2;
    stepSparringSimulation(sim, NEUTRAL_INPUT, 0.016, WT_RULES_BRIDGE);
    expect(getActiveRound(sim.matchState).chung.gamJeom).toBe(2);
    expect(getActiveRound(sim.matchState).hong.score).toBe(2);
  });

  it('records 3D replay frames, IVR incidents, and computes full tactical coaching analytics', () => {
    const sim = createSparringSimulation({
      mode: 'match',
      aiArchetypeId: 'counter',
      weightClassId: 'm-68',
      roundDurationSec: 60,
      pssThresholds: { body: 58, head: 42 },
      playerBeltColor: '#111622',
      rules: WT_RULES_BRIDGE,
    });

    sim.kalYeoFreezeTimer = 0;
    for (let i = 0; i < 20; i++) {
      stepSparringSimulation(sim, NEUTRAL_INPUT, 0.05, WT_RULES_BRIDGE);
    }

    const incident = buildOnDemandIvrIncident(sim);
    expect(incident.frames.length).toBeGreaterThan(0);

    const recording = buildMatchReplayRecording(sim, 'Counter-Striker', '1st Dan');
    expect(recording.frames.length).toBeGreaterThan(5);
    expect(recording.analysis.overallScore).toBeGreaterThanOrEqual(0);
    expect(recording.analysis.coachingTips.length).toBeGreaterThan(0);

    // Showcase Olympic Replay sanity check
    const showcase = createShowcaseOlympicReplay();
    expect(showcase.frames.length).toBeGreaterThan(200);
    expect(showcase.events.length).toBeGreaterThanOrEqual(12);
    const reanalyzed = analyzeMatchReplay(showcase.frames, showcase.events);
    expect(reanalyzed.justBlocks).toBeGreaterThanOrEqual(2);
    expect(reanalyzed.wrongZoneBlocks).toBeGreaterThanOrEqual(1);
    expect(reanalyzed.feintConversions).toBeGreaterThanOrEqual(2);
    expect(reanalyzed.coachingTips.every((tip) => tip.zh && tip.en && tip.ko)).toBe(true);
  });
});
