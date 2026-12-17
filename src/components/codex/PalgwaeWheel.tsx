import React, { useState } from 'react';
import {
  BookOpen,
  Compass,
  Play,
  Sparkles,
  Star,
} from 'lucide-react';
import type {
  PalgwaeTrigram,
  PoomsaeRecord,
  TaekwondoTenet,
} from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import { KoreanTerm } from '../common/KoreanTerm';

export interface PalgwaeWheelProps {
  trigrams: PalgwaeTrigram[];
  tenets: TaekwondoTenet[];
  poomsaeRecords: Record<string, PoomsaeRecord>;
  onTrainPoomsae: (formId: string) => void;
}

function TrigramBars({
  lines,
  color,
  isSelected,
}: {
  lines: [boolean, boolean, boolean];
  color: string;
  isSelected: boolean;
}) {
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
  const { pick } = useI18n();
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

  const activeElement = pick({
    zh: activeTrigram.elementZh,
    en: activeTrigram.element,
    ko: activeTrigram.elementKo,
  });
  const activeMeaning = pick({
    zh: activeTrigram.meaningZh,
    en: activeTrigram.meaning,
    ko: activeTrigram.meaningKo,
  });
  const activePhilosophy = pick({
    zh: activeTrigram.philosophyZh,
    en: activeTrigram.philosophy,
    ko: activeTrigram.philosophyKo,
  });
  const activePoomsaeName = pick({
    zh: activeTrigram.poomsaeNameZh,
    en: activeTrigram.poomsaeName,
    ko: activeTrigram.poomsaeNameKo,
  });

  return (
    <div className="space-y-8">
      {/* Upper Section: Interactive Compass Wheel + Illuminated Shrine Dossier */}
      <div className="grid items-center gap-6 lg:grid-cols-12">
        {/* Compass Wheel Container */}
        <div className="hud-card relative flex min-w-0 flex-col items-center justify-center rounded-2xl p-4 sm:p-6 lg:col-span-6">
          <div className="mb-2 flex w-full flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                  {pick({
                    zh: '太极八卦哲学罗盘',
                    en: 'Taegeuk Palgwae',
                    ko: '태극 팔괘 나침반',
                  })}
                </p>
                <KoreanTerm hangul="태극 팔괘" romanization="Taegeuk Palgwae" size="xs" />
              </div>
              <h3 className="mt-1 font-display-regal text-xl font-bold text-hanji">
                {pick({
                  zh: '八卦方位与品势哲理图',
                  en: 'Eight Trigrams Philosophy Compass',
                  ko: '팔괘 철학 및 품새 연동 도감',
                })}
              </h3>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-hanji-muted">
              {pick({ zh: '点击任意卦象', en: 'Click any Trigram', ko: '괘를 클릭하세요' })}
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

              <circle cx={center} cy={center} r="204" fill="url(#palgwae-aura)" />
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

              {/* Central Taegeuk Emblem */}
              <g clipPath="url(#taegeuk-clip)">
                <rect x={center - 52} y={center - 52} width="104" height="52" fill="#E63946" />
                <rect x={center - 52} y={center} width="104" height="52" fill="#1E6BFF" />
                <circle cx={center - 26} cy={center} r="26" fill="#E63946" />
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
                    aria-label={`${trigram.romanization} (${trigram.hangul}) — ${trigram.element}`}
                    aria-pressed={isSelected}
                    className="cursor-pointer focus:outline-none"
                  >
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
        <div className="hud-card relative min-w-0 overflow-hidden rounded-2xl p-4 sm:p-8 lg:col-span-6">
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
                <span className="font-score text-xs font-bold uppercase tracking-widest text-gold">
                  {pick({
                    zh: `第 ${activeTrigram.number} 卦 · ${activeElement}`,
                    en: `Trigram #${activeTrigram.number} · ${activeElement}`,
                    ko: `제${activeTrigram.number}괘 · ${activeElement}`,
                  })}
                </span>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h3 className="font-display-regal text-2xl font-bold text-hanji">
                    {pick({
                      zh: activeTrigram.chinese ?? `${activeTrigram.hanja}卦`,
                      en: activeTrigram.romanization,
                      ko: `${activeTrigram.hangul} (${activeTrigram.hanja})`,
                    })}
                  </h3>
                  <KoreanTerm
                    hangul={`${activeTrigram.hangul}, 태극 ${activeTrigram.number}장`}
                    label={activeTrigram.hangul}
                    romanization={activeTrigram.romanization}
                    size="sm"
                  />
                  <span className="text-base text-hanji-muted">
                    ({activeTrigram.hanja})
                  </span>
                </div>
                <p className="mt-0.5 text-sm font-medium text-hanji-muted">
                  {pick({ zh: '象征寓意：', en: 'Symbolism: ', ko: '상징 의미: ' })}
                  <span className="text-hanji">{activeMeaning}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Philosophy Narrative */}
          <div className="mt-6 rounded-xl border border-white/10 bg-dojang-deep/80 p-5">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold">
              <BookOpen className="h-4 w-4" />
              <span>
                {pick({
                  zh: '国技院品势哲学内涵',
                  en: 'Kukkiwon Philosophical Principle',
                  ko: '국기원 품새 철학 원리',
                })}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-hanji/90">
              {activePhilosophy}
            </p>
          </div>

          {/* Linked Taegeuk Poomsae Launch Card */}
          <div className="mt-5 rounded-xl border border-gold/25 bg-gradient-to-br from-gold/[0.08] via-dojang-deep/90 to-chung/[0.08] p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">
                  {pick({
                    zh: '对应国技院官方品势',
                    en: 'Linked Official Curriculum Form',
                    ko: '연계 국기원 공인 품새',
                  })}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h4 className="font-display-regal text-lg font-bold text-hanji">
                    {activePoomsaeName}
                  </h4>
                  <KoreanTerm
                    hangul={`태극 ${activeTrigram.number}장`}
                    size="xs"
                    variant="badge"
                  />
                </div>
                {activeRecord ? (
                  <div className="mt-1.5 flex items-center gap-3 text-xs">
                    <span className="font-score font-bold text-jade">
                      {pick({
                        zh: `最高 WT 评分：${activeRecord.bestScore.toFixed(2)} / 10.00`,
                        en: `Best WT Score: ${activeRecord.bestScore.toFixed(2)} / 10.00`,
                        ko: `최고 WT 점수: ${activeRecord.bestScore.toFixed(2)} / 10.00`,
                      })}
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
                    {pick({
                      zh: '尚未在 3D 品势场评分 — 立即演练获取 WT 10.00 评分',
                      en: 'Not yet evaluated in 3D Poomsae Arena — train to earn WT 10.00 score.',
                      ko: '아직 3D 품새 아레나 기록이 없습니다 — 수련하고 WT 점수를 획득하세요.',
                    })}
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
                <span>
                  {pick({
                    zh: '前往 3D 品势场演练',
                    en: 'Train in 3D Poomsae Arena',
                    ko: '3D 품새 아레나 수련',
                  })}
                </span>
              </button>
            </div>
          </div>

          {/* Quick Trigram Selector Strip */}
          <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {trigrams.map((trigram) => {
              const active = trigram.id === activeTrigram.id;
              return (
                <button
                  key={trigram.id}
                  type="button"
                  onClick={() => handleSelectTrigram(trigram)}
                  className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg border py-2 text-center transition cursor-pointer ${
                    active
                      ? 'border-gold bg-gold/15 text-gold-bright'
                      : 'border-white/10 bg-white/[0.02] text-hanji-muted hover:border-white/25 hover:text-hanji'
                  }`}
                >
                  <span className="text-base leading-none">{trigram.symbol}</span>
                  <span className="mt-1 font-korean text-[10px] font-semibold">
                    {trigram.hangul}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lower Section: The 5 Tenets of Taekwondo */}
      <div className="hud-card rounded-2xl p-4 sm:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-gold">
              <Sparkles className="h-4 w-4" />
              <span>
                {pick({
                  zh: '跆拳道五大精神',
                  en: 'Taekwondo Jeongshin',
                  ko: '태권도 5대 정신',
                })}
              </span>
              <KoreanTerm hangul="태권도 정신" romanization="Taekwondo Jeongshin" size="xs" />
            </div>
            <h3 className="mt-1 font-display-regal text-2xl font-bold text-hanji">
              {pick({
                zh: '礼义 · 廉耻 · 忍耐 · 克己 · 百折不屈',
                en: 'The Five Tenets of Taekwondo',
                ko: '예의 · 염치 · 인내 · 극기 · 백절불굴',
              })}
            </h3>
          </div>
          <p className="max-w-md text-xs text-hanji-muted">
            {pick({
              zh: '每位跆拳道修习者在道馆与日常生活中共同践行此五大武道精神，点击韩语即可聆听标准发音。',
              en: 'Every practitioner embodies these five ethical pillars inside the Dojang and throughout daily life. Click any Korean term to hear pronunciation.',
              ko: '모든 태권도 수련생이 도장과 일상에서 실천하는 5대 무도 정신입니다.',
            })}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {tenets.map((tenet, index) => {
            const title = pick({
              zh: tenet.chinese ?? tenet.hanja,
              en: tenet.english,
              ko: tenet.hangul,
            });
            const meaning = pick({
              zh: tenet.meaningZh,
              en: tenet.meaning,
              ko: tenet.meaningKo,
            });
            const app = pick({
              zh: tenet.dojangApplicationZh,
              en: tenet.dojangApplication,
              ko: tenet.dojangApplicationKo,
            });

            return (
              <div
                key={tenet.id}
                className="hud-card-hover group relative flex flex-col justify-between rounded-xl border border-white/10 bg-dojang-deep/85 p-5"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="font-score text-xs font-bold text-gold/80">
                      0{index + 1}
                    </span>
                    <KoreanTerm
                      hangul={tenet.hangul}
                      romanization={tenet.romanization}
                      size="xs"
                    />
                  </div>

                  <div className="flex items-baseline gap-2">
                    <h4 className="font-display-regal text-xl font-bold text-hanji">
                      {title}
                    </h4>
                    <span className="text-xs text-hanji-muted">
                      ({tenet.hanja})
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-gold">
                    {tenet.english}
                  </p>

                  <p className="mt-3 text-xs leading-relaxed text-hanji-muted">
                    {meaning}
                  </p>
                </div>

                <div className="mt-4 border-t border-white/10 pt-3">
                  <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-chung-bright/90">
                    <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{app}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PalgwaeWheel;
