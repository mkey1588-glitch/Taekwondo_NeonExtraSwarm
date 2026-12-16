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
import type { PoomsaeForm, PoomsaeStep } from '../../types/taekwondo';
import { soundEngine } from '../../audio/soundEngine';
import { evaluateRefereeCalibration } from '../../engine/rules/poomsaeScoring';
import { CameraMode, VisualFaultType, isKickTechnique } from './kinematics';
import type { StepResultBadge } from './YeonmuseonMap';

export type JudgeVerdict = 'clean' | 'minor' | 'major';

export interface RefereeClip {
  clipIndex: number;
  stepIndex: number;
  step: PoomsaeStep;
  fault: VisualFaultType;
  expectedVerdict: JudgeVerdict;
  deductionAmount: 0 | 0.1 | 0.3;
  masterJudgeNote: string;
}

export interface RefereeEyePanelProps {
  form: PoomsaeForm;
  showBiomechanics: boolean;
  cameraMode: CameraMode;
  onToggleBiomechanics: () => void;
  onChangeCameraMode: (mode: CameraMode) => void;
  onInspectClip: (stepIndex: number, fault: VisualFaultType, replayNonce: number) => void;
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
  // Ensure a Kihap step is included when available for authentic judging variety
  const kihapIdx = steps.findIndex((s) => s.isKihap);
  if (kihapIdx >= 0 && !pickedIndices.includes(kihapIdx) && pickedIndices.length > 0) {
    pickedIndices[pickedIndices.length - 1] = kihapIdx;
  }

  // Balanced distribution: 2 clean, 3 minor, 2 major (shuffled per session seed)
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

    if (verdict === 'clean') {
      return {
        clipIndex,
        stepIndex,
        step,
        fault: 'none',
        expectedVerdict: 'clean',
        deductionAmount: 0,
        masterJudgeNote: `Clean Kukkiwon execution: proper ${step.stanceRoman} weight distribution, exact ${step.targetZone} target height, and crisp kime.`,
      };
    }

    if (verdict === 'minor') {
      let fault: VisualFaultType = 'shallow-stance';
      let note = `WT Accuracy (-0.1 Minor): Shallow ${step.stanceRoman} — stance width/length fell short of Kukkiwon specification and knee lacked full bend.`;

      if (step.isKihap) {
        fault = 'missed-kihap';
        note = `WT Accuracy/Expression (-0.1 Minor): Missing mandatory Kihap (기합) shout and flat energy on Move #${step.stepNumber}.`;
      } else if (isKickTechnique(step.techniqueId)) {
        fault = 'dropped-chamber';
        note = `WT Accuracy (-0.1 Minor): Incomplete knee chamber and low extension arc on ${step.techniqueRoman}.`;
      } else if ((clipIndex + seed) % 3 === 1) {
        fault = 'off-balance-lean';
        note = `WT Accuracy (-0.1 Minor): Visible upper-body lean and balance sway upon landing ${step.stanceRoman}.`;
      } else if ((clipIndex + seed) % 3 === 2) {
        fault = 'hesitation-pause';
        note = `WT Accuracy (-0.1 Minor): Unnatural mid-motion tempo stutter / hesitation during transition into ${step.techniqueRoman}.`;
      }

      return {
        clipIndex,
        stepIndex,
        step,
        fault,
        expectedVerdict: 'minor',
        deductionAmount: 0.1,
        masterJudgeNote: note,
      };
    }

    // Major (-0.3)
    const majorOptions: Array<{ fault: VisualFaultType; note: string }> = [
      {
        fault: 'wrong-height-block',
        note: `WT Accuracy (-0.3 Major): Severe target-zone error on ${step.techniqueRoman} — limb finished completely outside the ${step.targetZone.toUpperCase()} target band.`,
      },
      {
        fault: 'wrong-direction',
        note: `WT Accuracy (-0.3 Major): Wrong Yeonmuseon facing heading — athlete rotated over 60° off the official ${step.directionDeg}° line.`,
      },
      {
        fault: 'wrong-hand-or-stance',
        note: `WT Accuracy (-0.3 Major): Incorrect stance/limb execution — failed to establish ${step.stanceRoman} and inverted lead side on ${step.techniqueRoman}.`,
      },
    ];
    const pickedMajor = majorOptions[(clipIndex + seed) % majorOptions.length];

    return {
      clipIndex,
      stepIndex,
      step,
      fault: pickedMajor.fault,
      expectedVerdict: 'major',
      deductionAmount: 0.3,
      masterJudgeNote: pickedMajor.note,
    };
  });
}

export const RefereeEyePanel: React.FC<RefereeEyePanelProps> = ({
  form,
  showBiomechanics,
  cameraMode,
  onToggleBiomechanics,
  onChangeCameraMode,
  onInspectClip,
  onStepStatusUpdate,
  onRecordJudgeCall,
}) => {
  const [sessionSeed, setSessionSeed] = useState(1);
  const [clipIdx, setClipIdx] = useState(0);
  const [replayNonce, setReplayNonce] = useState(1);
  const [verdicts, setVerdicts] = useState<Record<number, JudgeVerdict>>({});
  const [streak, setStreak] = useState(0);
  const [xpSessionTotal, setXpSessionTotal] = useState(0);
  const [showSummary, setShowSummary] = useState(false);

  const clips = useMemo(() => buildRefereeSequence(form, sessionSeed), [form, sessionSeed]);
  const activeClip = clips[Math.min(clipIdx, Math.max(0, clips.length - 1))];

  // Reset when form switches
  useEffect(() => {
    setClipIdx(0);
    setVerdicts({});
    setStreak(0);
    setXpSessionTotal(0);
    setShowSummary(false);
    setReplayNonce((n) => n + 1);
    onStepStatusUpdate({});
  }, [form.id, onStepStatusUpdate]);

  // Push active clip + fault into PoomsaeCanvas whenever clip or replayNonce updates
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

      // Update floor map status dots with revealed official truth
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

  // Keyboard shortcuts for Referee Tablet (1 = Clean, 2 = Minor, 3 = Major, R = Replay, Enter/Space = Next)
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

  // Calibration Summary Stats powered by official WT evaluateRefereeCalibration
  const summaryStats = useMemo(() => {
    const officialFaults = clips.map((c) => c.expectedVerdict);
    const playerCalls = clips.map((c) => verdicts[c.clipIndex] ?? 'clean');
    const cal = evaluateRefereeCalibration(officialFaults, playerCalls);
    const rankTitle =
      cal.grade === 'S' || cal.grade === 'A'
        ? 'WT International Class S Referee'
        : cal.grade === 'B'
        ? 'National Poomsae Judge'
        : 'Dojang Trainee Judge';
    return {
      exactMatches: cal.exactMatches,
      playerDed: cal.playerDeductionTotal,
      masterDed: cal.officialDeductionTotal,
      accuracyPct: cal.accuracyPercent,
      grade: cal.grade,
      scoreDelta: cal.scoreDelta,
      rankTitle,
    };
  }, [clips, verdicts]);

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
                WT Judge Calibration Complete
              </div>
              <h3 className="text-xl font-bold text-[#F5F2EB]">{summaryStats.rankTitle}</h3>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F0B93A]/15 border border-[#F0B93A]/40 text-[#F0B93A] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>+{xpSessionTotal} XP Earned</span>
            </span>
            <button
              type="button"
              onClick={handleRestartPanel}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E6BFF] hover:brightness-110 text-white text-xs font-bold transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New 7-Move Evaluation</span>
            </button>
          </div>
        </div>

        {/* Calibration Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl p-3.5 bg-[#0A0E17] border border-white/10">
            <div className="text-[10px] uppercase tracking-wider text-[#A9B2C3]">Calibration Accuracy</div>
            <div className="font-score text-3xl font-extrabold text-[#22C58B] mt-1">
              {summaryStats.accuracyPct}%
            </div>
            <div className="text-xs text-[#A9B2C3]">
              {summaryStats.exactMatches} / {clips.length} exact calls matching Master Judge
            </div>
          </div>
          <div className="rounded-xl p-3.5 bg-[#0A0E17] border border-white/10">
            <div className="text-[10px] uppercase tracking-wider text-[#A9B2C3]">Your Total Deductions</div>
            <div className="font-score text-3xl font-extrabold text-[#F0B93A] mt-1">
              -{summaryStats.playerDed.toFixed(1)}
            </div>
            <div className="text-xs text-[#A9B2C3]">
              Simulated Accuracy: {(4.0 - summaryStats.playerDed).toFixed(2)} / 4.00
            </div>
          </div>
          <div className="rounded-xl p-3.5 bg-[#0A0E17] border border-white/10">
            <div className="text-[10px] uppercase tracking-wider text-[#A9B2C3]">Official Master Judge</div>
            <div className="font-score text-3xl font-extrabold text-[#4C8DFF] mt-1">
              -{summaryStats.masterDed.toFixed(1)}
            </div>
            <div className="text-xs text-[#A9B2C3]">
              Official Accuracy: {(4.0 - summaryStats.masterDed).toFixed(2)} / 4.00
            </div>
          </div>
        </div>

        {/* Audit List */}
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {clips.map((c) => {
            const picked = verdicts[c.clipIndex];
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
                      Clip {c.clipIndex + 1} · Move #{c.step.stepNumber} ({c.step.techniqueRoman})
                    </div>
                    <div className="text-[11px] text-[#A9B2C3]">{c.masterJudgeNote}</div>
                  </div>
                </div>
                <div className="text-right shrink-0 font-score text-[11px]">
                  <div className="text-[#A9B2C3]">
                    You: <strong className="uppercase text-[#F5F2EB]">{picked}</strong>
                  </div>
                  <div className="text-[#F0B93A]">
                    WT: <strong className="uppercase">{c.expectedVerdict}</strong>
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
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#F0B93A]/15 border border-[#F0B93A]/40 text-[#F0B93A]">
            <Gavel className="w-4.5 h-4.5" />
          </span>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#F0B93A]">
              WT International Referee Tablet · 심판 평가
            </div>
            <div className="text-xs text-[#A9B2C3]">
              Clip <strong className="font-score text-[#F5F2EB]">{clipIdx + 1} / {clips.length}</strong> · Inspect the athlete above against official Kukkiwon specs!
            </div>
          </div>
        </div>

        {/* Inspection Tools */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setReplayNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1E6BFF]/20 hover:bg-[#1E6BFF]/30 border border-[#1E6BFF]/45 text-[#93C5FD] text-xs font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Replay [R]</span>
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
            <span>Judge Sight</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeCameraMode(cameraMode === 'three-quarter' ? 'side-profile' : 'three-quarter')
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#F5F2EB] cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#F0B93A]" />
            <span>{cameraMode === 'three-quarter' ? '3/4 View' : 'Side Profile'}</span>
          </button>
        </div>
      </div>

      {/* Official Kukkiwon Expected Spec Box */}
      <div className="rounded-xl p-3.5 bg-[#0A0E17] border border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-[10px] uppercase tracking-widest text-[#4C8DFF] font-bold">
            Expected Standard — Move #{activeClip.step.stepNumber}
          </div>
          <div className="text-sm font-bold text-[#F5F2EB]">
            {activeClip.step.stanceRoman} ({activeClip.step.stanceEn}) + {activeClip.step.techniqueRoman} ({activeClip.step.techniqueEn})
          </div>
          <div className="text-xs text-[#A9B2C3] flex flex-wrap items-center gap-2">
            <span>Target Zone: <strong className="text-[#F5F2EB] uppercase">{activeClip.step.targetZone}</strong></span>
            <span>•</span>
            <span>Heading: <strong className="font-score text-[#F5F2EB]">{activeClip.step.directionDeg}°</strong></span>
            <span>•</span>
            <span>Lead: <strong className="text-[#F5F2EB] uppercase">{activeClip.step.handOrFoot}</strong></span>
            {activeClip.step.isKihap && (
              <>
                <span>•</span>
                <span className="text-[#F0B93A] font-bold">Mandatory KIHAP (기합)!</span>
              </>
            )}
          </div>
        </div>

        {/* Clip Progress Dots */}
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

      {/* Verdict Controls OR Instant Master Judge Ruling */}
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
                <span>CLEAN</span>
              </span>
              <kbd className="px-2 py-0.5 rounded bg-black/40 font-score text-xs text-[#6EE7B7]">
                1 · 0.0
              </kbd>
            </div>
            <div className="text-[11px] text-[#A9B2C3] mt-1">
              Proper stance geometry, correct height zone, balanced kime.
            </div>
          </button>

          <button
            type="button"
            onClick={() => submitVerdict('minor')}
            className="group rounded-2xl p-4 bg-[#F0B93A]/10 hover:bg-[#F0B93A]/20 border border-[#F0B93A]/50 transition-all cursor-pointer text-left active:scale-[0.98]"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#FDE08B]">MINOR FAULT</span>
              <kbd className="px-2 py-0.5 rounded bg-black/40 font-score text-xs text-[#F0B93A]">
                2 · -0.1
              </kbd>
            </div>
            <div className="text-[11px] text-[#A9B2C3] mt-1">
              Shallow stance, wobble/lean, low chamber, hesitation, or missed Kihap.
            </div>
          </button>

          <button
            type="button"
            onClick={() => submitVerdict('major')}
            className="group rounded-2xl p-4 bg-[#E63946]/10 hover:bg-[#E63946]/20 border border-[#E63946]/50 transition-all cursor-pointer text-left active:scale-[0.98]"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#FF858E]">MAJOR FAULT</span>
              <kbd className="px-2 py-0.5 rounded bg-black/40 font-score text-xs text-[#FF858E]">
                3 · -0.3
              </kbd>
            </div>
            <div className="text-[11px] text-[#A9B2C3] mt-1">
              Wrong target height zone, wrong compass direction, or wrong stance/limb.
            </div>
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
                  ? `Exact WT Judge Calibration! (${activeClip.expectedVerdict.toUpperCase()} · -${activeClip.deductionAmount.toFixed(1)})`
                  : `Master Judge Ruled: ${activeClip.expectedVerdict.toUpperCase()} (-${activeClip.deductionAmount.toFixed(1)}) — You called ${currentCall.toUpperCase()}`}
              </div>
              <div className="text-xs text-[#F5F2EB]/85">{activeClip.masterJudgeNote}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNextClip}
            className="px-5 py-2.5 rounded-xl bg-[#F0B93A] hover:brightness-110 text-[#090C12] text-xs font-extrabold transition-all cursor-pointer shrink-0"
          >
            {clipIdx + 1 >= clips.length ? 'View Calibration Report →' : 'Next Clip [Enter] →'}
          </button>
        </div>
      )}
    </div>
  );
};

export default RefereeEyePanel;
