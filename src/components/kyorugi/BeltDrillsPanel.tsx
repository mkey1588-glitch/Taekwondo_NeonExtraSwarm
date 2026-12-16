import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crosshair,
  Footprints,
  Play,
  Shield,
  Sparkles,
  Star,
  Swords,
  Video,
} from 'lucide-react';
import type {
  BeltDrillDefinition,
  BeltRankId,
  BlockMoveId,
  CombatMoveId,
  DrillPillar,
  FeintId,
  FootworkId,
  KukkiwonVideoRef,
} from '../../types/taekwondo';
import {
  BELT_DRILLS,
  COMBO_CATALOG,
  COMBAT_MOVE_LABELS,
  getBlockById,
  getFeintById,
  getFootworkById,
} from '../../data/combatCurriculum';
import { KukkiwonVideoEmbed } from '../common/KukkiwonVideoEmbed';
import {
  BELT_VISUALS,
  GEUP_BELT_IDS,
  useDojangStore,
} from '../../store/useDojangStore';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import {
  classifyDistanceZone,
  DISTANCE_ZONE_META,
  getMoveDisplayMeta,
} from '../../engine/combat/techniques';

export interface BeltDrillsPanelProps {
  activeDrill: BeltDrillDefinition;
  onSelectDrill: (drill: BeltDrillDefinition) => void;
  drillStepIndex: number;
  drillRepsCompleted: number;
  drillMistakes: number;
  distanceMeters: number;
  isDemoPlaying: boolean;
  onToggleDemo: () => void;
  onResetDrill: () => void;
  lastFeedback: {
    tone: 'good' | 'warn' | 'complete';
    text: string;
  } | null;
}

const ALL_DRILL_BELTS: BeltRankId[] = [...GEUP_BELT_IDS, '1-dan'];

export function BeltDrillsPanel({
  activeDrill,
  onSelectDrill,
  drillStepIndex,
  drillRepsCompleted,
  drillMistakes,
  distanceMeters,
  isDemoPlaying,
  onToggleDemo,
  onResetDrill,
  lastFeedback,
}: BeltDrillsPanelProps) {
  const { locale, t, lt } = useI18n();
  const { state: dojangState } = useDojangStore();

  const [selectedBeltFilter, setSelectedBeltFilter] = useState<BeltRankId | 'all'>(
    'all'
  );
  const [selectedPillar, setSelectedPillar] = useState<DrillPillar | 'all'>('all');
  const [showKukkiwonRef, setShowKukkiwonRef] = useState(false);

  const filteredDrills = useMemo(() => {
    return BELT_DRILLS.filter((d) => {
      const beltMatch =
        selectedBeltFilter === 'all' ||
        (selectedBeltFilter === '1-dan'
          ? d.beltLevel.endsWith('-dan')
          : d.beltLevel === selectedBeltFilter);
      const pillarMatch = selectedPillar === 'all' || d.pillar === selectedPillar;
      return beltMatch && pillarMatch;
    });
  }, [selectedBeltFilter, selectedPillar]);

  const linkedCombo = useMemo(
    () =>
      activeDrill.comboId
        ? COMBO_CATALOG.find((c) => c.id === activeDrill.comboId) ?? null
        : null,
    [activeDrill.comboId]
  );

  const drillVideoRef = useMemo<KukkiwonVideoRef | null>(() => {
    if (linkedCombo?.kukkiwonVideo) return linkedCombo.kukkiwonVideo;
    for (const mv of activeDrill.requiredMoves) {
      const fw = getFootworkById(mv as FootworkId);
      if (fw?.kukkiwonVideo) return fw.kukkiwonVideo;
      const fe = getFeintById(mv as FeintId);
      if (fe?.kukkiwonVideo) return fe.kukkiwonVideo;
      const bk = getBlockById(mv as BlockMoveId);
      if (bk?.kukkiwonVideo) return bk.kukkiwonVideo;
    }
    return null;
  }, [linkedCombo, activeDrill.requiredMoves]);

  const activeSequence: CombatMoveId[] = linkedCombo
    ? linkedCombo.sequence
    : activeDrill.requiredMoves;

  const zone = classifyDistanceZone(distanceMeters);
  const zoneMeta = DISTANCE_ZONE_META[zone];
  const targetZoneMeta = activeDrill.targetDistance
    ? DISTANCE_ZONE_META[activeDrill.targetDistance]
    : null;
  const inTargetDistance =
    !activeDrill.targetDistance || zone === activeDrill.targetDistance;

  const completionRecord = dojangState.completedDrills[activeDrill.id];
  const completedCount = Object.keys(dojangState.completedDrills).length;

  return (
    <div className="space-y-3">
      {/* Active Drill Objective & Step-by-Step Progress Card */}
      <div className="hud-card rounded-2xl border border-[#F0B93A]/30 p-4">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#F0B93A]/40 bg-[#F0B93A]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FFD466]">
                {activeDrill.pillar === 'footwork'
                  ? t('kyorugi.drillsPillarFootwork')
                  : activeDrill.pillar === 'blocking'
                    ? t('kyorugi.drillsPillarBlocking')
                    : t('kyorugi.drillsPillarCombo')}
              </span>
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-bold text-[#F5F2EB]">
                {locale === 'zh'
                  ? BELT_VISUALS[activeDrill.beltLevel]?.shortNameZh ?? activeDrill.beltLevel
                  : BELT_VISUALS[activeDrill.beltLevel]?.shortName ?? activeDrill.beltLevel}
              </span>
              <KoreanTerm
                hangul={activeDrill.hangul}
                romanization={activeDrill.romanization}
                size="xs"
                variant="pill"
              />
              <span className="inline-flex items-center gap-1 font-score text-[11px] font-bold text-[#FFD466]">
                <Award className="h-3.5 w-3.5" /> +{activeDrill.xpReward} XP
              </span>
            </div>

            <h3 className="mt-1.5 text-lg font-bold text-[#F5F2EB]">
              {lt(activeDrill.name)}
            </h3>
            <p className="mt-0.5 text-xs text-[#A9B2C3]">{lt(activeDrill.objective)}</p>
          </div>

          {/* Rep Progress + 3D Demo Trigger */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-xl border border-white/12 bg-[#0A0F1A] px-3.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-[#A9B2C3]">
                {locale === 'zh' ? '完成进度' : 'REPS'}
              </div>
              <div className="font-score text-lg font-extrabold text-emerald-400">
                {drillRepsCompleted} / {activeDrill.targetReps}
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleDemo}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-extrabold transition ${
                isDemoPlaying
                  ? 'border-[#F0B93A] bg-[#F0B93A]/25 text-[#FFD466]'
                  : 'border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
              }`}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {isDemoPlaying
                ? locale === 'zh'
                  ? '停止 3D 示范'
                  : 'Stop 3D Demo'
                : locale === 'zh'
                  ? '3D 动作示范'
                  : '3D Demo'}
            </button>

            {drillVideoRef && (
              <button
                type="button"
                onClick={() => setShowKukkiwonRef((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  showKukkiwonRef
                    ? 'border-[#F0B93A] bg-[#F0B93A]/20 text-[#FFD466]'
                    : 'border-white/15 bg-white/5 text-[#F5F2EB] hover:border-[#F0B93A]/50'
                }`}
              >
                <Video className="h-3.5 w-3.5 text-[#F0B93A]" />
                {locale === 'zh' ? '国技院原片对照' : locale === 'ko' ? '국기원 참고' : 'Kukkiwon Ref'}
              </button>
            )}

            <button
              type="button"
              onClick={onResetDrill}
              className="cursor-pointer rounded-xl border border-white/12 bg-white/5 px-3 py-2.5 text-xs font-semibold text-[#A9B2C3] hover:text-white"
            >
              {t('common.reset')}
            </button>
          </div>
        </div>

        {/* Live Required Move Chain + Target Distance Telemetry */}
        <div className="mt-3 flex flex-col gap-2.5 border-t border-white/10 pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {activeSequence.map((moveId, idx) => {
              const meta = getMoveDisplayMeta(moveId);
              const labelInfo = COMBAT_MOVE_LABELS[moveId];
              const isDone = idx < drillStepIndex;
              const isCurrent = idx === drillStepIndex;
              return (
                <div key={`${moveId}-${idx}`} className="flex items-center gap-1.5">
                  <div
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                      isDone
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300'
                        : isCurrent
                          ? 'border-[#F0B93A] bg-[#F0B93A]/20 text-[#FFD466] shadow-[0_0_16px_-6px_#F0B93A]'
                          : 'border-white/10 bg-white/5 text-[#A9B2C3]'
                    }`}
                  >
                    <kbd className="rounded bg-black/45 px-1 font-score text-[10px] text-white">
                      {meta.hotkey}
                    </kbd>
                    <span>{labelInfo ? lt(labelInfo.name) : lt(meta.name)}</span>
                    {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                  </div>
                  {idx < activeSequence.length - 1 && (
                    <span className="text-xs font-bold text-[#A9B2C3]">→</span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {targetZoneMeta && (
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                  inTargetDistance
                    ? 'border-emerald-400/50 bg-emerald-500/18 text-emerald-300'
                    : 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
                {locale === 'zh' ? '目标区' : 'Target'}: {lt(targetZoneMeta.label)} ·{' '}
                {distanceMeters.toFixed(2)}m ({lt(zoneMeta.label)})
              </span>
            )}
            {completionRecord && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#F0B93A]/35 bg-[#F0B93A]/12 px-2 py-1 text-[11px] font-bold text-[#FFD466]">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3 w-3 ${
                      i < completionRecord.stars
                        ? 'fill-[#F0B93A] text-[#F0B93A]'
                        : 'text-white/20'
                    }`}
                  />
                ))}
                {completionRecord.bestAccuracy}%
              </span>
            )}
            {drillMistakes > 0 && (
              <span className="font-score text-[11px] text-amber-300">
                {locale === 'zh' ? `失误 ${drillMistakes}` : `Misses: ${drillMistakes}`}
              </span>
            )}
          </div>
        </div>

        {lastFeedback && (
          <div
            className={`mt-2.5 rounded-xl border px-3 py-2 text-xs font-bold ${
              lastFeedback.tone === 'complete'
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : lastFeedback.tone === 'good'
                  ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                  : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
            }`}
          >
            {lastFeedback.text}
          </div>
        )}

        {showKukkiwonRef && drillVideoRef && (
          <div className="mt-3 border-t border-white/10 pt-3">
            <KukkiwonVideoEmbed
              video={drillVideoRef}
              activeRatio={
                activeSequence.length > 0
                  ? Math.min(0.95, (drillStepIndex + 0.5) / activeSequence.length)
                  : 0.5
              }
              compact
            />
          </div>
        )}
      </div>

      {/* White → Black Belt Curriculum Selector (ALL 10 Geup + Dan + 3 Pillars) */}
      <div className="hud-card rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display-regal text-base font-bold text-[#F5F2EB]">
              {t('kyorugi.drillsTitle')}
            </h3>
            <p className="text-[11px] text-[#A9B2C3]">
              {locale === 'zh'
                ? `覆盖白带10级至黑带全阶考级基本功（已完成 ${completedCount}/${BELT_DRILLS.length} 项）`
                : `Full 10th Geup White → 1st Geup Red-Black → Black Belt Dan Curriculum (${completedCount}/${BELT_DRILLS.length} completed)`}
            </p>
          </div>

          {/* 3 Pillar Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all' as const, label: t('common.all'), icon: Sparkles },
                { id: 'footwork' as const, label: t('kyorugi.drillsPillarFootwork'), icon: Footprints },
                { id: 'blocking' as const, label: t('kyorugi.drillsPillarBlocking'), icon: Shield },
                { id: 'combo' as const, label: t('kyorugi.drillsPillarCombo'), icon: Swords },
              ] as const
            ).map((p) => {
              const Icon = p.icon;
              const active = selectedPillar === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPillar(p.id)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? 'bg-[#1E6BFF] text-white'
                      : 'border border-white/10 bg-white/5 text-[#A9B2C3] hover:text-white'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Complete 10-Geup + Dan Belt Filter Strip (NO skipped striped belts!) */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedBeltFilter('all')}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              selectedBeltFilter === 'all'
                ? 'bg-[#F0B93A] text-[#090C12]'
                : 'border border-white/10 bg-white/5 text-[#A9B2C3] hover:text-white'
            }`}
          >
            {t('common.all')} ({BELT_DRILLS.length})
          </button>

          {ALL_DRILL_BELTS.map((bId) => {
            const vis = BELT_VISUALS[bId];
            const active = selectedBeltFilter === bId;
            return (
              <button
                key={bId}
                type="button"
                onClick={() => setSelectedBeltFilter(bId)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'border-[#F0B93A] bg-[#F0B93A]/20 text-white'
                    : 'border-white/10 bg-[#0A0F1A] text-[#A9B2C3] hover:border-white/30 hover:text-white'
                }`}
              >
                {/* Mini authentic solid / striped belt swatch */}
                <span
                  className="relative inline-block h-2.5 w-5 overflow-hidden rounded-xs border border-white/25"
                  style={{ backgroundColor: vis.primaryColor }}
                >
                  {vis.stripeColor && (
                    <span
                      className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2"
                      style={{ backgroundColor: vis.stripeColor }}
                    />
                  )}
                </span>
                <span>
                  {bId === '1-dan'
                    ? locale === 'zh'
                      ? '黑带段位'
                      : 'Black Dan'
                    : locale === 'zh'
                      ? vis.shortNameZh
                      : vis.shortName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Drill Cards Grid */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDrills.map((drill) => {
            const vis = BELT_VISUALS[drill.beltLevel];
            const rec = dojangState.completedDrills[drill.id];
            const isSelected = drill.id === activeDrill.id;
            return (
              <button
                key={drill.id}
                type="button"
                onClick={() => onSelectDrill(drill)}
                className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? 'border-[#F0B93A] bg-[#F0B93A]/14 shadow-[0_0_20px_-8px_#F0B93A]'
                    : 'border-white/10 bg-[#0A0F1A]/90 hover:border-white/25 hover:bg-[#131C2E]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="relative inline-block h-2.5 w-5 overflow-hidden rounded-xs border border-white/25"
                        style={{ backgroundColor: vis?.primaryColor ?? '#111622' }}
                      >
                        {vis?.stripeColor && (
                          <span
                            className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2"
                            style={{ backgroundColor: vis.stripeColor }}
                          />
                        )}
                      </span>
                      <span className="text-[10px] font-bold text-[#A9B2C3]">
                        {locale === 'zh' ? vis?.shortNameZh : vis?.shortName}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3 w-3 ${
                            rec && i < rec.stars
                              ? 'fill-[#F0B93A] text-[#F0B93A]'
                              : 'text-white/15'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-[#F5F2EB]">
                    {lt(drill.name)}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[#A9B2C3]">
                    {lt(drill.description)}
                  </p>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[10px] font-bold">
                  <span className="uppercase text-sky-300">{drill.pillar}</span>
                  <span className="font-score text-[#FFD466]">+{drill.xpReward} XP</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
