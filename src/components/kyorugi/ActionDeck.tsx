import { ArrowLeft, ArrowRight, Shield, Wind } from 'lucide-react';
import type { CombatTechniqueId, FighterState } from '../../engine/combat/combatTypes';
import {
  KYORUGI_TECHNIQUES,
  ORDERED_TECHNIQUE_IDS,
} from '../../engine/combat/techniques';

export interface ActionDeckProps {
  chung: FighterState;
  disabled?: boolean;
  highlightTechniqueId?: CombatTechniqueId | null;
  onTriggerTechnique: (id: CombatTechniqueId) => void;
  onHoldControl: (
    control: 'moveLeft' | 'moveRight' | 'guard',
    active: boolean
  ) => void;
  onDashBreak: () => void;
}

export function ActionDeck({
  chung,
  disabled = false,
  highlightTechniqueId = null,
  onTriggerTechnique,
  onHoldControl,
  onDashBreak,
}: ActionDeckProps) {
  const activeTech = chung.action?.techniqueId ?? null;

  return (
    <div className="hud-card rounded-2xl border border-white/10 p-3 sm:p-3.5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        {/* Left Cluster: Tactical Footwork, Guard & Dash-Break */}
        <div className="flex flex-wrap items-center gap-2 xl:shrink-0 xl:border-r xl:border-white/10 xl:pr-3">
          <button
            type="button"
            disabled={disabled}
            onPointerDown={() => onHoldControl('moveLeft', true)}
            onPointerUp={() => onHoldControl('moveLeft', false)}
            onPointerLeave={() => onHoldControl('moveLeft', false)}
            className="flex h-12 min-w-[68px] cursor-pointer flex-col items-center justify-center rounded-xl border border-white/12 bg-white/5 px-2.5 text-xs font-semibold text-[#F5F2EB] transition hover:border-white/30 hover:bg-white/10 active:scale-95 disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4 text-sky-300" />
            <span className="mt-0.5 text-[10px] text-[#A9B2C3]">A / ←</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onPointerDown={() => onHoldControl('guard', true)}
            onPointerUp={() => onHoldControl('guard', false)}
            onPointerLeave={() => onHoldControl('guard', false)}
            className={`flex h-12 min-w-[74px] cursor-pointer flex-col items-center justify-center rounded-xl border px-2.5 text-xs font-semibold transition active:scale-95 disabled:opacity-40 ${
              chung.guard !== 'none'
                ? 'border-[#1E6BFF] bg-[#1E6BFF]/25 text-white'
                : 'border-white/12 bg-white/5 text-[#F5F2EB] hover:border-white/30 hover:bg-white/10'
            }`}
          >
            <Shield className="h-4 w-4 text-[#4C8DFF]" />
            <span className="mt-0.5 text-[10px] text-[#A9B2C3]">S · GUARD</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onPointerDown={() => onHoldControl('moveRight', true)}
            onPointerUp={() => onHoldControl('moveRight', false)}
            onPointerLeave={() => onHoldControl('moveRight', false)}
            className="flex h-12 min-w-[68px] cursor-pointer flex-col items-center justify-center rounded-xl border border-white/12 bg-white/5 px-2.5 text-xs font-semibold text-[#F5F2EB] transition hover:border-white/30 hover:bg-white/10 active:scale-95 disabled:opacity-40"
          >
            <ArrowRight className="h-4 w-4 text-sky-300" />
            <span className="mt-0.5 text-[10px] text-[#A9B2C3]">D / →</span>
          </button>

          <button
            type="button"
            disabled={disabled || chung.dashCooldown > 0}
            onClick={onDashBreak}
            className="flex h-12 min-w-[92px] cursor-pointer flex-col items-center justify-center rounded-xl border border-[#F0B93A]/35 bg-[#F0B93A]/10 px-2.5 text-xs font-bold text-[#FFD466] transition hover:bg-[#F0B93A]/20 active:scale-95 disabled:opacity-40"
          >
            <Wind className="h-4 w-4" />
            <span className="mt-0.5 text-[10px] tracking-wide">
              SPACE · DASH
            </span>
          </button>
        </div>

        {/* Right Cluster: 6 Authentic Kukkiwon/WT Technique Keys (J, K, L, U, I, O) */}
        <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {ORDERED_TECHNIQUE_IDS.map((techId) => {
            const spec = KYORUGI_TECHNIQUES[techId];
            const canAfford = chung.stamina >= spec.staminaCost;
            const isActive = activeTech === techId;
            const isHighlighted = highlightTechniqueId === techId;

            return (
              <button
                key={techId}
                type="button"
                disabled={disabled || !canAfford}
                onClick={() => onTriggerTechnique(techId)}
                title={`${spec.romanization} (${spec.hangul}) — ${spec.tacticalNote}`}
                className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border px-2.5 py-2 text-left transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${
                  isActive
                    ? 'border-[#F0B93A] bg-[#F0B93A]/20 shadow-[0_0_20px_-6px_#F0B93A]'
                    : isHighlighted
                      ? 'animate-kihap-pulse border-[#22C58B] bg-[#22C58B]/15'
                      : 'border-white/12 bg-[#0D1422]/90 hover:border-white/30 hover:bg-[#162033]'
                }`}
              >
                {/* Top row: Hotkey + Point badge */}
                <div className="flex items-center justify-between gap-1">
                  <kbd className="inline-flex h-5 w-5 items-center justify-center rounded border border-white/20 bg-white/10 font-score text-[11px] font-bold text-white">
                    {spec.hotkey}
                  </kbd>
                  <span
                    className="rounded px-1.5 py-0.5 font-score text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: `${spec.accentColor}CC` }}
                  >
                    {spec.points}PT
                  </span>
                </div>

                {/* Technique Name */}
                <div className="mt-1.5">
                  <div className="truncate text-xs font-bold text-[#F5F2EB]">
                    {spec.shortLabel}
                  </div>
                  <div className="font-korean truncate text-[10px] text-[#A9B2C3]">
                    {spec.hangul}
                  </div>
                </div>

                {/* Target + Stamina micro-footer */}
                <div className="mt-1.5 flex items-center justify-between text-[9px] font-semibold uppercase tracking-wider text-[#A9B2C3]">
                  <span>
                    {spec.isTurning ? 'SPIN ' : ''}
                    {spec.target === 'head' ? 'HEAD' : 'HOGU'}
                  </span>
                  <span className={canAfford ? 'text-sky-300' : 'text-red-400'}>
                    -{spec.staminaCost} SP
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
