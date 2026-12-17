import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Camera,
  Eye,
  Pause,
  Play,
  Repeat,
  RotateCcw,
} from 'lucide-react';
import type {
  BeltRankId,
  CombatMoveId,
  TargetZone,
  TechniqueCategory,
} from '../../types/taekwondo';
import { BELT_VISUALS } from '../../store/useDojangStore';
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import {
  BurstParticles3D,
  createManagedRenderer,
  createOrbitCameraController,
  createTaekwondoHumanoid,
  getComboDemoPose3D,
  getTechniqueDemoMeta,
  getTechniqueDemoPose3D,
  RibbonTrail3D,
  type CameraPreset,
  type HumanoidRigController,
  type JointName,
  type OrbitCameraController,
} from '../../engine/humanoid3d';
import { TechniqueDiagram } from './TechniqueDiagram';

export interface TechniqueVideo3DPlayerProps {
  techniqueId: string;
  comboSequence?: CombatMoveId[];
  mode?: 'poomsae' | 'kyorugi';
  beltLevel?: BeltRankId;
  category?: TechniqueCategory;
  targetZone?: TargetZone;
  kyorugiPoints?: 1 | 2 | 3 | 4 | 5;
  onPhaseChange?: (phase: number) => void;
  compact?: boolean;
  className?: string;
}

type PlaybackSpeed = 0.25 | 0.5 | 1;

const BASE_LOOP_SEC = 2.6;

interface PhaseZone {
  key: 'chamber' | 'rotation' | 'impact' | 'rechamber';
  start: number;
  end: number;
  jumpTo: number;
  color: string;
  bgActive: string;
}

const PHASES: PhaseZone[] = [
  {
    key: 'chamber',
    start: 0,
    end: 0.25,
    jumpTo: 0.14,
    color: '#4C8DFF',
    bgActive: 'border-[#4C8DFF] bg-[#1E6BFF]/20 text-[#9CC2FF]',
  },
  {
    key: 'rotation',
    start: 0.25,
    end: 0.55,
    jumpTo: 0.4,
    color: '#F0B93A',
    bgActive: 'border-[#F0B93A] bg-[#F0B93A]/20 text-[#FFD466]',
  },
  {
    key: 'impact',
    start: 0.55,
    end: 0.8,
    jumpTo: 0.64,
    color: '#E63946',
    bgActive: 'border-[#E63946] bg-[#E63946]/22 text-[#FF8A93]',
  },
  {
    key: 'rechamber',
    start: 0.8,
    end: 1.0,
    jumpTo: 0.9,
    color: '#22C58B',
    bgActive: 'border-[#22C58B] bg-[#22C58B]/20 text-[#5CE1B1]',
  },
];

function resolveTrailJoint(
  activeLimb?: string
): JointName | null {
  switch (activeLimb) {
    case 'right-leg':
      return 'toeTipR';
    case 'left-leg':
      return 'toeTipL';
    case 'right-arm':
      return 'handTipR';
    case 'left-arm':
      return 'handTipL';
    case 'both-arms':
      return 'handTipR';
    default:
      return null;
  }
}

export const TechniqueVideo3DPlayer: React.FC<TechniqueVideo3DPlayerProps> = ({
  techniqueId,
  comboSequence,
  mode,
  beltLevel = '1-dan',
  category,
  targetZone = 'middle',
  kyorugiPoints,
  onPhaseChange,
  compact = false,
  className = '',
}) => {
  const { t } = useI18n();
  const meta = useMemo(() => getTechniqueDemoMeta(techniqueId), [techniqueId]);
  const activeMode = mode ?? meta.recommendedMode;
  const belt = BELT_VISUALS[beltLevel] ?? BELT_VISUALS['1-dan'];

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isLooping, setIsLooping] = useState<boolean>(true);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [phase, setPhase] = useState<number>(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(
    meta.cameraPreset
  );
  const [show2dOverlay, setShow2dOverlay] = useState<boolean>(false);

  // Mutable refs read inside 60fps animation loop without tearing down WebGL
  const stateRef = useRef({
    techniqueId,
    comboSequence,
    activeMode,
    isPlaying,
    isLooping,
    speed,
    phase: 0,
    lastEmittedPhase: -1,
    impactBurstFired: false,
    onPhaseChange,
  });

  stateRef.current.techniqueId = techniqueId;
  stateRef.current.comboSequence = comboSequence;
  stateRef.current.activeMode = activeMode;
  stateRef.current.isPlaying = isPlaying;
  stateRef.current.isLooping = isLooping;
  stateRef.current.speed = speed;
  stateRef.current.onPhaseChange = onPhaseChange;

  const orbitRef = useRef<OrbitCameraController | null>(null);
  const rigsRef = useRef<{
    poomsae: HumanoidRigController;
    kyorugi: HumanoidRigController;
    trail: RibbonTrail3D;
    bursts: BurstParticles3D;
  } | null>(null);

  // Reset phase & camera preset when switching technique
  useEffect(() => {
    stateRef.current.phase = 0;
    stateRef.current.impactBurstFired = false;
    setPhase(0);
    setCameraPreset(meta.cameraPreset);
    setShow2dOverlay(false);
    orbitRef.current?.setPreset(meta.cameraPreset, false);
    rigsRef.current?.trail.clear();
    rigsRef.current?.bursts.clear();
    onPhaseChange?.(0);
  }, [techniqueId, meta.cameraPreset, onPhaseChange]);

  // Update belt visuals dynamically without recreating WebGL
  useEffect(() => {
    if (!rigsRef.current) return;
    rigsRef.current.poomsae.setBelt({
      primary: belt.primaryColor,
      secondary: belt.secondaryColor,
      stripe: belt.stripeColor,
      danBars: belt.danBars,
      collarStyle: belt.dobokCollar,
    });
    rigsRef.current.kyorugi.setBelt({
      primary: belt.primaryColor,
      secondary: belt.secondaryColor,
      stripe: belt.stripeColor,
      danBars: belt.danBars,
      collarStyle: belt.dobokCollar,
    });
  }, [
    belt.primaryColor,
    belt.secondaryColor,
    belt.stripeColor,
    belt.danBars,
    belt.dobokCollar,
  ]);

  // Mount single Three.js WebGL Studio Renderer once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090e1c);
    scene.fog = new THREE.Fog(0x090e1c, 6.2, 13.5);

    const camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.1, 40);

    const managed = createManagedRenderer(container, {
      antialias: true,
      alpha: false,
      exposure: 1.18,
      maxPixelRatio: 2,
      shadows: true,
      onResize: (w, h) => {
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix();
      },
    });

    camera.aspect = managed.width / Math.max(1, managed.height);
    camera.updateProjectionMatrix();

    const orbit = createOrbitCameraController(camera, managed.canvas, {
      initialPreset: meta.cameraPreset,
      minDistance: 2.0,
      maxDistance: 6.2,
      minPolar: 0.25,
      maxPolar: 1.48,
      damping: 9,
    });
    orbitRef.current = orbit;

    const disposables: { dispose: () => void }[] = [];

    // 3-Point Kukkiwon Studio Lighting (Warm Key + Cool Cobalt Rim + Gold/Crimson Fill)
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x161c2c, 0.78);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.25);
    keyLight.position.set(2.8, 5.2, 3.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimChung = new THREE.DirectionalLight(0x4c8dff, 1.4);
    rimChung.position.set(-3.4, 2.8, -2.6);
    scene.add(rimChung);

    const rimWarm = new THREE.DirectionalLight(0xf59e0b, 0.85);
    rimWarm.position.set(3.2, 2.1, -2.4);
    scene.add(rimWarm);

    // Polished Kukkiwon Studio Floor Disc + Concentric Measurement Rings
    const floorGeo = new THREE.CircleGeometry(4.2, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x131b2e,
      roughness: 0.68,
      metalness: 0.1,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI * 0.5;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);
    disposables.push(floorGeo, floorMat);

    // Subtle concentric distance calibration rings
    [
      { rIn: 0.82, rOut: 0.85, color: 0xf0b93a, opacity: 0.34 },
      { rIn: 1.52, rOut: 1.55, color: 0x4c8dff, opacity: 0.24 },
      { rIn: 2.35, rOut: 2.38, color: 0xf5f2eb, opacity: 0.1 },
    ].forEach((r) => {
      const rg = new THREE.RingGeometry(r.rIn, r.rOut, 64);
      const rm = new THREE.MeshBasicMaterial({
        color: r.color,
        transparent: true,
        opacity: r.opacity,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(rg, rm);
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.position.y = 0.004;
      scene.add(mesh);
      disposables.push(rg, rm);
    });

    // Forward (+Z) floor orientation chevron
    const chevShape = new THREE.Shape();
    chevShape.moveTo(0, 0.18);
    chevShape.lineTo(0.14, -0.06);
    chevShape.lineTo(0.08, -0.06);
    chevShape.lineTo(0, 0.08);
    chevShape.lineTo(-0.08, -0.06);
    chevShape.lineTo(-0.14, -0.06);
    chevShape.closePath();
    const chevGeo = new THREE.ShapeGeometry(chevShape);
    const chevMat = new THREE.MeshBasicMaterial({
      color: 0xf0b93a,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const chevMesh = new THREE.Mesh(chevGeo, chevMat);
    chevMesh.rotation.x = Math.PI * 0.5;
    chevMesh.position.set(0, 0.006, 1.15);
    scene.add(chevMesh);
    disposables.push(chevGeo, chevMat);

    // Subtle curved Changsal backdrop wall
    const wallGeo = new THREE.CylinderGeometry(
      5.2,
      5.2,
      4.4,
      48,
      1,
      true,
      Math.PI * 0.65,
      Math.PI * 0.7
    );
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x0e1526,
      roughness: 0.92,
      metalness: 0.04,
      side: THREE.BackSide,
    });
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.position.y = 2.0;
    scene.add(wallMesh);
    disposables.push(wallGeo, wallMat);

    // Dual rigs (Dobok & Kyorugi) toggled cleanly via visibility
    const poomsaeRig = createTaekwondoHumanoid({
      mode: 'poomsae',
      beltPrimary: belt.primaryColor,
      beltSecondary: belt.secondaryColor,
      beltStripe: belt.stripeColor,
      danBars: belt.danBars,
      collarStyle: belt.dobokCollar,
    });
    const kyorugiRig = createTaekwondoHumanoid({
      mode: 'kyorugi',
      corner: 'chung',
      beltPrimary: belt.primaryColor,
      beltSecondary: belt.secondaryColor,
      beltStripe: belt.stripeColor,
      danBars: belt.danBars,
      collarStyle: belt.dobokCollar,
    });

    scene.add(poomsaeRig.root);
    scene.add(kyorugiRig.root);

    const trail = new RibbonTrail3D({
      maxPoints: 24,
      lifetime: 0.36,
      width: 0.075,
      color: 0xf0b93a,
      opacity: 0.72,
    });
    scene.add(trail.mesh);

    const bursts = new BurstParticles3D();
    scene.add(bursts.group);

    rigsRef.current = {
      poomsae: poomsaeRig,
      kyorugi: kyorugiRig,
      trail,
      bursts,
    };

    const tmpJoint = new THREE.Vector3();
    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      const durationSec =
        s.comboSequence && s.comboSequence.length > 1
          ? Math.max(2.8, s.comboSequence.length * 1.15)
          : BASE_LOOP_SEC;

      if (s.isPlaying) {
        s.phase += (rawDt * s.speed) / durationSec;
        if (s.phase >= 1) {
          if (s.isLooping) {
            s.phase = s.phase % 1;
            s.impactBurstFired = false;
            trail.clear();
          } else {
            s.phase = 1;
            s.isPlaying = false;
            setIsPlaying(false);
          }
        }
      }

      // Toggle active rig cleanly
      const useKyorugi = s.activeMode === 'kyorugi';
      poomsaeRig.root.visible = !useKyorugi;
      kyorugiRig.root.visible = useKyorugi;
      const rig = useKyorugi ? kyorugiRig : poomsaeRig;

      // Evaluate high-fidelity 3D Kukkiwon pose
      const pose =
        s.comboSequence && s.comboSequence.length > 0
          ? getComboDemoPose3D(s.comboSequence, s.phase, 'left')
          : getTechniqueDemoPose3D(s.techniqueId, s.phase);

      rig.applyPose(pose, rawDt * Math.max(0.35, s.speed));

      // Expressive facial rig synced to 4-phase Kukkiwon effort / Kime shout
      if (s.phase >= 0.5 && s.phase <= 0.72) {
        const isHighPower =
          pose.activeLimb?.includes('leg') ||
          s.techniqueId.includes('chagi') ||
          s.techniqueId.includes('jireugi') ||
          Boolean(s.comboSequence?.length);
        rig.setExpression(isHighPower ? 'kihap' : 'effort', 0.85);
      } else if (s.phase >= 0.25 && s.phase < 0.5) {
        rig.setExpression('effort', 0.6);
      } else {
        rig.setExpression('focused', 0.5);
      }

      // Update kinetic limb trail during rotation -> impact window
      const trailJoint = resolveTrailJoint(pose.activeLimb);
      if (trailJoint && s.isPlaying && s.phase >= 0.24 && s.phase <= 0.78) {
        rig.getJointWorldPosition(trailJoint, tmpJoint);
        trail.setColor(
          pose.activeLimb?.includes('leg') ? 0x38bdf8 : 0xf0b93a
        );
        trail.pushPoint(tmpJoint);
      }
      trail.update(rawDt);

      // Subtle golden Kime impact spark right at peak execution
      if (
        s.isPlaying &&
        !s.impactBurstFired &&
        s.phase >= 0.54 &&
        s.phase <= 0.68 &&
        trailJoint
      ) {
        s.impactBurstFired = true;
        rig.getJointWorldPosition(trailJoint, tmpJoint);
        bursts.emitImpact(tmpJoint, 0xf0b93a, 10);
      }
      bursts.update(rawDt);

      orbit.update(rawDt);
      if (managed.renderer) {
        managed.renderer.render(scene, camera);
      }

      // Sync React scrubber & adjacent Kukkiwon 4-phase guide cleanly (~25Hz)
      uiSyncAccum += rawDt;
      if (uiSyncAccum >= 0.04 || Math.abs(s.phase - s.lastEmittedPhase) >= 0.025) {
        uiSyncAccum = 0;
        s.lastEmittedPhase = s.phase;
        setPhase(s.phase);
        s.onPhaseChange?.(s.phase);
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      rigsRef.current = null;
      orbitRef.current = null;
      orbit.dispose();
      trail.dispose();
      bursts.dispose();
      poomsaeRig.dispose();
      kyorugiRig.dispose();
      disposables.forEach((d) => d.dispose());
      managed.dispose();
    };
    // Mount WebGL renderer strictly once per player instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleScrub = (nextPhase: number) => {
    const clamped = Math.max(0, Math.min(1, nextPhase));
    stateRef.current.phase = clamped;
    stateRef.current.impactBurstFired = clamped > 0.6;
    rigsRef.current?.trail.clear();
    setPhase(clamped);
    onPhaseChange?.(clamped);
  };

  const handleJumpPhase = (target: number) => {
    soundEngine.playUiClick();
    handleScrub(target);
  };

  const handleCameraPreset = (preset: CameraPreset) => {
    soundEngine.playUiClick();
    setCameraPreset(preset);
    orbitRef.current?.setPreset(preset, false);
  };

  const activePhaseKey =
    phase < 0.25
      ? 'chamber'
      : phase < 0.55
        ? 'rotation'
        : phase < 0.8
          ? 'impact'
          : 'rechamber';

  const phaseLabel = (key: PhaseZone['key']) => {
    switch (key) {
      case 'chamber':
        return t('codex3d.phaseChamber');
      case 'rotation':
        return t('codex3d.phaseRotation');
      case 'impact':
        return t('codex3d.phaseImpact');
      default:
        return t('codex3d.phaseRechamber');
    }
  };

  const cameraButtons: { preset: CameraPreset; label: string }[] = [
    { preset: 'dojang-34', label: t('codex3d.cam34') },
    { preset: 'front-judge', label: t('codex3d.camFront') },
    { preset: 'side-bio', label: t('codex3d.camSide') },
    { preset: 'back-angle', label: t('codex3d.camBack') },
  ];

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-white/12 bg-[#0B101D] flex flex-col ${className}`}
    >
      {/* Top Studio Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0E1525] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-jade animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-hanji">
            {t('codex3d.studioTitle')}
          </span>
          <span className="rounded bg-gold/15 px-1.5 py-0.5 font-score text-[10px] font-bold text-gold-bright">
            {speed}×
          </span>
          <span className="hidden rounded border border-chung/40 bg-chung/15 px-1.5 py-0.5 text-[10px] font-semibold text-chung-bright sm:inline">
            {t('engine3d.skinnedBadge')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {category && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setShow2dOverlay((v) => !v);
              }}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                show2dOverlay
                  ? 'border-gold bg-gold/20 text-gold-bright'
                  : 'border-white/12 bg-white/[0.04] text-hanji-muted hover:border-white/25 hover:text-hanji'
              }`}
            >
              <Eye className="h-3 w-3" />
              <span>{t('codex3d.toggle2dBlueprint')}</span>
            </button>
          )}
          <span className="hidden text-[10px] text-hanji-muted sm:inline">
            {t('common.freeOrbitHint')}
          </span>
        </div>
      </div>

      {/* Interactive 3D WebGL Stage */}
      <div
        className={`relative w-full bg-[#090E1C] ${
          compact ? 'h-[280px] sm:h-[310px]' : 'h-[310px] sm:h-[360px]'
        }`}
      >
        <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

        {/* Live Active Phase Pill Overlay (Top-Left) */}
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#090C12]/80 px-2.5 py-1 text-[11px] font-bold text-hanji backdrop-blur">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor:
                  PHASES.find((p) => p.key === activePhaseKey)?.color ?? '#F0B93A',
              }}
            />
            <span>{phaseLabel(activePhaseKey)}</span>
            <span className="font-score text-gold-bright">
              {Math.round(phase * 100)}%
            </span>
          </span>
        </div>

        {/* Optional Secondary 2D Footwork / Blueprint Picture-in-Picture (Off by default) */}
        {show2dOverlay && category && (
          <div className="absolute bottom-3 right-3 z-10 w-44 sm:w-52 overflow-hidden rounded-xl border border-gold/45 bg-[#070B12]/95 p-1.5 shadow-2xl backdrop-blur">
            <TechniqueDiagram
              id={techniqueId}
              category={category}
              targetZone={targetZone}
              kyorugiPoints={kyorugiPoints}
              size="card"
            />
          </div>
        )}
      </div>

      {/* Video Transport, Slow-Mo, 4-Phase Scrubber & Camera Presets */}
      <div className="space-y-3 border-t border-white/10 bg-[#0D1322] p-3 sm:p-4">
        {/* 4-Phase Clickable Jump Bar + Interactive Timeline Range Scrubber */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {PHASES.map((pz, idx) => {
              const active = activePhaseKey === pz.key;
              return (
                <button
                  key={pz.key}
                  type="button"
                  onClick={() => handleJumpPhase(pz.jumpTo)}
                  className={`min-h-[36px] truncate rounded-lg border px-2 py-1.5 text-center text-[11px] sm:text-[10px] font-bold transition cursor-pointer ${
                    active
                      ? pz.bgActive
                      : 'border-white/10 bg-white/[0.03] text-hanji-muted hover:border-white/25 hover:text-hanji'
                  }`}
                >
                  {idx + 1}. {phaseLabel(pz.key)}
                </button>
              );
            })}
          </div>

          <div className="relative flex items-center gap-2.5 py-1">
            <input
              type="range"
              min={0}
              max={1}
              step={0.005}
              value={phase}
              onChange={(e) => handleScrub(parseFloat(e.target.value))}
              aria-label="3D motion timeline scrubber"
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#F0B93A]"
            />
            <span className="w-10 shrink-0 text-right font-score text-[11px] font-bold text-gold-bright">
              {Math.round(phase * 100)}%
            </span>
          </div>
        </div>

        {/* Play/Pause, Loop, Slow-Mo Speed & Camera Angle Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.unlockAudio();
                soundEngine.playUiClick();
                if (!isPlaying && stateRef.current.phase >= 0.99) {
                  handleScrub(0);
                }
                setIsPlaying((p) => !p);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-gold to-[#E2A523] px-3.5 py-2 text-xs font-black text-obsidian shadow hover:brightness-110 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" />
                  <span>{t('common.pause')}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{t('common.play')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                handleScrub(0);
                setIsPlaying(true);
              }}
              title={t('common.reset')}
              aria-label={t('common.reset')}
              className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-white/12 bg-white/5 text-hanji-muted transition hover:border-gold/40 hover:text-hanji cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setIsLooping((l) => !l);
              }}
              title={t('codex3d.loop')}
              className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                isLooping
                  ? 'border-chung/55 bg-chung/15 text-chung-bright'
                  : 'border-white/10 bg-white/5 text-hanji-muted hover:text-hanji'
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('codex3d.loop')}</span>
            </button>

            {/* Slow-Motion Speed Buttons */}
            <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#090C12] p-0.5 font-score text-[11px]">
              {([0.25, 0.5, 1] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setSpeed(sp);
                  }}
                  className={`min-h-[34px] rounded-md px-2.5 py-1 font-bold transition cursor-pointer ${
                    speed === sp
                      ? 'bg-gold text-obsidian'
                      : 'text-hanji-muted hover:text-hanji'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>
          </div>

          {/* 4 Camera Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Camera className="mr-0.5 h-3.5 w-3.5 shrink-0 text-hanji-muted" />
            {cameraButtons.map((cam) => (
              <button
                key={cam.preset}
                type="button"
                onClick={() => handleCameraPreset(cam.preset)}
                className={`min-h-[36px] rounded-lg border px-2.5 py-1.5 text-[11px] sm:text-[10px] font-bold transition cursor-pointer ${
                  cameraPreset === cam.preset
                    ? 'border-chung bg-chung/20 text-chung-bright'
                    : 'border-white/10 bg-white/[0.03] text-hanji-muted hover:border-white/25 hover:text-hanji'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TechniqueVideo3DPlayer;
