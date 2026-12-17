import { useEffect, useRef, useState } from 'react';
import { Camera, Crosshair, Move3d } from 'lucide-react';
import type {
  BeltAppearanceUpdate,
  CameraPreset,
} from '../../engine/humanoid3d/types';
import type { ReplayFrame3D } from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import type {
  CombatVfx,
  FighterState,
  FootPlantEvent,
  PssImpactEvent,
  RefereeCallout,
} from '../../engine/combat/combatTypes';
import {
  createOctagon3DScene,
  type Octagon3DController,
  type OctagonFighterRenderInput,
} from './octagonScene3d';

export interface LiveOctagonRenderState {
  simTime: number;
  chung: FighterState;
  hong: FighterState;
  vfx: CombatVfx[];
  refereeCallout: RefereeCallout | null;
  lastImpact: PssImpactEvent | null;
  lastFootPlant?: FootPlantEvent | null;
  screenShake: number;
  trainingMode: boolean;
}

export interface OctagonCanvasProps {
  /** Live 60fps mutable ref (for Olympic Match & Belt Drills) */
  renderStateRef?: React.MutableRefObject<LiveOctagonRenderState>;
  /** Static/scrubbable 3D frame (for Replay Studio & IVR Slow-Mo Modal) */
  replayFrame?: ReplayFrame3D | null;
  /** Optional player belt appearance synced onto Chung's 3D humanoid rig */
  chungBelt?: BeltAppearanceUpdate;
  hongDanBars?: number;
  initialCameraPreset?: CameraPreset;
  showCameraBar?: boolean;
  defaultShowDistanceRings?: boolean;
  /** Compact height override (e.g. inside IVR Modal) */
  className?: string;
}

function fighterTo3DInput(f: FighterState): OctagonFighterRenderInput {
  let action = 'fighting-idle';
  let phase = 0;

  if (f.knockdown > 0) {
    action = 'knockdown';
    phase = 1;
  } else if (f.hitstun > 0) {
    action = 'hitstun';
    phase = Math.min(1, f.hitstun * 3);
  } else if (f.action) {
    action = f.action.attackId;
    phase = Math.min(1, f.action.elapsed / Math.max(0.01, f.action.totalDuration));
  } else if (f.feint) {
    action = f.feint.id;
    phase = Math.min(1, f.feint.elapsed / Math.max(0.01, f.feint.duration));
  } else if (f.footwork) {
    action = f.footwork.id;
    phase = Math.min(1, f.footwork.elapsed / Math.max(0.01, f.footwork.duration));
  } else if (f.activeBlockZone) {
    action = `block-${f.activeBlockZone}`;
    phase = 0.65;
  }

  // Keep pose evaluation anchored to the starting stance during stance-switching footwork
  // because kyorugiPoses3d animates smoothly from startStance -> midPass -> mirrorPose(startStance)
  const poseStanceSide: 'left' | 'right' =
    f.footwork?.hasFlippedStance
      ? f.stanceSide === 'left'
        ? 'right'
        : 'left'
      : f.stanceSide;

  return {
    x: f.x,
    z: f.z,
    facing: f.facing,
    stanceSide: poseStanceSide,
    action,
    phase,
    blockZone: f.activeBlockZone,
    justBlock: f.justBlockCounterTimer > 0.7,
    feint: f.feint?.id ?? null,
    footwork: f.footwork?.id ?? null,
    hitZone: f.hitFlashZone,
    hitFlashTimer: f.hitFlashTimer,
    moveSpeed: Math.max(-1, Math.min(1, (f.vx * f.facing) / 2.8)),
    lateralSpeed: Math.max(-1, Math.min(1, f.vz / 2.2)),
    gaitPhase: f.gaitPhase,
    moveDir: f.moveDir,
    footworkSubBeat: f.footwork?.subBeat ?? 0,
    staminaRatio: f.stamina / Math.max(1, f.maxStamina),
  };
}

export function OctagonCanvas({
  renderStateRef,
  replayFrame = null,
  chungBelt,
  hongDanBars = 2,
  initialCameraPreset = 'broadcast',
  showCameraBar = true,
  defaultShowDistanceRings = true,
  className,
}: OctagonCanvasProps) {
  const { locale, t } = useI18n();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<Octagon3DController | null>(null);
  const replayFrameRef = useRef<ReplayFrame3D | null>(replayFrame);
  replayFrameRef.current = replayFrame;

  const [activePreset, setActivePreset] = useState<CameraPreset>(initialCameraPreset);
  const [showDistanceRings, setShowDistanceRings] = useState<boolean>(
    defaultShowDistanceRings
  );
  const showRingsRef = useRef(showDistanceRings);
  showRingsRef.current = showDistanceRings;

  const [calloutHud, setCalloutHud] = useState<RefereeCallout | null>(null);
  const [popupBadge, setPopupBadge] = useState<{
    id: number;
    text: string;
    subtext?: string;
    color: string;
  } | null>(null);

  // Mount Three.js 3D Olympic Octagon Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const ctrl = createOctagon3DScene(container, {
      initialPreset: initialCameraPreset,
      chungBelt,
      hongDanBars,
      orbitEnabled: true,
    });
    controllerRef.current = ctrl;

    let rafId = 0;
    let lastNow = performance.now();
    let overlaySyncAccum = 0;
    let lastSeenImpactId = -1;
    let lastSeenFootPlantId = -1;
    let lastReplayTime = -1;

    const frameLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const rf = replayFrameRef.current;
      if (rf) {
        const isManualScrub =
          lastReplayTime >= 0 &&
          (rf.timeSec < lastReplayTime || rf.timeSec - lastReplayTime > 0.25);
        lastReplayTime = rf.timeSec;
        // Replay / IVR 3D Mode
        ctrl.update(
          {
            simTime: rf.timeSec,
            isReplayScrub: isManualScrub,
            chung: {
              x: rf.chung.x,
              z: rf.chung.z,
              facing: rf.chung.facing,
              stanceSide: rf.chung.stanceSide,
              action: rf.chung.action,
              phase: rf.chung.actionPhase,
              blockZone: rf.chung.activeBlockZone,
              feint: rf.chung.feintActive,
              gaitPhase: rf.chung.gaitPhase ?? 0,
              moveDir: rf.chung.moveDir ?? 0,
              footworkSubBeat:
                (rf.chung.action === 'forward-slide-2' || rf.chung.action === 'back-slide-2') &&
                rf.chung.actionPhase >= 0.5
                  ? 1
                  : 0,
              staminaRatio: rf.chung.stamina / 100,
            },
            hong: {
              x: rf.hong.x,
              z: rf.hong.z,
              facing: rf.hong.facing,
              stanceSide: rf.hong.stanceSide,
              action: rf.hong.action,
              phase: rf.hong.actionPhase,
              blockZone: rf.hong.activeBlockZone,
              feint: rf.hong.feintActive,
              gaitPhase: rf.hong.gaitPhase ?? 0,
              moveDir: rf.hong.moveDir ?? 0,
              footworkSubBeat:
                (rf.hong.action === 'forward-slide-2' || rf.hong.action === 'back-slide-2') &&
                rf.hong.actionPhase >= 0.5
                  ? 1
                  : 0,
              staminaRatio: rf.hong.stamina / 100,
            },
            showDistanceRings: showRingsRef.current,
          },
          dt
        );
      } else if (renderStateRef?.current) {
        // Live 60fps Olympic Match / Drills Mode
        const st = renderStateRef.current;
        const imp = st.lastImpact;
        const fp = st.lastFootPlant ?? null;
        const footPlantTrigger =
          fp && fp.id !== lastSeenFootPlantId
            ? (() => {
                lastSeenFootPlantId = fp.id;
                return { id: fp.id, x: fp.x, z: fp.z, intensity: fp.intensity };
              })()
            : null;
        const impactTrigger =
          imp && imp.id !== lastSeenImpactId
            ? (() => {
                lastSeenImpactId = imp.id;
                return {
                  id: imp.id,
                  x: imp.contactX,
                  y: imp.contactY,
                  z: imp.contactZ,
                  defender: imp.defender,
                  targetZone: imp.targetZone,
                  color: imp.justBlocked
                    ? '#FFD466'
                    : imp.scored
                      ? imp.pointsAwarded >= 4
                        ? '#F0B93A'
                        : imp.attacker === 'chung'
                          ? '#38BDF8'
                          : '#FF5A67'
                      : '#94A3B8',
                  isRing: imp.scored || imp.justBlocked,
                };
              })()
            : null;

        ctrl.update(
          {
            simTime: st.simTime,
            chung: fighterTo3DInput(st.chung),
            hong: fighterTo3DInput(st.hong),
            screenShake: st.screenShake,
            showDistanceRings: showRingsRef.current,
            footPlantTrigger,
            impactTrigger,
          },
          dt
        );

        overlaySyncAccum += dt;
        if (overlaySyncAccum >= 0.08) {
          overlaySyncAccum = 0;
          setCalloutHud(st.refereeCallout ? { ...st.refereeCallout } : null);
          const latestPopup = [...st.vfx]
            .reverse()
            .find((v) => v.kind === 'popup' && v.text);
          if (latestPopup && latestPopup.text) {
            setPopupBadge({
              id: latestPopup.id,
              text: latestPopup.text,
              subtext: latestPopup.subtext,
              color: latestPopup.color,
            });
          } else {
            setPopupBadge(null);
          }
        }
      }

      rafId = window.requestAnimationFrame(frameLoop);
    };

    rafId = window.requestAnimationFrame(frameLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, [initialCameraPreset, hongDanBars]);

  // Sync dynamic belt updates cleanly onto 3D Chung rig without rebuilding WebGL context
  useEffect(() => {
    if (chungBelt && controllerRef.current) {
      controllerRef.current.setChungBelt(chungBelt);
    }
  }, [
    chungBelt?.primary,
    chungBelt?.secondary,
    chungBelt?.stripe,
    chungBelt?.danBars,
  ]);

  const handleSelectCamera = (preset: CameraPreset) => {
    setActivePreset(preset);
    controllerRef.current?.setCameraPreset(preset, false);
  };

  const presets: Array<{ id: CameraPreset; label: string }> = [
    { id: 'broadcast', label: t('kyorugi.camBroadcast') },
    { id: 'isometric', label: t('kyorugi.camIso') },
    { id: 'over-chung', label: t('kyorugi.camOverChung') },
    { id: 'tactical-top', label: t('kyorugi.camTop') },
  ];

  return (
    <div
      className={
        className ??
        'relative h-[270px] w-full overflow-hidden rounded-2xl border border-white/12 bg-[#060A14] shadow-2xl sm:h-[420px] lg:h-[480px]'
      }
    >
      {/* True Three.js WebGL Mount Point */}
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="True 3D World Taekwondo 8m x 8m Olympic Octagon Arena"
      />

      {/* Top-Left 3D Camera Preset Bar & Distance Rings Toggle */}
      {showCameraBar && (
        <div className="pointer-events-none absolute inset-x-2 top-2 flex flex-wrap items-center justify-between gap-1.5 sm:inset-x-3 sm:top-3 sm:gap-2">
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-white/12 bg-[#070B14]/80 p-1 backdrop-blur-md">
            <span className="hidden items-center gap-1 px-2 text-[10px] font-bold uppercase text-[#A9B2C3] sm:inline-flex">
              <Camera className="h-3 w-3 text-[#F0B93A]" /> 3D
            </span>
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectCamera(p.id)}
                className={`cursor-pointer rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                  activePreset === p.id
                    ? 'bg-[#1E6BFF] text-white'
                    : 'text-[#A9B2C3] hover:bg-white/10 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowDistanceRings((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[10px] font-bold backdrop-blur-md transition ${
                showDistanceRings
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/12 bg-[#070B14]/75 text-[#A9B2C3] hover:text-white'
              }`}
            >
              <Crosshair className="h-3 w-3" />
              {locale === 'zh' ? '3D 距离环' : '3D Range Rings'}
            </button>
            <span className="hidden items-center gap-1 rounded-xl border border-sky-400/25 bg-[#070B14]/75 px-2.5 py-1.5 text-[10px] font-bold text-sky-300 backdrop-blur-md lg:inline-flex">
              {t('engine3d.skinnedBadge')}
            </span>
            <span className="hidden items-center gap-1 rounded-xl border border-white/10 bg-[#070B14]/75 px-2.5 py-1.5 text-[10px] font-semibold text-[#A9B2C3] backdrop-blur-md md:inline-flex">
              <Move3d className="h-3 w-3 text-[#F0B93A]" />
              {t('common.freeOrbitHint')}
            </span>
          </div>
        </div>
      )}

      {/* Dynamic Floating Strike / Just-Block Impact Popup */}
      {popupBadge && (
        <div className="pointer-events-none absolute right-4 bottom-4 flex flex-col items-end">
          <div
            className="rounded-xl border bg-[#070A12]/88 px-3.5 py-2 text-right shadow-2xl backdrop-blur-md"
            style={{ borderColor: `${popupBadge.color}88` }}
          >
            <div
              className="font-score text-lg font-extrabold leading-tight"
              style={{ color: popupBadge.color }}
            >
              {popupBadge.text}
            </div>
            {popupBadge.subtext && (
              <div className="text-[10px] font-bold tracking-wider text-white/85">
                {popupBadge.subtext}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dramatic Korean Referee Callout Overlay */}
      {calloutHud && calloutHud.timer > 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-14 flex justify-center px-4">
          <div
            className={`rounded-2xl border-2 bg-[#070A12]/88 px-6 py-3 text-center shadow-2xl backdrop-blur-md ${
              calloutHud.tone === 'chung'
                ? 'border-[#3B82F6] shadow-[0_0_30px_rgba(59,130,246,0.45)]'
                : calloutHud.tone === 'hong'
                  ? 'border-[#EF4444] shadow-[0_0_30px_rgba(239,68,68,0.45)]'
                  : calloutHud.tone === 'penalty'
                    ? 'border-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.45)]'
                    : 'border-[#F0B93A] shadow-[0_0_30px_rgba(240,185,58,0.45)]'
            }`}
          >
            <div className="font-korean text-2xl font-extrabold text-white">
              {calloutHud.korean}
            </div>
            <div className="font-score mt-0.5 text-xs font-bold text-[#FFD466]">
              {calloutHud.roman} ·{' '}
              {locale === 'zh' && calloutHud.chinese
                ? calloutHud.chinese
                : calloutHud.english}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
