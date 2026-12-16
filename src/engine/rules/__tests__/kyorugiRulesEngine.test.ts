import { describe, expect, it } from 'vitest';
import {
  advanceToNextRound,
  createMatchState,
  endCurrentRound,
  endMatchByStoppage,
  getCurrentRoundState,
  recordGamJeom,
  recordPssContact,
  recordScoringTechnique,
  resolveIVRAppeal,
  resolveRoundTiebreaker,
  startRound,
  tickRoundClock,
} from '../kyorugiRulesEngine';

describe('WT Olympic Best-of-3 Kyorugi Rules Engine', () => {
  it('awards exact WT 1–5 point values and tracks turning/high-value/PSS stats', () => {
    let match = createMatchState({ startImmediately: true, roundDurationSec: 120 });

    match = recordScoringTechnique(match, 'chung', 'punch'); // +1
    match = recordScoringTechnique(match, 'chung', 'body-kick'); // +2
    match = recordScoringTechnique(match, 'chung', 'head-kick'); // +3
    match = recordScoringTechnique(match, 'hong', 'turn-body-kick'); // +4
    match = recordScoringTechnique(match, 'hong', 'turn-head-kick'); // +5

    const r1 = getCurrentRoundState(match);
    expect(r1.chung.score).toBe(6);
    expect(r1.chung.turningKickPoints).toBe(0);
    expect(r1.chung.pssHits).toBe(2); // punch does not trigger kick PSS by default
    expect(r1.chung.highValueCounts).toEqual({
      pt5: 0,
      pt4: 0,
      pt3: 1,
      pt2: 1,
      pt1: 1,
    });

    expect(r1.hong.score).toBe(9);
    expect(r1.hong.turningKickPoints).toBe(9);
    expect(r1.hong.pssHits).toBe(2);
    expect(r1.hong.highValueCounts).toEqual({
      pt5: 1,
      pt4: 1,
      pt3: 0,
      pt2: 0,
      pt1: 0,
    });
  });

  it('awards +1 pt to opponent on Gam-jeom and ends round by PUN on 5th Gam-jeom even if penalized fighter leads', () => {
    let match = createMatchState({ startImmediately: true });

    // Hong leads 10–0 on kicks
    match = recordScoringTechnique(match, 'hong', 'turn-head-kick'); // 5
    match = recordScoringTechnique(match, 'hong', 'turn-head-kick'); // 10

    // Hong commits 4 Gam-jeom -> round continues (score 4–10)
    for (let i = 0; i < 4; i++) {
      match = recordGamJeom(match, 'hong', 'boundary-out');
    }
    expect(getCurrentRoundState(match).status).toBe('active');
    expect(getCurrentRoundState(match).chung.score).toBe(4);
    expect(getCurrentRoundState(match).hong.gamJeom).toBe(4);

    // 5th Gam-jeom -> Chung immediately wins Round 1 by PUN despite trailing 5–10!
    match = recordGamJeom(match, 'hong', 'grabbing-pushing');
    const r1 = getCurrentRoundState(match);
    expect(r1.status).toBe('ended');
    expect(r1.winner).toBe('chung');
    expect(r1.winReason).toBe('PUN');
    expect(match.roundsWon).toEqual({ chung: 1, hong: 0 });
    expect(match.status).toBe('between-rounds');
  });

  it('ends round immediately by PTG when a 12-point gap is reached', () => {
    let match = createMatchState({ startImmediately: true });

    match = recordScoringTechnique(match, 'chung', 'turn-head-kick'); // 5–0
    match = recordScoringTechnique(match, 'chung', 'turn-body-kick'); // 9–0
    expect(getCurrentRoundState(match).status).toBe('active');

    match = recordScoringTechnique(match, 'chung', 'head-kick'); // 12–0 -> PTG!
    const r1 = getCurrentRoundState(match);
    expect(r1.status).toBe('ended');
    expect(r1.winner).toBe('chung');
    expect(r1.winReason).toBe('PTG');
    expect(match.roundsWon.chung).toBe(1);
    expect(match.status).toBe('between-rounds');
  });

  it('executes full Best-of-3 match progression (2–0 sweep and 2–1 split with 0–0 round resets)', () => {
    // 2-0 Sweep
    let sweep = createMatchState({ startImmediately: true, roundDurationSec: 60 });
    sweep = recordScoringTechnique(sweep, 'chung', 'body-kick');
    sweep = tickRoundClock(sweep, 60); // R1 ends 2-0 Chung
    expect(sweep.roundsWon).toEqual({ chung: 1, hong: 0 });
    expect(sweep.status).toBe('between-rounds');

    sweep = advanceToNextRound(sweep, true);
    expect(sweep.currentRound).toBe(2);
    expect(getCurrentRoundState(sweep).chung.score).toBe(0);
    expect(getCurrentRoundState(sweep).hong.score).toBe(0);

    sweep = recordScoringTechnique(sweep, 'chung', 'head-kick');
    sweep = endCurrentRound(sweep); // R2 ends 3-0 Chung -> 2-0 Match Win!
    expect(sweep.status).toBe('finished');
    expect(sweep.winner).toBe('chung');
    expect(sweep.roundsWon).toEqual({ chung: 2, hong: 0 });

    // 1-1 Split going to Round 3
    let split = createMatchState({ startImmediately: false });
    split = startRound(split);
    split = recordScoringTechnique(split, 'chung', 'head-kick');
    split = endCurrentRound(split); // Chung 1-0

    split = advanceToNextRound(split, true);
    split = recordScoringTechnique(split, 'hong', 'turn-body-kick');
    split = endCurrentRound(split); // Tied 1-1
    expect(split.status).toBe('between-rounds');
    expect(split.roundsWon).toEqual({ chung: 1, hong: 1 });

    split = advanceToNextRound(split, true);
    expect(split.currentRound).toBe(3);
    split = recordScoringTechnique(split, 'hong', 'turn-head-kick');
    split = endCurrentRound(split); // Hong wins 2-1!
    expect(split.status).toBe('finished');
    expect(split.winner).toBe('hong');
    expect(split.roundsWon).toEqual({ chung: 1, hong: 2 });
  });

  it('enforces all 4 WT Round Tie-Breaker criteria in exact hierarchy', () => {
    // Criterion #1: Turning kick points (Chung: 4pt spin + 2pt = 6; Hong: 3pt + 3pt = 6)
    let m1 = createMatchState({ startImmediately: true });
    m1 = recordScoringTechnique(m1, 'chung', 'turn-body-kick');
    m1 = recordScoringTechnique(m1, 'chung', 'body-kick');
    m1 = recordScoringTechnique(m1, 'hong', 'head-kick');
    m1 = recordScoringTechnique(m1, 'hong', 'head-kick');
    const tb1 = resolveRoundTiebreaker(getCurrentRoundState(m1));
    expect(tb1.winner).toBe('chung');
    expect(tb1.reason).toContain('Turning Kick Points');

    // Criterion #2: Highest value technique (Chung: 3+3=6 vs Hong: 2+2+2=6, zero turning)
    let m2 = createMatchState({ startImmediately: true });
    m2 = recordScoringTechnique(m2, 'chung', 'head-kick');
    m2 = recordScoringTechnique(m2, 'chung', 'head-kick');
    m2 = recordScoringTechnique(m2, 'hong', 'body-kick');
    m2 = recordScoringTechnique(m2, 'hong', 'body-kick');
    m2 = recordScoringTechnique(m2, 'hong', 'body-kick');
    const tb2 = resolveRoundTiebreaker(getCurrentRoundState(m2));
    expect(tb2.winner).toBe('chung');
    expect(tb2.reason).toContain('Higher Value Technique');

    // Criterion #3: PSS registered hits (both 2-2 via single 2pt body kick; Hong logs extra PSS contact)
    let m3 = createMatchState({ startImmediately: true });
    m3 = recordScoringTechnique(m3, 'chung', 'body-kick');
    m3 = recordScoringTechnique(m3, 'hong', 'body-kick');
    m3 = recordPssContact(m3, 'hong');
    const tb3 = resolveRoundTiebreaker(getCurrentRoundState(m3));
    expect(tb3.winner).toBe('hong');
    expect(tb3.reason).toContain('PSS Registered Hits');

    // Criterion #4: Fewer Gam-jeom (Chung 1 GJ -> Hong +1; Hong 2 GJ -> Chung +2; Hong scores +1 punch -> 2-2 tie, same PSS=0)
    // Better: Chung 1pt punch + 1pt from Hong GJ = 2 (0 GJ for Chung, 1 GJ for Hong -> wait, if Chung has 1 GJ and Hong has 2 GJ, give Hong extra 1pt punch -> wait that changes highValueCounts!).
    // Exact identical tech & PSS tie with different Gam-jeom via direct stats construction:
    let m4 = createMatchState({ startImmediately: true });
    const baseRound = getCurrentRoundState(m4);
    const customRound = {
      ...baseRound,
      chung: { ...baseRound.chung, score: 4, pssHits: 3, gamJeom: 1 },
      hong: { ...baseRound.hong, score: 4, pssHits: 3, gamJeom: 2 },
    };
    const tb4 = resolveRoundTiebreaker(customRound);
    expect(tb4.winner).toBe('chung');
    expect(tb4.reason).toContain('Fewer Gam-jeom');

    // Criterion #5: Superiority fallback when 100% identical
    const deadEven = {
      ...baseRound,
      chung: { ...baseRound.chung, score: 0 },
      hong: { ...baseRound.hong, score: 0 },
    };
    const tb5 = resolveRoundTiebreaker(deadEven, 'hong');
    expect(tb5.winner).toBe('hong');
    expect(tb5.reason).toContain('Superiority');
  });

  it('handles IVR Video Replay quota: retains card on upheld overturn, consumes card on rejection', () => {
    let match = createMatchState({ startImmediately: true });
    match = recordGamJeom(match, 'chung', 'boundary-out'); // Hong 1-0, Chung 1 GJ

    // 1. Upheld IVR appeal cancelling Chung's Gam-jeom -> overturns call & RETAINS quota (1)
    const upheldRes = resolveIVRAppeal(
      match,
      {
        corner: 'chung',
        appealType: 'cancel-gam-jeom',
        reason: 'Back heel stayed inside boundary line',
      },
      true
    );
    expect(upheldRes.result.upheld).toBe(true);
    expect(upheldRes.result.quotaRemaining).toBe(1);
    expect(upheldRes.match.ivrRemaining.chung).toBe(1);
    expect(getCurrentRoundState(upheldRes.match).chung.gamJeom).toBe(0);
    expect(getCurrentRoundState(upheldRes.match).hong.score).toBe(0);

    // 2. Second upheld appeal adding a missed 3pt head kick -> score +3 & quota STILL 1
    const headKickRes = resolveIVRAppeal(
      upheldRes.match,
      {
        corner: 'chung',
        appealType: 'add-head-kick',
        pointsDelta: 3,
        reason: 'Clean headgear contact confirmed on replay',
      },
      true
    );
    expect(headKickRes.result.upheld).toBe(true);
    expect(headKickRes.result.quotaRemaining).toBe(1);
    expect(getCurrentRoundState(headKickRes.match).chung.score).toBe(3);

    // 3. Rejected appeal -> ruling stands & quota drops to 0
    const rejectedRes = resolveIVRAppeal(
      headKickRes.match,
      {
        corner: 'chung',
        appealType: 'add-gam-jeom-opponent',
        reason: 'Claimed Hong crossed boundary',
      },
      false
    );
    expect(rejectedRes.result.upheld).toBe(false);
    expect(rejectedRes.result.quotaRemaining).toBe(0);
    expect(rejectedRes.match.ivrRemaining.chung).toBe(0);

    // 4. Attempting another appeal with 0 quota remaining -> blocked safely
    const blockedRes = resolveIVRAppeal(
      rejectedRes.match,
      {
        corner: 'chung',
        appealType: 'add-head-kick',
        reason: 'Out of cards',
      },
      true
    );
    expect(blockedRes.result.upheld).toBe(false);
    expect(blockedRes.result.quotaRemaining).toBe(0);
    expect(getCurrentRoundState(blockedRes.match).chung.score).toBe(3);
  });

  it('supports RSC / WDR immediate match stoppage', () => {
    const match = createMatchState({ startImmediately: true });
    const stopped = endMatchByStoppage(match, 'hong', 'RSC', 'Knockdown stoppage');
    expect(stopped.status).toBe('finished');
    expect(stopped.winner).toBe('hong');
    expect(stopped.winReason).toBe('RSC');
    expect(stopped.roundsWon.hong).toBe(2);
  });
});
