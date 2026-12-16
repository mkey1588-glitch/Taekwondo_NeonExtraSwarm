import type {
  AiArchetypeId,
  AiArchetypeProfile,
  CombatTechniqueId,
  FighterState,
  PlayerInputState,
  TrainingPartnerMode,
} from './combatTypes';
import { KYORUGI_TECHNIQUES } from './techniques';

export const AI_ARCHETYPES: Record<AiArchetypeId, AiArchetypeProfile> = {
  novice: {
    id: 'novice',
    name: 'Dojang Novice',
    koreanTitle: '도장 수련생',
    rankLabel: '6th Geup · Green Belt',
    beltColor: '#16A34A',
    eloRating: 1050,
    description:
      'Telegraphs kicks with generous rhythm pauses. Ideal for mastering Olympic spacing, Hogu PSS thresholds, and clean counters.',
    tacticalStyle: 'Orthodox basic kicks, low guard rate',
    difficultyStars: 1,
    decisionInterval: 0.44,
    preferredRange: 1.45,
    reactionSkill: 0.25,
    ringCutAggression: 0.15,
    turningKickRate: 0.05,
    guardRate: 0.22,
    feintRate: 0.1,
    speedMultiplier: 0.82,
    staminaDiscipline: 0.35,
  },
  counter: {
    id: 'counter',
    name: 'National Counter-Striker',
    koreanTitle: '전국체전 카운터',
    rankLabel: '1st Dan · Chodan',
    beltColor: '#18181B',
    eloRating: 1350,
    description:
      'Controls distance with crisp lead cut-kicks and punishes over-extensions with snapping Dollyeo-chagi counters.',
    tacticalStyle: 'Cut-kick spacing + fast counter roundhouse',
    difficultyStars: 2,
    decisionInterval: 0.28,
    preferredRange: 1.58,
    reactionSkill: 0.56,
    ringCutAggression: 0.4,
    turningKickRate: 0.22,
    guardRate: 0.48,
    feintRate: 0.32,
    speedMultiplier: 0.96,
    staminaDiscipline: 0.62,
  },
  tactician: {
    id: 'tactician',
    name: 'Grand Prix Tactician',
    koreanTitle: '그랑프리 전술가',
    rankLabel: '3rd Dan · Samdan',
    beltColor: '#18181B',
    eloRating: 1650,
    description:
      'Methodically walks opponents toward the octagonal red warning zone to force boundary Gam-jeoms, mixing body-to-head feints.',
    tacticalStyle: 'Boundary pressure, level changes, clinch breaks',
    difficultyStars: 3,
    decisionInterval: 0.2,
    preferredRange: 1.38,
    reactionSkill: 0.74,
    ringCutAggression: 0.82,
    turningKickRate: 0.36,
    guardRate: 0.64,
    feintRate: 0.55,
    speedMultiplier: 1.04,
    staminaDiscipline: 0.8,
  },
  olympian: {
    id: 'olympian',
    name: 'Olympic Gold Finalist',
    koreanTitle: '올림픽 금메달리스트',
    rankLabel: '5th Dan · Master',
    beltColor: '#18181B',
    eloRating: 2050,
    description:
      'Adaptive World Taekwondo championship brain. Reads stamina drops and punishes rushes with 4pt Dwit-chagi and 5pt Dwi-huryeo-chagi.',
    tacticalStyle: 'Adaptive range traps + 4pt/5pt spinning counters',
    difficultyStars: 4,
    decisionInterval: 0.14,
    preferredRange: 1.34,
    reactionSkill: 0.89,
    ringCutAggression: 0.78,
    turningKickRate: 0.54,
    guardRate: 0.76,
    feintRate: 0.68,
    speedMultiplier: 1.1,
    staminaDiscipline: 0.92,
  },
};

export const AI_ARCHETYPE_LIST: AiArchetypeProfile[] = [
  AI_ARCHETYPES.novice,
  AI_ARCHETYPES.counter,
  AI_ARCHETYPES.tactician,
  AI_ARCHETYPES.olympian,
];

export interface AiBrainMemory {
  decisionTimer: number;
  intent: 'press' | 'circle' | 'retreat' | 'bait' | 'guard';
  intentTimer: number;
  strafeDir: -1 | 0 | 1;
  guardHoldTimer: number;
  attackCooldown: number;
}

export function createAiMemory(): AiBrainMemory {
  return {
    decisionTimer: 0.25,
    intent: 'press',
    intentTimer: 0.7,
    strafeDir: 0,
    guardHoldTimer: 0,
    attackCooldown: 0.4,
  };
}

/**
 * Evaluates next-frame AI decisions for Hong (Red).
 * Respects octagon boundary safety (avoids stepping out unless pressured!)
 * and implements distinct tactical personalities per archetype.
 */
export function computeAiInput(params: {
  ai: FighterState;
  opponent: FighterState;
  profile: AiArchetypeProfile;
  memory: AiBrainMemory;
  dt: number;
  boundaryRadius: number;
  trainingMode?: TrainingPartnerMode;
}): PlayerInputState {
  const { ai, opponent, profile, memory, dt, boundaryRadius, trainingMode } = params;

  const input: PlayerInputState = {
    moveLeft: false,
    moveRight: false,
    moveUp: false,
    moveDown: false,
    guard: false,
    dash: false,
    queuedTechnique: null,
  };

  // Dojo Free Training partner modes
  if (trainingMode === 'passive') {
    // Gently hold near center-right mark so player can drill sweet-spot spacing
    const targetX = 1.15;
    if (ai.x < targetX - 0.35) input.moveRight = true;
    else if (ai.x > targetX + 0.35) input.moveLeft = true;
    return input;
  }

  if (trainingMode === 'guard') {
    const dx = opponent.x - ai.x;
    const dist = Math.abs(dx);
    if (opponent.action && opponent.action.phase !== 'recovery' && dist < 1.95) {
      input.guard = true;
    } else if (dist > 1.7) {
      if (dx < 0) input.moveLeft = true;
      else input.moveRight = true;
    } else if (dist < 0.9) {
      if (dx < 0) input.moveRight = true;
      else input.moveLeft = true;
    }
    return input;
  }

  // Standard match AI (or 'spar' training mode with toned-down novice/counter pacing)
  memory.decisionTimer -= dt;
  memory.intentTimer -= dt;
  memory.guardHoldTimer = Math.max(0, memory.guardHoldTimer - dt);
  memory.attackCooldown = Math.max(0, memory.attackCooldown - dt);

  const dx = opponent.x - ai.x;
  const dist = Math.hypot(dx, opponent.z - ai.z);
  const towardOpponentLeft = dx < 0;

  // Measure distance from octagonal red line
  const aiBoundaryDist = Math.max(
    Math.abs(ai.x),
    Math.abs(ai.z),
    (Math.abs(ai.x) + Math.abs(ai.z)) * Math.SQRT1_2
  );
  const oppBoundaryDist = Math.max(
    Math.abs(opponent.x),
    Math.abs(opponent.z),
    (Math.abs(opponent.x) + Math.abs(opponent.z)) * Math.SQRT1_2
  );

  // Emergency ring awareness: never walk voluntarily past 3.35m red warning zone
  const nearEdge = aiBoundaryDist > boundaryRadius - 0.72;
  if (nearEdge) {
    if (ai.x > 0.3) input.moveLeft = true;
    else if (ai.x < -0.3) input.moveRight = true;
    if (ai.z > 0.3) input.moveUp = true;
    else if (ai.z < -0.3) input.moveDown = true;

    // Smart Olympian/Tactician dash-angle off the red line if cornered
    if (aiBoundaryDist > boundaryRadius - 0.42 && ai.dashCooldown <= 0 && profile.reactionSkill > 0.5) {
      input.dash = true;
    }
  }

  // Reactive defense & counter-window check whenever player starts an attack
  const playerAttacking =
    opponent.action !== null &&
    (opponent.action.phase === 'windup' || opponent.action.phase === 'active');
  const playerRecovering = opponent.action !== null && opponent.action.phase === 'recovery';

  if (memory.decisionTimer <= 0) {
    memory.decisionTimer = profile.decisionInterval * (0.8 + Math.random() * 0.4);

    // 1. Defensive or Counter response to incoming player strike
    if (playerAttacking && dist < 2.05) {
      const roll = Math.random();
      // Counter-spinning kick on opponent rush!
      if (
        memory.attackCooldown <= 0 &&
        ai.stamina > 34 &&
        dist < 1.65 &&
        roll < profile.turningKickRate * 0.55
      ) {
        input.queuedTechnique =
          Math.random() < 0.42 && profile.id === 'olympian' ? 'turn-head-kick' : 'turn-body-kick';
        memory.attackCooldown = 0.55 + (1 - profile.reactionSkill) * 0.5;
      } else if (roll < profile.guardRate) {
        memory.guardHoldTimer = 0.32 + Math.random() * 0.25;
      } else if (roll < profile.guardRate + profile.feintRate * 0.5 && !nearEdge) {
        memory.intent = 'retreat';
        memory.intentTimer = 0.32;
      }
    }
    // 2. Punish opponent whiff recovery!
    else if (playerRecovering && dist < 1.75 && memory.attackCooldown <= 0 && ai.stamina > 20) {
      if (Math.random() < profile.reactionSkill) {
        input.queuedTechnique = chooseAttackTechnique(dist, ai, opponent, profile, true);
        memory.attackCooldown = 0.38 + (1 - profile.reactionSkill) * 0.55;
      }
    }
    // 3. Proactive offense & ring-cutting tactics
    else if (memory.attackCooldown <= 0) {
      const lowStamina = ai.stamina < 28 * profile.staminaDiscipline;
      // Avoid passivity Gam-jeom!
      const mustEngage = ai.passivityTimer > 3.6;

      if (!lowStamina || mustEngage) {
        const pressureBoost = oppBoundaryDist > 2.9 ? profile.ringCutAggression * 0.28 : 0;
        const attackChance =
          (mustEngage ? 0.85 : 0.34 + profile.reactionSkill * 0.24 + pressureBoost) *
          (trainingMode === 'spar' ? 0.55 : 1);

        if (dist <= 1.85 && Math.random() < attackChance) {
          input.queuedTechnique = chooseAttackTechnique(dist, ai, opponent, profile, false);
          memory.attackCooldown =
            (trainingMode === 'spar' ? 1.05 : 0.46) + (1 - profile.reactionSkill) * 0.65;
        }
      }
    }

    // 4. Update footwork tactical intent
    if (memory.intentTimer <= 0) {
      const lowStamina = ai.stamina < 26;
      if (ai.passivityTimer > 3.3 || oppBoundaryDist > 2.85) {
        memory.intent = 'press';
        memory.intentTimer = 0.65;
      } else if (lowStamina && !nearEdge) {
        memory.intent = 'retreat';
        memory.intentTimer = 0.5;
      } else if (dist > profile.preferredRange + 0.35) {
        memory.intent = 'press';
        memory.intentTimer = 0.55;
      } else if (dist < 0.72 && ai.clinchTimer > 0.7) {
        memory.intent = 'retreat';
        memory.intentTimer = 0.35;
        if (ai.dashCooldown <= 0 && Math.random() < 0.6) {
          input.dash = true;
        }
      } else {
        const r = Math.random();
        if (r < 0.45 + profile.ringCutAggression * 0.25) memory.intent = 'press';
        else if (r < 0.75) memory.intent = 'circle';
        else memory.intent = nearEdge ? 'press' : 'bait';
        memory.intentTimer = 0.4 + Math.random() * 0.45;
      }

      const strafeRoll = Math.random();
      memory.strafeDir = strafeRoll < 0.34 ? -1 : strafeRoll < 0.68 ? 1 : 0;
    }
  }

  // Apply guard hold
  if (memory.guardHoldTimer > 0) {
    input.guard = true;
  }

  // Apply footwork movement (unless already overridden by emergency edge-recovery)
  if (!nearEdge && !input.guard) {
    if (memory.intent === 'press') {
      if (dist > profile.preferredRange - 0.2) {
        if (towardOpponentLeft) input.moveLeft = true;
        else input.moveRight = true;
      }
    } else if (memory.intent === 'retreat' || memory.intent === 'bait') {
      if (dist < profile.preferredRange + 0.45) {
        if (towardOpponentLeft) input.moveRight = true;
        else input.moveLeft = true;
      }
    }

    if (memory.intent === 'circle' || Math.abs(ai.z - opponent.z) > 0.35) {
      if (opponent.z < ai.z - 0.15) input.moveUp = true;
      else if (opponent.z > ai.z + 0.15) input.moveDown = true;
      else if (memory.strafeDir < 0 && ai.z > -1.2) input.moveUp = true;
      else if (memory.strafeDir > 0 && ai.z < 1.2) input.moveDown = true;
    }
  }

  return input;
}

function chooseAttackTechnique(
  dist: number,
  ai: FighterState,
  opponent: FighterState,
  profile: AiArchetypeProfile,
  isPunish: boolean
): CombatTechniqueId {
  // Close range clinch/punch zone
  if (dist < 1.02) {
    if (ai.stamina > 24 && Math.random() < 0.35 && isPunish) {
      return 'body-kick';
    }
    return 'punch';
  }

  // Long cut-kick range (avoid cut-kick Gam-jeom if hold timer is already elevated!)
  if (dist > 1.56) {
    if (ai.cutKickHoldTimer < 1.6 && Math.random() < 0.68) {
      return 'cut-kick';
    }
    if (ai.stamina > 28 && Math.random() < profile.turningKickRate) {
      return 'turn-body-kick';
    }
    return 'body-kick';
  }

  // Prime Olympic kicking sweet spot (1.02m .. 1.56m)
  const candidates: Array<{ id: CombatTechniqueId; weight: number }> = [
    { id: 'body-kick', weight: 38 },
    { id: 'cut-kick', weight: ai.cutKickHoldTimer > 1.5 ? 2 : 16 + profile.ringCutAggression * 14 },
    { id: 'head-kick', weight: opponent.guard === 'body' ? 36 : 16 + profile.feintRate * 16 },
    {
      id: 'turn-body-kick',
      weight: isPunish ? 32 * profile.turningKickRate + 8 : 14 * profile.turningKickRate,
    },
    {
      id: 'turn-head-kick',
      weight: isPunish ? 26 * profile.turningKickRate : 8 * profile.turningKickRate,
    },
  ];

  // Filter by stamina affordability
  const affordable = candidates.filter((c) => ai.stamina >= KYORUGI_TECHNIQUES[c.id].staminaCost);
  const pool = affordable.length > 0 ? affordable : [{ id: 'punch' as CombatTechniqueId, weight: 1 }];

  const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
  let pick = Math.random() * totalWeight;
  for (const item of pool) {
    pick -= item.weight;
    if (pick <= 0) return item.id;
  }
  return pool[0].id;
}
