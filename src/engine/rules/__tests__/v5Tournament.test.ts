import { describe, expect, it } from 'vitest';
import {
  OLYMPIC_CONTENDERS,
  OLYMPIC_R16_SEED_PAIRS,
  VALID_TOURNAMENT_ATTACK_IDS,
  WT_OLYMPIC_RANKING_POINTS,
} from '../../../data/olympicTournament';
import { OLYMPIC_WEIGHT_CLASSES } from '../../../data/kyorugiRules';
import { getBeltById } from '../../../data/curriculum';
import {
  createOlympicTournament,
  getActivePlayerMatch,
  getBracketMatchesByStage,
  getMedalFromPlacement,
  getOpponentForPlayer,
  getRankingPointsForPlacement,
  getSeedById,
  recordPlayerTournamentMatchResult,
  startTournamentFromWeighIn,
} from '../tournamentEngine';

function createLinearRng(seed = 0.42): () => number {
  let x = seed;
  return () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
}

describe('v5.0 Olympic 16-Player Knockout Roster & Tournament Engine', () => {
  it('provides 24 curated international Olympic contenders with valid WT moves, belts, flags, and trilingual styles', () => {
    expect(OLYMPIC_CONTENDERS).toHaveLength(24);
    expect(new Set(OLYMPIC_CONTENDERS.map((c) => c.id)).size).toBe(24);

    const validAttacks = new Set<string>(VALID_TOURNAMENT_ATTACK_IDS);
    const countries = new Set<string>();
    const tiers = new Set<string>();

    for (const c of OLYMPIC_CONTENDERS) {
      expect(c.name.trim().length).toBeGreaterThan(2);
      expect(c.nameZh.trim().length).toBeGreaterThan(1);
      expect(c.nameKo.trim().length).toBeGreaterThan(1);
      expect(c.countryCode).toMatch(/^[A-Z]{3}$/);
      expect(c.countryFlag.length).toBeGreaterThan(0);
      expect(validAttacks.has(c.signatureMove), `${c.id} signatureMove ${c.signatureMove}`).toBe(true);
      expect(getBeltById(c.beltRankId), `${c.id} beltRankId`).toBeDefined();
      expect(c.worldRankPoints).toBeGreaterThan(0);
      expect(c.fightingStyle.zh.trim().length).toBeGreaterThan(4);
      expect(c.fightingStyle.en.trim().length).toBeGreaterThan(4);
      expect(c.fightingStyle.ko.trim().length).toBeGreaterThan(4);
      countries.add(c.countryCode);
      tiers.add(c.aiTier);
    }

    expect(countries.size).toBeGreaterThanOrEqual(18);
    expect(tiers).toEqual(new Set(['novice', 'national', 'grand-prix', 'olympic']));

    expect(WT_OLYMPIC_RANKING_POINTS).toEqual({
      gold: 200,
      silver: 120,
      bronze: 72,
      qf: 43,
      r16: 20,
    });
  });

  it('builds a valid 16-seed Olympic knockout bracket with 15 match slots across 4 stages for all 8 weight classes', () => {
    for (const wc of OLYMPIC_WEIGHT_CLASSES) {
      const t = createOlympicTournament(wc.id, 'Lee Min-ho', '1-dan', createLinearRng(0.31));

      expect(t.weightClassId).toBe(wc.id);
      expect(t.status).toBe('weigh-in');
      expect(t.stage).toBe('r16');
      expect(t.seeds).toHaveLength(16);
      expect(t.matches).toHaveLength(15);

      const seedNumbers = t.seeds.map((s) => s.seedNumber);
      expect(seedNumbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);

      const playerSeeds = t.seeds.filter((s) => s.isPlayer);
      expect(playerSeeds).toHaveLength(1);
      expect(playerSeeds[0].id).toBe(t.playerSeedId);
      expect(playerSeeds[0].seedNumber).toBe(8);

      const byStage = getBracketMatchesByStage(t);
      expect(byStage.r16).toHaveLength(8);
      expect(byStage.qf).toHaveLength(4);
      expect(byStage.sf).toHaveLength(2);
      expect(byStage.final).toHaveLength(1);

      // Verify exact WT Olympic seed pairings in R16 and unique participation of all 16 seeds
      const r16Participants = new Set<string>();
      byStage.r16.forEach((slot, idx) => {
        const chung = getSeedById(t, slot.chungSeedId)!;
        const hong = getSeedById(t, slot.hongSeedId)!;
        expect([chung.seedNumber, hong.seedNumber]).toEqual(OLYMPIC_R16_SEED_PAIRS[idx]);
        expect(chung.id).not.toBe(hong.id);
        r16Participants.add(chung.id);
        r16Participants.add(hong.id);
      });
      expect(r16Participants.size).toBe(16);

      // Weigh-in -> Active transition
      const active = startTournamentFromWeighIn(t);
      expect(active.status).toBe('active');
      expect(t.status).toBe('weigh-in'); // immutable

      const activeMatch = getActivePlayerMatch(active);
      expect(activeMatch).not.toBeNull();
      expect(activeMatch!.matchId).toBe('r16-1');
      expect(activeMatch!.isPlayerMatch).toBe(true);

      const opponent = getOpponentForPlayer(active);
      expect(opponent).not.toBeNull();
      expect(opponent!.seedNumber).toBe(9);
      expect(opponent!.isPlayer).toBe(false);
    }
  });

  it('runs a complete R16 -> QF -> SF -> Gold Final champion campaign with zero orphaned bracket slots', () => {
    const rng = createLinearRng(0.17);
    let t = createOlympicTournament('m-68', 'Kim Champion', '2-dan', rng);
    t = startTournamentFromWeighIn(t);

    // 1. Win R16
    t = recordPlayerTournamentMatchResult(t, { playerWon: true, scoreSummary: '2-0 (12-4, 15-3 PTG)' }, rng);
    expect(t.status).toBe('active');
    expect(t.stage).toBe('qf');
    const afterR16 = getBracketMatchesByStage(t);
    for (const m of afterR16.r16) {
      expect(m.winnerSeedId).toBeTruthy();
      expect(m.scoreSummary).toBeTruthy();
    }
    for (const m of afterR16.qf) {
      expect(m.chungSeedId, `${m.matchId} chung populated`).toBeTruthy();
      expect(m.hongSeedId, `${m.matchId} hong populated`).toBeTruthy();
      expect(m.chungSeedId).not.toBe(m.hongSeedId);
    }
    expect(getActivePlayerMatch(t)?.matchId).toBe('qf-0');
    expect(getOpponentForPlayer(t)).not.toBeNull();

    // 2. Win QF
    t = recordPlayerTournamentMatchResult(t, { playerWon: true, scoreSummary: '2-1 (8-10, 11-7, 14-9)' }, rng);
    expect(t.status).toBe('active');
    expect(t.stage).toBe('sf');
    const afterQf = getBracketMatchesByStage(t);
    for (const m of afterQf.qf) {
      expect(m.winnerSeedId).toBeTruthy();
    }
    for (const m of afterQf.sf) {
      expect(m.chungSeedId).toBeTruthy();
      expect(m.hongSeedId).toBeTruthy();
      expect(m.chungSeedId).not.toBe(m.hongSeedId);
    }
    expect(getActivePlayerMatch(t)?.matchId).toBe('sf-0');

    // 3. Win SF
    t = recordPlayerTournamentMatchResult(t, { playerWon: true, scoreSummary: '2-0 (10-6, 13-5)' }, rng);
    expect(t.status).toBe('active');
    expect(t.stage).toBe('final');
    const afterSf = getBracketMatchesByStage(t);
    expect(afterSf.final[0].chungSeedId).toBe(t.playerSeedId);
    expect(afterSf.final[0].hongSeedId).toBeTruthy();
    expect(afterSf.final[0].hongSeedId).not.toBe(t.playerSeedId);
    expect(getActivePlayerMatch(t)?.matchId).toBe('final-0');

    // 4. Win Gold Medal Final
    t = recordPlayerTournamentMatchResult(t, { playerWon: true, scoreSummary: '2-1 (11-9, 8-12, 16-10)' }, rng);
    expect(t.status).toBe('champion');
    expect(t.placement).toBe('gold');
    expect(t.currentMatchId).toBeNull();
    expect(getBracketMatchesByStage(t).final[0].winnerSeedId).toBe(t.playerSeedId);
    expect(getMedalFromPlacement(t.placement)).toBe('gold');
    expect(getRankingPointsForPlacement(t.placement)).toBe(200);
  });

  it('awards Olympic Silver on Final loss, Olympic Bronze on SF loss, and WT points on QF/R16 elimination', () => {
    const rng = createLinearRng(0.73);

    // Silver path: win R16, QF, SF, lose Final
    let silverRun = startTournamentFromWeighIn(
      createOlympicTournament('w-57', 'Chen Mei', '3-dan', rng)
    );
    silverRun = recordPlayerTournamentMatchResult(silverRun, { playerWon: true, scoreSummary: '2-0' }, rng);
    silverRun = recordPlayerTournamentMatchResult(silverRun, { playerWon: true, scoreSummary: '2-0' }, rng);
    silverRun = recordPlayerTournamentMatchResult(silverRun, { playerWon: true, scoreSummary: '2-1' }, rng);
    silverRun = recordPlayerTournamentMatchResult(silverRun, { playerWon: false, scoreSummary: '1-2' }, rng);
    expect(silverRun.status).toBe('eliminated');
    expect(silverRun.placement).toBe('silver');
    expect(silverRun.currentMatchId).toBeNull();
    expect(getMedalFromPlacement(silverRun.placement)).toBe('silver');
    expect(getRankingPointsForPlacement(silverRun.placement)).toBe(120);

    // Bronze path (official WT Olympic dual-bronze): win R16, QF, lose SF
    let bronzeRun = startTournamentFromWeighIn(
      createOlympicTournament('m-80', 'Alex Rivera', '2-dan', rng)
    );
    bronzeRun = recordPlayerTournamentMatchResult(bronzeRun, { playerWon: true, scoreSummary: '2-0' }, rng);
    bronzeRun = recordPlayerTournamentMatchResult(bronzeRun, { playerWon: true, scoreSummary: '2-1' }, rng);
    bronzeRun = recordPlayerTournamentMatchResult(bronzeRun, { playerWon: false, scoreSummary: '0-2' }, rng);
    expect(bronzeRun.status).toBe('eliminated');
    expect(bronzeRun.placement).toBe('bronze');
    expect(getMedalFromPlacement(bronzeRun.placement)).toBe('bronze');
    expect(getRankingPointsForPlacement(bronzeRun.placement)).toBe(72);
    // Finalists propagated cleanly even when player loses SF
    const bronzeFinal = getBracketMatchesByStage(bronzeRun).final[0];
    expect(bronzeFinal.chungSeedId).toBeTruthy();
    expect(bronzeFinal.hongSeedId).toBeTruthy();
    expect(bronzeFinal.chungSeedId).not.toBe(bronzeRun.playerSeedId);

    // QF loss -> qf placement (43 pts, no medal)
    let qfLoss = startTournamentFromWeighIn(
      createOlympicTournament('w-49', 'Yoon Sora', '1-dan', rng)
    );
    qfLoss = recordPlayerTournamentMatchResult(qfLoss, { playerWon: true, scoreSummary: '2-0' }, rng);
    qfLoss = recordPlayerTournamentMatchResult(qfLoss, { playerWon: false, scoreSummary: '0-2' }, rng);
    expect(qfLoss.status).toBe('eliminated');
    expect(qfLoss.placement).toBe('qf');
    expect(getMedalFromPlacement(qfLoss.placement)).toBeNull();
    expect(getRankingPointsForPlacement(qfLoss.placement)).toBe(43);

    // R16 loss -> r16 placement (20 pts, no medal)
    let r16Loss = startTournamentFromWeighIn(
      createOlympicTournament('m-58', 'Rookie Kick', '1-dan', rng)
    );
    r16Loss = recordPlayerTournamentMatchResult(r16Loss, { playerWon: false, scoreSummary: '0-2' }, rng);
    expect(r16Loss.status).toBe('eliminated');
    expect(r16Loss.placement).toBe('r16');
    expect(getMedalFromPlacement(r16Loss.placement)).toBeNull();
    expect(getRankingPointsForPlacement(r16Loss.placement)).toBe(20);
  });
});
