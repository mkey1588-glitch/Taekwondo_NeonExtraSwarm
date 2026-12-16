import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  RefereeCommand,
  TechniqueCodexEntry,
} from '../../types/taekwondo';
import { soundEngine } from '../../audio/soundEngine';

export type BlitzMode = 'hangul-en' | 'audio-tech' | 'referee-cmd';

export interface TerminologyBlitzProps {
  techniques: TechniqueCodexEntry[];
  refereeCommands: RefereeCommand[];
  bestScore: number;
  onComplete: (score: number, xpEarned: number) => void;
}

interface BlitzQuestion {
  id: string;
  promptPrimary: string;
  promptSecondary?: string;
  speakText: string;
  hint?: string;
  options: { id: string; label: string; sub?: string }[];
  correctId: string;
}

const BLITZ_DURATION_SEC = 60;

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getMultiplier(combo: number): number {
  if (combo >= 10) return 3;
  if (combo >= 6) return 2;
  if (combo >= 3) return 1.5;
  return 1;
}

export const TerminologyBlitz: React.FC<TerminologyBlitzProps> = ({
  techniques,
  refereeCommands,
  bestScore,
  onComplete,
}) => {
  const [mode, setMode] = useState<BlitzMode>('hangul-en');
  const [phase, setPhase] = useState<'ready' | 'playing' | 'finished'>('ready');
  const [timeLeft, setTimeLeft] = useState<number>(BLITZ_DURATION_SEC);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [answeredCount, setAnsweredCount] = useState<number>(0);
  const [currentQuestion, setCurrentQuestion] = useState<BlitzQuestion | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    selectedId: string;
    isCorrect: boolean;
    pointsDelta: number;
  } | null>(null);
  const [lastXpAwarded, setLastXpAwarded] = useState<number>(0);

  const lastQuestionIdRef = useRef<string | null>(null);
  const completedRef = useRef<boolean>(false);
  const nextTimerRef = useRef<number | null>(null);

  const buildQuestion = useCallback(
    (selectedMode: BlitzMode): BlitzQuestion | null => {
      if (selectedMode === 'referee-cmd') {
        if (refereeCommands.length < 4) return null;
        const pool = refereeCommands.filter(
          (c) => c.id !== lastQuestionIdRef.current
        );
        const target =
          pool[Math.floor(Math.random() * pool.length)] ?? refereeCommands[0];
        lastQuestionIdRef.current = target.id;
        const distractors = shuffleArray(
          refereeCommands.filter((c) => c.id !== target.id)
        ).slice(0, 3);
        const options = shuffleArray([target, ...distractors]).map((c) => ({
          id: c.id,
          label: c.english,
          sub: c.context,
        }));
        return {
          id: `${target.id}-${Date.now()}`,
          promptPrimary: target.hangul,
          promptSecondary: target.romanization,
          speakText: target.hangul,
          hint: 'WT Official Referee Call',
          options,
          correctId: target.id,
        };
      }

      if (techniques.length < 4) return null;
      const pool = techniques.filter((t) => t.id !== lastQuestionIdRef.current);
      const target =
        pool[Math.floor(Math.random() * pool.length)] ?? techniques[0];
      lastQuestionIdRef.current = target.id;

      // Prefer distractors in same category first for genuine educational challenge
      const sameCat = shuffleArray(
        techniques.filter(
          (t) => t.id !== target.id && t.category === target.category
        )
      );
      const otherCat = shuffleArray(
        techniques.filter(
          (t) => t.id !== target.id && t.category !== target.category
        )
      );
      const distractors = [...sameCat, ...otherCat].slice(0, 3);

      if (selectedMode === 'audio-tech') {
        const options = shuffleArray([target, ...distractors]).map((t) => ({
          id: t.id,
          label: t.english,
          sub: t.hangul,
        }));
        return {
          id: `${target.id}-${Date.now()}`,
          promptPrimary: target.romanization,
          promptSecondary: 'Listen & match the Kukkiwon technique',
          speakText: target.hangul,
          hint: `Category: ${target.category.toUpperCase()} · Zone: ${target.targetZone.toUpperCase()}`,
          options,
          correctId: target.id,
        };
      }

      // Default: Hangul -> English
      const options = shuffleArray([target, ...distractors]).map((t) => ({
        id: t.id,
        label: t.english,
        sub: t.romanization,
      }));
      return {
        id: `${target.id}-${Date.now()}`,
        promptPrimary: target.hangul,
        promptSecondary: undefined,
        speakText: target.hangul,
        hint: `Category: ${target.category.toUpperCase()}`,
        options,
        correctId: target.id,
      };
    },
    [techniques, refereeCommands]
  );

  const loadNextQuestion = useCallback(
    (selectedMode: BlitzMode) => {
      const next = buildQuestion(selectedMode);
      setCurrentQuestion(next);
      setFeedback(null);
      if (next && (selectedMode === 'audio-tech' || selectedMode === 'referee-cmd')) {
        soundEngine.speakKorean(next.speakText);
      }
    },
    [buildQuestion]
  );

  const startRound = (selectedMode: BlitzMode = mode) => {
    soundEngine.unlockAudio();
    soundEngine.playWhistle('short');
    if (nextTimerRef.current) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
    completedRef.current = false;
    lastQuestionIdRef.current = null;
    setMode(selectedMode);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setLastXpAwarded(0);
    setTimeLeft(BLITZ_DURATION_SEC);
    setPhase('playing');
    loadNextQuestion(selectedMode);
  };

  // Countdown timer
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        if (prev <= 11) {
          soundEngine.playTick(prev <= 4);
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  // End round trigger when timer hits 0
  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0 && !completedRef.current) {
      completedRef.current = true;
      if (nextTimerRef.current) {
        window.clearTimeout(nextTimerRef.current);
        nextTimerRef.current = null;
      }
      soundEngine.playWhistle('long');
      const xp = Math.max(20, Math.round(score / 12) + correctCount * 4);
      setLastXpAwarded(xp);
      setPhase('finished');
      onComplete(score, xp);
    }
  }, [phase, timeLeft, score, correctCount, onComplete]);

  // Cleanup pending timer on unmount
  useEffect(() => {
    return () => {
      if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
    };
  }, []);

  const handleAnswer = useCallback(
    (optionId: string) => {
      if (phase !== 'playing' || !currentQuestion || feedback) return;
      soundEngine.unlockAudio();
      const isCorrect = optionId === currentQuestion.correctId;
      setAnsweredCount((c) => c + 1);

      if (isCorrect) {
        const nextCombo = combo + 1;
        const mult = getMultiplier(nextCombo);
        const pts = Math.round(100 * mult);
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setCorrectCount((c) => c + 1);
        setScore((s) => s + pts);
        setFeedback({ selectedId: optionId, isCorrect: true, pointsDelta: pts });
        if (nextCombo >= 6) {
          soundEngine.playPssScore(4);
        } else {
          soundEngine.playPssScore(2);
        }
      } else {
        setCombo(0);
        setFeedback({ selectedId: optionId, isCorrect: false, pointsDelta: 0 });
        soundEngine.playError();
      }

      nextTimerRef.current = window.setTimeout(() => {
        loadNextQuestion(mode);
      }, isCorrect ? 360 : 780);
    },
    [phase, currentQuestion, feedback, combo, loadNextQuestion, mode]
  );

  // Keyboard shortcuts 1-4 while playing
  useEffect(() => {
    if (phase !== 'playing' || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        const opt = currentQuestion.options[idx];
        if (opt) handleAnswer(opt.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, currentQuestion, handleAnswer]);

  const accuracyPct = useMemo(() => {
    if (answeredCount === 0) return 100;
    return Math.round((correctCount / answeredCount) * 100);
  }, [answeredCount, correctCount]);

  const multiplier = getMultiplier(combo);
  const rankGrade =
    score >= 2200 ? 'S' : score >= 1400 ? 'A' : score >= 800 ? 'B' : 'C';

  const modeCards: {
    id: BlitzMode;
    title: string;
    ko: string;
    desc: string;
    accent: string;
  }[] = [
    {
      id: 'hangul-en',
      title: 'Hangul → English',
      ko: '한글 독해',
      desc: 'Read authentic Korean Hangul technique names and identify the Kukkiwon movement rapidly.',
      accent: '#1E6BFF',
    },
    {
      id: 'audio-tech',
      title: 'Audio & Romanization → Technique',
      ko: '청취 실전',
      desc: 'Hear live Korean speech synthesis + Romanization cues and lock in the matching technique.',
      accent: '#F0B93A',
    },
    {
      id: 'referee-cmd',
      title: 'WT Referee Command → Meaning',
      ko: '심판 구령',
      desc: 'Master official competition floor commands from Charyeot and Si-jak to Kal-yeo and Seung.',
      accent: '#E63946',
    },
  ];

  return (
    <div className="hud-card relative overflow-hidden rounded-2xl p-6 sm:p-8">
      <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1" />

      {/* READY / MODE SELECT SCREEN */}
      {phase === 'ready' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-gold">
                <Zap className="h-4 w-4" />
                <span>60-Second Rapid Korean Drill · 용어 블리츠</span>
              </div>
              <h3 className="mt-1 font-display-regal text-2xl font-bold text-hanji sm:text-3xl">
                Terminology Blitz Arena
              </h3>
              <p className="mt-1 max-w-2xl text-sm text-hanji-muted">
                Chain consecutive correct answers to trigger up to a{' '}
                <strong className="text-gold-bright">3.0× Kihap Streak Multiplier</strong>, earn Dojang XP, and lock authentic Korean terminology into muscle memory.
              </p>
            </div>
            <div className="rounded-xl border border-gold/30 bg-gold/10 px-4 py-2.5 text-right">
              <p className="text-[11px] uppercase tracking-wider text-gold">
                Personal Best
              </p>
              <p className="font-score text-2xl font-black text-gold-bright">
                {bestScore.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {modeCards.map((card) => {
              const selected = mode === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setMode(card.id);
                  }}
                  className={`rounded-xl border p-5 text-left transition ${
                    selected
                      ? 'border-gold bg-gold/10 shadow-[0_0_24px_-8px_rgba(240,185,58,0.45)]'
                      : 'border-white/10 bg-dojang-deep/80 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="rounded-full px-2.5 py-0.5 font-korean text-xs font-bold"
                      style={{
                        backgroundColor: `${card.accent}22`,
                        color: card.accent,
                      }}
                    >
                      {card.ko}
                    </span>
                    {selected && (
                      <CheckCircle2 className="h-4 w-4 text-gold-bright" />
                    )}
                  </div>
                  <h4 className="mt-3 text-base font-bold text-hanji">
                    {card.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-hanji-muted">
                    {card.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-dojang-deep/80 p-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-hanji-muted">
              <span className="inline-flex items-center gap-1.5">
                <Timer className="h-4 w-4 text-chung-bright" />
                60 Seconds
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-gold" />
                Up to 3× Combo Multiplier
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-jade" />
                Keys 1–4 Supported
              </span>
            </div>
            <button
              type="button"
              onClick={() => startRound(mode)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E2A523] px-6 py-3 text-sm font-black uppercase tracking-wider text-obsidian shadow-[0_12px_28px_-8px_rgba(240,185,58,0.7)] transition hover:brightness-110 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              Si-jak! Start 60s Blitz
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE GAMEPLAY SCREEN */}
      {phase === 'playing' && currentQuestion && (
        <div className="space-y-6">
          {/* Broadcast Live HUD */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-dojang-deep/90 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-hanji-muted">
                Clock
              </p>
              <p
                className={`mt-0.5 font-score text-2xl font-black ${
                  timeLeft <= 10 ? 'animate-pulse text-hong-bright' : 'text-hanji'
                }`}
              >
                0:{timeLeft.toString().padStart(2, '0')}
              </p>
            </div>
            <div className="rounded-xl border border-gold/25 bg-gold/[0.06] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-gold">
                Score
              </p>
              <p className="mt-0.5 font-score text-2xl font-black text-gold-bright">
                {score.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-dojang-deep/90 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-hanji-muted">
                Combo Streak
              </p>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="font-score text-2xl font-black text-chung-bright">
                  {combo}×
                </span>
                <span className="rounded bg-gold/20 px-1.5 py-0.5 font-score text-xs font-bold text-gold-bright">
                  {multiplier.toFixed(1)}× PTS
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-dojang-deep/90 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-hanji-muted">
                Accuracy
              </p>
              <p className="mt-0.5 font-score text-2xl font-black text-jade">
                {accuracyPct}%
              </p>
            </div>
          </div>

          {/* Smooth Timer Bar */}
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full transition-all duration-1000 ease-linear ${
                timeLeft <= 10
                  ? 'bg-gradient-to-r from-hong to-hong-bright'
                  : 'bg-gradient-to-r from-chung via-gold to-jade'
              }`}
              style={{ width: `${(timeLeft / BLITZ_DURATION_SEC) * 100}%` }}
            />
          </div>

          {/* Prompt Card */}
          <div className="relative flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-b from-dojang-elevated/80 to-dojang-deep/95 px-6 py-8 text-center">
            {currentQuestion.hint && (
              <span className="mb-3 rounded-full border border-white/10 bg-white/5 px-3 py-1 font-score text-[11px] uppercase tracking-widest text-hanji-muted">
                {currentQuestion.hint}
              </span>
            )}

            <h4 className="font-korean text-4xl font-black tracking-tight text-hanji sm:text-5xl">
              {currentQuestion.promptPrimary}
            </h4>

            {currentQuestion.promptSecondary && (
              <p className="mt-2 font-display-regal text-lg font-semibold text-gold">
                {currentQuestion.promptSecondary}
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.unlockAudio();
                soundEngine.speakKorean(currentQuestion.speakText);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-chung/40 bg-chung/15 px-3 py-1.5 text-xs font-semibold text-chung-bright transition hover:bg-chung/25"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Hear Korean Pronunciation
            </button>

            {feedback && (
              <div
                className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold ${
                  feedback.isCorrect
                    ? 'bg-jade/20 text-jade'
                    : 'bg-hong/20 text-hong-bright'
                }`}
              >
                {feedback.isCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    +{feedback.pointsDelta} PTS!
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" />
                    Combo Broken — Watch Correct Highlight!
                  </>
                )}
              </div>
            )}
          </div>

          {/* 4 Multiple Choice Answer Pads */}
          <div className="grid gap-3 sm:grid-cols-2">
            {currentQuestion.options.map((opt, idx) => {
              const isCorrectOption = opt.id === currentQuestion.correctId;
              const isSelected = feedback?.selectedId === opt.id;
              let stateStyle =
                'border-white/10 bg-dojang-deep/90 hover:border-gold/45 hover:bg-dojang-elevated';

              if (feedback) {
                if (isCorrectOption) {
                  stateStyle =
                    'border-jade bg-jade/20 text-white shadow-[0_0_20px_rgba(34,197,139,0.3)]';
                } else if (isSelected && !feedback.isCorrect) {
                  stateStyle = 'border-hong bg-hong/20 text-hong-bright';
                } else {
                  stateStyle = 'border-white/5 bg-dojang-deep/40 opacity-55';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleAnswer(opt.id)}
                  className={`flex items-start gap-3.5 rounded-xl border p-4 text-left transition ${stateStyle}`}
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 font-score text-xs font-bold text-gold">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-hanji sm:text-base">
                      {opt.label}
                    </p>
                    {opt.sub && (
                      <p className="mt-0.5 truncate font-korean text-xs text-hanji-muted">
                        {opt.sub}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
                setPhase('ready');
              }}
              className="text-xs font-semibold text-hanji-muted underline-offset-4 hover:text-hanji hover:underline"
            >
              Abort Drill &amp; Change Mode
            </button>
          </div>
        </div>
      )}

      {/* SUMMARY SCREEN */}
      {phase === 'finished' && (
        <div className="space-y-6 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-gold bg-gold/15 font-display-regal text-4xl font-black text-gold-bright shadow-[0_0_32px_rgba(240,185,58,0.4)]">
            {rankGrade}
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
              Geuman! · Blitz Complete
            </p>
            <h3 className="mt-1 font-display-regal text-3xl font-bold text-hanji">
              {score.toLocaleString()} Points
            </h3>
            <p className="mt-1 text-sm text-jade">
              +{lastXpAwarded} Dojang XP recorded to your Kukkiwon profile!
            </p>
          </div>

          <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-dojang-deep/85 p-4">
              <p className="text-[11px] uppercase text-hanji-muted">Correct</p>
              <p className="mt-1 font-score text-xl font-black text-jade">
                {correctCount}/{answeredCount}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-dojang-deep/85 p-4">
              <p className="text-[11px] uppercase text-hanji-muted">Accuracy</p>
              <p className="mt-1 font-score text-xl font-black text-hanji">
                {accuracyPct}%
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-dojang-deep/85 p-4">
              <p className="text-[11px] uppercase text-hanji-muted">Max Combo</p>
              <p className="mt-1 font-score text-xl font-black text-gold-bright">
                {maxCombo}×
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-dojang-deep/85 p-4">
              <p className="text-[11px] uppercase text-hanji-muted">Best Ever</p>
              <p className="mt-1 font-score text-xl font-black text-chung-bright">
                {Math.max(bestScore, score).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startRound(mode)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold to-[#E2A523] px-6 py-3 text-sm font-black text-obsidian shadow-[0_10px_24px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setPhase('ready');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-hanji transition hover:border-gold/40"
            >
              <Trophy className="h-4 w-4 text-gold" />
              Switch Mode
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TerminologyBlitz;
