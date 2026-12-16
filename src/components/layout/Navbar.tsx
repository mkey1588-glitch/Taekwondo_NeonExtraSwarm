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
import type { PageId } from '../../types/taekwondo';
import { useDojangStore } from '../../store/useDojangStore';
import { soundEngine } from '../../audio/soundEngine';
import { BeltBadge } from './BeltBadge';

interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

const NAV_ITEMS: {
  id: PageId;
  label: string;
  korean: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    id: 'hub',
    label: 'Dojang Hub',
    korean: '도장',
    icon: Home,
    accent: 'from-[#F0B93A]/20 to-[#F0B93A]/5 border-[#F0B93A]/45 text-[#FFD466]',
  },
  {
    id: 'poomsae',
    label: 'Poomsae Arena',
    korean: '품새',
    icon: Shield,
    accent: 'from-[#1E6BFF]/25 to-[#1E6BFF]/5 border-[#1E6BFF]/50 text-[#7CB0FF]',
  },
  {
    id: 'kyorugi',
    label: 'Kyorugi Octagon',
    korean: '겨루기',
    icon: Swords,
    accent: 'from-[#E63946]/25 to-[#E63946]/5 border-[#E63946]/50 text-[#FF7A84]',
  },
  {
    id: 'codex',
    label: 'Technique Codex',
    korean: '기술도감',
    icon: BookOpen,
    accent: 'from-[#22C58B]/20 to-[#22C58B]/5 border-[#22C58B]/45 text-[#5CE1B1]',
  },
  {
    id: 'simsa',
    label: 'Simsa Hall',
    korean: '승급심사',
    icon: Award,
    accent: 'from-[#F0B93A]/25 to-[#E63946]/10 border-[#F0B93A]/55 text-[#FFD466]',
  },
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

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#090C12]/88 backdrop-blur-xl">
      {/* Subtle 2px Taegeuk tricolor energy bar */}
      <div className="h-[2px] w-full taegeuk-accent-bar opacity-85" />

      <div className="mx-auto max-w-[1440px] px-4 sm:px-5">
        <div className="flex h-16 items-center justify-between gap-2 xl:gap-3">
          {/* Brand Identity */}
          <button
            type="button"
            onClick={() => handleNavClick('hub')}
            className="group flex items-center gap-2.5 text-left focus:outline-none shrink-0"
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
                <span className="font-display-regal text-sm font-bold tracking-[0.12em] text-[#F5F2EB]">
                  KUKKIWON
                </span>
                <span className="rounded bg-[#F0B93A]/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#FFD466] border border-[#F0B93A]/30">
                  WT
                </span>
              </div>
              <div className="text-[11px] text-[#A9B2C3] flex items-center gap-1">
                <span className="font-korean text-[#F5F2EB]/80">태권도 아카데미</span>
                <span className="hidden 2xl:inline text-white/25">•</span>
                <span className="hidden 2xl:inline tracking-wide">Neo-Dojang</span>
              </div>
            </div>
          </button>

          {/* Primary Navigation — fits all 5 tabs cleanly at 1280px–1440px+ with zero clipping */}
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
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? '' : 'text-[#A9B2C3] group-hover:text-[#F5F2EB]'
                    }`}
                  />
                  <span>{item.label}</span>
                  <span className="hidden 2xl:inline text-[10px] font-korean opacity-65">
                    {item.korean}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Persistent Player HUD */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Belt + XP Progress Pill */}
            <button
              type="button"
              onClick={() => handleNavClick('simsa')}
              className="hidden md:flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#111722]/90 px-2.5 py-1.5 hover:border-[#F0B93A]/45 transition-colors cursor-pointer"
              title="Open Simsa Promotion Hall"
            >
              <BeltBadge beltId={state.currentBeltId} size="sm" />
              <div className="text-left min-w-[100px]">
                <div className="flex items-center justify-between gap-2 text-[11px] leading-none whitespace-nowrap">
                  <span className="font-semibold text-[#F5F2EB]">
                    {currentBeltVisual.shortName}
                  </span>
                  <span className="font-korean text-[#A9B2C3] text-[10px]">
                    {currentBeltVisual.koreanName.split(' ')[0]}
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
                    {nextBeltVisual ? `/${nextBeltVisual.requiredXP}` : ' XP'}
                  </span>
                </div>
              </div>
            </button>

            {/* Streak & Olympic Rating */}
            <div className="hidden lg:flex items-center gap-1.5">
              <div
                className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#111722]/85 px-2 py-1.5 text-xs"
                title="Daily Training Streak"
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
                title="WT Olympic Kyorugi Rating"
              >
                <Trophy className="h-3.5 w-3.5 text-[#4C8DFF]" />
                <span className="font-score font-semibold text-[#F5F2EB]">
                  {state.olympicRating}
                </span>
              </button>
            </div>

            {/* Audio Mute Toggle & Settings Popover */}
            <div className="relative flex items-center gap-1.5" ref={popoverRef}>
              <button
                type="button"
                onClick={handleToggleAudio}
                aria-label={state.audio.muted ? 'Unmute audio' : 'Mute audio'}
                title={
                  state.audio.muted
                    ? 'Audio Muted — Click to Enable Web Audio & Korean Voice'
                    : 'Audio Active — Click to Mute'
                }
                className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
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
                aria-label="Dojang audio and profile settings"
                title="Audio & Dojang Settings"
                className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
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
                      DOJANG AUDIO &amp; PROFILE
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.unlockAudio();
                        soundEngine.playBukDrum(0.95);
                      }}
                      className="rounded bg-[#F0B93A]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FFD466] hover:bg-[#F0B93A]/25 cursor-pointer"
                    >
                      Test Drum
                    </button>
                  </div>

                  {/* Volume Slider */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#A9B2C3]">Master Volume</span>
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
                      <span className="text-[#F5F2EB]">Web Audio SFX (Buk / PSS)</span>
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
                      <span className="text-[#F5F2EB]">Korean Voice Cues (ko-KR)</span>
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
                          Reset all progress?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmReset(false)}
                            className="rounded px-2 py-1 text-[11px] text-[#A9B2C3] hover:text-white cursor-pointer"
                          >
                            Cancel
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
                            Confirm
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
                        Reset Dojang Progress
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
