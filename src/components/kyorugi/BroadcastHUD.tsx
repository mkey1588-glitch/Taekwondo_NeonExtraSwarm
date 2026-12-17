import {
  AlertTriangle,
  Award,
  Brain,
  Crosshair,
  Flame,
  Gamepad2,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import type {
  AdaptiveHabitTelemetry,
  ControlMode,
  MatchState,
  OlympicWeightClass,
  RoundState,
  TournamentSeed,
  TournamentStage,
} from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import type {
  AiArchetypeProfile,
  FighterState,
  PssImpactEvent,
  ReviewableIncident,
} from '../../engine/combat/combatTypes';
import {
  classifyDistanceZone,
  COMBAT_ATTACKS,
  DISTANCE_ZONE_META,
  getMoveDisplayMeta,
} from '../../engine/combat/techniques';

export interface BroadcastHUDProps {
  playerName: string;
  playerBeltLabel: string;
  aiProfile: AiArchetypeProfile;
  weightClass: OlympicWeightClass;
  matchState: MatchState;
  currentRound: RoundState;
  chungFighter: FighterState;
  hongFighter: FighterState;
  lastImpact: PssImpactEvent | null;
  pssThresholds: { body: number; head: number };
  reviewableIncident: ReviewableIncident | null;
  onRequestIvr: () => void;
  canRequestIvr: boolean;
  isBetweenRounds: boolean;
  betweenRoundsTimer: number;
  trainingMode?: boolean;
  trainingHits?: number;
  trainingBestPower?: number;
  controlMode?: ControlMode;
  adaptiveTelemetry?: AdaptiveHabitTelemetry;
  gamepadCount?: number;
  tournamentContext?: {
    stage: TournamentStage;
    opponentSeed: TournamentSeed;
  } | null;
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function BroadcastHUD({
  playerName,
  playerBeltLabel,
  aiProfile,
  weightClass,
  matchState,
  currentRound,
  chungFighter,
  hongFighter,
  lastImpact,
  pssThresholds,
  reviewableIncident,
  onRequestIvr,
  canRequestIvr,
  isBetweenRounds,
  betweenRoundsTimer,
  trainingMode = false,
  trainingHits = 0,
  trainingBestPower = 0,
  controlMode = 'solo-ai',
  adaptiveTelemetry,
  gamepadCount = 0,
  tournamentContext = null,
}: BroadcastHUDProps) {
  const { locale, t, lt, pick } = useI18n();

  const stageLabel = tournamentContext
    ? tournamentContext.stage === 'r16'
      ? t('tournament.stageR16')
      : tournamentContext.stage === 'qf'
        ? t('tournament.stageQf')
        : tournamentContext.stage === 'sf'
          ? t('tournament.stageSf')
          : t('tournament.stageFinal')
    : null;

  const isLocal2P = !trainingMode && controlMode === 'local-2p';
  const showAdaptiveBanner =
    !trainingMode &&
    !isLocal2P &&
    adaptiveTelemetry &&
    (adaptiveTelemetry.isAdapted ||
      adaptiveTelemetry.brokenByFeint ||
      adaptiveTelemetry.adaptationLevel >= 0.3);

  const chungScore = currentRound.chung.score;
  const hongScore = currentRound.hong.score;
  const chungGj = currentRound.chung.gamJeom;
  const hongGj = currentRound.hong.gamJeom;
  const scoreDiff = Math.abs(chungScore - hongScore);
  const ptgDanger = !trainingMode && scoreDiff >= 9 && scoreDiff < 12;

  const distanceM = Math.hypot(
    hongFighter.x - chungFighter.x,
    hongFighter.z - chungFighter.z
  );
  const distZone = classifyDistanceZone(distanceM);
  const zoneMeta = DISTANCE_ZONE_META[distZone];

  const impactTarget = lastImpact?.targetZone ?? 'body';
  const activeThreshold =
    impactTarget === 'head' ? pssThresholds.head : pssThresholds.body;
  const impactPower = lastImpact?.power ?? 0;
  const impactSpec = lastImpact ? COMBAT_ATTACKS[lastImpact.attackId] : null;

  const weightLabel = pick({
    zh: weightClass.labelZh,
    en: weightClass.label,
    ko: weightClass.labelKo,
  });

  return (
    <div className="space-y-2">
      <div className="hud-card relative overflow-hidden rounded-2xl border border-white/12 p-2.5 sm:p-4">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-[3px]" />

        <div className="grid grid-cols-1 items-center gap-2 sm:gap-3 md:grid-cols-[1fr_auto_1fr]">
          {/* LEFT: CHUNG (BLUE - PLAYER) */}
          <div className="flex min-w-0 items-center justify-between gap-2.5 rounded-xl border border-[#1E6BFF]/35 bg-gradient-to-r from-[#1E6BFF]/22 via-[#1E6BFF]/10 to-transparent px-3 py-2 sm:gap-3 sm:px-3.5 sm:py-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <KoreanTerm
                  hangul="청"
                  label={
                    isLocal2P
                      ? t('controls.p1Chung')
                      : locale === 'zh'
                        ? '青方 · 청'
                        : 'CHUNG · 청'
                  }
                  size="xs"
                  variant="badge"
                  className="!border-[#4C8DFF]/60 !bg-[#1E6BFF] !text-white"
                />
                <span className="truncate text-xs font-medium text-[#A9B2C3]">
                  {tournamentContext
                    ? `${t('tournament.seedLabel', { n: 8 })} · ${playerBeltLabel}`
                    : playerBeltLabel}
                </span>
              </div>
              <div className="mt-0.5 truncate text-sm font-bold text-[#F5F2EB] sm:text-base">
                {playerName}
              </div>

              {/* Round Orbs + Gam-jeom Pips */}
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                {!trainingMode && (
                  <div className="flex items-center gap-1">
                    {[0, 1].map((idx) => (
                      <span
                        key={idx}
                        className={`h-2.5 w-2.5 rounded-full border transition-all ${
                          idx < matchState.roundsWon.chung
                            ? 'border-[#F0B93A] bg-[#F0B93A] shadow-[0_0_10px_#F0B93A]'
                            : 'border-white/25 bg-white/5'
                        }`}
                      />
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1">
                  <KoreanTerm
                    hangul="감점"
                    label="GJ"
                    size="xs"
                    variant="inline"
                    className="!px-1 !text-[10px] !text-[#A9B2C3]"
                  />
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <span
                      key={idx}
                      className={`h-2 w-2 rounded-xs transition-all ${
                        idx < chungGj
                          ? chungGj >= 4
                            ? 'bg-red-500 shadow-[0_0_8px_#EF4444]'
                            : 'bg-amber-400 shadow-[0_0_6px_#F59E0B]'
                          : 'bg-white/12'
                      }`}
                    />
                  ))}
                  <span className="font-score text-[11px] text-amber-300/90">
                    {chungGj}/5
                  </span>
                </div>
              </div>

              {/* Stamina Bar */}
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1E6BFF] to-[#38BDF8] transition-all duration-75"
                  style={{
                    width: `${Math.max(0, Math.min(100, (chungFighter.stamina / chungFighter.maxStamina) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="chung-glow flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-[#4C8DFF]/50 bg-[#07142C]/90 sm:h-[72px] sm:w-[72px]">
              <span className="font-score text-2xl font-extrabold leading-none text-white sm:text-4xl">
                {trainingMode ? trainingHits : chungScore}
              </span>
              <span className="mt-0.5 text-[9px] font-semibold tracking-widest text-[#93C5FD]">
                {trainingMode ? (locale === 'zh' ? '命中' : 'HITS') : 'PTS'}
              </span>
            </div>
          </div>

          {/* CENTER: ROUND, CLOCK, LIVE DISTANCE ZONE & IVR CARD */}
          <div className="flex flex-col items-center justify-center gap-1.5 px-2 text-center">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {stageLabel && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#F0B93A]/60 bg-[#F0B93A]/20 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#FFD466]">
                  <Trophy className="h-3 w-3" />
                  {stageLabel}
                </span>
              )}
              {isLocal2P && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/18 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-emerald-200">
                  <Users className="h-3 w-3" />
                  {t('controls.local2p')}
                </span>
              )}
              <span className="rounded-full border border-[#F0B93A]/35 bg-[#F0B93A]/12 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F0B93A]">
                {trainingMode
                  ? locale === 'zh'
                    ? '考级专项道馆'
                    : locale === 'ko'
                      ? '급수 기본기 훈련'
                      : 'BELT DRILL DOJO'
                  : `R${matchState.currentRound} / 3`}
              </span>
              <span className="rounded-full border border-white/12 bg-white/5 px-2 py-0.5 font-score text-[10px] font-semibold text-[#A9B2C3]">
                {weightLabel}
              </span>
              {gamepadCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/45 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                  <Gamepad2 className="h-3 w-3" />
                  {t('controls.gamepadConnected', { count: gamepadCount })}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#070A12] px-4 py-1.5 shadow-inner">
              <Timer className="h-4 w-4 text-[#F0B93A]" />
              <span
                className={`font-score text-2xl font-extrabold tracking-tight sm:text-3xl ${
                  isBetweenRounds
                    ? 'text-[#F0B93A]'
                    : !trainingMode && currentRound.timeRemainingSec <= 10
                      ? 'animate-pulse text-[#FF5A67]'
                      : 'text-[#F5F2EB]'
                }`}
              >
                {trainingMode
                  ? locale === 'zh'
                    ? '训练'
                    : locale === 'ko'
                      ? '수련'
                      : 'DRILL'
                  : isBetweenRounds
                    ? `${locale === 'zh' ? '局休' : 'REST'} ${Math.ceil(betweenRoundsTimer)}s`
                    : formatClock(currentRound.timeRemainingSec)}
              </span>
            </div>

            {/* Live Distance & Zone Indicator + IVR Button */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-score text-[10px] font-bold"
                style={{
                  backgroundColor: `${zoneMeta.color}22`,
                  color: zoneMeta.color,
                  border: `1px solid ${zoneMeta.color}55`,
                }}
              >
                <Crosshair className="h-3 w-3" />
                {distanceM.toFixed(2)}m · {lt(zoneMeta.label)}
              </span>

              {!trainingMode ? (
                <button
                  type="button"
                  onClick={onRequestIvr}
                  disabled={!canRequestIvr}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[10px] font-bold tracking-wide transition-all ${
                    canRequestIvr && reviewableIncident
                      ? 'animate-kihap-pulse cursor-pointer border-[#F0B93A] bg-[#F0B93A]/20 text-[#FFD466] hover:bg-[#F0B93A]/30'
                      : canRequestIvr
                        ? 'cursor-pointer border-sky-400/40 bg-sky-500/12 text-sky-200 hover:border-sky-400 hover:bg-sky-500/20'
                        : 'cursor-not-allowed border-white/10 bg-white/5 text-white/35'
                  }`}
                >
                  <Video className="h-3 w-3" />
                  <span>
                    IVR ({matchState.ivrRemaining.chung})
                    {reviewableIncident && canRequestIvr ? '!' : ''}
                  </span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                  <Award className="h-3 w-3" />
                  PSS {trainingBestPower}/100
                </span>
              )}
            </div>
          </div>

          {/* RIGHT: HONG (RED - AI) */}
          <div className="flex min-w-0 flex-row-reverse items-center justify-between gap-2.5 rounded-xl border border-[#E63946]/35 bg-gradient-to-l from-[#E63946]/22 via-[#E63946]/10 to-transparent px-3 py-2 sm:gap-3 sm:px-3.5 sm:py-2.5">
            <div className="min-w-0 flex-1 text-right">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <span className="truncate text-xs font-medium text-[#A9B2C3]">
                  {isLocal2P
                    ? locale === 'zh'
                      ? '本地双人对战'
                      : locale === 'ko'
                        ? '로컬 2인 대전'
                        : 'Human Player 2'
                    : tournamentContext
                      ? `${tournamentContext.opponentSeed.countryFlag} ${tournamentContext.opponentSeed.countryCode} · ${t('tournament.seedLabel', { n: tournamentContext.opponentSeed.seedNumber })}`
                      : lt(aiProfile.rankLabel)}
                </span>
                <KoreanTerm
                  hangul="홍"
                  label={
                    isLocal2P
                      ? t('controls.p2Hong')
                      : locale === 'zh'
                        ? '红方 · 홍'
                        : 'HONG · 홍'
                  }
                  size="xs"
                  variant="badge"
                  className="!border-[#FF5A67]/60 !bg-[#E63946] !text-white"
                />
              </div>
              <div className="mt-0.5 truncate text-sm font-bold text-[#F5F2EB] sm:text-base">
                {trainingMode
                  ? locale === 'zh'
                    ? '3D 陪练对手'
                    : locale === 'ko'
                      ? '3D 훈련 파트너'
                      : '3D Sparring Partner'
                  : isLocal2P
                    ? locale === 'zh'
                      ? '玩家 2 (红方挑战者)'
                      : locale === 'ko'
                        ? '플레이어 2 (홍 도전자)'
                        : 'Player 2 (Hong Challenger)'
                    : tournamentContext
                      ? `${tournamentContext.opponentSeed.countryFlag} ${pick({
                          zh: tournamentContext.opponentSeed.nameZh,
                          en: tournamentContext.opponentSeed.name,
                          ko: tournamentContext.opponentSeed.nameKo,
                        })}`
                      : lt(aiProfile.name)}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center justify-end gap-3">
                <div className="flex items-center gap-1">
                  <span className="font-score text-[11px] text-amber-300/90">
                    {hongGj}/5
                  </span>
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <span
                      key={idx}
                      className={`h-2 w-2 rounded-xs transition-all ${
                        idx < hongGj
                          ? hongGj >= 4
                            ? 'bg-red-500 shadow-[0_0_8px_#EF4444]'
                            : 'bg-amber-400 shadow-[0_0_6px_#F59E0B]'
                          : 'bg-white/12'
                      }`}
                    />
                  ))}
                  <span className="text-[10px] font-semibold uppercase text-[#A9B2C3]">
                    GJ
                  </span>
                </div>

                {!trainingMode && (
                  <div className="flex items-center gap-1">
                    {[0, 1].map((idx) => (
                      <span
                        key={idx}
                        className={`h-2.5 w-2.5 rounded-full border transition-all ${
                          idx < matchState.roundsWon.hong
                            ? 'border-[#F0B93A] bg-[#F0B93A] shadow-[0_0_10px_#F0B93A]'
                            : 'border-white/25 bg-white/5'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="ml-auto h-full rounded-full bg-gradient-to-l from-[#E63946] to-[#FB7185] transition-all duration-75"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hongFighter.stamina / hongFighter.maxStamina) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="hong-glow flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-[#FF5A67]/50 bg-[#2A090F]/90 sm:h-[72px] sm:w-[72px]">
              <span className="font-score text-2xl font-extrabold leading-none text-white sm:text-4xl">
                {trainingMode ? `${activeThreshold}` : hongScore}
              </span>
              <span className="mt-0.5 text-[9px] font-semibold tracking-widest text-[#FCA5A5]">
                {trainingMode ? 'PSS' : 'PTS'}
              </span>
            </div>
          </div>
        </div>

        {/* Live PSS Electronic Threshold Impact Bar + Active Combo / Timing Buffs */}
        <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#F5F2EB]">
              <Zap className="h-3.5 w-3.5 text-[#F0B93A]" />
              <span>PSS</span>
            </div>

            <div className="relative h-3.5 flex-1 overflow-hidden rounded-full border border-white/12 bg-[#070A12]">
              <div
                className={`h-full transition-all duration-150 ${
                  lastImpact?.scored
                    ? 'bg-gradient-to-r from-[#1E6BFF] via-[#22C58B] to-[#F0B93A]'
                    : lastImpact?.justBlocked
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                      : 'bg-gradient-to-r from-slate-600 to-slate-400'
                }`}
                style={{ width: `${impactPower}%` }}
              />
              <div
                className="absolute inset-y-0 w-[2px] bg-[#F0B93A] shadow-[0_0_8px_#F0B93A]"
                style={{ left: `${activeThreshold}%` }}
              />
            </div>

            <div className="flex shrink-0 items-center gap-2 font-score text-xs">
              <span
                className={
                  lastImpact?.scored
                    ? 'font-bold text-[#22C58B]'
                    : lastImpact?.justBlocked
                      ? 'font-bold text-[#FFD466]'
                      : lastImpact
                        ? 'font-semibold text-amber-300'
                        : 'text-[#A9B2C3]'
                }
              >
                {lastImpact ? `${impactPower}` : '--'} / {activeThreshold}
              </span>
              {lastImpact && impactSpec && (
                <span
                  className={`hidden rounded px-1.5 py-0.5 text-[10px] font-bold sm:inline-block ${
                    lastImpact.justBlocked
                      ? 'bg-[#F0B93A]/25 text-[#FFD466]'
                      : lastImpact.scored
                        ? lastImpact.attacker === 'chung'
                          ? 'bg-[#1E6BFF]/25 text-[#93C5FD]'
                          : 'bg-[#E63946]/25 text-[#FCA5A5]'
                        : 'bg-white/10 text-[#A9B2C3]'
                  }`}
                >
                  {lastImpact.justBlocked
                    ? t('kyorugi.justBlock')
                    : lastImpact.scored
                      ? `+${lastImpact.pointsAwarded} ${lt(impactSpec.shortName)}${
                          lastImpact.isCounter ? ' ⚡' : ''
                        }`
                      : lastImpact.blocked
                        ? locale === 'zh'
                          ? '格挡化解'
                          : 'BLOCKED'
                        : locale === 'zh'
                          ? '未达电子门槛'
                          : 'BELOW PSS'}
                </span>
              )}
            </div>
          </div>

          {/* Live Combat State Pills: Combo Chain, Just-Block Counter, Feint Bait, Rule Warnings */}
          <div className="flex flex-wrap items-center gap-1.5">
            {chungFighter.justBlockCounterTimer > 0 && (
              <span className="inline-flex animate-pulse items-center gap-1 rounded-md border border-[#F0B93A] bg-[#F0B93A]/20 px-2 py-0.5 text-[11px] font-extrabold text-[#FFD466]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t('kyorugi.justBlock')}
              </span>
            )}
            {chungFighter.feintBaitTimer > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/50 bg-sky-500/20 px-2 py-0.5 text-[11px] font-bold text-sky-200">
                <Sparkles className="h-3 w-3" />
                {t('kyorugi.timingCounter')}
              </span>
            )}
            {chungFighter.comboChain.length >= 2 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/18 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                <Flame className="h-3 w-3 text-[#F0B93A]" />
                {chungFighter.comboChain
                  .slice(-3)
                  .map((m) => lt(getMoveDisplayMeta(m).name))
                  .join(' → ')}
              </span>
            )}
            {chungFighter.passivityWarning && !trainingMode && (
              <span className="inline-flex animate-pulse items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                <AlertTriangle className="h-3 w-3" />
                {locale === 'zh' ? '消极警告 · 主动进攻!' : 'PASSIVITY — ENGAGE!'}
              </span>
            )}
            {chungFighter.cutKickWarning && !trainingMode && (
              <span className="inline-flex animate-pulse items-center gap-1 rounded-md border border-orange-400/50 bg-orange-500/20 px-2 py-0.5 text-[11px] font-bold text-orange-300">
                <ShieldAlert className="h-3 w-3" />
                {locale === 'zh' ? '提腿超3秒警告!' : 'CUT-KICK >3s!'}
              </span>
            )}
            {ptgDanger && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#F0B93A]/50 bg-[#F0B93A]/15 px-2 py-0.5 text-[11px] font-bold text-[#FFD466]">
                PTG {scoreDiff}/12
              </span>
            )}
          </div>
        </div>

        {/* v5.0 Adaptive Habit-Reading Counter AI Telemetry Banner */}
        {showAdaptiveBanner && adaptiveTelemetry && (
          <div
            className={`mt-2.5 flex flex-col gap-2 rounded-xl border px-3 py-2 transition-all sm:flex-row sm:items-center sm:justify-between ${
              adaptiveTelemetry.isAdapted
                ? 'border-[#E63946]/55 bg-gradient-to-r from-[#E63946]/18 via-amber-500/12 to-transparent'
                : adaptiveTelemetry.brokenByFeint
                  ? 'border-sky-400/50 bg-gradient-to-r from-sky-500/18 via-emerald-500/12 to-transparent'
                  : 'border-amber-400/35 bg-amber-500/10'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                  adaptiveTelemetry.isAdapted
                    ? 'animate-pulse bg-[#E63946] text-white'
                    : adaptiveTelemetry.brokenByFeint
                      ? 'bg-sky-500 text-white'
                      : 'bg-amber-500/25 text-amber-200'
                }`}
              >
                <Brain className="h-3 w-3" />
                {adaptiveTelemetry.isAdapted
                  ? t('adaptive.adapted')
                  : adaptiveTelemetry.brokenByFeint
                    ? t('adaptive.broken')
                    : t('adaptive.reading')}
              </span>
              {adaptiveTelemetry.counterHint && (
                <span className="text-xs font-medium text-[#F5F2EB]">
                  {lt(adaptiveTelemetry.counterHint)}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <div className="flex items-center gap-1 font-score text-[10px] text-[#A9B2C3]">
                <span>{t('adaptive.label')}</span>
                <span className="font-bold text-[#FFD466]">
                  {Math.round(adaptiveTelemetry.adaptationLevel * 100)}%
                </span>
              </div>
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    adaptiveTelemetry.isAdapted
                      ? 'bg-gradient-to-r from-amber-400 to-[#E63946]'
                      : adaptiveTelemetry.brokenByFeint
                        ? 'bg-sky-400'
                        : 'bg-amber-400'
                  }`}
                  style={{
                    width: `${Math.round(adaptiveTelemetry.adaptationLevel * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
