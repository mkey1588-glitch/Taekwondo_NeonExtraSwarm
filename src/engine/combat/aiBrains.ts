import type {
  AdaptiveHabitTelemetry,
  AiArchetypeId,
  AiArchetypeProfile,
  BlockZone,
  CombatAttackId,
  FighterState,
  PlayerInputState,
  TrainingPartnerMode,
} from './combatTypes';
import { COMBAT_ATTACKS } from './techniques';

export const AI_ARCHETYPES: Record<AiArchetypeId, AiArchetypeProfile> = {
  novice: {
    id: 'novice',
    name: { zh: '道馆新秀', en: 'Dojang Novice', ko: '도장 수련생' },
    koreanTitle: '도장 수련생',
    rankLabel: { zh: '6级 绿带', en: '6th Geup · Green Belt', ko: '6급 초록띠' },
    beltColor: '#16A34A',
    eloRating: 1050,
    description: {
      zh: '出腿起势明显且节奏从容，适合练习步法控距、三区格挡读招与电子护具发力门槛。',
      en: 'Telegraphs kicks with generous pauses. Ideal for practicing footwork distance, 3-zone blocking, and PSS thresholds.',
      ko: '동작이 크고 리듬이 여유로워 스텝 거리 조절과 3구역 막기 연습에 적합합니다.',
    },
    tacticalStyle: {
      zh: '基础前踢/横踢，较低格挡率',
      en: 'Orthodox basic kicks, low block rate',
      ko: '기본 앞차기·돌려차기 위주',
    },
    difficultyStars: 1,
    decisionInterval: 0.44,
    preferredRange: 1.5,
    reactionSkill: 0.28,
    ringCutAggression: 0.16,
    turningKickRate: 0.06,
    guardRate: 0.24,
    feintRate: 0.1,
    footworkRate: 0.22,
    speedMultiplier: 0.84,
    staminaDiscipline: 0.35,
  },
  counter: {
    id: 'counter',
    name: { zh: '全国赛防反专家', en: 'National Counter-Striker', ko: '전국체전 카운터' },
    koreanTitle: '전국체전 카운터',
    rankLabel: { zh: '黑带一段 (初段)', en: '1st Dan · Chodan', ko: '1단 초단' },
    beltColor: '#18181B',
    eloRating: 1350,
    description: {
      zh: '擅长后滑步避让与前脚侧截踢控距，抓你空腿硬直时以横踢与双飞踢快速防反。',
      en: 'Controls space with back-slides and lead cut-kicks, punishing whiffs with sharp roundhouse and double-kick counters.',
      ko: '후진 스텝과 앞발 커트킥으로 거리를 제어하며 빈틈을 돌려차기로 반격합니다.',
    },
    tacticalStyle: {
      zh: '侧截踢控距 + 滑步横踢防反',
      en: 'Cut-kick spacing + slide counter roundhouse',
      ko: '커트킥 거리 제어 + 슬라이드 반격',
    },
    difficultyStars: 2,
    decisionInterval: 0.28,
    preferredRange: 1.62,
    reactionSkill: 0.56,
    ringCutAggression: 0.42,
    turningKickRate: 0.24,
    guardRate: 0.48,
    feintRate: 0.32,
    footworkRate: 0.48,
    speedMultiplier: 0.96,
    staminaDiscipline: 0.62,
  },
  tactician: {
    id: 'tactician',
    name: { zh: '大奖赛战术大师', en: 'Grand Prix Tactician', ko: '그랑프리 전술가' },
    koreanTitle: '그랑프리 전술가',
    rankLabel: { zh: '黑带三段 (三段)', en: '3rd Dan · Samdan', ko: '3단 삼단' },
    beltColor: '#18181B',
    eloRating: 1650,
    description: {
      zh: '善用斜上步逼迫对手踩出红线拿感点，高频运用提膝假动作与上下段腿法变换。',
      en: 'Uses diagonal angle-ins to walk foes into boundary Gam-jeoms while mixing knee feints and high-low level changes.',
      ko: '사선 스텝으로 경계선 압박을 가하며 무릎 페이크와 상하단 변칙 공격을 구사합니다.',
    },
    tacticalStyle: {
      zh: '斜角切线压迫 + 上下假动作变线',
      en: 'Diagonal boundary pressure + feint level changes',
      ko: '사선 경계선 압박 + 페이크 변칙',
    },
    difficultyStars: 3,
    decisionInterval: 0.2,
    preferredRange: 1.4,
    reactionSkill: 0.74,
    ringCutAggression: 0.82,
    turningKickRate: 0.38,
    guardRate: 0.64,
    feintRate: 0.55,
    footworkRate: 0.72,
    speedMultiplier: 1.04,
    staminaDiscipline: 0.8,
  },
  olympian: {
    id: 'olympian',
    name: { zh: '奥运金牌决赛选手', en: 'Olympic Gold Finalist', ko: '올림픽 금메달리스트' },
    koreanTitle: '올림픽 금메달리스트',
    rankLabel: { zh: '黑带五段 (师范)', en: '5th Dan · Master', ko: '5단 오단' },
    beltColor: '#18181B',
    eloRating: 2050,
    description: {
      zh: '世界跆拳道锦标赛级自适应战脑：精准三区格挡、斜撤步拉角，并以4分后踢/旋风踢与5分后旋踢惩罚冒进！',
      en: 'Adaptive championship brain with crisp 3-zone blocking, diagonal angle cuts, and punishing 4pt Dwit-chagi & 5pt Spinning Hook counters.',
      ko: '정밀 3구역 막기, 사선 각도 전환, 4점 뒤차기와 5점 뒤후려차기 카운터를 구사하는 챔피언 AI.',
    },
    tacticalStyle: {
      zh: '全步法距控 + 4/5分转身绝杀迎击',
      en: 'Full footwork range traps + 4pt/5pt spin counters',
      ko: '전방위 스텝 트랩 + 4·5점 회전 카운터',
    },
    difficultyStars: 4,
    decisionInterval: 0.14,
    preferredRange: 1.36,
    reactionSkill: 0.88,
    ringCutAggression: 0.78,
    turningKickRate: 0.54,
    guardRate: 0.76,
    feintRate: 0.68,
    footworkRate: 0.86,
    speedMultiplier: 1.08,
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
  intent: 'press' | 'circle' | 'retreat' | 'bait';
  intentTimer: number;
  strafeDir: -1 | 0 | 1;
  blockHoldTimer: number;
  blockZone: BlockZone | null;
  attackCooldown: number;
  footworkCooldown: number;
  drillAttackTimer: number;
  drillAttackCursor: number;
}

export function createAiMemory(): AiBrainMemory {
  return {
    decisionTimer: 0.25,
    intent: 'press',
    intentTimer: 0.7,
    strafeDir: 0,
    blockHoldTimer: 0,
    blockZone: null,
    attackCooldown: 0.4,
    footworkCooldown: 0.5,
    drillAttackTimer: 1.4,
    drillAttackCursor: 0,
  };
}

export function computeAiInput(params: {
  ai: FighterState;
  opponent: FighterState;
  profile: AiArchetypeProfile;
  memory: AiBrainMemory;
  dt: number;
  boundaryRadius: number;
  trainingMode?: TrainingPartnerMode;
  drillIncomingSequence?: CombatAttackId[];
  adaptiveTelemetry?: AdaptiveHabitTelemetry;
  signatureMove?: CombatAttackId;
}): PlayerInputState {
  const {
    ai,
    opponent,
    profile,
    memory,
    dt,
    boundaryRadius,
    trainingMode,
    drillIncomingSequence,
    adaptiveTelemetry,
    signatureMove,
  } = params;

  const input: PlayerInputState = {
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

  // 1. Drill Attacker mode (for 3-Zone Blocking & Counter drills!)
  if (trainingMode === 'drill-attacker') {
    const seq: CombatAttackId[] =
      drillIncomingSequence && drillIncomingSequence.length > 0
        ? drillIncomingSequence
        : ['naeryeo-chagi', 'dollyeo-chagi', 'cut-kick'];
    const dx = opponent.x - ai.x;
    const dist = Math.hypot(dx, opponent.z - ai.z);
    const nextAttack = seq[memory.drillAttackCursor % seq.length];
    const desiredRange = COMBAT_ATTACKS[nextAttack].sweetSpotRange;

    if (dist > desiredRange + 0.18) {
      if (dx < 0) input.moveLeft = true;
      else input.moveRight = true;
    } else if (dist < desiredRange - 0.25) {
      if (dx < 0) input.moveRight = true;
      else input.moveLeft = true;
    }

    if (Math.abs(opponent.z - ai.z) > 0.25) {
      if (opponent.z < ai.z) input.moveUp = true;
      else input.moveDown = true;
    }

    memory.drillAttackTimer -= dt;
    if (memory.drillAttackTimer <= 0 && dist <= COMBAT_ATTACKS[nextAttack].range + 0.08) {
      input.queuedAttack = nextAttack;
      memory.drillAttackCursor += 1;
      memory.drillAttackTimer = 2.05; // Clear telegraphed rhythm for 3-zone block training!
    }
    return input;
  }

  // 2. Passive Target (for Footwork distance & Combo drills)
  if (trainingMode === 'passive') {
    const targetX = 1.15;
    if (ai.x < targetX - 0.35) input.moveRight = true;
    else if (ai.x > targetX + 0.35) input.moveLeft = true;
    if (ai.z > 0.25) input.moveUp = true;
    else if (ai.z < -0.25) input.moveDown = true;
    return input;
  }

  // 3. Guarding Partner
  if (trainingMode === 'guard') {
    const dx = opponent.x - ai.x;
    const dist = Math.hypot(dx, opponent.z - ai.z);
    if (opponent.action && opponent.action.phase !== 'recovery' && dist < 2.0) {
      const spec = COMBAT_ATTACKS[opponent.action.attackId];
      input.blockZone = spec.blockZoneRequired;
    } else if (dist > 1.75) {
      if (dx < 0) input.moveLeft = true;
      else input.moveRight = true;
    } else if (dist < 0.95) {
      if (dx < 0) input.moveRight = true;
      else input.moveLeft = true;
    }
    return input;
  }

  // 4. Full Olympic Match AI (or Light Spar)
  memory.decisionTimer -= dt;
  memory.intentTimer -= dt;
  memory.blockHoldTimer = Math.max(0, memory.blockHoldTimer - dt);
  memory.attackCooldown = Math.max(0, memory.attackCooldown - dt);
  memory.footworkCooldown = Math.max(0, memory.footworkCooldown - dt);

  const dx = opponent.x - ai.x;
  const dz = opponent.z - ai.z;
  const dist = Math.hypot(dx, dz);
  const towardOpponentLeft = dx < 0;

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

  // Ring awareness: use Diagonal Angle-Out off the red warning zone!
  const nearEdge = aiBoundaryDist > boundaryRadius - 0.72;
  if (nearEdge) {
    if (memory.footworkCooldown <= 0 && ai.stamina > 20 && profile.footworkRate > 0.3) {
      input.queuedFootwork = 'diag-retreat';
      memory.footworkCooldown = 0.9;
    }
    if (ai.x > 0.3) input.moveLeft = true;
    else if (ai.x < -0.3) input.moveRight = true;
    if (ai.z > 0.3) input.moveUp = true;
    else if (ai.z < -0.3) input.moveDown = true;
  }

  const playerAttacking =
    opponent.action !== null &&
    (opponent.action.phase === 'windup' || opponent.action.phase === 'active');
  const playerRecovering =
    opponent.action !== null && opponent.action.phase === 'recovery';

  // React to player's Feint Bait! (Makes feints genuinely rewarding & breaks AI habit-read!)
  if (opponent.feint && dist < 2.2 && memory.decisionTimer <= 0.08 && Math.random() < 0.62) {
    // Knee feint baits AI to block Mid/Low (leaving Head open!), Shoulder feint baits High/Back-slide!
    memory.blockZone = opponent.feint.id === 'knee-feint' ? 'mid' : 'low';
    memory.blockHoldTimer = 0.38;
  }

  // Adaptive Counter AI: Immediately explode with a counter-strike right after landing a Just Block!
  const isAdapted = Boolean(adaptiveTelemetry?.isAdapted);
  const adaptLevel = adaptiveTelemetry?.adaptationLevel ?? 0;
  if (
    ai.justBlockCounterTimer > 0.2 &&
    dist < 1.95 &&
    ai.stamina >= 18 &&
    !ai.action &&
    (isAdapted || Math.random() < 0.45 + profile.reactionSkill * 0.4)
  ) {
    input.queuedAttack = chooseAttack(dist, ai, opponent, profile, true, signatureMove);
    memory.blockHoldTimer = 0;
    memory.attackCooldown = 0.42;
    return input;
  }

  // Fast Adaptive Just-Block interrupt: when Chung spams the adapted zone, react inside the Just-Block window!
  if (
    isAdapted &&
    adaptiveTelemetry &&
    playerAttacking &&
    opponent.action &&
    opponent.action.phase === 'windup' &&
    dist < 2.1 &&
    memory.blockHoldTimer <= 0
  ) {
    const incomingZone = COMBAT_ATTACKS[opponent.action.attackId].blockZoneRequired;
    const zoneBias = adaptiveTelemetry.aiGuardBias[incomingZone] ?? 0.33;
    const justBlockChance = Math.min(0.92, zoneBias * (0.65 + adaptLevel * 0.35));
    if (zoneBias >= 0.5 && Math.random() < justBlockChance) {
      memory.blockZone = incomingZone;
      memory.blockHoldTimer = 0.36;
      input.blockZone = incomingZone;
    }
  }

  if (memory.decisionTimer <= 0) {
    memory.decisionTimer = profile.decisionInterval * (0.8 + Math.random() * 0.4);

    // 1. Defensive 3-zone read or Counter against incoming player attack
    if (playerAttacking && opponent.action && dist < 2.08) {
      const incomingSpec = COMBAT_ATTACKS[opponent.action.attackId];
      const zoneBias = adaptiveTelemetry?.aiGuardBias[incomingSpec.blockZoneRequired] ?? 0.33;
      const effectiveGuardRate = Math.min(
        0.95,
        profile.guardRate + (isAdapted ? 0.28 * adaptLevel : 0)
      );
      const roll = Math.random();
      if (
        memory.attackCooldown <= 0 &&
        ai.stamina > 34 &&
        dist < 1.68 &&
        roll < profile.turningKickRate * (isAdapted ? 0.68 : 0.52)
      ) {
        input.queuedAttack =
          Math.random() < 0.4 && profile.id === 'olympian'
            ? 'dwi-huryeo-chagi'
            : 'dwit-chagi';
        memory.attackCooldown = 0.56 + (1 - profile.reactionSkill) * 0.48;
      } else if (roll < effectiveGuardRate) {
        // Higher-tier & adapted AI reads the exact block zone far more reliably!
        const readAccuracy = Math.min(
          0.96,
          0.45 + profile.reactionSkill * 0.48 + (isAdapted ? zoneBias * 0.35 : 0)
        );
        const readsCorrectZone = Math.random() < readAccuracy;
        if (readsCorrectZone) {
          memory.blockZone = incomingSpec.blockZoneRequired;
        } else if (adaptiveTelemetry) {
          // Biased guess toward the dominant zone Chung has been repeating
          const { high, mid, low } = adaptiveTelemetry.aiGuardBias;
          const r = Math.random();
          memory.blockZone = r < high ? 'high' : r < high + mid ? 'mid' : low > 0 ? 'low' : 'mid';
        } else {
          const zones: BlockZone[] = ['high', 'mid', 'low'];
          memory.blockZone = zones[Math.floor(Math.random() * zones.length)];
        }
        memory.blockHoldTimer = 0.34 + Math.random() * 0.22;
      } else if (
        memory.footworkCooldown <= 0 &&
        !nearEdge &&
        roll < effectiveGuardRate + profile.footworkRate * 0.45
      ) {
        input.queuedFootwork = Math.random() < 0.55 ? 'back-slide-1' : 'diag-retreat';
        memory.footworkCooldown = 0.75;
      }
    }
    // 2. Punish opponent whiff recovery!
    else if (playerRecovering && dist < 1.8 && memory.attackCooldown <= 0 && ai.stamina > 20) {
      if (Math.random() < Math.min(0.96, profile.reactionSkill + (isAdapted ? 0.16 : 0))) {
        input.queuedAttack = chooseAttack(dist, ai, opponent, profile, true, signatureMove);
        memory.attackCooldown = 0.42 + (1 - profile.reactionSkill) * 0.52;
      }
    }
    // 3. Proactive footwork, feints & offense
    else {
      const lowStamina = ai.stamina < 28 * profile.staminaDiscipline;
      const mustEngage = ai.passivityTimer > 3.5;

      // Occasional feint before attacking
      if (
        !lowStamina &&
        dist > 1.25 &&
        dist < 2.25 &&
        memory.attackCooldown <= 0.1 &&
        Math.random() < profile.feintRate * 0.22
      ) {
        const fRoll = Math.random();
        input.queuedFeint =
          fRoll < 0.42 ? 'knee-feint' : fRoll < 0.78 ? 'shoulder-feint' : 'bounce-feint';
      } else if (
        !lowStamina &&
        memory.footworkCooldown <= 0 &&
        dist > 1.85 &&
        Math.random() < profile.footworkRate * 0.4
      ) {
        input.queuedFootwork =
          dist > 2.4 ? 'forward-slide-2' : Math.random() < 0.5 ? 'forward-slide-1' : 'diag-advance';
        memory.footworkCooldown = 0.85;
      } else if (memory.attackCooldown <= 0 && (!lowStamina || mustEngage)) {
        const pressureBoost = oppBoundaryDist > 2.85 ? profile.ringCutAggression * 0.25 : 0;
        const attackChance =
          (mustEngage ? 0.85 : 0.34 + profile.reactionSkill * 0.24 + pressureBoost) *
          (trainingMode === 'spar' ? 0.52 : 1);

        if (dist <= 1.9 && Math.random() < attackChance) {
          input.queuedAttack = chooseAttack(dist, ai, opponent, profile, false, signatureMove);
          memory.attackCooldown =
            (trainingMode === 'spar' ? 1.1 : 0.48) + (1 - profile.reactionSkill) * 0.62;
        }
      }
    }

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
      } else {
        const r = Math.random();
        if (r < 0.45 + profile.ringCutAggression * 0.22) memory.intent = 'press';
        else if (r < 0.76) memory.intent = 'circle';
        else memory.intent = nearEdge ? 'press' : 'bait';
        memory.intentTimer = 0.42 + Math.random() * 0.42;
      }

      const strafeRoll = Math.random();
      memory.strafeDir = strafeRoll < 0.34 ? -1 : strafeRoll < 0.68 ? 1 : 0;
    }
  }

  if (memory.blockHoldTimer > 0 && memory.blockZone) {
    input.blockZone = memory.blockZone;
  }

  if (!nearEdge && !input.blockZone) {
    if (memory.intent === 'press') {
      if (dist > profile.preferredRange - 0.2) {
        if (towardOpponentLeft) input.moveLeft = true;
        else input.moveRight = true;
      }
    } else if (memory.intent === 'retreat' || memory.intent === 'bait') {
      if (dist < profile.preferredRange + 0.42) {
        if (towardOpponentLeft) input.moveRight = true;
        else input.moveLeft = true;
      }
    }

    if (memory.intent === 'circle' || Math.abs(dz) > 0.38) {
      if (opponent.z < ai.z - 0.16) input.moveUp = true;
      else if (opponent.z > ai.z + 0.16) input.moveDown = true;
      else if (memory.strafeDir < 0 && ai.z > -1.35) input.moveUp = true;
      else if (memory.strafeDir > 0 && ai.z < 1.35) input.moveDown = true;
    }
  }

  return input;
}

function chooseAttack(
  dist: number,
  ai: FighterState,
  opponent: FighterState,
  profile: AiArchetypeProfile,
  isPunish: boolean,
  signatureMove?: CombatAttackId
): CombatAttackId {
  if (
    signatureMove &&
    ai.stamina >= COMBAT_ATTACKS[signatureMove].staminaCost &&
    dist <= COMBAT_ATTACKS[signatureMove].range + 0.08 &&
    Math.random() < (isPunish ? 0.42 : 0.28)
  ) {
    return signatureMove;
  }

  if (dist < 1.05) {
    if (ai.stamina > 24 && isPunish && Math.random() < 0.35) return 'ap-chagi';
    return 'punch';
  }
  if (dist > 1.62) {
    if (ai.cutKickHoldTimer < 1.5 && Math.random() < 0.58) return 'cut-kick';
    if (ai.stamina > 28 && Math.random() < profile.turningKickRate) return 'tornado-kick';
    return 'dollyeo-chagi';
  }

  const candidates: Array<{ id: CombatAttackId; weight: number }> = [
    { id: 'dollyeo-chagi', weight: 32 },
    { id: 'ap-chagi', weight: 16 },
    { id: 'double-roundhouse', weight: 14 + profile.reactionSkill * 12 },
    {
      id: 'cut-kick',
      weight: ai.cutKickHoldTimer > 1.5 ? 2 : 14 + profile.ringCutAggression * 12,
    },
    {
      id: 'naeryeo-chagi',
      weight: opponent.activeBlockZone === 'mid' ? 38 : 16 + profile.feintRate * 14,
    },
    {
      id: 'dwit-chagi',
      weight: isPunish ? 30 * profile.turningKickRate + 8 : 14 * profile.turningKickRate,
    },
    {
      id: 'tornado-kick',
      weight: 10 * profile.turningKickRate,
    },
    {
      id: 'dwi-huryeo-chagi',
      weight: isPunish ? 24 * profile.turningKickRate : 8 * profile.turningKickRate,
    },
  ];

  if (signatureMove) {
    const sigEntry = candidates.find((c) => c.id === signatureMove);
    if (sigEntry) sigEntry.weight += 24;
  }

  const affordable = candidates.filter(
    (c) => ai.stamina >= COMBAT_ATTACKS[c.id].staminaCost
  );
  const pool =
    affordable.length > 0
      ? affordable
      : [{ id: 'punch' as CombatAttackId, weight: 1 }];

  const total = pool.reduce((sum, i) => sum + i.weight, 0);
  let pick = Math.random() * total;
  for (const item of pool) {
    pick -= item.weight;
    if (pick <= 0) return item.id;
  }
  return pool[0].id;
}
