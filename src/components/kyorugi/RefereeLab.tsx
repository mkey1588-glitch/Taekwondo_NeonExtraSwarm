import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Flame,
  Gavel,
  RotateCcw,
  ShieldAlert,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  GamJeomRule,
  KyorugiScenario,
  RefereeCommand,
} from '../../types/taekwondo';
import { useDojangStore } from '../../store/useDojangStore';
import { soundEngine } from '../../audio/soundEngine';

export interface RefereeLabProps {
  scenarios: KyorugiScenario[];
  commands: RefereeCommand[];
  gamJeomRules: GamJeomRule[];
}

type LabSubTab = 'challenge' | 'commands';
type DifficultyFilter = 'all' | 'cadet' | 'national' | 'olympic';

export function RefereeLab({
  scenarios,
  commands,
  gamJeomRules,
}: RefereeLabProps) {
  const { state: dojangState, recordRefereeScore } = useDojangStore();

  const [subTab, setSubTab] = useState<LabSubTab>('challenge');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionAnswered, setSessionAnswered] = useState(0);
  const [lastXpAwarded, setLastXpAwarded] = useState<number | null>(null);

  const filteredScenarios = useMemo(() => {
    if (difficulty === 'all') return scenarios;
    const subset = scenarios.filter((s) => s.difficulty === difficulty);
    return subset.length > 0 ? subset : scenarios;
  }, [scenarios, difficulty]);

  const safeIdx = scenarioIdx % Math.max(1, filteredScenarios.length);
  const activeScenario = filteredScenarios[safeIdx];

  const isAnswered = selectedOptionId !== null;
  const isCorrect =
    isAnswered && activeScenario && selectedOptionId === activeScenario.correctOptionId;

  const handleSelectOption = (optionId: string) => {
    if (isAnswered || !activeScenario) return;
    soundEngine.unlockAudio();
    setSelectedOptionId(optionId);

    const correct = optionId === activeScenario.correctOptionId;
    const nextStreak = correct ? sessionStreak + 1 : 0;
    setSessionStreak(nextStreak);
    setSessionAnswered((n) => n + 1);
    if (correct) {
      setSessionCorrect((n) => n + 1);
      soundEngine.playWhistle('short');
      soundEngine.playSuccess();
    } else {
      soundEngine.playGamJeom();
    }

    const earned = recordRefereeScore(
      correct,
      nextStreak,
      activeScenario.xpReward + (nextStreak >= 3 ? 10 : 0)
    );
    setLastXpAwarded(earned);
  };

  const handleNextScenario = () => {
    soundEngine.playUiClick();
    setSelectedOptionId(null);
    setLastXpAwarded(null);
    setScenarioIdx((i) => (i + 1) % Math.max(1, filteredScenarios.length));
  };

  const handleResetFilter = (nextDiff: DifficultyFilter) => {
    soundEngine.playUiClick();
    setDifficulty(nextDiff);
    setScenarioIdx(0);
    setSelectedOptionId(null);
    setLastXpAwarded(null);
  };

  const accuracyPct =
    sessionAnswered > 0 ? Math.round((sessionCorrect / sessionAnswered) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Referee Lab Top Control Bar */}
      <div className="hud-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="gold-glow flex h-11 w-11 items-center justify-center rounded-xl border border-[#F0B93A]/45 bg-[#F0B93A]/15 text-[#FFD466]">
            <Gavel className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display-regal text-lg font-bold text-[#F5F2EB]">
                CENTER REFEREE LAB
              </h2>
              <span className="font-korean rounded bg-white/10 px-2 py-0.5 text-xs font-semibold text-[#FFD466]">
                주심 판정 연구실
              </span>
            </div>
            <p className="text-xs text-[#A9B2C3]">
              Master official World Taekwondo Competition Rules, Gam-jeom calls, tiebreakers & IVR edge cases.
            </p>
          </div>
        </div>

        {/* Sub-mode Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setSubTab('challenge');
            }}
            className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              subTab === 'challenge'
                ? 'bg-[#F0B93A] text-[#090C12]'
                : 'border border-white/12 bg-white/5 text-[#A9B2C3] hover:text-white'
            }`}
          >
            Joo-shim Scenarios ({scenarios.length})
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setSubTab('commands');
            }}
            className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              subTab === 'commands'
                ? 'bg-[#F0B93A] text-[#090C12]'
                : 'border border-white/12 bg-white/5 text-[#A9B2C3] hover:text-white'
            }`}
          >
            Commands & Gam-jeom Guide
          </button>
        </div>
      </div>

      {subTab === 'challenge' && activeScenario ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.05fr_1.25fr]">
          {/* LEFT: Visual Octagon Incident Diagram & Scoreboard Telemetry */}
          <div className="hud-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
            <div>
              {/* Filter + Live Streak Pill Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(['all', 'cadet', 'national', 'olympic'] as DifficultyFilter[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleResetFilter(d)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition ${
                        difficulty === d
                          ? 'bg-[#1E6BFF] text-white'
                          : 'border border-white/10 bg-white/5 text-[#A9B2C3] hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 font-score text-xs">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 font-bold text-amber-300">
                    <Flame className="h-3.5 w-3.5" /> {sessionStreak} Streak
                  </span>
                  <span className="text-[#A9B2C3]">
                    Best: {Math.max(dojangState.refereeBestStreak, sessionStreak)}
                  </span>
                </div>
              </div>

              {/* Incident Mini-Scoreboard Snapshot */}
              <div className="mt-4 grid grid-cols-3 items-center gap-2 rounded-xl border border-white/10 bg-[#080C15] p-3">
                <div className="rounded-lg border border-[#1E6BFF]/40 bg-[#1E6BFF]/15 px-3 py-2 text-center">
                  <div className="text-[10px] font-bold tracking-wider text-[#93C5FD]">
                    CHUNG (BLUE)
                  </div>
                  <div className="font-score text-2xl font-extrabold text-white">
                    {activeScenario.scoreBefore.chung}
                  </div>
                  <div className="font-score text-[10px] text-amber-300">
                    GJ: {activeScenario.gamJeomBefore.chung}/5
                  </div>
                </div>

                <div className="text-center">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#F0B93A]">
                    ROUND {activeScenario.round}
                  </div>
                  <div className="font-score mt-0.5 text-xl font-extrabold text-white">
                    {activeScenario.clock}
                  </div>
                  <div className="mt-1 inline-block rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#A9B2C3]">
                    {activeScenario.wtArticle}
                  </div>
                </div>

                <div className="rounded-lg border border-[#E63946]/40 bg-[#E63946]/15 px-3 py-2 text-center">
                  <div className="text-[10px] font-bold tracking-wider text-[#FCA5A5]">
                    HONG (RED)
                  </div>
                  <div className="font-score text-2xl font-extrabold text-white">
                    {activeScenario.scoreBefore.hong}
                  </div>
                  <div className="font-score text-[10px] text-amber-300">
                    GJ: {activeScenario.gamJeomBefore.hong}/5
                  </div>
                </div>
              </div>

              {/* Interactive SVG 8m × 8m Octagon Tactical Mat Diagram */}
              <div className="mt-4 overflow-hidden rounded-xl border border-white/12 bg-[#060A13] p-3">
                <svg
                  viewBox="0 0 320 220"
                  className="mx-auto block h-[200px] w-full max-w-[360px]"
                  role="img"
                  aria-label={`Octagon incident diagram: ${activeScenario.visualCue.actionLabel}`}
                >
                  {/* Outer dark mat border */}
                  <polygon
                    points="96,12 224,12 292,68 292,152 224,208 96,208 28,152 28,68"
                    fill="#111827"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="1.5"
                  />
                  {/* Red Outer Warning Zone (8m × 8m boundary) */}
                  <polygon
                    points="102,20 218,20 280,72 280,148 218,200 102,200 40,148 40,72"
                    fill="#B91C1C"
                    stroke={
                      activeScenario.visualCue.zoneHighlight === 'boundary'
                        ? '#FDE047'
                        : 'rgba(255,255,255,0.65)'
                    }
                    strokeWidth={
                      activeScenario.visualCue.zoneHighlight === 'boundary' ? '3.5' : '1.5'
                    }
                  />
                  {/* Inner Blue Contest Octagon */}
                  <polygon
                    points="114,36 206,36 260,80 260,140 206,184 114,184 60,140 60,80"
                    fill="#1D4ED8"
                    stroke="rgba(255,255,255,0.4)"
                    strokeWidth="1.2"
                  />
                  {/* Center Circle */}
                  <circle
                    cx="160"
                    cy="110"
                    r="24"
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />

                  {/* Vector Line between Chung & Hong */}
                  {(() => {
                    const cx = 36 + (activeScenario.visualCue.chungPos.x / 100) * 248;
                    const cy = 22 + (activeScenario.visualCue.chungPos.y / 100) * 176;
                    const hx = 36 + (activeScenario.visualCue.hongPos.x / 100) * 248;
                    const hy = 22 + (activeScenario.visualCue.hongPos.y / 100) * 176;
                    const midX = (cx + hx) / 2;
                    const midY = (cy + hy) / 2;

                    return (
                      <>
                        <line
                          x1={cx}
                          y1={cy}
                          x2={hx}
                          y2={hy}
                          stroke="#F0B93A"
                          strokeWidth="2"
                          strokeDasharray="5 3"
                        />

                        {/* Zone Highlight Pulse Ring */}
                        {activeScenario.visualCue.zoneHighlight && (
                          <circle
                            cx={
                              activeScenario.visualCue.zoneHighlight === 'boundary'
                                ? Math.abs(cx - 160) > Math.abs(hx - 160)
                                  ? cx
                                  : hx
                                : midX
                            }
                            cy={
                              activeScenario.visualCue.zoneHighlight === 'boundary'
                                ? Math.abs(cx - 160) > Math.abs(hx - 160)
                                  ? cy
                                  : hy
                                : midY
                            }
                            r="20"
                            fill="rgba(240, 185, 58, 0.22)"
                            stroke="#F0B93A"
                            strokeWidth="2"
                          />
                        )}

                        {/* Chung Marker */}
                        <circle
                          cx={cx}
                          cy={cy}
                          r="13"
                          fill="#1E6BFF"
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                        />
                        <text
                          x={cx}
                          y={cy + 4}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="10"
                          fontWeight="800"
                        >
                          청
                        </text>

                        {/* Hong Marker */}
                        <circle
                          cx={hx}
                          cy={hy}
                          r="13"
                          fill="#E63946"
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                        />
                        <text
                          x={hx}
                          y={hy + 4}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="10"
                          fontWeight="800"
                        >
                          홍
                        </text>
                      </>
                    );
                  })()}
                </svg>

                <div className="mt-2 rounded-lg border border-[#F0B93A]/30 bg-[#F0B93A]/10 px-3 py-1.5 text-center text-xs font-bold text-[#FFD466]">
                  INCIDENT TELEMETRY: {activeScenario.visualCue.actionLabel}
                </div>
              </div>
            </div>

            {/* Session Stats Footer */}
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-[#A9B2C3]">
              <span>
                Scenario{' '}
                <strong className="font-score text-white">
                  {safeIdx + 1} / {filteredScenarios.length}
                </strong>
              </span>
              <span>
                Session Accuracy:{' '}
                <strong className="font-score text-emerald-400">
                  {sessionAnswered > 0 ? `${accuracyPct}%` : '—'}
                </strong>
              </span>
              <span>
                Lifetime Correct:{' '}
                <strong className="font-score text-[#FFD466]">
                  {dojangState.refereeCorrect}
                </strong>
              </span>
            </div>
          </div>

          {/* RIGHT: Official Ruling Decision Card */}
          <div className="hud-card flex flex-col justify-between rounded-2xl p-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                    activeScenario.difficulty === 'olympic'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                      : activeScenario.difficulty === 'national'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                        : 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                  }`}
                >
                  {activeScenario.difficulty} certification
                </span>
                <span className="inline-flex items-center gap-1 font-score text-xs font-bold text-[#FFD466]">
                  <Award className="h-3.5 w-3.5" /> +{activeScenario.xpReward} XP
                </span>
              </div>

              <h3 className="mt-3 text-xl font-bold text-[#F5F2EB]">
                {activeScenario.title}
              </h3>

              <div className="mt-3 rounded-xl border border-white/10 bg-[#0A0F1A] p-3.5 text-sm leading-relaxed text-[#F5F2EB]/90">
                {activeScenario.situation}
              </div>

              <p className="mt-4 text-sm font-bold text-[#FFD466]">
                {activeScenario.question}
              </p>

              {/* Ruling Options */}
              <div className="mt-3 space-y-2.5">
                {activeScenario.options.map((opt, idx) => {
                  const isPicked = selectedOptionId === opt.id;
                  const isRightOpt = opt.id === activeScenario.correctOptionId;

                  let cardClasses =
                    'border-white/12 bg-white/5 hover:border-[#F0B93A]/50 hover:bg-white/10';
                  if (isAnswered) {
                    if (isRightOpt) {
                      cardClasses =
                        'border-emerald-400/70 bg-emerald-500/18 text-white';
                    } else if (isPicked && !isRightOpt) {
                      cardClasses = 'border-red-400/70 bg-red-500/18 text-white';
                    } else {
                      cardClasses = 'border-white/8 bg-white/3 opacity-55';
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(opt.id)}
                      className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition disabled:cursor-default ${cardClasses}`}
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/20 bg-black/30 font-score text-xs font-bold text-[#FFD466]">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <div className="flex-1">
                        <div className="text-sm font-bold text-[#F5F2EB]">
                          {opt.label}
                        </div>
                        {opt.sublabel && (
                          <div className="mt-0.5 text-xs text-[#A9B2C3]">
                            {opt.sublabel}
                          </div>
                        )}
                      </div>
                      {isAnswered && isRightOpt && (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                      )}
                      {isAnswered && isPicked && !isRightOpt && (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Official WT Ruling Explanation & Next Button */}
            {isAnswered && (
              <div
                className={`mt-4 rounded-xl border p-4 ${
                  isCorrect
                    ? 'border-emerald-400/45 bg-emerald-500/12'
                    : 'border-red-400/45 bg-red-500/12'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-extrabold uppercase tracking-wider ${
                      isCorrect ? 'text-emerald-300' : 'text-red-300'
                    }`}
                  >
                    {isCorrect
                      ? 'CORRECT OFFICIAL CALL!'
                      : 'INCORRECT CALL — REVIEW WT ARTICLE'}
                  </span>
                  {lastXpAwarded !== null && (
                    <span className="rounded-full bg-black/35 px-2.5 py-0.5 font-score text-xs font-bold text-[#FFD466]">
                      +{lastXpAwarded} XP
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#F5F2EB]/90">
                  {activeScenario.explanation}
                </p>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextScenario}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F0B93A] px-4 py-2 text-xs font-extrabold tracking-wide text-[#090C12] transition hover:bg-[#FFD466]"
                  >
                    NEXT SCENARIO
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Sub-tab 2: Korean Referee Commands Audio Board & Official Gam-jeom Rules */
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="hud-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#F0B93A]" />
                <h3 className="font-display-regal text-base font-bold text-[#F5F2EB]">
                  KOREAN REFEREE COMMANDS
                </h3>
              </div>
              <button
                type="button"
                onClick={() => soundEngine.playWhistle('double')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-[#FFD466] hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Test Whistle
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {commands.map((cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => {
                    soundEngine.unlockAudio();
                    soundEngine.playClapper();
                    soundEngine.speakKorean(cmd.hangul);
                  }}
                  className="group cursor-pointer rounded-xl border border-white/10 bg-[#0A0F1A] p-3 text-left transition hover:border-[#F0B93A]/50 hover:bg-[#131C2E]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-korean text-lg font-bold text-white">
                      {cmd.hangul}
                    </span>
                    <Volume2 className="h-4 w-4 text-[#F0B93A] opacity-75 transition group-hover:scale-110 group-hover:opacity-100" />
                  </div>
                  <div className="font-score text-xs font-bold text-[#93C5FD]">
                    {cmd.romanization} · {cmd.english}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#A9B2C3]">
                    {cmd.context}
                  </p>
                  <div className="mt-1.5 text-[10px] font-medium text-[#FFD466]/85">
                    Signal: {cmd.handSignal}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="hud-card rounded-2xl p-5">
            <div className="mb-3 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              <h3 className="font-display-regal text-base font-bold text-[#F5F2EB]">
                WT GAM-JEOM PENALTY CODEX (+1 PT TO OPPONENT)
              </h3>
            </div>
            <p className="mb-3 text-xs text-[#A9B2C3]">
              Every Gam-jeom immediately awards <strong className="text-white">+1 point</strong> to the opponent. Accumulating <strong className="text-red-400">5 Gam-jeoms</strong> in a single round results in automatic Round Loss (<strong className="text-white">PUN</strong>).
            </p>
            <div className="space-y-2">
              {gamJeomRules.map((rule) => (
                <div
                  key={rule.id}
                  className="rounded-xl border border-white/10 bg-[#0A0F1A] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#F5F2EB]">
                        {rule.nameEn}
                      </span>
                      <span className="font-korean text-xs text-[#FFD466]">
                        {rule.nameKo}
                      </span>
                    </div>
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 font-score text-[10px] font-bold text-amber-300">
                      {rule.wtArticle}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#A9B2C3]">{rule.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
