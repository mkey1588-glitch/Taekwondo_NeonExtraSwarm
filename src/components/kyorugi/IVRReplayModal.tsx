import { useEffect, useRef, useState } from 'react';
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
import type { ReviewableIncident } from '../../engine/combat/combatTypes';
import {
  createArenaProjection,
  drawOlympicArena,
  drawOlympicFighter,
  replaySnapshotToRenderable,
} from './fighterRenderer';

export interface IVRReplayModalProps {
  incident: ReviewableIncident;
  chungBeltColor: string;
  hongBeltColor: string;
  onResolveVerdict: (incident: ReviewableIncident) => IVRAppealResult;
  onClose: () => void;
}

export function IVRReplayModal({
  incident,
  chungBeltColor,
  hongBeltColor,
  onResolveVerdict,
  onClose,
}: IVRReplayModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [verdict, setVerdict] = useState<IVRAppealResult | null>(null);

  const totalFrames = Math.max(1, incident.frames.length);

  // Slow-motion 0.25x playback loop
  useEffect(() => {
    if (!isPlaying || totalFrames <= 1) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => {
        if (prev >= totalFrames - 1) return 0;
        return prev + 1;
      });
    }, 145);
    return () => window.clearInterval(timer);
  }, [isPlaying, totalFrames]);

  // Render captured slow-motion frame onto replay canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frame = incident.frames[Math.min(frameIndex, totalFrames - 1)];
    if (!frame) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 640;
    const height = 290;
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const proj = createArenaProjection(width, height);
    drawOlympicArena(ctx, proj, {
      simTime: frame.simTime,
      chungBoundaryDist: frame.boundaryDistChung,
      hongBoundaryDist: frame.boundaryDistHong,
      chungX: frame.chung.x,
      hongX: frame.hong.x,
      isReplayMode: true,
    });

    const fighters = [
      replaySnapshotToRenderable(frame.chung, 'chung', chungBeltColor),
      replaySnapshotToRenderable(frame.hong, 'hong', hongBeltColor),
    ].sort((a, b) => a.z - b.z);

    for (const f of fighters) {
      drawOlympicFighter(ctx, proj, f);
    }

    // Broadcast slow-motion scanline + telemetry corner stamp
    ctx.fillStyle = 'rgba(240, 185, 58, 0.14)';
    ctx.fillRect(14, 14, 170, 26);
    ctx.strokeStyle = 'rgba(240, 185, 58, 0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(14, 14, 170, 26);
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FFD466';
    ctx.fillText(`IVR 0.25× · F${(frameIndex + 1).toString().padStart(2, '0')}/${totalFrames}`, 24, 31);

    // Highlight contact laser reticle if frame carries contactEvent
    if (frame.contactEvent) {
      const cx = width * 0.5 + frame.contactEvent.x * proj.scaleX;
      const cy = proj.centerY - frame.contactEvent.yOffset * proj.scaleX * 0.96;
      ctx.strokeStyle = frame.contactEvent.scored ? '#22C58B' : '#F0B93A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 32, cy);
      ctx.lineTo(cx + 32, cy);
      ctx.moveTo(cx, cy - 32);
      ctx.lineTo(cx, cy + 32);
      ctx.stroke();
    }

    ctx.restore();
  }, [frameIndex, totalFrames, incident, chungBeltColor, hongBeltColor]);

  const handleDeliverRuling = () => {
    const result = onResolveVerdict(incident);
    setVerdict(result);
    setIsPlaying(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Instant Video Replay Review"
    >
      <div className="hud-card relative w-full max-w-3xl overflow-hidden rounded-2xl border border-[#F0B93A]/45 p-5 shadow-2xl">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-[3px]" />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F0B93A]/45 bg-[#F0B93A]/15 text-[#FFD466]">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display-regal text-lg font-bold tracking-wide text-[#F5F2EB]">
                WT INSTANT VIDEO REPLAY (IVR)
              </h3>
              <p className="text-xs text-[#A9B2C3]">
                Round {incident.roundNumber} · Clock {Math.ceil(incident.roundClock)}s ·{' '}
                {incident.summary}
              </p>
            </div>
          </div>

          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-score text-[11px] font-semibold text-[#FFD466]">
            WT QUOTA RULE: KEEP IF OVERTURNED
          </span>
        </div>

        {/* Slow-Motion Replay Canvas */}
        <div className="mt-4 overflow-hidden rounded-xl border border-white/12 bg-[#050811]">
          <canvas ref={canvasRef} className="block h-[240px] w-full sm:h-[280px]" />

          {/* Replay Scrub Controls */}
          <div className="flex items-center gap-3 border-t border-white/10 bg-[#0A0F1A] px-3 py-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/15"
              aria-label={isPlaying ? 'Pause slow motion' : 'Play slow motion'}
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
              aria-label="Restart clip"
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
              aria-label="Replay frame scrubber"
            />
            <span className="font-score text-xs text-[#A9B2C3]">
              Frame {frameIndex + 1}/{totalFrames}
            </span>
          </div>
        </div>

        {/* Sensor & Foot-Line Telemetry Strip */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#A9B2C3]">
              PSS Sensor Peak
            </div>
            <div className="mt-1 font-score text-lg font-bold text-[#F5F2EB]">
              {incident.telemetry.sensorPeak}
              <span className="text-xs font-normal text-[#A9B2C3]">
                {' '}
                / {incident.telemetry.sensorThreshold} thresh
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#A9B2C3]">
              Octagon Line Laser
            </div>
            <div className="mt-1 font-score text-lg font-bold text-[#F5F2EB]">
              {incident.telemetry.footLineDistanceCm >= 0
                ? `+${incident.telemetry.footLineDistanceCm} cm IN`
                : `${incident.telemetry.footLineDistanceCm} cm OUT`}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#A9B2C3]">
              Coach Appeal Claim
            </div>
            <div className="mt-1 text-xs font-semibold text-[#FFD466]">
              {incident.technicalClaim}
            </div>
          </div>
        </div>

        {/* Official Verdict Box or Deliver Button */}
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
                      ? 'APPEAL ACCEPTED — RULING OVERTURNED!'
                      : 'APPEAL REJECTED — ORIGINAL RULING STANDS'}
                  </span>
                  <span className="rounded-full bg-black/40 px-2.5 py-0.5 font-score text-xs font-bold text-[#FFD466]">
                    IVR CARDS LEFT: {verdict.quotaRemaining}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#F5F2EB]/90">
                  {incident.verdictDetail} ({verdict.summary})
                </p>
              </div>
            </div>

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl bg-[#F0B93A] px-5 py-2 text-xs font-extrabold tracking-wide text-[#090C12] transition hover:bg-[#FFD466]"
              >
                GYE-SOK! (RESUME BOUT)
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-[#A9B2C3]">
              <ShieldAlert className="h-4 w-4 text-[#F0B93A]" />
              <span>
                Jury Review Board ready. Inspect slow-motion frames, then issue official WT verdict.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#A9B2C3] hover:bg-white/10"
              >
                Cancel Appeal
              </button>
              <button
                type="button"
                onClick={handleDeliverRuling}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-[#1E6BFF] to-[#F0B93A] px-4 py-2 text-xs font-extrabold tracking-wide text-white shadow-lg transition hover:brightness-110"
              >
                SUBMIT TO WT VIDEO JURY
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
