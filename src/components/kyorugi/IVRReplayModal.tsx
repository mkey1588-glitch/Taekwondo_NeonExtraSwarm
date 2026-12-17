import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Video,
  XCircle,
} from 'lucide-react';
import type { IVRAppealResult } from '../../types/taekwondo';
import type { BeltAppearanceUpdate } from '../../engine/humanoid3d/types';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import type { ReviewableIncident } from '../../engine/combat/combatTypes';
import { OctagonCanvas } from './OctagonCanvas';

export interface IVRReplayModalProps {
  incident: ReviewableIncident;
  chungBelt: BeltAppearanceUpdate;
  onResolveVerdict: (incident: ReviewableIncident) => IVRAppealResult;
  onClose: () => void;
}

export function IVRReplayModal({
  incident,
  chungBelt,
  onResolveVerdict,
  onClose,
}: IVRReplayModalProps) {
  const { locale, lt } = useI18n();
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [verdict, setVerdict] = useState<IVRAppealResult | null>(null);

  const totalFrames = Math.max(1, incident.frames.length);
  const activeFrame = incident.frames[Math.min(frameIndex, totalFrames - 1)] ?? null;

  useEffect(() => {
    if (!isPlaying || totalFrames <= 1) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev >= totalFrames - 1 ? 0 : prev + 1));
    }, 150);
    return () => window.clearInterval(timer);
  }, [isPlaying, totalFrames]);

  const handleDeliverRuling = () => {
    const result = onResolveVerdict(incident);
    setVerdict(result);
    setIsPlaying(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="hud-card relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#F0B93A]/45 p-4 shadow-2xl sm:p-5">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-[3px]" />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F0B93A]/45 bg-[#F0B93A]/15 text-[#FFD466]">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display-regal text-lg font-bold tracking-wide text-[#F5F2EB]">
                  {locale === 'zh'
                    ? 'WT 3D 即时录像审议 (IVR)'
                    : locale === 'ko'
                      ? 'WT 3D 비디오 판독 (IVR)'
                      : 'WT 3D INSTANT VIDEO REPLAY (IVR)'}
                </h3>
                <KoreanTerm hangul="비디오 판독" size="xs" variant="pill" />
              </div>
              <p className="text-xs text-[#A9B2C3]">
                R{incident.roundNumber} · {Math.ceil(incident.roundClock)}s ·{' '}
                {lt(incident.summary)}
              </p>
            </div>
          </div>

          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-score text-[11px] font-semibold text-[#FFD466]">
            {locale === 'zh'
              ? '申诉成功保留申诉卡'
              : 'WT QUOTA: KEEP IF OVERTURNED'}
          </span>
        </div>

        {/* True 3D Slow-Motion Replay Canvas (Supports 360° Free Orbit!) */}
        <div className="mt-4 overflow-hidden rounded-xl border border-white/12 bg-[#060A14]">
          <OctagonCanvas
            replayFrame={activeFrame}
            chungBelt={chungBelt}
            initialCameraPreset="isometric"
            showCameraBar={true}
            defaultShowDistanceRings={true}
            className="relative h-[250px] w-full sm:h-[290px]"
          />

          <div className="flex items-center gap-3 border-t border-white/10 bg-[#0A0F1A] px-3 py-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/15"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setFrameIndex(0);
                setIsPlaying(true);
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/15"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <input
              type="range"
              min={0}
              max={Math.max(0, totalFrames - 1)}
              value={frameIndex}
              onChange={(e) => {
                setIsPlaying(false);
                setFrameIndex(Number(e.target.value));
              }}
              className="h-1.5 flex-1 accent-[#F0B93A]"
            />
            <span className="font-score text-xs text-[#FFD466]">
              0.25× · F{frameIndex + 1}/{totalFrames}
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#A9B2C3]">
              {locale === 'zh' ? 'PSS 峰值冲击' : 'PSS Sensor Peak'}
            </div>
            <div className="mt-1 font-score text-lg font-bold text-[#F5F2EB]">
              {incident.telemetry.sensorPeak}
              <span className="text-xs font-normal text-[#A9B2C3]">
                {' '}
                / {incident.telemetry.sensorThreshold}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#A9B2C3]">
              {locale === 'zh' ? '八角红线激光测距' : 'Octagon Line Laser'}
            </div>
            <div className="mt-1 font-score text-lg font-bold text-[#F5F2EB]">
              {incident.telemetry.footLineDistanceCm >= 0
                ? `+${incident.telemetry.footLineDistanceCm} cm IN`
                : `${incident.telemetry.footLineDistanceCm} cm OUT`}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#A9B2C3]">
              {locale === 'zh' ? '教练申诉诉求' : 'Coach Claim'}
            </div>
            <div className="mt-1 text-xs font-semibold text-[#FFD466]">
              {lt(incident.technicalClaim)}
            </div>
          </div>
        </div>

        {verdict ? (
          <div
            className={`mt-4 rounded-xl border p-4 ${
              verdict.upheld
                ? 'border-emerald-400/50 bg-emerald-500/15'
                : 'border-red-400/50 bg-red-500/15'
            }`}
          >
            <div className="flex items-start gap-3">
              {verdict.upheld ? (
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-400" />
              )}
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-extrabold tracking-wide text-white">
                    {verdict.upheld
                      ? locale === 'zh'
                        ? '申诉成功 — 改判生效！'
                        : 'APPEAL ACCEPTED — RULING OVERTURNED!'
                      : locale === 'zh'
                        ? '申诉驳回 — 维持原判'
                        : 'APPEAL REJECTED — ORIGINAL RULING STANDS'}
                  </span>
                  <span className="rounded-full bg-black/40 px-2.5 py-0.5 font-score text-xs font-bold text-[#FFD466]">
                    IVR: {verdict.quotaRemaining}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#F5F2EB]/90">
                  {lt(incident.verdictDetail)}
                </p>
              </div>
            </div>

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl bg-[#F0B93A] px-5 py-2 text-xs font-extrabold tracking-wide text-[#090C12] transition hover:bg-[#FFD466]"
              >
                {locale === 'zh' ? '继续比赛 · 계속!' : 'GYE-SOK! (RESUME)'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-[#A9B2C3]">
              <ShieldAlert className="h-4 w-4 text-[#F0B93A]" />
              <span>
                {locale === 'zh'
                  ? '可拖拽360°检视3D接触瞬间，随后提交视频裁判团作出裁决。'
                  : 'Drag to orbit the 3D slow-motion clip, then submit to the WT Video Jury.'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#A9B2C3] hover:bg-white/10"
              >
                {locale === 'zh' ? '取消' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleDeliverRuling}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-[#1E6BFF] to-[#F0B93A] px-4 py-2 text-xs font-extrabold tracking-wide text-white shadow-lg transition hover:brightness-110"
              >
                {locale === 'zh' ? '提交 WT 视频裁判团裁决' : 'SUBMIT TO WT VIDEO JURY'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
