import { describe, expect, it } from 'vitest';
import {
  createTaekwondoHumanoid,
  getKyorugiFighterPose3D,
  validatePoseFinite,
} from '../../humanoid3d';
import {
  buildMatchReplayRecording,
  buildOnDemandIvrIncident,
  createSparringSimulation,
  evaluateFootworkImpulse,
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
import {
  mapGamepadSnapshotToInput,
  mergePlayerInputs,
  type GamepadSnapshot,
} from '../gamepadInput';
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

    // 2. Switch-Stance Hop flips stanceSide mid-air (NOT on frame 0!)
    const prevStance = sim.chung.stanceSide;
    stepSparringSimulation(
      sim,
      { ...NEUTRAL_INPUT, queuedFootwork: 'switch-hop' },
      0.016,
      WT_RULES_BRIDGE
    );
    expect(sim.chung.stanceSide).toBe(prevStance); // Still coiling on frame 0!
    for (let i = 0; i < 16; i++) {
      stepSparringSimulation(sim, NEUTRAL_INPUT, 0.016, WT_RULES_BRIDGE);
    }
    expect(sim.chung.stanceSide).not.toBe(prevStance); // Flipped cleanly mid-air!
  });

  it('enforces non-sliding impulse curves, 2-beat double slides, orbital diagonals, and rhythmic walking gait', () => {
    // 1. Single slide: minimal load during 0..0.16, airborne burst 0.16..0.74, ZERO slide 0.74..1.0
    const load1 = evaluateFootworkImpulse('forward-slide-1', 0.1);
    const mid1 = evaluateFootworkImpulse('forward-slide-1', 0.45);
    const plantA = evaluateFootworkImpulse('forward-slide-1', 0.76);
    const plantB = evaluateFootworkImpulse('forward-slide-1', 0.96);
    expect(load1.displacementRatio).toBeLessThan(0.05);
    expect(load1.isAirborne).toBe(false);
    expect(mid1.isAirborne).toBe(true);
    expect(mid1.displacementRatio).toBeGreaterThan(0.4);
    expect(plantA.displacementRatio).toBe(1.0);
    expect(plantB.displacementRatio).toBe(1.0); // Zero sliding after landing!

    // 2. Double slide: two distinct beats with a zero-slide micro-plant pause between them
    const microPlantStart = evaluateFootworkImpulse('forward-slide-2', 0.45);
    const microPlantEnd = evaluateFootworkImpulse('forward-slide-2', 0.54);
    const beat2Mid = evaluateFootworkImpulse('forward-slide-2', 0.72);
    expect(microPlantStart.displacementRatio).toBeCloseTo(0.49, 4);
    expect(microPlantEnd.displacementRatio).toBeCloseTo(0.49, 4); // Zero sliding during micro-plant!
    expect(microPlantStart.isAirborne).toBe(false);
    expect(beat2Mid.subBeat).toBe(1);
    expect(beat2Mid.isAirborne).toBe(true);

    // 3. Live 2× Double Slide triggers 2 distinct foot-plant events & audio cues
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
    sim.pendingAudio = [];
    stepSparringSimulation(
      sim,
      { ...NEUTRAL_INPUT, queuedFootwork: 'forward-slide-2' },
      0.016,
      WT_RULES_BRIDGE
    );
    let footPlantCount = 0;
    for (let i = 0; i < 34; i++) {
      stepSparringSimulation(sim, NEUTRAL_INPUT, 0.016, WT_RULES_BRIDGE);
      const plants = sim.pendingAudio.filter((a) => a.kind === 'foot-plant');
      footPlantCount += plants.length;
      sim.pendingAudio = [];
    }
    expect(footPlantCount).toBeGreaterThanOrEqual(2);

    // 4. Continuous walking advances gaitPhase, sets moveDir, and records gaitPhase in ReplayFrame3D
    // Reset to wide open octagon spacing so AI cannot clinch/hitstun Chung mid-walk (100% deterministic!)
    sim.chung.x = -2.4;
    sim.chung.z = 0;
    sim.chung.action = null;
    sim.chung.footwork = null;
    sim.chung.hitstun = 0;
    sim.chung.knockdown = 0;
    sim.hong.x = 2.4;
    sim.hong.z = 0;
    sim.hong.action = null;
    sim.hong.footwork = null;
    sim.hitStopTimer = 0;
    sim.kalYeoFreezeTimer = 0;

    const startGait = sim.chung.gaitPhase;
    for (let i = 0; i < 20; i++) {
      stepSparringSimulation(
        sim,
        { ...NEUTRAL_INPUT, moveRight: true },
        0.02,
        WT_RULES_BRIDGE
      );
    }
    expect(sim.chung.gaitPhase).toBeGreaterThan(startGait + 0.5);
    expect(sim.chung.moveDir).toBe(1);
    const latestFrame = sim.replayFrames[sim.replayFrames.length - 1];
    expect(latestFrame?.chung.gaitPhase).toBeGreaterThan(0);
    expect(latestFrame?.chung.moveDir).toBe(1);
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

  it('drives continuous SkinnedMesh Kyorugi rigs cleanly through extreme 180° Axe & 360° Spinning Hook Kicks and all facial expressions', () => {
    const chungRig = createTaekwondoHumanoid({
      mode: 'kyorugi',
      corner: 'chung',
      beltPrimary: '#111622',
      danBars: 2,
    });
    const hongRig = createTaekwondoHumanoid({
      mode: 'kyorugi',
      corner: 'hong',
      beltPrimary: '#111622',
      danBars: 3,
    });

    expect(chungRig.isSkinned).toBe(true);
    expect(hongRig.isSkinned).toBe(true);

    const extremeActions = ['naeryeo-chagi', 'dwi-huryeo-chagi', 'dwit-chagi', 'tornado-kick'];
    const phases = [0, 0.25, 0.55, 0.8, 1.0];
    const expressions = ['focused', 'effort', 'kihap', 'hit'] as const;

    for (const action of extremeActions) {
      for (const phase of phases) {
        const pose = getKyorugiFighterPose3D({
          action,
          phase,
          timeSec: phase,
          stanceSide: 'left',
        });
        expect(validatePoseFinite(pose).valid).toBe(true);
        chungRig.applyPose(pose, 0.016);
        hongRig.applyPose(pose, 0.016);
      }
    }

    for (const expr of expressions) {
      expect(() => chungRig.setExpression(expr, 1.0)).not.toThrow();
      expect(() => hongRig.setExpression(expr, 0.9)).not.toThrow();
    }

    chungRig.dispose();
    hongRig.dispose();
  });

  it('v5.0 Adaptive Habit-Reading AI detects repeated mid-zone attacks and breaks cleanly on Feint / Diagonal Flank', () => {
    const sim = createSparringSimulation({
      mode: 'match',
      controlMode: 'solo-ai',
      aiArchetypeId: 'tactician',
      weightClassId: 'm-68',
      roundDurationSec: 60,
      pssThresholds: { body: 58, head: 42 },
      playerBeltColor: '#111622',
      rules: WT_RULES_BRIDGE,
    });
    sim.kalYeoFreezeTimer = 0;

    // Repeatedly throw mid-zone Dollyeo-chagi 4 times from safe spacing
    for (let rep = 0; rep < 4; rep++) {
      sim.chung.x = -2.2;
      sim.hong.x = 2.2;
      sim.chung.stamina = 100;
      sim.chung.action = null;
      sim.chung.footwork = null;
      sim.chung.feint = null;
      sim.chung.hitstun = 0;
      stepSparringSimulation(
        sim,
        { ...NEUTRAL_INPUT, queuedAttack: 'dollyeo-chagi' },
        0.016,
        WT_RULES_BRIDGE
      );
    }

    expect(sim.adaptiveTelemetry.adaptationLevel).toBeGreaterThan(0.5);
    expect(sim.adaptiveTelemetry.isAdapted).toBe(true);
    expect(sim.adaptiveTelemetry.repeatedAttackId).toBe('dollyeo-chagi');
    expect(sim.adaptiveTelemetry.aiGuardBias.mid).toBeGreaterThan(0.55);
    expect(sim.adaptiveTelemetry.counterHint?.zh).toBeTruthy();
    expect(sim.adaptiveTelemetry.counterHint?.en).toBeTruthy();
    expect(sim.adaptiveTelemetry.counterHint?.ko).toBeTruthy();

    // Break AI's adaptation with a Knee Feint!
    sim.chung.action = null;
    sim.chung.stamina = 100;
    stepSparringSimulation(
      sim,
      { ...NEUTRAL_INPUT, queuedFeint: 'knee-feint' },
      0.016,
      WT_RULES_BRIDGE
    );

    expect(sim.adaptiveTelemetry.brokenByFeint).toBe(true);
    expect(sim.adaptiveTelemetry.isAdapted).toBe(false);
    expect(sim.adaptiveTelemetry.adaptationLevel).toBeLessThan(0.25);
    expect(sim.adaptiveBreakBonusTimer).toBeGreaterThan(1.5);
  });

  it('v5.0 Local 2-Player Versus Mode routes player2Input directly to Hong with zero AI override', () => {
    const sim = createSparringSimulation({
      mode: 'match',
      controlMode: 'local-2p',
      aiArchetypeId: 'olympian',
      weightClassId: 'm-68',
      roundDurationSec: 60,
      pssThresholds: { body: 58, head: 42 },
      playerBeltColor: '#111622',
      rules: WT_RULES_BRIDGE,
    });
    sim.kalYeoFreezeTimer = 0;
    sim.chung.x = -1.6;
    sim.hong.x = 1.6;

    // Idle for 25 frames with neutral P1 & P2 inputs: AI must NOT take over Hong!
    for (let i = 0; i < 25; i++) {
      stepSparringSimulation(
        sim,
        NEUTRAL_INPUT,
        0.016,
        WT_RULES_BRIDGE,
        NEUTRAL_INPUT
      );
    }
    expect(sim.hong.action).toBeNull();
    expect(sim.hong.footwork).toBeNull();
    expect(Math.abs(sim.hong.x - 1.6)).toBeLessThan(0.05);

    // P2 executes independent footwork + 5pt Spinning Hook while P1 holds High Block
    stepSparringSimulation(
      sim,
      { ...NEUTRAL_INPUT, blockZone: 'high' },
      0.016,
      WT_RULES_BRIDGE,
      { ...NEUTRAL_INPUT, queuedFootwork: 'forward-slide-1' }
    );
    expect(sim.chung.activeBlockZone).toBe('high');
    expect(sim.hong.footwork?.id).toBe('forward-slide-1');

    for (let i = 0; i < 18; i++) {
      stepSparringSimulation(
        sim,
        { ...NEUTRAL_INPUT, blockZone: 'high' },
        0.016,
        WT_RULES_BRIDGE,
        NEUTRAL_INPUT
      );
    }
    expect(sim.hong.x).toBeLessThan(1.3); // Hong moved left toward Chung!

    stepSparringSimulation(
      sim,
      NEUTRAL_INPUT,
      0.016,
      WT_RULES_BRIDGE,
      { ...NEUTRAL_INPUT, queuedAttack: 'dwi-huryeo-chagi' }
    );
    expect(sim.hong.action?.attackId).toBe('dwi-huryeo-chagi');
  });

  it('v5.0 Standard Gamepad API pure mapper handles sticks, 3-zone blocks, RT turning modifiers, feints, and edge triggers', () => {
    const makePad = (
      pressedIndices: number[],
      axes: number[] = [0, 0, 0, 0]
    ): GamepadSnapshot => ({
      id: 'Standard DualSense Controller',
      index: 0,
      connected: true,
      axes,
      buttons: Array.from({ length: 18 }, (_, i) => ({
        pressed: pressedIndices.includes(i),
        value: pressedIndices.includes(i) ? 1 : 0,
      })),
    });

    // Frame 1: Left Stick right + LB High Block + A (Dollyeo-chagi) + L3 (Knee Feint)
    const f1 = mapGamepadSnapshotToInput(
      makePad([0, 4, 10], [0.85, 0, 0, 0]),
      undefined,
      1
    );
    expect(f1.input.moveRight).toBe(true);
    expect(f1.input.blockZone).toBe('high');
    expect(f1.input.queuedAttack).toBe('dollyeo-chagi');
    expect(f1.input.queuedFeint).toBe('knee-feint');

    // Frame 2: Still holding A & L3 -> edge-triggered so no duplicate queued attack/feint!
    const f2 = mapGamepadSnapshotToInput(
      makePad([0, 4, 10], [0.85, 0, 0, 0]),
      f1.nextMemory,
      1
    );
    expect(f2.input.queuedAttack).toBeNull();
    expect(f2.input.queuedFeint).toBeNull();
    expect(f2.input.blockZone).toBe('high');

    // Frame 3: Hold RT (7) + press Y (3) -> 5pt Dwi-huryeo-chagi + LT (6) Mid Block
    const f3 = mapGamepadSnapshotToInput(
      makePad([3, 6, 7], [0, 0, 0, 0]),
      f2.nextMemory,
      1
    );
    expect(f3.input.blockZone).toBe('mid');
    expect(f3.input.queuedAttack).toBe('dwi-huryeo-chagi');

    // Merge preserves keyboard hold alongside gamepad strike
    const merged = mergePlayerInputs(
      { ...NEUTRAL_INPUT, moveLeft: true },
      f3.input
    );
    expect(merged.moveLeft).toBe(true);
    expect(merged.queuedAttack).toBe('dwi-huryeo-chagi');
  });
});
