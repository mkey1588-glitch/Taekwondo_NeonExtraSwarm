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
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import { KoreanTerm } from '../common/KoreanTerm';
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

function cleanHangulCue(raw: string): string {
  return raw.replace(/\s*\([^)]*\)/g, '').trim() || raw;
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
  const { locale, pick, pickList } = useI18n();
  const [phase, setPhase] = useState<ExamPhase>('briefing');
  const [questionIdx, setQuestionIdx] = useState<number>(0);
  const [selectedOptIdx, setSelectedOptIdx] = useState<number | null>(null);
  const [oralSecondsLeft, setOralSecondsLeft] = useState<number>(ORAL_TIMER_SEC);
  const [results, setResults] = useState<ExamItemResult[]>([]);
  const [sequencePicked, setSequencePicked] = useState<number[]>([]);
  const [sequenceSubmitted, setSequenceSubmitted] = useState<boolean>(false);
  const [sequenceWasCorrect, setSequenceWasCorrect] = useState<boolean>(false);
  const [passTriggered, setPassTriggered] = useState<boolean>(false);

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

  const beltDisplayName = pick({
    zh: targetBelt.shortNameZh ?? targetBelt.chineseName ?? targetBelt.englishName,
    en: `${targetBelt.shortName} (${targetBelt.englishName})`,
    ko: targetBelt.koreanName,
  });

  const examTitle = pick({
    zh: exam.titleZh,
    en: exam.title,
    ko: exam.koreanTitle,
  });

  const poomsaeDisplayName = requiredPoomsae
    ? pick({
        zh: requiredPoomsae.nameZh,
        en: requiredPoomsae.nameEn,
        ko: requiredPoomsae.nameKo,
      })
    : exam.requiredPoomsaeId;

  // Stage 1 Questions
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
        .slice(0, 3);
      const optionObjects = deterministicShuffle(
        [t, ...distractors],
        targetBelt.order + i + 11
      );
      extras.push({
        id: `auto-theory-${exam.id}-${i}`,
        stage: 'theory',
        prompt: `What is the official English name of the Kukkiwon technique "${t.romanization}"?`,
        promptZh: `国技院韩语技术“${t.hangul} (${t.romanization})”对应的中文标准名称是什么？`,
        promptKo: `국기원 기술 "${t.hangul} (${t.romanization})"의 영문 공식 명칭은 무엇입니까?`,
        koreanCue: t.hangul,
        options: optionObjects.map((x) => x.english),
        optionsZh: optionObjects.map((x) => x.chinese || x.english),
        optionsKo: optionObjects.map((x) => x.english),
        correctIndex: optionObjects.findIndex((x) => x.id === t.id),
        explanation: `${t.hangul} (${t.romanization}) translates to ${t.english}. ${t.description}`,
        explanationZh: `${t.hangul} (${t.romanization}) 即“${t.chinese || t.english}”。${t.descriptionZh || t.description}`,
        explanationKo: `${t.hangul} (${t.romanization})는 ${t.english}입니다. ${t.descriptionKo || t.description}`,
      });
    }
    return [...base, ...extras];
  }, [exam, techniques, targetBelt.order]);

  // Stage 2A: Real 4-step Kukkiwon Sequence Ordering Challenge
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
        promptZh: `国技院官方品势《${requiredPoomsae.nameZh || requiredPoomsae.nameEn}》共有多少动作，发声气合(Kihap)位于第几动？`,
        promptKo: `국기원 공인 품새 ${requiredPoomsae.nameKo}의 총 동작 수와 기합 위치는 무엇입니까?`,
        koreanCue: requiredPoomsae.nameKo,
        options: [
          `${requiredPoomsae.movementCount} movements — Kihap on step ${kihapLabel}`,
          `${requiredPoomsae.movementCount + 2} movements — Kihap on step 10`,
          `${Math.max(12, requiredPoomsae.movementCount - 2)} movements — No Kihap`,
          `${requiredPoomsae.movementCount + 4} movements — Kihap on step 1`,
        ],
        optionsZh: [
          `共 ${requiredPoomsae.movementCount} 动 — 第 ${kihapLabel} 动发声气合`,
          `共 ${requiredPoomsae.movementCount + 2} 动 — 第 10 动发声气合`,
          `共 ${Math.max(12, requiredPoomsae.movementCount - 2)} 动 — 全程无气合`,
          `共 ${requiredPoomsae.movementCount + 4} 动 — 第 1 动发声气合`,
        ],
        optionsKo: [
          `총 ${requiredPoomsae.movementCount}동작 — ${kihapLabel}번 동작 기합`,
          `총 ${requiredPoomsae.movementCount + 2}동작 — 10번 동작 기합`,
          `총 ${Math.max(12, requiredPoomsae.movementCount - 2)}동작 — 기합 없음`,
          `총 ${requiredPoomsae.movementCount + 4}동작 — 1번 동작 기합`,
        ],
        correctIndex: 0,
        explanation: `${requiredPoomsae.nameEn} consists of exactly ${requiredPoomsae.movementCount} Kukkiwon movements with Kihap on step ${kihapLabel}.`,
        explanationZh: `《${requiredPoomsae.nameZh || requiredPoomsae.nameEn}》标准共 ${requiredPoomsae.movementCount} 动，气合点位于第 ${kihapLabel} 动。`,
        explanationKo: `${requiredPoomsae.nameKo}는 총 ${requiredPoomsae.movementCount}동작이며 기합은 ${kihapLabel}번 동작입니다.`,
      },
    ];
  }, [exam, requiredPoomsae]);

  // Stage 3: Kyorugi Tactical Questions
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
      promptZh: `[WT ${scenario.wtArticle}] ${scenario.situationZh || scenario.situation} — ${scenario.questionZh || scenario.question}`,
      promptKo: `[WT ${scenario.wtArticle}] ${scenario.situationKo || scenario.situation} — ${scenario.questionKo || scenario.question}`,
      options: scenario.options.map((o) => o.label),
      optionsZh: scenario.options.map((o) => o.labelZh || o.label),
      optionsKo: scenario.options.map((o) => o.labelKo || o.label),
      correctIndex,
      explanation: scenario.explanation,
      explanationZh: scenario.explanationZh,
      explanationKo: scenario.explanationKo,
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

  const getQPrompt = useCallback(
    (q: SimsaQuestion) =>
      pick({ zh: q.promptZh, en: q.prompt, ko: q.promptKo }),
    [pick]
  );

  const getQOptions = useCallback(
    (q: SimsaQuestion) =>
      pickList({ zh: q.optionsZh, en: q.options, ko: q.optionsKo }),
    [pickList]
  );

  const getQExplanation = useCallback(
    (q: SimsaQuestion) =>
      pick({ zh: q.explanationZh, en: q.explanation, ko: q.explanationKo }),
    [pick]
  );

  const formatStepTech = (step: PoomsaeStep) =>
    pick({ zh: step.techniqueZh, en: step.techniqueEn, ko: step.techniqueKo });
  const formatStepStance = (step: PoomsaeStep) =>
    pick({ zh: step.stanceZh, en: step.stanceEn, ko: step.stanceKo });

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
          prompt: getQPrompt(currentQuestion),
          correct: false,
          explanation: `${pick({ zh: '作答超时。', en: 'Time expired. ', ko: '시간 초과. ' })}${getQExplanation(currentQuestion)}`,
        },
      ]);
    }
  }, [
    phase,
    oralSecondsLeft,
    selectedOptIdx,
    currentQuestion,
    getQPrompt,
    getQExplanation,
    pick,
  ]);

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
        prompt: getQPrompt(currentQuestion),
        correct: isCorrect,
        explanation: getQExplanation(currentQuestion),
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
        prompt: pick({
          zh: `《${poomsaeDisplayName}》前 4 动标准演练顺序校验`,
          en: `${poomsaeDisplayName} Opening 4-Step Sequence Order Verification`,
          ko: `${poomsaeDisplayName} 첫 4동작 순서 검증`,
        }),
        correct: isExact,
        explanation: `${pick({
          zh: '正确国技院顺序：',
          en: 'Correct Kukkiwon sequence: ',
          ko: '정확한 국기원 순서: ',
        })}${sequenceSteps
          .map(
            (s) =>
              `#${s.stepNumber} ${formatStepStance(s)} + ${formatStepTech(s)}`
          )
          .join(' → ')}`,
      },
    ]);
  };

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

  useEffect(() => {
    if (phase === 'verdict' && stageStats.passed && !passTriggered) {
      setPassTriggered(true);
      onPass(stageStats.finalPct);
    }
  }, [phase, stageStats.passed, stageStats.finalPct, passTriggered, onPass]);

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
    hangul: string;
    role: string;
    icon: React.ReactNode;
  }[] = [
    {
      num: 1,
      hangul: '좌심',
      role: pick({
        zh: '第一关：国技院理论口试',
        en: 'Stage 1: Kukkiwon Oral',
        ko: '1단계: 국기원 이론 구술',
      }),
      icon: <ShieldCheck className="h-4 w-4" />,
    },
    {
      num: 2,
      hangul: '주심',
      role: pick({
        zh: '第二关：品势顺序与要点',
        en: 'Stage 2: Poomsae Order',
        ko: '2단계: 품새 순서 검증',
      }),
      icon: <Compass className="h-4 w-4" />,
    },
    {
      num: 3,
      hangul: '우심',
      role: pick({
        zh: '第三关：WT 奥运实战判罚',
        en: 'Stage 3: WT Kyorugi',
        ko: '3단계: WT 겨루기 판정',
      }),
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
            <div className="flex flex-wrap items-center gap-2">
              <KoreanTerm hangul="국기원 심사위원회" size="xs" />
              <KoreanTerm hangul={exam.koreanTitle} size="xs" variant="badge" />
            </div>
            <h3 className="mt-1.5 font-display-regal text-xl font-black text-hanji sm:text-2xl">
              {examTitle}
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
              {pick({ zh: '退出考场', en: 'Exit Board', ko: '심사장 나가기' })}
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
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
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
                    <KoreanTerm hangul={j.hangul} size="xs" variant="inline" />
                    <p className="text-[11px] text-hanji-muted">{j.role}</p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 font-score text-[10px] font-black uppercase tracking-wider ${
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
                    ? pick({ zh: '考核中', en: 'LIVE', ko: '심사 중' })
                    : st === 'pass'
                      ? pick({ zh: '合格 PASS', en: '합격 PASS', ko: '합격' })
                      : st === 'fail'
                        ? pick({ zh: '未通过', en: '불합격', ko: '불합격' })
                        : pick({ zh: '候审', en: 'WAIT', ko: '대기' })}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* PHASE 0: CEREMONIAL BRIEFING */}
      {phase === 'briefing' && (
        <div className="hud-card rounded-2xl p-4 sm:p-8">
          <div className="grid items-center gap-6 sm:gap-8 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold-bright">
                  <Gavel className="h-3.5 w-3.5" />
                  {pick({
                    zh: '考前礼仪与考核说明',
                    en: 'Examination Briefing',
                    ko: '심사 개시 안내',
                  })}
                </span>
                <KoreanTerm hangul="차렷, 경례" romanization="Charyeot · Kyeong-rye" size="xs" />
              </div>

              <h4 className="font-display-regal text-2xl font-bold text-hanji sm:text-3xl">
                {pick({
                  zh: `晋级目标：${beltDisplayName}`,
                  en: `Promote to ${beltDisplayName}`,
                  ko: `승급 목표: ${beltDisplayName}`,
                })}
              </h4>
              <p className="text-sm leading-relaxed text-hanji-muted">
                {pick({
                  zh: `您将在三位国技院评审官面前依次完成三大阶段考核。综合得分达到 ${exam.passingPercent}% 及以上即授予正式带位、奖励 +${exam.xpReward} XP，并颁发国技院风格电子证书！`,
                  en: `Face three Kukkiwon Examiners across three consecutive stages. Score ${exam.passingPercent}% or higher to earn your belt promotion, +${exam.xpReward} XP, and signed digital rank certificate!`,
                  ko: `3명의 국기원 심사위원 앞에서 3단계 평가를 통과(합격 기준 ${exam.passingPercent}% 이상)하면 공식 승급, +${exam.xpReward} XP 및 디지털 합격증이 발급됩니다.`,
                })}
              </p>

              <div className="space-y-2.5 pt-2">
                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-dojang-deep/80 p-3.5">
                  <span className="font-score text-xs font-black text-gold">01</span>
                  <div className="text-xs">
                    <p className="font-bold text-hanji">
                      {pick({
                        zh: `国技院技术与韩语术语口试（${theoryQuestions.length} 道限时题）`,
                        en: `Kukkiwon Technical & Korean Terminology Oral (${theoryQuestions.length} Timed Questions)`,
                        ko: `국기원 기술 및 한국어 용어 구술 (${theoryQuestions.length}문항)`,
                      })}
                    </p>
                    <p className="text-hanji-muted">
                      {pick({
                        zh: '每题限时 30 秒，考核动作要领与韩语口令准确度。',
                        en: '30 seconds per question — demonstrate accurate technique & Hangul mastery.',
                        ko: '문항당 30초 제한 — 기술 원리 및 용어 숙지도를 평가합니다.',
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-dojang-deep/80 p-3.5">
                  <span className="font-score text-xs font-black text-chung-bright">02</span>
                  <div className="text-xs">
                    <p className="font-bold text-hanji">
                      {pick({
                        zh: `品势动作顺序校验（${poomsaeDisplayName}）`,
                        en: `Poomsae Sequence Verification (${poomsaeDisplayName})`,
                        ko: `품새 동작 순서 검증 (${poomsaeDisplayName})`,
                      })}
                    </p>
                    <p className="text-hanji-muted">
                      {pick({
                        zh: '还原品势开篇 4 动真实顺序并回答国技院技术要点。',
                        en: 'Order actual Kukkiwon steps + answer official judge checkpoints.',
                        ko: '공인 품새 동작 순서를 올바르게 배열하고 핵심 포인트를 답하세요.',
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-dojang-deep/80 p-3.5">
                  <span className="font-score text-xs font-black text-hong-bright">03</span>
                  <div className="text-xs">
                    <p className="font-bold text-hanji">
                      {pick({
                        zh: `WT 奥运实战规则与战术裁决（${kyorugiQuestions.length} 道情景题）`,
                        en: `WT Olympic Kyorugi Rules & Tactical Judgment (${kyorugiQuestions.length} Scenarios)`,
                        ko: `WT 올림픽 겨루기 규칙 및 전술 판정 (${kyorugiQuestions.length}문항)`,
                      })}
                    </p>
                    <p className="text-hanji-muted">
                      {pick({
                        zh: '精准判断电子护具得分、Gam-jeom 犯规、12 分差胜与平局裁决。',
                        en: 'Make crisp center-referee rulings on scoring, Gam-jeom, PTG, and tiebreakers.',
                        ko: '득점, 감점, 12점 점수차승, 동점 판정 등 실전 심판 규정을 판단합니다.',
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-gold/25 bg-dojang-deep/90 p-5 text-center">
                <BeltVisual
                  belt={targetBelt}
                  variant="knotted"
                  className="mx-auto max-w-[290px]"
                />
                <div className="mt-2 flex justify-center">
                  <KoreanTerm
                    hangul={targetBelt.koreanName}
                    romanization={targetBelt.romanizedName}
                    size="sm"
                  />
                </div>
                <p className="mt-1 text-xs text-hanji-muted">{beltDisplayName}</p>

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
                          <strong>
                            {pick({
                              zh: '3D 品势馆实演认证生效 (+10% 加分)！',
                              en: 'Poomsae Arena Credit Active (+10% Bonus)!',
                              ko: '3D 품새 아레나 가산점(+10%) 적용!',
                            })}
                          </strong>{' '}
                          ({poomsaeRecord?.bestScore.toFixed(2)}/10.00)
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          {pick({
                            zh: `在 3D 品势馆演练《${poomsaeDisplayName}》达 ${exam.minPoomsaeScore.toFixed(2)} 分可享 +10% 加分`,
                            en: `Score ≥ ${exam.minPoomsaeScore.toFixed(2)} on ${poomsaeDisplayName} in 3D Arena for +10% bonus.`,
                            ko: `3D 품새 아레나 ${poomsaeDisplayName} ${exam.minPoomsaeScore.toFixed(2)}점 이상 달성 시 +10% 가산`,
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() => onTrainPoomsae(requiredPoomsae.id)}
                          className="shrink-0 rounded-lg border border-chung/40 bg-chung/15 px-2.5 py-1 text-[11px] font-bold text-chung-bright hover:bg-chung/25"
                        >
                          {pick({ zh: '去练', en: 'Practice', ko: '수련' })}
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
                {pick({
                  zh: '敬礼并开始三审官考核',
                  en: 'Bow & Begin Simsa Exam',
                  ko: '경례 후 승급 심사 개시',
                })}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2A: INTERACTIVE POOMSAE STEP-ORDER VERIFICATION */}
      {phase === 'stage2-sequence' && requiredPoomsae && (
        <div className="hud-card rounded-2xl p-4 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-chung-bright">
                {pick({
                  zh: '第二关 · 主审官品势实操顺序检验',
                  en: 'Stage 2 · Chief Poomsae Judge Practical Verification',
                  ko: '2단계 · 주심 품새 동작 순서 실기 검증',
                })}
              </span>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h4 className="font-display-regal text-xl font-bold text-hanji sm:text-2xl">
                  {pick({
                    zh: `按顺序排列《${poomsaeDisplayName}》前 4 动`,
                    en: `Arrange Opening 4 Kukkiwon Steps of ${poomsaeDisplayName}`,
                    ko: `${poomsaeDisplayName} 초반 4동작을 순서대로 배열하세요`,
                  })}
                </h4>
                <KoreanTerm hangul={requiredPoomsae.nameKo} size="xs" />
              </div>
              <p className="mt-1 text-xs text-hanji-muted">
                {pick({
                  zh: '按第 1 动 → 第 4 动准确执行顺序依次点击下方打乱的动作卡片。',
                  en: 'Click the scrambled movement cards below in their exact Kukkiwon execution order (Move 1 → Move 4).',
                  ko: '아래 섞인 동작 카드를 1동작 → 4동작 정확한 순서대로 클릭하세요.',
                })}
              </p>
            </div>
            {hasArenaMasteryBonus && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-jade/45 bg-jade/15 px-3 py-1 text-xs font-bold text-jade">
                <Award className="h-3.5 w-3.5" />
                {pick({ zh: '品势实演 +10% 已激活', en: 'Arena Bonus +10%', ko: '실기 가산점 +10%' })}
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
                    {pick({
                      zh: `第 ${slotIdx + 1} 动`,
                      en: `Move #${slotIdx + 1}`,
                      ko: `${slotIdx + 1}동작`,
                    })}
                  </p>
                  {pickedStep ? (
                    <div className="mt-1">
                      <p className="text-xs font-bold text-hanji">
                        {formatStepTech(pickedStep)}
                      </p>
                      <p className="text-[11px] text-hanji-muted">
                        {formatStepStance(pickedStep)}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-hanji-muted/60">
                      {pick({ zh: '请选择卡片…', en: 'Select card…', ko: '카드 선택…' })}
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
                <div
                  key={step.stepNumber}
                  onClick={() => handleSequenceTileClick(step.stepNumber)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSequenceTileClick(step.stepNumber);
                    }
                  }}
                  role="button"
                  tabIndex={sequenceSubmitted ? -1 : 0}
                  className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 text-left transition ${
                    isPicked
                      ? 'border-gold bg-gold/15'
                      : 'border-white/10 bg-dojang-deep/85 hover:border-chung/50 hover:bg-dojang-elevated'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-hanji">
                        {formatStepTech(step)}
                      </span>
                      <KoreanTerm
                        hangul={step.techniqueKo}
                        size="xs"
                        variant="inline"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-hanji-muted">
                      <span>
                        {pick({ zh: '步型：', en: 'Stance: ', ko: '서기: ' })}
                        <strong className="text-hanji">{formatStepStance(step)}</strong>
                      </span>
                      <KoreanTerm hangul={step.stanceKo} size="xs" variant="inline" />
                      <span className="font-score">· {step.directionDeg}°</span>
                    </div>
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
                </div>
              );
            })}
          </div>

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
                  ? pick({
                      zh: '演练顺序 100% 准确！主审官判定合格。',
                      en: 'Exact Kukkiwon Sequence Verified! Chief Judge approves.',
                      ko: '정확한 국기원 품새 순서가 검증되었습니다!',
                    })
                  : pick({
                      zh: '顺序有误 — 请核对国技院标准开篇顺序：',
                      en: 'Sequence mismatch — review the exact Kukkiwon opening order:',
                      ko: '순서가 일치하지 않습니다 — 정확한 국기원 순서를 확인하세요:',
                    })}
              </p>
              <p className="mt-1 text-xs text-hanji/90">
                {sequenceSteps
                  .map(
                    (s) =>
                      `#${s.stepNumber} ${formatStepStance(s)} + ${formatStepTech(s)}`
                  )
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
                  {pick({ zh: '清空重选', en: 'Clear Selection', ko: '선택 초기화' })}
                </button>
                <button
                  type="button"
                  disabled={sequencePicked.length !== sequenceSteps.length}
                  onClick={handleSubmitSequence}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold to-[#E2A523] px-6 py-3 text-xs font-black uppercase tracking-wider text-obsidian transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {pick({
                    zh: '提交主审官核验顺序',
                    en: 'Verify Sequence with Chief Judge',
                    ko: '주심에게 순서 검증 제출',
                  })}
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
                  {pick({
                    zh: '继续品势要点考核',
                    en: 'Continue to Technical Checkpoints',
                    ko: '품새 핵심 포인트 평가로 이동',
                  })}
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
          <div className="hud-card rounded-2xl p-4 sm:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
                  {phase === 'stage1-theory'
                    ? pick({
                        zh: '第一关 · 国技院技术与韩语口试',
                        en: 'Stage 1 · Kukkiwon Technical & Terminology Oral',
                        ko: '1단계 · 국기원 기술 및 용어 구술',
                      })
                    : phase === 'stage2-poomsae'
                      ? pick({
                          zh: '第二关 · 品势技术要点问答',
                          en: 'Stage 2 · Poomsae Technical Checkpoints',
                          ko: '2단계 · 품새 핵심 포인트 평가',
                        })
                      : pick({
                          zh: '第三关 · WT 奥运竞技规则裁决',
                          en: 'Stage 3 · WT Olympic Kyorugi Tactical Judgment',
                          ko: '3단계 · WT 올림픽 겨루기 판정',
                        })}
                </span>
                <p className="mt-0.5 font-score text-xs text-hanji-muted">
                  {pick({
                    zh: `第 ${questionIdx + 1} / ${activeQuestionList.length} 题`,
                    en: `Question ${questionIdx + 1} of ${activeQuestionList.length}`,
                    ko: `${questionIdx + 1} / ${activeQuestionList.length} 문항`,
                  })}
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
                    {matchedScenario.wtArticle} ·{' '}
                    {pick({
                      zh: matchedScenario.visualCue.actionLabelZh,
                      en: matchedScenario.visualCue.actionLabel,
                      ko: matchedScenario.visualCue.actionLabelKo,
                    })}
                  </span>
                </div>
              )}

            {/* Question Prompt + Clickable KoreanTerm Cue */}
            <div className="rounded-xl border border-white/10 bg-dojang-deep/85 p-5">
              {currentQuestion.koreanCue && (
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <KoreanTerm
                    hangul={cleanHangulCue(currentQuestion.koreanCue)}
                    label={currentQuestion.koreanCue}
                    size="md"
                    variant="pill"
                  />
                </div>
              )}
              <h4 className="text-base font-bold leading-relaxed text-hanji sm:text-lg">
                {getQPrompt(currentQuestion)}
              </h4>
            </div>

            {/* Options */}
            <div className="mt-5 grid gap-3">
              {getQOptions(currentQuestion).map((opt, idx) => {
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
                    className={`flex min-h-[48px] items-center gap-3.5 rounded-xl border p-3.5 sm:p-4 text-left transition cursor-pointer ${style}`}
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
                        <span className="text-jade">
                          {pick({
                            zh: '回答准确 — 评审官判定通过',
                            en: 'Correct — Judge Approves',
                            ko: '정답 — 심사위원 승인',
                          })}
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 text-hong-bright" />
                        <span className="text-hong-bright">
                          {selectedOptIdx === -1
                            ? pick({
                                zh: '作答超时 — 评审官扣分',
                                en: 'Time Expired — Judge Deducted',
                                ko: '시간 초과 — 감점 처리',
                              })
                            : pick({
                                zh: '判断偏差 — 官方技术解析',
                                en: 'Incorrect — Official Technical Ruling',
                                ko: '오답 — 공식 기술 해설',
                              })}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-hanji/90">
                    {getQExplanation(currentQuestion)}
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
                        ? pick({ zh: '下一题', en: 'Next Question', ko: '다음 문항' })
                        : phase === 'stage3-kyorugi'
                          ? pick({
                              zh: '听取三审官最终合议结果',
                              en: 'Receive 3-Judge Board Verdict',
                              ko: '3인 심사위원 최종 판정 확인',
                            })
                          : pick({
                              zh: '进入下一考核阶段',
                              en: 'Advance to Next Stage',
                              ko: '다음 단계로 이동',
                            })}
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
                  {pick({
                    zh: '合格 · 国技院三审官一致批准晋级',
                    en: '합격 · Simsa Board Approved Promotion',
                    ko: '합격 · 국기원 심사위원회 승급 승인',
                  })}
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4" />
                  {pick({
                    zh: '未达标 · 请继续夯实道馆基本功',
                    en: '불합격 · Further Dojang Training Required',
                    ko: '불합격 · 추가 도장 수련이 필요합니다',
                  })}
                </>
              )}
            </div>

            <h3 className="font-display-regal text-3xl font-black text-hanji sm:text-4xl">
              {pick({
                zh: `最终考核成绩：${stageStats.finalPct}%`,
                en: `Final Evaluation: ${stageStats.finalPct}%`,
                ko: `최종 심사 점수: ${stageStats.finalPct}%`,
              })}
            </h3>
            <p className="mt-1 text-xs text-hanji-muted">
              {locale === 'zh'
                ? `考场得分 ${stageStats.rawPct}%${stageStats.bonusPct > 0 ? ` + ${stageStats.bonusPct}% 3D品势实演认证加分` : ''}（合格线：${exam.passingPercent}%）`
                : locale === 'ko'
                  ? `평가 점수 ${stageStats.rawPct}%${stageStats.bonusPct > 0 ? ` + ${stageStats.bonusPct}% 품새 실기 가산` : ''} (합격 기준: ${exam.passingPercent}%)`
                  : `Board Score ${stageStats.rawPct}%${stageStats.bonusPct > 0 ? ` + ${stageStats.bonusPct}% Poomsae Arena Mastery Bonus` : ''} (Required: ${exam.passingPercent}%)`}
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              {
                label: pick({
                  zh: '第一关 · 理论口试',
                  en: 'Stage 1 · Technical Oral',
                  ko: '1단계 · 이론 구술',
                }),
                stat: stageStats.s1,
              },
              {
                label: pick({
                  zh: '第二关 · 品势顺序',
                  en: 'Stage 2 · Poomsae Verification',
                  ko: '2단계 · 품새 검증',
                }),
                stat: stageStats.s2,
              },
              {
                label: pick({
                  zh: '第三关 · 实战判罚',
                  en: 'Stage 3 · WT Kyorugi Rules',
                  ko: '3단계 · WT 겨루기',
                }),
                stat: stageStats.s3,
              },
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

          {results.some((r) => !r.correct) && (
            <div className="mt-6 rounded-xl border border-white/10 bg-dojang-deep/80 p-5">
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-gold">
                {pick({
                  zh: '评审官错题讲评与纠错笔记',
                  en: 'Examiner Corrections & Study Notes',
                  ko: '심사위원 오답 해설 및 보완 노트',
                })}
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

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {stageStats.passed ? (
              <button
                type="button"
                onClick={() => onPass(stageStats.finalPct)}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E2A523] px-6 py-3 text-sm font-black uppercase tracking-wider text-obsidian shadow-[0_10px_24px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110"
              >
                <Award className="h-4 w-4" />
                {pick({
                  zh: '开启授带典礼并领取电子证书',
                  en: 'Open Belt Ceremony & Certificate',
                  ko: '승급 수여식 및 합격증 열기',
                })}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartExam}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold to-[#E2A523] px-6 py-3 text-sm font-black uppercase tracking-wider text-obsidian transition hover:brightness-110"
              >
                <RotateCcw className="h-4 w-4" />
                {pick({
                  zh: '重新挑战本级考核',
                  en: 'Retake Simsa Exam',
                  ko: '승급 심사 재도전',
                })}
              </button>
            )}

            <button
              type="button"
              onClick={onExit}
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-hanji transition hover:border-gold/40"
            >
              {pick({
                zh: '返回 19 级带位梯队',
                en: 'Return to Belt Ladder',
                ko: '띠 승급 사다리로 복귀',
              })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SimsaExamRunner;
