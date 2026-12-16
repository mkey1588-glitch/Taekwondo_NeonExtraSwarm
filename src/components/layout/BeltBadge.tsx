import React from 'react';
import type { BeltRankId } from '../../types/taekwondo';
import { BELT_VISUALS } from '../../store/useDojangStore';

interface BeltBadgeProps {
  beltId: BeltRankId;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

/**
 * Authentic stitched-fabric Taekwondo belt visual supporting
 * Geup colors, tip stripes, 1st Geup Red-Black Poom belt,
 * and Black Belts with 1-9 gold embroidered Dan bars.
 */
export function BeltBadge({
  beltId,
  size = 'md',
  showLabel = false,
  className = '',
}: BeltBadgeProps) {
  const belt = BELT_VISUALS[beltId] ?? BELT_VISUALS['10-geup'];

  const sizeMap = {
    sm: { width: 'w-14', height: 'h-3.5', knot: 'w-3 h-4', barW: 'w-[2px]' },
    md: { width: 'w-20', height: 'h-4', knot: 'w-3.5 h-4.5', barW: 'w-[2.5px]' },
    lg: { width: 'w-32', height: 'h-6', knot: 'w-5 h-7', barW: 'w-[3px]' },
  }[size];

  const isSplitBelt = Boolean(belt.secondaryColor);
  const isLightBelt = belt.primaryColor.toUpperCase() === '#F3F4F6' || belt.primaryColor.toUpperCase() === '#FACC15';

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div
        className={`relative ${sizeMap.width} ${sizeMap.height} rounded-[3px] belt-fabric overflow-hidden border ${
          isLightBelt ? 'border-white/40' : 'border-white/20'
        } flex items-center shrink-0`}
        style={{
          backgroundColor: belt.primaryColor,
        }}
        title={`${belt.shortName} — ${belt.englishName} (${belt.koreanName})`}
      >
        {/* Split Red/Black half-belt (1st Geup Bo-Dan / Poom) */}
        {isSplitBelt && (
          <div
            className="absolute inset-x-0 bottom-0 h-1/2"
            style={{ backgroundColor: belt.secondaryColor }}
          />
        )}

        {/* Horizontal stitching seams */}
        <div className="pointer-events-none absolute inset-x-0 top-[22%] h-[1px] bg-black/20" />
        <div className="pointer-events-none absolute inset-x-0 bottom-[22%] h-[1px] bg-black/20" />

        {/* Center belt knot */}
        <div
          className={`relative z-10 mx-auto ${sizeMap.knot} rounded-[2px] border border-black/35 shadow-sm`}
          style={{
            background: isSplitBelt
              ? `linear-gradient(180deg, ${belt.primaryColor} 50%, ${belt.secondaryColor} 50%)`
              : belt.primaryColor,
            filter: 'brightness(0.94)',
          }}
        />

        {/* Geup Rank Tip Stripe */}
        {belt.stripeColor && !isSplitBelt && (
          <div
            className="absolute right-2 inset-y-0 w-2 shadow-sm"
            style={{ backgroundColor: belt.stripeColor }}
          />
        )}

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
            {belt.shortName}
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
