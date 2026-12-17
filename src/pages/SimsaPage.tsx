import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  Gavel,
  Play,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type {
  BeltRankId,
  PageProps,
  SimsaCertificate,
} from '../types/taekwondo';
import {
  BELT_RANKS,
  SIMSA_EXAMS,
  getBeltById,
  getNextBelt,
} from '../data/curriculum';
import { BELT_DRILLS } from '../data/combatCurriculum';
import { POOMSAE_LIST, getPoomsaeById } from '../data/poomsae';
import { TECHNIQUES } from '../data/techniques';
import { REFEREE_SCENARIOS } from '../data/kyorugiRules';
import { BELT_ORDER, useDojangStore } from '../store/useDojangStore';
import { useI18n } from '../i18n';
import { soundEngine } from '../audio/soundEngine';
import { KoreanTerm } from '../components/common/KoreanTerm';
import { BeltVisual } from '../components/simsa/BeltVisual';
import { BeltProgressionLadder } from '../components/simsa/BeltProgressionLadder';
import { SimsaExamRunner } from '../components/simsa/SimsaExamRunner';
import { BeltCeremonyModal } from '../components/simsa/BeltCeremonyModal';

type SimsaTab = 'ladder' | 'exam' | 'certificates';

const VALID_TABS: SimsaTab[] = ['ladder', 'exam', 'certificates'];

function resolveInitialTab(tab?: string, examId?: string): SimsaTab {
  if (examId) return 'exam';
  if (tab && VALID_TABS.includes(tab as SimsaTab)) return tab as SimsaTab;
  return 'ladder';
}

export function SimsaPage({
  onNavigate,
  initialTab,
  initialExamId,
  initialBeltId,
}: PageProps) {
  const { locale, pick, t } = useI18n();
  const {
    state,
    xpProgressPercent,
    passSimsaExam,
    setPlayerName,
  } = useDojangStore();

  const currentBelt = useMemo(
    () => getBeltById(state.currentBeltId) ?? BELT_RANKS[0],
    [state.currentBeltId]
  );

  const nextBelt = useMemo(
    () => getNextBelt(state.currentBeltId),
    [state.currentBeltId]
  );

  const defaultExam = useMemo(() => {
    if (initialExamId) {
      const explicit = SIMSA_EXAMS.find((e) => e.id === initialExamId);
      if (explicit) return explicit;
    }
    if (initialBeltId) {
      const byBelt = SIMSA_EXAMS.find((e) => e.targetBeltId === initialBeltId);
      if (byBelt) return byBelt;
    }
    if (nextBelt) {
      const match = SIMSA_EXAMS.find(
        (e) => e.id === nextBelt.simsaExamId || e.targetBeltId === nextBelt.id
      );
      if (match) return match;
    }
    return SIMSA_EXAMS[0];
  }, [initialExamId, initialBeltId, nextBelt]);

  const [activeTab, setActiveTab] = useState<SimsaTab>(() =>
    resolveInitialTab(initialTab, initialExamId)
  );
  const [selectedBeltId, setSelectedBeltId] = useState<BeltRankId>(
    () => initialBeltId ?? nextBelt?.id ?? state.currentBeltId
  );
  const [activeExamId, setActiveExamId] = useState<string>(
    () => defaultExam?.id ?? SIMSA_EXAMS[0]?.id ?? ''
  );

  const [ceremonyState, setCeremonyState] = useState<{
    certificate: SimsaCertificate;
    isNewPromotion: boolean;
    xpAwarded?: number;
  } | null>(null);
  const [lastEarnedCertForExam, setLastEarnedCertForExam] = useState<{
    examId: string;
    certificate: SimsaCertificate;
    xpAwarded: number;
  } | null>(null);

  useEffect(() => {
    if (initialExamId) {
      const found = SIMSA_EXAMS.find((e) => e.id === initialExamId);
      if (found) {
        setActiveExamId(found.id);
        setSelectedBeltId(found.targetBeltId);
        setActiveTab('exam');
      }
    } else if (initialBeltId) {
      setSelectedBeltId(initialBeltId);
      const matchingExam = SIMSA_EXAMS.find(
        (e) => e.targetBeltId === initialBeltId
      );
      if (matchingExam) setActiveExamId(matchingExam.id);
      if (initialTab) setActiveTab(resolveInitialTab(initialTab));
    } else if (initialTab) {
      setActiveTab(resolveInitialTab(initialTab));
    }
  }, [initialTab, initialExamId, initialBeltId]);

  const activeExam = useMemo(
    () => SIMSA_EXAMS.find((e) => e.id === activeExamId) ?? SIMSA_EXAMS[0],
    [activeExamId]
  );

  const activeExamTargetBelt = useMemo(() => {
    if (!activeExam) return currentBelt;
    return getBeltById(activeExam.targetBeltId) ?? currentBelt;
  }, [activeExam, currentBelt]);

  const activeExamPoomsae = useMemo(() => {
    if (!activeExam?.requiredPoomsaeId) return undefined;
    return getPoomsaeById(activeExam.requiredPoomsaeId);
  }, [activeExam]);

  const handleStartExam = useCallback((examId: string) => {
    setActiveExamId(examId);
    setLastEarnedCertForExam(null);
    setActiveTab('exam');
  }, []);

  const handleExamPass = useCallback(
    (scorePercent: number) => {
      if (!activeExam) return;

      if (lastEarnedCertForExam && lastEarnedCertForExam.examId === activeExam.id) {
        setCeremonyState({
          certificate: lastEarnedCertForExam.certificate,
          isNewPromotion: false,
          xpAwarded: lastEarnedCertForExam.xpAwarded,
        });
        return;
      }

      const alreadyPassed = state.passedExamIds.includes(activeExam.id);
      const xpAwarded = alreadyPassed ? 50 : activeExam.xpReward;
      const cert = passSimsaExam({
        examId: activeExam.id,
        targetBeltId: activeExam.targetBeltId,
        scorePercent,
        xpReward: activeExam.xpReward,
      });

      setLastEarnedCertForExam({
        examId: activeExam.id,
        certificate: cert,
        xpAwarded,
      });
      setCeremonyState({
        certificate: cert,
        isNewPromotion: true,
        xpAwarded,
      });
    },
    [activeExam, lastEarnedCertForExam, passSimsaExam, state.passedExamIds]
  );

  const ceremonyBelt = useMemo(() => {
    if (!ceremonyState) return null;
    return getBeltById(ceremonyState.certificate.beltRankId) ?? currentBelt;
  }, [ceremonyState, currentBelt]);

  const nextExamForHero = useMemo(() => {
    if (!nextBelt) return SIMSA_EXAMS[SIMSA_EXAMS.length - 1];
    return (
      SIMSA_EXAMS.find(
        (e) => e.id === nextBelt.simsaExamId || e.targetBeltId === nextBelt.id
      ) ?? SIMSA_EXAMS[0]
    );
  }, [nextBelt]);

  const currentRankIndex = BELT_ORDER.indexOf(state.currentBeltId);

  const formatBeltShort = (b: typeof currentBelt) =>
    locale === 'zh'
      ? b.shortNameZh ?? b.chineseName ?? b.shortName
      : locale === 'ko'
        ? b.koreanName
        : b.shortName;

  const tabs: {
    id: SimsaTab;
    label: string;
    ko: string;
    icon: React.ReactNode;
    badge?: string;
  }[] = [
    {
      id: 'ladder',
      label: t('simsa.tabLadder'),
      ko: '승급·승단 체계',
      icon: <Trophy className="h-4 w-4" />,
    },
    {
      id: 'exam',
      label: t('simsa.tabExam'),
      ko: '심사장',
      icon: <Gavel className="h-4 w-4" />,
    },
    {
      id: 'certificates',
      label: t('simsa.tabCerts'),
      ko: '단증·급증',
      icon: <ScrollText className="h-4 w-4" />,
      badge: String(state.certificates.length),
    },
  ];

  const poseCoachCount = Object.keys(state.bestPoseCoachScores ?? {}).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 overflow-x-clip px-3.5 py-5 sm:px-6 sm:py-6 lg:px-8">
      {/* CEREMONIAL SIMSA HALL BANNER */}
      <header className="hud-card korean-lattice relative overflow-hidden rounded-2xl p-4 sm:p-8">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1" />

        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] sm:tracking-[0.2em] text-gold-bright">
                <Award className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {pick({
                    zh: '国技院全阶色带与黑带升段评审委员会',
                    en: 'Kukkiwon Simsa Hall · Official Promotion Board',
                    ko: '국기원 공인 승급·승단 심사 위원회',
                  })}
                </span>
              </div>
              <KoreanTerm hangul="승급 심사장" romanization="Seunggeup Simsajang" size="xs" />
            </div>

            <h1 className="mt-2 font-display-regal text-2xl font-black tracking-tight text-hanji sm:text-4xl">
              {t('simsa.title')}
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-hanji-muted">
              {pick({
                zh: '完整涵盖 10 级白带 → 9 级白黄带 → 8 级黄带 → 7 级黄绿带 → 6 级绿带 → 5 级绿蓝带 → 4 级蓝带 → 3 级蓝红带 → 2 级红带 → 1 级红黑带与黑带一至九段。通过三审官理论、品势与实战裁决即可获颁可下载电子级证/段证。',
                en: 'Ascend across all 10 color belts (including every striped intermediate Geup!) through 9th Dan Supreme Grandmaster. Face the 3-Judge Board across Oral Theory, Poomsae Order, and WT Kyorugi Rulings to earn signed digital certificates.',
                ko: '10급 흰띠부터 모든 중간 줄띠(9·7·5·3·1급)를 거쳐 9단 대사범까지! 3인 심사위원의 이론·품새·겨루기 평가를 통과하고 디지털 급증/단증을 발급받으세요.',
              })}
            </p>

            {/* Quick Progress Bar to Next Belt */}
            <div className="mt-5 max-w-xl rounded-xl border border-white/10 bg-dojang-deep/85 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-hanji">
                    {pick({ zh: '当前带位：', en: 'Active Rank: ', ko: '현재 띠: ' })}
                    <strong className="text-gold-bright">
                      {formatBeltShort(currentBelt)}
                    </strong>
                  </span>
                  <KoreanTerm
                    hangul={currentBelt.koreanName}
                    size="xs"
                    variant="inline"
                  />
                </div>
                <span className="font-score text-hanji-muted">
                  {nextBelt
                    ? `${state.xp.toLocaleString()} / ${nextBelt.requiredXP.toLocaleString()} XP → ${formatBeltShort(nextBelt)}`
                    : `${state.xp.toLocaleString()} XP · ${t('hub.supremeMaster')}`}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-chung via-gold to-hong transition-all duration-500"
                  style={{ width: `${xpProgressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Current Belt Showcase + Immediate Simsa Launch CTA */}
          <div className="min-w-0 lg:col-span-5">
            <div className="rounded-2xl border border-gold/25 bg-dojang-deep/90 p-4 sm:p-5">
              <div className="flex items-center justify-between text-xs">
                <span className="truncate font-semibold uppercase tracking-wider text-hanji-muted">
                  {state.playerName}
                </span>
                <span className="shrink-0 font-score font-bold text-gold">
                  {pick({
                    zh: `第 ${currentRankIndex + 1} / ${BELT_RANKS.length} 阶`,
                    en: `RANK ${currentRankIndex + 1} / ${BELT_RANKS.length}`,
                    ko: `${currentRankIndex + 1} / ${BELT_RANKS.length} 단계`,
                  })}
                </span>
              </div>

              <div className="my-3">
                <BeltVisual
                  belt={currentBelt}
                  variant="knotted"
                  className="mx-auto max-w-[270px]"
                />
              </div>

              {nextExamForHero && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlockAudio();
                    soundEngine.playClapper();
                    handleStartExam(nextExamForHero.id);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E2A523] px-5 py-3 text-xs font-black uppercase tracking-wider text-obsidian shadow-[0_12px_26px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110 active:scale-[0.99] cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {nextBelt
                      ? pick({
                          zh: `挑战 ${formatBeltShort(nextBelt)} 晋级考核`,
                          en: `Challenge ${nextBelt.shortName} Promotion Exam`,
                          ko: `${nextBelt.koreanName} 승급 심사 도전`,
                        })
                      : pick({
                          zh: '进入大宗师评审考核',
                          en: 'Enter Grandmaster Board Exam',
                          ko: '대사범 심사 입장',
                        })}
                  </span>
                </button>
              )}

              {/* Pre-Exam AI Camera Pose Coach Check CTA */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onNavigate('poomsae', { tab: 'coach' });
                }}
                className="mt-2.5 flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl border border-jade/35 bg-jade/10 px-3.5 py-2 text-left text-xs font-bold text-jade transition hover:bg-jade/20 cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Camera className="h-4 w-4 shrink-0" />
                  <span className="truncate">{t('poseCoach.simsaCta')}</span>
                </span>
                <span className="shrink-0 rounded-full bg-jade/20 px-2 py-0.5 font-score text-[10px]">
                  {poseCoachCount}/8
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Section Tabs */}
        <nav
          className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4"
          aria-label="Simsa Hall sections"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveTab(tab.id);
                }}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition sm:text-sm cursor-pointer ${
                  active
                    ? 'border-gold bg-gold/15 text-gold-bright shadow-[0_0_20px_-8px_rgba(240,185,58,0.55)]'
                    : 'border-white/10 bg-dojang-deep/75 text-hanji-muted hover:border-white/25 hover:text-hanji'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {locale !== 'ko' && (
                  <span className="hidden font-korean text-[11px] opacity-75 md:inline">
                    {tab.ko}
                  </span>
                )}
                {tab.badge && (
                  <span className="rounded-full bg-gold/20 px-2 py-0.5 font-score text-[10px] font-black text-gold-bright">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* TAB 1: BELT PROGRESSION LADDER (ALL 10 GEUP + 9 DAN) */}
      {activeTab === 'ladder' && (
        <BeltProgressionLadder
          beltRanks={BELT_RANKS}
          simsaExams={SIMSA_EXAMS}
          poomsaeForms={POOMSAE_LIST}
          beltDrills={BELT_DRILLS}
          completedDrills={state.completedDrills}
          currentBeltId={state.currentBeltId}
          xp={state.xp}
          poomsaeRecords={state.poomsaeRecords}
          passedExamIds={state.passedExamIds}
          certificates={state.certificates}
          selectedBeltId={selectedBeltId}
          onSelectBelt={setSelectedBeltId}
          onStartExam={handleStartExam}
          onViewCertificate={(cert) =>
            setCeremonyState({
              certificate: cert,
              isNewPromotion: false,
            })
          }
          onTrainPoomsae={(formId) => onNavigate('poomsae', { formId })}
          onTrainDrills={(beltId) =>
            onNavigate('kyorugi', { tab: 'drills', beltId })
          }
          onOpenPoseCoach={() => onNavigate('poomsae', { tab: 'coach' })}
        />
      )}

      {/* TAB 2: PROMOTION EXAM BOARD */}
      {activeTab === 'exam' && activeExam && (
        <div className="space-y-5">
          {/* Exam Switcher Strip */}
          <div className="hud-card rounded-2xl p-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gold">
                {pick({
                  zh: '选择目标晋级 / 升段考核场次',
                  en: 'Select Target Promotion Examination',
                  ko: '도전할 승급·승단 심사 선택',
                })}
              </span>
              <span className="text-xs text-hanji-muted">
                {pick({
                  zh: `全部 ${SIMSA_EXAMS.length} 场色带与黑带官方考核（含全部中间条纹带）`,
                  en: `${SIMSA_EXAMS.length} Official Geup & Dan Examinations Available`,
                  ko: `전체 ${SIMSA_EXAMS.length}개 공인 유급·유단 심사`,
                })}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SIMSA_EXAMS.map((exam) => {
                const belt = getBeltById(exam.targetBeltId);
                const selected = exam.id === activeExam.id;
                const passed = state.passedExamIds.includes(exam.id);
                return (
                  <button
                    key={exam.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setActiveExamId(exam.id);
                      setLastEarnedCertForExam(null);
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      selected
                        ? 'border-gold bg-gold/15 text-gold-bright'
                        : passed
                          ? 'border-jade/35 bg-jade/10 text-jade hover:border-gold/45'
                          : 'border-white/10 bg-dojang-deep text-hanji-muted hover:border-white/25 hover:text-hanji'
                    }`}
                  >
                    {belt && (
                      <BeltVisual belt={belt} variant="compact" className="w-7" />
                    )}
                    <span>{belt ? formatBeltShort(belt) : exam.targetBeltId}</span>
                    {passed && <CheckCircle2 className="h-3.5 w-3.5 text-jade" />}
                  </button>
                );
              })}
            </div>
          </div>

          <SimsaExamRunner
            exam={activeExam}
            targetBelt={activeExamTargetBelt}
            requiredPoomsae={activeExamPoomsae}
            poomsaeRecord={
              activeExamPoomsae
                ? state.poomsaeRecords[activeExamPoomsae.id]
                : undefined
            }
            techniques={TECHNIQUES}
            refereeScenarios={REFEREE_SCENARIOS}
            onPass={handleExamPass}
            onExit={() => setActiveTab('ladder')}
            onTrainPoomsae={(formId) => onNavigate('poomsae', { formId })}
          />
        </div>
      )}

      {/* TAB 3: CERTIFICATE ARCHIVE */}
      {activeTab === 'certificates' && (
        <section className="space-y-5">
          {state.certificates.length === 0 ? (
            <div className="hud-card rounded-2xl p-10 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 text-gold">
                <ScrollText className="h-8 w-8" />
              </div>
              <h3 className="mt-4 font-display-regal text-2xl font-bold text-hanji">
                {pick({
                  zh: '尚未获得国技院电子级证 / 段证',
                  en: 'No Rank Certificates Earned Yet',
                  ko: '아직 발급된 급증 / 단증이 없습니다',
                })}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-hanji-muted">
                {pick({
                  zh: '通过您的首场三审官晋级考核，即可解锁可自定义姓名与高清下载的国技院风格电子证书！',
                  en: 'Pass your first 3-Judge Kukkiwon Simsa Promotion Exam to unlock your personalized, downloadable digital rank certificate!',
                  ko: '첫 3인 심사위원 승급 심사를 통과하고 성명 편집 및 다운로드가 가능한 디지털 합격증을 발급받으세요!',
                })}
              </p>
              {nextExamForHero && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClapper();
                    handleStartExam(nextExamForHero.id);
                  }}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold to-[#E2A523] px-6 py-3 text-xs font-black uppercase tracking-wider text-obsidian shadow-[0_10px_24px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110"
                >
                  <Sparkles className="h-4 w-4" />
                  {pick({
                    zh: '参加首场晋级考核',
                    en: 'Take Your First Promotion Exam',
                    ko: '첫 승급 심사 도전하기',
                  })}
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {state.certificates.map((cert) => {
                const belt = getBeltById(cert.beltRankId) ?? BELT_RANKS[0];
                const isDan = belt.tier === 'dan';
                const dateLocale =
                  locale === 'zh' ? 'zh-CN' : locale === 'ko' ? 'ko-KR' : 'en-US';
                const dateLabel = new Date(cert.passedAt).toLocaleDateString(
                  dateLocale,
                  { year: 'numeric', month: 'short', day: 'numeric' }
                );
                return (
                  <article
                    key={cert.certificateNo}
                    className="hud-card hud-card-hover flex flex-col justify-between overflow-hidden rounded-2xl border border-gold/30 p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px]">
                        <KoreanTerm
                          hangul={isDan ? '단증' : '급증'}
                          label={
                            isDan
                              ? pick({ zh: '단증 · 段证', en: '단증 · DAN CERT', ko: '공인 단증' })
                              : pick({ zh: '급증 · 级证', en: '급증 · GEUP CERT', ko: '공인 급증' })
                          }
                          size="xs"
                          variant="inline"
                        />
                        <span className="font-score text-hanji-muted">
                          {cert.certificateNo}
                        </span>
                      </div>

                      <div className="my-4 rounded-xl border border-[#C99420]/40 bg-[#FAF5E8] p-4 text-center text-[#111722]">
                        <p className="font-korean text-xs font-bold tracking-widest text-[#B37E14]">
                          국기원 심사 합격증
                        </p>
                        <p className="mt-1 font-display-regal text-lg font-black">
                          {formatBeltShort(belt)}
                        </p>
                        <p className="font-korean text-xs font-semibold text-[#334155]">
                          {belt.koreanName}
                        </p>
                        <div className="mt-3">
                          <BeltVisual belt={belt} variant="compact" />
                        </div>
                        <p className="mt-2 font-display-regal text-xs font-bold text-[#090C12]">
                          {state.playerName}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs text-hanji-muted">
                        <span className="inline-flex items-center gap-1 text-jade">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {pick({ zh: '成绩：', en: 'Score: ', ko: '점수: ' })}
                          <strong className="font-score">{cert.scorePercent}%</strong>
                        </span>
                        <span>{dateLabel}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setCeremonyState({
                          certificate: cert,
                          isNewPromotion: false,
                        });
                      }}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-gold/40 bg-gold/15 px-4 py-2.5 text-xs font-bold text-gold-bright transition hover:bg-gold/25"
                    >
                      <ScrollText className="h-4 w-4" />
                      {pick({
                        zh: '检视与下载高清证书',
                        en: 'Inspect & Download Certificate',
                        ko: '합격증 보기 및 다운로드',
                      })}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* BELT PROMOTION CEREMONY & DOWNLOADABLE CERTIFICATE MODAL */}
      <BeltCeremonyModal
        certificate={ceremonyState?.certificate ?? null}
        belt={ceremonyBelt}
        isNewPromotion={ceremonyState?.isNewPromotion}
        xpAwarded={ceremonyState?.xpAwarded}
        playerName={state.playerName}
        onUpdatePlayerName={setPlayerName}
        onClose={() => setCeremonyState(null)}
        onTrainPoomsae={(formId) => onNavigate('poomsae', { formId })}
      />
    </div>
  );
}

export default SimsaPage;
