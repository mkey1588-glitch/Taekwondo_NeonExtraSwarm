import { describe, expect, it } from 'vitest';
import {
  buildOnDemandIvrIncident,
  createSparringSimulation,
  getActiveRound,
  stepSparringSimulation,
  WT_RULES_BRIDGE,
} from '../sparringEngine';
import { computePssStrikePower, KYORUGI_TECHNIQUES } from '../techniques';
import type { PlayerInputState } from '../combatTypes';

const NEUTRAL_INPUT: PlayerInputState = {
  moveLeft: false,
  moveRight: false,
  moveUp: false,
  moveDown: false,
  guard: false,
  dash: false,
  queuedTechnique: null,
};

describe('Olympic Kyorugi 60fps Combat Engine', () => {
  it('computes calibrated PSS impact power with sweet-spot, counter, and guard mitigation', () => {
    const roundhouse = KYORUGI_TECHNIQUES['body-kick'];

    const cleanHit = computePssStrikePower({
      spec: roundhouse,
      distance: roundhouse.sweetSpotRange,
      closingSpeed: 1.5,
      isCounter: false,
      attackerStamina: 90,
      defenderGuard: 'none',
      deterministicJitter: 0,
    });

    const guardedHit = computePssStrikePower({
      spec: roundhouse,
      distance: roundhouse.sweetSpotRange,
      closingSpeed: 0,
      isCounter: false,
      attackerStamina: 90,
      defenderGuard: 'body',
      deterministicJitter: 0,
    });

    const counterHit = computePssStrikePower({
      spec: roundhouse,
      distance: roundhouse.sweetSpotRange,
      closingSpeed: 1.5,
      isCounter: true,
      attackerStamina: 90,
      defenderGuard: 'none',
      deterministicJitter: 0,
    });

    expect(cleanHit.power).toBeGreaterThanOrEqual(58);
    expect(guardedHit.blocked).toBe(true);
    expect(guardedHit.power).toBeLessThan(cleanHit.power);
    expect(counterHit.power).toBeGreaterThan(cleanHit.power);
  });

  it('scores valid Olympic techniques via WT_RULES_BRIDGE and updates PSS telemetry', () => {
    const sim = createSparringSimulation({
      mode: 'match',
      aiArchetypeId: 'novice',
      weightClassId: 'm-68',
      roundDurationSec: 60,
      pssThresholds: { body: 58, head: 42 },
      playerBeltColor: '#111622',
      rules: WT_RULES_BRIDGE,
    });

    // Clear opening Si-jak freeze and place fighters at sweet spot for 4pt Dwit-chagi
    sim.kalYeoFreezeTimer = 0;
    sim.chung.x = -0.65;
    sim.hong.x = 0.68;
    sim.hong.guard = 'none';

    // Trigger 4pt Turning Back Kick (Dwit-chagi)
    stepSparringSimulation(
      sim,
      { ...NEUTRAL_INPUT, queuedTechnique: 'turn-body-kick' },
      0.016,
      WT_RULES_BRIDGE
    );

    // Step through windup and active frames (clearing hitstop as needed)
    for (let i = 0; i < 40; i++) {
      sim.hong.x = 0.68;
      sim.hong.guard = 'none';
      sim.hong.action = null;
      stepSparringSimulation(sim, NEUTRAL_INPUT, 0.016, WT_RULES_BRIDGE);
    }

    const round = getActiveRound(sim.matchState);
    expect(sim.lastImpact).not.toBeNull();
    expect(sim.lastImpact?.scored).toBe(true);
    expect(round.chung.score).toBe(4);
    expect(round.chung.turningKickPoints).toBe(4);
    expect(sim.chungSpinningLanded).toBe(1);
  });

  it('enforces 8m x 8m octagon boundary crossing Gam-jeom and resets fighters to marks', () => {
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
    sim.chung.x = -3.96; // Crossed 8m×8m outer boundary line!
    stepSparringSimulation(sim, NEUTRAL_INPUT, 0.016, WT_RULES_BRIDGE);

    const round = getActiveRound(sim.matchState);
    expect(round.chung.gamJeom).toBe(1);
    expect(round.hong.score).toBe(1); // +1pt to opponent
    expect(Math.abs(sim.chung.x)).toBeLessThan(1.5); // Reset to center mark
  });

  it('enforces cut-kick leg-hold > 3s Gam-jeom warning and penalty', () => {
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
    sim.chung.cutKickHoldTimer = 3.2;
    stepSparringSimulation(sim, NEUTRAL_INPUT, 0.016, WT_RULES_BRIDGE);

    const round = getActiveRound(sim.matchState);
    expect(round.chung.gamJeom).toBe(1);
    expect(round.hong.score).toBe(1);
  });

  it('captures rolling replay frames and builds on-demand IVR review incidents', () => {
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
    for (let i = 0; i < 25; i++) {
      stepSparringSimulation(sim, NEUTRAL_INPUT, 0.04, WT_RULES_BRIDGE);
    }

    expect(sim.replayBuffer.length).toBeGreaterThan(5);
    const incident = buildOnDemandIvrIncident(sim);
    expect(incident.frames.length).toBeGreaterThan(0);
    expect(incident.telemetry.sensorThreshold).toBe(58);
  });
});
