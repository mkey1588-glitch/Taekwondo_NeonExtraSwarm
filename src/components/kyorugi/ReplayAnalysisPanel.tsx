import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  ChevronLeft,
  ChevronRight,
  Film,
  Footprints,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import type {
  MatchReplayRecording,
  ReplayEventType,
  ReplayTimelineEvent,
} from '../../types/taekwondo';
import type { BeltAppearanceUpdate } from '../../engine/humanoid3d/types';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import { createShowcaseOlympicReplay } from '../../engine/combat/replayAnalyzer';
import { OctagonCanvas } from './OctagonCanvas';

export interface ReplayAnalysisPanelProps {
  savedReplays: MatchReplayRecording[];
  initialReplayId?: string | null;
  chungBelt: BeltAppearanceUpdate;
}

type EventFilter = 'all' | 'footwork' | 'feint' | 'block' | 'combo' | 'hit';

const EVENT_COLORS: Record<ReplayEventType, string> = {
  footwork: '#38BDF8',
  feint: '#A855F7',
  'block-success': '#22C58B',
  'just-block': '#F0B93A',
  'block-wrong-zone': '#EF4444',
  'combo-link': '#6366F1',
  'pss-hit': '#3B82F6',
  'counter-timing': '#F59E0B',
  'gam-jeom': '#FB923C',
  'round-end': '#F8FAFC',
};

function matchesFilter(ev: ReplayTimelineEvent, filter: EventFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'footwork') return ev.type === 'footwork';
  if (filter === 'feint') return ev.type === 'feint';
  if (filter === 'block')
    return (
      ev.type === 'block-success' ||
      ev.type === 'just-block' ||
      ev.type === 'block-wrong-zone'
    );
  if (filter === 'combo') return ev.type === 'combo-link';
  return ev.type === 'pss-hit' || ev.type === 'counter-timing';
}

export function ReplayAnalysisPanel({
  savedReplays,
  initialReplayId,
  chungBelt,
}: ReplayAnalysisPanelProps) {
  const { locale, t, lt } = useI18n();

  const showcaseReplay = useMemo(() => createShowcaseOlympicReplay(), []);
  const allReplays = useMemo(
    () => [...savedReplays, showcaseReplay],
    [savedReplays, showcaseReplay]
  );

  const [selectedId, setSelectedId] = useState<string>(
    () => initialReplayId ?? allReplays[0].id
  );
  useEffect(() => {
    if (initialReplayId && allReplays.some((r) => r.id === initialReplayId)) {
      setSelectedId(initialReplayId);
    }
  }, [initialReplayId, allReplays]);

  const activeReplay =
    allReplays.find((r) => r.id === selectedId) ?? allReplays[0];

  const [frameIdx, setFrameIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.25 | 0.5 | 1.0>(0.5);
  const [eventFilter, setEventFilter] = useState<EventFilter>('all');

  const totalFrames = Math.max(1, activeReplay.frames.length);
  const clampedIdx = Math.min(frameIdx, totalFrames - 1);
  const currentFrame = activeReplay.frames[clampedIdx];

  // Reset frame when switching replay recording
  useEffect(() => {
    setFrameIdx(0);
    setIsPlaying(true);
  }, [activeReplay.id]);

  // 15Hz playback scaled by speed (0.25x, 0.5x, 1.0x)
  useEffect(() => {
    if (!isPlaying || totalFrames <= 1) return;
    const intervalMs = Math.max(24, Math.round((1000 / 15) / speed));
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev >= totalFrames - 1 ? 0 : prev + 1));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isPlaying, speed, totalFrames]);

  const filteredEvents = useMemo(
    () => activeReplay.events.filter((e) => matchesFilter(e, eventFilter)),
    [activeReplay.events, eventFilter]
  );

  const jumpToTimeSec = (timeSec: number) => {
    setIsPlaying(false);
    let bestIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < activeReplay.frames.length; i++) {
      const diff = Math.abs(activeReplay.frames[i].timeSec - timeSec);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    setFrameIdx(bestIdx);
  };

  const analysis = activeReplay.analysis;
  const maxTime = Math.max(0.1, activeReplay.durationSec);

  const metricBars = [
    {
      label: t('kyorugi.replayDistance'),
      value: analysis.distanceControlScore,
      color: '#10B981',
    },
    {
      label: t('kyorugi.replayFootwork'),
      value: analysis.footworkVarietyScore,
      color: '#38BDF8',
    },
    {
      label: t('kyorugi.replayFeint'),
      value:
        analysis.feintAttempts > 0
          ? Math.round((analysis.feintConversions / analysis.feintAttempts) * 100)
          : 0,
      sub: `${analysis.feintConversions}/${analysis.feintAttempts}`,
      color: '#A855F7',
    },
    {
      label: t('kyorugi.replayBlockAcc'),
      value:
        analysis.blockAttempts > 0
          ? Math.round((analysis.blockSuccesses / analysis.blockAttempts) * 100)
          : 100,
      sub: `${analysis.blockSuccesses}/${analysis.blockAttempts} (${analysis.justBlocks} JB)`,
      color: '#F0B93A',
    },
    {
      label: t('kyorugi.replayCombo'),
      value: analysis.comboTimingScore,
      sub: `Max ${analysis.maxComboLength}×`,
      color: '#F43F5E',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header & Recording Selector */}
      <div className="hud-card flex flex-col justify-between gap-3 rounded-2xl p-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3">
          <div className="gold-glow flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F0B93A]/45 bg-[#F0B93A]/15 text-[#FFD466]">
            <Film className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display-regal text-lg font-bold text-[#F5F2EB]">
                {t('kyorugi.replayTitle')}
              </h2>
              <KoreanTerm hangul="경기 분석" romanization="Gyeonggi Bunseok" size="xs" variant="pill" />
            </div>
            <p className="text-xs text-[#A9B2C3]">{t('kyorugi.replayOrbitTip')}</p>
          </div>
        </div>

        {/* Recording Switcher Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {allReplays.map((rep) => (
            <button
              key={rep.id}
              type="button"
              onClick={() => setSelectedId(rep.id)}
              className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                rep.id === activeReplay.id
                  ? 'border-[#F0B93A] bg-[#F0B93A]/20 text-[#FFD466]'
                  : 'border-white/10 bg-[#0A0F1A] text-[#A9B2C3] hover:text-white'
              }`}
            >
              {rep.isShowcase
                ? `★ ${t('kyorugi.replayShowcase')}`
                : `${lt(rep.title)}`}
            </button>
          ))}
        </div>
      </div>

      {/* Main 3D Studio Layout: Left = 3D Viewport + Timeline, Right = Tactical Coach Report */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.45fr_1fr]">
        {/* LEFT COLUMN: 3D Octagon Viewer + Event Timeline */}
        <div className="space-y-3">
          {/* Live Frame Telemetry Ribbon */}
          {currentFrame && (
            <div className="hud-card grid grid-cols-3 items-center gap-2 rounded-2xl px-4 py-2.5 text-center">
              <div className="flex items-center justify-between rounded-xl border border-[#1E6BFF]/35 bg-[#1E6BFF]/15 px-3 py-1.5">
                <span className="text-xs font-bold text-[#93C5FD]">
                  CHUNG · {currentFrame.chung.action}
                </span>
                <span className="font-score text-lg font-extrabold text-white">
                  {currentFrame.chung.score}
                </span>
              </div>
              <div className="font-score text-xs font-bold text-[#FFD466]">
                {currentFrame.timeSec.toFixed(2)}s · {currentFrame.distanceM.toFixed(2)}m
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[#E63946]/35 bg-[#E63946]/15 px-3 py-1.5">
                <span className="font-score text-lg font-extrabold text-white">
                  {currentFrame.hong.score}
                </span>
                <span className="text-xs font-bold text-[#FCA5A5]">
                  {currentFrame.hong.action} · HONG
                </span>
              </div>
            </div>
          )}

          {/* True 3D Replay Viewport (Full 360° Free Orbit even when paused!) */}
          <OctagonCanvas
            replayFrame={currentFrame}
            chungBelt={chungBelt}
            initialCameraPreset="isometric"
            showCameraBar={true}
            defaultShowDistanceRings={true}
            className="relative h-[370px] w-full overflow-hidden rounded-2xl border border-white/12 bg-[#060A14] shadow-2xl sm:h-[420px]"
          />

          {/* Interactive Timeline Scrubber + Speed & Step Controls */}
          <div className="hud-card rounded-2xl p-4">
            {/* Color-coded event markers along timeline */}
            <div className="relative mb-2 h-6 w-full">
              {activeReplay.events.map((ev) => {
                const leftPct = Math.max(0, Math.min(100, (ev.timeSec / maxTime) * 100));
                const color = EVENT_COLORS[ev.type] ?? '#FFFFFF';
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => jumpToTimeSec(ev.timeSec)}
                    title={`${ev.timeSec.toFixed(1)}s — ${lt(ev.label)}`}
                    style={{ left: `${leftPct}%`, backgroundColor: color }}
                    className="absolute top-1 h-4 w-2 -translate-x-1/2 cursor-pointer rounded-full opacity-85 transition hover:scale-125 hover:opacity-100"
                  />
                );
              })}
            </div>

            <input
              type="range"
              min={0}
              max={Math.max(0, totalFrames - 1)}
              value={clampedIdx}
              onChange={(e) => {
                setIsPlaying(false);
                setFrameIdx(Number(e.target.value));
              }}
              className="h-2 w-full accent-[#F0B93A]"
              aria-label="3D Replay Timeline Scrubber"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F0B93A] px-3.5 py-2 text-xs font-extrabold text-[#090C12] hover:bg-[#FFD466]"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                  {isPlaying ? t('common.pause') : t('common.play')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setFrameIdx((i) => Math.max(0, i - 1));
                  }}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/15"
                  title="Step Back 1 Frame"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setFrameIdx((i) => Math.min(totalFrames - 1, i + 1));
                  }}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/15"
                  title="Step Forward 1 Frame"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFrameIdx(0);
                    setIsPlaying(true);
                  }}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/15"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Speed Selector (0.25x / 0.5x / 1.0x) */}
              <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0A0F1A] p-1">
                {([0.25, 0.5, 1.0] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 font-score text-xs font-bold transition ${
                      speed === sp
                        ? 'bg-[#1E6BFF] text-white'
                        : 'text-[#A9B2C3] hover:text-white'
                    }`}
                  >
                    {sp}×
                  </button>
                ))}
              </div>

              <span className="font-score text-xs text-[#A9B2C3]">
                Frame {clampedIdx + 1} / {totalFrames}
              </span>
            </div>

            {/* Filterable Jump-to-Event List */}
            <div className="mt-4 border-t border-white/10 pt-3">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all' as const, label: t('common.all'), icon: Activity },
                    { id: 'footwork' as const, label: locale === 'zh' ? '步法' : 'Footwork', icon: Footprints },
                    { id: 'feint' as const, label: locale === 'zh' ? '假动作' : 'Feints', icon: Sparkles },
                    { id: 'block' as const, label: locale === 'zh' ? '三区格挡' : 'Blocks', icon: Shield },
                    { id: 'combo' as const, label: locale === 'zh' ? '连招' : 'Combos', icon: Swords },
                    { id: 'hit' as const, label: locale === 'zh' ? '命中/迎击' : 'Hits', icon: Award },
                  ] as const
                ).map((f) => {
                  const Icon = f.icon;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setEventFilter(f.id)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        eventFilter === f.id
                          ? 'bg-[#1E6BFF] text-white'
                          : 'border border-white/10 bg-white/5 text-[#A9B2C3] hover:text-white'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
                {filteredEvents.map((ev) => {
                  const color = EVENT_COLORS[ev.type] ?? '#94A3B8';
                  const isNearCurrent =
                    currentFrame && Math.abs(currentFrame.timeSec - ev.timeSec) < 0.35;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => jumpToTimeSec(ev.timeSec)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        isNearCurrent
                          ? 'border-[#F0B93A] bg-[#F0B93A]/20 text-white'
                          : 'border-white/10 bg-[#0A0F1A] text-[#F5F2EB]/90 hover:border-white/30'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="font-score text-[10px] text-[#A9B2C3]">
                        {ev.timeSec.toFixed(1)}s
                      </span>
                      <span>{lt(ev.label)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Tactical Coach Analytics Dashboard */}
        <div className="hud-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#F0B93A]">
                  {t('kyorugi.replayCoach')}
                </div>
                <h3 className="mt-0.5 text-lg font-bold text-[#F5F2EB]">
                  {lt(activeReplay.title)}
                </h3>
                <div className="mt-1 font-score text-xs text-[#A9B2C3]">
                  {activeReplay.opponentName} · {activeReplay.finalScore.chung}–
                  {activeReplay.finalScore.hong} ({activeReplay.winReason ?? 'PTF'})
                </div>
              </div>

              {/* Overall Tactical Grade Medallion */}
              <div className="gold-glow flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border border-[#F0B93A]/60 bg-[#F0B93A]/15">
                <span className="font-display-regal text-3xl font-extrabold leading-none text-[#FFD466]">
                  {analysis.overallGrade}
                </span>
                <span className="font-score mt-0.5 text-[10px] font-bold text-white">
                  {analysis.overallScore}/100
                </span>
              </div>
            </div>

            {/* 5 Quantified Tactical Metric Bars */}
            <div className="mt-4 space-y-3">
              {metricBars.map((m) => (
                <div key={m.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#F5F2EB]">{m.label}</span>
                    <span className="font-score font-bold text-[#FFD466]">
                      {m.value}%
                      {m.sub && (
                        <span className="ml-1.5 text-[10px] font-normal text-[#A9B2C3]">
                          ({m.sub})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, Math.min(100, m.value))}%`,
                        backgroundColor: m.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* 3-Zone Blocking Accuracy Breakdown (High / Mid / Low) */}
            <div className="mt-4 rounded-xl border border-white/10 bg-[#0A0F1A] p-3">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-purple-300">
                {locale === 'zh'
                  ? '上 / 中 / 下 三区格挡细项准确率'
                  : 'High / Mid / Low Zone Block Accuracy'}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center font-score">
                <div className="rounded-lg border border-purple-400/30 bg-purple-500/10 p-2">
                  <div className="text-[10px] text-purple-200">HIGH · 상</div>
                  <div className="text-base font-extrabold text-white">
                    {analysis.blockAccuracyByZone.high}%
                  </div>
                </div>
                <div className="rounded-lg border border-blue-400/30 bg-blue-500/10 p-2">
                  <div className="text-[10px] text-blue-200">MID · 중</div>
                  <div className="text-base font-extrabold text-white">
                    {analysis.blockAccuracyByZone.mid}%
                  </div>
                </div>
                <div className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 p-2">
                  <div className="text-[10px] text-cyan-200">LOW · 하</div>
                  <div className="text-base font-extrabold text-white">
                    {analysis.blockAccuracyByZone.low}%
                  </div>
                </div>
              </div>
            </div>

            {/* Localized Coaching Recommendations */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#FFD466]">
                <Lightbulb className="h-4 w-4" />
                <span>
                  {locale === 'zh'
                    ? '国技院战术教练诊断建议'
                    : locale === 'ko'
                      ? '코치 전술 피드백'
                      : 'Tactical Coach Recommendations'}
                </span>
              </div>
              {analysis.coachingTips.map((tip, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs leading-relaxed text-[#F5F2EB]/90"
                >
                  {lt(tip)}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
