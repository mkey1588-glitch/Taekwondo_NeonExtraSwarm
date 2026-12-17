import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  CameraOff,
  CheckCircle2,
  Cpu,
  Lock,
  Sparkles,
  Target,
  Video,
} from 'lucide-react';
import type {
  PoseCoachEvaluation,
  PoseCoachTargetId,
  PoseLandmark2D,
} from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import { useDojangStore } from '../../store/useDojangStore';
import { soundEngine } from '../../audio/soundEngine';
import { KoreanTerm } from '../common/KoreanTerm';
import {
  POSE_COACH_TARGETS,
  POSE_CONNECTIONS,
  POSE_LANDMARK,
  computeJointAngleDeg,
  evaluateKukkiwonPose,
  generateSyntheticDemoLandmarks,
  getPoseCoachTargetMeta,
} from '../../engine/poseCoach/poseMetrics';
import {
  createWebcamPoseTracker,
  type WebcamPoseTrackerController,
} from '../../engine/poseCoach/webcamPoseTracker';

export interface WebcamPoseCoachPanelProps {
  initialTargetId?: PoseCoachTargetId;
  className?: string;
}

type TrackingSource = 'demo' | 'webcam';

export const WebcamPoseCoachPanel: React.FC<WebcamPoseCoachPanelProps> = ({
  initialTargetId = 'ap-kubi',
  className = '',
}) => {
  const { locale, t, lt } = useI18n();
  const { state, recordPoseCoachScore } = useDojangStore();

  const [targetId, setTargetId] = useState<PoseCoachTargetId>(initialTargetId);
  const [source, setSource] = useState<TrackingSource>('demo');
  const [demoQuality, setDemoQuality] = useState<'perfect' | 'flawed'>('perfect');
  const [cameraBusy, setCameraBusy] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const [evaluation, setEvaluation] = useState<PoseCoachEvaluation>(() =>
    evaluateKukkiwonPose(
      initialTargetId,
      generateSyntheticDemoLandmarks(initialTargetId, 0, 'perfect')
    )
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackerRef = useRef<WebcamPoseTrackerController | null>(null);
  const liveLandmarksRef = useRef<PoseLandmark2D[] | null>(null);

  const propsRef = useRef({ targetId, source, demoQuality });
  propsRef.current = { targetId, source, demoQuality };

  const targetMeta = useMemo(() => getPoseCoachTargetMeta(targetId), [targetId]);
  const bestScoreForTarget = state.bestPoseCoachScores[targetId] ?? 0;

  // Clean up webcam stream & MediaPipe detector on unmount
  useEffect(() => {
    const tracker = createWebcamPoseTracker();
    trackerRef.current = tracker;
    return () => {
      tracker.stop();
      trackerRef.current = null;
    };
  }, []);

  // Re-evaluate immediately when target or demo quality changes
  useEffect(() => {
    if (source === 'demo') {
      const lm = generateSyntheticDemoLandmarks(targetId, performance.now() / 1000, demoQuality);
      setEvaluation(evaluateKukkiwonPose(targetId, lm));
    }
  }, [targetId, demoQuality, source]);

  const handleStopCamera = useCallback(() => {
    soundEngine.playUiClick();
    trackerRef.current?.stop();
    liveLandmarksRef.current = null;
    setSource('demo');
    setCameraBusy(false);
  }, []);

  const handleStartCamera = useCallback(async () => {
    soundEngine.unlockAudio();
    soundEngine.playUiClick();
    const videoEl = videoRef.current;
    const tracker = trackerRef.current;
    if (!videoEl || !tracker) return;

    setCameraBusy(true);
    setFallbackNotice(null);
    const res = await tracker.start(videoEl, (lm) => {
      liveLandmarksRef.current = lm;
    });
    setCameraBusy(false);

    if (res.ok) {
      setSource('webcam');
      soundEngine.playSuccess();
    } else {
      setSource('demo');
      setFallbackNotice(t('poseCoach.cameraFallback'));
      soundEngine.playClapper();
    }
  }, [t]);

  const handleClaimScore = () => {
    soundEngine.unlockAudio();
    const { xpEarned } = recordPoseCoachScore(targetId, evaluation.overallScore);
    if (evaluation.overallScore >= 85) {
      soundEngine.playPssScore(3);
    } else {
      soundEngine.playPssScore(2);
    }
    setSaveToast(
      t('poseCoach.scoreSaved', { score: evaluation.overallScore, xp: xpEarned })
    );
    window.setTimeout(() => setSaveToast(null), 2600);
  };

  // 60fps High-DPI Skeletal Canvas & Live Angle Overlay Loop
  useEffect(() => {
    const container = stageRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = Math.max(280, Math.floor(container.clientWidth || 640));
    let h = Math.max(220, Math.floor(container.clientHeight || 420));
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const nextW = Math.max(280, Math.floor(container.clientWidth || w));
      const nextH = Math.max(220, Math.floor(container.clientHeight || h));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      w = nextW;
      h = nextH;
      dpr = nextDpr;
      const pixelW = Math.floor(w * dpr);
      const pixelH = Math.floor(h * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastEvalTs = 0;

    const frame = (now: number) => {
      const { targetId: curTarget, source: curSource, demoQuality: curQuality } = propsRef.current;
      const tSec = now / 1000;

      const ghostLandmarks = generateSyntheticDemoLandmarks(curTarget, tSec, 'perfect');
      const activeLandmarks =
        curSource === 'webcam'
          ? liveLandmarksRef.current
          : generateSyntheticDemoLandmarks(curTarget, tSec, curQuality);

      let latestEval: PoseCoachEvaluation | null = null;
      if (activeLandmarks) {
        latestEval = evaluateKukkiwonPose(curTarget, activeLandmarks);
        if (now - lastEvalTs > 110) {
          lastEvalTs = now;
          setEvaluation(latestEval);
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Draw atmospheric Dojang Calibration Studio background in Demo Mode
      if (curSource === 'demo') {
        drawCalibrationBackdrop(ctx, w, h);
      }

      // Draw translucent Kukkiwon Reference Ghost Silhouette when showing flawed demo OR live webcam
      if (curSource === 'webcam' || curQuality === 'flawed') {
        drawSkeleton(ctx, ghostLandmarks, w, h, {
          stroke: 'rgba(56, 189, 248, 0.36)',
          jointFill: 'rgba(56, 189, 248, 0.45)',
          dashed: true,
          lineWidth: 2.5,
          showHead: true,
        });
      }

      // Draw Active Evaluated Skeleton + Live Geometric Degree Arcs
      if (activeLandmarks && latestEval) {
        const mainColor =
          latestEval.status === 'excellent'
            ? '#22C58B'
            : latestEval.status === 'good'
            ? '#F0B93A'
            : '#FF5A67';
        drawSkeleton(ctx, activeLandmarks, w, h, {
          stroke: mainColor,
          jointFill: '#F5F2EB',
          dashed: false,
          lineWidth: 4.2,
          showHead: true,
          glowColor: mainColor,
        });

        const meta = getPoseCoachTargetMeta(curTarget);
        meta.angleArcJoints.forEach(([aIdx, bIdx, cIdx], i) => {
          const a = activeLandmarks[aIdx];
          const b = activeLandmarks[bIdx];
          const c = activeLandmarks[cIdx];
          if (!a || !b || !c) return;
          const deg = computeJointAngleDeg(a, b, c);
          const metric = latestEval?.metrics[i];
          const ok = metric ? metric.passed : latestEval?.status === 'excellent';
          drawJointAngleArc(ctx, a, b, c, w, h, deg, ok);
        });
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  // Score ring styling
  const scoreColor =
    evaluation.status === 'excellent'
      ? '#22C58B'
      : evaluation.status === 'good'
      ? '#F0B93A'
      : '#FF5A67';
  const statusLabel =
    evaluation.status === 'excellent'
      ? t('poseCoach.statusExcellent')
      : evaluation.status === 'good'
      ? t('poseCoach.statusGood')
      : t('poseCoach.statusAdjust');

  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - evaluation.overallScore / 100);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header & Source Controls */}
      <div className="hud-card rounded-2xl p-4 border border-white/10 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#22C58B]/15 border border-[#22C58B]/40 text-[#6EE7B7] text-[11px] font-bold">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>{t('poseCoach.privacyBadge')}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1E6BFF]/15 border border-[#1E6BFF]/35 text-[#93C5FD] text-[10px] font-semibold">
                <Cpu className="w-3 h-3" />
                <span>MediaPipe 33-Landmark</span>
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#F5F2EB] tracking-tight">
              {t('poseCoach.title')}
            </h2>
          </div>

          {/* Camera vs Demo Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            {source === 'webcam' ? (
              <button
                type="button"
                onClick={handleStopCamera}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E63946] hover:brightness-110 text-white text-xs font-bold shadow-lg transition-all cursor-pointer"
              >
                <CameraOff className="w-4 h-4" />
                <span>{t('poseCoach.stopCamera')}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={cameraBusy}
                onClick={handleStartCamera}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#1E6BFF] to-[#2B7BFF] hover:brightness-110 disabled:opacity-60 text-white text-xs font-bold shadow-[0_0_20px_-4px_rgba(30,107,255,0.65)] transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>
                  {cameraBusy
                    ? locale === 'zh'
                      ? '正在启动本地 AI...'
                      : locale === 'ko'
                      ? '로컬 AI 로딩 중...'
                      : 'Starting Local AI...'
                    : t('poseCoach.startCamera')}
                </span>
              </button>
            )}

            {source === 'demo' && (
              <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setDemoQuality('perfect');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    demoQuality === 'perfect'
                      ? 'bg-[#22C58B] text-[#090C12]'
                      : 'text-[#A9B2C3] hover:text-white'
                  }`}
                >
                  {t('poseCoach.demoPerfect')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setDemoQuality('flawed');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    demoQuality === 'flawed'
                      ? 'bg-[#E63946] text-white'
                      : 'text-[#A9B2C3] hover:text-white'
                  }`}
                >
                  {t('poseCoach.demoFlawed')}
                </button>
              </div>
            )}
          </div>
        </div>

        {fallbackNotice && (
          <div className="flex items-center gap-2 rounded-xl bg-[#F0B93A]/12 border border-[#F0B93A]/40 px-3 py-2 text-xs text-[#FDE68A]">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#F0B93A]" />
            <span>{fallbackNotice}</span>
          </div>
        )}

        {/* 8-Posture Kukkiwon Target Selector Pills */}
        <div className="space-y-2 pt-1 border-t border-white/10">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#A9B2C3] flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-[#F0B93A]" />
            <span>{t('poseCoach.selectPosture')}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {POSE_COACH_TARGETS.map((item) => {
              const active = item.id === targetId;
              const best = state.bestPoseCoachScores[item.id];
              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setTargetId(item.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      soundEngine.playUiClick();
                      setTargetId(item.id);
                    }
                  }}
                  className={`rounded-xl p-2.5 border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-br from-[#1E6BFF]/22 to-[#F0B93A]/12 border-[#F0B93A]/70 shadow-[0_0_18px_-6px_rgba(240,185,58,0.5)]'
                      : 'bg-white/[0.03] border-white/10 hover:border-white/25 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#F5F2EB] truncate">
                      {lt(item.name)}
                    </span>
                    {best !== undefined && best > 0 && (
                      <span className="font-score text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#22C58B]/15 text-[#6EE7B7] shrink-0">
                        {best}
                      </span>
                    )}
                  </div>
                  <div className="mt-1">
                    <KoreanTerm hangul={item.hangul} size="xs" variant="inline" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Split-Screen Live Skeleton Overlay + Real-Time Angle Coaching Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Webcam Video + 60fps Biomechanical Skeletal Overlay Canvas */}
        <div
          ref={stageRef}
          className="lg:col-span-7 relative rounded-2xl border border-white/12 bg-[#090D16] overflow-hidden shadow-2xl min-h-[320px] sm:min-h-[420px] lg:min-h-[480px] aspect-[4/3] lg:aspect-auto"
        >
          {/* Mirrored local webcam stream (only visible when webcam active) */}
          <video
            ref={videoRef}
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] transition-opacity duration-300 ${
              source === 'webcam' ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />

          {/* 60fps Skeletal & Degree Arc Overlay Canvas (out-of-flow so ResizeObserver never self-triggers) */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 z-10 block w-full h-full"
          />

          {/* Top-Left Live Source Pill */}
          <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 pointer-events-none">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#090C12]/82 backdrop-blur-md border border-white/15 text-[11px] font-bold text-[#F5F2EB]">
              <span
                className={`w-2 h-2 rounded-full animate-pulse ${
                  source === 'webcam' ? 'bg-[#E63946]' : 'bg-[#22C58B]'
                }`}
              />
              {source === 'webcam' ? (
                <span className="inline-flex items-center gap-1">
                  <Video className="w-3 h-3 text-[#FF858E]" />
                  <span>LIVE LOCAL AI</span>
                </span>
              ) : (
                <span>
                  {t('poseCoach.demoMode')} ·{' '}
                  {demoQuality === 'perfect'
                    ? t('poseCoach.demoPerfect')
                    : t('poseCoach.demoFlawed')}
                </span>
              )}
            </span>
          </div>

          {/* Bottom-Left Ghost Legend when Flawed/Webcam */}
          {(source === 'webcam' || demoQuality === 'flawed') && (
            <div className="absolute bottom-3 left-3 z-20 pointer-events-none px-2.5 py-1 rounded-lg bg-[#090C12]/80 backdrop-blur-md border border-sky-400/35 text-[10px] font-semibold text-sky-300">
              ┄┄ {locale === 'zh' ? '青色虚线：国技院标准参考骨架' : locale === 'ko' ? '청색 점선: 국기원 기준 골격' : 'Cyan Dashed: Kukkiwon Ideal Reference'}
            </div>
          )}
        </div>

        {/* Right: 0–100 Kukkiwon Score Ring, Angle Metrics & Real-Time Coaching Tips */}
        <div className="lg:col-span-5 hud-card rounded-2xl p-4 sm:p-5 border border-white/10 flex flex-col justify-between gap-4">
          {/* Score Ring Header */}
          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24 shrink-0">
              <svg viewBox="0 0 96 96" className="w-full h-full -rotate-90">
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke={scoreColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-score text-2xl font-black text-[#F5F2EB] leading-none">
                  {evaluation.overallScore}
                </span>
                <span className="text-[9px] font-score text-[#A9B2C3] mt-0.5">/ 100</span>
              </div>
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="text-[10px] uppercase tracking-wider font-bold text-[#A9B2C3]">
                {t('poseCoach.scoreLabel')}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base font-bold text-[#F5F2EB]">
                  {lt(targetMeta.name)}
                </span>
                <KoreanTerm
                  hangul={targetMeta.hangul}
                  romanization={targetMeta.romanization}
                  size="xs"
                  variant="pill"
                />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="text-[11px] font-bold px-2 py-0.5 rounded-md border"
                  style={{
                    color: scoreColor,
                    borderColor: `${scoreColor}66`,
                    backgroundColor: `${scoreColor}1F`,
                  }}
                >
                  {statusLabel}
                </span>
                <span className="text-[11px] text-[#A9B2C3] font-score">
                  {t('poseCoach.bestScore')}: <strong className="text-[#F5F2EB]">{bestScoreForTarget}</strong>
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#A9B2C3] leading-relaxed bg-white/[0.025] rounded-xl p-2.5 border border-white/5">
            {lt(targetMeta.summary)}
          </p>

          {/* Geometric Angle Metrics Checklist */}
          <div className="space-y-2">
            {evaluation.metrics.map((m) => (
              <div
                key={m.key}
                className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 border transition-colors ${
                  m.passed
                    ? 'bg-[#22C58B]/8 border-[#22C58B]/30'
                    : 'bg-[#E63946]/10 border-[#E63946]/35'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {m.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#22C58B] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#FF6B77] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#F5F2EB] truncate">
                      {lt(m.label)}
                    </div>
                    <div className="text-[10px] font-score text-[#A9B2C3]">
                      Kukkiwon: {m.targetRange}
                    </div>
                  </div>
                </div>
                <span
                  className={`font-score text-sm font-extrabold shrink-0 ${
                    m.passed ? 'text-[#6EE7B7]' : 'text-[#FF858E]'
                  }`}
                >
                  {m.measuredDeg}°
                </span>
              </div>
            ))}
          </div>

          {/* Live Corrective Coaching Tips */}
          <div className="rounded-xl p-3 bg-[#0A0E17] border border-white/10 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#F0B93A] flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" />
              <span>{t('poseCoach.tipsTitle')}</span>
            </div>
            <ul className="space-y-1">
              {evaluation.coachingTips.map((tip, idx) => (
                <li key={idx} className="text-xs text-[#D8DFEC] leading-relaxed flex items-start gap-1.5">
                  <span className="text-[#F0B93A] mt-0.5">•</span>
                  <span>{lt(tip)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Record Score & Claim XP Button */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleClaimScore}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#F0B93A] to-[#FFD466] hover:brightness-110 text-[#090C12] font-extrabold text-xs sm:text-sm shadow-[0_0_24px_-6px_rgba(240,185,58,0.65)] transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{t('poseCoach.claimScoreXp')}</span>
            </button>
            {saveToast && (
              <div className="text-center text-xs font-bold text-[#6EE7B7] bg-[#22C58B]/12 border border-[#22C58B]/35 rounded-lg py-1.5 px-3">
                {saveToast}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// CANVAS SKELETAL RENDERING & GEOMETRIC DEGREE ARC HELPERS
// ============================================================================

function drawCalibrationBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 16, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  bg.addColorStop(0, '#141E33');
  bg.addColorStop(0.65, '#0B101C');
  bg.addColorStop(1, '#070A12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle calibration grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  const step = 44;
  for (let x = step; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Ground mat horizon line
  const floorY = h * 0.90;
  ctx.strokeStyle = 'rgba(240, 185, 58, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, floorY);
  ctx.lineTo(w * 0.92, floorY);
  ctx.stroke();
}

function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: readonly PoseLandmark2D[],
  w: number,
  h: number,
  opts: {
    stroke: string;
    jointFill: string;
    dashed: boolean;
    lineWidth: number;
    showHead: boolean;
    glowColor?: string;
  }
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = opts.stroke;
  ctx.lineWidth = opts.lineWidth;
  if (opts.dashed) ctx.setLineDash([6, 6]);
  if (opts.glowColor) {
    ctx.shadowColor = opts.glowColor;
    ctx.shadowBlur = 12;
  }

  // Draw bone segments
  for (const [i, j] of POSE_CONNECTIONS) {
    const a = landmarks[i];
    const b = landmarks[j];
    if (!a || !b || (a.visibility ?? 1) < 0.25 || (b.visibility ?? 1) < 0.25) continue;
    ctx.beginPath();
    ctx.moveTo(a.x * w, a.y * h);
    ctx.lineTo(b.x * w, b.y * h);
    ctx.stroke();
  }

  // Head & neck connector
  if (opts.showHead) {
    const nose = landmarks[POSE_LANDMARK.NOSE];
    const ls = landmarks[POSE_LANDMARK.LEFT_SHOULDER];
    const rs = landmarks[POSE_LANDMARK.RIGHT_SHOULDER];
    if (nose && ls && rs) {
      const neckX = ((ls.x + rs.x) * 0.5) * w;
      const neckY = ((ls.y + rs.y) * 0.5) * h;
      const headX = nose.x * w;
      const headY = nose.y * h;
      ctx.beginPath();
      ctx.moveTo(neckX, neckY);
      ctx.lineTo(headX, headY + 14);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(headX, headY, 17, 0, Math.PI * 2);
      ctx.fillStyle = opts.dashed ? 'rgba(56,189,248,0.12)' : 'rgba(15,23,42,0.75)';
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.setLineDash([]);
  ctx.shadowBlur = 0;

  // Draw crisp joint nodes
  const keyNodes = [
    POSE_LANDMARK.LEFT_SHOULDER,
    POSE_LANDMARK.RIGHT_SHOULDER,
    POSE_LANDMARK.LEFT_ELBOW,
    POSE_LANDMARK.RIGHT_ELBOW,
    POSE_LANDMARK.LEFT_WRIST,
    POSE_LANDMARK.RIGHT_WRIST,
    POSE_LANDMARK.LEFT_HIP,
    POSE_LANDMARK.RIGHT_HIP,
    POSE_LANDMARK.LEFT_KNEE,
    POSE_LANDMARK.RIGHT_KNEE,
    POSE_LANDMARK.LEFT_ANKLE,
    POSE_LANDMARK.RIGHT_ANKLE,
  ];
  for (const idx of keyNodes) {
    const pt = landmarks[idx];
    if (!pt || (pt.visibility ?? 1) < 0.25) continue;
    ctx.beginPath();
    ctx.arc(pt.x * w, pt.y * h, opts.dashed ? 3.2 : 5, 0, Math.PI * 2);
    ctx.fillStyle = opts.jointFill;
    ctx.fill();
    ctx.strokeStyle = opts.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawJointAngleArc(
  ctx: CanvasRenderingContext2D,
  a: PoseLandmark2D,
  b: PoseLandmark2D,
  c: PoseLandmark2D,
  w: number,
  h: number,
  deg: number,
  passed: boolean
) {
  const bx = b.x * w;
  const by = b.y * h;
  const angA = Math.atan2(a.y * h - by, a.x * w - bx);
  const angC = Math.atan2(c.y * h - by, c.x * w - bx);

  // Shortest sweep between angA and angC
  let diff = angC - angA;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  const color = passed ? '#22C58B' : '#FF5A67';
  const radius = 24;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.arc(bx, by, radius, angA, angA + diff, diff < 0);
  ctx.closePath();
  ctx.fillStyle = passed ? 'rgba(34, 197, 139, 0.22)' : 'rgba(255, 90, 103, 0.24)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(bx, by, radius, angA, angA + diff, diff < 0);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Crisp angle badge pill offset along bisector
  const midAng = angA + diff * 0.5;
  const lx = Math.max(36, Math.min(w - 36, bx + Math.cos(midAng) * 42));
  const ly = Math.max(22, Math.min(h - 22, by + Math.sin(midAng) * 42));
  const label = `${deg}° ${passed ? '✓' : '!'}`;

  ctx.font = '700 11px "JetBrains Mono", monospace';
  const tw = ctx.measureText(label).width;
  const padX = 7;
  const pillW = tw + padX * 2;
  const pillH = 20;

  ctx.fillStyle = 'rgba(9, 12, 18, 0.90)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(lx - pillW / 2, ly - pillH / 2, pillW, pillH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = passed ? '#6EE7B7' : '#FCA5A5';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, lx, ly + 0.5);
  ctx.restore();
}

export default WebcamPoseCoachPanel;
