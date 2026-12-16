import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Film,
  Play,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { KukkiwonVideoRef } from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import { KoreanTerm } from './KoreanTerm';

export interface KukkiwonVideoEmbedProps {
  video: KukkiwonVideoRef;
  activeRatio?: number; // 0..1 synchronized with 3D motion player
  compact?: boolean;
  className?: string;
}

/**
 * Reusable Official Kukkiwon Instructional Video & 4-Phase Comparison Component.
 * - Uses click-to-load facade for verified YouTube embeds (`youtube-nocookie.com`)
 *   to guarantee 0 third-party console/cookie errors on mount while giving instant
 *   1-click inline playback + external Kukkiwon YouTube link.
 * - Synchronizes a 4-phase Kukkiwon biomechanical breakdown (`chamber`, `rotation`,
 *   `impact`, `rechamber`) with `activeRatio` from the adjacent 3D player.
 */
export function KukkiwonVideoEmbed({
  video,
  activeRatio = 0,
  compact = false,
  className = '',
}: KukkiwonVideoEmbedProps) {
  const { locale, t, lt } = useI18n();
  const [embedActive, setEmbedActive] = useState(false);

  // Reset inline player when switching to a different video reference
  useEffect(() => {
    setEmbedActive(false);
  }, [video.videoId, video.youtubeUrl]);

  const localizedTitle =
    locale === 'zh'
      ? video.titleZh
      : locale === 'ko'
        ? video.titleKo
        : video.titleEn;

  const normalizedRatio = Math.max(0, Math.min(1, activeRatio));

  const activePhaseIdx = useMemo(() => {
    if (!video.phases || video.phases.length === 0) return -1;
    const found = video.phases.findIndex(
      (p, idx) =>
        normalizedRatio >= p.startRatio &&
        (normalizedRatio < p.endRatio ||
          (idx === video.phases.length - 1 && normalizedRatio <= p.endRatio))
    );
    return found >= 0 ? found : 0;
  }, [video.phases, normalizedRatio]);

  const canInlineEmbed = Boolean(video.verified && video.videoId);
  const startParam =
    video.startSeconds && video.startSeconds > 0
      ? `&start=${Math.floor(video.startSeconds)}`
      : '';
  const embedSrc = canInlineEmbed
    ? `https://www.youtube-nocookie.com/embed/${video.videoId}?rel=0&modestbranding=1&autoplay=1${startParam}`
    : '';

  const phaseAccent = (key: string) => {
    switch (key) {
      case 'chamber':
        return {
          ring: 'border-[#4C8DFF]/65 bg-[#1E6BFF]/16',
          dot: 'bg-[#4C8DFF]',
          tag: 'text-[#7CB0FF]',
        };
      case 'rotation':
        return {
          ring: 'border-[#F0B93A]/70 bg-[#F0B93A]/16',
          dot: 'bg-[#FFD466]',
          tag: 'text-[#FFD466]',
        };
      case 'impact':
        return {
          ring: 'border-[#E63946]/70 bg-[#E63946]/18',
          dot: 'bg-[#FF5A67]',
          tag: 'text-[#FF7A84]',
        };
      default:
        return {
          ring: 'border-[#22C58B]/65 bg-[#22C58B]/16',
          dot: 'bg-[#22C58B]',
          tag: 'text-[#5CE1B1]',
        };
    }
  };

  return (
    <div
      className={`rounded-2xl border border-white/12 bg-[#0D131F]/95 overflow-hidden flex flex-col ${className}`}
    >
      {/* Official Kukkiwon Attribution Header */}
      <div className="px-4 py-3 border-b border-white/10 bg-gradient-to-r from-[#E63946]/12 via-[#111722] to-[#1E6BFF]/12 flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#F0B93A]/45 bg-[#F0B93A]/15 text-[#FFD466]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFD466]">
                {t('kukkiwonVideo.officialHeader')}
              </span>
              {canInlineEmbed && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#22C58B]/15 border border-[#22C58B]/40 px-1.5 py-0.5 text-[10px] font-semibold text-[#5CE1B1]">
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  {t('kukkiwonVideo.verifiedBadge')}
                </span>
              )}
            </div>
            <div className="text-xs font-semibold text-[#F5F2EB] truncate">
              {localizedTitle}
            </div>
          </div>
        </div>

        <a
          href={video.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => soundEngine.playUiClick()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E63946]/45 bg-[#E63946]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#FF9BA3] hover:bg-[#E63946]/28 hover:text-white transition-colors shrink-0"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {t('kukkiwonVideo.openYoutube')}
          </span>
        </a>
      </div>

      {/* 16:9 Official Video Player or Reference Stage */}
      <div className="relative aspect-video w-full bg-[#070A10] border-b border-white/10 overflow-hidden">
        {canInlineEmbed && embedActive ? (
          <div className="relative h-full w-full">
            <iframe
              src={embedSrc}
              title={localizedTitle}
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            />
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setEmbedActive(false);
              }}
              aria-label={t('kukkiwonVideo.hideEmbed')}
              className="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-lg bg-[#090C12]/85 border border-white/20 px-2 py-1 text-[11px] font-semibold text-[#F5F2EB] hover:bg-[#E63946] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>{t('kukkiwonVideo.hideEmbed')}</span>
            </button>
          </div>
        ) : (
          <div className="relative h-full w-full flex flex-col items-center justify-center p-4 sm:p-5 text-center">
            {/* Atmospheric Kukkiwon Studio Backdrop */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_20%,rgba(30,107,255,0.22),transparent_55%),radial-gradient(ellipse_at_80%_75%,rgba(230,57,70,0.2),transparent_55%)]" />
            <div className="pointer-events-none absolute inset-0 korean-lattice opacity-60" />

            <div className="relative z-10 flex flex-col items-center max-w-md space-y-3">
              <div className="flex items-center gap-2">
                <img
                  src="/assets/kukkiwon-emblem.svg"
                  alt="Kukkiwon"
                  className="h-8 w-8 opacity-90"
                />
                <span className="text-[11px] font-semibold tracking-wider text-[#A9B2C3]">
                  {video.officialChannel}
                </span>
              </div>

              <div className="space-y-1">
                <div className="text-sm sm:text-base font-bold text-[#F5F2EB] leading-snug">
                  {localizedTitle}
                </div>
                <div className="flex justify-center">
                  <KoreanTerm
                    hangul={video.titleKo}
                    size="xs"
                    variant="pill"
                  />
                </div>
              </div>

              {video.referenceNote && (
                <p className="text-[11px] text-[#A9B2C3] leading-relaxed line-clamp-2">
                  {lt(video.referenceNote)}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {canInlineEmbed ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlockAudio();
                      soundEngine.playUiClick();
                      setEmbedActive(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#E63946] to-[#C82333] px-4 py-2 text-xs font-bold text-white shadow-lg hong-glow hover:brightness-110 transition-all cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{t('kukkiwonVideo.loadEmbed')}</span>
                  </button>
                ) : (
                  <a
                    href={video.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => soundEngine.playUiClick()}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#E63946] to-[#C82333] px-4 py-2 text-xs font-bold text-white shadow-lg hong-glow hover:brightness-110 transition-all"
                  >
                    <Film className="h-3.5 w-3.5" />
                    <span>{t('kukkiwonVideo.openChannelSearch')}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}

                {canInlineEmbed && (
                  <a
                    href={video.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => soundEngine.playUiClick()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-medium text-[#F5F2EB] hover:border-[#F0B93A]/50 hover:text-[#FFD466] transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>YouTube</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Synchronized 4-Phase Kukkiwon Biomechanical Comparison Bar */}
      {video.phases && video.phases.length > 0 && (
        <div className={`p-3.5 sm:p-4 space-y-2.5 ${compact ? 'text-xs' : ''}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#A9B2C3]">
              {t('kukkiwonVideo.phaseGuideTitle')}
            </span>
            <span className="font-score text-[11px] text-[#FFD466]">
              {Math.round(normalizedRatio * 100)}%
            </span>
          </div>

          {/* Live 4-Segment Progress Bar */}
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden flex gap-0.5">
            {video.phases.map((phase, idx) => {
              const widthPct = Math.max(
                8,
                Math.round((phase.endRatio - phase.startRatio) * 100)
              );
              const isActive = idx === activePhaseIdx;
              const isPast = normalizedRatio > phase.endRatio;
              const accent = phaseAccent(phase.phaseKey);
              return (
                <div
                  key={phase.phaseKey}
                  style={{ width: `${widthPct}%` }}
                  className={`h-full rounded-full transition-all duration-200 ${
                    isActive
                      ? `${accent.dot} opacity-100`
                      : isPast
                        ? `${accent.dot} opacity-45`
                        : 'bg-white/10'
                  }`}
                />
              );
            })}
          </div>

          {/* 4-Phase Cards */}
          <div
            className={`grid gap-2 ${
              compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {video.phases.map((phase, idx) => {
              const isActive = idx === activePhaseIdx;
              const accent = phaseAccent(phase.phaseKey);
              return (
                <div
                  key={phase.phaseKey}
                  className={`rounded-xl border p-2.5 transition-all duration-200 ${
                    isActive
                      ? `${accent.ring} shadow-sm`
                      : 'border-white/[0.07] bg-[#090C12]/60 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${accent.dot} ${
                          isActive ? 'animate-pulse' : 'opacity-50'
                        }`}
                      />
                      <span
                        className={`text-[11px] font-bold truncate ${
                          isActive ? accent.tag : 'text-[#F5F2EB]'
                        }`}
                      >
                        {idx + 1}. {lt(phase.label)}
                      </span>
                    </div>
                    <span className="font-score text-[10px] text-[#A9B2C3] shrink-0">
                      {Math.round(phase.startRatio * 100)}–
                      {Math.round(phase.endRatio * 100)}%
                    </span>
                  </div>
                  <p className="text-[11px] text-[#D8DFEC] leading-relaxed">
                    {lt(phase.cue)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default KukkiwonVideoEmbed;
