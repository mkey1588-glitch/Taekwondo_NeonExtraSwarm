import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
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
import { POOMSAE_LIST, getPoomsaeById } from '../data/poomsae';
import { TECHNIQUES } from '../data/techniques';
import { REFEREE_SCENARIOS } from '../data/kyorugiRules';
import { BELT_ORDER, useDojangStore } from '../store/useDojangStore';
import { soundEngine } from '../audio/soundEngine';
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
}: PageProps) {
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
    if (nextBelt) {
      const match = SIMSA_EXAMS.find(
        (e) => e.id === nextBelt.simsaExamId || e.targetBeltId === nextBelt.id
      );
      if (match) return match;
    }
    return SIMSA_EXAMS[0];
  }, [initialExamId, nextBelt]);

  const [activeTab, setActiveTab] = useState<SimsaTab>(() =>
    resolveInitialTab(initialTab, initialExamId)
  );
  const [selectedBeltId, setSelectedBeltId] = useState<BeltRankId>(
    () => nextBelt?.id ?? state.currentBeltId
  );
  const [activeExamId, setActiveExamId] = useState<string>(
    () => defaultExam?.id ?? SIMSA_EXAMS[0]?.id ?? ''
  );

  // Ceremony / Certificate modal state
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
    } else if (initialTab) {
      setActiveTab(resolveInitialTab(initialTab));
    }
  }, [initialTab, initialExamId]);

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

      // If already generated certificate for this exact exam run, simply re-open Ceremony Modal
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

  const tabs: {
    id: SimsaTab;
    label: string;
    ko: string;
    icon: React.ReactNode;
    badge?: string;
  }[] = [
    {
      id: 'ladder',
      label: 'Belt Progression Ladder',
      ko: '승급·승단 체계',
      icon: <Trophy className="h-4 w-4" />,
    },
    {
      id: 'exam',
      label: 'Promotion Exam Board',
      ko: '심사장',
      icon: <Gavel className="h-4 w-4" />,
    },
    {
      id: 'certificates',
      label: 'Certificate Archive',
      ko: '단증·급증',
      icon: <ScrollText className="h-4 w-4" />,
      badge: String(state.certificates.length),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* CEREMONIAL SIMSA HALL BANNER */}
      <header className="hud-card korean-lattice relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1" />

        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-bright">
              <Award className="h-3.5 w-3.5" />
              <span>Kukkiwon Simsa Hall · 국기원 승급·승단 심사장</span>
            </div>
            <h1 className="mt-2 font-display-regal text-3xl font-black tracking-tight text-hanji sm:text-4xl">
              Belt Promotion Exam Hall
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-hanji-muted">
              Ascend from <strong className="text-hanji">10th Geup White Belt</strong> through{' '}
              <strong className="text-gold-bright">9th Dan Supreme Grandmaster</strong>. Face the 3-Judge Kukkiwon Promotion Board across Oral Theory, Poomsae Sequence Verification, and WT Kyorugi Rulings to earn signed digital rank certificates.
            </p>

            {/* Quick Progress Bar to Next Belt */}
            <div className="mt-5 max-w-xl rounded-xl border border-white/10 bg-dojang-deep/85 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-hanji">
                  Active Rank:{' '}
                  <strong className="font-korean text-gold-bright">
                    {currentBelt.koreanName}
                  </strong>{' '}
                  ({currentBelt.shortName})
                </span>
                <span className="font-score text-hanji-muted">
                  {nextBelt
                    ? `${state.xp.toLocaleString()} / ${nextBelt.requiredXP.toLocaleString()} XP toward ${nextBelt.shortName}`
                    : `${state.xp.toLocaleString()} XP · Supreme Grandmaster`}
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
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-gold/25 bg-dojang-deep/90 p-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-hanji-muted">
                  {state.playerName}
                </span>
                <span className="font-score font-bold text-gold">
                  RANK {currentRankIndex + 1} / {BELT_RANKS.length}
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
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E2A523] px-5 py-3 text-xs font-black uppercase tracking-wider text-obsidian shadow-[0_12px_26px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110 active:scale-[0.99]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {nextBelt
                      ? `Challenge ${nextBelt.shortName} Promotion Exam`
                      : 'Enter Grandmaster Board Exam'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Section Tabs */}
        <nav
          className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-5"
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
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                  active
                    ? 'border-gold bg-gold/15 text-gold-bright shadow-[0_0_20px_-8px_rgba(240,185,58,0.55)]'
                    : 'border-white/10 bg-dojang-deep/75 text-hanji-muted hover:border-white/25 hover:text-hanji'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span className="hidden font-korean text-[11px] opacity-75 md:inline">
                  {tab.ko}
                </span>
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

      {/* TAB 1: BELT PROGRESSION LADDER */}
      {activeTab === 'ladder' && (
        <BeltProgressionLadder
          beltRanks={BELT_RANKS}
          simsaExams={SIMSA_EXAMS}
          poomsaeForms={POOMSAE_LIST}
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
        />
      )}

      {/* TAB 2: PROMOTION EXAM BOARD */}
      {activeTab === 'exam' && activeExam && (
        <div className="space-y-5">
          {/* Exam Switcher Strip */}
          <div className="hud-card rounded-2xl p-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gold">
                Select Target Promotion Examination
              </span>
              <span className="text-xs text-hanji-muted">
                {SIMSA_EXAMS.length} Official Geup &amp; Dan Examinations Available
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
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      selected
                        ? 'border-gold bg-gold/15 text-gold-bright'
                        : passed
                          ? 'border-jade/35 bg-jade/10 text-jade hover:border-gold/45'
                          : 'border-white/10 bg-dojang-deep text-hanji-muted hover:border-white/25 hover:text-hanji'
                    }`}
                  >
                    {belt && (
                      <span
                        className="h-2.5 w-3.5 rounded-sm border border-white/30"
                        style={{ backgroundColor: belt.primaryColor }}
                      />
                    )}
                    <span>{belt?.shortName ?? exam.targetBeltId}</span>
                    {passed && <CheckCircle2 className="h-3.5 w-3.5 text-jade" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-Judge Exam Runner */}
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

      {/* TAB 3: CERTIFICATE ARCHIVE (단증 / 급증 보관함) */}
      {activeTab === 'certificates' && (
        <section className="space-y-5">
          {state.certificates.length === 0 ? (
            <div className="hud-card rounded-2xl p-10 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 text-gold">
                <ScrollText className="h-8 w-8" />
              </div>
              <h3 className="mt-4 font-display-regal text-2xl font-bold text-hanji">
                No Rank Certificates Earned Yet
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-hanji-muted">
                Pass your first 3-Judge Kukkiwon Simsa Promotion Exam to unlock your personalized, downloadable{' '}
                <strong className="font-korean text-gold-bright">급증 / 단증</strong>{' '}
                digital rank certificate!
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
                  Take Your First Promotion Exam
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {state.certificates.map((cert) => {
                const belt = getBeltById(cert.beltRankId) ?? BELT_RANKS[0];
                const isDan = belt.tier === 'dan';
                const dateLabel = new Date(cert.passedAt).toLocaleDateString(
                  'en-US',
                  { year: 'numeric', month: 'short', day: 'numeric' }
                );
                return (
                  <article
                    key={cert.certificateNo}
                    className="hud-card hud-card-hover flex flex-col justify-between overflow-hidden rounded-2xl border border-gold/30 p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-korean font-bold text-gold">
                          {isDan ? '단증 · DAN CERT' : '급증 · GEUP CERT'}
                        </span>
                        <span className="font-score text-hanji-muted">
                          {cert.certificateNo}
                        </span>
                      </div>

                      <div className="my-4 rounded-xl border border-[#C99420]/40 bg-[#FAF5E8] p-4 text-center text-[#111722]">
                        <p className="font-korean text-xs font-bold tracking-widest text-[#B37E14]">
                          국기원 심사 합격증
                        </p>
                        <p className="mt-1 font-display-regal text-lg font-black">
                          {belt.shortName}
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
                          Score: <strong className="font-score">{cert.scorePercent}%</strong>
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
                      Inspect &amp; Download Certificate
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
