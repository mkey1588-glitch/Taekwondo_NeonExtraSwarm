import { Clock, Play, Shield, Star, Swords, Trophy } from 'lucide-react';
import type { OlympicWeightClass } from '../../types/taekwondo';
import type { AiArchetypeId } from '../../engine/combat/combatTypes';
import { AI_ARCHETYPE_LIST } from '../../engine/combat/aiBrains';

export interface MatchSetupPanelProps {
  weightClasses: OlympicWeightClass[];
  selectedWeightClassId: string;
  onSelectWeightClass: (id: string) => void;
  selectedAiId: AiArchetypeId;
  onSelectAi: (id: AiArchetypeId) => void;
  roundDurationSec: 45 | 60 | 120;
  onSelectRoundDuration: (sec: 45 | 60 | 120) => void;
  olympicRating: number;
  wins: number;
  losses: number;
  onStartMatch: () => void;
}

export function MatchSetupPanel({
  weightClasses,
  selectedWeightClassId,
  onSelectWeightClass,
  selectedAiId,
  onSelectAi,
  roundDurationSec,
  onSelectRoundDuration,
  olympicRating,
  wins,
  losses,
  onStartMatch,
}: MatchSetupPanelProps) {
  const selectedWeight =
    weightClasses.find((w) => w.id === selectedWeightClassId) ?? weightClasses[0];

  return (
    <div className="space-y-4">
      {/* Top Olympic Arena Banner */}
      <div className="hud-card relative overflow-hidden rounded-2xl p-5 sm:p-6">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-[3px]" />
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F0B93A]/35 bg-[#F0B93A]/12 px-3 py-1 text-[11px] font-bold tracking-wider text-[#FFD466]">
              <Trophy className="h-3.5 w-3.5" />
              WORLD TAEKWONDO BEST-OF-3 OLYMPIC RULES
            </div>
            <h2 className="font-display-regal mt-2 text-2xl font-bold text-[#F5F2EB] sm:text-3xl">
              ENTER THE 8M × 8M OLYMPIC OCTAGON
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#A9B2C3] sm:text-sm">
              Compete under live PSS electronic impact thresholds, 1–5pt WT scoring, 12-point PTG,
              5 Gam-jeom forfeiture, boundary line enforcement, and official Instant Video Replay (IVR).
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="rounded-xl border border-white/10 bg-[#0A0F1A] px-4 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#A9B2C3]">
                Olympic Elo
              </div>
              <div className="font-score text-xl font-extrabold text-[#FFD466]">
                {olympicRating}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0A0F1A] px-4 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#A9B2C3]">
                Career Record
              </div>
              <div className="font-score text-xl font-extrabold text-white">
                <span className="text-emerald-400">{wins}W</span>
                <span className="mx-1 text-white/30">-</span>
                <span className="text-rose-400">{losses}L</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Setup Grid: Left = AI Archetype Tournament Ladder, Right = Weight Class & Round Rules */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
        {/* AI Archetype Selector */}
        <div className="hud-card rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Swords className="h-4 w-4 text-[#E63946]" />
              <h3 className="font-display-regal text-base font-bold text-[#F5F2EB]">
                SELECT OPPONENT ARCHETYPE (HONG · 홍)
              </h3>
            </div>
            <span className="text-[11px] font-medium text-[#A9B2C3]">
              4 Tournament Tiers
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {AI_ARCHETYPE_LIST.map((ai) => {
              const isSelected = ai.id === selectedAiId;
              return (
                <button
                  key={ai.id}
                  type="button"
                  onClick={() => onSelectAi(ai.id)}
                  className={`group flex cursor-pointer flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                    isSelected
                      ? 'hong-glow border-[#E63946] bg-gradient-to-br from-[#E63946]/20 to-[#111722]'
                      : 'border-white/10 bg-[#0A0F1A]/90 hover:border-white/25 hover:bg-[#131C2E]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-korean text-xs font-semibold text-[#FFD466]">
                        {ai.koreanTitle}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${
                              i < ai.difficultyStars
                                ? 'fill-[#F0B93A] text-[#F0B93A]'
                                : 'text-white/15'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-1 text-base font-bold text-[#F5F2EB]">
                      {ai.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#A9B2C3]">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full border border-white/40"
                        style={{ backgroundColor: ai.beltColor }}
                      />
                      <span>{ai.rankLabel}</span>
                      <span className="font-score text-[#FFD466]">· {ai.eloRating} Elo</span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#A9B2C3]">
                      {ai.description}
                    </p>
                  </div>

                  <div className="mt-3 rounded-lg border border-white/8 bg-black/30 px-2.5 py-1.5 text-[11px] font-medium text-sky-300">
                    Style: {ai.tacticalStyle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Weight Class, Round Clock & Launch Button */}
        <div className="hud-card flex flex-col justify-between rounded-2xl p-5">
          <div className="space-y-5">
            {/* Weight Class Grid */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-[#1E6BFF]" />
                  <h3 className="font-display-regal text-sm font-bold text-[#F5F2EB]">
                    OLYMPIC WEIGHT DIVISION
                  </h3>
                </div>
                {selectedWeight && (
                  <span className="font-score text-[11px] text-[#A9B2C3]">
                    PSS Hogu {selectedWeight.pssHoguThreshold} · Head {selectedWeight.pssHeadThreshold}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                {weightClasses.map((wc) => {
                  const active = wc.id === selectedWeightClassId;
                  return (
                    <button
                      key={wc.id}
                      type="button"
                      onClick={() => onSelectWeightClass(wc.id)}
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                        active
                          ? 'border-[#1E6BFF] bg-[#1E6BFF]/22 text-white'
                          : 'border-white/10 bg-[#0A0F1A] text-[#A9B2C3] hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <div className="font-score text-xs font-extrabold">{wc.label}</div>
                      <div className="mt-0.5 text-[10px] opacity-75">
                        PSS {wc.pssHoguThreshold}/{wc.pssHeadThreshold}
                      </div>
                    </button>
                  );
                })}
              </div>
              {selectedWeight && (
                <p className="mt-2 text-[11px] text-[#A9B2C3]">
                  {selectedWeight.archetypeNote}
                </p>
              )}
            </div>

            {/* Round Duration Toggle */}
            <div>
              <div className="mb-2 flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#F0B93A]" />
                <h3 className="font-display-regal text-sm font-bold text-[#F5F2EB]">
                  ROUND DURATION (BEST OF 3)
                </h3>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { sec: 45 as const, label: '0:45', sub: 'Blitz' },
                    { sec: 60 as const, label: '1:00', sub: 'Arcade Default' },
                    { sec: 120 as const, label: '2:00', sub: 'Olympic Authentic' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.sec}
                    type="button"
                    onClick={() => onSelectRoundDuration(opt.sec)}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-center transition ${
                      roundDurationSec === opt.sec
                        ? 'border-[#F0B93A] bg-[#F0B93A]/20 text-[#FFD466]'
                        : 'border-white/10 bg-[#0A0F1A] text-[#A9B2C3] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <div className="font-score text-sm font-extrabold">{opt.label}</div>
                    <div className="text-[10px] opacity-80">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Launch Bout CTA */}
          <div className="mt-6 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onStartMatch}
              className="gold-glow flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#1E6BFF] via-[#3B82F6] to-[#F0B93A] px-6 py-3.5 text-sm font-extrabold tracking-wider text-white shadow-xl transition hover:brightness-110 active:scale-[0.99]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>START OLYMPIC BOUT · 시작 (SI-JAK!)</span>
            </button>
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[#A9B2C3]">
              <span>Move: A/D or ←/→</span>
              <span>·</span>
              <span>Guard: S</span>
              <span>·</span>
              <span>Dash: Space</span>
              <span>·</span>
              <span>Attacks: J K L U I O</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
