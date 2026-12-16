import type {
  Corner,
  FighterRoundStats,
  GamJeomReason,
  IVRAppealRequest,
  IVRAppealResult,
  KyorugiTechniqueId,
  MatchState,
  RoundLogEvent,
  RoundState,
  WinReason,
} from '../../types/taekwondo';

/* -------------------------------------------------------------------------- */
/*  WORLD TAEKWONDO (WT) OLYMPIC BEST-OF-3 KYORUGI PURE RULES ENGINE          */
/* -------------------------------------------------------------------------- */

export const WT_KYORUGI_CONSTANTS = {
  PTG_POINT_GAP: 12,
  MAX_GAMJEOM_PER_ROUND: 5,
  ROUNDS_TO_WIN_MATCH: 2,
  MAX_ROUNDS: 3,
  DEFAULT_ROUND_DURATION_SEC: 120,
  INITIAL_IVR_QUOTA: 1,
} as const;

export const WT_TECHNIQUE_POINTS: Record<KyorugiTechniqueId, 1 | 2 | 3 | 4 | 5> = {
  punch: 1,
  'body-kick': 2,
  'cut-kick': 2,
  'head-kick': 3,
  'turn-body-kick': 4,
  'turn-head-kick': 5,
};

let eventCounter = 0;

function nextEventId(): string {
  eventCounter += 1;
  return `evt-${eventCounter}`;
}

export function getOpponentCorner(corner: Corner): Corner {
  return corner === 'chung' ? 'hong' : 'chung';
}

export function getTechniquePoints(
  techniqueId: KyorugiTechniqueId
): 1 | 2 | 3 | 4 | 5 {
  return WT_TECHNIQUE_POINTS[techniqueId];
}

export function isTurningTechnique(techniqueId: KyorugiTechniqueId): boolean {
  return techniqueId === 'turn-body-kick' || techniqueId === 'turn-head-kick';
}

export function createEmptyFighterStats(): FighterRoundStats {
  return {
    score: 0,
    gamJeom: 0,
    pssHits: 0,
    turningKickPoints: 0,
    highValueCounts: {
      pt5: 0,
      pt4: 0,
      pt3: 0,
      pt2: 0,
      pt1: 0,
    },
    techPoints: 0,
  };
}

export function createRoundState(
  roundNumber: 1 | 2 | 3,
  durationSec: number
): RoundState {
  return {
    roundNumber,
    durationSec,
    timeRemainingSec: durationSec,
    status: 'ready',
    chung: createEmptyFighterStats(),
    hong: createEmptyFighterStats(),
    winner: null,
    winReason: null,
  };
}

export interface CreateMatchOptions {
  matchId?: string;
  weightClassId?: string;
  roundDurationSec?: number;
  startImmediately?: boolean;
}

export function createMatchState(options: CreateMatchOptions = {}): MatchState {
  const duration =
    options.roundDurationSec ?? WT_KYORUGI_CONSTANTS.DEFAULT_ROUND_DURATION_SEC;
  const round1 = createRoundState(1, duration);
  if (options.startImmediately) {
    round1.status = 'active';
  }

  return {
    matchId: options.matchId ?? `wt-match-${Date.now()}`,
    weightClassId: options.weightClassId ?? 'm-68',
    roundDurationSec: duration,
    currentRound: 1,
    rounds: [round1],
    roundsWon: { chung: 0, hong: 0 },
    ivrRemaining: {
      chung: WT_KYORUGI_CONSTANTS.INITIAL_IVR_QUOTA,
      hong: WT_KYORUGI_CONSTANTS.INITIAL_IVR_QUOTA,
    },
    status: options.startImmediately ? 'in-progress' : 'setup',
    winner: null,
    winReason: null,
    log: [],
  };
}

export function getCurrentRoundState(match: MatchState): RoundState {
  return match.rounds[match.currentRound - 1];
}

function replaceCurrentRound(
  match: MatchState,
  nextRound: RoundState
): RoundState[] {
  return match.rounds.map((r, idx) =>
    idx === match.currentRound - 1 ? nextRound : r
  );
}

/**
 * Transitions the current round to 'active' (Referee calls "Si-jak!").
 */
export function startRound(match: MatchState): MatchState {
  if (match.status === 'finished') return match;
  const current = getCurrentRoundState(match);
  if (!current || current.status === 'ended') return match;

  const updatedRound: RoundState = {
    ...current,
    status: 'active',
  };

  return {
    ...match,
    status: 'in-progress',
    rounds: replaceCurrentRound(match, updatedRound),
  };
}

/**
 * Creates and activates the next round (2 or 3) when match is 'between-rounds'.
 * Scores and Gam-jeom reset strictly to 0–0 per WT Best-of-3 format.
 */
export function advanceToNextRound(
  match: MatchState,
  startImmediately = true
): MatchState {
  if (match.status === 'finished') return match;
  if (match.currentRound >= WT_KYORUGI_CONSTANTS.MAX_ROUNDS) return match;

  const nextNum = (match.currentRound + 1) as 2 | 3;
  const nextRound = createRoundState(nextNum, match.roundDurationSec);
  if (startImmediately) {
    nextRound.status = 'active';
  }

  return {
    ...match,
    currentRound: nextNum,
    rounds: [...match.rounds, nextRound],
    status: startImmediately ? 'in-progress' : 'setup',
  };
}

/**
 * Resolves a tied round under the exact WT Best-of-3 Tie-Breaker hierarchy:
 * 1. Most points scored by turning kicks (4pt / 5pt kicks)
 * 2. Highest-value technique counts in descending order (5 > 4 > 3 > 2 > 1)
 * 3. Higher number of PSS registered sensor hits
 * 4. Fewer Gam-jeom penalties received
 * 5. Superiority (Woo-se-girok): higher technical points, then explicit superiority fallback
 */
export function resolveRoundTiebreaker(
  round: RoundState,
  superiorityFallback: Corner = 'chung'
): { winner: Corner; reason: string } {
  const c = round.chung;
  const h = round.hong;

  // 1. Most turning kick points
  if (c.turningKickPoints !== h.turningKickPoints) {
    const winner: Corner = c.turningKickPoints > h.turningKickPoints ? 'chung' : 'hong';
    return {
      winner,
      reason: `Turning Kick Points (${c.turningKickPoints} vs ${h.turningKickPoints})`,
    };
  }

  // 2. Highest-value techniques: 5 > 4 > 3 > 2 > 1
  const tiers: Array<{ key: keyof FighterRoundStats['highValueCounts']; label: string }> = [
    { key: 'pt5', label: '5-pt Turning Head Kicks' },
    { key: 'pt4', label: '4-pt Turning Body Kicks' },
    { key: 'pt3', label: '3-pt Head Kicks' },
    { key: 'pt2', label: '2-pt Body Kicks' },
    { key: 'pt1', label: '1-pt Punches' },
  ];
  for (const tier of tiers) {
    const cv = c.highValueCounts[tier.key];
    const hv = h.highValueCounts[tier.key];
    if (cv !== hv) {
      const winner: Corner = cv > hv ? 'chung' : 'hong';
      return {
        winner,
        reason: `Higher Value Technique — ${tier.label} (${cv} vs ${hv})`,
      };
    }
  }

  // 3. Higher number of PSS registered hits
  if (c.pssHits !== h.pssHits) {
    const winner: Corner = c.pssHits > h.pssHits ? 'chung' : 'hong';
    return {
      winner,
      reason: `PSS Registered Hits (${c.pssHits} vs ${h.pssHits})`,
    };
  }

  // 4. Fewer Gam-jeom penalties
  if (c.gamJeom !== h.gamJeom) {
    const winner: Corner = c.gamJeom < h.gamJeom ? 'chung' : 'hong';
    return {
      winner,
      reason: `Fewer Gam-jeom Penalties (${c.gamJeom} vs ${h.gamJeom})`,
    };
  }

  // 5. Superiority (Woo-se-girok)
  if (c.techPoints !== h.techPoints) {
    const winner: Corner = c.techPoints > h.techPoints ? 'chung' : 'hong';
    return {
      winner,
      reason: `Superiority — Technical Points (${c.techPoints} vs ${h.techPoints})`,
    };
  }

  return {
    winner: superiorityFallback,
    reason: `Referee & Judges Superiority (Woo-se-girok)`,
  };
}

function finalizeRoundWithWinner(
  match: MatchState,
  round: RoundState,
  winner: Corner,
  winReason: WinReason,
  tiebreakerReason?: string,
  extraEvents: RoundLogEvent[] = []
): MatchState {
  const endedRound: RoundState = {
    ...round,
    status: 'ended',
    winner,
    winReason,
    ...(tiebreakerReason ? { tiebreakerReason } : {}),
  };

  const nextRoundsWon = {
    chung: match.roundsWon.chung + (winner === 'chung' ? 1 : 0),
    hong: match.roundsWon.hong + (winner === 'hong' ? 1 : 0),
  };

  const endEvent: RoundLogEvent = {
    id: nextEventId(),
    round: round.roundNumber,
    timeRemainingSec: round.timeRemainingSec,
    corner: winner,
    type: 'round-end',
    description: tiebreakerReason
      ? `Round ${round.roundNumber} won by ${winner.toUpperCase()} (${winReason}: ${tiebreakerReason})`
      : `Round ${round.roundNumber} won by ${winner.toUpperCase()} (${winReason}, ${round.chung.score}–${round.hong.score})`,
  };

  const matchWon =
    nextRoundsWon[winner] >= WT_KYORUGI_CONSTANTS.ROUNDS_TO_WIN_MATCH ||
    round.roundNumber >= WT_KYORUGI_CONSTANTS.MAX_ROUNDS;

  const finalMatchWinner: Corner | null = matchWon
    ? nextRoundsWon.chung >= nextRoundsWon.hong
      ? 'chung'
      : 'hong'
    : null;

  return {
    ...match,
    rounds: replaceCurrentRound(match, endedRound),
    roundsWon: nextRoundsWon,
    status: matchWon ? 'finished' : 'between-rounds',
    winner: finalMatchWinner,
    winReason: matchWon ? winReason : null,
    log: [...match.log, ...extraEvents, endEvent],
  };
}

function checkImmediateRoundStoppage(
  match: MatchState,
  round: RoundState,
  newEvents: RoundLogEvent[]
): MatchState {
  // 1. Check 5 Gam-jeom forfeiture (PUN) first
  if (round.chung.gamJeom >= WT_KYORUGI_CONSTANTS.MAX_GAMJEOM_PER_ROUND) {
    return finalizeRoundWithWinner(match, round, 'hong', 'PUN', undefined, newEvents);
  }
  if (round.hong.gamJeom >= WT_KYORUGI_CONSTANTS.MAX_GAMJEOM_PER_ROUND) {
    return finalizeRoundWithWinner(match, round, 'chung', 'PUN', undefined, newEvents);
  }

  // 2. Check 12-point Point Gap (PTG)
  const diff = round.chung.score - round.hong.score;
  if (Math.abs(diff) >= WT_KYORUGI_CONSTANTS.PTG_POINT_GAP) {
    const leader: Corner = diff > 0 ? 'chung' : 'hong';
    return finalizeRoundWithWinner(match, round, leader, 'PTG', undefined, newEvents);
  }

  return {
    ...match,
    rounds: replaceCurrentRound(match, round),
    log: [...match.log, ...newEvents],
  };
}

function applyPointsToStats(
  stats: FighterRoundStats,
  points: 1 | 2 | 3 | 4 | 5,
  isTurning: boolean,
  countPssHit: boolean
): FighterRoundStats {
  const key = `pt${points}` as keyof FighterRoundStats['highValueCounts'];
  return {
    ...stats,
    score: stats.score + points,
    techPoints: stats.techPoints + points,
    pssHits: stats.pssHits + (countPssHit ? 1 : 0),
    turningKickPoints: stats.turningKickPoints + (isTurning ? points : 0),
    highValueCounts: {
      ...stats.highValueCounts,
      [key]: stats.highValueCounts[key] + 1,
    },
  };
}

/**
 * Records a valid WT scoring technique (1–5 pts) for Chung or Hong.
 * Automatically checks 12-point Point Gap (PTG) and Best-of-3 match win!
 */
export function recordScoringTechnique(
  match: MatchState,
  corner: Corner,
  techniqueId: KyorugiTechniqueId,
  options?: { pssHit?: boolean; description?: string }
): MatchState {
  if (match.status !== 'in-progress') return match;
  const round = getCurrentRoundState(match);
  if (!round || round.status !== 'active') return match;

  const points = getTechniquePoints(techniqueId);
  const turning = isTurningTechnique(techniqueId);
  // All valid kicks strike electronic PSS sensors; punches default to judge-confirmed (or explicit pssHit)
  const countPssHit = options?.pssHit ?? techniqueId !== 'punch';

  const updatedRound: RoundState = {
    ...round,
    [corner]: applyPointsToStats(round[corner], points, turning, countPssHit),
  };

  const event: RoundLogEvent = {
    id: nextEventId(),
    round: round.roundNumber,
    timeRemainingSec: round.timeRemainingSec,
    corner,
    type: 'score',
    techniqueId,
    pointsAwarded: points,
    description:
      options?.description ??
      `${corner.toUpperCase()} scores +${points} pts (${techniqueId})`,
  };

  return checkImmediateRoundStoppage(match, updatedRound, [event]);
}

/**
 * Increments a corner's PSS sensor hit count (e.g., for registered contact telemetry).
 */
export function recordPssContact(match: MatchState, corner: Corner): MatchState {
  if (match.status !== 'in-progress') return match;
  const round = getCurrentRoundState(match);
  if (!round || round.status !== 'active') return match;

  const updatedRound: RoundState = {
    ...round,
    [corner]: {
      ...round[corner],
      pssHits: round[corner].pssHits + 1,
    },
  };

  return {
    ...match,
    rounds: replaceCurrentRound(match, updatedRound),
  };
}

/**
 * Assesses a WT Gam-jeom penalty against `penalizedCorner`:
 * - Increments `penalizedCorner.gamJeom` by 1
 * - Awards +1 point directly to `opponent.score`
 * - Immediately awards round to opponent by PUN if `gamJeom >= 5`
 * - Checks 12-point PTG if opponent's new score creates a >=12 lead
 */
export function recordGamJeom(
  match: MatchState,
  penalizedCorner: Corner,
  reason: GamJeomReason,
  description?: string
): MatchState {
  if (match.status !== 'in-progress') return match;
  const round = getCurrentRoundState(match);
  if (!round || round.status !== 'active') return match;

  const opponent = getOpponentCorner(penalizedCorner);

  const updatedRound: RoundState = {
    ...round,
    [penalizedCorner]: {
      ...round[penalizedCorner],
      gamJeom: round[penalizedCorner].gamJeom + 1,
    },
    [opponent]: {
      ...round[opponent],
      score: round[opponent].score + 1,
    },
  };

  const event: RoundLogEvent = {
    id: nextEventId(),
    round: round.roundNumber,
    timeRemainingSec: round.timeRemainingSec,
    corner: penalizedCorner,
    type: 'gam-jeom',
    gamJeomReason: reason,
    pointsAwarded: 1,
    description:
      description ??
      `Gam-jeom on ${penalizedCorner.toUpperCase()} (${reason}) — +1 pt to ${opponent.toUpperCase()}`,
  };

  return checkImmediateRoundStoppage(match, updatedRound, [event]);
}

/**
 * Ends the active round upon clock expiry (0:00) using PTF or full WT Tie-Breaker hierarchy.
 */
export function endCurrentRound(
  match: MatchState,
  superiorityFallback: Corner = 'chung'
): MatchState {
  if (match.status === 'finished') return match;
  const round = getCurrentRoundState(match);
  if (!round || round.status === 'ended') return match;

  if (round.chung.score !== round.hong.score) {
    const winner: Corner = round.chung.score > round.hong.score ? 'chung' : 'hong';
    return finalizeRoundWithWinner(match, round, winner, 'PTF');
  }

  const tieResult = resolveRoundTiebreaker(round, superiorityFallback);
  return finalizeRoundWithWinner(
    match,
    round,
    tieResult.winner,
    'TIEBREAKER',
    tieResult.reason
  );
}

/**
 * Advances the active round clock by `deltaSec` seconds; automatically ends round at 0.
 */
export function tickRoundClock(
  match: MatchState,
  deltaSec: number,
  superiorityFallback: Corner = 'chung'
): MatchState {
  if (match.status !== 'in-progress' || deltaSec <= 0) return match;
  const round = getCurrentRoundState(match);
  if (!round || round.status !== 'active') return match;

  const remaining = Math.max(0, round.timeRemainingSec - deltaSec);
  const tickedRound: RoundState = {
    ...round,
    timeRemainingSec: remaining,
  };

  const nextMatch: MatchState = {
    ...match,
    rounds: replaceCurrentRound(match, tickedRound),
  };

  if (remaining <= 0) {
    return endCurrentRound(nextMatch, superiorityFallback);
  }

  return nextMatch;
}

/**
 * Referee Stops Contest (RSC) or Withdrawal (WDR) immediate match victory.
 */
export function endMatchByStoppage(
  match: MatchState,
  winner: Corner,
  winReason: 'RSC' | 'WDR' = 'RSC',
  note?: string
): MatchState {
  if (match.status === 'finished') return match;
  const round = getCurrentRoundState(match);
  const endedRound: RoundState = {
    ...round,
    status: 'ended',
    winner,
    winReason,
  };

  const event: RoundLogEvent = {
    id: nextEventId(),
    round: round.roundNumber,
    timeRemainingSec: round.timeRemainingSec,
    corner: winner,
    type: 'round-end',
    description:
      note ?? `Match awarded to ${winner.toUpperCase()} by ${winReason}`,
  };

  return {
    ...match,
    rounds: replaceCurrentRound(match, endedRound),
    roundsWon: {
      ...match.roundsWon,
      [winner]: WT_KYORUGI_CONSTANTS.ROUNDS_TO_WIN_MATCH,
    },
    status: 'finished',
    winner,
    winReason,
    log: [...match.log, event],
  };
}

/**
 * Resolves an Instant Video Replay (IVR) coach challenge under WT Article 21:
 * - Requires at least 1 IVR card remaining for the requesting corner.
 * - If `videoConfirmed === true`: Call is OVERTURNED (points/penalty adjusted) AND IVR quota is RETAINED!
 * - If `videoConfirmed === false`: Original call stands AND IVR quota card is CONSUMED (-1)!
 */
export function resolveIVRAppeal(
  match: MatchState,
  request: IVRAppealRequest,
  videoConfirmed: boolean
): { match: MatchState; result: IVRAppealResult } {
  const currentQuota = match.ivrRemaining[request.corner];
  if (currentQuota <= 0) {
    return {
      match,
      result: {
        upheld: false,
        summary: `${request.corner.toUpperCase()} has no IVR Quota Cards remaining.`,
        quotaRemaining: 0,
      },
    };
  }

  const round = getCurrentRoundState(match);
  if (!round) {
    return {
      match,
      result: {
        upheld: false,
        summary: 'No active round available for IVR review.',
        quotaRemaining: currentQuota,
      },
    };
  }

  // REJECTED APPEAL: original call stands, quota consumed!
  if (!videoConfirmed) {
    const remainingQuota = Math.max(0, currentQuota - 1);
    const rejectEvent: RoundLogEvent = {
      id: nextEventId(),
      round: round.roundNumber,
      timeRemainingSec: round.timeRemainingSec,
      corner: request.corner,
      type: 'ivr-upheld',
      description: `IVR Rejected (${request.corner.toUpperCase()}): ${request.reason} — Original ruling stands; IVR card forfeited.`,
    };

    const nextMatch: MatchState = {
      ...match,
      ivrRemaining: {
        ...match.ivrRemaining,
        [request.corner]: remainingQuota,
      },
      log: [...match.log, rejectEvent],
    };

    return {
      match: nextMatch,
      result: {
        upheld: false,
        summary: `IVR Appeal Rejected: Original call stands. ${request.corner.toUpperCase()} forfeits IVR Card.`,
        quotaRemaining: remainingQuota,
      },
    };
  }

  // UPHELD APPEAL: overturn call & RETAIN IVR quota card!
  const corner = request.corner;
  const opponent = getOpponentCorner(corner);
  let updatedRound: RoundState = {
    ...round,
    chung: { ...round.chung, highValueCounts: { ...round.chung.highValueCounts } },
    hong: { ...round.hong, highValueCounts: { ...round.hong.highValueCounts } },
  };
  let summary = '';

  switch (request.appealType) {
    case 'add-head-kick': {
      const pts = (request.pointsDelta === 5 ? 5 : 3) as 3 | 5;
      updatedRound[corner] = applyPointsToStats(
        updatedRound[corner],
        pts,
        pts === 5,
        true
      );
      summary = `IVR Upheld! +${pts} pts head kick awarded to ${corner.toUpperCase()}. IVR Card retained.`;
      break;
    }
    case 'add-turning-bonus': {
      const bonus = request.pointsDelta ?? 2;
      const stats = updatedRound[corner];
      const nextHvc = { ...stats.highValueCounts };
      let addedTurningTotal = bonus;
      // Upgrade a prior 3pt->5pt or 2pt->4pt if present so tie-breaker counts stay exact
      if (nextHvc.pt3 > 0) {
        nextHvc.pt3 -= 1;
        nextHvc.pt5 += 1;
        addedTurningTotal = 5;
      } else if (nextHvc.pt2 > 0) {
        nextHvc.pt2 -= 1;
        nextHvc.pt4 += 1;
        addedTurningTotal = 4;
      }
      updatedRound[corner] = {
        ...stats,
        score: stats.score + bonus,
        techPoints: stats.techPoints + bonus,
        turningKickPoints: stats.turningKickPoints + addedTurningTotal,
        highValueCounts: nextHvc,
      };
      summary = `IVR Upheld! +${bonus} pt turning kick technical bonus awarded to ${corner.toUpperCase()}. IVR Card retained.`;
      break;
    }
    case 'cancel-gam-jeom': {
      const hadGamJeom = updatedRound[corner].gamJeom > 0;
      if (hadGamJeom) {
        updatedRound[corner] = {
          ...updatedRound[corner],
          gamJeom: Math.max(0, updatedRound[corner].gamJeom - 1),
        };
        updatedRound[opponent] = {
          ...updatedRound[opponent],
          score: Math.max(0, updatedRound[opponent].score - 1),
        };
      }
      summary = hadGamJeom
        ? `IVR Upheld! Gam-jeom on ${corner.toUpperCase()} cancelled (-1 pt from ${opponent.toUpperCase()}). IVR Card retained.`
        : `IVR Upheld! No active Gam-jeom to cancel. IVR Card retained.`;
      break;
    }
    case 'add-gam-jeom-opponent':
    case 'boundary-review': {
      const penalized = request.targetCorner ?? opponent;
      const beneficiary = getOpponentCorner(penalized);
      updatedRound[penalized] = {
        ...updatedRound[penalized],
        gamJeom: updatedRound[penalized].gamJeom + 1,
      };
      updatedRound[beneficiary] = {
        ...updatedRound[beneficiary],
        score: updatedRound[beneficiary].score + 1,
      };
      summary = `IVR Upheld! Gam-jeom assessed on ${penalized.toUpperCase()} (+1 pt to ${beneficiary.toUpperCase()}). IVR Card retained.`;
      break;
    }
  }

  const overturnEvent: RoundLogEvent = {
    id: nextEventId(),
    round: round.roundNumber,
    timeRemainingSec: round.timeRemainingSec,
    corner,
    type: 'ivr-overturn',
    description: summary,
  };

  // Re-evaluate immediate stoppages (12pt PTG / 5 Gam-jeom PUN) if round is active
  const nextMatch =
    round.status === 'active'
      ? checkImmediateRoundStoppage(match, updatedRound, [overturnEvent])
      : {
          ...match,
          rounds: replaceCurrentRound(match, updatedRound),
          log: [...match.log, overturnEvent],
        };

  return {
    match: nextMatch,
    result: {
      upheld: true,
      summary,
      quotaRemaining: currentQuota, // Retained on successful appeal!
    },
  };
}
