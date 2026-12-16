import React, { useId } from 'react';
import type { BeltRank } from '../../types/taekwondo';
import type { BeltVisualSpec } from '../../store/useDojangStore';

export type BeltVisualInput = Pick<
  BeltRank | BeltVisualSpec,
  'primaryColor' | 'secondaryColor' | 'stripeColor' | 'danBars' | 'koreanName' | 'shortName'
>;

export interface BeltVisualProps {
  belt: BeltVisualInput;
  variant?: 'bar' | 'knotted' | 'compact';
  className?: string;
  showEmbroidery?: boolean;
}

export const BeltVisual: React.FC<BeltVisualProps> = ({
  belt,
  variant = 'bar',
  className = '',
  showEmbroidery = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const sheenId = `belt-sheen-${uid}`;
  const goldId = `gold-thread-${uid}`;
  const poomId = `poom-split-${uid}`;
  const isPoomSplit = Boolean(belt.secondaryColor);
  const isBlackDan = Boolean(belt.danBars && belt.danBars > 0);
  const isLightBelt =
    belt.primaryColor.toUpperCase() === '#F3F4F6' ||
    belt.primaryColor.toUpperCase() === '#FFFFFF' ||
    belt.primaryColor.toUpperCase() === '#FACC15';

  // Crisp subtle seam along center stripes so white-yellow & yellow-green pop cleanly
  const stripeEdgeColor = isLightBelt
    ? 'rgba(15, 23, 42, 0.35)'
    : 'rgba(255, 255, 255, 0.25)';

  if (variant === 'knotted') {
    const danBars = belt.danBars ?? 0;
    const strokeStitch = isLightBelt
      ? 'rgba(15, 23, 42, 0.16)'
      : 'rgba(255, 255, 255, 0.14)';

    return (
      <div className={`relative select-none ${className}`}>
        <svg
          viewBox="0 0 360 116"
          className="h-auto w-full drop-shadow-[0_14px_26px_rgba(0,0,0,0.65)]"
          role="img"
          aria-label={`${belt.shortName} Taekwondo belt`}
        >
          <defs>
            <linearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
              <stop offset="45%" stopColor="rgba(255,255,255,0.03)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.38)" />
            </linearGradient>
            <linearGradient id={goldId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF0B3" />
              <stop offset="50%" stopColor="#F0B93A" />
              <stop offset="100%" stopColor="#B88318" />
            </linearGradient>
            <linearGradient id={poomId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={belt.primaryColor} />
              <stop offset="50%" stopColor={belt.primaryColor} />
              <stop offset="50%" stopColor={belt.secondaryColor ?? belt.primaryColor} />
              <stop offset="100%" stopColor={belt.secondaryColor ?? belt.primaryColor} />
            </linearGradient>
          </defs>

          {/* Left hanging tail */}
          <g transform="translate(152, 46) rotate(22)">
            <rect
              x="-124"
              y="0"
              width="126"
              height="28"
              rx="3"
              fill={isPoomSplit ? `url(#${poomId})` : belt.primaryColor}
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="0.9"
            />
            {belt.stripeColor && !isPoomSplit && (
              <>
                <rect x="-124" y="9" width="126" height="10" fill={belt.stripeColor} />
                <line x1="-124" y1="9" x2="2" y2="9" stroke={stripeEdgeColor} strokeWidth="0.8" />
                <line x1="-124" y1="19" x2="2" y2="19" stroke={stripeEdgeColor} strokeWidth="0.8" />
              </>
            )}
            <rect x="-124" y="0" width="126" height="28" rx="3" fill={`url(#${sheenId})`} />
            {[5, 11, 17, 23].map((sy) => (
              <line
                key={sy}
                x1="-122"
                y1={sy}
                x2="0"
                y2={sy}
                stroke={strokeStitch}
                strokeWidth="0.8"
                strokeDasharray="4 2"
              />
            ))}
            {isBlackDan && showEmbroidery && (
              <text
                x="-68"
                y="18"
                textAnchor="middle"
                fill={`url(#${goldId})`}
                fontSize="11"
                fontWeight="700"
                fontFamily="Noto Sans KR, sans-serif"
                letterSpacing="2"
              >
                국기원 태권도
              </text>
            )}
          </g>

          {/* Right hanging tail */}
          <g transform="translate(208, 46) rotate(-22)">
            <rect
              x="-2"
              y="0"
              width="126"
              height="28"
              rx="3"
              fill={isPoomSplit ? `url(#${poomId})` : belt.primaryColor}
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="0.9"
            />
            {belt.stripeColor && !isPoomSplit && (
              <>
                <rect x="-2" y="9" width="126" height="10" fill={belt.stripeColor} />
                <line x1="-2" y1="9" x2="124" y2="9" stroke={stripeEdgeColor} strokeWidth="0.8" />
                <line x1="-2" y1="19" x2="124" y2="19" stroke={stripeEdgeColor} strokeWidth="0.8" />
              </>
            )}
            <rect x="-2" y="0" width="126" height="28" rx="3" fill={`url(#${sheenId})`} />
            {[5, 11, 17, 23].map((sy) => (
              <line
                key={sy}
                x1="0"
                y1={sy}
                x2="122"
                y2={sy}
                stroke={strokeStitch}
                strokeWidth="0.8"
                strokeDasharray="4 2"
              />
            ))}
            {danBars > 0 && (
              <g>
                {Array.from({ length: Math.min(9, danBars) }).map((_, idx) => {
                  const barW = danBars >= 7 ? 4.5 : 6;
                  const gap = danBars >= 7 ? 3 : 4;
                  const startX = 112 - idx * (barW + gap) - barW;
                  return (
                    <rect
                      key={idx}
                      x={startX}
                      y="1"
                      width={barW}
                      height="26"
                      rx="0.8"
                      fill={`url(#${goldId})`}
                    />
                  );
                })}
              </g>
            )}
          </g>

          {/* Main waist band behind knot */}
          <rect
            x="24"
            y="18"
            width="312"
            height="28"
            rx="5"
            fill={isPoomSplit ? `url(#${poomId})` : belt.primaryColor}
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="1"
          />
          {belt.stripeColor && !isPoomSplit && (
            <>
              <rect x="24" y="27" width="312" height="10" fill={belt.stripeColor} />
              <line x1="24" y1="27" x2="336" y2="27" stroke={stripeEdgeColor} strokeWidth="0.8" />
              <line x1="24" y1="37" x2="336" y2="37" stroke={stripeEdgeColor} strokeWidth="0.8" />
            </>
          )}
          <rect x="24" y="18" width="312" height="28" rx="5" fill={`url(#${sheenId})`} />
          {[23, 29, 35, 41].map((sy) => (
            <line
              key={sy}
              x1="28"
              y1={sy}
              x2="332"
              y2={sy}
              stroke={strokeStitch}
              strokeWidth="0.8"
              strokeDasharray="5 2.5"
            />
          ))}

          {/* Traditional Martial Square Knot */}
          <g transform="translate(154, 13)">
            <path
              d="M 6 2 L 46 2 C 51 2 53 6 53 12 L 53 28 C 53 34 49 38 43 38 L 9 38 C 3 38 -1 34 -1 28 L -1 12 C -1 6 1 2 6 2 Z"
              fill={isPoomSplit ? `url(#${poomId})` : belt.primaryColor}
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.2"
            />
            {belt.stripeColor && !isPoomSplit && (
              <rect x="0" y="15" width="52" height="10" fill={belt.stripeColor} />
            )}
            <path
              d="M 6 2 L 46 2 C 51 2 53 6 53 12 L 53 28 C 53 34 49 38 43 38 L 9 38 C 3 38 -1 34 -1 28 L -1 12 C -1 6 1 2 6 2 Z"
              fill={`url(#${sheenId})`}
            />
            <path
              d="M 4 12 L 48 26 M 4 26 L 48 12"
              stroke="rgba(0,0,0,0.28)"
              strokeWidth="1.5"
            />
          </g>
        </svg>
      </div>
    );
  }

  // Horizontal stitched belt bar ('bar' or 'compact')
  const heightClass = variant === 'compact' ? 'h-4 rounded' : 'h-7 rounded-md';
  const danBars = belt.danBars ?? 0;

  return (
    <div
      className={`belt-fabric relative overflow-hidden border border-white/25 ${heightClass} ${className}`}
      style={
        isPoomSplit
          ? {
              backgroundColor: belt.primaryColor,
              backgroundImage: `linear-gradient(180deg, ${belt.primaryColor} 0%, ${belt.primaryColor} 50%, ${belt.secondaryColor} 50%, ${belt.secondaryColor} 100%)`,
            }
          : { backgroundColor: belt.primaryColor }
      }
      aria-label={`${belt.shortName} belt swatch`}
    >
      {/* Horizontal fabric stitch lines */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `repeating-linear-gradient(0deg, ${
            isLightBelt ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.1)'
          } 0px, ${
            isLightBelt ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.1)'
          } 1px, transparent 1px, transparent 5px)`,
        }}
      />

      {/* Distinct longitudinal center color stripe (9th White-Yellow, 7th Yellow-Green, 5th Green-Blue, 3rd Blue-Red) */}
      {belt.stripeColor && !isPoomSplit && (
        <div
          className="absolute inset-x-0 top-1/2 -translate-y-1/2"
          style={{
            height: variant === 'compact' ? '40%' : '38%',
            backgroundColor: belt.stripeColor,
            borderTop: `1px solid ${stripeEdgeColor}`,
            borderBottom: `1px solid ${stripeEdgeColor}`,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25), inset 0 -1px 0 rgba(0,0,0,0.3)',
          }}
        />
      )}

      {/* Subtle Korean embroidery label on Dan belts */}
      {isBlackDan && showEmbroidery && variant === 'bar' && (
        <div className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center">
          <span className="font-korean text-[10px] font-bold tracking-widest text-[#F0B93A]/90 drop-shadow">
            국기원
          </span>
        </div>
      )}

      {/* Gold embroidered Dan bars */}
      {danBars > 0 && (
        <div className="absolute inset-y-0 right-2 flex items-center gap-[3px]">
          {Array.from({ length: Math.min(9, danBars) }).map((_, idx) => (
            <span
              key={idx}
              className="h-full bg-gradient-to-b from-[#FFF1B8] via-[#F0B93A] to-[#B67E16] shadow-[0_0_6px_rgba(240,185,58,0.5)]"
              style={{
                width:
                  variant === 'compact'
                    ? danBars >= 6
                      ? '2px'
                      : '3px'
                    : danBars >= 7
                      ? '3.5px'
                      : '5px',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default BeltVisual;
