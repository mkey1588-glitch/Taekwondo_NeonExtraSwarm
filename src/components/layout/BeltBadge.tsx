import React from 'react';
import type { BeltRankId } from '../../types/taekwondo';
import { BELT_VISUALS } from '../../store/useDojangStore';
import { useI18n } from '../../i18n';

interface BeltBadgeProps {
  beltId: BeltRankId;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

/**
 * Authentic stitched-fabric Taekwondo belt visual supporting ALL 10 Geup ranks
 * (solid color belts + longitudinal striped intermediate belts 9/7/5/3 Geup +
 * 1st Geup Red-Black Poom half-split) and Black Belts with 1–9 gold Dan bars.
 */
export function BeltBadge({
  beltId,
  size = 'md',
  showLabel = false,
  className = '',
}: BeltBadgeProps) {
  const { locale } = useI18n();
  const belt = BELT_VISUALS[beltId] ?? BELT_VISUALS['10-geup'];

  const sizeMap = {
    sm: { width: 'w-14', height: 'h-3.5', knot: 'w-3 h-4', barW: 'w-[2px]' },
    md: { width: 'w-20', height: 'h-4', knot: 'w-3.5 h-4.5', barW: 'w-[2.5px]' },
    lg: { width: 'w-32', height: 'h-6', knot: 'w-5 h-7', barW: 'w-[3px]' },
  }[size];

  const isHalfSplit = belt.stripeStyle === 'half-split' && Boolean(belt.secondaryColor);
  const isCenterStripe = belt.stripeStyle === 'center-stripe' && Boolean(belt.stripeColor);
  const isLightBelt =
    belt.primaryColor.toUpperCase() === '#F3F4F6' ||
    belt.primaryColor.toUpperCase() === '#FACC15';

  const primaryLabel =
    locale === 'zh'
      ? `${belt.shortNameZh} · ${belt.chineseName}`
      : locale === 'ko'
        ? belt.koreanName
        : `${belt.shortName} · ${belt.englishName}`;

  const knotBackground = isHalfSplit
    ? `linear-gradient(180deg, ${belt.primaryColor} 50%, ${belt.secondaryColor} 50%)`
    : isCenterStripe
      ? `linear-gradient(180deg, ${belt.primaryColor} 32%, ${belt.stripeColor} 32%, ${belt.stripeColor} 68%, ${belt.primaryColor} 68%)`
      : belt.primaryColor;

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div
        className={`relative ${sizeMap.width} ${sizeMap.height} rounded-[3px] belt-fabric overflow-hidden border ${
          isLightBelt ? 'border-white/45' : 'border-white/25'
        } flex items-center shrink-0`}
        style={{ backgroundColor: belt.primaryColor }}
        title={primaryLabel}
      >
        {/* 1st Geup Red-Black Bo-Dan / Poom half-split */}
        {isHalfSplit && (
          <div
            className="absolute inset-x-0 bottom-0 h-1/2"
            style={{ backgroundColor: belt.secondaryColor }}
          />
        )}

        {/* 9th / 7th / 5th / 3rd Geup Intermediate Striped Belt (center longitudinal stripe + rank tip) */}
        {isCenterStripe && (
          <>
            <div
              className="absolute inset-x-0 top-[30%] bottom-[30%] shadow-[inset_0_0_1px_rgba(0,0,0,0.35)]"
              style={{ backgroundColor: belt.stripeColor }}
            />
            <div
              className="absolute right-1.5 inset-y-0 w-1.5 opacity-95"
              style={{ backgroundColor: belt.stripeColor }}
            />
          </>
        )}

        {/* Horizontal stitching seams */}
        <div className="pointer-events-none absolute inset-x-0 top-[20%] h-[1px] bg-black/20" />
        <div className="pointer-events-none absolute inset-x-0 bottom-[20%] h-[1px] bg-black/20" />

        {/* Center belt knot */}
        <div
          className={`relative z-10 mx-auto ${sizeMap.knot} rounded-[2px] border border-black/35 shadow-sm`}
          style={{
            background: knotBackground,
            filter: 'brightness(0.95)',
          }}
        />

        {/* Black Belt Gold Dan Bars */}
        {belt.danBars && belt.danBars > 0 && (
          <div className="absolute right-1.5 inset-y-[2px] flex items-center gap-[2px] z-10">
            {Array.from({ length: Math.min(belt.danBars, 9) }).map((_, i) => (
              <span
                key={i}
                className={`${sizeMap.barW} h-full rounded-[1px] bg-gradient-to-b from-[#FFD466] via-[#F0B93A] to-[#B8821B]`}
              />
            ))}
          </div>
        )}
      </div>

      {showLabel && (
        <div className="leading-tight">
          <div className="text-xs font-semibold text-[#F5F2EB] tracking-wide">
            {locale === 'zh'
              ? `${belt.shortNameZh} ${belt.chineseName}`
              : belt.shortName}
          </div>
          <div className="text-[11px] font-korean text-[#A9B2C3]">
            {belt.koreanName}
          </div>
        </div>
      )}
    </div>
  );
}

export default BeltBadge;
