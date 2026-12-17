import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Compass,
  Download,
  Dumbbell,
  Edit3,
  Film,
  Flame,
  Medal,
  Play,
  Shield,
  Smartphone,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
  Upload,
  Volume2,
} from 'lucide-react';
import type { DailyQuest, PageProps } from '../types/taekwondo';
import {
  BELT_ORDER,
  BELT_VISUALS,
  DAN_BELT_IDS,
  GEUP_BELT_IDS,
  useDojangStore,
} from '../store/useDojangStore';
import { DAILY_QUESTS, getBeltById } from '../data/curriculum';
import { POOMSAE_LIST, getPoomsaeById } from '../data/poomsae';
import { TECHNIQUES } from '../data/techniques';
import { soundEngine } from '../audio/soundEngine';
import { useI18n } from '../i18n';
import { BeltBadge } from '../components/layout/BeltBadge';
import { KoreanTerm } from '../components/common/KoreanTerm';
import {
  downloadJsonFile,
  usePwaInstall,
} from '../components/layout/usePwaInstall';

const FEATURED_FORM_IDS = [
  'taegeuk-1',
  'taegeuk-4',
  'taegeuk-6',
  'taegeuk-8',
  'koryo',
  'keumgang',
] as const;

const FORM_ZH_FALLBACK: Record<string, string> = {
  'taegeuk-1': '太极一章',
  'taegeuk-2': '太极二章',
  'taegeuk-3': '太极三章',
  'taegeuk-4': '太极四章',
  'taegeuk-5': '太极五章',
  'taegeuk-6': '太极六章',
  'taegeuk-7': '太极七章',
  'taegeuk-8': '太极八章',
  koryo: '高丽',
  keumgang: '金刚',
  taebaek: '太白',
  pyongwon: '平原',
  sipjin: '十进',
  jitae: '地太',
  chonkwon: '天拳',
  hansoo: '汉水',
  ilyeo: '一如',
};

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
    exportProfileJson,
    importProfileJson,
  } = useDojangStore();

  const { locale, t, pick } = useI18n();
  const { isInstalled, triggerInstall } = usePwaInstall();

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(state.playerName);
  const [saluteActive, setSaluteActive] = useState(false);
  const [beltTrackTier, setBeltTrackTier] = useState<'geup' | 'dan'>('geup');
  const [backupToast, setBackupToast] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const hubFileInputRef = useRef<HTMLInputElement>(null);

  const currentBeltData = getBeltById(state.currentBeltId);
  const recommendedFormId =
    currentBeltData?.requiredPoomsaeId ??
    currentBeltVisual.nextPoomsaeId ??
    'taegeuk-1';
  const recommendedForm =
    getPoomsaeById(recommendedFormId) ?? POOMSAE_LIST[0];

  const maxPossibleStars = POOMSAE_LIST.length * 3;
  const totalTechniques = TECHNIQUES.length;
  const completedDrillsCount = Object.keys(state.completedDrills).length;

  const medalCounts = useMemo(() => {
    let gold = 0;
    let silver = 0;
    let bronze = 0;
    for (const m of state.olympicMedals) {
      if (m.medal === 'gold') gold += 1;
      else if (m.medal === 'silver') silver += 1;
      else bronze += 1;
    }
    return { gold, silver, bronze };
  }, [state.olympicMedals]);

  const activeTournamentStageLabel = useMemo(() => {
    if (!state.activeTournament || state.activeTournament.status !== 'active') {
      return null;
    }
    const map = {
      r16: t('tournament.stageR16'),
      qf: t('tournament.stageQf'),
      sf: t('tournament.stageSf'),
      final: t('tournament.stageFinal'),
    };
    return map[state.activeTournament.stage];
  }, [state.activeTournament, t]);

  const recommendedFormLabel = pick({
    zh: recommendedForm.nameZh ?? FORM_ZH_FALLBACK[recommendedForm.id],
    en: recommendedForm.nameEn.split(' (')[0],
    ko: recommendedForm.nameKo,
  });

  const currentBeltFullName =
    locale === 'zh'
      ? `${currentBeltVisual.shortNameZh} · ${currentBeltVisual.chineseName}`
      : locale === 'ko'
        ? currentBeltVisual.koreanName
        : `${currentBeltVisual.shortName} · ${currentBeltVisual.englishName}`;

  const nextBeltLabel = nextBeltVisual
    ? locale === 'zh'
      ? `${nextBeltVisual.shortNameZh} ${nextBeltVisual.chineseName}`
      : locale === 'ko'
        ? nextBeltVisual.koreanName
        : `${nextBeltVisual.shortName} (${nextBeltVisual.englishName})`
    : '';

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

    const radarAxes = [
      {
        label: t('hub.radarPoomsae'),
        value: Math.min(
          100,
          Math.round(22 + avgPoomsaeScore * 6.5 + formsScored * 3)
        ),
      },
      {
        label: t('hub.radarKyorugi'),
        value: Math.min(
          100,
          Math.round(
            24 +
              Math.max(0, state.olympicRating - 1150) * 0.12 +
              state.kyorugiWins * 10 +
              completedDrillsCount * 4
          )
        ),
      },
      {
        label: t('hub.radarRules'),
        value: Math.min(
          100,
          Math.round(
            20 + refAccuracy * 0.55 + Math.min(25, state.refereeCorrect * 3)
          )
        ),
      },
      {
        label: t('hub.radarCodex'),
        value: Math.min(
          100,
          Math.round(
            20 + codexRatio * 62 + (state.terminologyBestScore > 0 ? 18 : 0)
          )
        ),
      },
      {
        label: t('hub.radarSimsa'),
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
  }, [state, totalTechniques, completedDrillsCount, t]);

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

  const handleHubExport = () => {
    soundEngine.unlockAudio();
    soundEngine.playSuccess();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadJsonFile(
      `kukkiwon-dojang-backup-${dateStamp}.json`,
      exportProfileJson()
    );
    setBackupToast({ kind: 'ok', text: t('backup.exportDone') });
  };

  const handleHubImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const res = importProfileJson(raw);
      if (res.ok && res.importedBelt) {
        soundEngine.playSuccess();
        const b = BELT_VISUALS[res.importedBelt];
        const beltStr =
          locale === 'zh'
            ? `${b.shortNameZh} ${b.chineseName}`
            : locale === 'ko'
              ? b.koreanName
              : b.shortName;
        setBackupToast({
          kind: 'ok',
          text: t('backup.importDone', {
            belt: beltStr,
            xp: res.importedXP ?? 0,
          }),
        });
      } else {
        soundEngine.playError();
        setBackupToast({
          kind: 'err',
          text: t('backup.importError', { reason: res.error ?? 'Invalid' }),
        });
      }
    } catch {
      soundEngine.playError();
      setBackupToast({
        kind: 'err',
        text: t('backup.importError', { reason: 'Read error' }),
      });
    }
  };

  const handleHubInstallPwa = async () => {
    soundEngine.unlockAudio();
    soundEngine.playUiClick();
    const outcome = await triggerInstall();
    if (outcome === 'manual') {
      setBackupToast({ kind: 'ok', text: t('pwa.manualHint') });
    } else if (outcome === 'accepted') {
      setBackupToast({ kind: 'ok', text: t('pwa.installed') });
    }
  };

  const radarCx = 135;
  const radarCy = 128;
  const radarR = 84;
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

  const activeBeltList = beltTrackTier === 'geup' ? GEUP_BELT_IDS : DAN_BELT_IDS;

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
        <div className="absolute inset-0 bg-gradient-to-r from-[#090C12]/95 via-[#090C12]/74 to-[#090C12]/35 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090C12] via-transparent to-transparent opacity-80 pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 p-4 sm:p-8 lg:p-10 items-center">
          {/* Left Hero Copy & Mission Launch */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F0B93A]/40 bg-[#F0B93A]/12 px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#FFD466]">
                <Sparkles className="h-3.5 w-3.5" />
                {t('hub.badge')}
              </span>
              <button
                type="button"
                onClick={handleDojangSalute}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                  saluteActive
                    ? 'border-[#FFD466] bg-[#F0B93A]/25 text-white scale-105'
                    : 'border-white/15 bg-white/[0.06] text-[#F5F2EB]/90 hover:border-[#F0B93A]/50 hover:text-[#FFD466]'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5 text-[#F0B93A]" />
                {saluteActive ? t('hub.saluteActive') : t('hub.saluteIdle')}
              </button>
            </div>

            <div>
              <p className="text-sm text-[#4C8DFF] font-medium tracking-wide mb-1">
                {t('hub.koHeader')}
              </p>
              <h1 className="font-display-regal text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#F5F2EB] leading-[1.12]">
                {t('hub.heroTitleStart')}{' '}
                <span className="bg-gradient-to-r from-[#4C8DFF] via-[#F5F2EB] to-[#FF5A67] bg-clip-text text-transparent">
                  {t('hub.heroTitleAccent')}
                </span>
              </h1>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-[#A9B2C3] leading-relaxed">
                {t('hub.heroDesc', { forms: POOMSAE_LIST.length })}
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
                <span>{t('hub.ctaPoomsae', { form: recommendedFormLabel })}</span>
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
                <span>{t('hub.ctaKyorugi')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlockAudio();
                  soundEngine.playUiClick();
                  onNavigate('kyorugi', { tab: 'drills' });
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-[#22C58B]/40 bg-[#22C58B]/12 px-4 py-3.5 text-sm font-medium text-[#5CE1B1] hover:bg-[#22C58B]/22 transition-all cursor-pointer"
              >
                <Dumbbell className="h-4 w-4" />
                <span>{t('hub.ctaDrills')}</span>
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
                <span>{t('hub.ctaSimsa')}</span>
              </button>
            </div>

            {/* Recommended Next Curriculum Callout with clickable Korean pronunciation */}
            <div className="inline-flex flex-wrap items-center gap-2.5 rounded-xl border border-white/10 bg-[#090C12]/72 px-4 py-2.5 backdrop-blur-md text-xs">
              <span className="rounded bg-[#1E6BFF]/20 px-2 py-0.5 font-semibold text-[#7CB0FF] text-[10px]">
                {t('hub.nextFocus')}
              </span>
              <KoreanTerm
                hangul={recommendedForm.nameKo}
                romanization={recommendedForm.nameRoman}
                size="xs"
                variant="pill"
              />
              <span className="text-white/25">|</span>
              <span className="text-[#A9B2C3]">
                {t('common.moves', { count: recommendedForm.movementCount })} ·{' '}
                {pick({
                  zh: recommendedForm.summaryZh,
                  en: recommendedForm.summary,
                  ko: recommendedForm.summaryKo,
                })}
              </span>
            </div>
          </div>

          {/* Right Athlete Rank Dossier Panel */}
          <div className="lg:col-span-5">
            <div className="hud-card rounded-2xl p-5 sm:p-6 space-y-5 border-[#F0B93A]/20">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] uppercase tracking-[0.12em] text-[#A9B2C3]">
                    {currentBeltData
                      ? pick({
                          zh: currentBeltData.titleZh,
                          en: currentBeltData.title,
                          ko: currentBeltData.titleKo,
                        })
                      : t('hub.athleteDefaultTitle')}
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
                  <span>{t('hub.streakLabel', { days: state.streakDays })}</span>
                </div>
              </div>

              {/* Belt Showcase & XP Bar */}
              <div className="rounded-xl border border-white/10 bg-[#090C12]/65 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-[#F5F2EB]">
                      {currentBeltFullName}
                    </div>
                    <KoreanTerm
                      hangul={currentBeltVisual.koreanName}
                      size="xs"
                      variant="inline"
                    />
                  </div>
                  <BeltBadge beltId={state.currentBeltId} size="lg" />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="text-[#A9B2C3]">
                      {nextBeltVisual
                        ? t('hub.progressTo', { belt: nextBeltLabel })
                        : t('hub.supremeMaster')}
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
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A9B2C3]">
                    <Star className="h-3.5 w-3.5 text-[#F0B93A]" />
                    <span>{t('hub.statPoomsaeStars')}</span>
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
                    <span>{t('hub.statElo')}</span>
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
                    <span>{t('hub.statCodex')}</span>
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
                    <span>{t('hub.statReferee')}</span>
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
      {/* 2. COMPLETE 10-GEUP COLOR BELT + 9-DAN BELT PROGRESSION TRACK       */}
      {/* =================================================================== */}
      <section className="hud-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Award className="h-4 w-4 text-[#F0B93A]" />
              <h2 className="font-display-regal text-base sm:text-lg font-bold tracking-wide text-[#F5F2EB]">
                {t('hub.beltTrackTitle')}
              </h2>
              <KoreanTerm hangul="승급 심사" size="xs" variant="pill" />
            </div>
            <p className="text-xs text-[#A9B2C3] mt-1 max-w-3xl">
              {t('hub.beltTrackSub')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Tier Toggle: All 10 Geup Belts vs 9 Black Belt Dan Ranks */}
            <div className="inline-flex rounded-lg border border-white/12 bg-[#090C12]/80 p-0.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setBeltTrackTier('geup');
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  beltTrackTier === 'geup'
                    ? 'bg-[#F0B93A] text-[#090C12]'
                    : 'text-[#A9B2C3] hover:text-white'
                }`}
              >
                {t('hub.beltTabGeup')}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setBeltTrackTier('dan');
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  beltTrackTier === 'dan'
                    ? 'bg-[#F0B93A] text-[#090C12]'
                    : 'text-[#A9B2C3] hover:text-white'
                }`}
              >
                {t('hub.beltTabDan')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onNavigate('simsa');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0B93A]/40 bg-[#F0B93A]/10 px-3.5 py-2 text-xs font-semibold text-[#FFD466] hover:bg-[#F0B93A]/20 transition-colors cursor-pointer"
            >
              <span>{t('hub.openLadder')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* ALL 10 Geup Belts (10th White -> 9th White-Yellow -> 8th Yellow -> 7th Yellow-Green -> 6th Green -> 5th Green-Blue -> 4th Blue -> 3rd Blue-Red -> 2nd Red -> 1st Red-Black) OR ALL 9 Dan Belts */}
        <div
          className={`grid gap-2.5 ${
            beltTrackTier === 'geup'
              ? 'grid-cols-2 sm:grid-cols-5 lg:grid-cols-10'
              : 'grid-cols-3 sm:grid-cols-5 lg:grid-cols-9'
          }`}
        >
          {activeBeltList.map((beltId) => {
            const visual = BELT_VISUALS[beltId];
            const currentOrder = currentBeltVisual.order;
            const isCurrent = beltId === state.currentBeltId;
            const isEarned = visual.order < currentOrder;
            const rankTitle =
              locale === 'zh'
                ? visual.shortNameZh
                : locale === 'ko'
                  ? visual.koreanName.split(' ')[0]
                  : visual.shortName;
            const colorName =
              locale === 'zh'
                ? visual.chineseName.split(' ')[0]
                : locale === 'ko'
                  ? visual.koreanName.split(' ').slice(1).join(' ')
                  : visual.englishName.replace(' Belt', '').replace(' — ', ' ');

            return (
              <div
                key={beltId}
                role="button"
                tabIndex={0}
                onClick={() => {
                  soundEngine.playUiClick();
                  onNavigate('simsa', { beltId });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNavigate('simsa', { beltId });
                  }
                }}
                className={`group flex flex-col items-center justify-between gap-2 rounded-xl border p-3 text-center transition-all cursor-pointer ${
                  isCurrent
                    ? 'border-[#F0B93A] bg-[#F0B93A]/14 gold-glow'
                    : isEarned
                      ? 'border-[#22C58B]/35 bg-[#22C58B]/8'
                      : 'border-white/[0.08] bg-[#090C12]/55 hover:border-white/25 hover:bg-[#111722]'
                }`}
              >
                <div className="relative pt-0.5">
                  <BeltBadge beltId={beltId} size="sm" />
                  {isEarned && (
                    <CheckCircle2 className="absolute -right-2 -top-1.5 h-3.5 w-3.5 text-[#22C58B] bg-[#090C12] rounded-full" />
                  )}
                </div>

                <div className="space-y-0.5">
                  <div
                    className={`text-xs font-bold leading-tight ${
                      isCurrent ? 'text-[#FFD466]' : 'text-[#F5F2EB]'
                    }`}
                  >
                    {rankTitle}
                  </div>
                  <div className="text-[11px] font-medium text-[#A9B2C3] leading-tight">
                    {colorName}
                  </div>
                </div>

                <KoreanTerm
                  hangul={visual.koreanName}
                  label={visual.koreanName.split(' ').slice(1).join(' ') || visual.koreanName}
                  size="xs"
                  variant="inline"
                  className="text-[10px] opacity-85"
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2B. OLYMPIC CAREER & MEDAL CABINET (16-SEED KNOCKOUT TOURNAMENT)    */}
      {/* =================================================================== */}
      <section className="hud-card rounded-2xl p-5 sm:p-6 border-[#F0B93A]/28 bg-gradient-to-r from-[#F0B93A]/[0.09] via-[#111722] to-[#1E6BFF]/[0.09]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#F0B93A]/45 bg-[#F0B93A]/15 text-[#FFD466] gold-glow">
              <Medal className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display-regal text-base sm:text-lg font-bold tracking-wide text-[#F5F2EB]">
                  {t('hub.medalCabinetTitle')}
                </h2>
                <KoreanTerm hangul="올림픽 토너먼트" size="xs" variant="pill" />
                {activeTournamentStageLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#22C58B]/45 bg-[#22C58B]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#5CE1B1]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#22C58B] animate-pulse" />
                    {t('tournament.inProgress')} · {activeTournamentStageLabel}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#A9B2C3] max-w-2xl">
                {t('hub.medalCabinetSub')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Gold / Silver / Bronze Medal Counters */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#090C12]/70 px-3 py-2 max-w-full">
              <div
                className="flex items-center gap-1.5 pr-2.5 border-r border-white/10"
                title={t('tournament.medalGold')}
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-b from-[#FFE07D] to-[#D49A1A] text-[10px] font-black text-[#090C12] shadow-sm">
                  G
                </span>
                <span className="font-score text-sm font-bold text-[#FFD466]">
                  {medalCounts.gold}
                </span>
              </div>
              <div
                className="flex items-center gap-1.5 pr-2.5 border-r border-white/10"
                title={t('tournament.medalSilver')}
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-b from-[#F1F5F9] to-[#94A3B8] text-[10px] font-black text-[#090C12] shadow-sm">
                  S
                </span>
                <span className="font-score text-sm font-bold text-[#E2E8F0]">
                  {medalCounts.silver}
                </span>
              </div>
              <div
                className="flex items-center gap-1.5 pr-2.5 border-r border-white/10"
                title={t('tournament.medalBronze')}
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-b from-[#F2A66E] to-[#9C5221] text-[10px] font-black text-[#090C12] shadow-sm">
                  B
                </span>
                <span className="font-score text-sm font-bold text-[#F2B88B]">
                  {medalCounts.bronze}
                </span>
              </div>
              <div className="pl-0.5 text-left leading-tight">
                <div className="text-[10px] text-[#A9B2C3]">
                  {t('tournament.worldRankPts')}
                </div>
                <div className="font-score text-xs font-bold text-[#7CB0FF]">
                  {state.worldRankingPoints} PTS
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlockAudio();
                soundEngine.playWhistle('short');
                onNavigate('kyorugi', { tab: 'tournament' });
              }}
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F0B93A] to-[#D99B1E] px-4 py-3 text-xs sm:text-sm font-bold text-[#090C12] shadow-lg gold-glow hover:brightness-110 transition-all cursor-pointer"
            >
              <Trophy className="h-4 w-4" />
              <span>
                {activeTournamentStageLabel
                  ? t('hub.medalResumeCta')
                  : t('hub.medalCabinetCta')}
              </span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. FOUR AAA QUICK-LAUNCH 3D ACADEMY MODULES                         */}
      {/* =================================================================== */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display-regal text-lg sm:text-xl font-bold tracking-wide text-[#F5F2EB]">
            {t('hub.arenasTitle')}
          </h2>
          <p className="text-xs text-[#A9B2C3] mt-0.5">{t('hub.arenasSub')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Card 1: 3D Poomsae Arena */}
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
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E6BFF]/40 bg-[#1E6BFF]/15 px-2.5 py-1 text-xs font-semibold text-[#7CB0FF]">
                    <Shield className="h-3.5 w-3.5" />
                    {t('hub.cardPoomsaeTag')}
                  </span>
                  <KoreanTerm hangul="품새" size="xs" variant="badge" />
                </div>
                <span className="font-score text-xs text-[#A9B2C3]">
                  {t('hub.cardPoomsaeCount', {
                    done: stats.formsScored,
                    total: POOMSAE_LIST.length,
                  })}
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#F5F2EB] group-hover:text-[#7CB0FF] transition-colors">
                {t('hub.cardPoomsaeTitle')}
              </h3>
              <p className="text-sm text-[#A9B2C3] leading-relaxed">
                {t('hub.cardPoomsaeDesc')}
              </p>
            </div>

            <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#A9B2C3]">
                <span className="rounded bg-white/[0.06] px-2 py-0.5">
                  {t('hub.cardPoomsaePill1')}
                </span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">
                  {t('hub.cardPoomsaePill2')}
                </span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">
                  {t('hub.cardPoomsaePill3')}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7CB0FF] group-hover:translate-x-1 transition-transform shrink-0">
                {t('common.enter')} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          {/* Card 2: 3D Kyorugi Octagon */}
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
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E63946]/45 bg-[#E63946]/20 px-2.5 py-1 text-xs font-semibold text-[#FF7A84]">
                    <Swords className="h-3.5 w-3.5" />
                    {t('hub.cardKyorugiTag')}
                  </span>
                  <KoreanTerm hangul="겨루기" size="xs" variant="badge" />
                </div>
                <span className="font-score text-xs text-[#FFD466]">
                  ELO {state.olympicRating}
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#F5F2EB] group-hover:text-[#FF7A84] transition-colors">
                {t('hub.cardKyorugiTitle')}
              </h3>
              <p className="text-sm text-[#A9B2C3] leading-relaxed">
                {t('hub.cardKyorugiDesc')}
              </p>
            </div>

            <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#A9B2C3]">
                <span className="rounded bg-white/[0.08] px-2 py-0.5">
                  {t('hub.cardKyorugiPill1')}
                </span>
                <span className="rounded bg-white/[0.08] px-2 py-0.5">
                  {t('hub.cardKyorugiPill2')}
                </span>
                <span className="rounded bg-white/[0.08] px-2 py-0.5">
                  {t('hub.cardKyorugiPill3')}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF7A84] group-hover:translate-x-1 transition-transform shrink-0">
                {t('common.fight')} <ArrowRight className="h-3.5 w-3.5" />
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
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#22C58B]/40 bg-[#22C58B]/15 px-2.5 py-1 text-xs font-semibold text-[#5CE1B1]">
                    <BookOpen className="h-3.5 w-3.5" />
                    {t('hub.cardCodexTag')}
                  </span>
                  <KoreanTerm hangul="기술도감" size="xs" variant="badge" />
                </div>
                <span className="font-score text-xs text-[#A9B2C3]">
                  {t('hub.cardCodexCount', {
                    done: state.masteredTechniqueIds.length,
                    total: totalTechniques,
                  })}
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#F5F2EB] group-hover:text-[#5CE1B1] transition-colors">
                {t('hub.cardCodexTitle')}
              </h3>
              <p className="text-sm text-[#A9B2C3] leading-relaxed">
                {t('hub.cardCodexDesc', { total: totalTechniques })}
              </p>
            </div>

            <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#A9B2C3]">
                <span className="rounded bg-white/[0.06] px-2 py-0.5">
                  {t('hub.cardCodexPill1')}
                </span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">
                  {t('hub.cardCodexPill2')}
                </span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">
                  {t('hub.cardCodexPill3')}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5CE1B1] group-hover:translate-x-1 transition-transform shrink-0">
                {t('common.study')} <ArrowRight className="h-3.5 w-3.5" />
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
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0B93A]/45 bg-[#F0B93A]/15 px-2.5 py-1 text-xs font-semibold text-[#FFD466]">
                    <Award className="h-3.5 w-3.5" />
                    {t('hub.cardSimsaTag')}
                  </span>
                  <KoreanTerm hangul="승급심사" size="xs" variant="badge" />
                </div>
                <span className="font-score text-xs text-[#FFD466]">
                  {t('hub.cardSimsaCount', {
                    count: state.passedExamIds.length,
                  })}
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#F5F2EB] group-hover:text-[#FFD466] transition-colors">
                {t('hub.cardSimsaTitle')}
              </h3>
              <p className="text-sm text-[#A9B2C3] leading-relaxed">
                {t('hub.cardSimsaDesc')}
              </p>
            </div>

            <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#A9B2C3]">
                <span className="rounded bg-white/[0.06] px-2 py-0.5">
                  {t('hub.cardSimsaPill1')}
                </span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">
                  {t('hub.cardSimsaPill2')}
                </span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5">
                  {t('hub.cardSimsaPill3')}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFD466] group-hover:translate-x-1 transition-transform shrink-0">
                {t('common.challenge')} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </div>

        {/* Highlight Banner: 3D Match Replay Studio + Belt Fundamental Drills */}
        <div className="hud-card rounded-2xl p-5 border-[#4C8DFF]/25 bg-gradient-to-r from-[#1E6BFF]/10 via-[#111722] to-[#E63946]/10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#4C8DFF]/40 bg-[#1E6BFF]/15 text-[#7CB0FF]">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-[#F5F2EB]">
                  {t('hub.replayBannerTitle')}
                </h3>
                <KoreanTerm hangul="전술 복기" size="xs" variant="pill" />
              </div>
              <p className="text-xs sm:text-sm text-[#A9B2C3] mt-0.5 max-w-3xl">
                {t('hub.replayBannerDesc')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.unlockAudio();
                soundEngine.playUiClick();
                onNavigate('poomsae', { tab: 'coach' });
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-[#F0B93A]/45 bg-[#F0B93A]/12 px-4 py-2.5 text-xs font-semibold text-[#FFD466] hover:bg-[#F0B93A]/22 transition-all cursor-pointer"
            >
              <Camera className="h-4 w-4" />
              <span>{t('poomsae.modeCoach')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.unlockAudio();
                soundEngine.playUiClick();
                onNavigate('kyorugi', { tab: 'drills' });
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-[#22C58B]/40 bg-[#22C58B]/12 px-4 py-2.5 text-xs font-semibold text-[#5CE1B1] hover:bg-[#22C58B]/22 transition-all cursor-pointer"
            >
              <Dumbbell className="h-4 w-4" />
              <span>{t('hub.drillsBannerCta')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.unlockAudio();
                soundEngine.playUiClick();
                onNavigate('kyorugi', { tab: 'replay' });
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1E6BFF] to-[#1552CC] px-4 py-2.5 text-xs font-semibold text-white shadow hover:brightness-110 transition-all cursor-pointer"
            >
              <Film className="h-4 w-4" />
              <span>{t('hub.replayBannerCta')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 4. DAILY DOJANG QUESTS & KUKKIWON MASTERY RADAR                     */}
      {/* =================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Quests */}
        <div className="lg:col-span-7 hud-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Compass className="h-4 w-4 text-[#F0B93A]" />
                <h2 className="font-display-regal text-base sm:text-lg font-bold tracking-wide text-[#F5F2EB]">
                  {t('hub.questsTitle')}
                </h2>
                <KoreanTerm hangul="일일 수련" size="xs" variant="inline" />
              </div>
              <p className="text-xs text-[#A9B2C3] mt-0.5">
                {t('hub.questsSub')}
              </p>
            </div>
            <span className="font-score text-xs text-[#FFD466] rounded-full border border-[#F0B93A]/35 bg-[#F0B93A]/10 px-2.5 py-1 shrink-0">
              {t('hub.questsClaimed', {
                done: state.completedQuestIds.length,
                total: DAILY_QUESTS.length,
              })}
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
                          {pick({
                            zh: quest.titleZh,
                            en: quest.title,
                            ko: quest.titleKo,
                          })}
                        </span>
                        <span className="rounded bg-[#F0B93A]/15 px-1.5 py-0.5 font-score text-[10px] font-semibold text-[#FFD466]">
                          +{quest.xpReward} XP
                        </span>
                      </div>
                      <p className="text-xs text-[#A9B2C3]">
                        {pick({
                          zh: quest.descriptionZh,
                          en: quest.description,
                          ko: quest.descriptionKo,
                        })}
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
                          {Math.min(progress, quest.targetCount)} /{' '}
                          {quest.targetCount}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isClaimed ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#22C58B]/35 bg-[#22C58B]/15 px-3 py-1.5 text-xs font-semibold text-[#5CE1B1]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t('common.claimed')}
                        </span>
                      ) : isReady ? (
                        <button
                          type="button"
                          onClick={() => handleClaimQuest(quest)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#F0B93A] to-[#FFD466] px-3.5 py-1.5 text-xs font-bold text-[#090C12] shadow hover:brightness-110 transition-all cursor-pointer"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          {t('common.claimXp', { xp: quest.xpReward })}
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
                          <span>{t('common.start')}</span>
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
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#4C8DFF]" />
                <h2 className="font-display-regal text-base sm:text-lg font-bold tracking-wide text-[#F5F2EB]">
                  {t('hub.radarTitle')}
                </h2>
              </div>
              <KoreanTerm hangul="태권도 역량" size="xs" variant="inline" />
            </div>
            <p className="text-xs text-[#A9B2C3] mt-0.5">{t('hub.radarSub')}</p>
          </div>

          <div className="my-3 flex items-center justify-center">
            <svg
              viewBox="0 0 270 250"
              className="w-full max-w-[300px] h-auto"
              role="img"
              aria-label={t('hub.radarTitle')}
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
                  radarR + 25,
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
                “
                {pick({
                  zh: currentBeltData.philosophyZh,
                  en: currentBeltData.philosophy,
                  ko: currentBeltData.philosophyKo,
                })}
                ”
              </div>
            )}
            <div className="rounded-xl border border-white/[0.08] bg-[#090C12]/65 px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-[#A9B2C3]">
                {t('hub.poomsaeAvg')}:{' '}
                <strong className="font-score text-[#F5F2EB]">
                  {stats.formsScored > 0
                    ? `${stats.avgPoomsaeScore.toFixed(2)} / 10.00`
                    : t('common.unscored')}
                </strong>
              </span>
              <span className="text-[#A9B2C3]">
                {t('hub.blitzBest')}:{' '}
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
                {t('hub.featuredFormsTitle')}
              </h2>
            </div>
            <p className="text-xs text-[#A9B2C3] mt-0.5">
              {t('hub.featuredFormsSub')}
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
            {t('hub.browseAllForms', { count: POOMSAE_LIST.length })}{' '}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {FEATURED_FORM_IDS.map((formId) => {
            const form = getPoomsaeById(formId);
            if (!form) return null;
            const rec = state.poomsaeRecords[formId];
            const isDan = form.tier === 'dan';
            const displayTitle = pick({
              zh: form.nameZh ?? FORM_ZH_FALLBACK[form.id],
              en: form.nameEn.split(' (')[0],
              ko: form.nameKo,
            });
            return (
              <div
                key={formId}
                role="button"
                tabIndex={0}
                onClick={() => {
                  soundEngine.unlockAudio();
                  soundEngine.playUiClick();
                  onNavigate('poomsae', { formId });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNavigate('poomsae', { formId });
                  }
                }}
                className="group rounded-xl border border-white/[0.08] bg-[#090C12]/65 p-3.5 text-left hover:border-[#4C8DFF]/55 hover:bg-[#111722] transition-all cursor-pointer flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        isDan
                          ? 'bg-[#F0B93A]/15 text-[#FFD466]'
                          : 'bg-[#1E6BFF]/15 text-[#7CB0FF]'
                      }`}
                    >
                      {isDan ? t('hub.tierDan') : t('hub.tierTaegeuk')}
                    </span>
                    <span className="font-score text-[10px] text-[#A9B2C3]">
                      {t('common.moves', { count: form.movementCount })}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#F5F2EB] group-hover:text-[#7CB0FF] transition-colors">
                    {displayTitle}
                  </div>
                  <KoreanTerm
                    hangul={form.nameKo}
                    label={`${form.nameKo} ${
                      form.trigram
                        ? `· ${form.trigram.symbol}`
                        : `· ${form.yeonmuseonGlyph}`
                    }`}
                    size="xs"
                    variant="inline"
                  />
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
                    {rec ? rec.bestScore.toFixed(2) : t('common.train')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =================================================================== */}
      {/* 6. LOCAL PROFILE BACKUP (.JSON) & OFFLINE PWA DOJANG APP            */}
      {/* =================================================================== */}
      <section className="hud-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-white/10">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F0B93A]/35 bg-[#F0B93A]/10 text-[#FFD466]">
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-[#F5F2EB]">
              {t('backup.sectionTitle')}
            </h2>
            <p className="text-xs text-[#A9B2C3]">
              {t('poseCoach.privacyBadge')}
            </p>
            {backupToast && (
              <div
                className={`mt-2 inline-block rounded-lg px-2.5 py-1 text-xs font-medium ${
                  backupToast.kind === 'ok'
                    ? 'bg-[#22C58B]/15 border border-[#22C58B]/35 text-[#5CE1B1]'
                    : 'bg-[#E63946]/15 border border-[#E63946]/35 text-[#FF9BA3]'
                }`}
              >
                {backupToast.text}
              </div>
            )}
          </div>
        </div>

        <input
          ref={hubFileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleHubImport}
          className="hidden"
          aria-hidden="true"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleHubExport}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#1E6BFF]/40 bg-[#1E6BFF]/12 px-3.5 py-2 text-xs font-semibold text-[#9EC5FF] hover:bg-[#1E6BFF]/22 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>{t('backup.exportBtn')}</span>
          </button>
          <button
            type="button"
            onClick={() => hubFileInputRef.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#22C58B]/40 bg-[#22C58B]/12 px-3.5 py-2 text-xs font-semibold text-[#5CE1B1] hover:bg-[#22C58B]/22 transition-colors cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>{t('backup.importBtn')}</span>
          </button>
          <button
            type="button"
            onClick={handleHubInstallPwa}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#F0B93A]/45 bg-[#F0B93A]/15 px-3.5 py-2 text-xs font-semibold text-[#FFD466] hover:bg-[#F0B93A]/25 transition-colors cursor-pointer"
          >
            <Smartphone className="h-4 w-4" />
            <span>
              {isInstalled ? t('pwa.installed') : t('pwa.installBtn')}
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}

export default DojangHub;
