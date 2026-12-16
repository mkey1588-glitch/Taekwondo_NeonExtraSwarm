import {
  AlertTriangle,
  Award,
  Flame,
  ShieldAlert,
  Timer,
  Video,
  Zap,
} from 'lucide-react';
import type {
  MatchState,
  OlympicWeightClass,
  RoundState,
} from '../../types/taekwondo';
import type {
  AiArchetypeProfile,
  FighterState,
  PssImpactEvent,
  ReviewableIncident,
} from '../../engine/combat/combatTypes';
import { KYORUGI_TECHNIQUES } from '../../engine/combat/techniques';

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
}: BroadcastHUDProps) {
  const chungScore = currentRound.chung.score;
  const hongScore = currentRound.hong.score;
  const chungGj = currentRound.chung.gamJeom;
  const hongGj = currentRound.hong.gamJeom;
  const scoreDiff = Math.abs(chungScore - hongScore);
  const ptgDanger = !trainingMode && scoreDiff >= 9 && scoreDiff < 12;

  const impactTarget = lastImpact?.targetZone ?? 'body';
  const activeThreshold =
    impactTarget === 'head' ? pssThresholds.head : pssThresholds.body;
  const impactPower = lastImpact?.power ?? 0;
  const impactSpec = lastImpact ? KYORUGI_TECHNIQUES[lastImpact.techniqueId] : null;

  return (
    <div className="space-y-2.5">
      {/* Main WT Olympic Broadcast Top Bar */}
      <div className="hud-card relative overflow-hidden rounded-2xl border border-white/12 p-3 sm:p-4">
        {/* Top Taegeuk thin accent bar */}
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-[3px]" />

        <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
          {/* LEFT: CHUNG (BLUE - PLAYER) */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#1E6BFF]/35 bg-gradient-to-r from-[#1E6BFF]/22 via-[#1E6BFF]/10 to-transparent px-3.5 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded bg-[#1E6BFF] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
                  CHUNG · 청
                </span>
                <span className="truncate text-xs font-medium text-[#A9B2C3]">
                  {playerBeltLabel}
                </span>
              </div>
              <div className="mt-0.5 truncate text-sm font-bold text-[#F5F2EB] sm:text-base">
                {playerName}
              </div>

              {/* Best-of-3 Round Orbs + 5 Gam-jeom Pips */}
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                {!trainingMode && (
                  <div className="flex items-center gap-1" title="Rounds Won (Best of 3)">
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

                <div className="flex items-center gap-1" title="Gam-jeom Penalties (5 = Round Forfeit)">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#A9B2C3]">
                    GJ
                  </span>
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

            {/* Giant LED Score */}
            <div className="chung-glow flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-[#4C8DFF]/50 bg-[#07142C]/90 sm:h-[72px] sm:w-[72px]">
              <span className="font-score text-3xl font-extrabold leading-none text-white sm:text-4xl">
                {trainingMode ? trainingHits : chungScore}
              </span>
              <span className="mt-0.5 text-[9px] font-semibold tracking-widest text-[#93C5FD]">
                {trainingMode ? 'HITS' : 'PTS'}
              </span>
            </div>
          </div>

          {/* CENTER: ROUND, DIGITAL CLOCK, WEIGHT CLASS & IVR CARD */}
          <div className="flex flex-col items-center justify-center gap-1.5 px-2 text-center">
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-[#F0B93A]/35 bg-[#F0B93A]/12 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F0B93A]">
                {trainingMode
                  ? 'DOJO PSS LAB'
                  : `ROUND ${matchState.currentRound} / 3`}
              </span>
              <span className="rounded-full border border-white/12 bg-white/5 px-2 py-0.5 font-score text-[10px] font-semibold text-[#A9B2C3]">
                {weightClass.label}
              </span>
            </div>

            {/* Clock Readout */}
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
                  ? 'FREE'
                  : isBetweenRounds
                    ? `REST ${Math.ceil(betweenRoundsTimer)}s`
                    : formatClock(currentRound.timeRemainingSec)}
              </span>
            </div>

            {/* IVR Instant Video Replay Card Button (in Match Mode) */}
            {!trainingMode ? (
              <button
                type="button"
                onClick={onRequestIvr}
                disabled={!canRequestIvr}
                className={`group flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold tracking-wide transition-all ${
                  canRequestIvr && reviewableIncident
                    ? 'animate-kihap-pulse cursor-pointer border-[#F0B93A] bg-[#F0B93A]/20 text-[#FFD466] hover:bg-[#F0B93A]/30'
                    : canRequestIvr
                      ? 'cursor-pointer border-sky-400/40 bg-sky-500/12 text-sky-200 hover:border-sky-400 hover:bg-sky-500/20'
                      : 'cursor-not-allowed border-white/10 bg-white/5 text-white/35'
                }`}
                title="World Taekwondo Instant Video Replay Card (retained if appeal succeeds, lost if rejected)"
              >
                <Video className="h-3.5 w-3.5" />
                <span>
                  IVR CARD ({matchState.ivrRemaining.chung})
                  {reviewableIncident && canRequestIvr ? ' · REVIEW!' : ''}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                <Award className="h-3.5 w-3.5" />
                <span>Peak PSS: {trainingBestPower}/100</span>
              </div>
            )}
          </div>

          {/* RIGHT: HONG (RED - AI) */}
          <div className="flex flex-row-reverse items-center justify-between gap-3 rounded-xl border border-[#E63946]/35 bg-gradient-to-l from-[#E63946]/22 via-[#E63946]/10 to-transparent px-3.5 py-2.5">
            <div className="min-w-0 flex-1 text-right">
              <div className="flex items-center justify-end gap-2">
                <span className="truncate text-xs font-medium text-[#A9B2C3]">
                  {aiProfile.rankLabel}
                </span>
                <span className="inline-flex items-center rounded bg-[#E63946] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
                  HONG · 홍
                </span>
              </div>
              <div className="mt-0.5 truncate text-sm font-bold text-[#F5F2EB] sm:text-base">
                {trainingMode ? 'PSS Target Partner' : aiProfile.name}
              </div>

              {/* Best-of-3 Round Orbs + 5 Gam-jeom Pips */}
              <div className="mt-1.5 flex flex-wrap items-center justify-end gap-3">
                <div className="flex items-center gap-1" title="Opponent Gam-jeom Penalties">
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
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#A9B2C3]">
                    GJ
                  </span>
                </div>

                {!trainingMode && (
                  <div className="flex items-center gap-1" title="Rounds Won (Best of 3)">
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

              {/* Stamina Bar */}
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="ml-auto h-full rounded-full bg-gradient-to-l from-[#E63946] to-[#FB7185] transition-all duration-75"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hongFighter.stamina / hongFighter.maxStamina) * 100))}%`,
                  }}
                />
              </div>
            </div>

            {/* Giant LED Score */}
            <div className="hong-glow flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-[#FF5A67]/50 bg-[#2A090F]/90 sm:h-[72px] sm:w-[72px]">
              <span className="font-score text-3xl font-extrabold leading-none text-white sm:text-4xl">
                {trainingMode ? `${activeThreshold}` : hongScore}
              </span>
              <span className="mt-0.5 text-[9px] font-semibold tracking-widest text-[#FCA5A5]">
                {trainingMode ? 'THRESH' : 'PTS'}
              </span>
            </div>
          </div>
        </div>

        {/* Live PSS Electronic Threshold Impact Bar + Rule Warning Strip */}
        <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#F5F2EB]">
              <Zap className="h-3.5 w-3.5 text-[#F0B93A]" />
              <span>PSS IMPACT</span>
            </div>

            {/* Calibrated 0..100 Gauge with threshold notch */}
            <div className="relative h-3.5 flex-1 overflow-hidden rounded-full border border-white/12 bg-[#070A12]">
              <div
                className={`h-full transition-all duration-150 ${
                  lastImpact?.scored
                    ? 'bg-gradient-to-r from-[#1E6BFF] via-[#22C58B] to-[#F0B93A]'
                    : 'bg-gradient-to-r from-slate-600 to-slate-400'
                }`}
                style={{ width: `${impactPower}%` }}
              />
              {/* Threshold marker line */}
              <div
                className="absolute inset-y-0 w-[2px] bg-[#F0B93A] shadow-[0_0_8px_#F0B93A]"
                style={{ left: `${activeThreshold}%` }}
                title={`Calibrated Olympic ${impactTarget === 'head' ? 'Headgear' : 'Hogu'} Threshold: ${activeThreshold}`}
              />
            </div>

            <div className="flex shrink-0 items-center gap-2 font-score text-xs">
              <span
                className={
                  lastImpact?.scored
                    ? 'font-bold text-[#22C58B]'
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
                    lastImpact.scored
                      ? lastImpact.attacker === 'chung'
                        ? 'bg-[#1E6BFF]/25 text-[#93C5FD]'
                        : 'bg-[#E63946]/25 text-[#FCA5A5]'
                      : 'bg-white/10 text-[#A9B2C3]'
                  }`}
                >
                  {lastImpact.scored
                    ? `+${lastImpact.pointsAwarded} ${impactSpec.shortLabel.toUpperCase()}${
                        lastImpact.isCounter ? ' COUNTER' : ''
                      }`
                    : lastImpact.blocked
                      ? 'GUARDED · BELOW PSS'
                      : 'BELOW PSS THRESHOLD'}
                </span>
              )}
            </div>
          </div>

          {/* Live Rule Alerts */}
          <div className="flex flex-wrap items-center gap-1.5">
            {chungFighter.passivityWarning && !trainingMode && (
              <span className="inline-flex animate-pulse items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                <AlertTriangle className="h-3 w-3" />
                PASSIVITY — ENGAGE!
              </span>
            )}
            {chungFighter.cutKickWarning && !trainingMode && (
              <span className="inline-flex animate-pulse items-center gap-1 rounded-md border border-orange-400/50 bg-orange-500/20 px-2 py-0.5 text-[11px] font-bold text-orange-300">
                <ShieldAlert className="h-3 w-3" />
                CUT-KICK &gt;3s WARNING!
              </span>
            )}
            {ptgDanger && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#F0B93A]/50 bg-[#F0B93A]/15 px-2 py-0.5 text-[11px] font-bold text-[#FFD466]">
                <Flame className="h-3 w-3" />
                PTG GAP: {scoreDiff}/12
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
