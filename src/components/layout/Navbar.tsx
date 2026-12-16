import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Flame,
  Home,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Locale, PageId } from '../../types/taekwondo';
import { useDojangStore } from '../../store/useDojangStore';
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import { BeltBadge } from './BeltBadge';

interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

const NAV_ITEMS: {
  id: PageId;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    id: 'hub',
    labelKey: 'nav.hub',
    icon: Home,
    accent:
      'from-[#F0B93A]/20 to-[#F0B93A]/5 border-[#F0B93A]/45 text-[#FFD466]',
  },
  {
    id: 'poomsae',
    labelKey: 'nav.poomsae',
    icon: Shield,
    accent:
      'from-[#1E6BFF]/25 to-[#1E6BFF]/5 border-[#1E6BFF]/50 text-[#7CB0FF]',
  },
  {
    id: 'kyorugi',
    labelKey: 'nav.kyorugi',
    icon: Swords,
    accent:
      'from-[#E63946]/25 to-[#E63946]/5 border-[#E63946]/50 text-[#FF7A84]',
  },
  {
    id: 'codex',
    labelKey: 'nav.codex',
    icon: BookOpen,
    accent:
      'from-[#22C58B]/20 to-[#22C58B]/5 border-[#22C58B]/45 text-[#5CE1B1]',
  },
  {
    id: 'simsa',
    labelKey: 'nav.simsa',
    icon: Award,
    accent:
      'from-[#F0B93A]/25 to-[#E63946]/10 border-[#F0B93A]/55 text-[#FFD466]',
  },
];

const LOCALE_OPTIONS: { id: Locale; label: string; aria: string }[] = [
  { id: 'zh', label: '中', aria: '切换到简体中文' },
  { id: 'en', label: 'EN', aria: 'Switch to English' },
  { id: 'ko', label: '한', aria: '한국어로 전환' },
];

export function Navbar({ activePage, onNavigate }: NavbarProps) {
  const {
    state,
    currentBeltVisual,
    nextBeltVisual,
    xpProgressPercent,
    setAudioSettings,
    toggleMute,
    resetProgress,
  } = useDojangStore();

  const { locale, setLocale, t } = useI18n();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setSettingsOpen(false);
        setConfirmReset(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [settingsOpen]);

  const handleNavClick = (page: PageId) => {
    soundEngine.unlockAudio();
    soundEngine.playUiClick();
    onNavigate(page);
  };

  const handleToggleAudio = () => {
    soundEngine.unlockAudio();
    toggleMute();
  };

  const handleLocaleSwitch = (nextLocale: Locale) => {
    soundEngine.unlockAudio();
    soundEngine.playUiClick();
    setLocale(nextLocale);
  };

  const beltShortLabel =
    locale === 'zh'
      ? `${currentBeltVisual.shortNameZh}·${currentBeltVisual.chineseName.split(' ')[0]}`
      : locale === 'ko'
        ? currentBeltVisual.koreanName.split(' ')[0]
        : currentBeltVisual.shortName;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#090C12]/90 backdrop-blur-xl">
      <div className="h-[2px] w-full taegeuk-accent-bar opacity-85" />

      <div className="mx-auto max-w-[1440px] px-3 sm:px-5">
        <div className="flex h-16 items-center justify-between gap-2">
          {/* Brand Identity */}
          <button
            type="button"
            onClick={() => handleNavClick('hub')}
            className="group flex items-center gap-2 text-left focus:outline-none shrink-0 cursor-pointer"
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#F0B93A]/40 bg-[#111722] p-0.5 shadow-lg transition-transform group-hover:scale-105">
              <img
                src="/assets/kukkiwon-emblem.svg"
                alt="Kukkiwon Emblem"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="hidden sm:block leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-display-regal text-xs xl:text-sm font-bold tracking-[0.11em] text-[#F5F2EB]">
                  KUKKIWON
                </span>
                <span className="rounded bg-[#F0B93A]/15 px-1 py-0.5 text-[10px] font-semibold tracking-wider text-[#FFD466] border border-[#F0B93A]/30">
                  3D
                </span>
              </div>
              <div className="text-[10px] text-[#A9B2C3] truncate max-w-[118px]">
                {t('brand.subtitle')}
              </div>
            </div>
          </button>

          {/* Primary 5-Tab Navigation — engineered for 0 overflow at 1280px–1440px+ in ZH / EN / KO */}
          <nav
            aria-label="Main Dojang Navigation"
            className="min-w-0 flex items-center gap-1 overflow-x-auto xl:overflow-visible py-1 no-scrollbar"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`group relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs xl:text-[13px] font-medium transition-all whitespace-nowrap cursor-pointer border shrink-0 ${
                    isActive
                      ? `bg-gradient-to-b ${item.accent} shadow-sm`
                      : 'border-transparent text-[#A9B2C3] hover:text-[#F5F2EB] hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0 ${
                      isActive ? '' : 'text-[#A9B2C3] group-hover:text-[#F5F2EB]'
                    }`}
                  />
                  <span>{t(item.labelKey)}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Persistent HUD + Trilingual Switcher */}
          <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
            {/* Crisp Trilingual Switcher: 中 | EN | 한 */}
            <div
              role="group"
              aria-label="Language switcher"
              className="flex items-center rounded-lg border border-white/12 bg-[#111722] p-0.5"
            >
              {LOCALE_OPTIONS.map((opt) => {
                const active = locale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-label={opt.aria}
                    aria-pressed={active}
                    onClick={() => handleLocaleSwitch(opt.id)}
                    className={`rounded-md px-2 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-b from-[#F0B93A] to-[#D99B1E] text-[#090C12] shadow-sm'
                        : 'text-[#A9B2C3] hover:text-[#F5F2EB]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Belt + XP Progress Pill */}
            <button
              type="button"
              onClick={() => handleNavClick('simsa')}
              className="hidden md:flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722]/90 px-2.5 py-1.5 hover:border-[#F0B93A]/45 transition-colors cursor-pointer"
              title={t('nav.openSimsa')}
            >
              <BeltBadge beltId={state.currentBeltId} size="sm" />
              <div className="text-left min-w-[92px]">
                <div className="flex items-center justify-between gap-1.5 text-[11px] leading-none whitespace-nowrap">
                  <span className="font-semibold text-[#F5F2EB]">
                    {beltShortLabel}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#1E6BFF] via-[#F0B93A] to-[#FFD466] transition-all duration-500"
                      style={{ width: `${xpProgressPercent}%` }}
                    />
                  </div>
                  <span className="font-score text-[10px] text-[#FFD466] whitespace-nowrap">
                    {state.xp}
                    {nextBeltVisual ? `/${nextBeltVisual.requiredXP}` : ''}
                  </span>
                </div>
              </div>
            </button>

            {/* Streak & Olympic Rating */}
            <div className="hidden lg:flex items-center gap-1.5">
              <div
                className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#111722]/85 px-2 py-1.5 text-xs"
                title={t('nav.streakTitle')}
              >
                <Flame className="h-3.5 w-3.5 text-[#F0B93A]" />
                <span className="font-score font-semibold text-[#F5F2EB]">
                  {state.streakDays}d
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleNavClick('kyorugi')}
                className="flex items-center gap-1 rounded-lg border border-[#1E6BFF]/30 bg-[#1E6BFF]/10 px-2 py-1.5 text-xs hover:border-[#1E6BFF]/60 transition-colors cursor-pointer"
                title={t('nav.eloTitle')}
              >
                <Trophy className="h-3.5 w-3.5 text-[#4C8DFF]" />
                <span className="font-score font-semibold text-[#F5F2EB]">
                  {state.olympicRating}
                </span>
              </button>
            </div>

            {/* Audio Mute Toggle & Settings Popover */}
            <div className="relative flex items-center gap-1" ref={popoverRef}>
              <button
                type="button"
                onClick={handleToggleAudio}
                aria-label={
                  state.audio.muted ? t('nav.unmuteAudio') : t('nav.muteAudio')
                }
                title={
                  state.audio.muted ? t('nav.unmuteAudio') : t('nav.muteAudio')
                }
                className={`flex h-8 w-8 xl:h-9 xl:w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  state.audio.muted
                    ? 'border-[#E63946]/40 bg-[#E63946]/10 text-[#FF7A84]'
                    : 'border-white/10 bg-[#111722] text-[#F5F2EB] hover:border-[#F0B93A]/45 hover:text-[#FFD466]'
                }`}
              >
                {state.audio.muted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlockAudio();
                  setSettingsOpen((o) => !o);
                  setConfirmReset(false);
                }}
                aria-label={t('nav.settingsTitle')}
                title={t('nav.settingsTitle')}
                className={`flex h-8 w-8 xl:h-9 xl:w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  settingsOpen
                    ? 'border-[#F0B93A]/60 bg-[#F0B93A]/15 text-[#FFD466]'
                    : 'border-white/10 bg-[#111722] text-[#A9B2C3] hover:border-white/25 hover:text-[#F5F2EB]'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>

              {settingsOpen && (
                <div className="absolute right-0 top-11 z-50 w-72 rounded-2xl border border-white/15 bg-[#0E131D]/98 p-4 shadow-2xl backdrop-blur-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <span className="font-display-regal text-xs font-bold tracking-wider text-[#F5F2EB]">
                      {t('nav.settingsTitle')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.unlockAudio();
                        soundEngine.playBukDrum(0.95);
                      }}
                      className="rounded bg-[#F0B93A]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FFD466] hover:bg-[#F0B93A]/25 cursor-pointer"
                    >
                      {t('nav.testDrum')}
                    </button>
                  </div>

                  {/* Volume Slider */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#A9B2C3]">
                        {t('nav.masterVolume')}
                      </span>
                      <span className="font-score text-[#FFD466]">
                        {Math.round(state.audio.volume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(state.audio.volume * 100)}
                      onChange={(e) =>
                        setAudioSettings({
                          volume: Number(e.target.value) / 100,
                          muted: false,
                        })
                      }
                      className="w-full accent-[#F0B93A] cursor-pointer"
                    />
                  </div>

                  {/* SFX & Korean Voice toggles */}
                  <div className="space-y-2 text-xs">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[#F5F2EB]">
                        {t('nav.sfxLabel')}
                      </span>
                      <input
                        type="checkbox"
                        checked={state.audio.sfxEnabled}
                        onChange={(e) =>
                          setAudioSettings({ sfxEnabled: e.target.checked })
                        }
                        className="accent-[#1E6BFF] h-4 w-4 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[#F5F2EB]">
                        {t('nav.voiceLabel')}
                      </span>
                      <input
                        type="checkbox"
                        checked={state.audio.voiceEnabled}
                        onChange={(e) =>
                          setAudioSettings({ voiceEnabled: e.target.checked })
                        }
                        className="accent-[#1E6BFF] h-4 w-4 cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Reset Progress */}
                  <div className="border-t border-white/10 pt-3">
                    {confirmReset ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#FF7A84]">
                          {t('nav.resetConfirm')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmReset(false)}
                            className="rounded px-2 py-1 text-[11px] text-[#A9B2C3] hover:text-white cursor-pointer"
                          >
                            {t('nav.cancel')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              resetProgress();
                              setConfirmReset(false);
                              setSettingsOpen(false);
                            }}
                            className="rounded bg-[#E63946] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            {t('nav.confirm')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-[#A9B2C3] hover:border-[#E63946]/50 hover:text-[#FF7A84] transition-colors cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {t('nav.resetProgress')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
