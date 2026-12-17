import {
  Award,
  Film,
  Flame,
  RotateCcw,
  Swords,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import type {
  ControlMode,
  MatchState,
  OlympicTournamentState,
  OlympicWeightClass,
  TournamentPlacement,
  TournamentSeed,
  TournamentStage,
  WinReason,
} from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import type { AiArchetypeProfile } from '../../engine/combat/combatTypes';

export interface PostMatchScorecardProps {
  matchState: MatchState;
  playerName: string;
  aiProfile: AiArchetypeProfile;
  weightClass: OlympicWeightClass;
  controlMode?: ControlMode;
  tournamentContext?: {
    stage: TournamentStage;
    opponentSeed: TournamentSeed;
    nextStatus: OlympicTournamentState['status'];
    placement?: TournamentPlacement;
  } | null;
  rewardSummary: {
    xpEarned: number;
    ratingDelta: number;
    spinningKicksLanded: number;
    totalPointsScored: number;
  } | null;
  onRematch: () => void;
  onBackToSetup: () => void;
  onReviewReplay: () => void;
  onNextOpponent?: () => void;
  onReturnToTournament?: () => void;
}

const WIN_REASON_TITLES: Record<WinReason, { zh: string; en: string; ko: string }> = {
  PTF: { zh: 'PTF · 比分胜出', en: 'PTF · Win by Final Score', ko: 'PTF · 점수승' },
  PTG: { zh: 'PTG · 12分分差提前胜', en: 'PTG · 12-Point Gap', ko: 'PTG · 점수차승' },
  PUN: { zh: 'PUN · 5次感点判负', en: 'PUN · 5 Gam-jeom Forfeit', ko: 'PUN · 반칙승' },
  TIEBREAKER: { zh: 'WT 平局技术优势判定', en: 'WT Tiebreaker Superiority', ko: 'WT 우세 판정승' },
  RSC: { zh: 'RSC · 主裁终止比赛', en: 'RSC · Referee Stops Contest', ko: 'RSC · 주심 직권승' },
  WDR: { zh: 'WDR · 对手弃权', en: 'WDR · Withdrawal', ko: 'WDR · 기권승' },
};

export function PostMatchScorecard({
  matchState,
  playerName,
  aiProfile,
  weightClass,
  controlMode = 'solo-ai',
  tournamentContext = null,
  rewardSummary,
  onRematch,
  onBackToSetup,
  onReviewReplay,
  onNextOpponent,
  onReturnToTournament,
}: PostMatchScorecardProps) {
  const { locale, lt, pick } = useI18n();
  const playerWon = matchState.winner === 'chung';
  const isLocal2P = controlMode === 'local-2p';
  const opponentLabel = isLocal2P
    ? locale === 'zh'
      ? '玩家 2 (红方)'
      : locale === 'ko'
        ? '플레이어 2 (홍)'
        : 'Player 2 (Hong)'
    : tournamentContext
      ? `${tournamentContext.opponentSeed.countryFlag} ${pick({
          zh: tournamentContext.opponentSeed.nameZh,
          en: tournamentContext.opponentSeed.name,
          ko: tournamentContext.opponentSeed.nameKo,
        })}`
      : lt(aiProfile.name);
  const reasonLabel = lt(
    WIN_REASON_TITLES[matchState.winReason ?? 'PTF']
  );
  const isPodiumEarned =
    tournamentContext &&
    (tournamentContext.placement === 'gold' ||
      tournamentContext.placement === 'silver' ||
      tournamentContext.placement === 'bronze');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="hud-card relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#F0B93A]/40 p-4 shadow-2xl sm:p-6">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1" />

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

          <div className="mt-3">
            <KoreanTerm
              hangul={playerWon ? '청 승' : '홍 승'}
              romanization={playerWon ? 'Chung Seung' : 'Hong Seung'}
              size="md"
              variant="pill"
            />
          </div>
          <h2 className="font-display-regal mt-1.5 text-2xl font-bold text-[#F5F2EB] sm:text-3xl">
            {isLocal2P
              ? playerWon
                ? locale === 'zh'
                  ? 'P1 青方获胜！'
                  : locale === 'ko'
                    ? 'P1 청 코너 승리!'
                    : 'P1 CHUNG VICTORY!'
                : locale === 'zh'
                  ? 'P2 红方获胜！'
                  : locale === 'ko'
                    ? 'P2 홍 코너 승리!'
                    : 'P2 HONG VICTORY!'
              : playerWon
                ? locale === 'zh'
                  ? '奥运实战获胜！'
                  : locale === 'ko'
                    ? '올림픽 겨루기 승리!'
                    : 'OLYMPIC BOUT VICTORY'
                : locale === 'zh'
                  ? '本场惜败，继续精进'
                  : locale === 'ko'
                    ? '아쉬운 패배 — 복기해 보세요'
                    : 'DEFEATED ON THE OCTAGON'}
          </h2>
          <p className="mt-1 text-xs text-[#A9B2C3]">
            {pick({ zh: weightClass.labelZh, en: weightClass.label, ko: weightClass.labelKo })} ·{' '}
            ({matchState.roundsWon.chung} – {matchState.roundsWon.hong}) · {reasonLabel}
          </p>
        </div>

        <div className="mt-5 overflow-hidden rounded-xl border border-white/10 bg-[#0A0F1A]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-[10px] uppercase tracking-wider text-[#A9B2C3]">
                <th className="px-3.5 py-2.5">{locale === 'zh' ? '局次' : 'Round'}</th>
                <th className="px-3.5 py-2.5 text-[#93C5FD]">{playerName}</th>
                <th className="px-3.5 py-2.5 text-[#FCA5A5]">{opponentLabel}</th>
                <th className="px-3.5 py-2.5">{locale === 'zh' ? '判定' : 'Decision'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 font-score">
              {matchState.rounds.map((r) => (
                <tr key={r.roundNumber} className="hover:bg-white/5">
                  <td className="px-3.5 py-2.5 font-bold text-[#F5F2EB]">
                    R{r.roundNumber}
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

        {rewardSummary && (
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#F0B93A]/25 bg-[#F0B93A]/10 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#FFD466]">
                <Award className="h-3.5 w-3.5" /> XP
              </div>
              <div className="font-score mt-1 text-xl font-extrabold text-white">
                +{rewardSummary.xpEarned}
              </div>
            </div>
            <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                <TrendingUp className="h-3.5 w-3.5" /> WT Elo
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
                <Flame className="h-3.5 w-3.5" /> {locale === 'zh' ? '转身腿' : 'Spins'}
              </div>
              <div className="font-score mt-1 text-xl font-extrabold text-white">
                {rewardSummary.spinningKicksLanded}
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onReviewReplay}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/18 px-4 py-2.5 text-xs font-extrabold text-emerald-200 transition hover:bg-emerald-500/30"
          >
            <Film className="h-4 w-4" />
            {locale === 'zh'
              ? '3D 录像复盘与战术评分'
              : locale === 'ko'
                ? '3D 리플레이 & 전술 복기'
                : '3D Replay & Coach Review'}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {tournamentContext && onReturnToTournament ? (
              <button
                type="button"
                onClick={onReturnToTournament}
                className="gold-glow flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F0B93A] to-[#FFD466] px-4 py-2.5 text-xs font-extrabold tracking-wide text-[#090C12] shadow-lg transition hover:brightness-105"
              >
                <Trophy className="h-4 w-4" />
                {isPodiumEarned
                  ? locale === 'zh'
                    ? '进入奥运领奖台仪式 →'
                    : locale === 'ko'
                      ? '올림픽 시상식 입장 →'
                      : 'ENTER MEDAL PODIUM →'
                  : locale === 'zh'
                    ? '返回奥运16强晋级图 →'
                    : locale === 'ko'
                      ? '올림픽 16강 대진표로 →'
                      : 'RETURN TO OLYMPIC BRACKET →'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onBackToSetup}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-[#F5F2EB] transition hover:bg-white/10"
                >
                  {locale === 'zh' ? '对战设置' : 'Setup'}
                </button>
                <button
                  type="button"
                  onClick={onRematch}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1E6BFF]/50 bg-[#1E6BFF]/20 px-3.5 py-2.5 text-xs font-bold text-[#93C5FD] transition hover:bg-[#1E6BFF]/35"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {locale === 'zh' ? '再战一局' : 'Rematch'}
                </button>
                {!isLocal2P && playerWon && onNextOpponent && (
                  <button
                    type="button"
                    onClick={onNextOpponent}
                    className="cursor-pointer rounded-xl bg-gradient-to-r from-[#F0B93A] to-[#FFD466] px-4 py-2.5 text-xs font-extrabold tracking-wide text-[#090C12] shadow-lg transition hover:brightness-105"
                  >
                    {locale === 'zh' ? '挑战下一流派 →' : 'NEXT OPPONENT →'}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
