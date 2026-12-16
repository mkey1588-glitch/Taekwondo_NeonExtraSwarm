import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  Eye,
  Gavel,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  Locale,
  PoomsaeFaultType,
  PoomsaeForm,
  PoomsaeStep,
} from '../../types/taekwondo';
import { soundEngine } from '../../audio/soundEngine';
import { evaluateRefereeCalibration } from '../../engine/rules/poomsaeScoring';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import type { StepResultBadge } from './YeonmuseonMap';
import {
  POOMSAE_UI,
  type PoomsaeCameraPreset,
  getLimbLabel,
  getStepStanceLabel,
  getStepTechniqueLabel,
  getTargetZoneMeta,
} from './poomsaeCopy';

export type JudgeVerdict = 'clean' | 'minor' | 'major';

export interface RefereeClip {
  clipIndex: number;
  stepIndex: number;
  step: PoomsaeStep;
  fault: PoomsaeFaultType;
  expectedVerdict: JudgeVerdict;
  deductionAmount: 0 | 0.1 | 0.3;
  masterJudgeNote: Record<Locale, string>;
}

export interface RefereeEyePanelProps {
  form: PoomsaeForm;
  showBiomechanics: boolean;
  cameraPreset: PoomsaeCameraPreset;
  onToggleBiomechanics: () => void;
  onChangeCameraPreset: (preset: PoomsaeCameraPreset) => void;
  onInspectClip: (stepIndex: number, fault: PoomsaeFaultType, replayNonce: number) => void;
  onStepStatusUpdate: (statuses: Record<number, StepResultBadge>) => void;
  onRecordJudgeCall: (correct: boolean, streak: number) => number;
}

function buildRefereeSequence(form: PoomsaeForm, seed: number): RefereeClip[] {
  const steps = form.steps;
  if (steps.length === 0) return [];

  const targetCount = Math.min(7, steps.length);
  const pickedIndices: number[] = [];
  const stride = Math.max(1, Math.floor(steps.length / targetCount));
  for (let i = 0; i < steps.length && pickedIndices.length < targetCount; i += stride) {
    pickedIndices.push(i);
  }
  const kihapIdx = steps.findIndex((s) => s.isKihap);
  if (kihapIdx >= 0 && !pickedIndices.includes(kihapIdx) && pickedIndices.length > 0) {
    pickedIndices[pickedIndices.length - 1] = kihapIdx;
  }

  const verdictPool: JudgeVerdict[] = ['clean', 'minor', 'major', 'minor', 'clean', 'major', 'minor'];
  const shuffledVerdicts = verdictPool.slice(0, pickedIndices.length);
  let s = (seed * 7919 + form.order * 131 + 17) >>> 0;
  for (let i = shuffledVerdicts.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = shuffledVerdicts[i];
    shuffledVerdicts[i] = shuffledVerdicts[j];
    shuffledVerdicts[j] = tmp;
  }

  return pickedIndices.map((stepIndex, clipIndex) => {
    const step = steps[stepIndex];
    const verdict = shuffledVerdicts[clipIndex];
    const stanceZh = step.stanceZh || step.stanceEn;
    const techZh = step.techniqueZh || step.techniqueEn;

    if (verdict === 'clean') {
      return {
        clipIndex,
        stepIndex,
        step,
        fault: 'none',
        expectedVerdict: 'clean',
        deductionAmount: 0,
        masterJudgeNote: {
          zh: `标准无误：${stanceZh} 步幅与重心准确，${techZh} 目标高度与寸劲规范。`,
          en: `Clean Kukkiwon execution: proper ${step.stanceRoman} weight distribution, exact ${step.targetZone} target height, and crisp kime.`,
          ko: `정확한 시연: ${step.stanceKo} 보폭·체중 배분 및 ${step.techniqueKo} 목표 높이와 절도가 국기원 표준에 부합함.`,
        },
      };
    }

    if (verdict === 'minor') {
      if (step.isKihap) {
        return {
          clipIndex,
          stepIndex,
          step,
          fault: 'missed-kihap',
          expectedVerdict: 'minor',
          deductionAmount: 0.1,
          masterJudgeNote: {
            zh: `WT 轻微扣分 (-0.1)：第 #${step.stepNumber} 动遗漏规定气合发声 (기합) 且精气神不足。`,
            en: `WT Accuracy/Expression (-0.1 Minor): Missing mandatory Kihap (기합) shout and flat energy on Move #${step.stepNumber}.`,
            ko: `WT 작은 감점 (-0.1): #${step.stepNumber} 동작 필수 기합 누락 및 기백 표현 부족.`,
          },
        };
      }
      if ((clipIndex + seed) % 3 === 1) {
        return {
          clipIndex,
          stepIndex,
          step,
          fault: 'off-balance',
          expectedVerdict: 'minor',
          deductionAmount: 0.1,
          masterJudgeNote: {
            zh: `WT 轻微扣分 (-0.1)：落步成 ${stanceZh} 时上体前倾晃动，核心失衡。`,
            en: `WT Accuracy (-0.1 Minor): Visible upper-body lean and balance sway upon landing ${step.stanceRoman}.`,
            ko: `WT 작은 감점 (-0.1): ${step.stanceKo} 착지 시 상체 기울어짐 및 중심 흔들림 발생.`,
          },
        };
      }
      if ((clipIndex + seed) % 3 === 2) {
        return {
          clipIndex,
          stepIndex,
          step,
          fault: 'timing-rush',
          expectedVerdict: 'minor',
          deductionAmount: 0.1,
          masterJudgeNote: {
            zh: `WT 轻微扣分 (-0.1)：过渡至 ${techZh} 过程节奏急促顿挫，未充分完成蓄力。`,
            en: `WT Accuracy (-0.1 Minor): Rushed/stuttered transition into ${step.techniqueRoman} with incomplete chamber.`,
            ko: `WT 작은 감점 (-0.1): ${step.techniqueKo} 전환 시 리듬 조급 및 예비 동작 미흡.`,
          },
        };
      }
      return {
        clipIndex,
        stepIndex,
        step,
        fault: 'shallow-stance',
        expectedVerdict: 'minor',
        deductionAmount: 0.1,
        masterJudgeNote: {
          zh: `WT 轻微扣分 (-0.1)：${stanceZh} 步型过浅，前膝弯曲度与脚距未达国技院标准。`,
          en: `WT Accuracy (-0.1 Minor): Shallow ${step.stanceRoman} — stance length fell short of Kukkiwon specification and knee lacked full bend.`,
          ko: `WT 작은 감점 (-0.1): ${step.stanceKo} 보폭이 얕고 앞무릎 굽힘이 국기원 규격에 미달함.`,
        },
      };
    }

    // Major (-0.3)
    const majorIdx = (clipIndex + seed) % 2;
    if (majorIdx === 0) {
      return {
        clipIndex,
        stepIndex,
        step,
        fault: 'wrong-height',
        expectedVerdict: 'major',
        deductionAmount: 0.3,
        masterJudgeNote: {
          zh: `WT 严重扣分 (-0.3)：${techZh} 目标高度区严重偏差，完全偏离规定区域。`,
          en: `WT Accuracy (-0.3 Major): Severe target-zone error on ${step.techniqueRoman} — limb finished outside the ${step.targetZone.toUpperCase()} band.`,
          ko: `WT 큰 감점 (-0.3): ${step.techniqueKo} 목표 높이 구역이 크게 이탈함.`,
        },
      };
    }
    return {
      clipIndex,
      stepIndex,
      step,
      fault: 'wrong-direction',
      expectedVerdict: 'major',
      deductionAmount: 0.3,
      masterJudgeNote: {
        zh: `WT 严重扣分 (-0.3)：演武线朝向严重偏离，选手身体偏离规定的 ${step.directionDeg}° 方向超过 40°。`,
        en: `WT Accuracy (-0.3 Major): Wrong Yeonmuseon heading — athlete rotated over 40° off the official ${step.directionDeg}° axis.`,
        ko: `WT 큰 감점 (-0.3): 연무선 진행 방향(${step.directionDeg}°)에서 40° 이상 크게 벗어남.`,
      },
    };
  });
}

export const RefereeEyePanel: React.FC<RefereeEyePanelProps> = ({
  form,
  showBiomechanics,
  cameraPreset,
  onToggleBiomechanics,
  onChangeCameraPreset,
  onInspectClip,
  onStepStatusUpdate,
  onRecordJudgeCall,
}) => {
  const { locale, t } = useI18n();
  const ui = POOMSAE_UI[locale];

  const [sessionSeed, setSessionSeed] = useState(1);
  const [clipIdx, setClipIdx] = useState(0);
  const [replayNonce, setReplayNonce] = useState(1);
  const [verdicts, setVerdicts] = useState<Record<number, JudgeVerdict>>({});
  const [streak, setStreak] = useState(0);
  const [xpSessionTotal, setXpSessionTotal] = useState(0);
  const [showSummary, setShowSummary] = useState(false);

  const clips = useMemo(() => buildRefereeSequence(form, sessionSeed), [form, sessionSeed]);
  const activeClip = clips[Math.min(clipIdx, Math.max(0, clips.length - 1))];

  useEffect(() => {
    setClipIdx(0);
    setVerdicts({});
    setStreak(0);
    setXpSessionTotal(0);
    setShowSummary(false);
    setReplayNonce((n) => n + 1);
    onStepStatusUpdate({});
  }, [form.id, onStepStatusUpdate]);

  useEffect(() => {
    if (!activeClip) return;
    onInspectClip(activeClip.stepIndex, activeClip.fault, replayNonce);
  }, [activeClip, replayNonce, onInspectClip]);

  const currentCall = activeClip ? verdicts[activeClip.clipIndex] : undefined;

  const submitVerdict = useCallback(
    (verdict: JudgeVerdict) => {
      if (!activeClip || verdicts[activeClip.clipIndex]) return;
      soundEngine.unlockAudio();

      const isCorrect = verdict === activeClip.expectedVerdict;
      const nextStreak = isCorrect ? streak + 1 : 0;
      const xp = onRecordJudgeCall(isCorrect, nextStreak);

      if (isCorrect) {
        soundEngine.playPssScore(2);
      } else {
        soundEngine.playGamJeom();
      }

      const nextVerdicts = { ...verdicts, [activeClip.clipIndex]: verdict };
      setVerdicts(nextVerdicts);
      setStreak(nextStreak);
      setXpSessionTotal((prev) => prev + xp);

      const statuses: Record<number, StepResultBadge> = {};
      for (const c of clips) {
        if (nextVerdicts[c.clipIndex]) {
          statuses[c.step.stepNumber] = c.expectedVerdict;
        }
      }
      onStepStatusUpdate(statuses);
    },
    [activeClip, verdicts, streak, onRecordJudgeCall, clips, onStepStatusUpdate]
  );

  const handleNextClip = useCallback(() => {
    soundEngine.playUiClick();
    if (clipIdx + 1 >= clips.length) {
      setShowSummary(true);
      soundEngine.playClapper();
    } else {
      setClipIdx((idx) => idx + 1);
      setReplayNonce((n) => n + 1);
    }
  }, [clipIdx, clips.length]);

  const handleRestartPanel = () => {
    soundEngine.playClapper();
    setSessionSeed((s) => s + 1);
    setClipIdx(0);
    setVerdicts({});
    setStreak(0);
    setXpSessionTotal(0);
    setShowSummary(false);
    setReplayNonce((n) => n + 1);
    onStepStatusUpdate({});
  };

  useEffect(() => {
    if (showSummary) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (!currentCall) {
        if (e.key === '1') {
          e.preventDefault();
          submitVerdict('clean');
        } else if (e.key === '2') {
          e.preventDefault();
          submitVerdict('minor');
        } else if (e.key === '3') {
          e.preventDefault();
          submitVerdict('major');
        }
      } else if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleNextClip();
      }

      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setReplayNonce((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSummary, currentCall, submitVerdict, handleNextClip]);

  const summaryStats = useMemo(() => {
    const officialFaults = clips.map((c) => c.expectedVerdict);
    const playerCalls = clips.map((c) => verdicts[c.clipIndex] ?? 'clean');
    const cal = evaluateRefereeCalibration(officialFaults, playerCalls);
    const rankTitle =
      cal.grade === 'S' || cal.grade === 'A'
        ? ui.refRankS
        : cal.grade === 'B'
        ? ui.refRankB
        : ui.refRankD;
    return {
      exactMatches: cal.exactMatches,
      playerDed: cal.playerDeductionTotal,
      masterDed: cal.officialDeductionTotal,
      accuracyPct: cal.accuracyPercent,
      grade: cal.grade,
      scoreDelta: cal.scoreDelta,
      rankTitle,
    };
  }, [clips, verdicts, ui]);

  const verdictLabel = (v: JudgeVerdict) =>
    v === 'clean' ? ui.refClean : v === 'minor' ? ui.refMinor : ui.refMajor;

  if (!activeClip) return null;

  if (showSummary) {
    return (
      <div className="hud-card rounded-2xl p-5 border border-[#F0B93A]/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#F0B93A]/15 border border-[#F0B93A]/45 flex items-center justify-center text-[#F0B93A]">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-[#F0B93A] font-bold">
                {ui.refCalComplete}
              </div>
              <h3 className="text-xl font-bold text-[#F5F2EB]">{summaryStats.rankTitle}</h3>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F0B93A]/15 border border-[#F0B93A]/40 text-[#F0B93A] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>+{xpSessionTotal} XP</span>
            </span>
            <button
              type="button"
              onClick={handleRestartPanel}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E6BFF] hover:brightness-110 text-white text-xs font-bold transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.refNewEval}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl p-3.5 bg-[#0A0E17] border border-white/10">
            <div className="text-[10px] uppercase tracking-wider text-[#A9B2C3]">{ui.refCalAcc}</div>
            <div className="font-score text-3xl font-extrabold text-[#22C58B] mt-1">
              {summaryStats.accuracyPct}%
            </div>
            <div className="text-xs text-[#A9B2C3]">
              {summaryStats.exactMatches}/{clips.length} {ui.refExactCalls}
            </div>
          </div>
          <div className="rounded-xl p-3.5 bg-[#0A0E17] border border-white/10">
            <div className="text-[10px] uppercase tracking-wider text-[#A9B2C3]">{ui.refYourDed}</div>
            <div className="font-score text-3xl font-extrabold text-[#F0B93A] mt-1">
              -{summaryStats.playerDed.toFixed(1)}
            </div>
            <div className="text-xs text-[#A9B2C3]">
              {ui.refSimAcc}: {(4.0 - summaryStats.playerDed).toFixed(2)} / 4.00
            </div>
          </div>
          <div className="rounded-xl p-3.5 bg-[#0A0E17] border border-white/10">
            <div className="text-[10px] uppercase tracking-wider text-[#A9B2C3]">{ui.refOfficialDed}</div>
            <div className="font-score text-3xl font-extrabold text-[#4C8DFF] mt-1">
              -{summaryStats.masterDed.toFixed(1)}
            </div>
            <div className="text-xs text-[#A9B2C3]">
              {ui.refOffAcc}: {(4.0 - summaryStats.masterDed).toFixed(2)} / 4.00
            </div>
          </div>
        </div>

        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {clips.map((c) => {
            const picked = verdicts[c.clipIndex] ?? 'clean';
            const ok = picked === c.expectedVerdict;
            return (
              <div
                key={c.clipIndex}
                className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/5 text-xs"
              >
                <div className="flex items-start gap-2 min-w-0">
                  {ok ? (
                    <CheckCircle2 className="w-4 h-4 text-[#22C58B] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-[#F5F2EB]">
                      #{c.clipIndex + 1} · Move #{c.step.stepNumber} ({getStepTechniqueLabel(c.step, locale)})
                    </div>
                    <div className="text-[11px] text-[#A9B2C3]">{c.masterJudgeNote[locale]}</div>
                  </div>
                </div>
                <div className="text-right shrink-0 font-score text-[11px]">
                  <div className="text-[#A9B2C3]">
                    {ui.refYouCalled}: <strong className="text-[#F5F2EB]">{verdictLabel(picked)}</strong>
                  </div>
                  <div className="text-[#F0B93A]">
                    WT: <strong>{verdictLabel(c.expectedVerdict)}</strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="hud-card rounded-2xl p-4 border border-[#F0B93A]/30 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#F0B93A]/15 border border-[#F0B93A]/40 text-[#F0B93A]">
            <Gavel className="w-4.5 h-4.5" />
          </span>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#F0B93A] flex items-center gap-1.5 flex-wrap">
              <span>{ui.refHeader}</span>
              <KoreanTerm hangul="심판" size="xs" variant="inline" />
            </div>
            <div className="text-xs text-[#A9B2C3]">
              <strong className="font-score text-[#F5F2EB] mr-1.5">
                {clipIdx + 1}/{clips.length}
              </strong>
              {ui.refSub}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setReplayNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1E6BFF]/20 hover:bg-[#1E6BFF]/30 border border-[#1E6BFF]/45 text-[#93C5FD] text-xs font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{ui.refReplay}</span>
          </button>

          <button
            type="button"
            onClick={onToggleBiomechanics}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
              showBiomechanics
                ? 'bg-[#22C58B]/20 border-[#22C58B]/55 text-[#6EE7B7]'
                : 'bg-white/[0.05] border-white/10 text-[#A9B2C3] hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{ui.refJudgeSight}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeCameraPreset(cameraPreset === 'side-bio' ? 'dojang-34' : 'side-bio')
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#F5F2EB] cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#F0B93A]" />
            <span>
              {cameraPreset === 'side-bio' ? t('poomsae.camSide') : t('poomsae.camDojang34')}
            </span>
          </button>
        </div>
      </div>

      {/* Expected Standard Box */}
      <div className="rounded-xl p-3.5 bg-[#0A0E17] border border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[10px] uppercase tracking-widest text-[#4C8DFF] font-bold">
            {ui.refExpectedTitle} — #{activeClip.step.stepNumber}
          </div>
          <div className="text-sm font-bold text-[#F5F2EB] flex items-center gap-2 flex-wrap">
            <span>
              {getStepStanceLabel(activeClip.step, locale)} +{' '}
              {getStepTechniqueLabel(activeClip.step, locale)}
            </span>
            <KoreanTerm hangul={activeClip.step.stanceKo} size="xs" variant="badge" />
            <KoreanTerm hangul={activeClip.step.techniqueKo} size="xs" variant="badge" />
          </div>
          <div className="text-xs text-[#A9B2C3] flex flex-wrap items-center gap-2">
            <span>
              {ui.targetZoneWord}:{' '}
              <strong className="text-[#F5F2EB]">
                {getTargetZoneMeta(activeClip.step.targetZone, locale).label}
              </strong>
            </span>
            <span>•</span>
            <span>
              {ui.heading}: <strong className="font-score text-[#F5F2EB]">{activeClip.step.directionDeg}°</strong>
            </span>
            <span>•</span>
            <span>
              {ui.limbWord}:{' '}
              <strong className="text-[#F5F2EB]">
                {getLimbLabel(activeClip.step.handOrFoot, locale)}
              </strong>
            </span>
            {activeClip.step.isKihap && (
              <>
                <span>•</span>
                <span className="text-[#F0B93A] font-bold">{ui.refMandatoryKihap}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {clips.map((c, idx) => {
            const v = verdicts[c.clipIndex];
            const ok = v && v === c.expectedVerdict;
            return (
              <span
                key={c.clipIndex}
                className={`w-6 h-6 rounded-lg font-score text-[11px] font-bold flex items-center justify-center border ${
                  idx === clipIdx
                    ? 'bg-[#F0B93A] text-[#090C12] border-[#FFD466]'
                    : v
                    ? ok
                      ? 'bg-[#22C58B]/20 text-[#6EE7B7] border-[#22C58B]/45'
                      : 'bg-[#E63946]/20 text-[#FCA5A5] border-[#E63946]/45'
                    : 'bg-white/5 text-[#A9B2C3] border-white/10'
                }`}
              >
                {idx + 1}
              </span>
            );
          })}
        </div>
      </div>

      {/* Verdict Buttons or Ruling Reveal */}
      {!currentCall ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => submitVerdict('clean')}
            className="group rounded-2xl p-4 bg-[#22C58B]/10 hover:bg-[#22C58B]/20 border border-[#22C58B]/45 transition-all cursor-pointer text-left active:scale-[0.98]"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#6EE7B7] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>{ui.refClean}</span>
              </span>
              <kbd className="px-2 py-0.5 rounded bg-black/40 font-score text-xs text-[#6EE7B7]">
                1 · 0.0
              </kbd>
            </div>
            <div className="text-[11px] text-[#A9B2C3] mt-1">{ui.refCleanDesc}</div>
          </button>

          <button
            type="button"
            onClick={() => submitVerdict('minor')}
            className="group rounded-2xl p-4 bg-[#F0B93A]/10 hover:bg-[#F0B93A]/20 border border-[#F0B93A]/50 transition-all cursor-pointer text-left active:scale-[0.98]"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#FDE08B]">{ui.refMinor}</span>
              <kbd className="px-2 py-0.5 rounded bg-black/40 font-score text-xs text-[#F0B93A]">
                2 · -0.1
              </kbd>
            </div>
            <div className="text-[11px] text-[#A9B2C3] mt-1">{ui.refMinorDesc}</div>
          </button>

          <button
            type="button"
            onClick={() => submitVerdict('major')}
            className="group rounded-2xl p-4 bg-[#E63946]/10 hover:bg-[#E63946]/20 border border-[#E63946]/50 transition-all cursor-pointer text-left active:scale-[0.98]"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#FF858E]">{ui.refMajor}</span>
              <kbd className="px-2 py-0.5 rounded bg-black/40 font-score text-xs text-[#FF858E]">
                3 · -0.3
              </kbd>
            </div>
            <div className="text-[11px] text-[#A9B2C3] mt-1">{ui.refMajorDesc}</div>
          </button>
        </div>
      ) : (
        <div
          className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-4 ${
            currentCall === activeClip.expectedVerdict
              ? 'bg-[#22C58B]/10 border-[#22C58B]/45'
              : 'bg-[#E63946]/10 border-[#E63946]/45'
          }`}
        >
          <div className="flex items-start gap-3 max-w-2xl">
            {currentCall === activeClip.expectedVerdict ? (
              <CheckCircle2 className="w-5 h-5 text-[#22C58B] shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-[#E63946] shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="text-sm font-bold text-[#F5F2EB]">
                {currentCall === activeClip.expectedVerdict
                  ? `${ui.refExactMatch} (${verdictLabel(activeClip.expectedVerdict)} · -${activeClip.deductionAmount.toFixed(1)})`
                  : `${ui.refMismatch}: ${verdictLabel(activeClip.expectedVerdict)} (-${activeClip.deductionAmount.toFixed(1)}) — ${ui.refYouCalled}: ${verdictLabel(currentCall)}`}
              </div>
              <div className="text-xs text-[#F5F2EB]/85">{activeClip.masterJudgeNote[locale]}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNextClip}
            className="px-5 py-2.5 rounded-xl bg-[#F0B93A] hover:brightness-110 text-[#090C12] text-xs font-extrabold transition-all cursor-pointer shrink-0"
          >
            {clipIdx + 1 >= clips.length ? ui.refViewReport : ui.refNextClip}
          </button>
        </div>
      )}
    </div>
  );
};

export default RefereeEyePanel;
