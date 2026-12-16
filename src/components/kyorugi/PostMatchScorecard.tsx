import {
  Award,
  Flame,
  RotateCcw,
  Swords,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import type {
  MatchState,
  OlympicWeightClass,
  WinReason,
} from '../../types/taekwondo';
import type { AiArchetypeProfile } from '../../engine/combat/combatTypes';

export interface PostMatchScorecardProps {
  matchState: MatchState;
  playerName: string;
  aiProfile: AiArchetypeProfile;
  weightClass: OlympicWeightClass;
  rewardSummary: {
    xpEarned: number;
    ratingDelta: number;
    spinningKicksLanded: number;
    totalPointsScored: number;
  } | null;
  onRematch: () => void;
  onBackToSetup: () => void;
  onNextOpponent?: () => void;
}

const WIN_REASON_LABELS: Record<WinReason, { title: string; desc: string }> = {
  PTF: { title: 'PTF · Win by Final Score', desc: 'Victory decided on points at round completion' },
  PTG: { title: 'PTG · 12-Point Gap', desc: 'Automatic round win upon reaching a 12-point margin' },
  PUN: { title: 'PUN · Punitive Declaration', desc: 'Round forfeited after accumulating 5 Gam-jeoms' },
  TIEBREAKER: {
    title: 'WT Tiebreaker Superiority',
    desc: 'Resolved via WT hierarchy (Turning pts → Highest value → PSS hits)',
  },
  RSC: { title: 'RSC · Referee Stops Contest', desc: 'Contest stopped by Center Referee' },
  WDR: { title: 'WDR · Withdrawal', desc: 'Opponent withdrew from bout' },
};

export function PostMatchScorecard({
  matchState,
  playerName,
  aiProfile,
  weightClass,
  rewardSummary,
  onRematch,
  onBackToSetup,
  onNextOpponent,
}: PostMatchScorecardProps) {
  const playerWon = matchState.winner === 'chung';
  const reasonInfo = matchState.winReason
    ? WIN_REASON_LABELS[matchState.winReason]
    : WIN_REASON_LABELS.PTF;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Official World Taekwondo Match Scorecard"
    >
      <div className="hud-card relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#F0B93A]/40 p-6 shadow-2xl">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1" />

        {/* Result Hero Banner */}
        <div className="flex flex-col items-center text-center">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-2xl border ${
              playerWon
                ? 'gold-glow border-[#F0B93A] bg-[#F0B93A]/15 text-[#FFD466]'
                : 'hong-glow border-[#E63946] bg-[#E63946]/15 text-[#FF5A67]'
            }`}
          >
            {playerWon ? <Trophy className="h-8 w-8" /> : <Swords className="h-8 w-8" />}
          </div>

          <div className="font-korean mt-3 text-sm font-bold tracking-widest text-[#F0B93A]">
            {playerWon ? '청 승 · CHUNG SEUNG!' : '홍 승 · HONG SEUNG!'}
          </div>
          <h2 className="font-display-regal mt-1 text-2xl font-bold text-[#F5F2EB] sm:text-3xl">
            {playerWon ? 'OLYMPIC BOUT VICTORY' : 'DEFEATED ON THE OCTAGON'}
          </h2>
          <p className="mt-1 text-xs text-[#A9B2C3]">
            {weightClass.label} · Best-of-3 Rounds ({matchState.roundsWon.chung} –{' '}
            {matchState.roundsWon.hong}) · {reasonInfo.title}
          </p>
        </div>

        {/* Round-by-Round Official WT Table */}
        <div className="mt-5 overflow-hidden rounded-xl border border-white/10 bg-[#0A0F1A]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-[10px] uppercase tracking-wider text-[#A9B2C3]">
                <th className="px-3.5 py-2.5">Round</th>
                <th className="px-3.5 py-2.5 text-[#93C5FD]">Chung ({playerName})</th>
                <th className="px-3.5 py-2.5 text-[#FCA5A5]">Hong ({aiProfile.name})</th>
                <th className="px-3.5 py-2.5">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 font-score">
              {matchState.rounds.map((r) => (
                <tr key={r.roundNumber} className="hover:bg-white/5">
                  <td className="px-3.5 py-2.5 font-bold text-[#F5F2EB]">
                    Round {r.roundNumber}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="text-sm font-extrabold text-white">{r.chung.score}</span>
                    <span className="ml-2 text-[10px] text-[#A9B2C3]">
                      ({r.chung.pssHits} PSS · {r.chung.gamJeom} GJ)
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="text-sm font-extrabold text-white">{r.hong.score}</span>
                    <span className="ml-2 text-[10px] text-[#A9B2C3]">
                      ({r.hong.pssHits} PSS · {r.hong.gamJeom} GJ)
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    {r.winner ? (
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[10px] font-bold ${
                          r.winner === 'chung'
                            ? 'bg-[#1E6BFF]/25 text-[#93C5FD]'
                            : 'bg-[#E63946]/25 text-[#FCA5A5]'
                        }`}
                      >
                        {r.winner.toUpperCase()} · {r.winReason ?? 'PTF'}
                      </span>
                    ) : (
                      <span className="text-[#A9B2C3]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Rewards & Elo Rating */}
        {rewardSummary && (
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#F0B93A]/25 bg-[#F0B93A]/10 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#FFD466]">
                <Award className="h-3.5 w-3.5" /> Dojang XP
              </div>
              <div className="font-score mt-1 text-xl font-extrabold text-white">
                +{rewardSummary.xpEarned}
              </div>
            </div>

            <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                <TrendingUp className="h-3.5 w-3.5" /> Olympic Elo
              </div>
              <div
                className={`font-score mt-1 text-xl font-extrabold ${
                  rewardSummary.ratingDelta >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {rewardSummary.ratingDelta >= 0 ? '+' : ''}
                {rewardSummary.ratingDelta}
              </div>
            </div>

            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <Flame className="h-3.5 w-3.5" /> Turning Kicks
              </div>
              <div className="font-score mt-1 text-xl font-extrabold text-white">
                {rewardSummary.spinningKicksLanded}
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onBackToSetup}
            className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-[#F5F2EB] transition hover:bg-white/10"
          >
            Match Setup
          </button>
          <button
            type="button"
            onClick={onRematch}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1E6BFF]/50 bg-[#1E6BFF]/20 px-4 py-2.5 text-xs font-bold text-[#93C5FD] transition hover:bg-[#1E6BFF]/35"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Rematch
          </button>
          {playerWon && onNextOpponent && (
            <button
              type="button"
              onClick={onNextOpponent}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-[#F0B93A] to-[#FFD466] px-5 py-2.5 text-xs font-extrabold tracking-wide text-[#090C12] shadow-lg transition hover:brightness-105"
            >
              NEXT TOURNAMENT OPPONENT →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
