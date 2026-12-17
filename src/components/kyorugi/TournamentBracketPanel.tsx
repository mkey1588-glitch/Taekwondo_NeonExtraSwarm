import { useState } from 'react';
import {
  Award,
  Crown,
  Flame,
  Medal,
  Play,
  RotateCcw,
  Scale,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import type {
  MedalRecord,
  OlympicTournamentState,
  OlympicWeightClass,
  TournamentMatchSlot,
  TournamentSeed,
  TournamentStage,
} from '../../types/taekwondo';
import {
  getActivePlayerMatch,
  getBracketMatchesByStage,
  getMedalFromPlacement,
  getOpponentForPlayer,
  getRankingPointsForPlacement,
  getSeedById,
} from '../../engine/rules/tournamentEngine';
import { WT_OLYMPIC_RANKING_POINTS } from '../../data/olympicTournament';
import { COMBAT_ATTACKS } from '../../engine/combat/techniques';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';

export interface TournamentBracketPanelProps {
  weightClasses: OlympicWeightClass[];
  defaultWeightClassId: string;
  playerName: string;
  playerBeltLabel: string;
  activeTournament: OlympicTournamentState | null;
  olympicMedals: MedalRecord[];
  worldRankingPoints: number;
  onDrawAndStartTournament: (weightClassId: string) => void;
  onFightNextMatch: () => void;
  onResetTournament: () => void;
}

const STAGE_KEY: Record<TournamentStage, string> = {
  r16: 'tournament.stageR16',
  qf: 'tournament.stageQf',
  sf: 'tournament.stageSf',
  final: 'tournament.stageFinal',
};

const TIER_BADGE: Record<
  TournamentSeed['aiTier'],
  { zh: string; en: string; ko: string; cls: string }
> = {
  novice: {
    zh: '新秀',
    en: 'Novice',
    ko: '수련',
    cls: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  },
  national: {
    zh: '全国级',
    en: 'National',
    ko: '국가대표급',
    cls: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
  },
  'grand-prix': {
    zh: '大奖赛',
    en: 'Grand Prix',
    ko: '그랑프리',
    cls: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  },
  olympic: {
    zh: '奥运顶尖',
    en: 'Olympic Elite',
    ko: '올림픽 엘리트',
    cls: 'border-[#E63946]/50 bg-[#E63946]/20 text-[#FCA5A5]',
  },
};

export function TournamentBracketPanel({
  weightClasses,
  defaultWeightClassId,
  playerName,
  playerBeltLabel,
  activeTournament,
  olympicMedals,
  worldRankingPoints,
  onDrawAndStartTournament,
  onFightNextMatch,
  onResetTournament,
}: TournamentBracketPanelProps) {
  const { locale, t, lt, pick } = useI18n();
  const [weighInWeightId, setWeighInWeightId] = useState<string>(
    activeTournament?.weightClassId ?? defaultWeightClassId
  );

  const goldCount = olympicMedals.filter((m) => m.medal === 'gold').length;
  const silverCount = olympicMedals.filter((m) => m.medal === 'silver').length;
  const bronzeCount = olympicMedals.filter((m) => m.medal === 'bronze').length;

  const selectedWeighInWc =
    weightClasses.find((w) => w.id === weighInWeightId) ?? weightClasses[0];

  const tournamentWc = activeTournament
    ? weightClasses.find((w) => w.id === activeTournament.weightClassId) ??
      weightClasses[0]
    : selectedWeighInWc;

  const formatSeedName = (seed: TournamentSeed) =>
    pick({ zh: seed.nameZh, en: seed.name, ko: seed.nameKo });

  const renderSeedRow = (
    seed: TournamentSeed | null,
    winnerSeedId: string | null,
    playerSeedId: string,
    isCornerChung: boolean
  ) => {
    const isWinner = Boolean(seed && winnerSeedId && winnerSeedId === seed.id);
    const isLoser = Boolean(seed && winnerSeedId && winnerSeedId !== seed.id);
    const isPlayer = Boolean(seed && seed.id === playerSeedId);

    return (
      <div
        className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 text-[11px] transition ${
          isPlayer
            ? 'bg-[#1E6BFF]/22 text-white'
            : isWinner
              ? 'bg-white/8 text-[#F5F2EB]'
              : 'text-[#A9B2C3]'
        } ${isLoser ? 'opacity-45 line-through' : ''}`}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
              isCornerChung ? 'bg-[#3B82F6]' : 'bg-[#E63946]'
            }`}
          />
          {seed ? (
            <>
              <span className="shrink-0 font-score text-[10px] font-bold text-[#FFD466]">
                #{seed.seedNumber}
              </span>
              <span className="shrink-0 text-xs">{seed.countryFlag}</span>
              <span
                className={`truncate ${
                  isPlayer || isWinner ? 'font-bold text-white' : 'font-medium'
                }`}
              >
                {formatSeedName(seed)}
              </span>
            </>
          ) : (
            <span className="italic opacity-50">TBD</span>
          )}
        </div>
        {isWinner && (
          <span className="shrink-0 rounded bg-[#F0B93A]/20 px-1 py-0.5 font-score text-[9px] font-extrabold text-[#FFD466]">
            WIN
          </span>
        )}
      </div>
    );
  };

  const renderMatchCard = (
    slot: TournamentMatchSlot,
    tournament: OlympicTournamentState
  ) => {
    const chung = getSeedById(tournament, slot.chungSeedId);
    const hong = getSeedById(tournament, slot.hongSeedId);
    const isCurrentPlayerBout =
      tournament.status === 'active' &&
      tournament.currentMatchId === slot.matchId;
    const involvesPlayer =
      slot.chungSeedId === tournament.playerSeedId ||
      slot.hongSeedId === tournament.playerSeedId;

    return (
      <div
        key={slot.matchId}
        onClick={isCurrentPlayerBout ? onFightNextMatch : undefined}
        role={isCurrentPlayerBout ? 'button' : undefined}
        tabIndex={isCurrentPlayerBout ? 0 : undefined}
        onKeyDown={
          isCurrentPlayerBout
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onFightNextMatch();
                }
              }
            : undefined
        }
        className={`overflow-hidden rounded-xl border transition-all ${
          isCurrentPlayerBout
            ? 'gold-glow cursor-pointer border-[#F0B93A] bg-[#0D1526] hover:brightness-110'
            : involvesPlayer
              ? 'border-[#3B82F6]/50 bg-[#0B1220]'
              : 'border-white/10 bg-[#0A0F1A]/90'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/8 bg-white/4 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider">
          <span
            className={
              isCurrentPlayerBout ? 'text-[#FFD466]' : 'text-[#8B95A8]'
            }
          >
            {slot.matchId.toUpperCase()}
            {isCurrentPlayerBout
              ? locale === 'zh'
                ? ' · 当前待战'
                : ' · NEXT'
              : ''}
          </span>
          {slot.scoreSummary && (
            <span className="font-score text-[9px] text-emerald-300">
              {slot.scoreSummary}
            </span>
          )}
        </div>
        <div className="divide-y divide-white/8">
          {renderSeedRow(chung, slot.winnerSeedId, tournament.playerSeedId, true)}
          {renderSeedRow(hong, slot.winnerSeedId, tournament.playerSeedId, false)}
        </div>
      </div>
    );
  };

  const isWeighInView =
    !activeTournament || activeTournament.status === 'weigh-in';

  const activePlayerMatch = activeTournament
    ? getActivePlayerMatch(activeTournament)
    : null;
  const activeOpponent = activeTournament
    ? getOpponentForPlayer(activeTournament)
    : null;
  const stagesMap = activeTournament
    ? getBracketMatchesByStage(activeTournament)
    : null;
  const earnedMedal = activeTournament
    ? getMedalFromPlacement(activeTournament.placement)
    : null;
  const earnedRankPts = activeTournament
    ? getRankingPointsForPlacement(activeTournament.placement)
    : 0;

  return (
    <div className="space-y-4">
      {/* Olympic Career & Medal Header Strip */}
      <div className="hud-card relative overflow-hidden rounded-2xl p-5">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-[3px]" />
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <KoreanTerm
                hangul="올림픽 토너먼트"
                romanization="Olympic 16-Seed Knockout"
                size="xs"
                variant="pill"
              />
              <span className="rounded-full border border-[#F0B93A]/35 bg-[#F0B93A]/12 px-2.5 py-0.5 font-score text-[10px] font-bold text-[#FFD466]">
                WT G-20 GRAND SLAM
              </span>
            </div>
            <h2 className="font-display-regal mt-2 text-2xl font-bold text-[#F5F2EB] sm:text-3xl">
              {t('tournament.title')}
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-[#A9B2C3] sm:text-sm">
              {t('tournament.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-[#F0B93A]/35 bg-[#0A0F1A] px-3.5 py-2">
              <span className="text-base" aria-label="Gold">
                🥇
              </span>
              <span className="font-score text-base font-extrabold text-[#FFD466]">
                {goldCount}
              </span>
              <span className="mx-1 text-white/15">|</span>
              <span className="text-base" aria-label="Silver">
                🥈
              </span>
              <span className="font-score text-base font-extrabold text-slate-200">
                {silverCount}
              </span>
              <span className="mx-1 text-white/15">|</span>
              <span className="text-base" aria-label="Bronze">
                🥉
              </span>
              <span className="font-score text-base font-extrabold text-amber-500">
                {bronzeCount}
              </span>
            </div>

            <div className="rounded-xl border border-sky-400/35 bg-sky-500/10 px-3.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
                {t('tournament.worldRankPts')}
              </div>
              <div className="font-score text-lg font-extrabold text-white">
                {worldRankingPoints}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* STATE A: OFFICIAL WEIGH-IN & DRAW */}
      {isWeighInView && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
          <div className="hud-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[#F0B93A]" />
                <h3 className="font-display-regal text-base font-bold text-[#F5F2EB]">
                  {t('tournament.weighInTitle')}
                </h3>
              </div>
              <span className="font-score text-[11px] text-[#A9B2C3]">
                8 WT DIVISIONS
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {weightClasses.map((wc) => {
                const selected = wc.id === weighInWeightId;
                return (
                  <button
                    key={wc.id}
                    type="button"
                    onClick={() => setWeighInWeightId(wc.id)}
                    className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'chung-glow border-[#1E6BFF] bg-[#1E6BFF]/22 text-white'
                        : 'border-white/10 bg-[#0A0F1A] text-[#A9B2C3] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <div className="font-score text-xs font-extrabold">
                      {pick({ zh: wc.labelZh, en: wc.label, ko: wc.labelKo })}
                    </div>
                    <div className="mt-1 text-[10px] opacity-80">
                      PSS {wc.pssHoguThreshold}/{wc.pssHeadThreshold}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedWeighInWc && (
              <div className="mt-3 rounded-xl border border-white/10 bg-[#0A0F1A]/80 p-3 text-xs text-[#C8D0DF]">
                <div className="font-bold text-[#FFD466]">
                  {pick({
                    zh: selectedWeighInWc.labelZh,
                    en: selectedWeighInWc.label,
                    ko: selectedWeighInWc.labelKo,
                  })}
                </div>
                <p className="mt-1 text-[#A9B2C3]">
                  {pick({
                    zh: selectedWeighInWc.archetypeNoteZh,
                    en: selectedWeighInWc.archetypeNote,
                    ko: selectedWeighInWc.archetypeNoteKo,
                  })}
                </p>
              </div>
            )}
          </div>

          <div className="hud-card flex flex-col justify-between rounded-2xl p-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#1E6BFF]" />
                <h3 className="font-display-regal text-base font-bold text-[#F5F2EB]">
                  {locale === 'zh'
                    ? '选手检录卡与积分规则'
                    : locale === 'ko'
                      ? '선수 계체 카드 & 랭킹 포인트'
                      : 'ATHLETE WEIGH-IN & G-20 POINTS'}
                </h3>
              </div>

              <div className="rounded-xl border border-[#1E6BFF]/35 bg-[#1E6BFF]/10 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">
                    🥋 {playerName}
                  </span>
                  <span className="rounded-full bg-[#F0B93A]/20 px-2 py-0.5 font-score text-[10px] font-extrabold text-[#FFD466]">
                    {t('tournament.seedLabel', { n: 8 })}
                  </span>
                </div>
                <div className="mt-1 text-xs text-[#A9B2C3]">
                  {playerBeltLabel} ·{' '}
                  {pick({
                    zh: selectedWeighInWc.labelZh,
                    en: selectedWeighInWc.label,
                    ko: selectedWeighInWc.labelKo,
                  })}
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1.5 text-center font-score text-[11px]">
                {(
                  [
                    { emoji: '🥇', label: 'GOLD', pts: WT_OLYMPIC_RANKING_POINTS.gold },
                    { emoji: '🥈', label: 'SILV', pts: WT_OLYMPIC_RANKING_POINTS.silver },
                    { emoji: '🥉', label: 'BRNZ', pts: WT_OLYMPIC_RANKING_POINTS.bronze },
                    { emoji: 'QF', label: 'QF', pts: WT_OLYMPIC_RANKING_POINTS.qf },
                    { emoji: '16', label: 'R16', pts: WT_OLYMPIC_RANKING_POINTS.r16 },
                  ] as const
                ).map((row) => (
                  <div
                    key={row.label}
                    className="rounded-lg border border-white/10 bg-[#0A0F1A] py-2"
                  >
                    <div className="text-xs font-bold text-white">{row.emoji}</div>
                    <div className="mt-0.5 font-extrabold text-[#FFD466]">
                      +{row.pts}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDrawAndStartTournament(weighInWeightId)}
              className="gold-glow mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1E6BFF] via-[#3B82F6] to-[#F0B93A] px-5 py-3.5 text-xs font-extrabold tracking-wider text-white shadow-xl transition hover:brightness-110 sm:text-sm"
            >
              <Trophy className="h-4 w-4" />
              <span>{t('tournament.weighInCta')}</span>
            </button>
          </div>
        </div>
      )}

      {/* STATE B: ACTIVE / COMPLETED 16-SEED KNOCKOUT BRACKET */}
      {!isWeighInView && activeTournament && stagesMap && (
        <>
          {/* Active Bout Dossier OR Olympic Medal Podium Ceremony */}
          {activeTournament.status === 'active' &&
            activePlayerMatch &&
            activeOpponent && (
              <div className="hud-card relative overflow-hidden rounded-2xl border border-[#F0B93A]/45 p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#F0B93A]/60 bg-[#F0B93A]/20 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FFD466]">
                        <Flame className="h-3.5 w-3.5" />
                        {t(STAGE_KEY[activeTournament.stage])}
                      </span>
                      <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-score text-[11px] font-bold text-[#A9B2C3]">
                        {pick({
                          zh: tournamentWc.labelZh,
                          en: tournamentWc.label,
                          ko: tournamentWc.labelKo,
                        })}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                          TIER_BADGE[activeOpponent.aiTier].cls
                        }`}
                      >
                        {lt(TIER_BADGE[activeOpponent.aiTier])}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-lg font-extrabold text-[#93C5FD]">
                        🥋 {playerName} (#8)
                      </span>
                      <Swords className="h-4 w-4 text-[#F0B93A]" />
                      <span className="text-lg font-extrabold text-white">
                        {activeOpponent.countryFlag}{' '}
                        {formatSeedName(activeOpponent)} (#
                        {activeOpponent.seedNumber} · {activeOpponent.countryCode})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#A9B2C3]">
                      <span>{lt(activeOpponent.fightingStyle)}</span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#E63946]/40 bg-[#E63946]/15 px-2 py-0.5 font-semibold text-[#FCA5A5]">
                        <Sparkles className="h-3 w-3" />
                        {locale === 'zh'
                          ? '招牌绝技：'
                          : locale === 'ko'
                            ? '주특기: '
                            : 'Signature: '}
                        {lt(COMBAT_ATTACKS[activeOpponent.signatureMove].shortName)}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={onResetTournament}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-[#A9B2C3] transition hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t('tournament.newCampaign')}
                    </button>
                    <button
                      type="button"
                      onClick={onFightNextMatch}
                      className="gold-glow inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-[#1E6BFF] via-[#3B82F6] to-[#F0B93A] px-5 py-3 text-sm font-extrabold tracking-wide text-white shadow-xl transition hover:brightness-110"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>{t('tournament.fightNext')}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

          {(activeTournament.status === 'champion' ||
            activeTournament.status === 'eliminated') && (
            <div
              className={`hud-card relative overflow-hidden rounded-2xl border p-6 ${
                earnedMedal === 'gold'
                  ? 'gold-glow border-[#F0B93A] bg-gradient-to-br from-[#F0B93A]/20 via-[#0E1422] to-[#1E6BFF]/15'
                  : earnedMedal
                    ? 'border-sky-400/50 bg-gradient-to-br from-sky-500/15 via-[#0E1422] to-amber-500/10'
                    : 'border-white/15 bg-[#0D131F]'
              }`}
            >
              <div className="flex flex-col items-center justify-between gap-5 lg:flex-row">
                <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                  <div
                    className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border text-4xl shadow-xl ${
                      earnedMedal === 'gold'
                        ? 'border-[#F0B93A] bg-[#F0B93A]/25'
                        : earnedMedal === 'silver'
                          ? 'border-slate-300/60 bg-slate-300/15'
                          : earnedMedal === 'bronze'
                            ? 'border-amber-600/60 bg-amber-600/15'
                            : 'border-white/15 bg-white/5'
                    }`}
                  >
                    {earnedMedal === 'gold' ? (
                      '🥇'
                    ) : earnedMedal === 'silver' ? (
                      '🥈'
                    ) : earnedMedal === 'bronze' ? (
                      '🥉'
                    ) : (
                      <Medal className="h-9 w-9 text-[#A9B2C3]" />
                    )}
                  </div>

                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F0B93A]/45 bg-[#F0B93A]/15 px-3 py-0.5 text-[11px] font-extrabold text-[#FFD466]">
                      <Crown className="h-3.5 w-3.5" />
                      {earnedMedal
                        ? t('tournament.podiumTitle')
                        : t('tournament.eliminatedTitle')}
                    </div>
                    <h3 className="font-display-regal mt-1.5 text-2xl font-bold text-white">
                      {earnedMedal === 'gold'
                        ? t('tournament.medalGold')
                        : earnedMedal === 'silver'
                          ? t('tournament.medalSilver')
                          : earnedMedal === 'bronze'
                            ? t('tournament.medalBronze')
                            : `${t(STAGE_KEY[activeTournament.stage])} · ${pick({
                                zh: tournamentWc.labelZh,
                                en: tournamentWc.label,
                                ko: tournamentWc.labelKo,
                              })}`}
                    </h3>
                    <p className="mt-1 text-xs text-[#C8D0DF]">
                      {playerName} ·{' '}
                      {pick({
                        zh: tournamentWc.labelZh,
                        en: tournamentWc.label,
                        ko: tournamentWc.labelKo,
                      })}{' '}
                      ·{' '}
                      <span className="font-score font-extrabold text-[#FFD466]">
                        +{earnedRankPts} {t('tournament.worldRankPts')}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Mini 3-Step Visual Podium + New Campaign CTA */}
                <div className="flex flex-col items-center gap-3 sm:flex-row">
                  {earnedMedal && (
                    <div className="flex items-end gap-1.5 rounded-xl border border-white/10 bg-[#070A12]/80 px-3 py-2">
                      <div
                        className={`flex h-10 w-12 flex-col items-center justify-center rounded-t-md border text-[10px] font-bold ${
                          earnedMedal === 'silver'
                            ? 'border-slate-200 bg-slate-300/25 text-white'
                            : 'border-white/10 bg-white/5 text-white/40'
                        }`}
                      >
                        <span>🥈</span>
                        <span>2nd</span>
                      </div>
                      <div
                        className={`flex h-14 w-14 flex-col items-center justify-center rounded-t-md border text-[10px] font-extrabold ${
                          earnedMedal === 'gold'
                            ? 'border-[#F0B93A] bg-[#F0B93A]/30 text-[#FFD466]'
                            : 'border-white/10 bg-white/5 text-white/40'
                        }`}
                      >
                        <span>🥇</span>
                        <span>1st</span>
                      </div>
                      <div
                        className={`flex h-8 w-12 flex-col items-center justify-center rounded-t-md border text-[10px] font-bold ${
                          earnedMedal === 'bronze'
                            ? 'border-amber-500 bg-amber-600/25 text-amber-200'
                            : 'border-white/10 bg-white/5 text-white/40'
                        }`}
                      >
                        <span>🥉</span>
                        <span>3rd</span>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={onResetTournament}
                    className="gold-glow inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-[#F0B93A] to-[#FFD466] px-5 py-3 text-xs font-extrabold tracking-wide text-[#090C12] shadow-lg transition hover:brightness-105"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{t('tournament.newCampaign')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4-ROUND 16-PLAYER OLYMPIC KNOCKOUT BRACKET TREE */}
          <div className="hud-card w-full max-w-full overflow-x-auto rounded-2xl p-3 sm:p-5">
            <div className="mb-2 flex items-center justify-between text-[10px] font-semibold text-[#A9B2C3] lg:hidden">
              <span>
                {locale === 'zh'
                  ? '← 左右滑动浏览完整 16强 → 金牌决赛 晋级签表 →'
                  : locale === 'ko'
                    ? '← 좌우로 스크롤하여 16강~결승 대진표를 확인하세요 →'
                    : '← Swipe horizontally to view full R16 → Gold Final bracket →'}
              </span>
            </div>
            <div className="grid min-w-[860px] grid-cols-4 gap-3 sm:min-w-[920px] sm:gap-3.5">
              {(
                [
                  { stage: 'r16' as const, slots: stagesMap.r16 },
                  { stage: 'qf' as const, slots: stagesMap.qf },
                  { stage: 'sf' as const, slots: stagesMap.sf },
                  { stage: 'final' as const, slots: stagesMap.final },
                ] as const
              ).map((col) => {
                const isActiveStage =
                  activeTournament.status === 'active' &&
                  activeTournament.stage === col.stage;
                return (
                  <div key={col.stage} className="flex flex-col">
                    <div
                      className={`mb-3 flex items-center justify-between rounded-lg border px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider ${
                        isActiveStage
                          ? 'border-[#F0B93A]/60 bg-[#F0B93A]/18 text-[#FFD466]'
                          : 'border-white/10 bg-white/5 text-[#A9B2C3]'
                      }`}
                    >
                      <span>{t(STAGE_KEY[col.stage])}</span>
                      <span className="font-score text-[10px] opacity-80">
                        {col.slots.length}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-around gap-2.5">
                      {col.slots.map((slot) =>
                        renderMatchCard(slot, activeTournament)
                      )}

                      {col.stage === 'final' && (
                        <div className="mt-2 rounded-xl border border-[#F0B93A]/35 bg-gradient-to-b from-[#F0B93A]/15 to-transparent p-3.5 text-center">
                          <Trophy className="mx-auto h-6 w-6 text-[#FFD466]" />
                          <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-[#FFD466]">
                            {locale === 'zh'
                              ? '奥运金牌冠军'
                              : locale === 'ko'
                                ? '올림픽 금메달 챔피언'
                                : 'OLYMPIC CHAMPION'}
                          </div>
                          <div className="mt-1 text-sm font-extrabold text-white">
                            {(() => {
                              const fin = col.slots[0];
                              const champ = getSeedById(
                                activeTournament,
                                fin?.winnerSeedId
                              );
                              return champ
                                ? `${champ.countryFlag} ${formatSeedName(champ)}`
                                : '—';
                            })()}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Earned Olympic Medals Cabinet Strip */}
      {olympicMedals.length > 0 && (
        <div className="hud-card rounded-2xl p-4">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-[#F5F2EB]">
            <Award className="h-4 w-4 text-[#F0B93A]" />
            <span>
              {locale === 'zh'
                ? '已获奥运奖牌档案'
                : locale === 'ko'
                  ? '획득한 올림픽 메달 기록'
                  : 'EARNED OLYMPIC MEDALS'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {olympicMedals.slice(0, 8).map((m) => (
              <div
                key={m.id}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0A0F1A] px-3 py-1.5 text-xs"
              >
                <span>
                  {m.medal === 'gold' ? '🥇' : m.medal === 'silver' ? '🥈' : '🥉'}
                </span>
                <span className="font-bold text-white">
                  {lt(m.weightClassLabel)}
                </span>
                <span className="font-score text-[11px] text-[#FFD466]">
                  +{m.worldRankingPointsEarned} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
