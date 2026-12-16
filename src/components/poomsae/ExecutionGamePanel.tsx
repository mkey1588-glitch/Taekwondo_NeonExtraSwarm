import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Flame,
  Gauge,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import type {
  PoomsaeDeduction,
  PoomsaeForm,
  PoomsaeScoreBreakdown,
  PoomsaeStep,
} from '../../types/taekwondo';
import { soundEngine } from '../../audio/soundEngine';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import type { StepResultBadge } from './YeonmuseonMap';
import {
  POOMSAE_UI,
  getFormName,
  getHeadingLabel,
  getLimbLabel,
  getStepStanceLabel,
  getStepTechniqueLabel,
  getTargetZoneMeta,
  getTempoLabel,
} from './poomsaeCopy';

export interface ExecutionTelemetry {
  deductions: PoomsaeDeduction[];
  perfectTimings: number;
  goodTimings: number;
  kihapsHit: number;
  kihapsTotal: number;
  totalSteps: number;
  correctSteps: number;
  maxStreak: number;
  blindModeBonus: boolean;
}

export interface ExecutionGamePanelProps {
  form: PoomsaeForm;
  currentStepIndex: number;
  onStepIndexChange: (index: number) => void;
  onStepStatusUpdate: (statuses: Record<number, StepResultBadge>) => void;
  onKihapBurst: () => void;
  onImpactFlash: (flash: 'perfect' | 'good' | 'miss') => void;
  onReplayStepAnim: () => void;
  computeScoreBreakdown: (telemetry: ExecutionTelemetry) => PoomsaeScoreBreakdown;
  onComplete: (breakdown: PoomsaeScoreBreakdown, maxStreak: number) => void;
}

interface DeckChoice {
  id: string;
  isCorrect: boolean;
  stanceKo: string;
  stanceRoman: string;
  stanceEn: string;
  stanceZh?: string;
  techniqueKo: string;
  techniqueRoman: string;
  techniqueEn: string;
  techniqueZh?: string;
  targetZone: PoomsaeStep['targetZone'];
  handOrFoot: PoomsaeStep['handOrFoot'];
}

const FALLBACK_TECHNIQUES = [
  {
    stanceKo: '앞서기',
    stanceRoman: 'Ap-seogi',
    stanceEn: 'Walking Stance',
    stanceZh: '前行步',
    techniqueKo: '아래막기',
    techniqueRoman: 'Arae-makgi',
    techniqueEn: 'Low Block',
    techniqueZh: '下格挡',
    targetZone: 'low' as const,
  },
  {
    stanceKo: '앞굽이',
    stanceRoman: 'Ap-kubi',
    stanceEn: 'Forward Stance',
    stanceZh: '前弓步',
    techniqueKo: '몸통지르기',
    techniqueRoman: 'Momtong-jireugi',
    techniqueEn: 'Middle Punch',
    techniqueZh: '中段直拳',
    targetZone: 'middle' as const,
  },
  {
    stanceKo: '뒷굽이',
    stanceRoman: 'Dwit-kubi',
    stanceEn: 'Back L-Stance',
    stanceZh: '后三七步',
    techniqueKo: '손날몸통막기',
    techniqueRoman: 'Sonnal-momtong-makgi',
    techniqueEn: 'Knifehand Guarding Block',
    techniqueZh: '双手刀中段格挡',
    targetZone: 'middle' as const,
  },
  {
    stanceKo: '앞굽이',
    stanceRoman: 'Ap-kubi',
    stanceEn: 'Forward Stance',
    stanceZh: '前弓步',
    techniqueKo: '얼굴막기',
    techniqueRoman: 'Olgul-makgi',
    techniqueEn: 'High Rising Block',
    techniqueZh: '上格挡',
    targetZone: 'high' as const,
  },
  {
    stanceKo: '앞서기',
    stanceRoman: 'Ap-seogi',
    stanceEn: 'Walking Stance',
    stanceZh: '前行步',
    techniqueKo: '앞차기',
    techniqueRoman: 'Ap-chagi',
    techniqueEn: 'Front Snap Kick',
    techniqueZh: '前踢',
    targetZone: 'middle' as const,
  },
  {
    stanceKo: '주춤서기',
    stanceRoman: 'Juchum-seogi',
    stanceEn: 'Horse Riding Stance',
    stanceZh: '马步',
    techniqueKo: '몸통바깥막기',
    techniqueRoman: 'Momtong-bakkat-makgi',
    techniqueEn: 'Middle Outer Block',
    techniqueZh: '中段外格挡',
    targetZone: 'middle' as const,
  },
];

function buildExecutionChoices(form: PoomsaeForm, step: PoomsaeStep, seed: number): DeckChoice[] {
  const correctKey = `${step.stanceRoman}__${step.techniqueRoman}`;
  const correctChoice: DeckChoice = {
    id: `correct-${step.stepNumber}`,
    isCorrect: true,
    stanceKo: step.stanceKo,
    stanceRoman: step.stanceRoman,
    stanceEn: step.stanceEn,
    stanceZh: step.stanceZh,
    techniqueKo: step.techniqueKo,
    techniqueRoman: step.techniqueRoman,
    techniqueEn: step.techniqueEn,
    techniqueZh: step.techniqueZh,
    targetZone: step.targetZone,
    handOrFoot: step.handOrFoot,
  };

  const distractors: DeckChoice[] = [];
  const usedKeys = new Set<string>([correctKey]);

  const formCandidates = form.steps.filter((s) => s.stepNumber !== step.stepNumber);
  const offset = (step.stepNumber * 3 + seed) % Math.max(1, formCandidates.length);
  const rotated = [...formCandidates.slice(offset), ...formCandidates.slice(0, offset)];

  for (const cand of rotated) {
    if (distractors.length >= 2) break;
    const k = `${cand.stanceRoman}__${cand.techniqueRoman}`;
    if (usedKeys.has(k)) continue;
    usedKeys.add(k);
    distractors.push({
      id: `form-dist-${cand.stepNumber}`,
      isCorrect: false,
      stanceKo: cand.stanceKo,
      stanceRoman: cand.stanceRoman,
      stanceEn: cand.stanceEn,
      stanceZh: cand.stanceZh,
      techniqueKo: cand.techniqueKo,
      techniqueRoman: cand.techniqueRoman,
      techniqueEn: cand.techniqueEn,
      techniqueZh: cand.techniqueZh,
      targetZone: cand.targetZone,
      handOrFoot: cand.handOrFoot,
    });
  }

  for (const fb of FALLBACK_TECHNIQUES) {
    if (distractors.length >= 3) break;
    const k = `${fb.stanceRoman}__${fb.techniqueRoman}`;
    if (usedKeys.has(k)) continue;
    usedKeys.add(k);
    distractors.push({
      id: `fb-${k}`,
      isCorrect: false,
      stanceKo: fb.stanceKo,
      stanceRoman: fb.stanceRoman,
      stanceEn: fb.stanceEn,
      stanceZh: fb.stanceZh,
      techniqueKo: fb.techniqueKo,
      techniqueRoman: fb.techniqueRoman,
      techniqueEn: fb.techniqueEn,
      techniqueZh: fb.techniqueZh,
      targetZone: fb.targetZone,
      handOrFoot: step.handOrFoot,
    });
  }

  const all = [correctChoice, ...distractors.slice(0, 3)];
  let s = (step.stepNumber * 2654435761 + seed * 97 + form.order * 31) >>> 0;
  for (let i = all.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = all[i];
    all[i] = all[j];
    all[j] = tmp;
  }
  return all;
}

export const ExecutionGamePanel: React.FC<ExecutionGamePanelProps> = ({
  form,
  currentStepIndex,
  onStepIndexChange,
  onStepStatusUpdate,
  onKihapBurst,
  onImpactFlash,
  onReplayStepAnim,
  computeScoreBreakdown,
  onComplete,
}) => {
  const { locale } = useI18n();
  const ui = POOMSAE_UI[locale];

  const [phase, setPhase] = useState<'ready' | 'active' | 'finished'>('ready');
  const [tempoMode, setTempoMode] = useState<'tournament' | 'practice'>('tournament');
  const [showCueHints, setShowCueHints] = useState(true);
  const [runSeed, setRunSeed] = useState(1);

  const [deductions, setDeductions] = useState<PoomsaeDeduction[]>([]);
  const [stepStatuses, setStepStatuses] = useState<Record<number, StepResultBadge>>({});
  const [perfectTimings, setPerfectTimings] = useState(0);
  const [goodTimings, setGoodTimings] = useState(0);
  const [correctSteps, setCorrectSteps] = useState(0);
  const [kihapsHit, setKihapsHit] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [kihapArmed, setKihapArmed] = useState(false);

  const [lastFeedback, setLastFeedback] = useState<{
    text: string;
    tone: 'gold' | 'emerald' | 'blue' | 'crimson';
  } | null>(null);

  const [ringProgress, setRingProgress] = useState(0);
  const ringProgressRef = useRef(0);
  const sweetTickPlayedRef = useRef(false);
  const lockedStepRef = useRef(false);

  useEffect(() => {
    setPhase('ready');
    setDeductions([]);
    setStepStatuses({});
    onStepStatusUpdate({});
    setPerfectTimings(0);
    setGoodTimings(0);
    setCorrectSteps(0);
    setKihapsHit(0);
    setStreak(0);
    setMaxStreak(0);
    setKihapArmed(false);
    setLastFeedback(null);
    setRingProgress(0);
    ringProgressRef.current = 0;
  }, [form.id, onStepStatusUpdate]);

  const currentStep = form.steps[Math.min(currentStepIndex, form.steps.length - 1)];
  const totalKihaps = useMemo(() => form.steps.filter((s) => s.isKihap).length, [form.steps]);

  const choices = useMemo(
    () => (currentStep ? buildExecutionChoices(form, currentStep, runSeed) : []),
    [form, currentStep, runSeed]
  );

  const liveBreakdown = useMemo(() => {
    const completedSoFar = Math.max(1, currentStepIndex);
    return computeScoreBreakdown({
      deductions,
      perfectTimings,
      goodTimings,
      kihapsHit,
      kihapsTotal: Math.max(1, totalKihaps),
      totalSteps: phase === 'finished' ? form.steps.length : completedSoFar,
      correctSteps,
      maxStreak,
      blindModeBonus: !showCueHints,
    });
  }, [
    computeScoreBreakdown,
    deductions,
    perfectTimings,
    goodTimings,
    kihapsHit,
    totalKihaps,
    currentStepIndex,
    phase,
    form.steps.length,
    correctSteps,
    maxStreak,
    showCueHints,
  ]);

  const finishRun = useCallback(
    (
      nextDeductions: PoomsaeDeduction[],
      nextPerfect: number,
      nextGood: number,
      nextCorrect: number,
      nextKihaps: number,
      nextMaxStreak: number
    ) => {
      setPhase('finished');
      const finalBreakdown = computeScoreBreakdown({
        deductions: nextDeductions,
        perfectTimings: nextPerfect,
        goodTimings: nextGood,
        kihapsHit: nextKihaps,
        kihapsTotal: totalKihaps,
        totalSteps: form.steps.length,
        correctSteps: nextCorrect,
        maxStreak: nextMaxStreak,
        blindModeBonus: !showCueHints,
      });
      if (finalBreakdown.passed) {
        soundEngine.playPromotionFanfare();
      } else {
        soundEngine.playClapper();
      }
      onComplete(finalBreakdown, nextMaxStreak);
    },
    [computeScoreBreakdown, totalKihaps, form.steps.length, showCueHints, onComplete]
  );

  const commitStepOutcome = useCallback(
    (choice: DeckChoice | null, timedOut: boolean) => {
      if (phase !== 'active' || !currentStep || lockedStepRef.current) return;
      lockedStepRef.current = true;

      const t = ringProgressRef.current;
      const newDeds: PoomsaeDeduction[] = [];
      let nextPerfect = perfectTimings;
      let nextGood = goodTimings;
      let nextCorrect = correctSteps;
      let nextKihaps = kihapsHit;
      let nextStreak = streak;
      let badge: StepResultBadge = 'clean';

      const expectedTech = getStepTechniqueLabel(currentStep, locale);
      const expectedStance = getStepStanceLabel(currentStep, locale);

      if (timedOut || !choice) {
        newDeds.push({
          stepNumber: currentStep.stepNumber,
          type: 'major',
          amount: 0.3,
          reason: `${ui.fbTimeout} (${expectedTech})`,
        });
        badge = 'major';
        nextStreak = 0;
        soundEngine.playGamJeom();
        onImpactFlash('miss');
        setLastFeedback({ text: ui.fbTimeout, tone: 'crimson' });
      } else if (!choice.isCorrect) {
        newDeds.push({
          stepNumber: currentStep.stepNumber,
          type: 'major',
          amount: 0.3,
          reason: `${ui.fbMajorWrong} ${expectedStance} · ${expectedTech}`,
        });
        badge = 'major';
        nextStreak = 0;
        soundEngine.playGamJeom();
        onImpactFlash('miss');
        setLastFeedback({
          text: `${ui.fbMajorWrong} ${expectedStance} · ${expectedTech}`,
          tone: 'crimson',
        });
      } else {
        nextCorrect += 1;

        const inPerfect = t >= 0.54 && t <= 0.92;
        const inGood = tempoMode === 'practice' || (t >= 0.28 && t <= 0.99);

        if (inPerfect) {
          nextPerfect += 1;
        } else if (inGood) {
          nextGood += 1;
        } else {
          newDeds.push({
            stepNumber: currentStep.stepNumber,
            type: 'minor',
            amount: 0.1,
            reason: ui.fbMinorRushed,
          });
          badge = 'minor';
        }

        if (currentStep.isKihap) {
          if (kihapArmed) {
            nextKihaps += 1;
            soundEngine.playKihap();
            onKihapBurst();
          } else {
            newDeds.push({
              stepNumber: currentStep.stepNumber,
              type: 'minor',
              amount: 0.1,
              reason: `${ui.fbMinorKihap} (#${currentStep.stepNumber})`,
            });
            badge = 'minor';
            soundEngine.playClapper();
          }
        } else {
          soundEngine.playKickWhoosh(inPerfect ? 1.15 : 0.9);
          if (inPerfect) soundEngine.playBukDrum(0.7);
        }

        if (badge === 'clean') {
          nextStreak += 1;
          onImpactFlash(inPerfect ? 'perfect' : 'good');
          setLastFeedback({
            text: currentStep.isKihap
              ? ui.fbPerfectKihap
              : inPerfect
              ? `${ui.fbPerfectKime} ${expectedTech}`
              : `${ui.fbClean} ${expectedTech}`,
            tone: inPerfect || currentStep.isKihap ? 'gold' : 'emerald',
          });
        } else {
          nextStreak = 0;
          onImpactFlash('good');
          setLastFeedback({
            text: newDeds[0]?.reason ? `-0.1 ${newDeds[0].reason}` : '-0.1',
            tone: 'blue',
          });
        }
      }

      const nextMaxStreak = Math.max(maxStreak, nextStreak);
      const allDeds = [...deductions, ...newDeds];
      const nextStatuses = { ...stepStatuses, [currentStep.stepNumber]: badge };

      setDeductions(allDeds);
      setStepStatuses(nextStatuses);
      onStepStatusUpdate(nextStatuses);
      setPerfectTimings(nextPerfect);
      setGoodTimings(nextGood);
      setCorrectSteps(nextCorrect);
      setKihapsHit(nextKihaps);
      setStreak(nextStreak);
      setMaxStreak(nextMaxStreak);
      setKihapArmed(false);
      onReplayStepAnim();

      const nextIdx = currentStepIndex + 1;
      if (nextIdx >= form.steps.length) {
        setTimeout(() => {
          finishRun(allDeds, nextPerfect, nextGood, nextCorrect, nextKihaps, nextMaxStreak);
        }, 420);
      } else {
        setTimeout(() => {
          ringProgressRef.current = 0;
          setRingProgress(0);
          sweetTickPlayedRef.current = false;
          lockedStepRef.current = false;
          onStepIndexChange(nextIdx);
        }, 280);
      }
    },
    [
      phase,
      currentStep,
      perfectTimings,
      goodTimings,
      correctSteps,
      kihapsHit,
      streak,
      maxStreak,
      deductions,
      stepStatuses,
      tempoMode,
      kihapArmed,
      currentStepIndex,
      form.steps.length,
      locale,
      ui,
      onStepStatusUpdate,
      onKihapBurst,
      onImpactFlash,
      onReplayStepAnim,
      onStepIndexChange,
      finishRun,
    ]
  );

  const triggerKihap = useCallback(() => {
    if (phase !== 'active' || !currentStep) return;
    soundEngine.unlockAudio();
    if (currentStep.isKihap) {
      if (!kihapArmed) {
        setKihapArmed(true);
        soundEngine.playKihap();
        onKihapBurst();
        setLastFeedback({ text: ui.fbKihapArmed, tone: 'gold' });
      }
    } else {
      soundEngine.playTick(false);
      setLastFeedback({ text: ui.fbHoldKihap, tone: 'blue' });
    }
  }, [phase, currentStep, kihapArmed, onKihapBurst, ui]);

  useEffect(() => {
    if (phase !== 'active' || !currentStep) return;

    const baseDurationSec =
      tempoMode === 'practice'
        ? 6.2
        : currentStep.tempo === 'slow'
        ? 4.6
        : currentStep.tempo === 'explosive' || currentStep.tempo === 'fast'
        ? 3.1
        : 3.7;

    let rafId = 0;
    let lastTs = performance.now();
    lockedStepRef.current = false;
    ringProgressRef.current = 0;
    sweetTickPlayedRef.current = false;
    setRingProgress(0);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!lockedStepRef.current) {
        const next = ringProgressRef.current + dt / baseDurationSec;
        if (!sweetTickPlayedRef.current && next >= 0.56) {
          sweetTickPlayedRef.current = true;
          soundEngine.playTick(true);
        }

        if (next >= 1.0) {
          if (tempoMode === 'practice') {
            ringProgressRef.current = 0;
            sweetTickPlayedRef.current = false;
            setRingProgress(0);
          } else {
            ringProgressRef.current = 1.0;
            setRingProgress(1.0);
            commitStepOutcome(null, true);
            return;
          }
        } else {
          ringProgressRef.current = next;
          setRingProgress(next);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, currentStepIndex, currentStep, tempoMode, commitStepOutcome]);

  useEffect(() => {
    if (phase !== 'active') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        const idx = Number(e.key) - 1;
        if (choices[idx]) {
          e.preventDefault();
          soundEngine.unlockAudio();
          commitStepOutcome(choices[idx], false);
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        triggerKihap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, choices, commitStepOutcome, triggerKihap]);

  const startPerformance = () => {
    soundEngine.unlockAudio();
    soundEngine.playBukDrum(1.1);
    soundEngine.speakKorean('준비, 시작');
    setRunSeed((n) => n + 1);
    setDeductions([]);
    setStepStatuses({});
    onStepStatusUpdate({});
    setPerfectTimings(0);
    setGoodTimings(0);
    setCorrectSteps(0);
    setKihapsHit(0);
    setStreak(0);
    setMaxStreak(0);
    setKihapArmed(false);
    setLastFeedback({ text: ui.fbStart, tone: 'gold' });
    onStepIndexChange(0);
    setPhase('active');
  };

  const inSweetSpot = ringProgress >= 0.54 && ringProgress <= 0.92;
  const ringRadius = 42 - ringProgress * 19;
  const targetRingColor = inSweetSpot
    ? '#F0B93A'
    : ringProgress > 0.92
    ? '#E63946'
    : '#1E6BFF';

  return (
    <div className="space-y-3.5">
      {/* Live Official WT 10.00 Broadcast Strip */}
      <div className="hud-card rounded-2xl p-3.5 border border-white/10">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-center">
          <div className="rounded-xl bg-[#0A0E17] border border-white/10 px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-[#4C8DFF] font-bold">
              {ui.accuracyLabel}
            </div>
            <div className="font-score text-lg font-extrabold text-[#F5F2EB]">
              {liveBreakdown.accuracy.toFixed(2)}
              <span className="text-[11px] text-[#A9B2C3] font-normal">/4.00</span>
            </div>
          </div>

          <div className="rounded-xl bg-[#0A0E17] border border-white/10 px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-[#F0B93A] font-bold">
              {ui.presentationLabel}
            </div>
            <div className="font-score text-lg font-extrabold text-[#F5F2EB]">
              {liveBreakdown.presentation.subtotal.toFixed(2)}
              <span className="text-[11px] text-[#A9B2C3] font-normal">/6.00</span>
            </div>
          </div>

          <div className="rounded-xl bg-gradient-to-br from-[#1E6BFF]/20 to-[#F0B93A]/15 border border-[#F0B93A]/45 px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-[#F0B93A] font-bold">
              {ui.liveScoreLabel}
            </div>
            <div className="font-score text-xl font-black text-[#F5F2EB]">
              {liveBreakdown.total.toFixed(2)}
              <span className="text-[11px] text-[#A9B2C3] font-normal">/10</span>
            </div>
          </div>

          <div className="rounded-xl bg-[#0A0E17] border border-white/10 px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-[#22C58B] font-bold">
              {ui.streakLabel}
            </div>
            <div className="font-score text-lg font-extrabold text-[#F5F2EB] flex items-center gap-1">
              <Zap className="w-4 h-4 text-[#F0B93A]" />
              <span>{streak}x</span>
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#0A0E17] border border-white/10 px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-[#E63946] font-bold">
              {ui.deductionsLabel}
            </div>
            <div className="font-score text-sm font-bold text-[#F5F2EB] flex items-center gap-2 mt-0.5">
              <span className="text-[#F0B93A]">-{liveBreakdown.minorCount}×0.1</span>
              <span className="text-[#E63946]">-{liveBreakdown.majorCount}×0.3</span>
            </div>
          </div>
        </div>
      </div>

      {/* READY BRIEFING vs ACTIVE EXECUTION */}
      {phase === 'ready' || phase === 'finished' ? (
        <div className="hud-card rounded-2xl p-5 border border-[#F0B93A]/30 bg-gradient-to-br from-[#1E6BFF]/10 via-[#111722] to-[#F0B93A]/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F0B93A]">
                {ui.execSubtitle}
              </div>
              <h3 className="text-xl font-bold text-[#F5F2EB] flex items-center gap-2 flex-wrap">
                <span>
                  {ui.execTitlePrefix} {getFormName(form, locale)}
                </span>
                <KoreanTerm hangul={form.nameKo} size="sm" variant="pill" />
              </h3>
              <p className="text-xs text-[#A9B2C3] max-w-2xl leading-relaxed">
                {ui.execDesc} ({ui.kihapPrefix}: #{form.kihapSteps.join(', #')})
              </p>
            </div>

            <button
              type="button"
              onClick={startPerformance}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#F0B93A] to-[#FFD466] hover:brightness-110 text-[#090C12] font-extrabold text-sm shadow-[0_0_28px_-4px_rgba(240,185,58,0.65)] transition-all cursor-pointer shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{phase === 'finished' ? ui.retryBtn : ui.beginBtn}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/30 border border-white/10">
              <button
                type="button"
                onClick={() => setTempoMode('tournament')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  tempoMode === 'tournament'
                    ? 'bg-[#1E6BFF] text-white'
                    : 'text-[#A9B2C3] hover:text-white'
                }`}
              >
                <Gauge className="w-3.5 h-3.5" />
                <span>{ui.tempoTournament}</span>
              </button>
              <button
                type="button"
                onClick={() => setTempoMode('practice')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  tempoMode === 'practice'
                    ? 'bg-[#22C58B] text-[#090C12]'
                    : 'text-[#A9B2C3] hover:text-white'
                }`}
              >
                {ui.tempoPractice}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCueHints((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                showCueHints
                  ? 'bg-white/[0.06] border-white/15 text-[#F5F2EB]'
                  : 'bg-[#F0B93A]/15 border-[#F0B93A]/50 text-[#F0B93A]'
              }`}
            >
              {showCueHints ? ui.hintsOn : ui.hintsBlind}
            </button>
          </div>
        </div>
      ) : (
        currentStep && (
          <div className="hud-card rounded-2xl p-4 border border-[#1E6BFF]/35 space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center">
              {/* Rhythm & Tempo Pulse Ring */}
              <div className="md:col-span-3 flex items-center gap-3 bg-[#0A0E17] rounded-xl p-3 border border-white/10">
                <div className="relative w-20 h-20 shrink-0">
                  <svg viewBox="0 0 96 96" className="w-full h-full">
                    <circle
                      cx="48"
                      cy="48"
                      r="42"
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="3"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r="27"
                      fill="rgba(240,185,58,0.07)"
                      stroke="#F0B93A"
                      strokeWidth={inSweetSpot ? 3.5 : 2}
                      strokeDasharray={inSweetSpot ? undefined : '4 3'}
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r={Math.max(18, ringRadius)}
                      fill="none"
                      stroke={targetRingColor}
                      strokeWidth="3.5"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="font-score text-sm font-black text-[#F5F2EB]">
                      #{currentStep.stepNumber}
                    </span>
                    <span
                      className={`text-[8px] font-bold uppercase tracking-wider ${
                        inSweetSpot ? 'text-[#F0B93A]' : 'text-[#A9B2C3]'
                      }`}
                    >
                      {inSweetSpot ? 'KIME!' : getTempoLabel(currentStep.tempo, locale)}
                    </span>
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-[#A9B2C3] font-bold">
                    {ui.tempoPulse}
                  </div>
                  <div className="text-xs font-bold text-[#F5F2EB] mt-0.5">
                    {inSweetSpot
                      ? ui.windowNow
                      : ringProgress < 0.54
                      ? ui.windowPrep
                      : ui.windowLate}
                  </div>
                  <div className="text-[10px] text-[#A9B2C3] mt-0.5 font-score">
                    {ui.stepOf} {currentStepIndex + 1}/{form.steps.length}
                  </div>
                </div>
              </div>

              {/* Center Prompt */}
              <div className="md:col-span-6 rounded-xl bg-[#0A0E17] p-3.5 border border-white/10 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#F0B93A]">
                    <Compass className="w-3.5 h-3.5" />
                    <span>{getHeadingLabel(currentStep.directionDeg, locale)}</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        soundEngine.speakKorean(`${currentStep.stanceKo} ${currentStep.techniqueKo}`)
                      }
                      className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-[#93C5FD] cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={startPerformance}
                      className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-[#A9B2C3] hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {showCueHints ? (
                  <div className="space-y-1">
                    <div className="text-xs text-[#A9B2C3]">
                      {ui.targetZoneWord}:{' '}
                      <strong className="text-[#F5F2EB]">
                        {getTargetZoneMeta(currentStep.targetZone, locale).label}
                      </strong>{' '}
                      · {ui.limbWord}:{' '}
                      <strong className="text-[#F5F2EB]">
                        {getLimbLabel(currentStep.handOrFoot, locale)}
                      </strong>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap text-xs">
                      <span className="text-[#A9B2C3] font-semibold">{ui.cueLabel}:</span>
                      <KoreanTerm hangul={currentStep.stanceKo} size="xs" variant="badge" />
                      <span className="text-[#A9B2C3]">→</span>
                      <KoreanTerm hangul={currentStep.techniqueKo} size="xs" variant="badge" />
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-xs font-bold text-[#F0B93A] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{ui.blindActive}</span>
                    </div>
                    <div className="text-xs text-[#A9B2C3] mt-0.5">
                      #{currentStep.stepNumber} · {getTargetZoneMeta(currentStep.targetZone, locale).label} · {ui.blindPrompt}
                    </div>
                  </div>
                )}

                {lastFeedback && (
                  <div
                    className={`text-[11px] font-semibold flex items-center gap-1.5 pt-1 ${
                      lastFeedback.tone === 'gold'
                        ? 'text-[#F0B93A]'
                        : lastFeedback.tone === 'emerald'
                        ? 'text-[#22C58B]'
                        : lastFeedback.tone === 'crimson'
                        ? 'text-[#FF6B77]'
                        : 'text-[#93C5FD]'
                    }`}
                  >
                    {lastFeedback.tone === 'crimson' ? (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">{lastFeedback.text}</span>
                  </div>
                )}
              </div>

              {/* Kihap Shout Button */}
              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={triggerKihap}
                  className={`w-full h-full min-h-[82px] rounded-xl border-2 px-3 py-2.5 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    currentStep.isKihap
                      ? kihapArmed
                        ? 'bg-[#22C58B]/20 border-[#22C58B] text-[#6EE7B7]'
                        : 'bg-gradient-to-br from-[#F0B93A]/25 to-[#E63946]/25 border-[#F0B93A] text-[#F0B93A] animate-kihap-pulse'
                      : 'bg-white/[0.03] border-white/10 text-[#A9B2C3]/60 hover:text-[#A9B2C3]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-korean text-base font-extrabold">
                    <Flame className="w-4 h-4" />
                    <span>{kihapArmed ? `기합! ${ui.kihapReady}` : '기합! KIHAP'}</span>
                  </div>
                  <span className="font-score text-[10px] tracking-wider opacity-85">
                    {currentStep.isKihap
                      ? kihapArmed
                        ? ui.kihapNowPick
                        : ui.kihapArmPrompt
                      : ui.kihapSilent}
                  </span>
                </button>
              </div>
            </div>

            {/* 4-Card Execution Deck */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {choices.map((choice, idx) => {
                const stanceLabel =
                  locale === 'zh'
                    ? choice.stanceZh || choice.stanceEn
                    : locale === 'ko'
                    ? choice.stanceKo
                    : choice.stanceEn;
                const techLabel =
                  locale === 'zh'
                    ? choice.techniqueZh || choice.techniqueEn
                    : locale === 'ko'
                    ? choice.techniqueKo
                    : choice.techniqueEn;
                return (
                  <div
                    key={choice.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      soundEngine.unlockAudio();
                      commitStepOutcome(choice, false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        soundEngine.unlockAudio();
                        commitStepOutcome(choice, false);
                      }
                    }}
                    className="group text-left rounded-xl p-3 bg-[#0D1320] hover:bg-[#162136] border border-white/12 hover:border-[#F0B93A]/65 transition-all duration-150 cursor-pointer relative overflow-hidden active:scale-[0.98]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <kbd className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#1E6BFF]/20 group-hover:bg-[#F0B93A] text-[#93C5FD] group-hover:text-[#090C12] font-score text-xs font-extrabold transition-colors">
                        {idx + 1}
                      </kbd>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          choice.targetZone === 'high'
                            ? 'bg-[#E63946]/20 text-[#FF858E]'
                            : choice.targetZone === 'low'
                            ? 'bg-[#F0B93A]/20 text-[#FDE08B]'
                            : 'bg-[#1E6BFF]/20 text-[#93C5FD]'
                        }`}
                      >
                        {getTargetZoneMeta(choice.targetZone, locale).label}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-[#4C8DFF] truncate">
                      {stanceLabel}
                    </div>
                    <div className="text-sm font-bold text-[#F5F2EB] mt-0.5 truncate group-hover:text-[#F0B93A] transition-colors">
                      {techLabel}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1 flex-wrap">
                      <KoreanTerm hangul={choice.techniqueKo} size="xs" variant="inline" />
                      <span className="text-[10px] text-[#A9B2C3] truncate">{choice.techniqueRoman}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {deductions.length > 0 && (
              <div className="flex items-center gap-2 text-[11px] text-[#A9B2C3] bg-black/25 rounded-lg px-3 py-1.5 border border-white/5 overflow-x-auto">
                <ShieldAlert className="w-3.5 h-3.5 text-[#E63946] shrink-0" />
                <span className="shrink-0 font-semibold text-[#F5F2EB]">{ui.recentDeductions}</span>
                {deductions.slice(-3).map((d, i) => (
                  <span
                    key={i}
                    className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-score ${
                      d.type === 'major'
                        ? 'bg-[#E63946]/15 text-[#FCA5A5]'
                        : 'bg-[#F0B93A]/15 text-[#FDE08B]'
                    }`}
                  >
                    #{d.stepNumber} -{d.amount.toFixed(1)}
                  </span>
                ))}
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};

export default ExecutionGamePanel;
