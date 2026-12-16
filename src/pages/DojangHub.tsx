import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  Flame,
  Play,
  Shield,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
  Volume2,
} from 'lucide-react';
import type { BeltRankId, DailyQuest, PageProps } from '../types/taekwondo';
import {
  BELT_ORDER,
  BELT_VISUALS,
  useDojangStore,
} from '../store/useDojangStore';
import { DAILY_QUESTS, getBeltById } from '../data/curriculum';
import { POOMSAE_LIST, getPoomsaeById } from '../data/poomsae';
import { TECHNIQUES } from '../data/techniques';
import { soundEngine } from '../audio/soundEngine';
import { BeltBadge } from '../components/layout/BeltBadge';

const FEATURED_BELT_MILESTONES: BeltRankId[] = [
  '10-geup',
  '8-geup',
  '6-geup',
  '4-geup',
  '2-geup',
  '1-geup',
  '1-dan',
  '2-dan',
  '3-dan',
  '9-dan',
];

const FEATURED_FORM_IDS = [
  'taegeuk-1',
  'taegeuk-4',
  'taegeuk-6',
  'taegeuk-8',
  'koryo',
  'keumgang',
] as const;

function polarPoint(
  cx: number,
  cy: number,
  radius: number,
  index: number,
  total: number
) {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / total;
  return {
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  };
}

export function DojangHub({ onNavigate }: PageProps) {
  const {
    state,
    currentBeltVisual,
    nextBeltVisual,
    xpProgressPercent,
    completeDailyQuest,
    setPlayerName,
  } = useDojangStore();

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(state.playerName);
  const [saluteActive, setSaluteActive] = useState(false);

  const currentBeltData = getBeltById(state.currentBeltId);
  const recommendedFormId =
    currentBeltData?.requiredPoomsaeId ??
    currentBeltVisual.nextPoomsaeId ??
    'taegeuk-1';
  const recommendedForm =
    getPoomsaeById(recommendedFormId) ?? POOMSAE_LIST[0];

  const maxPossibleStars = POOMSAE_LIST.length * 3;
  const totalTechniques = TECHNIQUES.length;

  // Aggregate live athlete telemetry
  const stats = useMemo(() => {
    const records = Object.values(state.poomsaeRecords);
    const totalStars = records.reduce((sum, r) => sum + r.stars, 0);
    const formsScored = records.length;
    const avgPoomsaeScore =
      formsScored > 0
        ? records.reduce((sum, r) => sum + r.bestScore, 0) / formsScored
        : 0;

    const refAccuracy =
      state.refereeAttempted > 0
        ? Math.round((state.refereeCorrect / state.refereeAttempted) * 100)
        : 0;

    const beltProgress = Math.round(
      ((BELT_ORDER.indexOf(state.currentBeltId) + 1) / BELT_ORDER.length) * 100
    );

    const codexRatio =
      totalTechniques > 0
        ? state.masteredTechniqueIds.length / totalTechniques
        : 0;

    // 5-pillar Mastery Radar metrics (floor ~20 so radar polygon reads cleanly on day 1)
    const radarAxes = [
      {
        label: 'Poomsae',
        ko: '품새',
        value: Math.min(
          100,
          Math.round(22 + avgPoomsaeScore * 6.5 + formsScored * 3)
        ),
      },
      {
        label: 'Kyorugi',
        ko: '겨루기',
        value: Math.min(
          100,
          Math.round(
            24 +
              Math.max(0, state.olympicRating - 1150) * 0.12 +
              state.kyorugiWins * 10
          )
        ),
      },
      {
        label: 'WT Rules',
        ko: '심판',
        value: Math.min(
          100,
          Math.round(
            20 + refAccuracy * 0.55 + Math.min(25, state.refereeCorrect * 3)
          )
        ),
      },
      {
        label: 'Codex',
        ko: '기술',
        value: Math.min(
          100,
          Math.round(
            20 + codexRatio * 62 + (state.terminologyBestScore > 0 ? 18 : 0)
          )
        ),
      },
      {
        label: 'Simsa',
        ko: '승급',
        value: Math.min(
          100,
          Math.round(18 + beltProgress * 0.72 + state.passedExamIds.length * 8)
        ),
      },
    ];

    return {
      totalStars,
      formsScored,
      avgPoomsaeScore,
      refAccuracy,
      radarAxes,
    };
  }, [state, totalTechniques]);

  const handleDojangSalute = () => {
    soundEngine.unlockAudio();
    soundEngine.playBukDrum(1.1);
    setTimeout(() => soundEngine.playClapper(), 260);
    soundEngine.speakKorean('차렷! 경례! 태권도!');
    setSaluteActive(true);
    setTimeout(() => setSaluteActive(false), 1800);
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    setPlayerName(draftName);
    setEditingName(false);
    soundEngine.playUiClick();
  };

  const handleClaimQuest = (quest: DailyQuest) => {
    soundEngine.unlockAudio();
    const claimed = completeDailyQuest(quest.id, quest.xpReward);
    if (claimed) {
      soundEngine.playSuccess();
    }
  };

  const radarCx = 135;
  const radarCy = 128;
  const radarR = 86;
  const radarPolygon = stats.radarAxes
    .map((axis, idx) => {
      const p = polarPoint(
        radarCx,
        radarCy,
        (radarR * axis.value) / 100,
        idx,
        stats.radarAxes.length
      );
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 pt-6 pb-10 space-y-8">
      {/* =================================================================== */}
      {/* 1. CINEMATIC NEO-DOJANG HERO COMMAND BANNER                         */}
      {/* =================================================================== */}
      <section className="relative overflow-hidden rounded-3xl border border-white/12 bg-[#0D131F] shadow-2xl">
        <img
          src="/assets/dojang-hero.svg"
          alt="Kukkiwon Modern Heritage Neo-Dojang"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-95 select-none pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090C12]/95 via-[#090C12]/72 to-[#090C12]/35 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090C12] via-transparent to-transparent opacity-80 pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-8 lg:p-10 items-center">
          {/* Left Hero Copy & Mission Launch */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F0B93A]/40 bg-[#F0B93A]/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFD466]">
                <Sparkles className="h-3.5 w-3.5" />
                Kukkiwon Standard · WT Olympic Rules
              </span>
              <button
                type="button"
                onClick={handleDojangSalute}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-korean font-medium transition-all cursor-pointer ${
                  saluteActive
                    ? 'border-[#FFD466] bg-[#F0B93A]/25 text-white scale-105'
                    : 'border-white/15 bg-white/[0.06] text-[#F5F2EB]/90 hover:border-[#F0B93A]/50 hover:text-[#FFD466]'
                }`}
                title="Play Traditional Dojang Bow Salute Audio"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#F0B93A]" />
                {saluteActive
                  ? '차렷 · 경례! (Kyeong-rye!)'
                  : '도장 인사 · Charyeot, Kyeong-rye'}
              </button>
            </div>

            <div>
              <p className="font-korean text-sm text-[#4C8DFF] font-medium tracking-wider mb-1">
                세계태권도본부 국기원 · 정통 품새 &amp; 올림픽 겨루기
              </p>
              <h1 className="font-display-regal text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#F5F2EB] leading-[1.1]">
                MASTER THE WAY OF{' '}
                <span className="bg-gradient-to-r from-[#4C8DFF] via-[#F5F2EB] to-[#FF5A67] bg-clip-text text-transparent">
                  POOMSAE &amp; KYORUGI
                </span>
              </h1>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-[#A9B2C3] leading-relaxed">
                Train all{' '}
                <strong className="text-[#F5F2EB]">
                  {POOMSAE_LIST.length} official Kukkiwon Poomsae
                </strong>{' '}
                under WT 10.00-point scoring, battle on the{' '}
                <strong className="text-[#F5F2EB]">
                  8m×8m Olympic PSS Octagon
                </strong>{' '}
                under Best-of-3 rules, and earn your{' '}
                <strong className="text-[#FFD466]">
                  10th Geup → 9th Dan
                </strong>{' '}
                Simsa certifications.
              </p>
            </div>

            {/* Primary Mission CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlockAudio();
                  soundEngine.playBukDrum(0.9);
                  onNavigate('poomsae', { formId: recommendedForm.id });
                }}
                className="group inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#1E6BFF] to-[#1552CC] px-5 py-3.5 text-sm font-semibold text-white shadow-lg chung-glow hover:brightness-110 transition-all cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Train {recommendedForm.nameEn.split(' (')[0]}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlockAudio();
                  soundEngine.playWhistle('short');
                  onNavigate('kyorugi');
                }}
                className="group inline-flex items-center gap-2.5 rounded-xl border border-[#E63946]/55 bg-gradient-to-r from-[#E63946]/25 to-[#E63946]/10 px-5 py-3.5 text-sm font-semibold text-[#F5F2EB] hover:bg-[#E63946]/30 hover:border-[#FF5A67] transition-all cursor-pointer"
              >
                <Swords className="h-4 w-4 text-[#FF7A84]" />
                <span>Enter Olympic Octagon</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlockAudio();
                  soundEngine.playUiClick();
                  onNavigate('simsa');
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-[#F0B93A]/35 bg-[#F0B93A]/10 px-4 py-3.5 text-sm font-medium text-[#FFD466] hover:bg-[#F0B93A]/20 transition-all cursor-pointer"
              >
                <Award className="h-4 w-4" />
                <span>Simsa Exam</span>
              </button>
            </div>

            {/* Recommended Next Curriculum Callout */}
            <div className="inline-flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#090C12]/70 px-4 py-2.5 backdrop-blur-md text-xs">
              <span className="rounded bg-[#1E6BFF]/20 px-2 py-0.5 font-semibold text-[#7CB0FF] uppercase tracking-wider text-[10px]">
                Next Focus
              </span>
              <span className="font-korean text-[#FFD466] font-medium">
                {recommendedForm.nameKo}
                {recommendedForm.trigram
                  ? ` · ${recommendedForm.trigram.hangul} (${recommendedForm.trigram.symbol})`
                  : ` · ${recommendedForm.yeonmuseonGlyph}`}
              </span>
              <span className="text-white/25">|</span>
              <span className="text-[#A9B2C3]">
                {recommendedForm.movementCount} Kukkiwon moves ·{' '}
                {recommendedForm.summary}
              </span>
            </div>
          </div>

          {/* Right Athlete Rank Dossier Panel */}
          <div className="lg:col-span-5">
            <div className="hud-card rounded-2xl p-5 sm:p-6 space-y-5 border-[#F0B93A]/20">
              {/* Athlete Identity Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[#A9B2C3]">
                    {currentBeltData?.title ?? 'Registered Kukkiwon Athlete'}
                  </div>
                  {editingName ? (
                    <form
                      onSubmit={handleSaveName}
                      className="mt-1 flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        maxLength={32}
                        autoFocus
                        className="w-full rounded-lg border border-[#F0B93A]/50 bg-[#090C12] px-2.5 py-1 text-sm font-semibold text-[#F5F2EB] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#F0B93A] px-2.5 py-1 text-xs font-bold text-[#090C12] cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </form>
                  ) : (
                    <div className="mt-0.5 flex items-center gap-2">
                      <h2 className="truncate text-lg font-bold text-[#F5F2EB]">
                        {state.playerName}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftName(state.playerName);
                          setEditingName(true);
                        }}
                        aria-label="Edit athlete name"
                        className="rounded p-1 text-[#A9B2C3] hover:bg-white/10 hover:text-[#FFD466] transition-colors cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 rounded-full border border-[#F0B93A]/35 bg-[#F0B93A]/10 px-2.5 py-1 text-xs font-score text-[#FFD466]">
                  <Flame className="h-3.5 w-3.5" />
                  <span>{state.streakDays}d Streak</span>
                </div>
              </div>

              {/* Belt Showcase & XP Bar */}
              <div className="rounded-xl border border-white/10 bg-[#090C12]/65 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#F5F2EB]">
                      {currentBeltVisual.shortName} ·{' '}
                      {currentBeltVisual.englishName}
                    </div>
                    <div className="font-korean text-xs text-[#FFD466] mt-0.5">
                      {currentBeltVisual.koreanName}
                    </div>
                  </div>
                  <BeltBadge beltId={state.currentBeltId} size="lg" />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="text-[#A9B2C3]">
                      {nextBeltVisual
                        ? `Progress to ${nextBeltVisual.shortName} (${nextBeltVisual.koreanName})`
                        : 'Supreme 9th Dan Grandmaster'}
                    </span>
                    <span className="font-score font-semibold text-[#FFD466]">
                      {state.xp}
                      {nextBeltVisual ? ` / ${nextBeltVisual.requiredXP} XP` : ' XP'}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#1E6BFF] via-[#F0B93A] to-[#FFD466] transition-all duration-700"
                      style={{ width: `${xpProgressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 4 Live Telemetry Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A9B2C3]">
                    <Star className="h-3.5 w-3.5 text-[#F0B93A]" />
                    <span>Poomsae Stars</span>
                  </div>
                  <div className="mt-1 font-score text-lg font-bold text-[#F5F2EB]">
                    {stats.totalStars}
                    <span className="text-xs font-normal text-[#A9B2C3]">
                      {' '}
                      / {maxPossibleStars}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A9B2C3]">
                    <Trophy className="h-3.5 w-3.5 text-[#4C8DFF]" />
                    <span>WT Elo Rating</span>
                  </div>
                  <div className="mt-1 font-score text-lg font-bold text-[#F5F2EB]">
                    {state.olympicRating}
                    <span className="ml-1.5 text-[11px] font-normal text-[#A9B2C3]">
                      ({state.kyorugiWins}W-{state.kyorugiLosses}L)
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A9B2C3]">
                    <BookOpen className="h-3.5 w-3.5 text-[#22C58B]" />
                    <span>Codex Mastered</span>
                  </div>
                  <div className="mt-1 font-score text-lg font-bold text-[#F5F2EB]">
                    {state.masteredTechniqueIds.length}
                    <span className="text-xs font-normal text-[#A9B2C3]">
                      {' '}
                      / {totalTechniques}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A9B2C3]">
                    <Target className="h-3.5 w-3.5 text-[#FF7A84]" />
                    <span>Referee Eye</span>
                  </div>
                  <div className="mt-1 font-score text-lg font-bold text-[#F5F2EB]">
                    {state.refereeAttempted > 0 ? `${stats.refAccuracy}%` : '—'}
                    <span className="ml-1.5 text-[11px] font-normal text-[#A9B2C3]">
                      ({state.refereeCorrect}/{state.refereeAttempted})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. BELT PROGRESSION TRACK (GEUP → DAN JOURNEY)                      */}
      {/* =================================================================== */}
      <section className="hud-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#F0B93A]" />
              <h2 className="font-display-regal text-base sm:text-lg font-bold tracking-wide text-[#F5F2EB]">
                KUKKIWON BELT PROGRESSION TRACK
              </h2>
              <span className="font-korean text-xs text-[#A9B2C3]">
                10급 → 9단 승급 로드맵
              </span>
            </div>
            <p className="text-xs text-[#A9B2C3] mt-0.5">
              All {POOMSAE_LIST.length} forms are open in Free-Play Training. Pass official Simsa Promotion Boards to earn your Geup &amp; Dan rank certificates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onNavigate('simsa');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0B93A]/40 bg-[#F0B93A]/10 px-3.5 py-2 text-xs font-semibold text-[#FFD466] hover:bg-[#F0B93A]/20 transition-colors cursor-pointer shrink-0"
          >
            <span>Open Full 19-Rank Ladder</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
          {FEATURED_BELT_MILESTONES.map((beltId) => {
            const visual = BELT_VISUALS[beltId];
            const currentOrder = currentBeltVisual.order;
            const isCurrent = beltId === state.currentBeltId;
            const isEarned = visual.order < currentOrder;
            return (
              <button
                key={beltId}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onNavigate('simsa');
                }}
                className={`group flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition-all cursor-pointer ${
                  isCurrent
                    ? 'border-[#F0B93A] bg-[#F0B93A]/14 gold-glow'
                    : isEarned
                      ? 'border-[#22C58B]/35 bg-[#22C58B]/8'
                      : 'border-white/[0.08] bg-[#090C12]/55 hover:border-white/25'
                }`}
              >
                <div className="relative">
                  <BeltBadge beltId={beltId} size="sm" />
                  {isEarned && (
                    <CheckCircle2 className="absolute -right-2 -top-2 h-3.5 w-3.5 text-[#22C58B] bg-[#090C12] rounded-full" />
                  )}
                </div>
                <div>
                  <div
                    className={`text-[11px] font-bold ${
                      isCurrent ? 'text-[#FFD466]' : 'text-[#F5F2EB]'
                    }`}
                  >
                    {visual.shortName}
                  </div>
                  <div className="font-korean text-[10px] text-[#A9B2C3]">
                    {visual.koreanName.split(' ')[0]}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. FOUR AAA QUICK-LAUNCH ACADEMY MODULES                            */}
      {/* =================================================================== */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display-regal text-lg sm:text-xl font-bold tracking-wide text-[#F5F2EB]">
              ACADEMY TRAINING ARENAS
            </h2>
            <p className="text-xs text-[#A9B2C3]">
              Choose your discipline — Poomsae choreography, Olympic PSS sparring, Kukkiwon biomechanics, or Promotion Board exams.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Card 1: Poomsae Arena */}
          <div
            onClick={() => {
              soundEngine.unlockAudio();
              soundEngine.playUiClick();
              onNavigate('poomsae', { formId: recommendedForm.id });
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onNavigate('poomsae', { formId: recommendedForm.id });
              }
            }}
            className="hud-card hud-card-hover group relative overflow-hidden rounded-2xl p-6 cursor-pointer flex flex-col justify-between min-h-[235px]"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#1E6BFF]/18 blur-2xl group-hover:bg-[#1E6BFF]/28 transition-colors" />
            <div className="relative z-10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-lg border border-[#1E6BFF]/40 bg-[#1E6BFF]/15 px-2.5 py-1 text-xs font-semibold text-[#7CB0FF]">
                  <Shield className="h-3.5 w-3.5" />
                  POOMSAE STUDIO · 품새
                </span>
                <span className="font-score text-xs text-[#A9B2C3]">
                  {stats.formsScored}/{POOMSAE_LIST.length} FORMS SCORED
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#F5F2EB] group-hover:text-[#7CB0FF] transition-colors">
                Kukkiwon Poomsae Arena
              </h3>
              <p className="text-sm text-[#A9B2C3] leading-relaxed">
                Articulated 2.5D Dobok kinematics, interactive Yeonmuseon floor diagrams, WT 10.00-point live rhythm execution, and International Referee Eye fault-spotting across Taegeuk 1–8 &amp; all 9 Dan forms.
              </p>
            </div>

            <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-[#A9B2C3]">
                <span className="rounded bg-white/[0.06] px-2 py-0.5">Master Study</span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">WT 10.00 Game</span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">Referee Eye</span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7CB0FF] group-hover:translate-x-1 transition-transform">
                Enter <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          {/* Card 2: Kyorugi Octagon */}
          <div
            onClick={() => {
              soundEngine.unlockAudio();
              soundEngine.playUiClick();
              onNavigate('kyorugi');
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onNavigate('kyorugi');
              }
            }}
            className="hud-card hud-card-hover group relative overflow-hidden rounded-2xl p-6 cursor-pointer flex flex-col justify-between min-h-[235px]"
          >
            <img
              src="/assets/kyorugi-octagon.svg"
              alt="Olympic Kyorugi Octagon"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-28 group-hover:opacity-40 transition-opacity"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D131F] via-[#0D131F]/80 to-[#0D131F]/45" />

            <div className="relative z-10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-lg border border-[#E63946]/45 bg-[#E63946]/20 px-2.5 py-1 text-xs font-semibold text-[#FF7A84]">
                  <Swords className="h-3.5 w-3.5" />
                  OLYMPIC KYORUGI · 겨루기
                </span>
                <span className="font-score text-xs text-[#FFD466]">
                  ELO {state.olympicRating}
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#F5F2EB] group-hover:text-[#FF7A84] transition-colors">
                WT Olympic Kyorugi Octagon
              </h3>
              <p className="text-sm text-[#A9B2C3] leading-relaxed">
                Real-time 60fps sparring on an 8m×8m octagonal mat with PSS electronic impact thresholds (1–5 pts), Best-of-3 rounds, 12-pt PTG, Gam-jeom enforcement, Instant Video Replay (IVR), and Center Referee Lab.
              </p>
            </div>

            <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-[#A9B2C3]">
                <span className="rounded bg-white/[0.08] px-2 py-0.5">Best-of-3</span>
                <span className="rounded bg-white/[0.08] px-2 py-0.5">IVR Replay</span>
                <span className="rounded bg-white/[0.08] px-2 py-0.5">Referee Lab</span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF7A84] group-hover:translate-x-1 transition-transform">
                Fight <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          {/* Card 3: Technique Codex */}
          <div
            onClick={() => {
              soundEngine.unlockAudio();
              soundEngine.playUiClick();
              onNavigate('codex');
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onNavigate('codex');
              }
            }}
            className="hud-card hud-card-hover group relative overflow-hidden rounded-2xl p-6 cursor-pointer flex flex-col justify-between min-h-[215px]"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#22C58B]/14 blur-2xl group-hover:bg-[#22C58B]/24 transition-colors" />
            <div className="relative z-10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-lg border border-[#22C58B]/40 bg-[#22C58B]/15 px-2.5 py-1 text-xs font-semibold text-[#5CE1B1]">
                  <BookOpen className="h-3.5 w-3.5" />
                  TECHNIQUE CODEX · 기술도감
                </span>
                <span className="font-score text-xs text-[#A9B2C3]">
                  {state.masteredTechniqueIds.length}/{totalTechniques} MASTERED
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#F5F2EB] group-hover:text-[#5CE1B1] transition-colors">
                Biomechanics, Palgwae &amp; Hangul Blitz
              </h3>
              <p className="text-sm text-[#A9B2C3] leading-relaxed">
                Explore {totalTechniques} Kukkiwon stances, blocks, strikes, and kicks with vector biomechanical blueprints, Korean audio pronunciation, the 8-Trigram Palgwae Philosophy Compass, and 60s Terminology Blitz.
              </p>
            </div>

            <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-[#A9B2C3]">
                <span className="rounded bg-white/[0.06] px-2 py-0.5">Palgwae Wheel</span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">WT Rulebook</span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">Blitz Drill</span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5CE1B1] group-hover:translate-x-1 transition-transform">
                Study <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          {/* Card 4: Simsa Promotion Hall */}
          <div
            onClick={() => {
              soundEngine.unlockAudio();
              soundEngine.playUiClick();
              onNavigate('simsa');
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onNavigate('simsa');
              }
            }}
            className="hud-card hud-card-hover group relative overflow-hidden rounded-2xl p-6 cursor-pointer flex flex-col justify-between min-h-[215px]"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#F0B93A]/15 blur-2xl group-hover:bg-[#F0B93A]/25 transition-colors" />
            <div className="relative z-10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-lg border border-[#F0B93A]/45 bg-[#F0B93A]/15 px-2.5 py-1 text-xs font-semibold text-[#FFD466]">
                  <Award className="h-3.5 w-3.5" />
                  SIMSA PROMOTION HALL · 승급심사
                </span>
                <span className="font-score text-xs text-[#FFD466]">
                  {state.passedExamIds.length} EXAMS PASSED
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#F5F2EB] group-hover:text-[#FFD466] transition-colors">
                Official Geup &amp; Dan Promotion Board
              </h3>
              <p className="text-sm text-[#A9B2C3] leading-relaxed">
                Face the 3-Judge Kukkiwon Examination Board across Korean terminology oral, Poomsae verification, and WT Kyorugi tactical judgment to unlock your next belt and official printable digital Dan/Geup Certificate.
              </p>
            </div>

            <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-[#A9B2C3]">
                <span className="rounded bg-white/[0.06] px-2 py-0.5">3-Judge Board</span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">Belt Ceremony</span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">Certificate</span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFD466] group-hover:translate-x-1 transition-transform">
                Challenge <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 4. DAILY DOJANG QUESTS & KUKKIWON MASTERY RADAR                     */}
      {/* =================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Quests from kukkiwon-data */}
        <div className="lg:col-span-7 hud-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#F0B93A]" />
                <h2 className="font-display-regal text-base sm:text-lg font-bold tracking-wide text-[#F5F2EB]">
                  DAILY DOJANG QUESTS
                </h2>
                <span className="font-korean text-xs text-[#A9B2C3]">
                  일일 수련 과제
                </span>
              </div>
              <p className="text-xs text-[#A9B2C3] mt-0.5">
                Complete daily technical drills to accelerate your XP toward the next Simsa promotion.
              </p>
            </div>
            <span className="font-score text-xs text-[#FFD466] rounded-full border border-[#F0B93A]/35 bg-[#F0B93A]/10 px-2.5 py-1">
              {state.completedQuestIds.length}/{DAILY_QUESTS.length} CLAIMED
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {DAILY_QUESTS.map((quest) => {
              const progress = state.questProgress[quest.id] ?? 0;
              const isClaimed = state.completedQuestIds.includes(quest.id);
              const isReady = progress >= quest.targetCount;
              const pct = Math.min(
                100,
                Math.round((progress / quest.targetCount) * 100)
              );

              return (
                <div
                  key={quest.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    isClaimed
                      ? 'border-[#22C58B]/30 bg-[#22C58B]/[0.06]'
                      : isReady
                        ? 'border-[#F0B93A]/55 bg-[#F0B93A]/[0.08]'
                        : 'border-white/[0.08] bg-[#090C12]/55'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#F5F2EB]">
                          {quest.title}
                        </span>
                        <span className="rounded bg-[#F0B93A]/15 px-1.5 py-0.5 font-score text-[10px] font-semibold text-[#FFD466]">
                          +{quest.xpReward} XP
                        </span>
                      </div>
                      <p className="text-xs text-[#A9B2C3]">
                        {quest.description}
                      </p>
                      <div className="pt-1 flex items-center gap-2.5">
                        <div className="h-1.5 flex-1 max-w-[220px] overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isClaimed
                                ? 'bg-[#22C58B]'
                                : isReady
                                  ? 'bg-[#FFD466]'
                                  : 'bg-[#1E6BFF]'
                            }`}
                            style={{ width: `${isClaimed ? 100 : pct}%` }}
                          />
                        </div>
                        <span className="font-score text-[11px] text-[#A9B2C3]">
                          {Math.min(progress, quest.targetCount)} / {quest.targetCount}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isClaimed ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#22C58B]/35 bg-[#22C58B]/15 px-3 py-1.5 text-xs font-semibold text-[#5CE1B1]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Claimed
                        </span>
                      ) : isReady ? (
                        <button
                          type="button"
                          onClick={() => handleClaimQuest(quest)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#F0B93A] to-[#FFD466] px-3.5 py-1.5 text-xs font-bold text-[#090C12] shadow hover:brightness-110 transition-all cursor-pointer"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Claim +{quest.xpReward} XP
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUiClick();
                            onNavigate(
                              quest.targetPage,
                              quest.type === 'referee'
                                ? { tab: 'referee' }
                                : undefined
                            );
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-[#F5F2EB] hover:border-[#4C8DFF]/60 hover:text-[#7CB0FF] transition-colors cursor-pointer"
                        >
                          <span>Start</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Kukkiwon 5-Pillar Mastery Radar */}
        <div className="lg:col-span-5 hud-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#4C8DFF]" />
                <h2 className="font-display-regal text-base sm:text-lg font-bold tracking-wide text-[#F5F2EB]">
                  MASTERY RADAR
                </h2>
              </div>
              <span className="font-korean text-xs text-[#A9B2C3]">
                태권도 역량 지표
              </span>
            </div>
            <p className="text-xs text-[#A9B2C3] mt-0.5">
              Live balanced progression across forms, sparring, WT rules, biomechanics, and Simsa rank.
            </p>
          </div>

          {/* Crisp SVG Pentagon Radar */}
          <div className="my-3 flex items-center justify-center">
            <svg
              viewBox="0 0 270 250"
              className="w-full max-w-[300px] h-auto"
              role="img"
              aria-label="Kukkiwon 5-Pillar Mastery Radar"
            >
              {[0.25, 0.5, 0.75, 1].map((scale) => {
                const pts = stats.radarAxes
                  .map((_, i) => {
                    const p = polarPoint(
                      radarCx,
                      radarCy,
                      radarR * scale,
                      i,
                      stats.radarAxes.length
                    );
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={scale}
                    points={pts}
                    fill="none"
                    stroke="rgba(245,242,235,0.12)"
                    strokeWidth="1"
                  />
                );
              })}

              {stats.radarAxes.map((axis, i) => {
                const end = polarPoint(
                  radarCx,
                  radarCy,
                  radarR,
                  i,
                  stats.radarAxes.length
                );
                const lbl = polarPoint(
                  radarCx,
                  radarCy,
                  radarR + 24,
                  i,
                  stats.radarAxes.length
                );
                return (
                  <g key={axis.label}>
                    <line
                      x1={radarCx}
                      y1={radarCy}
                      x2={end.x}
                      y2={end.y}
                      stroke="rgba(245,242,235,0.12)"
                      strokeWidth="1"
                    />
                    <text
                      x={lbl.x}
                      y={lbl.y - 2}
                      textAnchor="middle"
                      fill="#F5F2EB"
                      fontSize="10.5"
                      fontWeight="600"
                    >
                      {axis.label}
                    </text>
                    <text
                      x={lbl.x}
                      y={lbl.y + 11}
                      textAnchor="middle"
                      fill="#F0B93A"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {axis.value}%
                    </text>
                  </g>
                );
              })}

              <polygon
                points={radarPolygon}
                fill="rgba(30, 107, 255, 0.28)"
                stroke="#4C8DFF"
                strokeWidth="2.2"
              />

              {stats.radarAxes.map((axis, i) => {
                const pt = polarPoint(
                  radarCx,
                  radarCy,
                  (radarR * axis.value) / 100,
                  i,
                  stats.radarAxes.length
                );
                return (
                  <circle
                    key={axis.label}
                    cx={pt.x}
                    cy={pt.y}
                    r="4"
                    fill="#FFD466"
                    stroke="#090C12"
                    strokeWidth="1.5"
                  />
                );
              })}
            </svg>
          </div>

          <div className="space-y-3">
            {currentBeltData && (
              <div className="rounded-xl border border-[#F0B93A]/20 bg-[#F0B93A]/[0.05] px-4 py-3 text-xs text-[#F5F2EB]/90 italic">
                “{currentBeltData.philosophy}”
              </div>
            )}
            <div className="rounded-xl border border-white/[0.08] bg-[#090C12]/65 px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-[#A9B2C3]">
                Poomsae Avg:{' '}
                <strong className="font-score text-[#F5F2EB]">
                  {stats.formsScored > 0
                    ? `${stats.avgPoomsaeScore.toFixed(2)} / 10.00`
                    : 'Unscored'}
                </strong>
              </span>
              <span className="text-[#A9B2C3]">
                Blitz Best:{' '}
                <strong className="font-score text-[#FFD466]">
                  {state.terminologyBestScore}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 5. QUICK-JUMP ICONIC KUKKIWON POOMSAE SHOWCASE                      */}
      {/* =================================================================== */}
      <section className="hud-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Play className="h-4 w-4 text-[#4C8DFF]" />
              <h2 className="font-display-regal text-base sm:text-lg font-bold tracking-wide text-[#F5F2EB]">
                ICONIC KUKKIWON FORMS — QUICK LAUNCH
              </h2>
            </div>
            <p className="text-xs text-[#A9B2C3] mt-0.5">
              Jump directly into study, live WT 10.00 scoring, or Referee Eye for signature Geup &amp; Black Belt Dan forms.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onNavigate('poomsae');
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#7CB0FF] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            Browse All {POOMSAE_LIST.length} Forms{' '}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {FEATURED_FORM_IDS.map((formId) => {
            const form = getPoomsaeById(formId);
            if (!form) return null;
            const rec = state.poomsaeRecords[formId];
            const isDan = form.tier === 'dan';
            return (
              <button
                key={formId}
                type="button"
                onClick={() => {
                  soundEngine.unlockAudio();
                  soundEngine.playUiClick();
                  onNavigate('poomsae', { formId });
                }}
                className="group rounded-xl border border-white/[0.08] bg-[#090C12]/65 p-3.5 text-left hover:border-[#4C8DFF]/55 hover:bg-[#111722] transition-all cursor-pointer flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        isDan
                          ? 'bg-[#F0B93A]/15 text-[#FFD466]'
                          : 'bg-[#1E6BFF]/15 text-[#7CB0FF]'
                      }`}
                    >
                      {isDan ? 'Dan' : 'Taegeuk'}
                    </span>
                    <span className="font-score text-[10px] text-[#A9B2C3]">
                      {form.movementCount} moves
                    </span>
                  </div>
                  <div className="mt-2 text-sm font-bold text-[#F5F2EB] group-hover:text-[#7CB0FF] transition-colors">
                    {form.nameEn.split(' (')[0]}
                  </div>
                  <div className="font-korean text-[11px] text-[#A9B2C3] truncate">
                    {form.nameKo}{' '}
                    {form.trigram
                      ? `· ${form.trigram.symbol}`
                      : `· ${form.yeonmuseonGlyph}`}
                  </div>
                </div>

                <div className="pt-2 border-t border-white/[0.07] flex items-center justify-between">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-3 w-3 ${
                          (rec?.stars ?? 0) >= s
                            ? 'fill-[#F0B93A] text-[#F0B93A]'
                            : 'text-white/15'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-score text-[11px] text-[#F5F2EB]">
                    {rec ? rec.bestScore.toFixed(2) : 'Train'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default DojangHub;
