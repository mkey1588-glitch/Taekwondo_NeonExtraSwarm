import { Footprints, Shield, Sparkles, Swords } from 'lucide-react';
import type {
  BlockZone,
  CombatAttackId,
  CombatMoveId,
  FeintId,
  FootworkId,
} from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import type { FighterState } from '../../engine/combat/combatTypes';
import {
  COMBAT_ATTACKS,
  FEINT_PHYSICS,
  FOOTWORK_PHYSICS,
  ORDERED_ATTACK_IDS,
  ORDERED_FEINT_IDS,
  ORDERED_FOOTWORK_IDS,
} from '../../engine/combat/techniques';

export interface ActionDeckProps {
  chung: FighterState;
  disabled?: boolean;
  highlightMoveId?: CombatMoveId | null;
  onTriggerAttack: (id: CombatAttackId) => void;
  onTriggerFootwork: (id: FootworkId) => void;
  onTriggerFeint: (id: FeintId) => void;
  onHoldBlock: (zone: BlockZone | null) => void;
}

export function ActionDeck({
  chung,
  disabled = false,
  highlightMoveId = null,
  onTriggerAttack,
  onTriggerFootwork,
  onTriggerFeint,
  onHoldBlock,
}: ActionDeckProps) {
  const { locale, t, lt } = useI18n();
  const activeAttack = chung.action?.attackId ?? null;
  const activeFootwork = chung.footwork?.id ?? null;
  const activeFeint = chung.feint?.id ?? null;

  const blockZones: Array<{
    zone: BlockZone;
    moveId: CombatMoveId;
    label: string;
    hangul: string;
    hotkey: string;
    color: string;
  }> = [
    {
      zone: 'high',
      moveId: 'block-high',
      label: t('kyorugi.blockHigh'),
      hangul: '얼굴막기',
      hotkey: '1/R',
      color: '#A855F7',
    },
    {
      zone: 'mid',
      moveId: 'block-mid',
      label: t('kyorugi.blockMid'),
      hangul: '몸통막기',
      hotkey: '2/F',
      color: '#3B82F6',
    },
    {
      zone: 'low',
      moveId: 'block-low',
      label: t('kyorugi.blockLow'),
      hangul: '아래막기',
      hotkey: '3/V',
      color: '#22D3EE',
    },
  ];

  return (
    <div className="hud-card space-y-3 rounded-2xl border border-white/10 p-3 sm:p-4">
      {/* Row 1: 9 Tactical Footworks + 3 Feints + 3-Zone Active Block */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.45fr_1fr]">
        {/* 9 Tactical Footwork Pad */}
        <div className="rounded-xl border border-white/10 bg-[#0A0F1A]/80 p-2.5">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
              <Footprints className="h-3.5 w-3.5" />
              <span>{t('kyorugi.footworkPad')}</span>
            </div>
            <span className="font-score text-[10px] text-[#A9B2C3]">
              {chung.stanceSide === 'left'
                ? locale === 'zh'
                  ? '左前架 (Orthodox)'
                  : 'Left Lead'
                : locale === 'zh'
                  ? '右前架 (Southpaw)'
                  : 'Right Lead'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-9">
            {ORDERED_FOOTWORK_IDS.map((fwId) => {
              const fw = FOOTWORK_PHYSICS[fwId];
              const canAfford = chung.stamina >= fw.staminaCost;
              const isActive = activeFootwork === fwId;
              const isHighlighted = highlightMoveId === fwId;

              return (
                <button
                  key={fwId}
                  type="button"
                  disabled={disabled || !canAfford}
                  onClick={() => onTriggerFootwork(fwId)}
                  title={`${lt(fw.name)} (${fw.hangul})`}
                  className={`flex min-h-[38px] cursor-pointer flex-col items-center justify-between rounded-lg border px-1.5 py-1.5 text-center transition active:scale-95 disabled:opacity-40 ${
                    isActive
                      ? 'border-sky-400 bg-sky-500/25 text-white'
                      : isHighlighted
                        ? 'animate-kihap-pulse border-[#22C58B] bg-[#22C58B]/20 text-white'
                        : 'border-white/10 bg-white/[0.04] text-[#F5F2EB] hover:border-sky-400/50 hover:bg-sky-500/12'
                  }`}
                >
                  <kbd className="rounded bg-black/40 px-1 font-score text-[9px] font-bold text-sky-300">
                    {fw.hotkey}
                  </kbd>
                  <span className="mt-1 truncate text-[10px] font-bold leading-tight">
                    {lt(fw.shortName)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Feints + 3-Zone Active Blocking */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {/* 3 Feints */}
          <div className="rounded-xl border border-white/10 bg-[#0A0F1A]/80 p-2.5">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FFD466]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t('kyorugi.feintPad')}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {ORDERED_FEINT_IDS.map((fId) => {
                const fe = FEINT_PHYSICS[fId];
                const isActive = activeFeint === fId;
                const isHighlighted = highlightMoveId === fId;
                return (
                  <button
                    key={fId}
                    type="button"
                    disabled={disabled || chung.stamina < fe.staminaCost}
                    onClick={() => onTriggerFeint(fId)}
                    title={`${lt(fe.name)} (${fe.hangul})`}
                    className={`flex min-h-[38px] cursor-pointer flex-col items-center justify-between rounded-lg border px-1.5 py-1.5 text-center transition active:scale-95 disabled:opacity-40 ${
                      isActive
                        ? 'border-[#F0B93A] bg-[#F0B93A]/25 text-white'
                        : isHighlighted
                          ? 'animate-kihap-pulse border-[#22C58B] bg-[#22C58B]/20 text-white'
                          : 'border-white/10 bg-white/[0.04] text-[#F5F2EB] hover:border-[#F0B93A]/50 hover:bg-[#F0B93A]/12'
                    }`}
                  >
                    <kbd className="rounded bg-black/40 px-1 font-score text-[9px] font-bold text-[#FFD466]">
                      {fe.hotkey}
                    </kbd>
                    <span className="mt-1 truncate text-[10px] font-bold leading-tight">
                      {lt(fe.shortName)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-Zone Active Blocking */}
          <div className="rounded-xl border border-white/10 bg-[#0A0F1A]/80 p-2.5">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-300">
                <Shield className="h-3.5 w-3.5" />
                <span>{t('kyorugi.blockPad')}</span>
              </div>
              <span className="text-[9px] font-semibold text-[#A9B2C3]">
                {locale === 'zh' ? '按住格挡' : 'Hold'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {blockZones.map((b) => {
                const isHolding = chung.activeBlockZone === b.zone;
                const isHighlighted = highlightMoveId === b.moveId;
                return (
                  <button
                    key={b.zone}
                    type="button"
                    disabled={disabled}
                    onPointerDown={() => onHoldBlock(b.zone)}
                    onPointerUp={() => onHoldBlock(null)}
                    onPointerLeave={() => {
                      if (chung.activeBlockZone === b.zone) onHoldBlock(null);
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-between rounded-lg border px-1 py-1.5 text-center transition active:scale-95 disabled:opacity-40 ${
                      isHolding
                        ? 'border-white bg-[#1E6BFF]/35 text-white shadow-[0_0_16px_-4px_#4C8DFF]'
                        : isHighlighted
                          ? 'animate-kihap-pulse border-[#22C58B] bg-[#22C58B]/20 text-white'
                          : 'border-white/10 bg-white/[0.04] text-[#F5F2EB] hover:border-white/30'
                    }`}
                  >
                    <kbd
                      className="rounded bg-black/45 px-1 font-score text-[9px] font-bold"
                      style={{ color: b.color }}
                    >
                      {b.hotkey}
                    </kbd>
                    <span className="mt-1 truncate text-[10px] font-bold leading-tight">
                      {b.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: 9 Cancelable Kukkiwon/WT Strikes (1PT to 5PT) */}
      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F5F2EB]">
            <Swords className="h-3.5 w-3.5 text-[#F0B93A]" />
            <span>
              {locale === 'zh'
                ? '9大实战腿法与拳法（支持步法/假动作取消连招）'
                : locale === 'ko'
                  ? '9대 겨루기 공격 기술 (스텝·페이크 캔슬 콤보 지원)'
                  : '9 Cancelable Olympic Strikes (1PT – 5PT)'}
            </span>
          </div>
          <span className="text-[10px] text-[#A9B2C3]">
            {locale === 'zh'
              ? '点击韩语术语朗读标准发音 · 双击 A/D 触发2×滑步'
              : 'Click any Korean term to hear pronunciation · Double-tap A/D for 2× slide'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-9">
          {ORDERED_ATTACK_IDS.map((attackId) => {
            const spec = COMBAT_ATTACKS[attackId];
            const canAfford = chung.stamina >= spec.staminaCost;
            const isActive = activeAttack === attackId;
            const isHighlighted = highlightMoveId === attackId;

            return (
              <div
                key={attackId}
                role="button"
                tabIndex={disabled || !canAfford ? -1 : 0}
                aria-disabled={disabled || !canAfford}
                onClick={() => {
                  if (!disabled && canAfford) onTriggerAttack(attackId);
                }}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !disabled && canAfford) {
                    e.preventDefault();
                    onTriggerAttack(attackId);
                  }
                }}
                title={`${lt(spec.name)} (${spec.hangul}) — ${lt(spec.tacticalNote)}`}
                className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border px-2 py-2 text-left transition-all active:scale-95 ${
                  disabled || !canAfford ? 'pointer-events-none opacity-45' : ''
                } ${
                  isActive
                    ? 'border-[#F0B93A] bg-[#F0B93A]/20 shadow-[0_0_20px_-6px_#F0B93A]'
                    : isHighlighted
                      ? 'animate-kihap-pulse border-[#22C58B] bg-[#22C58B]/18'
                      : 'border-white/12 bg-[#0D1422]/90 hover:border-white/30 hover:bg-[#162033]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <kbd className="inline-flex h-5 w-5 items-center justify-center rounded border border-white/20 bg-white/10 font-score text-[10px] font-bold text-white">
                    {spec.hotkey}
                  </kbd>
                  <span
                    className="rounded px-1.5 py-0.5 font-score text-[9px] font-extrabold text-white"
                    style={{ backgroundColor: `${spec.accentColor}CC` }}
                  >
                    {spec.multiHitCount === 2 ? '2+2' : `${spec.points}PT`}
                  </span>
                </div>

                <div className="mt-1.5">
                  <div className="truncate text-[11px] font-bold text-[#F5F2EB]">
                    {lt(spec.shortName)}
                  </div>
                  <div className="mt-0.5">
                    <KoreanTerm
                      hangul={spec.hangul}
                      size="xs"
                      variant="inline"
                      className="!px-0 !py-0 !text-[10px] !text-[#A9B2C3] hover:!text-[#FFD466]"
                    />
                  </div>
                </div>

                <div className="mt-1 flex items-center justify-between text-[9px] font-semibold uppercase text-[#A9B2C3]">
                  <span>
                    {spec.blockZoneRequired === 'high'
                      ? 'HIGH'
                      : spec.blockZoneRequired === 'low'
                        ? 'LOW'
                        : 'MID'}
                  </span>
                  <span className={canAfford ? 'text-sky-300' : 'text-red-400'}>
                    -{spec.staminaCost}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
