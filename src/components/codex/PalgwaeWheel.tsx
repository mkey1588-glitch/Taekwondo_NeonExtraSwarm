import React, { useState } from 'react';
import {
  BookOpen,
  Compass,
  Play,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import type {
  PalgwaeTrigram,
  PoomsaeRecord,
  TaekwondoTenet,
} from '../../types/taekwondo';
import { soundEngine } from '../../audio/soundEngine';

export interface PalgwaeWheelProps {
  trigrams: PalgwaeTrigram[];
  tenets: TaekwondoTenet[];
  poomsaeRecords: Record<string, PoomsaeRecord>;
  onTrainPoomsae: (formId: string) => void;
}

/**
 * Renders the 3 horizontal trigram bars (solid yang or broken yin)
 * oriented tangentially around the Palgwae compass wheel.
 */
function TrigramBars({
  lines,
  color,
  isSelected,
}: {
  lines: [boolean, boolean, boolean];
  color: string;
  isSelected: boolean;
}) {
  // lines are bottom-to-top; render top bar at y=-11, middle y=0, bottom y=+11
  const ordered = [lines[2], lines[1], lines[0]];
  const barWidth = 34;
  const barHeight = 5.5;
  const gap = 5.5;

  return (
    <g>
      {ordered.map((isYang, idx) => {
        const y = (idx - 1) * 10 - barHeight / 2;
        if (isYang) {
          return (
            <rect
              key={idx}
              x={-barWidth / 2}
              y={y}
              width={barWidth}
              height={barHeight}
              rx="1.2"
              fill={isSelected ? color : '#F5F2EB'}
              opacity={isSelected ? 1 : 0.85}
            />
          );
        }
        const half = (barWidth - gap) / 2;
        return (
          <g key={idx}>
            <rect
              x={-barWidth / 2}
              y={y}
              width={half}
              height={barHeight}
              rx="1.2"
              fill={isSelected ? color : '#F5F2EB'}
              opacity={isSelected ? 1 : 0.85}
            />
            <rect
              x={gap / 2}
              y={y}
              width={half}
              height={barHeight}
              rx="1.2"
              fill={isSelected ? color : '#F5F2EB'}
              opacity={isSelected ? 1 : 0.85}
            />
          </g>
        );
      })}
    </g>
  );
}

export const PalgwaeWheel: React.FC<PalgwaeWheelProps> = ({
  trigrams,
  tenets,
  poomsaeRecords,
  onTrainPoomsae,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    trigrams[0]?.id ?? 'geon'
  );

  const activeTrigram =
    trigrams.find((t) => t.id === selectedId) ?? trigrams[0];

  const handleSelectTrigram = (trigram: PalgwaeTrigram) => {
    setSelectedId(trigram.id);
    soundEngine.unlockAudio();
    soundEngine.playBukDrum(0.72);
  };

  if (!activeTrigram) return null;

  const activeRecord = poomsaeRecords[activeTrigram.poomsaeId];
  const radius = 144;
  const center = 210;

  return (
    <div className="space-y-8">
      {/* Upper Section: Interactive Compass Wheel + Illuminated Shrine Dossier */}
      <div className="grid items-center gap-6 lg:grid-cols-12">
        {/* Compass Wheel Container */}
        <div className="hud-card relative flex flex-col items-center justify-center rounded-2xl p-6 lg:col-span-6">
          <div className="mb-2 flex w-full items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Taegeuk Palgwae · 태극 팔괘
              </p>
              <h3 className="font-display-regal text-xl font-bold text-hanji">
                Eight Trigrams Philosophy Compass
              </h3>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-hanji-muted">
              Click any Trigram
            </span>
          </div>

          <div className="relative w-full max-w-[420px]">
            <svg
              viewBox="0 0 420 420"
              className="h-auto w-full select-none"
              role="group"
              aria-label="Interactive Taegeuk Palgwae 8 Trigrams Wheel"
            >
              <defs>
                <radialGradient id="palgwae-aura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={activeTrigram.accentColor} stopOpacity="0.22" />
                  <stop offset="62%" stopColor="rgba(30,107,255,0.06)" />
                  <stop offset="100%" stopColor="rgba(9,12,18,0)" />
                </radialGradient>
                <clipPath id="taegeuk-clip">
                  <circle cx={center} cy={center} r="52" />
                </clipPath>
              </defs>

              {/* Ambient glow matching selected trigram */}
              <circle cx={center} cy={center} r="204" fill="url(#palgwae-aura)" />

              {/* Outer ornate compass rings */}
              <circle
                cx={center}
                cy={center}
                r="196"
                fill="none"
                stroke="rgba(240, 185, 58, 0.22)"
                strokeWidth="1"
              />
              <circle
                cx={center}
                cy={center}
                r="186"
                fill="none"
                stroke="rgba(245, 242, 235, 0.08)"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
              <circle
                cx={center}
                cy={center}
                r="92"
                fill="rgba(9,12,18,0.65)"
                stroke="rgba(240, 185, 58, 0.3)"
                strokeWidth="1.2"
              />

              {/* Radial spoke lines */}
              {trigrams.map((trigram, idx) => {
                const angleDeg = idx * 45 - 90;
                const rad = (angleDeg * Math.PI) / 180;
                const x1 = center + Math.cos(rad) * 92;
                const y1 = center + Math.sin(rad) * 92;
                const x2 = center + Math.cos(rad) * 186;
                const y2 = center + Math.sin(rad) * 186;
                const isSelected = trigram.id === activeTrigram.id;
                return (
                  <line
                    key={`spoke-${trigram.id}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isSelected ? trigram.accentColor : 'rgba(245,242,235,0.08)'}
                    strokeWidth={isSelected ? 2 : 1}
                    strokeDasharray={isSelected ? undefined : '3 4'}
                  />
                );
              })}

              {/* Central Taegeuk (Chung / Hong Yin-Yang) Emblem */}
              <g clipPath="url(#taegeuk-clip)">
                {/* Upper Crimson (Yang / Hong) */}
                <rect x={center - 52} y={center - 52} width="104" height="52" fill="#E63946" />
                {/* Lower Cobalt (Yin / Chung) */}
                <rect x={center - 52} y={center} width="104" height="52" fill="#1E6BFF" />
                {/* Left swirl lobe (Red) */}
                <circle cx={center - 26} cy={center} r="26" fill="#E63946" />
                {/* Right swirl lobe (Blue) */}
                <circle cx={center + 26} cy={center} r="26" fill="#1E6BFF" />
              </g>
              <circle
                cx={center}
                cy={center}
                r="52"
                fill="none"
                stroke="#F0B93A"
                strokeWidth="2"
              />
              <circle
                cx={center}
                cy={center}
                r="62"
                fill="none"
                stroke="rgba(240, 185, 58, 0.35)"
                strokeWidth="1"
                strokeDasharray="2 4"
              />

              {/* 8 Clickable Trigram Medallions */}
              {trigrams.map((trigram, idx) => {
                const angleDeg = idx * 45 - 90;
                const rad = (angleDeg * Math.PI) / 180;
                const x = center + Math.cos(rad) * radius;
                const y = center + Math.sin(rad) * radius;
                const isSelected = trigram.id === activeTrigram.id;

                return (
                  <g
                    key={trigram.id}
                    transform={`translate(${x}, ${y})`}
                    onClick={() => handleSelectTrigram(trigram)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectTrigram(trigram);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${trigram.romanization} (${trigram.hangul}) — ${trigram.element}, ${trigram.poomsaeName}`}
                    aria-pressed={isSelected}
                    className="cursor-pointer focus:outline-none"
                  >
                    {/* Outer halo when selected */}
                    {isSelected && (
                      <circle
                        cx="0"
                        cy="0"
                        r="41"
                        fill="none"
                        stroke={trigram.accentColor}
                        strokeWidth="2"
                        strokeOpacity="0.8"
                      />
                    )}
                    <circle
                      cx="0"
                      cy="0"
                      r="35"
                      fill={isSelected ? 'rgba(23, 32, 48, 0.96)' : 'rgba(14, 19, 29, 0.9)'}
                      stroke={isSelected ? trigram.accentColor : 'rgba(245, 242, 235, 0.16)'}
                      strokeWidth={isSelected ? 2.2 : 1.2}
                    />
                    <g transform="translate(0, -6) scale(0.75)">
                      <TrigramBars
                        lines={trigram.lines}
                        color={trigram.accentColor}
                        isSelected={isSelected}
                      />
                    </g>
                    <text
                      x="0"
                      y="20"
                      textAnchor="middle"
                      fill={isSelected ? '#FFD466' : '#F5F2EB'}
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="Noto Sans KR, sans-serif"
                    >
                      {trigram.hangul} · {trigram.number}장
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Active Trigram Philosophy & Linked Poomsae Shrine */}
        <div className="hud-card relative overflow-hidden rounded-2xl p-6 sm:p-8 lg:col-span-6">
          <div
            className="absolute inset-x-0 top-0 h-1"
            style={{ backgroundColor: activeTrigram.accentColor }}
          />

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className="flex h-16 w-16 items-center justify-center rounded-2xl border text-4xl shadow-inner"
                style={{
                  borderColor: `${activeTrigram.accentColor}66`,
                  backgroundColor: `${activeTrigram.accentColor}1A`,
                  color: activeTrigram.accentColor,
                }}
              >
                {activeTrigram.symbol}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-score text-xs font-bold uppercase tracking-widest text-gold">
                    Trigram #{activeTrigram.number} · {activeTrigram.element}
                  </span>
                </div>
                <div className="mt-0.5 flex items-baseline gap-2.5">
                  <h3 className="font-korean text-3xl font-bold text-hanji">
                    {activeTrigram.hangul}
                  </h3>
                  <span className="font-display-regal text-xl font-semibold text-gold-bright">
                    {activeTrigram.romanization}
                  </span>
                  <span className="text-lg text-hanji-muted">
                    ({activeTrigram.hanja})
                  </span>
                </div>
                <p className="text-sm font-medium text-hanji-muted">
                  Symbolism: <span className="text-hanji">{activeTrigram.meaning}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlockAudio();
                soundEngine.speakKorean(
                  `${activeTrigram.hangul}, 태극 ${activeTrigram.number}장`
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-hanji transition hover:border-gold/40 hover:text-gold-bright"
            >
              <Volume2 className="h-4 w-4 text-chung-bright" />
              Pronounce
            </button>
          </div>

          {/* Philosophy Narrative */}
          <div className="mt-6 rounded-xl border border-white/10 bg-dojang-deep/80 p-5">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold">
              <BookOpen className="h-4 w-4" />
              <span>Kukkiwon Philosophical Principle</span>
            </div>
            <p className="text-sm leading-relaxed text-hanji/90">
              {activeTrigram.philosophy}
            </p>
          </div>

          {/* Linked Taegeuk Poomsae Launch Card */}
          <div className="mt-5 rounded-xl border border-gold/25 bg-gradient-to-br from-gold/[0.08] via-dojang-deep/90 to-chung/[0.08] p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">
                  Linked Official Curriculum Form
                </p>
                <h4 className="mt-0.5 font-display-regal text-lg font-bold text-hanji">
                  {activeTrigram.poomsaeName}
                </h4>
                {activeRecord ? (
                  <div className="mt-1.5 flex items-center gap-3 text-xs">
                    <span className="font-score font-bold text-jade">
                      Best WT Score: {activeRecord.bestScore.toFixed(2)} / 10.00
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-gold">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3.5 w-3.5 ${
                            idx < activeRecord.stars
                              ? 'fill-gold text-gold'
                              : 'text-white/20'
                          }`}
                        />
                      ))}
                    </span>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-hanji-muted">
                    Not yet evaluated in Poomsae Arena — train to earn WT 10.00 score.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClapper();
                  onTrainPoomsae(activeTrigram.poomsaeId);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold to-[#E2A523] px-4 py-2.5 text-sm font-bold text-obsidian shadow-[0_10px_22px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Train in Poomsae Arena</span>
              </button>
            </div>
          </div>

          {/* Quick Trigram Selector Strip */}
          <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {trigrams.map((t) => {
              const active = t.id === activeTrigram.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTrigram(t)}
                  className={`flex flex-col items-center rounded-lg border py-2 text-center transition ${
                    active
                      ? 'border-gold bg-gold/15 text-gold-bright'
                      : 'border-white/10 bg-white/[0.02] text-hanji-muted hover:border-white/25 hover:text-hanji'
                  }`}
                >
                  <span className="text-base leading-none">{t.symbol}</span>
                  <span className="mt-1 font-korean text-[10px] font-semibold">
                    {t.hangul}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lower Section: The 5 Tenets of Taekwondo */}
      <div className="hud-card rounded-2xl p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-gold">
              <Sparkles className="h-4 w-4" />
              <span>Taekwondo Jeongshin · 태권도 5대 정신</span>
            </div>
            <h3 className="mt-1 font-display-regal text-2xl font-bold text-hanji">
              The Five Tenets of Taekwondo
            </h3>
          </div>
          <p className="max-w-md text-xs text-hanji-muted">
            Every practitioner recites and embodies these five ethical pillars inside the Dojang and throughout daily life.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {tenets.map((tenet, index) => (
            <div
              key={tenet.id}
              className="hud-card-hover group relative flex flex-col justify-between rounded-xl border border-white/10 bg-dojang-deep/85 p-5"
            >
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-score text-xs font-bold text-gold/80">
                    0{index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlockAudio();
                      soundEngine.speakKorean(tenet.hangul);
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-hanji-muted transition hover:border-chung/50 hover:text-chung-bright"
                    aria-label={`Pronounce ${tenet.romanization}`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-baseline gap-2">
                  <h4 className="font-korean text-2xl font-bold text-hanji">
                    {tenet.hangul}
                  </h4>
                  <span className="text-xs text-hanji-muted">
                    {tenet.hanja}
                  </span>
                </div>
                <p className="mt-0.5 font-display-regal text-sm font-semibold text-gold">
                  {tenet.romanization}
                </p>
                <p className="mt-0.5 text-sm font-bold text-hanji">
                  {tenet.english}
                </p>

                <p className="mt-3 text-xs leading-relaxed text-hanji-muted">
                  {tenet.meaning}
                </p>
              </div>

              <div className="mt-4 border-t border-white/10 pt-3">
                <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-chung-bright/90">
                  <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{tenet.dojangApplication}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PalgwaeWheel;
