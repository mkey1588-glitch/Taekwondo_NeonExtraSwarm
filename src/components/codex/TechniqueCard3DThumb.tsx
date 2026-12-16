import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, Sparkles, Zap } from 'lucide-react';
import type { BeltRankId } from '../../types/taekwondo';
import { BELT_VISUALS } from '../../store/useDojangStore';
import { useI18n } from '../../i18n';
import { getTechniqueThumbnail3D } from '../../engine/humanoid3d';

export interface TechniqueCard3DThumbProps {
  id: string;
  mode?: 'poomsae' | 'kyorugi';
  beltLevel?: BeltRankId;
  kyorugiPoints?: 1 | 2 | 3 | 4 | 5;
  isMastered?: boolean;
  prebakedUrl?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Renders a studio-lit 3/4-angle 3D sculpted athlete portrait thumbnail baked via
 * @humanoid-3d's single shared offscreen WebGL context (0 extra WebGL contexts per card!).
 */
export const TechniqueCard3DThumb: React.FC<TechniqueCard3DThumbProps> = ({
  id,
  mode,
  beltLevel = '1-dan',
  kyorugiPoints,
  isMastered = false,
  prebakedUrl,
  compact = false,
  className = '',
}) => {
  const { t } = useI18n();
  const belt = BELT_VISUALS[beltLevel] ?? BELT_VISUALS['1-dan'];

  const [thumbUrl, setThumbUrl] = useState<string | null>(prebakedUrl ?? null);

  useEffect(() => {
    if (prebakedUrl) {
      setThumbUrl(prebakedUrl);
      return;
    }

    let cancelled = false;
    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      const url = getTechniqueThumbnail3D(id, {
        mode,
        beltPrimary: belt.primaryColor,
        beltSecondary: belt.secondaryColor,
        beltStripe: belt.stripeColor,
        danBars: belt.danBars,
        collarStyle: belt.dobokCollar,
      });
      if (!cancelled && url) {
        setThumbUrl(url);
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [
    id,
    mode,
    prebakedUrl,
    belt.primaryColor,
    belt.secondaryColor,
    belt.stripeColor,
    belt.danBars,
    belt.dobokCollar,
  ]);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/12 bg-[#0B1020] ${
        compact ? 'aspect-[16/9]' : 'aspect-[15/10]'
      } ${className}`}
    >
      {/* Ambient studio backdrop gradient while thumbnail initializes */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(30,107,255,0.22),transparent_62%),radial-gradient(ellipse_at_80%_85%,rgba(240,185,58,0.14),transparent_55%)]" />

      {thumbUrl ? (
        <img
          src={thumbUrl}
          alt={`3D Kukkiwon demonstration preview: ${id}`}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-hanji-muted">
            <Sparkles className="h-3.5 w-3.5 animate-pulse text-gold" />
            <span>3D Studio</span>
          </div>
        </div>
      )}

      {/* Bottom vignette so overlay badges always read crisply */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#070A12]/90 via-[#070A12]/40 to-transparent" />

      {/* Top-Left Badge: WT Points or 3D Motion Pill */}
      <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-md border border-chung/45 bg-[#090C12]/80 px-1.5 py-0.5 font-score text-[10px] font-black tracking-wider text-chung-bright backdrop-blur">
          3D
        </span>
        {kyorugiPoints && (
          <span className="inline-flex items-center gap-0.5 rounded-md border border-gold/50 bg-[#090C12]/85 px-1.5 py-0.5 font-score text-[10px] font-black text-gold-bright backdrop-blur">
            <Zap className="h-2.5 w-2.5" />+{kyorugiPoints} PT
          </span>
        )}
      </div>

      {/* Top-Right Mastered Badge */}
      {isMastered && (
        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-jade/50 bg-[#090C12]/85 px-2 py-0.5 text-[10px] font-bold text-jade backdrop-blur">
          <CheckCircle2 className="h-3 w-3" />
          {t('common.mastered')}
        </span>
      )}

      {/* Bottom-Left AAA Play Video + Kukkiwon Ref Pill */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-[#090C12]/85 px-2.5 py-1 text-[10px] font-bold text-gold-bright shadow-md backdrop-blur transition-colors group-hover:border-gold group-hover:bg-gold group-hover:text-obsidian">
          <Play className="h-2.5 w-2.5 fill-current" />
          <span className="truncate">{t('codex3d.badge')}</span>
        </span>
      </div>
    </div>
  );
};

export default TechniqueCard3DThumb;
