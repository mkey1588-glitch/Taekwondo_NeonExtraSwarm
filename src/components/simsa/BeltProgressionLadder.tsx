import React, { useMemo, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  ChevronRight,
  Compass,
  Lock,
  Play,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Star,
  Swords,
} from 'lucide-react';
import type {
  BeltDrillDefinition,
  BeltRank,
  BeltRankId,
  DrillCompletionRecord,
  PoomsaeForm,
  PoomsaeRecord,
  SimsaCertificate,
  SimsaExam,
} from '../../types/taekwondo';
import { BELT_ORDER } from '../../store/useDojangStore';
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import { KoreanTerm } from '../common/KoreanTerm';
import { BeltVisual } from './BeltVisual';

export interface BeltProgressionLadderProps {
  beltRanks: BeltRank[];
  simsaExams: SimsaExam[];
  poomsaeForms: PoomsaeForm[];
  beltDrills: BeltDrillDefinition[];
  completedDrills: Record<string, DrillCompletionRecord>;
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
  onTrainDrills: (beltId: BeltRankId) => void;
  onOpenPoseCoach?: () => void;
}

export const BeltProgressionLadder: React.FC<BeltProgressionLadderProps> = ({
  beltRanks,
  simsaExams,
  poomsaeForms,
  beltDrills,
  completedDrills,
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
  onTrainDrills,
  onOpenPoseCoach,
}) => {
  const { locale, lt, pick, pickList, t } = useI18n();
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

  const selectedBeltDrills = useMemo(() => {
    if (!selectedBelt) return [];
    const exact = beltDrills.filter((d) => d.beltLevel === selectedBelt.id);
    if (exact.length > 0) return exact;
    // Higher Dan ranks inherit 1st Dan+ drills if exact Dan level has no separate entry
    if (selectedBelt.tier === 'dan') {
      return beltDrills.filter((d) => d.beltLevel.endsWith('-dan'));
    }
    return [];
  }, [selectedBelt, beltDrills]);

  const completedBeltDrillCount = useMemo(
    () =>
      selectedBeltDrills.filter((d) => Boolean(completedDrills[d.id])).length,
    [selectedBeltDrills, completedDrills]
  );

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

  const nextPromoBelt = beltRanks[currentOrder + 1];
  const nextPromoExam = nextPromoBelt
    ? simsaExams.find(
        (e) =>
          e.id === nextPromoBelt.simsaExamId ||
          e.targetBeltId === nextPromoBelt.id
      )
    : undefined;

  const getBeltShort = (b: BeltRank) =>
    locale === 'zh'
      ? b.shortNameZh ?? b.chineseName ?? b.shortName
      : locale === 'ko'
        ? b.koreanName
        : b.shortName;

  const getBeltFull = (b: BeltRank) =>
    pick({
      zh: b.chineseName ?? b.shortNameZh ?? b.englishName,
      en: `${b.shortName} · ${b.englishName}`,
      ko: b.koreanName,
    });

  const getStripeBadge = (b: BeltRank) => {
    if (b.secondaryColor) {
      return pick({ zh: '红黑品带', en: 'Half-Split', ko: '품띠 (적흑)' });
    }
    if (b.stripeColor) {
      return pick({ zh: '双色条纹带', en: 'Striped Belt', ko: '중간 줄띠' });
    }
    if (b.danBars) {
      return pick({
        zh: `${b.danBars} 金杠黑带`,
        en: `${b.danBars} Gold Bar${b.danBars > 1 ? 's' : ''}`,
        ko: `${b.danBars}단 금선`,
      });
    }
    return pick({ zh: '纯色带', en: 'Solid Belt', ko: '단색 띠' });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* LEFT: Full Interactive 10-Geup + 9-Dan Belt Ladder */}
      <div className="min-w-0 space-y-4 lg:col-span-7">
        {/* Tier Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-xl border border-white/10 bg-dojang-deep p-1">
            {(
              [
                {
                  id: 'all',
                  label: pick({
                    zh: `全部 (${beltRanks.length}级)`,
                    en: `All Ranks (${beltRanks.length})`,
                    ko: `전체 (${beltRanks.length}단계)`,
                  }),
                },
                {
                  id: 'geup',
                  label: pick({
                    zh: '色带10级 (白→红黑)',
                    en: 'All 10 Geup (White–Red/Blk)',
                    ko: '유급자 10급 (흰→품)',
                  }),
                },
                {
                  id: 'dan',
                  label: pick({
                    zh: '黑带9段 (1–9段)',
                    en: '9 Dan (1st–9th)',
                    ko: '유단자 9단 (1~9단)',
                  }),
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setTierFilter(tab.id);
                }}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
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
            {pick({ zh: '已达带位：', en: 'Earned: ', ko: '획득: ' })}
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
              <div
                key={belt.id}
                onClick={() => {
                  soundEngine.playUiClick();
                  onSelectBelt(belt.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    soundEngine.playUiClick();
                    onSelectBelt(belt.id);
                  }
                }}
                role="button"
                tabIndex={0}
                className={`group flex w-full cursor-pointer items-center gap-4 rounded-xl border p-3.5 text-left transition ${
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
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-hanji">
                        {getBeltShort(belt)}
                      </span>
                      <KoreanTerm
                        hangul={belt.koreanName}
                        size="xs"
                        variant="inline"
                      />
                      <span className="hidden rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-hanji-muted sm:inline">
                        {getStripeBadge(belt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {current && (
                        <span className="rounded-full bg-chung/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-chung-bright">
                          {pick({ zh: '当前', en: 'Current', ko: '현재' })}
                        </span>
                      )}
                      {nextUp && (
                        <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-bright">
                          {pick({ zh: '下一考核', en: 'Next Simsa', ko: '다음 심사' })}
                        </span>
                      )}
                      {examPassed && !current && (
                        <span className="rounded-full bg-jade/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-jade">
                          {pick({ zh: '已认证', en: 'Certified', ko: '합격' })}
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
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT: Selected Belt Briefing & Simsa Readiness Panel */}
      <div className="min-w-0 lg:col-span-5">
        <div className="hud-card overflow-hidden rounded-2xl p-4 sm:p-6 lg:sticky lg:top-24">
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
                  ? pick({
                      zh: `国技院黑带 ${selectedBelt.gradeNumber} 段`,
                      en: `Kukkiwon ${selectedBelt.gradeNumber} Dan Rank`,
                      ko: `국기원 공인 ${selectedBelt.gradeNumber}단`,
                    })
                  : pick({
                      zh: `色带 ${selectedBelt.gradeNumber} 级 · ${getStripeBadge(selectedBelt)}`,
                      en: `Geup Grade · ${getStripeBadge(selectedBelt)}`,
                      ko: `유급자 ${selectedBelt.gradeNumber}급 · ${getStripeBadge(selectedBelt)}`,
                    })}
              </span>
              <h3 className="mt-2 font-display-regal text-2xl font-bold text-hanji">
                {getBeltFull(selectedBelt)}
              </h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <KoreanTerm
                  hangul={selectedBelt.koreanName}
                  romanization={selectedBelt.romanizedName}
                  size="sm"
                />
                <span className="text-xs text-hanji-muted">
                  {pick({
                    zh: selectedBelt.titleZh,
                    en: selectedBelt.title,
                    ko: selectedBelt.titleKo,
                  })}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-right">
              <p className="text-[10px] uppercase text-hanji-muted">
                {pick({ zh: '道服领色', en: 'Collar', ko: '도복 깃' })}
              </p>
              <p className="text-xs font-bold capitalize text-hanji">
                {selectedBelt.dobokCollar === 'black'
                  ? pick({ zh: '黑领', en: 'Black', ko: '검정 깃' })
                  : selectedBelt.dobokCollar === 'poom'
                    ? pick({ zh: '红黑品领', en: 'Poom', ko: '품 깃' })
                    : pick({ zh: '白领', en: 'White', ko: '흰 깃' })}
              </p>
            </div>
          </div>

          <div className="my-5 rounded-xl border border-white/10 bg-dojang-deep/90 px-4 py-4">
            <BeltVisual
              belt={selectedBelt}
              variant="knotted"
              className="mx-auto max-w-[300px]"
            />
            <p className="mt-2 text-center text-xs italic text-hanji-muted">
              “
              {pick({
                zh: selectedBelt.philosophyZh,
                en: selectedBelt.philosophy,
                ko: selectedBelt.philosophyKo,
              })}
              ”
            </p>
          </div>

          {/* Promotion Requirements Checklist */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-gold">
              {pick({
                zh: '官方晋级条件与备考进度',
                en: 'Official Simsa Promotion Readiness',
                ko: '공식 승급·승단 심사 준비 현황',
              })}
            </h4>

            {/* 1. XP Threshold */}
            <div className="rounded-xl border border-white/10 bg-dojang-deep/75 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-semibold text-hanji">
                  <Sparkles className="h-3.5 w-3.5 text-gold" />
                  {pick({ zh: '道馆经验值 (XP)', en: 'Dojang Experience (XP)', ko: '도장 경험치 (XP)' })}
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
                  <span className="flex flex-wrap items-center gap-1.5 font-semibold text-hanji">
                    <Compass className="h-3.5 w-3.5 text-chung-bright" />
                    <span>
                      {pick({ zh: '指定品势：', en: 'Required Poomsae: ', ko: '필수 품새: ' })}
                      {pick({
                        zh: selectedPoomsae.nameZh,
                        en: selectedPoomsae.nameEn,
                        ko: selectedPoomsae.nameKo,
                      })}
                    </span>
                  </span>
                  {hasPoomsaeMastered ? (
                    <span className="inline-flex items-center gap-1 font-score font-bold text-jade">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {poomsaeRecord?.bestScore.toFixed(2)}
                    </span>
                  ) : (
                    <span className="font-score text-hanji-muted">
                      ≥ {minScore.toFixed(2)}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-hanji-muted">
                    {hasPoomsaeMastered
                      ? pick({
                          zh: '3D 品势实演已达标，考级自动享 +10% 加分！',
                          en: 'Arena mastery grants +10% practical bonus in Simsa!',
                          ko: '품새 숙달 인증 완료 — 심사 시 +10% 실기 가산점 적용!',
                        })
                      : poomsaeRecord
                        ? pick({
                            zh: `当前最高：${poomsaeRecord.bestScore.toFixed(2)} / 10.00`,
                            en: `Current best: ${poomsaeRecord.bestScore.toFixed(2)} / 10.00`,
                            ko: `현재 최고: ${poomsaeRecord.bestScore.toFixed(2)} / 10.00`,
                          })
                        : pick({
                            zh: '前往 3D 品势馆达标可获考级实演加分',
                            en: 'Master in 3D Poomsae Arena for bonus judge credit',
                            ko: '3D 품새 아레나 숙달 시 실기 가산점 부여',
                          })}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClapper();
                      onTrainPoomsae(selectedPoomsae.id);
                    }}
                    className="shrink-0 rounded-lg border border-chung/40 bg-chung/15 px-2.5 py-1 text-[11px] font-bold text-chung-bright hover:bg-chung/25"
                  >
                    {pick({ zh: '去练品势', en: 'Train 3D', ko: '품새 수련' })}
                  </button>
                </div>
              </div>
            )}

            {/* 3. Linked Footwork / Block / Combo Belt Drills Readiness */}
            {selectedBeltDrills.length > 0 && (
              <div className="rounded-xl border border-white/10 bg-dojang-deep/75 p-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 font-semibold text-hanji">
                    <Swords className="h-3.5 w-3.5 text-hong-bright" />
                    {pick({
                      zh: '步法 · 格挡 · 腿法组合课',
                      en: 'Footwork, Block & Combo Drills',
                      ko: '스텝 · 3단 막기 · 콤보 드릴',
                    })}
                  </span>
                  <span
                    className={`font-score font-bold ${
                      completedBeltDrillCount >= selectedBeltDrills.length
                        ? 'text-jade'
                        : 'text-gold-bright'
                    }`}
                  >
                    {completedBeltDrillCount} / {selectedBeltDrills.length}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedBeltDrills.slice(0, 3).map((d) => {
                    const done = Boolean(completedDrills[d.id]);
                    return (
                      <span
                        key={d.id}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                          done
                            ? 'border-jade/40 bg-jade/15 text-jade'
                            : 'border-white/10 bg-white/[0.03] text-hanji-muted'
                        }`}
                      >
                        {done && <CheckCircle2 className="h-2.5 w-2.5" />}
                        {lt(d.name)}
                      </span>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClapper();
                      onTrainDrills(selectedBelt.id);
                    }}
                    className="rounded-lg border border-hong/40 bg-hong/15 px-2.5 py-1 text-[11px] font-bold text-hong-bright hover:bg-hong/25"
                  >
                    {pick({
                      zh: '进入本级 3D 专项训练营',
                      en: 'Train Belt Drills in 3D',
                      ko: '이 급수 3D 드릴 수련',
                    })}
                  </button>
                </div>
              </div>
            )}

            {/* 4. Simsa 3-Judge Exam Status */}
            <div className="rounded-xl border border-white/10 bg-dojang-deep/75 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-semibold text-hanji">
                  <ShieldCheck className="h-3.5 w-3.5 text-jade" />
                  {pick({
                    zh: '三审官综合考核 (Simsa)',
                    en: '3-Judge Simsa Examination',
                    ko: '3인 심사위원 종합 평가',
                  })}
                </span>
                <span
                  className={`font-score font-bold ${
                    hasPassedExam ? 'text-jade' : 'text-hanji-muted'
                  }`}
                >
                  {hasPassedExam
                    ? pick({ zh: '已通过', en: 'PASSED', ko: '합격' })
                    : selectedExam
                      ? `≥ ${selectedExam.passingPercent}%`
                      : pick({ zh: '起始带位', en: 'ENTRY', ko: '입문' })}
                </span>
              </div>
              {selectedExam && (
                <p className="mt-1 text-[11px] text-hanji-muted">
                  {pick({
                    zh: `三大关卡：韩语理论口试 · 品势顺序检验 · WT 竞技判罚 (+${selectedExam.xpReward} XP)`,
                    en: `3 Stages: Kukkiwon Oral · Poomsae Order · WT Kyorugi Ruling (+${selectedExam.xpReward} XP)`,
                    ko: `3단계: 국기원 이론 구술 · 품새 순서 검증 · WT 겨루기 판정 (+${selectedExam.xpReward} XP)`,
                  })}
                </p>
              )}
            </div>
          </div>

          {/* Rank Unlocks */}
          {selectedBelt.unlocks.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-hanji-muted">
                {pick({
                  zh: '晋级解锁课程与荣誉',
                  en: 'Curriculum Unlocks & Honors',
                  ko: '승급 시 해금 과정 및 영예',
                })}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {pickList({
                  zh: selectedBelt.unlocksZh,
                  en: selectedBelt.unlocks,
                  ko: selectedBelt.unlocksKo,
                }).map((item, idx) => (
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
                      ? pick({
                          zh: `重考 ${getBeltShort(selectedBelt)} 晋级考核`,
                          en: `Retake ${selectedBelt.shortName} Simsa Exam`,
                          ko: `${selectedBelt.koreanName} 재응시`,
                        })
                      : isNextTarget
                        ? pick({
                            zh: `开启 ${getBeltShort(selectedBelt)} 晋级考核`,
                            en: `Begin ${selectedBelt.shortName} Promotion Exam`,
                            ko: `${selectedBelt.koreanName} 승급 심사 시작`,
                          })
                        : pick({
                            zh: `越级挑战 ${getBeltShort(selectedBelt)} 考核`,
                            en: `Challenge ${selectedBelt.shortName} Simsa Exam`,
                            ko: `${selectedBelt.koreanName} 심사 도전`,
                          })}
                  </span>
                </button>
                {!hasXpMet && !hasPassedExam && (
                  <p className="text-center text-[11px] text-gold/80">
                    {pick({
                      zh: '已开放直通挑战 — 通过三审官考核即可立即晋级授带！',
                      en: 'Early Challenge Enabled — pass the 3-Judge Board to prove mastery now!',
                      ko: '조기 도전 가능 — 3인 심사위원 평가를 통과하면 즉시 승급됩니다!',
                    })}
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
                <span>
                  {pick({
                    zh: `挑战下一带位 (${nextPromoBelt ? getBeltShort(nextPromoBelt) : ''})`,
                    en: `Start Next Promotion (${nextPromoBelt?.shortName})`,
                    ko: `다음 승급 도전 (${nextPromoBelt?.koreanName})`,
                  })}
                </span>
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
                <span>
                  {pick({
                    zh: `查看并下载电子证书 (${selectedCert.certificateNo})`,
                    en: `View & Download Official Certificate (${selectedCert.certificateNo})`,
                    ko: `공식 합격증 보기 및 다운로드 (${selectedCert.certificateNo})`,
                  })}
                </span>
              </button>
            )}

            {isCurrent && !selectedCert && (
              <p className="text-center text-xs text-chung-bright">
                {pick({
                  zh: '这是您当前佩戴的国技院正式带位。',
                  en: 'This is your active Kukkiwon Dojang rank.',
                  ko: '현재 착용 중인 국기원 공인 띠입니다.',
                })}
              </p>
            )}

            {onOpenPoseCoach && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onOpenPoseCoach();
                }}
                className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-jade/35 bg-jade/10 px-4 py-2 text-xs font-bold text-jade transition hover:bg-jade/20 cursor-pointer"
              >
                <Camera className="h-4 w-4 shrink-0" />
                <span>{t('poseCoach.simsaCta')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BeltProgressionLadder;
