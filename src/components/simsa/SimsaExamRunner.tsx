import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Gavel,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Swords,
  Timer,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  BeltRank,
  KyorugiScenario,
  PoomsaeForm,
  PoomsaeRecord,
  PoomsaeStep,
  SimsaExam,
  SimsaQuestion,
  TechniqueCodexEntry,
} from '../../types/taekwondo';
import { soundEngine } from '../../audio/soundEngine';
import { BeltVisual } from './BeltVisual';

export interface SimsaExamRunnerProps {
  exam: SimsaExam;
  targetBelt: BeltRank;
  requiredPoomsae?: PoomsaeForm;
  poomsaeRecord?: PoomsaeRecord;
  techniques: TechniqueCodexEntry[];
  refereeScenarios: KyorugiScenario[];
  onPass: (scorePercent: number) => void;
  onExit: () => void;
  onTrainPoomsae: (formId: string) => void;
}

type ExamPhase =
  | 'briefing'
  | 'stage1-theory'
  | 'stage2-sequence'
  | 'stage2-poomsae'
  | 'stage3-kyorugi'
  | 'verdict';

interface ExamItemResult {
  stage: 'theory' | 'poomsae' | 'kyorugi';
  prompt: string;
  correct: boolean;
  explanation: string;
}

const ORAL_TIMER_SEC = 30;

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const SimsaExamRunner: React.FC<SimsaExamRunnerProps> = ({
  exam,
  targetBelt,
  requiredPoomsae,
  poomsaeRecord,
  techniques,
  refereeScenarios,
  onPass,
  onExit,
  onTrainPoomsae,
}) => {
  const [phase, setPhase] = useState<ExamPhase>('briefing');
  const [questionIdx, setQuestionIdx] = useState<number>(0);
  const [selectedOptIdx, setSelectedOptIdx] = useState<number | null>(null);
  const [oralSecondsLeft, setOralSecondsLeft] = useState<number>(ORAL_TIMER_SEC);
  const [results, setResults] = useState<ExamItemResult[]>([]);
  const [sequencePicked, setSequencePicked] = useState<number[]>([]);
  const [sequenceSubmitted, setSequenceSubmitted] = useState<boolean>(false);
  const [sequenceWasCorrect, setSequenceWasCorrect] = useState<boolean>(false);
  const [passTriggered, setPassTriggered] = useState<boolean>(false);

  // Reset state if exam changes
  useEffect(() => {
    setPhase('briefing');
    setQuestionIdx(0);
    setSelectedOptIdx(null);
    setOralSecondsLeft(ORAL_TIMER_SEC);
    setResults([]);
    setSequencePicked([]);
    setSequenceSubmitted(false);
    setSequenceWasCorrect(false);
    setPassTriggered(false);
  }, [exam.id]);

  const hasArenaMasteryBonus =
    Boolean(poomsaeRecord) &&
    (poomsaeRecord?.bestScore ?? 0) >= Math.min(7.5, exam.minPoomsaeScore);

  // Stage 1 Questions: exam's theory questions, supplemented safely if fewer than 2
  const theoryQuestions = useMemo<SimsaQuestion[]>(() => {
    const base = exam.questions.filter((q) => q.stage === 'theory');
    if (base.length >= 2) return base;
    const extras: SimsaQuestion[] = [];
    const pool = techniques.slice(0, 12);
    for (let i = 0; i < Math.min(2 - base.length, pool.length); i++) {
      const t = pool[(targetBelt.order + i * 3) % pool.length];
      if (!t) continue;
      const distractors = techniques
        .filter((x) => x.id !== t.id)
        .slice(0, 3)
        .map((x) => x.english);
      const opts = deterministicShuffle([t.english, ...distractors], targetBelt.order + i + 11);
      extras.push({
        id: `auto-theory-${exam.id}-${i}`,
        stage: 'theory',
        prompt: `What is the official English name of the Kukkiwon technique "${t.romanization}"?`,
        koreanCue: t.hangul,
        options: opts,
        correctIndex: opts.indexOf(t.english),
        explanation: `${t.hangul} (${t.romanization}) translates to ${t.english}. ${t.description}`,
      });
    }
    return [...base, ...extras];
  }, [exam, techniques, targetBelt.order]);

  // Stage 2A: Real 4-step Kukkiwon Sequence Ordering Challenge from requiredPoomsae
  const sequenceSteps = useMemo<PoomsaeStep[]>(() => {
    if (!requiredPoomsae || requiredPoomsae.steps.length < 4) return [];
    return requiredPoomsae.steps.slice(0, 4);
  }, [requiredPoomsae]);

  const scrambledSequenceSteps = useMemo<PoomsaeStep[]>(() => {
    if (sequenceSteps.length < 4) return [];
    const shuffled = deterministicShuffle(
      sequenceSteps,
      targetBelt.order * 17 + 7
    );
    // Ensure not already in exact ascending order
    const alreadySorted = shuffled.every(
      (s, i) => s.stepNumber === sequenceSteps[i].stepNumber
    );
    if (alreadySorted && shuffled.length >= 2) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }
    return shuffled;
  }, [sequenceSteps, targetBelt.order]);

  // Stage 2B: Poomsae Technical Questions
  const poomsaeQuestions = useMemo<SimsaQuestion[]>(() => {
    const base = exam.questions.filter((q) => q.stage === 'poomsae');
    if (base.length >= 1) return base;
    if (!requiredPoomsae) return [];
    const kihapLabel = requiredPoomsae.kihapSteps.join(' & ');
    return [
      {
        id: `auto-poomsae-${exam.id}`,
        stage: 'poomsae',
        prompt: `How many official Kukkiwon movements are in ${requiredPoomsae.nameEn} (${requiredPoomsae.nameKo}), and where does the Kihap occur?`,
        koreanCue: requiredPoomsae.nameKo,
        options: [
          `${requiredPoomsae.movementCount} movements — Kihap on step ${kihapLabel}`,
          `${requiredPoomsae.movementCount + 2} movements — Kihap on step 10`,
          `${Math.max(12, requiredPoomsae.movementCount - 2)} movements — No Kihap`,
          `${requiredPoomsae.movementCount + 4} movements — Kihap on step 1`,
        ],
        correctIndex: 0,
        explanation: `${requiredPoomsae.nameEn} consists of exactly ${requiredPoomsae.movementCount} Kukkiwon movements with Kihap on step ${kihapLabel}.`,
      },
    ];
  }, [exam, requiredPoomsae]);

  // Stage 3: Kyorugi Tactical Questions + Live WT Scenario
  const kyorugiQuestions = useMemo<SimsaQuestion[]>(() => {
    const base = exam.questions.filter((q) => q.stage === 'kyorugi');
    if (base.length >= 2) return base;
    const scenario =
      refereeScenarios[targetBelt.order % Math.max(1, refereeScenarios.length)];
    if (!scenario) return base;
    const correctIndex = Math.max(
      0,
      scenario.options.findIndex((o) => o.id === scenario.correctOptionId)
    );
    const converted: SimsaQuestion = {
      id: `scenario-${scenario.id}`,
      stage: 'kyorugi',
      prompt: `[WT ${scenario.wtArticle}] ${scenario.situation} — ${scenario.question}`,
      options: scenario.options.map((o) => o.label),
      correctIndex,
      explanation: scenario.explanation,
    };
    return [...base, converted];
  }, [exam, refereeScenarios, targetBelt.order]);

  const matchedScenario = useMemo<KyorugiScenario | undefined>(() => {
    if (refereeScenarios.length === 0) return undefined;
    return refereeScenarios[targetBelt.order % refereeScenarios.length];
  }, [refereeScenarios, targetBelt.order]);

  const activeQuestionList =
    phase === 'stage1-theory'
      ? theoryQuestions
      : phase === 'stage2-poomsae'
        ? poomsaeQuestions
        : phase === 'stage3-kyorugi'
          ? kyorugiQuestions
          : [];

  const currentQuestion = activeQuestionList[questionIdx];

  // Oral Stage 1 Countdown Timer
  useEffect(() => {
    if (phase !== 'stage1-theory' || selectedOptIdx !== null || !currentQuestion) {
      return;
    }
    const timer = window.setInterval(() => {
      setOralSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        if (prev <= 6) {
          soundEngine.playTick(prev <= 3);
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, selectedOptIdx, currentQuestion]);

  // Auto-timeout handling for Stage 1 oral question
  useEffect(() => {
    if (
      phase === 'stage1-theory' &&
      oralSecondsLeft === 0 &&
      selectedOptIdx === null &&
      currentQuestion
    ) {
      setSelectedOptIdx(-1);
      soundEngine.playGamJeom();
      setResults((prev) => [
        ...prev,
        {
          stage: 'theory',
          prompt: currentQuestion.prompt,
          correct: false,
          explanation: `Time expired. ${currentQuestion.explanation}`,
        },
      ]);
    }
  }, [phase, oralSecondsLeft, selectedOptIdx, currentQuestion]);

  const handleStartExam = () => {
    soundEngine.unlockAudio();
    soundEngine.playClapper();
    soundEngine.playBukDrum(0.85);
    setResults([]);
    setQuestionIdx(0);
    setSelectedOptIdx(null);
    setOralSecondsLeft(ORAL_TIMER_SEC);
    setSequencePicked([]);
    setSequenceSubmitted(false);
    setPassTriggered(false);
    setPhase('stage1-theory');
  };

  const handleSelectOption = (idx: number) => {
    if (selectedOptIdx !== null || !currentQuestion) return;
    soundEngine.unlockAudio();
    setSelectedOptIdx(idx);
    const isCorrect = idx === currentQuestion.correctIndex;
    if (isCorrect) {
      soundEngine.playSuccess();
    } else {
      soundEngine.playGamJeom();
    }
    setResults((prev) => [
      ...prev,
      {
        stage: currentQuestion.stage,
        prompt: currentQuestion.prompt,
        correct: isCorrect,
        explanation: currentQuestion.explanation,
      },
    ]);
  };

  const advanceQuestionOrStage = useCallback(() => {
    soundEngine.playUiClick();
    if (questionIdx + 1 < activeQuestionList.length) {
      setQuestionIdx((q) => q + 1);
      setSelectedOptIdx(null);
      setOralSecondsLeft(ORAL_TIMER_SEC);
      return;
    }

    // Move to next stage with ceremonial clapper
    soundEngine.playClapper();
    setQuestionIdx(0);
    setSelectedOptIdx(null);
    setOralSecondsLeft(ORAL_TIMER_SEC);

    if (phase === 'stage1-theory') {
      if (sequenceSteps.length >= 4) {
        setPhase('stage2-sequence');
      } else if (poomsaeQuestions.length > 0) {
        setPhase('stage2-poomsae');
      } else {
        setPhase('stage3-kyorugi');
      }
    } else if (phase === 'stage2-poomsae') {
      setPhase('stage3-kyorugi');
    } else if (phase === 'stage3-kyorugi') {
      soundEngine.playBukDrum(1.1);
      setPhase('verdict');
    }
  }, [
    questionIdx,
    activeQuestionList.length,
    phase,
    sequenceSteps.length,
    poomsaeQuestions.length,
  ]);

  const handleSequenceTileClick = (stepNumber: number) => {
    if (sequenceSubmitted) return;
    soundEngine.playUiClick();
    setSequencePicked((prev) => {
      if (prev.includes(stepNumber)) {
        return prev.filter((n) => n !== stepNumber);
      }
      if (prev.length >= sequenceSteps.length) return prev;
      return [...prev, stepNumber];
    });
  };

  const handleSubmitSequence = () => {
    if (sequenceSubmitted || sequencePicked.length !== sequenceSteps.length) {
      return;
    }
    const isExact = sequenceSteps.every(
      (step, idx) => sequencePicked[idx] === step.stepNumber
    );
    setSequenceSubmitted(true);
    setSequenceWasCorrect(isExact);
    if (isExact) {
      soundEngine.playKihap();
    } else {
      soundEngine.playGamJeom();
    }
    setResults((prev) => [
      ...prev,
      {
        stage: 'poomsae',
        prompt: `${requiredPoomsae?.nameEn ?? 'Poomsae'} Opening 4-Step Sequence Order Verification`,
        correct: isExact,
        explanation: `Correct Kukkiwon sequence: ${sequenceSteps
          .map((s) => `#${s.stepNumber} ${s.stanceEn} + ${s.techniqueEn}`)
          .join(' → ')}.`,
      },
    ]);
  };

  // Compute Judge & Total Scores
  const stageStats = useMemo(() => {
    const calc = (stage: 'theory' | 'poomsae' | 'kyorugi') => {
      const items = results.filter((r) => r.stage === stage);
      const correct = items.filter((r) => r.correct).length;
      const total = items.length;
      const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
      return { correct, total, pct };
    };
    const s1 = calc('theory');
    const s2 = calc('poomsae');
    const s3 = calc('kyorugi');
    const totalCorrect = s1.correct + s2.correct + s3.correct;
    const totalItems = Math.max(1, s1.total + s2.total + s3.total);
    const rawPct = Math.round((totalCorrect / totalItems) * 100);
    const bonusPct = hasArenaMasteryBonus ? 10 : 0;
    const finalPct = Math.min(100, rawPct + bonusPct);
    const passed = finalPct >= exam.passingPercent;

    return { s1, s2, s3, rawPct, bonusPct, finalPct, passed };
  }, [results, hasArenaMasteryBonus, exam.passingPercent]);

  // Trigger parent onPass once when verdict is reached and passed
  useEffect(() => {
    if (phase === 'verdict' && stageStats.passed && !passTriggered) {
      setPassTriggered(true);
      onPass(stageStats.finalPct);
    }
  }, [phase, stageStats.passed, stageStats.finalPct, passTriggered, onPass]);

  // Helper to get Judge lantern status
  const getJudgeStatus = (
    judgeNum: 1 | 2 | 3
  ): 'waiting' | 'active' | 'pass' | 'fail' => {
    if (phase === 'briefing') return 'waiting';
    if (judgeNum === 1) {
      if (phase === 'stage1-theory') return 'active';
      return stageStats.s1.pct >= 50 ? 'pass' : 'fail';
    }
    if (judgeNum === 2) {
      if (phase === 'stage1-theory') return 'waiting';
      if (phase === 'stage2-sequence' || phase === 'stage2-poomsae')
        return 'active';
      const effectiveS2 = Math.min(
        100,
        stageStats.s2.pct + (hasArenaMasteryBonus ? 25 : 0)
      );
      return effectiveS2 >= 50 ? 'pass' : 'fail';
    }
    if (phase !== 'stage3-kyorugi' && phase !== 'verdict') return 'waiting';
    if (phase === 'stage3-kyorugi') return 'active';
    return stageStats.s3.pct >= 50 ? 'pass' : 'fail';
  };

  const judges: {
    num: 1 | 2 | 3;
    title: string;
    ko: string;
    role: string;
    icon: React.ReactNode;
  }[] = [
    {
      num: 1,
      title: 'Left Examiner',
      ko: '좌심 · 이론 구술',
      role: 'Stage 1: Kukkiwon Oral',
      icon: <ShieldCheck className="h-4 w-4" />,
    },
    {
      num: 2,
      title: 'Chief Examiner',
      ko: '주심 · 품새 심사',
      role: 'Stage 2: Poomsae Order',
      icon: <Compass className="h-4 w-4" />,
    },
    {
      num: 3,
      title: 'Right Examiner',
      ko: '우심 · 겨루기 판정',
      role: 'Stage 3: WT Kyorugi',
      icon: <Swords className="h-4 w-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* TOP SOLEMN 3-JUDGE PROMOTION BOARD HEADER */}
      <div className="hud-card relative overflow-hidden rounded-2xl p-5 sm:p-6">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-korean text-xs font-bold tracking-[0.2em] text-gold">
              국기원 심사위원회 · {exam.koreanTitle}
            </p>
            <h3 className="mt-0.5 font-display-regal text-xl font-black text-hanji sm:text-2xl">
              {exam.title}
            </h3>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden w-32 sm:block">
              <BeltVisual belt={targetBelt} variant="compact" />
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onExit();
              }}
              className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-hanji-muted transition hover:border-white/25 hover:text-hanji"
            >
              Exit Board
            </button>
          </div>
        </div>

        {/* 3-Judge Indicator Lights */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {judges.map((j) => {
            const st = getJudgeStatus(j.num);
            return (
              <div
                key={j.num}
                className={`flex items-center justify-between rounded-xl border p-3.5 transition ${
                  st === 'active'
                    ? 'border-gold bg-gold/10 shadow-[0_0_20px_-8px_rgba(240,185,58,0.5)]'
                    : st === 'pass'
                      ? 'border-jade/45 bg-jade/10'
                      : st === 'fail'
                        ? 'border-hong/45 bg-hong/10'
                        : 'border-white/10 bg-dojang-deep/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                      st === 'active'
                        ? 'border-gold bg-gold/20 text-gold-bright'
                        : st === 'pass'
                          ? 'border-jade bg-jade/20 text-jade'
                          : st === 'fail'
                            ? 'border-hong bg-hong/20 text-hong-bright'
                            : 'border-white/10 bg-white/5 text-hanji-muted'
                    }`}
                  >
                    {j.icon}
                  </div>
                  <div>
                    <p className="font-korean text-xs font-bold text-hanji">
                      {j.ko}
                    </p>
                    <p className="text-[11px] text-hanji-muted">{j.role}</p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-2.5 py-0.5 font-score text-[10px] font-black uppercase tracking-wider ${
                    st === 'active'
                      ? 'bg-gold/25 text-gold-bright'
                      : st === 'pass'
                        ? 'bg-jade/25 text-jade'
                        : st === 'fail'
                          ? 'bg-hong/25 text-hong-bright'
                          : 'bg-white/5 text-hanji-muted'
                  }`}
                >
                  {st === 'active'
                    ? 'LIVE'
                    : st === 'pass'
                      ? '합격 PASS'
                      : st === 'fail'
                        ? '불합격'
                        : 'WAIT'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* PHASE 0: CEREMONIAL BRIEFING */}
      {phase === 'briefing' && (
        <div className="hud-card rounded-2xl p-6 sm:p-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold-bright">
                <Gavel className="h-3.5 w-3.5" />
                Charyeot · Kyeong-rye · Examination Briefing
              </span>
              <h4 className="font-display-regal text-2xl font-bold text-hanji sm:text-3xl">
                Promote to {targetBelt.shortName} ({targetBelt.koreanName})
              </h4>
              <p className="text-sm leading-relaxed text-hanji-muted">
                You will face three Kukkiwon Examination Judges across three consecutive stages. Achieve an overall score of{' '}
                <strong className="text-gold-bright">{exam.passingPercent}% or higher</strong>{' '}
                to earn your official belt promotion,{' '}
                <strong className="text-jade">+{exam.xpReward} XP</strong>, and signed digital rank certificate!
              </p>

              <div className="space-y-2.5 pt-2">
                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-dojang-deep/80 p-3.5">
                  <span className="font-score text-xs font-black text-gold">01</span>
                  <div className="text-xs">
                    <p className="font-bold text-hanji">
                      Kukkiwon Technical &amp; Korean Terminology Oral ({theoryQuestions.length} Timed Questions)
                    </p>
                    <p className="text-hanji-muted">
                      30 seconds per question — demonstrate accurate technique &amp; Hangul mastery.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-dojang-deep/80 p-3.5">
                  <span className="font-score text-xs font-black text-chung-bright">02</span>
                  <div className="text-xs">
                    <p className="font-bold text-hanji">
                      Poomsae Sequence Verification ({requiredPoomsae?.nameEn ?? exam.requiredPoomsaeId})
                    </p>
                    <p className="text-hanji-muted">
                      Order actual Kukkiwon steps + answer official judge checkpoints.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-dojang-deep/80 p-3.5">
                  <span className="font-score text-xs font-black text-hong-bright">03</span>
                  <div className="text-xs">
                    <p className="font-bold text-hanji">
                      WT Olympic Kyorugi Rules &amp; Tactical Judgment ({kyorugiQuestions.length} Scenarios)
                    </p>
                    <p className="text-hanji-muted">
                      Make crisp center-referee rulings on scoring, Gam-jeom, PTG, and tiebreakers.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-gold/25 bg-dojang-deep/90 p-5 text-center">
                <BeltVisual belt={targetBelt} variant="knotted" className="mx-auto max-w-[290px]" />
                <p className="mt-2 font-korean text-base font-bold text-gold-bright">
                  {targetBelt.koreanName}
                </p>
                <p className="text-xs text-hanji-muted">{targetBelt.englishName}</p>

                {/* Poomsae Arena Practical Mastery Bonus Indicator */}
                {requiredPoomsae && (
                  <div
                    className={`mt-4 rounded-xl border p-3 text-left text-xs ${
                      hasArenaMasteryBonus
                        ? 'border-jade/45 bg-jade/15 text-jade'
                        : 'border-white/10 bg-white/[0.03] text-hanji-muted'
                    }`}
                  >
                    {hasArenaMasteryBonus ? (
                      <div className="flex items-start gap-2">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                          <strong>Poomsae Arena Credit Active (+10% Bonus)!</strong>{' '}
                          Verified score {poomsaeRecord?.bestScore.toFixed(2)}/10.00 on{' '}
                          {requiredPoomsae.nameEn}.
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          Score ≥ {exam.minPoomsaeScore.toFixed(2)} on{' '}
                          <strong className="text-hanji">{requiredPoomsae.nameEn}</strong>{' '}
                          in Poomsae Arena for +10% practical bonus.
                        </span>
                        <button
                          type="button"
                          onClick={() => onTrainPoomsae(requiredPoomsae.id)}
                          className="shrink-0 rounded-lg border border-chung/40 bg-chung/15 px-2.5 py-1 text-[11px] font-bold text-chung-bright hover:bg-chung/25"
                        >
                          Practice
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleStartExam}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E2A523] px-6 py-4 text-sm font-black uppercase tracking-wider text-obsidian shadow-[0_14px_30px_-8px_rgba(240,185,58,0.7)] transition hover:brightness-110 active:scale-[0.99]"
              >
                <Play className="h-4 w-4 fill-current" />
                Bow &amp; Begin Simsa Exam
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2A: INTERACTIVE POOMSAE STEP-ORDER VERIFICATION */}
      {phase === 'stage2-sequence' && requiredPoomsae && (
        <div className="hud-card rounded-2xl p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-chung-bright">
                Stage 2 · Chief Poomsae Judge Practical Verification
              </span>
              <h4 className="mt-1 font-display-regal text-xl font-bold text-hanji sm:text-2xl">
                Arrange Opening 4 Kukkiwon Steps of {requiredPoomsae.nameEn} ({requiredPoomsae.nameKo})
              </h4>
              <p className="mt-1 text-xs text-hanji-muted">
                Click the scrambled movement cards below in their exact Kukkiwon execution order (Move 1 → Move 4).
              </p>
            </div>
            {hasArenaMasteryBonus && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-jade/45 bg-jade/15 px-3 py-1 text-xs font-bold text-jade">
                <Award className="h-3.5 w-3.5" />
                Arena Bonus +10% Verified
              </span>
            )}
          </div>

          {/* Selected Sequence Slots */}
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {sequenceSteps.map((expectedStep, slotIdx) => {
              const pickedStepNum = sequencePicked[slotIdx];
              const pickedStep = sequenceSteps.find(
                (s) => s.stepNumber === pickedStepNum
              );
              const isSlotRight =
                sequenceSubmitted && pickedStepNum === expectedStep.stepNumber;
              const isSlotWrong =
                sequenceSubmitted && pickedStepNum !== expectedStep.stepNumber;

              return (
                <div
                  key={slotIdx}
                  className={`rounded-xl border p-3.5 transition ${
                    isSlotRight
                      ? 'border-jade bg-jade/15'
                      : isSlotWrong
                        ? 'border-hong bg-hong/15'
                        : pickedStep
                          ? 'border-gold/50 bg-gold/10'
                          : 'border-dashed border-white/20 bg-dojang-deep/60'
                  }`}
                >
                  <p className="font-score text-[11px] font-bold uppercase text-gold">
                    Move #{slotIdx + 1}
                  </p>
                  {pickedStep ? (
                    <div className="mt-1">
                      <p className="text-xs font-bold text-hanji">
                        {pickedStep.techniqueEn}
                      </p>
                      <p className="font-korean text-[11px] text-hanji-muted">
                        {pickedStep.stanceKo} · {pickedStep.stanceEn}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-hanji-muted/60">
                      Select card…
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Scrambled Clickable Kukkiwon Step Cards */}
          <div className="grid gap-3 sm:grid-cols-2">
            {scrambledSequenceSteps.map((step) => {
              const orderIndex = sequencePicked.indexOf(step.stepNumber);
              const isPicked = orderIndex !== -1;

              return (
                <button
                  key={step.stepNumber}
                  type="button"
                  disabled={sequenceSubmitted}
                  onClick={() => handleSequenceTileClick(step.stepNumber)}
                  className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition ${
                    isPicked
                      ? 'border-gold bg-gold/15'
                      : 'border-white/10 bg-dojang-deep/85 hover:border-chung/50 hover:bg-dojang-elevated'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-korean text-sm font-bold text-hanji">
                        {step.techniqueKo}
                      </span>
                      <span className="text-xs font-semibold text-gold">
                        {step.techniqueEn}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-hanji-muted">
                      Stance: <strong className="text-hanji">{step.stanceEn}</strong> ({step.stanceKo}) · Dir {step.directionDeg}°
                    </p>
                  </div>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-score text-xs font-black ${
                      isPicked
                        ? 'bg-gold text-obsidian'
                        : 'border border-white/15 bg-white/5 text-hanji-muted'
                    }`}
                  >
                    {isPicked ? `#${orderIndex + 1}` : '+'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sequence Feedback & Submit / Next CTA */}
          {sequenceSubmitted && (
            <div
              className={`mt-5 rounded-xl border p-4 text-sm ${
                sequenceWasCorrect
                  ? 'border-jade/45 bg-jade/15 text-jade'
                  : 'border-hong/45 bg-hong/15 text-hong-bright'
              }`}
            >
              <p className="font-bold">
                {sequenceWasCorrect
                  ? 'Exact Kukkiwon Sequence Verified! Chief Judge approves.'
                  : 'Sequence mismatch — review the exact Kukkiwon opening order:'}
              </p>
              <p className="mt-1 text-xs text-hanji/90">
                {sequenceSteps
                  .map((s) => `#${s.stepNumber} ${s.stanceEn} + ${s.techniqueEn}`)
                  .join(' → ')}
              </p>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            {!sequenceSubmitted ? (
              <>
                <button
                  type="button"
                  onClick={() => setSequencePicked([])}
                  disabled={sequencePicked.length === 0}
                  className="text-xs font-semibold text-hanji-muted hover:text-hanji disabled:opacity-40"
                >
                  Clear Selection
                </button>
                <button
                  type="button"
                  disabled={sequencePicked.length !== sequenceSteps.length}
                  onClick={handleSubmitSequence}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold to-[#E2A523] px-6 py-3 text-xs font-black uppercase tracking-wider text-obsidian transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Verify Sequence with Chief Judge
                </button>
              </>
            ) : (
              <div className="ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClapper();
                    setQuestionIdx(0);
                    setSelectedOptIdx(null);
                    setPhase(
                      poomsaeQuestions.length > 0
                        ? 'stage2-poomsae'
                        : 'stage3-kyorugi'
                    );
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-chung px-6 py-3 text-xs font-black uppercase tracking-wider text-white transition hover:bg-chung-bright"
                >
                  Continue to Technical Checkpoints
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STAGES 1, 2B, & 3: MULTIPLE-CHOICE EXAM QUESTIONS */}
      {(phase === 'stage1-theory' ||
        phase === 'stage2-poomsae' ||
        phase === 'stage3-kyorugi') &&
        currentQuestion && (
          <div className="hud-card rounded-2xl p-6 sm:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
                  {phase === 'stage1-theory'
                    ? 'Stage 1 · Kukkiwon Technical & Terminology Oral'
                    : phase === 'stage2-poomsae'
                      ? 'Stage 2 · Poomsae Technical Checkpoints'
                      : 'Stage 3 · WT Olympic Kyorugi Tactical Judgment'}
                </span>
                <p className="mt-0.5 font-score text-xs text-hanji-muted">
                  Question {questionIdx + 1} of {activeQuestionList.length}
                </p>
              </div>

              {phase === 'stage1-theory' && (
                <div
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-score text-sm font-black ${
                    oralSecondsLeft <= 7
                      ? 'animate-pulse border-hong bg-hong/15 text-hong-bright'
                      : 'border-white/10 bg-dojang-deep text-hanji'
                  }`}
                >
                  <Timer className="h-4 w-4 text-gold" />
                  <span>0:{oralSecondsLeft.toString().padStart(2, '0')}</span>
                </div>
              )}
            </div>

            {/* WT Broadcast Scoreboard context when displaying a live KyorugiScenario */}
            {phase === 'stage3-kyorugi' &&
              matchedScenario &&
              currentQuestion.id === `scenario-${matchedScenario.id}` && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-dojang-deep/90 px-4 py-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded bg-white/5 px-2 py-0.5 font-score font-bold text-hanji">
                      R{matchedScenario.round} · {matchedScenario.clock}
                    </span>
                    <span className="rounded bg-chung/20 px-2 py-0.5 font-score font-bold text-chung-bright">
                      CHUNG {matchedScenario.scoreBefore.chung} (GJ:
                      {matchedScenario.gamJeomBefore.chung})
                    </span>
                    <span className="text-hanji-muted">vs</span>
                    <span className="rounded bg-hong/20 px-2 py-0.5 font-score font-bold text-hong-bright">
                      HONG {matchedScenario.scoreBefore.hong} (GJ:
                      {matchedScenario.gamJeomBefore.hong})
                    </span>
                  </div>
                  <span className="font-score text-gold">
                    {matchedScenario.wtArticle} · {matchedScenario.visualCue.actionLabel}
                  </span>
                </div>
              )}

            {/* Question Prompt + Optional Hangul Voice Cue */}
            <div className="rounded-xl border border-white/10 bg-dojang-deep/85 p-5">
              {currentQuestion.koreanCue && (
                <div className="mb-3 flex flex-wrap items-center gap-3">
                  <span className="rounded-lg border border-gold/30 bg-gold/10 px-3 py-1 font-korean text-lg font-bold text-gold-bright">
                    {currentQuestion.koreanCue}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlockAudio();
                      const cleanHangul =
                        currentQuestion.koreanCue!
                          .replace(/\s*\([^)]*\)/g, '')
                          .trim() || currentQuestion.koreanCue!;
                      soundEngine.speakKorean(cleanHangul);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-chung/40 bg-chung/15 px-2.5 py-1 text-xs font-semibold text-chung-bright hover:bg-chung/25"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Listen
                  </button>
                </div>
              )}
              <h4 className="text-base font-bold leading-relaxed text-hanji sm:text-lg">
                {currentQuestion.prompt}
              </h4>
            </div>

            {/* Options */}
            <div className="mt-5 grid gap-3">
              {currentQuestion.options.map((opt, idx) => {
                const isCorrect = idx === currentQuestion.correctIndex;
                const isChosen = selectedOptIdx === idx;
                let style =
                  'border-white/10 bg-dojang-deep/80 hover:border-gold/45 hover:bg-dojang-elevated';

                if (selectedOptIdx !== null) {
                  if (isCorrect) {
                    style =
                      'border-jade bg-jade/15 text-white shadow-[0_0_20px_-6px_rgba(34,197,139,0.45)]';
                  } else if (isChosen && !isCorrect) {
                    style = 'border-hong bg-hong/15 text-hong-bright';
                  } else {
                    style = 'border-white/5 bg-dojang-deep/40 opacity-55';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selectedOptIdx !== null}
                    onClick={() => handleSelectOption(idx)}
                    className={`flex items-center gap-3.5 rounded-xl border p-4 text-left transition ${style}`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 font-score text-xs font-bold text-gold">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-sm font-semibold text-hanji">
                      {opt}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Judge Ruling Feedback */}
            {selectedOptIdx !== null && (
              <div className="mt-5 space-y-4">
                <div
                  className={`rounded-xl border p-4 text-sm ${
                    selectedOptIdx === currentQuestion.correctIndex
                      ? 'border-jade/45 bg-jade/10'
                      : 'border-hong/45 bg-hong/10'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {selectedOptIdx === currentQuestion.correctIndex ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-jade" />
                        <span className="text-jade">Correct — Judge Approves</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 text-hong-bright" />
                        <span className="text-hong-bright">
                          {selectedOptIdx === -1
                            ? 'Time Expired — Judge Deducted'
                            : 'Incorrect — Official Technical Ruling'}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-hanji/90">
                    {currentQuestion.explanation}
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={advanceQuestionOrStage}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold to-[#E2A523] px-6 py-3 text-xs font-black uppercase tracking-wider text-obsidian transition hover:brightness-110"
                  >
                    <span>
                      {questionIdx + 1 < activeQuestionList.length
                        ? 'Next Question'
                        : phase === 'stage3-kyorugi'
                          ? 'Receive 3-Judge Board Verdict'
                          : 'Advance to Next Stage'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

      {/* FINAL 3-JUDGE BOARD VERDICT */}
      {phase === 'verdict' && (
        <div className="hud-card rounded-2xl p-6 sm:p-8">
          <div className="text-center">
            <div
              className={`mx-auto mb-3 inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-black uppercase tracking-[0.2em] ${
                stageStats.passed
                  ? 'border-jade/50 bg-jade/15 text-jade'
                  : 'border-hong/50 bg-hong/15 text-hong-bright'
              }`}
            >
              {stageStats.passed ? (
                <>
                  <Award className="h-4 w-4" />
                  합격 · Simsa Board Approved Promotion
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4" />
                  불합격 · Further Dojang Training Required
                </>
              )}
            </div>

            <h3 className="font-display-regal text-3xl font-black text-hanji sm:text-4xl">
              Final Evaluation: {stageStats.finalPct}%
            </h3>
            <p className="mt-1 text-xs text-hanji-muted">
              Board Score {stageStats.rawPct}%
              {stageStats.bonusPct > 0
                ? ` + ${stageStats.bonusPct}% Poomsae Arena Practical Mastery Credit`
                : ''}{' '}
              (Required to pass: {exam.passingPercent}%)
            </p>
          </div>

          {/* Stage Breakdown Cards */}
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Stage 1 · Technical Oral', stat: stageStats.s1 },
              { label: 'Stage 2 · Poomsae Verification', stat: stageStats.s2 },
              { label: 'Stage 3 · WT Kyorugi Rules', stat: stageStats.s3 },
            ].map((s, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-white/10 bg-dojang-deep/85 p-4 text-center"
              >
                <p className="text-xs font-semibold text-hanji-muted">
                  {s.label}
                </p>
                <p className="mt-1 font-score text-2xl font-black text-hanji">
                  {s.stat.correct} / {s.stat.total}
                </p>
                <p
                  className={`mt-0.5 font-score text-xs font-bold ${
                    s.stat.pct >= 50 ? 'text-jade' : 'text-hong-bright'
                  }`}
                >
                  {s.stat.pct}%
                </p>
              </div>
            ))}
          </div>

          {/* Judge Notes on Missed Questions */}
          {results.some((r) => !r.correct) && (
            <div className="mt-6 rounded-xl border border-white/10 bg-dojang-deep/80 p-5">
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-gold">
                Examiner Corrections &amp; Study Notes
              </h4>
              <ul className="space-y-2.5 text-xs">
                {results
                  .filter((r) => !r.correct)
                  .map((r, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-hong/25 bg-hong/[0.05] p-3"
                    >
                      <p className="font-semibold text-hanji">{r.prompt}</p>
                      <p className="mt-1 text-hanji-muted">{r.explanation}</p>
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {/* Action Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {stageStats.passed ? (
              <button
                type="button"
                onClick={() => onPass(stageStats.finalPct)}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E2A523] px-6 py-3 text-sm font-black uppercase tracking-wider text-obsidian shadow-[0_10px_24px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110"
              >
                <Award className="h-4 w-4" />
                Open Belt Ceremony &amp; Certificate
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartExam}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold to-[#E2A523] px-6 py-3 text-sm font-black uppercase tracking-wider text-obsidian transition hover:brightness-110"
              >
                <RotateCcw className="h-4 w-4" />
                Retake Simsa Exam
              </button>
            )}

            <button
              type="button"
              onClick={onExit}
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-hanji transition hover:border-gold/40"
            >
              Return to Belt Ladder
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SimsaExamRunner;
