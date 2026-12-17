import type {
  BeltRankId,
  OlympicTournamentState,
  TournamentMatchSlot,
  TournamentPlacement,
  TournamentSeed,
  TournamentStage,
} from '../../types/taekwondo';
import {
  OLYMPIC_CONTENDERS,
  OLYMPIC_R16_SEED_PAIRS,
  PLAYER_DEFAULT_STYLE,
  WT_OLYMPIC_RANKING_POINTS,
  type OlympicContenderTemplate,
} from '../../data/olympicTournament';

const STAGE_ORDER: readonly TournamentStage[] = ['r16', 'qf', 'sf', 'final'] as const;

const TIER_STRENGTH: Record<TournamentSeed['aiTier'], number> = {
  novice: 1.0,
  national: 1.35,
  'grand-prix': 1.75,
  olympic: 2.2,
};

/**
 * Simple deterministic Mulberry32 PRNG for reproducible draws/simulations when
 * no external RNG is injected.
 */
function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Selects 15 international contenders balanced across Olympic, Grand Prix, National,
 * and Novice tiers so the 16-player Olympic knockout delivers an authentic
 * R16 -> QF -> SF -> Gold Final escalating difficulty arc.
 */
function select15Contenders(
  weightClassId: string,
  rng: () => number
): OlympicContenderTemplate[] {
  const isWomen = weightClassId.toLowerCase().startsWith('w-');
  const preferredDivision = isWomen ? 'women' : 'men';

  const byTier = (tier: TournamentSeed['aiTier']): OlympicContenderTemplate[] => {
    const matching = OLYMPIC_CONTENDERS.filter(
      (c) => c.aiTier === tier && c.divisionAffinity === preferredDivision
    );
    const others = OLYMPIC_CONTENDERS.filter(
      (c) => c.aiTier === tier && c.divisionAffinity !== preferredDivision
    );
    return [...shuffleWithRng(matching, rng), ...shuffleWithRng(others, rng)];
  };

  // Pick 3 Olympic (Seeds #1–#3), 4 Grand Prix (#4–#7), 4 National (#9–#12), 4 Novice (#13–#16)
  // Player occupies Seed #8 so R16 faces #9 (National), QF likely #1 (Olympic), SF #4/#5 (GP), Final #2/#3 (Olympic)!
  const selected: OlympicContenderTemplate[] = [
    ...byTier('olympic').slice(0, 3),
    ...byTier('grand-prix').slice(0, 4),
    ...byTier('national').slice(0, 4),
    ...byTier('novice').slice(0, 4),
  ];

  // Sort strictly by worldRankPoints descending so seed numbers #1..#16 reflect world ranking accurately
  selected.sort((a, b) => b.worldRankPoints - a.worldRankPoints);
  return selected;
}

/**
 * Builds a complete 16-seed Olympic single-elimination knockout tournament
 * (15 match slots across R16, QF, SF, and Gold Final) starting in `'weigh-in'`.
 */
export function createOlympicTournament(
  weightClassId: string,
  playerName: string,
  playerBeltId: BeltRankId,
  seedRng?: () => number
): OlympicTournamentState {
  const rng = seedRng ?? createSeededRng(`${weightClassId}:${playerName}:${playerBeltId}`);
  const contenders = select15Contenders(weightClassId, rng);

  // Player enters as Seed #8 (exciting R16 #8 vs #9 opener -> QF vs #1 -> SF -> Gold Final)
  const playerSeedNumber = 8;
  const playerSeedId = 'player-seed';
  const cleanName = playerName.trim() || 'Dojang Challenger';

  const playerSeed: TournamentSeed = {
    id: playerSeedId,
    name: cleanName,
    nameZh: cleanName,
    nameKo: cleanName,
    countryCode: 'WT',
    countryFlag: '🥋',
    seedNumber: playerSeedNumber,
    aiTier: 'national',
    fightingStyle: PLAYER_DEFAULT_STYLE,
    signatureMove: 'dollyeo-chagi',
    worldRankPoints: 410,
    beltRankId: playerBeltId,
    isPlayer: true,
  };

  const seeds: TournamentSeed[] = [];
  let cIdx = 0;
  for (let seedNum = 1; seedNum <= 16; seedNum++) {
    if (seedNum === playerSeedNumber) {
      seeds.push(playerSeed);
    } else {
      const tpl = contenders[cIdx++];
      seeds.push({
        id: tpl.id,
        name: tpl.name,
        nameZh: tpl.nameZh,
        nameKo: tpl.nameKo,
        countryCode: tpl.countryCode,
        countryFlag: tpl.countryFlag,
        seedNumber: seedNum,
        aiTier: tpl.aiTier,
        fightingStyle: tpl.fightingStyle,
        signatureMove: tpl.signatureMove,
        worldRankPoints: tpl.worldRankPoints,
        beltRankId: tpl.beltRankId,
        isPlayer: false,
      });
    }
  }

  const seedByNumber = new Map<number, TournamentSeed>(
    seeds.map((s) => [s.seedNumber, s])
  );

  const matches: TournamentMatchSlot[] = [];

  // 8 Round-of-16 matches following official WT Olympic bracket ordering
  let playerOpeningMatchId = 'r16-1';
  OLYMPIC_R16_SEED_PAIRS.forEach(([highSeed, lowSeed], slotIndex) => {
    const chung = seedByNumber.get(highSeed)!;
    const hong = seedByNumber.get(lowSeed)!;
    const isPlayerMatch = chung.id === playerSeedId || hong.id === playerSeedId;
    const matchId = `r16-${slotIndex}`;
    if (isPlayerMatch) {
      playerOpeningMatchId = matchId;
    }
    matches.push({
      matchId,
      stage: 'r16',
      slotIndex,
      chungSeedId: chung.id,
      hongSeedId: hong.id,
      winnerSeedId: null,
      isPlayerMatch,
    });
  });

  // 4 Quarterfinals
  for (let slotIndex = 0; slotIndex < 4; slotIndex++) {
    matches.push({
      matchId: `qf-${slotIndex}`,
      stage: 'qf',
      slotIndex,
      chungSeedId: null,
      hongSeedId: null,
      winnerSeedId: null,
      isPlayerMatch: false,
    });
  }

  // 2 Semifinals
  for (let slotIndex = 0; slotIndex < 2; slotIndex++) {
    matches.push({
      matchId: `sf-${slotIndex}`,
      stage: 'sf',
      slotIndex,
      chungSeedId: null,
      hongSeedId: null,
      winnerSeedId: null,
      isPlayerMatch: false,
    });
  }

  // 1 Gold Medal Final
  matches.push({
    matchId: 'final-0',
    stage: 'final',
    slotIndex: 0,
    chungSeedId: null,
    hongSeedId: null,
    winnerSeedId: null,
    isPlayerMatch: false,
  });

  return {
    id: `olympic-${weightClassId}-${Math.floor(rng() * 1e6)}`,
    weightClassId,
    stage: 'r16',
    seeds,
    matches,
    playerSeedId,
    currentMatchId: playerOpeningMatchId,
    status: 'weigh-in',
    startedAt: new Date().toISOString(),
  };
}

/**
 * Transitions a freshly drawn bracket from official weigh-in into live competition.
 */
export function startTournamentFromWeighIn(
  state: OlympicTournamentState
): OlympicTournamentState {
  if (state.status !== 'weigh-in') return state;
  return {
    ...state,
    status: 'active',
  };
}

export function getSeedById(
  state: OlympicTournamentState,
  seedId: string | null | undefined
): TournamentSeed | null {
  if (!seedId) return null;
  return state.seeds.find((s) => s.id === seedId) ?? null;
}

export function getActivePlayerMatch(
  state: OlympicTournamentState
): TournamentMatchSlot | null {
  if (!state.currentMatchId) return null;
  return state.matches.find((m) => m.matchId === state.currentMatchId) ?? null;
}

export function getOpponentForPlayer(
  state: OlympicTournamentState
): TournamentSeed | null {
  const match = getActivePlayerMatch(state);
  if (!match) return null;
  const oppId =
    match.chungSeedId === state.playerSeedId ? match.hongSeedId : match.chungSeedId;
  return getSeedById(state, oppId);
}

export function getBracketMatchesByStage(
  state: OlympicTournamentState
): Record<TournamentStage, TournamentMatchSlot[]> {
  return {
    r16: state.matches
      .filter((m) => m.stage === 'r16')
      .sort((a, b) => a.slotIndex - b.slotIndex),
    qf: state.matches
      .filter((m) => m.stage === 'qf')
      .sort((a, b) => a.slotIndex - b.slotIndex),
    sf: state.matches
      .filter((m) => m.stage === 'sf')
      .sort((a, b) => a.slotIndex - b.slotIndex),
    final: state.matches
      .filter((m) => m.stage === 'final')
      .sort((a, b) => a.slotIndex - b.slotIndex),
  };
}

function getNextStage(stage: TournamentStage): TournamentStage | null {
  const idx = STAGE_ORDER.indexOf(stage);
  if (idx < 0 || idx >= STAGE_ORDER.length - 1) return null;
  return STAGE_ORDER[idx + 1];
}

function simulateAiBout(
  chung: TournamentSeed,
  hong: TournamentSeed,
  rng: () => number
): { winnerSeedId: string; scoreSummary: string } {
  const chungPower = TIER_STRENGTH[chung.aiTier] * 250 + chung.worldRankPoints;
  const hongPower = TIER_STRENGTH[hong.aiTier] * 250 + hong.worldRankPoints;
  const chungWinProb = Math.min(
    0.88,
    Math.max(0.12, chungPower / (chungPower + hongPower))
  );

  const chungWins = rng() < chungWinProb;
  const winnerSeedId = chungWins ? chung.id : hong.id;
  const swept = rng() < 0.58;

  if (swept) {
    const r1W = 8 + Math.floor(rng() * 8);
    const r1L = Math.max(0, r1W - 3 - Math.floor(rng() * 6));
    const r2W = 9 + Math.floor(rng() * 7);
    const r2L = Math.max(0, r2W - 3 - Math.floor(rng() * 6));
    const scoreSummary = chungWins
      ? `2-0 (${r1W}-${r1L}, ${r2W}-${r2L})`
      : `0-2 (${r1L}-${r1W}, ${r2L}-${r2W})`;
    return { winnerSeedId, scoreSummary };
  }

  const r1W = 7 + Math.floor(rng() * 6);
  const r1L = Math.max(1, r1W - 2 - Math.floor(rng() * 4));
  const r2W = 8 + Math.floor(rng() * 6);
  const r2L = Math.max(1, r2W - 2 - Math.floor(rng() * 4));
  const r3W = 9 + Math.floor(rng() * 6);
  const r3L = Math.max(2, r3W - 1 - Math.floor(rng() * 4));
  const scoreSummary = chungWins
    ? `2-1 (${r1W}-${r1L}, ${r2L}-${r2W}, ${r3W}-${r3L})`
    : `1-2 (${r1L}-${r1W}, ${r2W}-${r2L}, ${r3L}-${r3W})`;
  return { winnerSeedId, scoreSummary };
}

function getEliminationPlacement(stageLost: TournamentStage): TournamentPlacement {
  switch (stageLost) {
    case 'final':
      return 'silver';
    case 'sf':
      return 'bronze'; // Official WT Olympic dual-bronze standard
    case 'qf':
      return 'qf';
    case 'r16':
    default:
      return 'r16';
  }
}

/**
 * Records the player's completed bout in the current tournament stage, realistically
 * simulates all sibling bouts in that stage, propagates winners cleanly into the
 * next knockout stage (with zero orphaned slots), and resolves champion/medal status.
 */
export function recordPlayerTournamentMatchResult(
  state: OlympicTournamentState,
  result: { playerWon: boolean; scoreSummary: string },
  rng?: () => number
): OlympicTournamentState {
  if (state.status === 'champion' || state.status === 'eliminated') {
    return state;
  }

  const activeMatch = getActivePlayerMatch(state);
  if (!activeMatch) return state;

  const simRng =
    rng ?? createSeededRng(`${state.id}:${state.stage}:${activeMatch.matchId}:${result.scoreSummary}`);
  const currentStage = state.stage;
  const seedMap = new Map<string, TournamentSeed>(state.seeds.map((s) => [s.id, s]));

  // Clone matches immutably
  const updatedMatches: TournamentMatchSlot[] = state.matches.map((m) => ({ ...m }));

  // 1. Resolve player's match and simulate all sibling bouts in currentStage
  for (const slot of updatedMatches) {
    if (slot.stage !== currentStage) continue;

    if (slot.matchId === activeMatch.matchId) {
      const oppId =
        slot.chungSeedId === state.playerSeedId ? slot.hongSeedId : slot.chungSeedId;
      slot.winnerSeedId = result.playerWon ? state.playerSeedId : oppId;
      slot.scoreSummary = result.scoreSummary;
    } else if (!slot.winnerSeedId && slot.chungSeedId && slot.hongSeedId) {
      const chung = seedMap.get(slot.chungSeedId);
      const hong = seedMap.get(slot.hongSeedId);
      if (chung && hong) {
        const sim = simulateAiBout(chung, hong, simRng);
        slot.winnerSeedId = sim.winnerSeedId;
        slot.scoreSummary = sim.scoreSummary;
      }
    }
  }

  // 2. Propagate all currentStage winners cleanly into nextStage slots
  const nextStage = getNextStage(currentStage);
  let nextPlayerMatchId: string | null = null;

  if (nextStage) {
    const currentStageSlots = updatedMatches
      .filter((m) => m.stage === currentStage)
      .sort((a, b) => a.slotIndex - b.slotIndex);

    for (const slot of currentStageSlots) {
      const targetSlotIndex = Math.floor(slot.slotIndex / 2);
      const targetMatch = updatedMatches.find(
        (m) => m.stage === nextStage && m.slotIndex === targetSlotIndex
      );
      if (!targetMatch) continue;

      if (slot.slotIndex % 2 === 0) {
        targetMatch.chungSeedId = slot.winnerSeedId;
      } else {
        targetMatch.hongSeedId = slot.winnerSeedId;
      }

      if (
        result.playerWon &&
        slot.winnerSeedId === state.playerSeedId
      ) {
        targetMatch.isPlayerMatch = true;
        nextPlayerMatchId = targetMatch.matchId;
      }
    }
  }

  // 3. Resolve terminal placement or advance player cleanly into next stage
  if (result.playerWon) {
    if (currentStage === 'final') {
      return {
        ...state,
        matches: updatedMatches,
        currentMatchId: null,
        status: 'champion',
        placement: 'gold',
      };
    }

    return {
      ...state,
      stage: nextStage!,
      matches: updatedMatches,
      currentMatchId: nextPlayerMatchId,
      status: 'active',
    };
  }

  // Player was eliminated: resolve official WT Olympic placement (Final -> Silver, SF -> Bronze, QF -> qf, R16 -> r16)
  return {
    ...state,
    matches: updatedMatches,
    currentMatchId: null,
    status: 'eliminated',
    placement: getEliminationPlacement(currentStage),
  };
}

export function getMedalFromPlacement(
  placement: TournamentPlacement | undefined
): 'gold' | 'silver' | 'bronze' | null {
  if (placement === 'gold' || placement === 'silver' || placement === 'bronze') {
    return placement;
  }
  return null;
}

export function getRankingPointsForPlacement(
  placement: TournamentPlacement | undefined
): number {
  if (!placement) return 0;
  return WT_OLYMPIC_RANKING_POINTS[placement] ?? 0;
}
