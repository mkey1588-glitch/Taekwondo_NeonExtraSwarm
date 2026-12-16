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
  XCircle,
} from 'lucide-react';
import type {
  GamJeomRule,
  KyorugiScenario,
  RefereeCommand,
} from '../../types/taekwondo';
import { useDojangStore } from '../../store/useDojangStore';
import { soundEngine } from '../../audio/soundEngine';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';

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
  const { locale, t, pick } = useI18n();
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
      <div className="hud-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="gold-glow flex h-11 w-11 items-center justify-center rounded-xl border border-[#F0B93A]/45 bg-[#F0B93A]/15 text-[#FFD466]">
            <Gavel className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display-regal text-lg font-bold text-[#F5F2EB]">
                {t('kyorugi.tabReferee')}
              </h2>
              <KoreanTerm hangul="주심" romanization="Joo-shim" size="xs" variant="pill" />
            </div>
            <p className="text-xs text-[#A9B2C3]">
              {locale === 'zh'
                ? '精研 WT 官方竞技规则、感点判罚、12分分差与录像申诉边界案例。点击所有韩语口令即可朗读！'
                : locale === 'ko'
                  ? 'WT 공식 경기 규칙, 감점 판정, 12점 점수차, IVR 비디오 판독 핵심 사례를 마스터하세요.'
                  : 'Master official World Taekwondo Competition Rules, Gam-jeom calls, tiebreakers & IVR edge cases.'}
            </p>
          </div>
        </div>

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
            {locale === 'zh'
              ? `主裁判罚实战 (${scenarios.length})`
              : locale === 'ko'
                ? `주심 판정 시나리오 (${scenarios.length})`
                : `Joo-shim Scenarios (${scenarios.length})`}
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
            {locale === 'zh'
              ? '韩语口令与感点图鉴'
              : locale === 'ko'
                ? '심판 구령 & 감점 규정'
                : 'Commands & Gam-jeom Guide'}
          </button>
        </div>
      </div>

      {subTab === 'challenge' && activeScenario ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.05fr_1.25fr]">
          {/* LEFT: Visual Octagon Incident Diagram */}
          <div className="hud-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
            <div>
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
                      {d === 'all' ? t('common.all') : d}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 font-score text-xs">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 font-bold text-amber-300">
                    <Flame className="h-3.5 w-3.5" /> {sessionStreak}
                  </span>
                  <span className="text-[#A9B2C3]">
                    Best: {Math.max(dojangState.refereeBestStreak, sessionStreak)}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 items-center gap-2 rounded-xl border border-white/10 bg-[#080C15] p-3">
                <div className="rounded-lg border border-[#1E6BFF]/40 bg-[#1E6BFF]/15 px-3 py-2 text-center">
                  <div className="text-[10px] font-bold tracking-wider text-[#93C5FD]">
                    {locale === 'zh' ? '青方 CHUNG' : 'CHUNG (BLUE)'}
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
                    R{activeScenario.round}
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
                    {locale === 'zh' ? '红方 HONG' : 'HONG (RED)'}
                  </div>
                  <div className="font-score text-2xl font-extrabold text-white">
                    {activeScenario.scoreBefore.hong}
                  </div>
                  <div className="font-score text-[10px] text-amber-300">
                    GJ: {activeScenario.gamJeomBefore.hong}/5
                  </div>
                </div>
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-white/12 bg-[#060A13] p-3">
                <svg
                  viewBox="0 0 320 220"
                  className="mx-auto block h-[200px] w-full max-w-[360px]"
                  role="img"
                >
                  <polygon
                    points="96,12 224,12 292,68 292,152 224,208 96,208 28,152 28,68"
                    fill="#111827"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="1.5"
                  />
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
                  <polygon
                    points="114,36 206,36 260,80 260,140 206,184 114,184 60,140 60,80"
                    fill="#1D4ED8"
                    stroke="rgba(255,255,255,0.4)"
                    strokeWidth="1.2"
                  />
                  <circle
                    cx="160"
                    cy="110"
                    r="24"
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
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
                        <circle cx={cx} cy={cy} r="13" fill="#1E6BFF" stroke="#FFFFFF" strokeWidth="2.5" />
                        <text x={cx} y={cy + 4} textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800">
                          청
                        </text>
                        <circle cx={hx} cy={hy} r="13" fill="#E63946" stroke="#FFFFFF" strokeWidth="2.5" />
                        <text x={hx} y={hy + 4} textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800">
                          홍
                        </text>
                      </>
                    );
                  })()}
                </svg>

                <div className="mt-2 rounded-lg border border-[#F0B93A]/30 bg-[#F0B93A]/10 px-3 py-1.5 text-center text-xs font-bold text-[#FFD466]">
                  {pick({
                    zh: activeScenario.visualCue.actionLabelZh,
                    en: activeScenario.visualCue.actionLabel,
                    ko: activeScenario.visualCue.actionLabelKo,
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-[#A9B2C3]">
              <span>
                <strong className="font-score text-white">
                  {safeIdx + 1} / {filteredScenarios.length}
                </strong>
              </span>
              <span>
                {locale === 'zh' ? '准确率' : 'Acc'}:{' '}
                <strong className="font-score text-emerald-400">
                  {sessionAnswered > 0 ? `${accuracyPct}%` : '—'}
                </strong>
              </span>
              <span>
                {locale === 'zh' ? '累计答对' : 'Total'}:{' '}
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
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                    activeScenario.difficulty === 'olympic'
                      ? 'border-rose-400/40 bg-rose-500/20 text-rose-300'
                      : activeScenario.difficulty === 'national'
                        ? 'border-amber-400/40 bg-amber-500/20 text-amber-300'
                        : 'border-sky-400/40 bg-sky-500/20 text-sky-300'
                  }`}
                >
                  {activeScenario.difficulty}
                </span>
                <span className="inline-flex items-center gap-1 font-score text-xs font-bold text-[#FFD466]">
                  <Award className="h-3.5 w-3.5" /> +{activeScenario.xpReward} XP
                </span>
              </div>

              <h3 className="mt-3 text-xl font-bold text-[#F5F2EB]">
                {pick({
                  zh: activeScenario.titleZh,
                  en: activeScenario.title,
                  ko: activeScenario.titleKo,
                })}
              </h3>

              <div className="mt-3 rounded-xl border border-white/10 bg-[#0A0F1A] p-3.5 text-sm leading-relaxed text-[#F5F2EB]/90">
                {pick({
                  zh: activeScenario.situationZh,
                  en: activeScenario.situation,
                  ko: activeScenario.situationKo,
                })}
              </div>

              <p className="mt-4 text-sm font-bold text-[#FFD466]">
                {pick({
                  zh: activeScenario.questionZh,
                  en: activeScenario.question,
                  ko: activeScenario.questionKo,
                })}
              </p>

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

                  const sub = pick({
                    zh: opt.sublabelZh,
                    en: opt.sublabel ?? '',
                    ko: opt.sublabelKo,
                  });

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
                          {pick({
                            zh: opt.labelZh,
                            en: opt.label,
                            ko: opt.labelKo,
                          })}
                        </div>
                        {sub && (
                          <div className="mt-0.5 text-xs text-[#A9B2C3]">{sub}</div>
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
                      ? locale === 'zh'
                        ? '判罚准确！'
                        : 'CORRECT OFFICIAL CALL!'
                      : locale === 'zh'
                        ? '判罚有误 — 参阅 WT 条款'
                        : 'INCORRECT CALL — REVIEW WT ARTICLE'}
                  </span>
                  {lastXpAwarded !== null && (
                    <span className="rounded-full bg-black/35 px-2.5 py-0.5 font-score text-xs font-bold text-[#FFD466]">
                      +{lastXpAwarded} XP
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#F5F2EB]/90">
                  {pick({
                    zh: activeScenario.explanationZh,
                    en: activeScenario.explanation,
                    ko: activeScenario.explanationKo,
                  })}
                </p>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextScenario}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F0B93A] px-4 py-2 text-xs font-extrabold tracking-wide text-[#090C12] transition hover:bg-[#FFD466]"
                  >
                    {t('common.next')}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="hud-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#F0B93A]" />
                <h3 className="font-display-regal text-base font-bold text-[#F5F2EB]">
                  {locale === 'zh'
                    ? '韩国裁判标准口令（点击朗读发音）'
                    : locale === 'ko'
                      ? '공인 심판 구령 (클릭하여 발음 듣기)'
                      : 'KOREAN REFEREE COMMANDS (CLICK TO SPEAK)'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => soundEngine.playWhistle('double')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-[#FFD466] hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {locale === 'zh' ? '测试裁判哨' : 'Whistle'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {commands.map((cmd) => (
                <div
                  key={cmd.id}
                  className="rounded-xl border border-white/10 bg-[#0A0F1A] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <KoreanTerm
                      hangul={cmd.hangul}
                      romanization={cmd.romanization}
                      size="md"
                      variant="pill"
                    />
                  </div>
                  <div className="mt-1.5 text-xs font-bold text-[#93C5FD]">
                    {pick({ zh: cmd.chinese, en: cmd.english, ko: cmd.hangul })}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#A9B2C3]">
                    {pick({ zh: cmd.contextZh, en: cmd.context, ko: cmd.contextKo })}
                  </p>
                  <div className="mt-1.5 text-[10px] font-medium text-[#FFD466]/85">
                    {pick({ zh: cmd.handSignalZh, en: cmd.handSignal, ko: cmd.handSignalKo })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="hud-card rounded-2xl p-5">
            <div className="mb-3 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              <h3 className="font-display-regal text-base font-bold text-[#F5F2EB]">
                {locale === 'zh'
                  ? 'WT 感点犯规图鉴（对手 +1 分，满5次判负）'
                  : 'WT GAM-JEOM PENALTY CODEX (+1 PT TO OPPONENT)'}
              </h3>
            </div>
            <div className="space-y-2">
              {gamJeomRules.map((rule) => (
                <div
                  key={rule.id}
                  className="rounded-xl border border-white/10 bg-[#0A0F1A] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#F5F2EB]">
                        {pick({ zh: rule.nameZh, en: rule.nameEn, ko: rule.nameKo })}
                      </span>
                      <KoreanTerm hangul={rule.nameKo} size="xs" variant="pill" />
                    </div>
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 font-score text-[10px] font-bold text-amber-300">
                      {rule.wtArticle}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#A9B2C3]">
                    {pick({
                      zh: rule.descriptionZh,
                      en: rule.description,
                      ko: rule.descriptionKo,
                    })}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
