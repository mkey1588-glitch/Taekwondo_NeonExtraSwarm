import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Compass,
  Lock,
  Play,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import type {
  BeltRank,
  BeltRankId,
  PoomsaeForm,
  PoomsaeRecord,
  SimsaCertificate,
  SimsaExam,
} from '../../types/taekwondo';
import { BELT_ORDER } from '../../store/useDojangStore';
import { soundEngine } from '../../audio/soundEngine';
import { BeltVisual } from './BeltVisual';

export interface BeltProgressionLadderProps {
  beltRanks: BeltRank[];
  simsaExams: SimsaExam[];
  poomsaeForms: PoomsaeForm[];
  currentBeltId: BeltRankId;
  xp: number;
  poomsaeRecords: Record<string, PoomsaeRecord>;
  passedExamIds: string[];
  certificates: SimsaCertificate[];
  selectedBeltId: BeltRankId;
  onSelectBelt: (beltId: BeltRankId) => void;
  onStartExam: (examId: string) => void;
  onViewCertificate: (cert: SimsaCertificate) => void;
  onTrainPoomsae: (formId: string) => void;
}

export const BeltProgressionLadder: React.FC<BeltProgressionLadderProps> = ({
  beltRanks,
  simsaExams,
  poomsaeForms,
  currentBeltId,
  xp,
  poomsaeRecords,
  passedExamIds,
  certificates,
  selectedBeltId,
  onSelectBelt,
  onStartExam,
  onViewCertificate,
  onTrainPoomsae,
}) => {
  const [tierFilter, setTierFilter] = useState<'all' | 'geup' | 'dan'>('all');

  const currentOrder = BELT_ORDER.indexOf(currentBeltId);

  const visibleRanks = useMemo(() => {
    if (tierFilter === 'all') return beltRanks;
    return beltRanks.filter((b) => b.tier === tierFilter);
  }, [beltRanks, tierFilter]);

  const selectedBelt =
    beltRanks.find((b) => b.id === selectedBeltId) ?? beltRanks[0];

  const selectedExam = useMemo(() => {
    if (!selectedBelt) return undefined;
    return (
      simsaExams.find((e) => e.id === selectedBelt.simsaExamId) ??
      simsaExams.find((e) => e.targetBeltId === selectedBelt.id)
    );
  }, [selectedBelt, simsaExams]);

  const selectedPoomsae = useMemo(() => {
    const formId =
      selectedExam?.requiredPoomsaeId ?? selectedBelt?.requiredPoomsaeId;
    if (!formId) return undefined;
    return poomsaeForms.find((f) => f.id === formId);
  }, [selectedBelt, selectedExam, poomsaeForms]);

  const selectedCert = useMemo(() => {
    if (!selectedBelt) return undefined;
    return certificates.find((c) => c.beltRankId === selectedBelt.id);
  }, [selectedBelt, certificates]);

  if (!selectedBelt) return null;

  const selectedOrder = BELT_ORDER.indexOf(selectedBelt.id);
  const isCurrent = selectedBelt.id === currentBeltId;
  const isEarned = selectedOrder <= currentOrder;
  const isNextTarget = selectedOrder === currentOrder + 1;
  const hasXpMet = xp >= selectedBelt.requiredXP;
  const poomsaeRecord = selectedPoomsae
    ? poomsaeRecords[selectedPoomsae.id]
    : undefined;
  const minScore = selectedExam?.minPoomsaeScore ?? 7.5;
  const hasPoomsaeMastered =
    Boolean(poomsaeRecord) && (poomsaeRecord?.bestScore ?? 0) >= minScore;
  const hasPassedExam = selectedExam
    ? passedExamIds.includes(selectedExam.id)
    : isEarned;

  const xpRatio =
    selectedBelt.requiredXP <= 0
      ? 100
      : Math.min(100, Math.round((xp / selectedBelt.requiredXP) * 100));

  // If user selected 10th Geup (entry white belt), provide a shortcut exam to 9th Geup
  const nextPromoBelt = beltRanks[currentOrder + 1];
  const nextPromoExam = nextPromoBelt
    ? simsaExams.find(
        (e) =>
          e.id === nextPromoBelt.simsaExamId ||
          e.targetBeltId === nextPromoBelt.id
      )
    : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* LEFT: Full Interactive Geup -> Dan Belt Ladder */}
      <div className="space-y-4 lg:col-span-7">
        {/* Tier Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-white/10 bg-dojang-deep p-1">
            {(
              [
                { id: 'all', label: `All Ranks (${beltRanks.length})` },
                { id: 'geup', label: 'Geup · Color (10th–1st)' },
                { id: 'dan', label: 'Dan · Black (1st–9th)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setTierFilter(tab.id);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  tierFilter === tab.id
                    ? 'bg-gold text-obsidian shadow'
                    : 'text-hanji-muted hover:text-hanji'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="font-score text-xs text-hanji-muted">
            Earned:{' '}
            <strong className="text-gold-bright">
              {currentOrder + 1} / {beltRanks.length}
            </strong>
          </span>
        </div>

        {/* Belt Timeline List */}
        <div className="relative space-y-2.5 pr-1">
          {visibleRanks.map((belt) => {
            const order = BELT_ORDER.indexOf(belt.id);
            const active = belt.id === selectedBelt.id;
            const current = belt.id === currentBeltId;
            const earned = order <= currentOrder;
            const nextUp = order === currentOrder + 1;
            const exam = simsaExams.find(
              (e) => e.id === belt.simsaExamId || e.targetBeltId === belt.id
            );
            const examPassed = exam ? passedExamIds.includes(exam.id) : false;

            return (
              <button
                key={belt.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onSelectBelt(belt.id);
                }}
                className={`group flex w-full items-center gap-4 rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-gold bg-gold/[0.09] shadow-[0_0_24px_-10px_rgba(240,185,58,0.45)]'
                    : current
                      ? 'border-chung/45 bg-chung/[0.07] hover:border-gold/50'
                      : nextUp
                        ? 'border-jade/35 bg-jade/[0.05] hover:border-gold/50'
                        : 'border-white/10 bg-dojang-deep/80 hover:border-white/25 hover:bg-dojang-elevated/70'
                }`}
              >
                {/* Status Indicator Node */}
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-score text-xs font-black ${
                    current
                      ? 'border-chung bg-chung/20 text-chung-bright'
                      : earned || examPassed
                        ? 'border-jade/50 bg-jade/15 text-jade'
                        : nextUp
                          ? 'border-gold bg-gold/15 text-gold-bright'
                          : 'border-white/10 bg-white/5 text-hanji-muted'
                  }`}
                >
                  {earned || examPassed ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : nextUp ? (
                    <Sparkles className="h-4 w-4" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 opacity-60" />
                  )}
                </div>

                {/* Belt Fabric Bar + Meta */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-bold text-hanji">
                        {belt.shortName}
                      </span>
                      <span className="font-korean text-xs font-semibold text-gold">
                        {belt.koreanName}
                      </span>
                      <span className="hidden text-xs text-hanji-muted sm:inline">
                        · {belt.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {current && (
                        <span className="rounded-full bg-chung/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-chung-bright">
                          Current
                        </span>
                      )}
                      {nextUp && (
                        <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-bright">
                          Next Simsa
                        </span>
                      )}
                      {examPassed && !current && (
                        <span className="rounded-full bg-jade/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-jade">
                          Certified
                        </span>
                      )}
                      <span className="font-score text-[11px] text-hanji-muted">
                        {belt.requiredXP.toLocaleString()} XP
                      </span>
                    </div>
                  </div>

                  <div className="mt-2">
                    <BeltVisual belt={belt} variant="compact" className="w-full" />
                  </div>
                </div>

                <ChevronRight
                  className={`h-4 w-4 shrink-0 transition ${
                    active
                      ? 'translate-x-0.5 text-gold-bright'
                      : 'text-hanji-muted group-hover:text-hanji'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT: Selected Belt Briefing & Simsa Readiness Panel */}
      <div className="lg:col-span-5">
        <div className="hud-card sticky top-24 overflow-hidden rounded-2xl p-6">
          <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1" />

          {/* Belt Title & Knotted Belt Showcase */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                  selectedBelt.tier === 'dan'
                    ? 'border-gold/50 bg-gold/15 text-gold-bright'
                    : 'border-chung/40 bg-chung/15 text-chung-bright'
                }`}
              >
                {selectedBelt.tier === 'dan'
                  ? `Kukkiwon ${selectedBelt.gradeNumber} Dan Rank`
                  : `Geup Grade · ${selectedBelt.shortName}`}
              </span>
              <h3 className="mt-2 font-display-regal text-2xl font-bold text-hanji">
                {selectedBelt.englishName}
              </h3>
              <p className="font-korean text-base font-semibold text-gold">
                {selectedBelt.koreanName}{' '}
                <span className="font-sans text-xs font-normal text-hanji-muted">
                  ({selectedBelt.romanizedName})
                </span>
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-right">
              <p className="text-[10px] uppercase text-hanji-muted">Collar</p>
              <p className="text-xs font-bold capitalize text-hanji">
                {selectedBelt.dobokCollar}
              </p>
            </div>
          </div>

          <div className="my-5 rounded-xl border border-white/10 bg-dojang-deep/90 px-4 py-4">
            <BeltVisual belt={selectedBelt} variant="knotted" className="mx-auto max-w-[300px]" />
            <p className="mt-2 text-center text-xs italic text-hanji-muted">
              “{selectedBelt.philosophy}”
            </p>
          </div>

          {/* Promotion Requirements Checklist */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-gold">
              Official Simsa Promotion Criteria
            </h4>

            {/* 1. XP Threshold */}
            <div className="rounded-xl border border-white/10 bg-dojang-deep/75 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-semibold text-hanji">
                  <Sparkles className="h-3.5 w-3.5 text-gold" />
                  Dojang Experience (XP)
                </span>
                <span
                  className={`font-score font-bold ${
                    hasXpMet ? 'text-jade' : 'text-gold-bright'
                  }`}
                >
                  {xp.toLocaleString()} / {selectedBelt.requiredXP.toLocaleString()} XP
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full ${
                    hasXpMet
                      ? 'bg-jade'
                      : 'bg-gradient-to-r from-chung to-gold'
                  }`}
                  style={{ width: `${xpRatio}%` }}
                />
              </div>
            </div>

            {/* 2. Required Poomsae Mastery */}
            {selectedPoomsae && (
              <div className="rounded-xl border border-white/10 bg-dojang-deep/75 p-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 font-semibold text-hanji">
                    <Compass className="h-3.5 w-3.5 text-chung-bright" />
                    Required Poomsae: {selectedPoomsae.nameEn}
                  </span>
                  {hasPoomsaeMastered ? (
                    <span className="inline-flex items-center gap-1 font-score font-bold text-jade">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {poomsaeRecord?.bestScore.toFixed(2)}
                    </span>
                  ) : (
                    <span className="font-score text-hanji-muted">
                      Target ≥ {minScore.toFixed(2)}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-hanji-muted">
                    {hasPoomsaeMastered
                      ? 'Arena mastery grants +10% practical bonus in Simsa!'
                      : poomsaeRecord
                        ? `Current best: ${poomsaeRecord.bestScore.toFixed(2)} / 10.00`
                        : 'Master in Poomsae Arena for bonus judge credit'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClapper();
                      onTrainPoomsae(selectedPoomsae.id);
                    }}
                    className="shrink-0 rounded-lg border border-chung/40 bg-chung/15 px-2.5 py-1 text-[11px] font-bold text-chung-bright hover:bg-chung/25"
                  >
                    Train Form
                  </button>
                </div>
              </div>
            )}

            {/* 3. Simsa 3-Judge Exam Status */}
            <div className="rounded-xl border border-white/10 bg-dojang-deep/75 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-semibold text-hanji">
                  <ShieldCheck className="h-3.5 w-3.5 text-jade" />
                  3-Judge Simsa Examination
                </span>
                <span
                  className={`font-score font-bold ${
                    hasPassedExam ? 'text-jade' : 'text-hanji-muted'
                  }`}
                >
                  {hasPassedExam
                    ? 'PASSED'
                    : selectedExam
                      ? `Pass ≥ ${selectedExam.passingPercent}%`
                      : 'ENTRY RANK'}
                </span>
              </div>
              {selectedExam && (
                <p className="mt-1 text-[11px] text-hanji-muted">
                  3 Stages: Kukkiwon Oral · Poomsae Verification · WT Kyorugi Judgment (+{selectedExam.xpReward} XP)
                </p>
              )}
            </div>
          </div>

          {/* Rank Unlocks */}
          {selectedBelt.unlocks.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-hanji-muted">
                Curriculum Unlocks &amp; Honors
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedBelt.unlocks.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-hanji/90"
                  >
                    <Star className="h-3 w-3 text-gold" />
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 space-y-2.5">
            {selectedExam ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlockAudio();
                    soundEngine.playClapper();
                    onStartExam(selectedExam.id);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E2A523] px-5 py-3.5 text-sm font-black uppercase tracking-wider text-obsidian shadow-[0_12px_28px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110 active:scale-[0.99]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {hasPassedExam
                      ? `Retake ${selectedBelt.shortName} Simsa Exam`
                      : isNextTarget
                        ? `Begin ${selectedBelt.shortName} Promotion Exam`
                        : `Challenge ${selectedBelt.shortName} Simsa Exam`}
                  </span>
                </button>
                {!hasXpMet && !hasPassedExam && (
                  <p className="text-center text-[11px] text-gold/80">
                    Early Challenge Enabled — pass the 3-Judge Board to prove mastery now!
                  </p>
                )}
              </>
            ) : nextPromoExam ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlockAudio();
                  soundEngine.playClapper();
                  onStartExam(nextPromoExam.id);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E2A523] px-5 py-3.5 text-sm font-black uppercase tracking-wider text-obsidian shadow-[0_12px_28px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110"
              >
                <Award className="h-4 w-4" />
                <span>Start Next Promotion ({nextPromoBelt?.shortName})</span>
              </button>
            ) : null}

            {selectedCert && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onViewCertificate(selectedCert);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-4 py-2.5 text-xs font-bold text-gold-bright transition hover:bg-gold/20"
              >
                <ScrollText className="h-4 w-4" />
                <span>View &amp; Download Official Certificate ({selectedCert.certificateNo})</span>
              </button>
            )}

            {isCurrent && !selectedCert && (
              <p className="text-center text-xs text-chung-bright">
                This is your active Kukkiwon Dojang rank.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BeltProgressionLadder;
