import { useCallback, useEffect, useRef, useState } from 'react';
import { Gamepad2, Shield, Sparkles } from 'lucide-react';
import type {
  BlockZone,
  CombatAttackId,
  CombatMoveId,
  FeintId,
  FootworkId,
} from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import type { FighterState } from '../../engine/combat/combatTypes';
import { COMBAT_ATTACKS } from '../../engine/combat/techniques';

export interface TouchArcadeOverlayProps {
  chung: FighterState;
  disabled?: boolean;
  highlightMoveId?: CombatMoveId | null;
  onDirectionalMove: (dir: {
    left: boolean;
    right: boolean;
    up: boolean;
    down: boolean;
  }) => void;
  onTriggerFootwork: (id: FootworkId) => void;
  onTriggerFeint: (id: FeintId) => void;
  onHoldBlock: (zone: BlockZone | null) => void;
  onTriggerAttack: (id: CombatAttackId) => void;
}

const STICK_DEADZONE = 0.24;

const UPPER_ARC_STRIKES: readonly CombatAttackId[] = [
  'naeryeo-chagi',
  'dwit-chagi',
  'dwi-huryeo-chagi',
];

const LOWER_ARC_STRIKES: readonly CombatAttackId[] = [
  'punch',
  'cut-kick',
  'dollyeo-chagi',
];

export function TouchArcadeOverlay({
  chung,
  disabled = false,
  highlightMoveId = null,
  onDirectionalMove,
  onTriggerFootwork,
  onTriggerFeint,
  onHoldBlock,
  onTriggerAttack,
}: TouchArcadeOverlayProps) {
  const { locale, t, lt } = useI18n();

  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastSlideTapRef = useRef<{ fwd: number; back: number }>({
    fwd: 0,
    back: 0,
  });

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [stickActive, setStickActive] = useState(false);
  const [feintToggle, setFeintToggle] = useState<0 | 1>(0);

  const resetStick = useCallback(() => {
    activePointerIdRef.current = null;
    setStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onDirectionalMove({ left: false, right: false, up: false, down: false });
  }, [onDirectionalMove]);

  useEffect(() => {
    if (disabled) {
      resetStick();
      onHoldBlock(null);
    }
  }, [disabled, resetStick, onHoldBlock]);

  useEffect(() => {
    return () => {
      onDirectionalMove({ left: false, right: false, up: false, down: false });
      onHoldBlock(null);
    };
  }, [onDirectionalMove, onHoldBlock]);

  const updateStickFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = Math.max(24, rect.width * 0.36);

      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }

      const nx = dx / maxR;
      const ny = dy / maxR;
      setKnobOffset({ x: dx, y: dy });

      onDirectionalMove({
        left: nx < -STICK_DEADZONE,
        right: nx > STICK_DEADZONE,
        up: ny < -STICK_DEADZONE,
        down: ny > STICK_DEADZONE,
      });
    },
    [onDirectionalMove]
  );

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
    setStickActive(true);
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetStick();
  };

  const handleSlideTap = (dir: 'fwd' | 'back') => {
    if (disabled) return;
    const now = performance.now();
    const isDouble = now - lastSlideTapRef.current[dir] < 320;
    lastSlideTapRef.current[dir] = now;
    if (dir === 'fwd') {
      onTriggerFootwork(isDouble ? 'forward-slide-2' : 'forward-slide-1');
    } else {
      onTriggerFootwork(isDouble ? 'back-slide-2' : 'back-slide-1');
    }
  };

  const handleFeintTap = () => {
    if (disabled) return;
    const nextFeint: FeintId = feintToggle === 0 ? 'knee-feint' : 'shoulder-feint';
    setFeintToggle(feintToggle === 0 ? 1 : 0);
    onTriggerFeint(nextFeint);
  };

  const blockButtons: Array<{
    zone: BlockZone;
    moveId: CombatMoveId;
    shortLabel: string;
    color: string;
  }> = [
    {
      zone: 'high',
      moveId: 'block-high',
      shortLabel:
        locale === 'zh' ? '上挡' : locale === 'ko' ? '얼굴' : 'HIGH',
      color: '#A855F7',
    },
    {
      zone: 'mid',
      moveId: 'block-mid',
      shortLabel:
        locale === 'zh' ? '中挡' : locale === 'ko' ? '몸통' : 'MID',
      color: '#3B82F6',
    },
    {
      zone: 'low',
      moveId: 'block-low',
      shortLabel:
        locale === 'zh' ? '下挡' : locale === 'ko' ? '아래' : 'LOW',
      color: '#22D3EE',
    },
  ];

  const renderStrikeButton = (
    attackId: CombatAttackId,
    arcCurveClass: string
  ) => {
    const spec = COMBAT_ATTACKS[attackId];
    const canAfford = chung.stamina >= spec.staminaCost;
    const isActive = chung.action?.attackId === attackId;
    const isHighlighted = highlightMoveId === attackId;

    return (
      <button
        key={attackId}
        type="button"
        disabled={disabled || !canAfford}
        onPointerDown={(e) => {
          if (disabled || !canAfford) return;
          e.preventDefault();
          onTriggerAttack(attackId);
        }}
        style={{ touchAction: 'manipulation' }}
        className={`group relative flex min-h-[52px] cursor-pointer select-none flex-col items-center justify-center rounded-2xl border px-1.5 py-1.5 text-center transition-transform active:scale-90 disabled:opacity-40 sm:min-h-[58px] sm:px-2.5 ${arcCurveClass} ${
          isActive
            ? 'border-[#F0B93A] bg-[#F0B93A]/28 text-white shadow-[0_0_20px_-4px_#F0B93A]'
            : isHighlighted
              ? 'animate-kihap-pulse border-[#22C58B] bg-[#22C58B]/24 text-white'
              : 'border-white/15 bg-gradient-to-b from-[#152035] to-[#0B101C] text-[#F5F2EB] hover:border-white/35'
        }`}
      >
        <span
          className="rounded-full px-1.5 py-0.5 font-score text-[9px] font-extrabold leading-none text-white shadow-xs"
          style={{ backgroundColor: `${spec.accentColor}DD` }}
        >
          {spec.points}PT
        </span>
        <span className="mt-1 max-w-full truncate text-[10px] font-extrabold leading-tight sm:text-xs">
          {lt(spec.shortName)}
        </span>
        <span className="hidden text-[9px] text-[#A9B2C3] sm:block">
          {spec.hangul}
        </span>
      </button>
    );
  };

  return (
    <div
      className="hud-card relative overflow-hidden rounded-2xl border border-[#1E6BFF]/35 bg-[#080D18]/95 p-3 shadow-2xl select-none sm:p-4"
      data-testid="touch-arcade-overlay"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#93C5FD]">
          <Gamepad2 className="h-3.5 w-3.5 text-[#F0B93A]" />
          <span>{t('touch.modeTitle')}</span>
        </div>
        <span className="text-[10px] font-medium text-[#A9B2C3]">
          {t('touch.joystickHint')}
        </span>
      </div>

      {/* Dual-Thumb Split Arcade Deck: Left Virtual Stick + Right Curved Action Arc */}
      <div className="grid grid-cols-[minmax(128px,0.92fr)_minmax(0,1.25fr)] items-center gap-2.5 sm:grid-cols-[220px_1fr] sm:gap-5">
        {/* LEFT THUMB ZONE: VIRTUAL ANALOG JOYSTICK + QUICK FOOTWORK PIPS */}
        <div className="flex flex-col items-center gap-2">
          {/* Interactive Pointer-Captured Analog Joystick */}
          <div
            ref={padRef}
            role="application"
            aria-label={t('touch.joystickHint')}
            onPointerDown={handleStickPointerDown}
            onPointerMove={handleStickPointerMove}
            onPointerUp={handleStickPointerUp}
            onPointerCancel={handleStickPointerUp}
            style={{ touchAction: 'none' }}
            className={`relative flex h-28 w-28 cursor-grab items-center justify-center rounded-full border-2 bg-radial from-[#13223D] via-[#0B1220] to-[#060910] shadow-inner transition-colors active:cursor-grabbing sm:h-32 sm:w-32 ${
              stickActive
                ? 'border-[#38BDF8] shadow-[0_0_24px_-4px_rgba(56,189,248,0.65)]'
                : 'border-white/18'
            }`}
          >
            {/* Subtle directional ticks */}
            <span className="pointer-events-none absolute top-1.5 text-[9px] font-bold text-white/30">
              ▲
            </span>
            <span className="pointer-events-none absolute bottom-1.5 text-[9px] font-bold text-white/30">
              ▼
            </span>
            <span className="pointer-events-none absolute left-2 text-[9px] font-bold text-white/30">
              ◀
            </span>
            <span className="pointer-events-none absolute right-2 text-[9px] font-bold text-white/30">
              ▶
            </span>
            <div className="pointer-events-none h-12 w-12 rounded-full border border-dashed border-white/12" />

            {/* Draggable Thumb Knob */}
            <div
              className={`pointer-events-none absolute flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-lg transition-transform duration-75 sm:h-12 sm:w-12 ${
                stickActive
                  ? 'border-[#FFD466] bg-gradient-to-br from-[#1E6BFF] to-[#38BDF8]'
                  : 'border-white/35 bg-gradient-to-br from-[#1E3A5F] to-[#0F1B30]'
              }`}
              style={{
                transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
              }}
            >
              <span className="font-score text-[10px] font-extrabold text-white">
                {chung.stanceSide === 'left' ? 'L' : 'R'}
              </span>
            </div>
          </div>

          {/* Quick-Tap Footwork Pips (Double-tap Fwd/Back = 2× Slide!) */}
          <div className="grid w-full grid-cols-3 gap-1">
            <button
              type="button"
              disabled={disabled}
              onPointerDown={(e) => {
                e.preventDefault();
                handleSlideTap('back');
              }}
              style={{ touchAction: 'manipulation' }}
              className="min-h-[34px] cursor-pointer rounded-lg border border-white/12 bg-white/6 px-1 py-1 text-[10px] font-bold text-[#D4DCEB] transition active:scale-90 active:border-sky-400 active:bg-sky-500/25 disabled:opacity-40"
            >
              ← {t('touch.slideBack')}
            </button>
            <button
              type="button"
              disabled={disabled}
              onPointerDown={(e) => {
                e.preventDefault();
                onTriggerFootwork('switch-hop');
              }}
              style={{ touchAction: 'manipulation' }}
              className={`min-h-[34px] cursor-pointer rounded-lg border px-1 py-1 text-[10px] font-bold transition active:scale-90 disabled:opacity-40 ${
                highlightMoveId === 'switch-hop'
                  ? 'animate-kihap-pulse border-[#22C58B] bg-[#22C58B]/22 text-white'
                  : 'border-[#F0B93A]/35 bg-[#F0B93A]/12 text-[#FFD466] active:bg-[#F0B93A]/30'
              }`}
            >
              ⇄ {t('touch.switchHop')}
            </button>
            <button
              type="button"
              disabled={disabled}
              onPointerDown={(e) => {
                e.preventDefault();
                handleSlideTap('fwd');
              }}
              style={{ touchAction: 'manipulation' }}
              className="min-h-[34px] cursor-pointer rounded-lg border border-sky-400/35 bg-sky-500/15 px-1 py-1 text-[10px] font-bold text-sky-200 transition active:scale-90 active:bg-sky-500/35 disabled:opacity-40"
            >
              {t('touch.slideFwd')} →
            </button>
          </div>

          <div className="grid w-full grid-cols-2 gap-1">
            <button
              type="button"
              disabled={disabled}
              onPointerDown={(e) => {
                e.preventDefault();
                onTriggerFootwork('diag-retreat');
              }}
              style={{ touchAction: 'manipulation' }}
              className="min-h-[32px] cursor-pointer rounded-lg border border-white/12 bg-white/5 px-1.5 py-1 text-[10px] font-bold text-[#C8D0DF] transition active:scale-90 active:border-sky-400 disabled:opacity-40"
            >
              ↙ {t('touch.diagOut')}
            </button>
            <button
              type="button"
              disabled={disabled}
              onPointerDown={(e) => {
                e.preventDefault();
                onTriggerFootwork('diag-advance');
              }}
              style={{ touchAction: 'manipulation' }}
              className="min-h-[32px] cursor-pointer rounded-lg border border-sky-400/30 bg-sky-500/12 px-1.5 py-1 text-[10px] font-bold text-sky-200 transition active:scale-90 active:bg-sky-500/30 disabled:opacity-40"
            >
              ↗ {t('touch.diagIn')}
            </button>
          </div>
        </div>

        {/* RIGHT THUMB ZONE: UPPER 3-ZONE BLOCK + FEINT ARC & CURVED STRIKE CLUSTER */}
        <div className="flex min-w-0 flex-col gap-2">
          {/* Upper Arc: Holdable 3-Zone Blocks (High/Mid/Low) + Feint */}
          <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
            {blockButtons.map((b) => {
              const isHolding = chung.activeBlockZone === b.zone;
              const isHighlighted = highlightMoveId === b.moveId;
              return (
                <button
                  key={b.zone}
                  type="button"
                  disabled={disabled}
                  onPointerDown={(e) => {
                    if (disabled) return;
                    e.preventDefault();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // ignore
                    }
                    onHoldBlock(b.zone);
                  }}
                  onPointerUp={(e) => {
                    e.preventDefault();
                    onHoldBlock(null);
                  }}
                  onPointerCancel={() => onHoldBlock(null)}
                  style={{ touchAction: 'none' }}
                  className={`flex min-h-[38px] cursor-pointer flex-col items-center justify-center rounded-xl border px-1 py-1 text-[10px] font-extrabold transition active:scale-95 disabled:opacity-40 sm:flex-row sm:gap-1 sm:text-xs ${
                    isHolding
                      ? 'border-white bg-[#1E6BFF]/40 text-white shadow-[0_0_16px_-2px_#38BDF8]'
                      : isHighlighted
                        ? 'animate-kihap-pulse border-[#22C58B] bg-[#22C58B]/24 text-white'
                        : 'border-white/15 bg-white/[0.06] text-[#F5F2EB]'
                  }`}
                >
                  <Shield className="h-3 w-3 shrink-0" style={{ color: b.color }} />
                  <span className="truncate">{b.shortLabel}</span>
                </button>
              );
            })}

            <button
              type="button"
              disabled={disabled}
              onPointerDown={(e) => {
                e.preventDefault();
                handleFeintTap();
              }}
              style={{ touchAction: 'manipulation' }}
              className={`flex min-h-[38px] cursor-pointer flex-col items-center justify-center rounded-xl border px-1 py-1 text-[10px] font-extrabold transition active:scale-90 disabled:opacity-40 sm:flex-row sm:gap-1 sm:text-xs ${
                chung.feint
                  ? 'border-[#F0B93A] bg-[#F0B93A]/30 text-white'
                  : 'border-[#F0B93A]/45 bg-[#F0B93A]/15 text-[#FFD466]'
              }`}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="truncate">{t('touch.feint')}</span>
            </button>
          </div>

          {/* Curved Strike Arc: High / Spinning Power Row (3PT / 4PT / 5PT) */}
          <div className="grid grid-cols-3 gap-1.5 pt-0.5 sm:gap-2">
            {renderStrikeButton(UPPER_ARC_STRIKES[0], 'translate-y-1')}
            {renderStrikeButton(UPPER_ARC_STRIKES[1], '-translate-y-0.5')}
            {renderStrikeButton(UPPER_ARC_STRIKES[2], 'translate-y-1')}
          </div>

          {/* Curved Strike Arc: Core Rapid Thumb Row (1PT / 2PT / 2PT) */}
          <div className="grid grid-cols-3 gap-1.5 pb-1 sm:gap-2">
            {renderStrikeButton(LOWER_ARC_STRIKES[0], 'translate-y-1')}
            {renderStrikeButton(LOWER_ARC_STRIKES[1], '-translate-y-0.5')}
            {renderStrikeButton(LOWER_ARC_STRIKES[2], 'translate-y-1')}
          </div>
        </div>
      </div>
    </div>
  );
}
