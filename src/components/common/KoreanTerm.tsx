import React, { useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { useI18n } from '../../i18n';

export interface KoreanTermProps {
  hangul: string;
  romanization?: string;
  label?: string;
  size?: 'xs' | 'sm' | 'md';
  variant?: 'pill' | 'inline' | 'badge';
  className?: string;
}

/**
 * Click-to-speak Korean technical terminology component.
 * Stops click propagation so it works safely inside cards, tables, and buttons.
 * Triggers soundEngine.speakKorean(hangul) with a crisp animated pulse ring.
 */
export function KoreanTerm({
  hangul,
  romanization,
  label,
  size = 'sm',
  variant = 'pill',
  className = '',
}: KoreanTermProps) {
  const { t } = useI18n();
  const [speaking, setSpeaking] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    soundEngine.unlockAudio();
    soundEngine.speakKorean(hangul);
    setSpeaking(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setSpeaking(false);
    }, 900);
  };

  const sizeStyles = {
    xs: {
      text: 'text-[11px]',
      roman: 'text-[10px]',
      icon: 'h-3 w-3',
      pad: variant === 'inline' ? 'px-1 py-0.5' : 'px-1.5 py-0.5',
    },
    sm: {
      text: 'text-xs',
      roman: 'text-[11px]',
      icon: 'h-3.5 w-3.5',
      pad: variant === 'inline' ? 'px-1.5 py-0.5' : 'px-2 py-0.5',
    },
    md: {
      text: 'text-sm',
      roman: 'text-xs',
      icon: 'h-4 w-4',
      pad: variant === 'inline' ? 'px-2 py-0.5' : 'px-2.5 py-1',
    },
  }[size];

  const variantStyles = {
    pill: speaking
      ? 'rounded-full border border-[#FFD466] bg-[#F0B93A]/25 text-[#FFF7DC] shadow-[0_0_16px_rgba(240,185,58,0.45)]'
      : 'rounded-full border border-[#F0B93A]/30 bg-[#F0B93A]/10 text-[#FFD466] hover:border-[#FFD466]/70 hover:bg-[#F0B93A]/20',
    badge: speaking
      ? 'rounded-md border border-[#4C8DFF] bg-[#1E6BFF]/30 text-white shadow-[0_0_14px_rgba(76,141,255,0.45)]'
      : 'rounded-md border border-white/15 bg-white/[0.06] text-[#F5F2EB] hover:border-[#4C8DFF]/65 hover:bg-[#1E6BFF]/15 hover:text-[#CFE1FF]',
    inline: speaking
      ? 'rounded border border-[#FFD466]/70 bg-[#F0B93A]/20 text-[#FFD466]'
      : 'rounded border border-transparent bg-transparent text-[#FFD466] hover:border-[#F0B93A]/35 hover:bg-[#F0B93A]/10',
  }[variant];

  const hint = t('koreanTerm.speakHint', { term: hangul });

  return (
    <button
      type="button"
      onClick={handleClick}
      title={hint}
      aria-label={hint}
      data-korean-term={hangul}
      className={`group inline-flex items-center gap-1.5 align-middle font-korean font-medium transition-all duration-150 cursor-pointer select-none ${sizeStyles.pad} ${sizeStyles.text} ${variantStyles} ${className}`}
    >
      <Volume2
        className={`${sizeStyles.icon} shrink-0 transition-transform ${
          speaking
            ? 'scale-125 text-[#FFD466] animate-pulse'
            : 'opacity-75 group-hover:opacity-100 group-hover:scale-110'
        }`}
      />
      <span className="leading-snug">{label ?? hangul}</span>
      {romanization && (
        <span
          className={`font-sans font-normal opacity-75 ${sizeStyles.roman}`}
        >
          ({romanization})
        </span>
      )}
    </button>
  );
}

export default KoreanTerm;
