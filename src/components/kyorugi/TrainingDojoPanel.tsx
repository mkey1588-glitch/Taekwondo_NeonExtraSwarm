import { CheckCircle2, Crosshair, Dumbbell, Sparkles, Target } from 'lucide-react';
import type {
  CombatTechniqueId,
  PssImpactEvent,
  TrainingPartnerMode,
} from '../../engine/combat/combatTypes';
import {
  classifyDistanceZone,
  DISTANCE_ZONE_META,
  KYORUGI_TECHNIQUES,
} from '../../engine/combat/techniques';

export interface TrainingComboDrill {
  id: string;
  title: string;
  korean: string;
  description: string;
  sequence: CombatTechniqueId[];
  xpBonus: number;
}

export const TRAINING_DRILLS: TrainingComboDrill[] = [
  {
    id: 'spacing-control',
    title: 'Olympic Spacing Control',
    korean: '거리 조절 콤보',
    description: 'Check distance with Lead Cut-Kick, then whip into a Hogu Roundhouse.',
    sequence: ['cut-kick', 'body-kick'],
    xpBonus: 35,
  },
  {
    id: 'level-change',
    title: 'Hogu-to-Head Level Change',
    korean: '상하단 페인트',
    description: 'Drop opponent guard with a fast Body Punch, then snap an Olympic Head Kick!',
    sequence: ['punch', 'head-kick'],
    xpBonus: 45,
  },
  {
    id: 'spin-counter',
    title: '4-Point Back Kick Drill',
    korean: '뒤차기 반격',
    description: 'Set rhythm with Dollyeo-chagi, then unleash a turning Dwit-chagi (4 pts)!',
    sequence: ['body-kick', 'turn-body-kick'],
    xpBonus: 55,
  },
  {
    id: 'gold-medal-5pt',
    title: 'Gold Medal 5-Point Highlight',
    korean: '뒤후려차기 피니시',
    description: 'Cut-kick push into an explosive 360° Spinning Hook Kick to Headgear (5 pts)!',
    sequence: ['cut-kick', 'turn-head-kick'],
    xpBonus: 70,
  },
];

export interface TrainingDojoPanelProps {
  partnerMode: TrainingPartnerMode;
  onChangePartnerMode: (mode: TrainingPartnerMode) => void;
  distanceMeters: number;
  pssThresholds: { body: number; head: number };
  lastImpact: PssImpactEvent | null;
  activeDrillId: string;
  drillStepIndex: number;
  completedDrillIds: string[];
  onSelectDrill: (drillId: string) => void;
}

export function TrainingDojoPanel({
  partnerMode,
  onChangePartnerMode,
  distanceMeters,
  pssThresholds,
  lastImpact,
  activeDrillId,
  drillStepIndex,
  completedDrillIds,
  onSelectDrill,
}: TrainingDojoPanelProps) {
  const zone = classifyDistanceZone(distanceMeters);
  const zoneMeta = DISTANCE_ZONE_META[zone];
  const activeDrill =
    TRAINING_DRILLS.find((d) => d.id === activeDrillId) ?? TRAINING_DRILLS[0];

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
      {/* 1. Partner Behavior & Distance Zone Telemetry */}
      <div className="hud-card rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FFD466]">
            <Crosshair className="h-4 w-4" />
            Live Range & Partner
          </div>
          <span
            className="rounded-full px-2.5 py-0.5 font-score text-[11px] font-bold"
            style={{
              backgroundColor: `${zoneMeta.color}22`,
              color: zoneMeta.color,
              border: `1px solid ${zoneMeta.color}55`,
            }}
          >
            {distanceMeters.toFixed(2)}m · {zoneMeta.label}
          </span>
        </div>

        <p className="mt-2 text-xs text-[#A9B2C3]">{zoneMeta.hint}</p>

        {/* Partner Mode Toggle */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'passive', label: 'Target' },
              { id: 'guard', label: 'Guarding' },
              { id: 'spar', label: 'Light Spar' },
            ] as Array<{ id: TrainingPartnerMode; label: string }>
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangePartnerMode(m.id)}
              className={`cursor-pointer rounded-lg px-2 py-1.5 text-xs font-bold transition ${
                partnerMode === m.id
                  ? 'bg-[#1E6BFF] text-white'
                  : 'border border-white/10 bg-white/5 text-[#A9B2C3] hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Calibrated PSS Impact Breakdown */}
      <div className="hud-card rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
            <Target className="h-4 w-4" />
            PSS Calibration Telemetry
          </div>
          <span className="font-score text-[11px] text-[#A9B2C3]">
            Hogu {pssThresholds.body} · Head {pssThresholds.head}
          </span>
        </div>

        {lastImpact ? (
          <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-white/10 bg-[#0A0F1A] p-2">
              <div className="text-[10px] text-[#A9B2C3]">IMPACT</div>
              <div
                className={`font-score text-lg font-extrabold ${
                  lastImpact.scored ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {lastImpact.power}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#0A0F1A] p-2">
              <div className="text-[10px] text-[#A9B2C3]">SWEET SPOT</div>
              <div className="font-score text-lg font-extrabold text-sky-300">
                {Math.round(lastImpact.sweetSpotRatio * 100)}%
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#0A0F1A] p-2">
              <div className="text-[10px] text-[#A9B2C3]">RESULT</div>
              <div className="font-score text-sm font-extrabold text-white">
                {lastImpact.scored ? `+${lastImpact.pointsAwarded} PT` : 'NO PT'}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-dashed border-white/15 bg-white/3 p-3 text-center text-xs text-[#A9B2C3]">
            Strike the partner using <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">J</kbd>–<kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">O</kbd> to inspect sweet-spot ratio & PSS impact threshold!
          </div>
        )}
      </div>

      {/* 3. Interactive Combo Drills */}
      <div className="hud-card rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
            <Dumbbell className="h-4 w-4" />
            Technique Combo Drill
          </div>
          <span className="inline-flex items-center gap-1 font-score text-[11px] font-bold text-[#FFD466]">
            <Sparkles className="h-3 w-3" /> +{activeDrill.xpBonus} XP
          </span>
        </div>

        {/* Drill selector pills */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {TRAINING_DRILLS.map((drill, idx) => {
            const done = completedDrillIds.includes(drill.id);
            const selected = drill.id === activeDrill.id;
            return (
              <button
                key={drill.id}
                type="button"
                onClick={() => onSelectDrill(drill.id)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  selected
                    ? 'bg-emerald-500 text-[#07110D]'
                    : done
                      ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                      : 'border border-white/10 bg-white/5 text-[#A9B2C3] hover:text-white'
                }`}
              >
                {done && <CheckCircle2 className="h-3 w-3" />}
                #{idx + 1}
              </button>
            );
          })}
        </div>

        {/* Active Combo Prompt Chain */}
        <div className="mt-2.5 flex items-center gap-2">
          {activeDrill.sequence.map((techId, idx) => {
            const spec = KYORUGI_TECHNIQUES[techId];
            const isCompletedStep = idx < drillStepIndex;
            const isCurrentStep = idx === drillStepIndex;
            return (
              <div key={`${techId}-${idx}`} className="flex items-center gap-2">
                <div
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                    isCompletedStep
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300'
                      : isCurrentStep
                        ? 'border-[#F0B93A] bg-[#F0B93A]/20 text-[#FFD466]'
                        : 'border-white/10 bg-white/5 text-[#A9B2C3]'
                  }`}
                >
                  <kbd className="rounded bg-black/40 px-1 font-score text-[10px]">
                    {spec.hotkey}
                  </kbd>
                  <span>{spec.shortLabel}</span>
                </div>
                {idx < activeDrill.sequence.length - 1 && (
                  <span className="text-xs font-bold text-[#A9B2C3]">→</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
