import React, { useEffect, useRef } from 'react';
import {
  CameraMode,
  CameraProjection,
  HandShape,
  PoseQueryInput,
  ProjectedPoint,
  SkeletonPose,
  Vec3,
  VisualFaultType,
  clamp,
  createCameraProjection,
  isKickTechnique,
  lerp,
  lerpSkeletonPose,
  rotateY,
  shortestAngleDeg,
  synthesizePose,
  v3,
} from './kinematics';

export interface PoomsaeCanvasStep {
  stepNumber: number;
  directionDeg: number;
  stanceId: string;
  stanceKo?: string;
  stanceRoman?: string;
  stanceEn?: string;
  techniqueId: string;
  techniqueKo?: string;
  techniqueRoman?: string;
  techniqueEn?: string;
  targetZone: 'low' | 'middle' | 'high' | 'neutral';
  handOrFoot: 'left' | 'right' | 'both';
  isKihap: boolean;
  tempo?: 'normal' | 'slow' | 'fast' | 'explosive';
}

export interface BeltVisualStyle {
  primaryColor: string;
  secondaryColor?: string;
  stripeColor?: string;
  isDan?: boolean;
  danBars?: number;
  dobokCollar?: 'white' | 'poom' | 'black';
  label?: string;
}

export interface PoomsaeCanvasProps {
  step: PoomsaeCanvasStep;
  formWatermark?: string; // e.g. "태극 1장" or "고려"
  trigramGlyph?: string; // e.g. "☰"
  beltStyle?: BeltVisualStyle;
  cameraMode?: CameraMode;
  showBiomechanics?: boolean;
  playbackSpeed?: number;
  stepTransitionKey?: string | number;
  fault?: VisualFaultType;
  kihapBurstNonce?: number; // Increment to force a live Kihap shockwave burst (Execution mode!)
  impactFlash?: 'perfect' | 'good' | 'miss' | null;
  className?: string;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number; // 1 -> 0
  color: string;
  width: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  alpha: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number; // 1 -> 0
  color: string;
}

const DEFAULT_BELT: BeltVisualStyle = {
  primaryColor: '#161A24',
  stripeColor: '#F0B93A',
  isDan: true,
  danBars: 1,
};

function stepToPoseInput(step: PoomsaeCanvasStep, fault: VisualFaultType): PoseQueryInput {
  return {
    stanceId: step.stanceId,
    stanceRoman: step.stanceRoman,
    stanceKo: step.stanceKo,
    techniqueId: step.techniqueId,
    targetZone: step.targetZone,
    handOrFoot: step.handOrFoot,
    stepNumber: step.stepNumber,
    isKihap: step.isKihap,
    tempo: step.tempo,
    fault,
  };
}

export const PoomsaeCanvas: React.FC<PoomsaeCanvasProps> = ({
  step,
  formWatermark = '태권도',
  trigramGlyph = '☰',
  beltStyle = DEFAULT_BELT,
  cameraMode = 'three-quarter',
  showBiomechanics = false,
  playbackSpeed = 1.0,
  stepTransitionKey,
  fault = 'none',
  kihapBurstNonce = 0,
  impactFlash = null,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Store latest props in ref so 60fps RAF loop stays silky smooth without restarting
  const propsRef = useRef({
    step,
    formWatermark,
    trigramGlyph,
    beltStyle,
    cameraMode,
    showBiomechanics,
    playbackSpeed,
    fault,
    impactFlash,
  });
  propsRef.current = {
    step,
    formWatermark,
    trigramGlyph,
    beltStyle,
    cameraMode,
    showBiomechanics,
    playbackSpeed,
    fault,
    impactFlash,
  };

  // Persistent animation state across transitions
  const animRef = useRef({
    fromPose: synthesizePose(stepToPoseInput(step, fault), 1.0, 0),
    currentPose: synthesizePose(stepToPoseInput(step, fault), 1.0, 0),
    fromFacingDeg: step.directionDeg,
    currentFacingDeg: step.directionDeg,
    targetFacingDeg: step.directionDeg,
    transitionT: 1.0, // 0 -> 1 per step execution
    transitionDuration: 0.62,
    breatheTime: 0,
    kihapFiredForStep: false,
    stompFiredForStep: false,
    kihapTextLife: 0,
    shakePower: 0,
    flashColor: '' as string,
    flashLife: 0,
    // Belt tail spring state
    beltSwingX: 0,
    beltSwingVelX: 0,
    beltLift: 0,
    // VFX pools
    trails: [] as TrailPoint[],
    dust: [] as DustMote[],
    shockwaves: [] as ShockwaveRing[],
    lastKey: `${step.stepNumber}-${step.stanceId}-${step.techniqueId}-${fault}-${stepTransitionKey ?? ''}`,
    lastKihapNonce: kihapBurstNonce,
    lastImpactFlash: impactFlash,
  });

  // Trigger smooth kinematic transition whenever step, fault, or explicit replay key changes
  useEffect(() => {
    const key = `${step.stepNumber}-${step.stanceId}-${step.techniqueId}-${fault}-${stepTransitionKey ?? ''}`;
    const state = animRef.current;
    if (key === state.lastKey) return;
    state.lastKey = key;

    state.fromPose = state.currentPose;
    state.fromFacingDeg = state.currentFacingDeg;

    const faultDirOffset = fault === 'wrong-direction' ? 62 : 0;
    state.targetFacingDeg = (step.directionDeg + faultDirOffset + 360) % 360;

    // Tempo-driven authentic Kukkiwon timing
    const baseDur =
      step.tempo === 'slow'
        ? 1.25
        : step.tempo === 'explosive'
        ? 0.44
        : step.tempo === 'fast'
        ? 0.50
        : isKickTechnique(step.techniqueId)
        ? 0.68
        : 0.58;
    state.transitionDuration = baseDur;
    state.transitionT = 0;
    state.kihapFiredForStep = false;
    state.stompFiredForStep = false;

    // Kick the belt tail spring proportional to turn angle
    const dAngle = shortestAngleDeg(state.fromFacingDeg, state.targetFacingDeg);
    state.beltSwingVelX += clamp(-dAngle * 0.035, -4.2, 4.2) + (Math.random() - 0.5) * 0.7;
    state.beltLift = Math.min(1, state.beltLift + 0.45);
  }, [step, fault, stepTransitionKey]);

  // Trigger manual Kihap burst (e.g., player pressing Space/Kihap in Execution Game!)
  useEffect(() => {
    const state = animRef.current;
    if (kihapBurstNonce !== state.lastKihapNonce) {
      state.lastKihapNonce = kihapBurstNonce;
      state.kihapTextLife = 1.0;
      state.shakePower = 7.5;
      state.shockwaves.push(
        { x: 0, y: 0, radius: 18, maxRadius: 230, life: 1.0, color: '#F0B93A' },
        { x: 0, y: 0, radius: 8, maxRadius: 165, life: 0.85, color: '#E63946' }
      );
    }
  }, [kihapBurstNonce]);

  // Trigger feedback tint flash on hit/miss in Execution mode
  useEffect(() => {
    const state = animRef.current;
    if (impactFlash && impactFlash !== state.lastImpactFlash) {
      state.flashLife = 0.7;
      state.flashColor =
        impactFlash === 'perfect'
          ? 'rgba(240, 185, 58, 0.22)'
          : impactFlash === 'good'
          ? 'rgba(30, 107, 255, 0.20)'
          : 'rgba(230, 57, 70, 0.25)';
      if (impactFlash === 'perfect') state.shakePower = Math.max(state.shakePower, 3.8);
      if (impactFlash === 'miss') state.shakePower = Math.max(state.shakePower, 5.2);
    }
    state.lastImpactFlash = impactFlash;
  }, [impactFlash]);

  // Main 60fps ResizeObserver + RequestAnimationFrame Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || 720;
    let height = container.clientHeight || 460;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(280, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const p = propsRef.current;
      const st = animRef.current;
      const speed = clamp(p.playbackSpeed || 1.0, 0.25, 2.5);

      st.breatheTime += dt;

      // Advance step transition
      if (st.transitionT < 1.0) {
        st.transitionT = Math.min(1.0, st.transitionT + (dt * speed) / Math.max(0.18, st.transitionDuration));
      }

      // Compute smoothly blended pose
      const poseInput = stepToPoseInput(p.step, p.fault);
      const targetAtPhase = synthesizePose(poseInput, st.transitionT, st.breatheTime);
      const blendCurve = 1 - Math.pow(1 - clamp(st.transitionT * 1.45, 0, 1), 2.6);
      const activePose =
        st.transitionT >= 0.999 ? targetAtPhase : lerpSkeletonPose(st.fromPose, targetAtPhase, blendCurve);
      st.currentPose = activePose;

      // Smoothly interpolate facing angle
      const angleDiff = shortestAngleDeg(st.fromFacingDeg, st.targetFacingDeg);
      const rotEase = 1 - Math.pow(1 - clamp(st.transitionT * 1.35, 0, 1), 3);
      st.currentFacingDeg = (st.fromFacingDeg + angleDiff * rotEase + 360) % 360;

      // Belt tail spring physics
      const springK = 34;
      const damping = 6.2;
      const targetSwing = Math.sin(st.breatheTime * 1.7) * 0.04;
      const accel = (targetSwing - st.beltSwingX) * springK - st.beltSwingVelX * damping;
      st.beltSwingVelX += accel * dt;
      st.beltSwingX = clamp(st.beltSwingX + st.beltSwingVelX * dt, -0.55, 0.55);
      st.beltLift = Math.max(0, st.beltLift - dt * 1.4);

      // Decay camera shake & flash
      st.shakePower = Math.max(0, st.shakePower - dt * 24);
      st.kihapTextLife = Math.max(0, st.kihapTextLife - dt * 0.85);
      st.flashLife = Math.max(0, st.flashLife - dt * 1.9);

      // Build camera projection
      const proj = createCameraProjection(width, height, p.cameraMode, st.currentFacingDeg);

      // Spawn kinetic Sumukhwa energy trails during active strike/kick phase
      if (st.transitionT > 0.12 && st.transitionT < 0.78) {
        const limbColor =
          p.step.isKihap && p.fault !== 'missed-kihap'
            ? '#F0B93A'
            : p.step.targetZone === 'high'
            ? '#E63946'
            : '#2F80FF';
        const trailTargets: Vec3[] = [];
        if (activePose.activeLimb === 'left-arm' || activePose.activeLimb === 'both-arms') {
          trailTargets.push(activePose.leftHandTip);
        }
        if (activePose.activeLimb === 'right-arm' || activePose.activeLimb === 'both-arms') {
          trailTargets.push(activePose.rightHandTip);
        }
        if (activePose.activeLimb === 'left-leg') {
          trailTargets.push(activePose.leftFootTip);
        }
        if (activePose.activeLimb === 'right-leg') {
          trailTargets.push(activePose.rightFootTip);
        }
        for (const tp of trailTargets) {
          const sp = proj.project(tp);
          st.trails.push({
            x: sp.sx,
            y: sp.sy,
            life: 1.0,
            color: limbColor,
            width: isKickTechnique(p.step.techniqueId) ? 14 : 10,
          });
        }
        if (st.trails.length > 42) {
          st.trails.splice(0, st.trails.length - 42);
        }
      }

      // Trigger Stance Stomp dust motes around peak stance landing
      if (!st.stompFiredForStep && st.transitionT >= 0.56) {
        st.stompFiredForStep = true;
        const stanceId = activePose.stanceSpec.canonicalId;
        if (
          stanceId === 'ap-kubi' ||
          stanceId === 'dwit-kubi' ||
          stanceId === 'juchum-seogi' ||
          stanceId === 'beom-seogi' ||
          p.step.isKihap
        ) {
          const footP = proj.project(
            activePose.leftAnkle.x >= activePose.rightAnkle.x ? activePose.leftAnkle : activePose.rightAnkle
          );
          const count = p.step.isKihap ? 16 : 9;
          for (let i = 0; i < count; i++) {
            const ang = (Math.PI * i) / count + (Math.random() - 0.5) * 0.35;
            const spd = 28 + Math.random() * 68;
            st.dust.push({
              x: footP.sx + (Math.random() - 0.5) * 26,
              y: footP.sy + 6,
              vx: Math.cos(ang) * spd * (Math.random() > 0.5 ? 1 : -1),
              vy: -Math.abs(Math.sin(ang) * spd * 0.32) - 4,
              size: 2.2 + Math.random() * 3.2,
              life: 1.0,
              alpha: 0.45 + Math.random() * 0.3,
            });
          }
          if (p.step.tempo === 'explosive' || p.step.isKihap) {
            st.shakePower = Math.max(st.shakePower, 2.5);
          }
        }
      }

      // Trigger Kihap shockwave automatically on Kihap steps (suppressed if fault === 'missed-kihap'!)
      if (!st.kihapFiredForStep && p.step.isKihap && p.fault !== 'missed-kihap' && st.transitionT >= 0.58) {
        st.kihapFiredForStep = true;
        st.kihapTextLife = 1.0;
        st.shakePower = 6.2;
        const centerP = proj.project(activePose.chest);
        st.shockwaves.push(
          { x: centerP.sx, y: centerP.sy, radius: 14, maxRadius: 210, life: 1.0, color: '#F0B93A' },
          { x: centerP.sx, y: centerP.sy, radius: 6, maxRadius: 150, life: 0.85, color: '#E63946' }
        );
      }

      // Update VFX pools
      for (let i = st.trails.length - 1; i >= 0; i--) {
        st.trails[i].life -= dt * 2.9;
        if (st.trails[i].life <= 0) st.trails.splice(i, 1);
      }
      for (let i = st.dust.length - 1; i >= 0; i--) {
        const m = st.dust[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.vx *= 0.94;
        m.vy += 26 * dt;
        m.life -= dt * 1.35;
        if (m.life <= 0) st.dust.splice(i, 1);
      }
      for (let i = st.shockwaves.length - 1; i >= 0; i--) {
        const sw = st.shockwaves[i];
        if (sw.x === 0 && sw.y === 0) {
          const cp = proj.project(activePose.chest);
          sw.x = cp.sx;
          sw.y = cp.sy;
        }
        sw.life -= dt * 1.75;
        sw.radius = lerp(sw.maxRadius, 12, Math.max(0, sw.life));
        if (sw.life <= 0) st.shockwaves.splice(i, 1);
      }

      // --- RENDER ---
      ctx.save();
      ctx.scale(dpr, dpr);

      // Apply subtle damped micro-shake
      if (st.shakePower > 0.1) {
        const sx = (Math.random() - 0.5) * st.shakePower * 2;
        const sy = (Math.random() - 0.5) * st.shakePower * 1.6;
        ctx.translate(sx, sy);
      }

      drawDojangBackdrop(ctx, width, height, proj, p.formWatermark, p.trigramGlyph, st.currentFacingDeg, p.cameraMode);
      drawFloorReflectionAndShadows(ctx, activePose, proj);
      drawShockwaves(ctx, st.shockwaves);
      drawKineticTrails(ctx, st.trails);
      drawArticulatedAthlete(ctx, activePose, proj, p.beltStyle, st.beltSwingX, st.beltLift, p.fault);
      drawDustMotes(ctx, st.dust);

      if (p.showBiomechanics) {
        drawBiomechanicsOverlay(ctx, width, height, activePose, proj, p.step, st.currentFacingDeg, p.fault);
      }

      if (st.kihapTextLife > 0.01) {
        drawKihapCallout(ctx, width, height, st.kihapTextLife);
      }

      if (st.flashLife > 0.01 && st.flashColor) {
        ctx.fillStyle = st.flashColor;
        ctx.globalAlpha = st.flashLife;
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;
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

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden rounded-2xl bg-[#090C12] select-none ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};

// ============================================================================
// DOJANG ENVIRONMENT & LIGHTING RENDERER
// ============================================================================

function drawDojangBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  proj: CameraProjection,
  watermark: string,
  trigramGlyph: string,
  facingDeg: number,
  cameraMode: CameraMode
) {
  const horizonY = h * 0.64;

  // 1. Deep nocturnal Dojang wall gradient
  const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  wallGrad.addColorStop(0, '#070A10');
  wallGrad.addColorStop(0.45, '#0F1522');
  wallGrad.addColorStop(1, '#1A202D');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, horizonY);

  // 2. Subtle Korean Hanok Changhoji wooden lattice screens on left & right walls
  drawChanghojiPanel(ctx, w * 0.04, h * 0.09, w * 0.2, horizonY - h * 0.14);
  drawChanghojiPanel(ctx, w * 0.76, h * 0.09, w * 0.2, horizonY - h * 0.14);

  // 3. Overhead warm Dojang spotlight volumetric cone
  const spotGrad = ctx.createRadialGradient(w * 0.5, h * 0.04, 10, w * 0.5, h * 0.44, Math.max(w, h) * 0.62);
  spotGrad.addColorStop(0, 'rgba(240, 195, 105, 0.22)');
  spotGrad.addColorStop(0.35, 'rgba(38, 102, 235, 0.09)');
  spotGrad.addColorStop(0.75, 'rgba(12, 18, 30, 0.0)');
  spotGrad.addColorStop(1, 'rgba(7, 10, 16, 0.0)');
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle volumetric light shafts
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.36, 0);
  ctx.lineTo(w * 0.64, 0);
  ctx.lineTo(w * 0.84, h * 0.92);
  ctx.lineTo(w * 0.16, h * 0.92);
  ctx.closePath();
  const coneGrad = ctx.createLinearGradient(0, 0, 0, h * 0.92);
  coneGrad.addColorStop(0, 'rgba(245, 210, 130, 0.10)');
  coneGrad.addColorStop(0.55, 'rgba(245, 210, 130, 0.03)');
  coneGrad.addColorStop(1, 'rgba(245, 210, 130, 0)');
  ctx.fillStyle = coneGrad;
  ctx.fill();
  ctx.restore();

  // 4. Korean Calligraphy & Trigram Watermark on the Dojang center wall
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Subtle Taegeuk watermark ring behind calligraphy
  ctx.strokeStyle = 'rgba(240, 185, 58, 0.07)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(w * 0.5, horizonY * 0.52, Math.min(w, h) * 0.21, 0, Math.PI * 2);
  ctx.stroke();

  if (trigramGlyph) {
    ctx.font = `600 ${Math.round(Math.min(w, h) * 0.09)}px "Noto Sans KR", sans-serif`;
    ctx.fillStyle = 'rgba(240, 185, 58, 0.10)';
    ctx.fillText(trigramGlyph, w * 0.5, horizonY * 0.28);
  }
  ctx.font = `800 ${Math.round(Math.min(w, h) * 0.135)}px "Noto Sans KR", serif`;
  ctx.fillStyle = 'rgba(245, 242, 235, 0.055)';
  ctx.fillText(watermark, w * 0.5, horizonY * 0.55);
  ctx.restore();

  // 5. Baseboard trim dividing Dojang wall & hardwood floor
  ctx.fillStyle = '#251D17';
  ctx.fillRect(0, horizonY - 5, w, 7);
  ctx.fillStyle = 'rgba(240, 185, 58, 0.18)';
  ctx.fillRect(0, horizonY - 5, w, 1);

  // 6. Warm Recessed Korean Hardwood Floor Planks
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  floorGrad.addColorStop(0, '#231A14');
  floorGrad.addColorStop(0.28, '#3A2A1E');
  floorGrad.addColorStop(0.68, '#2C1F16');
  floorGrad.addColorStop(1, '#15100C');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Perspective floor plank lines
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizonY, w, h - horizonY);
  ctx.clip();

  // Horizontal plank joints (perspective spaced)
  ctx.strokeStyle = 'rgba(10, 7, 5, 0.34)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 10; i++) {
    const t = Math.pow(i / 10, 1.75);
    const y = horizonY + t * (h - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Radiating longitudinal hardwood seams
  const vanishX = w * 0.5;
  const vanishY = horizonY - h * 0.18;
  ctx.strokeStyle = 'rgba(14, 9, 6, 0.30)';
  for (let i = -9; i <= 9; i++) {
    const bottomX = w * 0.5 + i * (w * 0.115);
    ctx.beginPath();
    ctx.moveTo(vanishX + i * 16, horizonY);
    ctx.lineTo(bottomX, h + 10);
    ctx.stroke();
  }

  // Overhead warm floor sheen under the athlete
  const sheen = ctx.createRadialGradient(
    proj.floorOriginX,
    proj.floorOriginY - 6,
    12,
    proj.floorOriginX,
    proj.floorOriginY,
    w * 0.42
  );
  sheen.addColorStop(0, 'rgba(244, 198, 120, 0.22)');
  sheen.addColorStop(0.42, 'rgba(218, 152, 74, 0.08)');
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // 7. Illuminated 3D Floor Compass Ring beneath the athlete's feet
  drawFloorCompassRing(ctx, proj, facingDeg, cameraMode);

  ctx.restore();
}

function drawChanghojiPanel(ctx: CanvasRenderingContext2D, x: number, y: number, pw: number, ph: number) {
  ctx.save();
  // Soft backlit paper glow
  const paperGrad = ctx.createLinearGradient(x, y, x, y + ph);
  paperGrad.addColorStop(0, 'rgba(240, 204, 138, 0.06)');
  paperGrad.addColorStop(0.5, 'rgba(240, 204, 138, 0.035)');
  paperGrad.addColorStop(1, 'rgba(240, 204, 138, 0.01)');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(x, y, pw, ph);

  ctx.strokeStyle = 'rgba(180, 140, 92, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, pw, ph);

  // Traditional wooden mullion grid
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(180, 140, 92, 0.11)';
  const cols = 3;
  const rows = 5;
  for (let c = 1; c < cols; c++) {
    const cx = x + (pw * c) / cols;
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(cx, y + ph);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    const ry = y + (ph * r) / rows;
    ctx.beginPath();
    ctx.moveTo(x, ry);
    ctx.lineTo(x + pw, ry);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFloorCompassRing(
  ctx: CanvasRenderingContext2D,
  proj: CameraProjection,
  facingDeg: number,
  cameraMode: CameraMode
) {
  const radius = 0.86;
  ctx.save();

  // Outer luminous ring on floor y = 0.005
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const pt = proj.project(v3(Math.cos(a) * radius, 0.005, Math.sin(a) * radius));
    if (i === 0) ctx.moveTo(pt.sx, pt.sy);
    else ctx.lineTo(pt.sx, pt.sy);
  }
  ctx.strokeStyle = cameraMode === 'side-profile' ? 'rgba(56, 189, 248, 0.25)' : 'rgba(240, 185, 58, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Forward direction arrow along athlete's local +X axis
  const tip = proj.project(v3(radius + 0.18, 0.005, 0));
  const leftW = proj.project(v3(radius - 0.02, 0.005, -0.09));
  const rightW = proj.project(v3(radius - 0.02, 0.005, 0.09));
  ctx.beginPath();
  ctx.moveTo(tip.sx, tip.sy);
  ctx.lineTo(leftW.sx, leftW.sy);
  ctx.lineTo(rightW.sx, rightW.sy);
  ctx.closePath();
  ctx.fillStyle = 'rgba(240, 185, 58, 0.65)';
  ctx.fill();

  // Cardinal floor ticks rotating inversely by athlete's world facingDeg so N stays anchored to Dojang North!
  const cardinals = [
    { label: 'N', worldDeg: 0, color: 'rgba(240, 185, 58, 0.72)' },
    { label: 'E', worldDeg: 90, color: 'rgba(245, 242, 235, 0.36)' },
    { label: 'S', worldDeg: 180, color: 'rgba(245, 242, 235, 0.36)' },
    { label: 'W', worldDeg: 270, color: 'rgba(245, 242, 235, 0.36)' },
  ];
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const c of cardinals) {
    const relDeg = c.worldDeg - facingDeg;
    const pt = proj.project(rotateY(v3(radius + 0.15, 0.005, 0), relDeg));
    ctx.fillStyle = c.color;
    ctx.fillText(c.label, pt.sx, pt.sy);
  }
  ctx.restore();
}

// ============================================================================
// FLOOR REFLECTION & CONTACT SHADOWS
// ============================================================================

function drawFloorReflectionAndShadows(
  ctx: CanvasRenderingContext2D,
  pose: SkeletonPose,
  proj: CameraProjection
) {
  ctx.save();

  // Soft mirrored reflection on polished hardwood planks (subtle, grounded realism)
  const mirrorPt = (p: Vec3) => proj.project(v3(p.x, -p.y * 0.42, p.z));
  const mPelvis = mirrorPt(pose.pelvis);
  const mChest = mirrorPt(pose.chest);
  const mLeftFoot = mirrorPt(pose.leftAnkle);
  const mRightFoot = mirrorPt(pose.rightAnkle);

  ctx.strokeStyle = 'rgba(235, 240, 250, 0.08)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(mPelvis.sx, mPelvis.sy);
  ctx.lineTo(mChest.sx, mChest.sy);
  ctx.stroke();

  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(mPelvis.sx, mPelvis.sy);
  ctx.lineTo(mLeftFoot.sx, mLeftFoot.sy);
  ctx.moveTo(mPelvis.sx, mPelvis.sy);
  ctx.lineTo(mRightFoot.sx, mRightFoot.sy);
  ctx.stroke();

  // Ambient occlusion shadow under center of mass
  const comShadow = proj.project(v3(pose.pelvis.x, 0.004, pose.pelvis.z));
  const airFactor = clamp(1 - (pose.pelvis.y - 0.72) * 0.55, 0.35, 1.0);
  const rx = 56 * comShadow.scale * airFactor;
  const ry = 13 * comShadow.scale * airFactor;
  const shGrad = ctx.createRadialGradient(comShadow.sx, comShadow.sy, 4, comShadow.sx, comShadow.sy, rx);
  shGrad.addColorStop(0, `rgba(4, 3, 2, ${0.52 * airFactor})`);
  shGrad.addColorStop(0.65, `rgba(4, 3, 2, ${0.22 * airFactor})`);
  shGrad.addColorStop(1, 'rgba(4, 3, 2, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(comShadow.sx, comShadow.sy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp foot contact shadows for planted feet
  for (const foot of [pose.leftAnkle, pose.rightAnkle]) {
    if (foot.y < 0.22) {
      const fp = proj.project(v3(foot.x, 0.004, foot.z));
      const fAlpha = clamp(1 - foot.y / 0.22, 0, 1) * 0.5;
      ctx.fillStyle = `rgba(3, 2, 2, ${fAlpha})`;
      ctx.beginPath();
      ctx.ellipse(fp.sx, fp.sy + 2, 18 * fp.scale, 5.5 * fp.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ============================================================================
// ARTICULATED KUKKIWON DOBOK RENDERER (Z-SORTED 2.5D)
// ============================================================================

interface DrawCmd {
  depth: number;
  draw: () => void;
}

function drawArticulatedAthlete(
  ctx: CanvasRenderingContext2D,
  pose: SkeletonPose,
  proj: CameraProjection,
  belt: BeltVisualStyle,
  beltSwingX: number,
  beltLift: number,
  fault: VisualFaultType
) {
  const P = {
    pelvis: proj.project(pose.pelvis),
    waist: proj.project(pose.waist),
    chest: proj.project(pose.chest),
    neck: proj.project(pose.neck),
    head: proj.project(pose.head),

    lSh: proj.project(pose.leftShoulder),
    lEl: proj.project(pose.leftElbow),
    lWr: proj.project(pose.leftWrist),
    lTip: proj.project(pose.leftHandTip),

    rSh: proj.project(pose.rightShoulder),
    rEl: proj.project(pose.rightElbow),
    rWr: proj.project(pose.rightWrist),
    rTip: proj.project(pose.rightHandTip),

    lHip: proj.project(pose.leftHip),
    lKn: proj.project(pose.leftKnee),
    lAn: proj.project(pose.leftAnkle),
    lFTip: proj.project(pose.leftFootTip),
    lHeel: proj.project(pose.leftHeel),

    rHip: proj.project(pose.rightHip),
    rKn: proj.project(pose.rightKnee),
    rAn: proj.project(pose.rightAnkle),
    rFTip: proj.project(pose.rightFootTip),
    rHeel: proj.project(pose.rightHeel),
  };

  const s = proj.worldScale / 185; // Proportional stroke scaler
  const cmds: DrawCmd[] = [];

  // Helper: tapered cloth sleeve/trouser polygon with crisp shadow & rim lighting
  const drawClothLimb = (
    a: ProjectedPoint,
    b: ProjectedPoint,
    r1: number,
    r2: number,
    isBack: boolean
  ) => {
    const dx = b.sx - a.sx;
    const dy = b.sy - a.sy;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const nx = -dy / len;
    const ny = dx / len;
    const w1 = r1 * a.scale * s;
    const w2 = r2 * b.scale * s;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a.sx + nx * w1, a.sy + ny * w1);
    ctx.lineTo(b.sx + nx * w2, b.sy + ny * w2);
    ctx.lineTo(b.sx - nx * w2, b.sy - ny * w2);
    ctx.lineTo(a.sx - nx * w1, a.sy - ny * w1);
    ctx.closePath();

    const grad = ctx.createLinearGradient(
      a.sx + nx * w1,
      a.sy + ny * w1,
      a.sx - nx * w1,
      a.sy - ny * w1
    );
    if (isBack) {
      grad.addColorStop(0, '#D4DCE8');
      grad.addColorStop(0.55, '#B7C3D6');
      grad.addColorStop(1, '#93A2BA');
    } else {
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.52, '#E9EEF6');
      grad.addColorStop(1, '#BCC8DB');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // Crisp dobok outline + fabric fold line
    ctx.strokeStyle = isBack ? 'rgba(20, 28, 44, 0.42)' : 'rgba(18, 25, 38, 0.55)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Soft center pleat seam
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.strokeStyle = isBack ? 'rgba(80, 96, 122, 0.25)' : 'rgba(148, 166, 194, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Rounded joint cap at start so limbs connect seamlessly
    ctx.beginPath();
    ctx.arc(a.sx, a.sy, w1 * 0.92, 0, Math.PI * 2);
    ctx.fillStyle = isBack ? '#C4CFE0' : '#F3F6FB';
    ctx.fill();
    ctx.restore();
  };

  // Helper: bare Taekwondo foot
  const drawBareFoot = (ankle: ProjectedPoint, heel: ProjectedPoint, tip: ProjectedPoint, isBack: boolean) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ankle.sx, ankle.sy);
    ctx.lineTo(tip.sx, tip.sy);
    ctx.lineTo(heel.sx, heel.sy);
    ctx.closePath();
    ctx.fillStyle = isBack ? '#C59272' : '#E7B493';
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 24, 16, 0.48)';
    ctx.lineWidth = 1.2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Rounded toes/ball-of-foot
    ctx.beginPath();
    ctx.arc(tip.sx, tip.sy, 4.4 * tip.scale * s, 0, Math.PI * 2);
    ctx.fillStyle = isBack ? '#C59272' : '#E7B493';
    ctx.fill();
    ctx.restore();
  };

  // Helper: sculpted Taekwondo hand (fist / knifehand / spearhand / palm / arc)
  const drawHand = (
    wrist: ProjectedPoint,
    tip: ProjectedPoint,
    shape: HandShape,
    isBack: boolean,
    isActive: boolean
  ) => {
    const dx = tip.sx - wrist.sx;
    const dy = tip.sy - wrist.sy;
    const ang = Math.atan2(dy, dx);
    const len = Math.max(8 * wrist.scale * s, Math.hypot(dx, dy));
    const skinLight = isBack ? '#C79575' : '#ECC0A2';
    const skinDark = isBack ? '#A47457' : '#C99677';

    ctx.save();
    ctx.translate(wrist.sx, wrist.sy);
    ctx.rotate(ang);

    // Subtle energy rim on active striking hand
    if (isActive && fault !== 'missed-kihap') {
      ctx.shadowColor = 'rgba(240, 185, 58, 0.45)';
      ctx.shadowBlur = 10;
    }

    ctx.fillStyle = skinLight;
    ctx.strokeStyle = 'rgba(45, 25, 16, 0.6)';
    ctx.lineWidth = 1.2;

    if (shape === 'fist') {
      const r = 6.2 * wrist.scale * s;
      ctx.beginPath();
      ctx.roundRect(-2, -r * 0.9, r * 2.1, r * 1.8, r * 0.65);
      ctx.fill();
      ctx.stroke();
      // Knuckle crease highlight
      ctx.beginPath();
      ctx.moveTo(r * 1.25, -r * 0.55);
      ctx.lineTo(r * 1.25, r * 0.55);
      ctx.strokeStyle = skinDark;
      ctx.stroke();
    } else if (shape === 'knifehand' || shape === 'spearhand') {
      // Crisp extended blade hand
      const w = (shape === 'spearhand' ? 3.8 : 4.8) * wrist.scale * s;
      ctx.beginPath();
      ctx.moveTo(0, -w);
      ctx.lineTo(len * 1.12, -w * 0.45);
      ctx.lineTo(len * 1.25, 0);
      ctx.lineTo(len * 1.12, w * 0.55);
      ctx.lineTo(0, w);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crisp white kinetic edge on knifehand blade
      ctx.beginPath();
      ctx.moveTo(2, w * 0.85);
      ctx.lineTo(len * 1.1, w * 0.48);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      // Open palm / arc hand
      const r = 6.5 * wrist.scale * s;
      ctx.beginPath();
      ctx.ellipse(len * 0.55, 0, len * 0.65, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  // Determine which side is further back for crisp tonal separation
  const leftLegIsBack = P.lKn.depth < P.rKn.depth;
  const leftArmIsBack = P.lEl.depth < P.rEl.depth;

  // --- Queue Legs ---
  cmds.push({
    depth: (P.lHip.depth + P.lKn.depth) * 0.5,
    draw: () => drawClothLimb(P.lHip, P.lKn, 14.5, 11.5, leftLegIsBack),
  });
  cmds.push({
    depth: (P.lKn.depth + P.lAn.depth) * 0.5,
    draw: () => {
      drawClothLimb(P.lKn, P.lAn, 11.5, 9.2, leftLegIsBack);
      drawBareFoot(P.lAn, P.lHeel, P.lFTip, leftLegIsBack);
    },
  });

  cmds.push({
    depth: (P.rHip.depth + P.rKn.depth) * 0.5,
    draw: () => drawClothLimb(P.rHip, P.rKn, 14.5, 11.5, !leftLegIsBack),
  });
  cmds.push({
    depth: (P.rKn.depth + P.rAn.depth) * 0.5,
    draw: () => {
      drawClothLimb(P.rKn, P.rAn, 11.5, 9.2, !leftLegIsBack);
      drawBareFoot(P.rAn, P.rHeel, P.rFTip, !leftLegIsBack);
    },
  });

  // --- Queue Dobok Jacket Torso + V-Neck Collar + Belt + Flowing Tails ---
  cmds.push({
    depth: (P.pelvis.depth + P.chest.depth) * 0.5 + 0.015,
    draw: () => {
      drawDobokTorsoAndBelt(ctx, P, pose, belt, s, beltSwingX, beltLift);
    },
  });

  // --- Queue Neck & Sculpted Head ---
  cmds.push({
    depth: P.head.depth + 0.02,
    draw: () => {
      drawMartialHead(ctx, P.neck, P.head, pose, proj, s);
    },
  });

  // --- Queue Arms ---
  cmds.push({
    depth: (P.lSh.depth + P.lEl.depth) * 0.5,
    draw: () => drawClothLimb(P.lSh, P.lEl, 10.8, 9.4, leftArmIsBack),
  });
  cmds.push({
    depth: (P.lEl.depth + P.lWr.depth) * 0.5 + 0.01,
    draw: () => {
      drawClothLimb(P.lEl, P.lWr, 9.4, 7.6, leftArmIsBack);
      drawHand(
        P.lWr,
        P.lTip,
        pose.handShapeLeft,
        leftArmIsBack,
        pose.activeLimb === 'left-arm' || pose.activeLimb === 'both-arms'
      );
    },
  });

  cmds.push({
    depth: (P.rSh.depth + P.rEl.depth) * 0.5,
    draw: () => drawClothLimb(P.rSh, P.rEl, 10.8, 9.4, !leftArmIsBack),
  });
  cmds.push({
    depth: (P.rEl.depth + P.rWr.depth) * 0.5 + 0.01,
    draw: () => {
      drawClothLimb(P.rEl, P.rWr, 9.4, 7.6, !leftArmIsBack);
      drawHand(
        P.rWr,
        P.rTip,
        pose.handShapeRight,
        !leftArmIsBack,
        pose.activeLimb === 'right-arm' || pose.activeLimb === 'both-arms'
      );
    },
  });

  // Painter's algorithm sort: back-to-front
  cmds.sort((a, b) => a.depth - b.depth);
  for (const cmd of cmds) {
    cmd.draw();
  }
}

function drawDobokTorsoAndBelt(
  ctx: CanvasRenderingContext2D,
  P: Record<string, ProjectedPoint>,
  pose: SkeletonPose,
  belt: BeltVisualStyle,
  s: number,
  beltSwingX: number,
  beltLift: number
) {
  ctx.save();

  // Compute left/right edges of shoulders, waist, and flared dobok skirt hem
  const shL = P.lSh;
  const shR = P.rSh;
  const hipL = P.lHip;
  const hipR = P.rHip;
  const sc = P.chest.scale * s;

  // Slightly widen shoulder & hem silhouette for authentic crisp cotton Dobok drape
  const padX = (a: ProjectedPoint, b: ProjectedPoint, extra: number) => {
    const dx = a.sx - b.sx;
    const dy = a.sy - b.sy;
    const l = Math.max(1, Math.hypot(dx, dy));
    return { x: a.sx + (dx / l) * extra, y: a.sy + (dy / l) * extra };
  };

  const topL = padX(shL, shR, 6 * sc);
  const topR = padX(shR, shL, 6 * sc);
  const waistL = { x: lerp(topL.x, hipL.sx, 0.78), y: lerp(topL.y, P.waist.sy, 0.94) };
  const waistR = { x: lerp(topR.x, hipR.sx, 0.78), y: lerp(topR.y, P.waist.sy, 0.94) };
  const hemDrop = 22 * sc;
  const hemL = { x: hipL.sx - 6 * sc, y: P.pelvis.sy + hemDrop };
  const hemR = { x: hipR.sx + 6 * sc, y: P.pelvis.sy + hemDrop };

  // 1. Flared Dobok Jacket Skirt Hem (below belt)
  ctx.beginPath();
  ctx.moveTo(waistL.x, waistL.y);
  ctx.lineTo(waistR.x, waistR.y);
  ctx.lineTo(hemR.x, hemR.y);
  ctx.lineTo(hemL.x, hemL.y);
  ctx.closePath();
  const hemGrad = ctx.createLinearGradient(hemL.x, waistL.y, hemR.x, hemR.y);
  hemGrad.addColorStop(0, '#D2DBE8');
  hemGrad.addColorStop(0.5, '#F4F7FC');
  hemGrad.addColorStop(1, '#BCC8DA');
  ctx.fillStyle = hemGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 28, 44, 0.5)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Center overlap seam on hem
  ctx.beginPath();
  ctx.moveTo((waistL.x + waistR.x) * 0.5, (waistL.y + waistR.y) * 0.5);
  ctx.lineTo((hemL.x + hemR.x) * 0.5 + 3 * sc, (hemL.y + hemR.y) * 0.5);
  ctx.strokeStyle = 'rgba(130, 146, 174, 0.45)';
  ctx.stroke();

  // 2. Main Dobok Upper Torso Jacket
  ctx.beginPath();
  ctx.moveTo(topL.x, topL.y);
  ctx.lineTo(P.neck.sx, P.neck.sy - 2 * sc);
  ctx.lineTo(topR.x, topR.y);
  ctx.lineTo(waistR.x, waistR.y);
  ctx.lineTo(waistL.x, waistL.y);
  ctx.closePath();

  const torsoGrad = ctx.createLinearGradient(topL.x, topL.y, topR.x, waistR.y);
  torsoGrad.addColorStop(0, '#FFFFFF');
  torsoGrad.addColorStop(0.5, '#EDF2FA');
  torsoGrad.addColorStop(1, '#C4CFE1');
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(18, 25, 38, 0.55)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // 3. Authentic Kukkiwon V-Neck Collar (Black for Dan / Crisp White-Bordered for Geup!)
  const vTipX = lerp(P.neck.sx, P.chest.sx, 0.65) + (pose.torsoYawDeg > 0 ? 4 : -4) * sc * 0.35;
  const vTipY = lerp(P.neck.sy, P.chest.sy, 0.78);
  const collarL = { x: lerp(P.neck.sx, topL.x, 0.42), y: lerp(P.neck.sy, topL.y, 0.35) };
  const collarR = { x: lerp(P.neck.sx, topR.x, 0.42), y: lerp(P.neck.sy, topR.y, 0.35) };

  // Subtle neck skin triangle inside the V-neck
  ctx.beginPath();
  ctx.moveTo(collarL.x, collarL.y);
  ctx.lineTo(vTipX, vTipY);
  ctx.lineTo(collarR.x, collarR.y);
  ctx.closePath();
  ctx.fillStyle = '#DFAD8C';
  ctx.fill();

  // Crisp V-Neck trim band (Black for Dan, Red/Black Poom for 1st Geup, Crisp White for Geup!)
  const collarKind = belt.dobokCollar ?? (belt.isDan ? 'black' : 'white');
  if (collarKind === 'poom') {
    ctx.beginPath();
    ctx.moveTo(collarL.x, collarL.y);
    ctx.lineTo(vTipX, vTipY);
    ctx.strokeStyle = '#E63946';
    ctx.lineWidth = 5.0 * sc;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(vTipX, vTipY);
    ctx.lineTo(collarR.x, collarR.y);
    ctx.strokeStyle = '#12161F';
    ctx.lineWidth = 5.0 * sc;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(collarL.x, collarL.y);
    ctx.lineTo(vTipX, vTipY);
    ctx.lineTo(collarR.x, collarR.y);
    ctx.strokeStyle = collarKind === 'black' ? '#12161F' : '#CBD5E1';
    ctx.lineWidth = (collarKind === 'black' ? 5.2 : 4.2) * sc;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    ctx.stroke();

    if (collarKind === 'white') {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.6 * sc;
      ctx.stroke();
    }
  }

  // 4. Kukkiwon Belt (Tti) wrapping waist + central knot + physics-driven flowing belt tails!
  const beltThickness = 8.4 * sc;
  const bL = { x: waistL.x - 2 * sc, y: waistL.y };
  const bR = { x: waistR.x + 2 * sc, y: waistR.y };
  const knotX = (bL.x + bR.x) * 0.5 + 2 * sc;
  const knotY = (bL.y + bR.y) * 0.5 + 1 * sc;

  // Flowing belt tails (drawn behind knot, reacting dynamically to turns & kicks!)
  const swayPx = beltSwingX * 56 * sc;
  const liftPx = beltLift * 14 * sc;
  const tailLen = 36 * sc;

  const drawTail = (sideSign: number, lengthMult: number) => {
    const endX = knotX + sideSign * 14 * sc + swayPx * (sideSign > 0 ? 1.1 : 0.85);
    const endY = knotY + tailLen * lengthMult - liftPx;
    const ctrlX = knotX + sideSign * 9 * sc + swayPx * 0.45;
    const ctrlY = knotY + tailLen * 0.52 * lengthMult;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(knotX, knotY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
    ctx.strokeStyle = belt.primaryColor;
    ctx.lineWidth = 6.2 * sc;
    ctx.lineCap = 'butt';
    ctx.stroke();

    // Subtle edge outline so black belts still pop cleanly against dark Dojang backgrounds
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Optional stripe along belt tail (half-rank belts)
    if (belt.stripeColor && !belt.isDan) {
      ctx.beginPath();
      ctx.moveTo(knotX, knotY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.strokeStyle = belt.stripeColor;
      ctx.lineWidth = 2.1 * sc;
      ctx.stroke();
    }

    // Gold Dan rank bar(s) near the tip of the right tail!
    if (belt.isDan && sideSign > 0 && (belt.danBars ?? 1) > 0) {
      const bars = Math.min(belt.danBars ?? 1, 5);
      for (let i = 0; i < bars; i++) {
        const t = 0.72 + i * 0.06;
        const bx = (1 - t) * (1 - t) * knotX + 2 * (1 - t) * t * ctrlX + t * t * endX;
        const by = (1 - t) * (1 - t) * knotY + 2 * (1 - t) * t * ctrlY + t * t * endY;
        ctx.fillStyle = '#F0B93A';
        ctx.fillRect(bx - 3.2 * sc, by - 1 * sc, 6.4 * sc, 2.0 * sc);
      }
    }
    ctx.restore();
  };

  drawTail(-1, 0.94);
  drawTail(1, 1.05);

  // Waist belt band
  ctx.beginPath();
  ctx.moveTo(bL.x, bL.y);
  ctx.lineTo(bR.x, bR.y);
  ctx.strokeStyle = belt.primaryColor;
  ctx.lineWidth = beltThickness;
  ctx.lineCap = 'round';
  ctx.stroke();

  if (belt.stripeColor && !belt.isDan) {
    ctx.beginPath();
    ctx.moveTo(bL.x, bL.y);
    ctx.lineTo(bR.x, bR.y);
    ctx.strokeStyle = belt.stripeColor;
    ctx.lineWidth = 2.4 * sc;
    ctx.stroke();
  }

  // Belt sheen / border so white & black belts both stay crisp
  ctx.beginPath();
  ctx.moveTo(bL.x, bL.y - beltThickness * 0.45);
  ctx.lineTo(bR.x, bR.y - beltThickness * 0.45);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Central square knot
  ctx.fillStyle = belt.primaryColor;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(knotX - 5.5 * sc, knotY - 4.8 * sc, 11 * sc, 9.6 * sc, 2.5 * sc);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawMartialHead(
  ctx: CanvasRenderingContext2D,
  neck: ProjectedPoint,
  head: ProjectedPoint,
  pose: SkeletonPose,
  proj: CameraProjection,
  s: number
) {
  const sc = head.scale * s;
  const r = 14.2 * sc;

  ctx.save();
  // Neck column
  ctx.strokeStyle = '#D7A382';
  ctx.lineWidth = 8.5 * sc;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(neck.sx, neck.sy);
  ctx.lineTo(head.sx, head.sy + r * 0.4);
  ctx.stroke();

  // Sculpted head oval
  const headGrad = ctx.createRadialGradient(
    head.sx - r * 0.25,
    head.sy - r * 0.25,
    2,
    head.sx,
    head.sy,
    r * 1.15
  );
  headGrad.addColorStop(0, '#F4C9AB');
  headGrad.addColorStop(0.7, '#DEAA89');
  headGrad.addColorStop(1, '#B37E60');

  ctx.beginPath();
  ctx.ellipse(head.sx, head.sy, r * 0.88, r * 1.02, 0, 0, Math.PI * 2);
  ctx.fillStyle = headGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(35, 22, 16, 0.48)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Crisp athletic martial-arts hair cap oriented to facing
  const gazePoint = proj.project(v3(pose.head.x + 0.16, pose.head.y, pose.head.z));
  const faceDirX = gazePoint.sx >= head.sx ? 1 : -1;

  ctx.beginPath();
  ctx.ellipse(head.sx - faceDirX * r * 0.12, head.sy - r * 0.32, r * 0.9, r * 0.68, -faceDirX * 0.15, Math.PI * 0.92, Math.PI * 2.15);
  ctx.closePath();
  ctx.fillStyle = '#141824';
  ctx.fill();

  // Focused brow & eye line toward target
  const eyeX = head.sx + faceDirX * r * 0.36;
  const eyeY = head.sy - r * 0.04;
  ctx.strokeStyle = '#1B1F2E';
  ctx.lineWidth = 1.8 * sc;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(eyeX - 3.2 * sc, eyeY - 2.2 * sc);
  ctx.lineTo(eyeX + 3.2 * sc, eyeY - 1.4 * sc);
  ctx.stroke();

  ctx.fillStyle = '#1B1F2E';
  ctx.beginPath();
  ctx.arc(eyeX + faceDirX * 0.8 * sc, eyeY + 0.8 * sc, 1.5 * sc, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ============================================================================
// SUMUKHWA INK-BRUSH VFX, SHOCKWAVES, DUST & KIHAP CALLOUT
// ============================================================================

function drawKineticTrails(ctx: CanvasRenderingContext2D, trails: TrailPoint[]) {
  if (trails.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 1; i < trails.length; i++) {
    const a = trails[i - 1];
    const b = trails[i];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    if (dist > 140) continue; // Separate dual-limb streams cleanly

    const alpha = clamp(b.life, 0, 1);
    // Outer Taegeuk / Sumukhwa luminous ribbon
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = b.color;
    ctx.globalAlpha = alpha * 0.42;
    ctx.lineWidth = b.width * alpha * 1.45;
    ctx.stroke();

    // Inner white-hot calligraphic brush core
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = '#F8FAFC';
    ctx.globalAlpha = alpha * 0.65;
    ctx.lineWidth = b.width * alpha * 0.42;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawShockwaves(ctx: CanvasRenderingContext2D, rings: ShockwaveRing[]) {
  if (rings.length === 0) return;
  ctx.save();
  for (const r of rings) {
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = clamp(r.life * 0.78, 0, 1);
    ctx.lineWidth = 2 + r.life * 6;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawDustMotes(ctx: CanvasRenderingContext2D, dust: DustMote[]) {
  if (dust.length === 0) return;
  ctx.save();
  for (const m of dust) {
    ctx.fillStyle = `rgba(240, 214, 165, ${clamp(m.life * m.alpha, 0, 1)})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.size * (0.6 + m.life * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawKihapCallout(ctx: CanvasRenderingContext2D, w: number, h: number, life: number) {
  ctx.save();
  const scale = 0.85 + (1 - life) * 0.35;
  const alpha = life > 0.75 ? (1 - life) / 0.25 : clamp(life / 0.6, 0, 1);
  ctx.translate(w * 0.5, h * 0.16);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Golden radial halo behind Hangul
  ctx.shadowColor = 'rgba(240, 185, 58, 0.9)';
  ctx.shadowBlur = 24;
  ctx.font = '900 44px "Noto Sans KR", sans-serif';
  ctx.fillStyle = '#F0B93A';
  ctx.fillText('기합!', 0, 0);

  ctx.shadowBlur = 0;
  ctx.font = '800 11px "JetBrains Mono", monospace';
  ctx.fillStyle = '#F5F2EB';
  ctx.fillText('KIHAP — SPIRIT SHOUT', 0, 30);

  ctx.restore();
}

// ============================================================================
// KUKKIWON BIOMECHANICS TECHNICAL OVERLAY
// ============================================================================

function drawBiomechanicsOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pose: SkeletonPose,
  proj: CameraProjection,
  step: PoomsaeCanvasStep,
  facingDeg: number,
  fault: VisualFaultType
) {
  ctx.save();

  // 1. Target Height Zone Bands (Olgul / Momtong / Arae)
  const zones: Array<{ id: 'high' | 'middle' | 'low'; label: string; yMin: number; yMax: number; color: string }> = [
    { id: 'high', label: 'OLGUL (얼굴 · HIGH)', yMin: 1.44, yMax: 1.76, color: '#E63946' },
    { id: 'middle', label: 'MOMTONG (몸통 · MID)', yMin: 1.02, yMax: 1.44, color: '#1E6BFF' },
    { id: 'low', label: 'ARAE (아래 · LOW)', yMin: 0.46, yMax: 1.02, color: '#F0B93A' },
  ];

  for (const z of zones) {
    const pTop = proj.project(v3(0, z.yMax, 0));
    const pBot = proj.project(v3(0, z.yMin, 0));
    const isTarget = step.targetZone === z.id;

    ctx.fillStyle = z.color;
    ctx.globalAlpha = isTarget ? 0.11 : 0.025;
    ctx.fillRect(14, pTop.sy, w - 28, pBot.sy - pTop.sy);

    ctx.globalAlpha = isTarget ? 0.72 : 0.25;
    ctx.strokeStyle = z.color;
    ctx.lineWidth = isTarget ? 1.5 : 0.75;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(14, pTop.sy);
    ctx.lineTo(w - 14, pTop.sy);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.font = `${isTarget ? '700' : '500'} 10px "JetBrains Mono", monospace`;
    ctx.fillStyle = isTarget ? '#F5F2EB' : 'rgba(245, 242, 235, 0.52)';
    ctx.textAlign = 'left';
    ctx.fillText(z.label, 20, pTop.sy + 14);
  }
  ctx.globalAlpha = 1;

  // 2. Stance Foot-Length Caliper Guide
  const lAn = proj.project(v3(pose.leftAnkle.x, 0.01, pose.leftAnkle.z));
  const rAn = proj.project(v3(pose.rightAnkle.x, 0.01, pose.rightAnkle.z));
  const caliperY = Math.max(lAn.sy, rAn.sy) + 22;
  const stanceAlert = fault === 'shallow-stance' || fault === 'wrong-hand-or-stance';

  ctx.strokeStyle = stanceAlert ? '#E63946' : '#F0B93A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(lAn.sx, caliperY - 6);
  ctx.lineTo(lAn.sx, caliperY + 6);
  ctx.moveTo(rAn.sx, caliperY - 6);
  ctx.lineTo(rAn.sx, caliperY + 6);
  ctx.moveTo(lAn.sx, caliperY);
  ctx.lineTo(rAn.sx, caliperY);
  ctx.stroke();

  const midX = (lAn.sx + rAn.sx) * 0.5;
  ctx.font = '700 10.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  const stanceTag = `${pose.stanceSpec.footLengthRatio} · ${pose.stanceSpec.weightDistribution}`;
  const pillW = ctx.measureText(stanceTag).width + 18;
  ctx.fillStyle = 'rgba(9, 12, 18, 0.85)';
  ctx.strokeStyle = stanceAlert ? 'rgba(230, 57, 70, 0.7)' : 'rgba(240, 185, 58, 0.55)';
  ctx.beginPath();
  ctx.roundRect(midX - pillW / 2, caliperY + 6, pillW, 20, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = stanceAlert ? '#FCA5A5' : '#FDE68A';
  ctx.fillText(stanceTag, midX, caliperY + 19);

  // 3. Front Knee Plumb Line (for Ap-kubi / Juchum-seogi)
  const frontIsLeft = pose.leftAnkle.x >= pose.rightAnkle.x;
  const frontKnee = proj.project(frontIsLeft ? pose.leftKnee : pose.rightKnee);
  const frontFoot = proj.project(frontIsLeft ? pose.leftFootTip : pose.rightFootTip);
  const rearAnkle = proj.project(frontIsLeft ? pose.rightAnkle : pose.leftAnkle);

  if (pose.stanceSpec.frontKneePlumb && !isKickTechnique(step.techniqueId)) {
    ctx.strokeStyle = stanceAlert ? '#E63946' : '#34D399';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(frontKnee.sx, frontKnee.sy);
    ctx.lineTo(frontKnee.sx, frontFoot.sy + 4);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = stanceAlert ? '#FCA5A5' : '#6EE7B7';
    ctx.textAlign = 'left';
    ctx.fillText(stanceAlert ? 'KNEE SHORT' : 'KNEE PLUMB ✓', frontKnee.sx + 7, frontKnee.sy + 6);
  }

  // 4. Rear Foot Angle Protractor Callout
  if (pose.stanceSpec.rearFootAngleDeg > 0 && !pose.isAirborne) {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(rearAnkle.sx, rearAnkle.sy, 18, -Math.PI * 0.2, Math.PI * 0.25);
    ctx.stroke();
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#7DD3FC';
    ctx.textAlign = 'right';
    ctx.fillText(`REAR ${pose.stanceSpec.rearFootAngleDeg}°`, rearAnkle.sx - 12, rearAnkle.sy - 8);
  }

  // 5. Skeletal Joint Alignment Nodes
  const joints: Vec3[] = [
    pose.leftShoulder,
    pose.leftElbow,
    pose.leftWrist,
    pose.rightShoulder,
    pose.rightElbow,
    pose.rightWrist,
    pose.leftHip,
    pose.leftKnee,
    pose.leftAnkle,
    pose.rightHip,
    pose.rightKnee,
    pose.rightAnkle,
  ];
  for (const j of joints) {
    const jp = proj.project(j);
    ctx.beginPath();
    ctx.arc(jp.sx, jp.sy, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.strokeStyle = '#090C12';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // 6. Top-Right Facing Compass HUD
  const cx = w - 54;
  const cy = 54;
  const cr = 30;
  ctx.fillStyle = 'rgba(9, 12, 18, 0.82)';
  ctx.strokeStyle = 'rgba(240, 185, 58, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(245, 242, 235, 0.65)';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - cr + 10);
  ctx.fillText('S', cx, cy + cr - 4);
  ctx.fillText('E', cx + cr - 7, cy + 3);
  ctx.fillText('W', cx - cr + 7, cy + 3);

  // Target direction ghost needle (useful when wrong-direction fault occurs!)
  const tgtRad = ((step.directionDeg - 90) * Math.PI) / 180;
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 2]);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(tgtRad) * (cr - 8), cy + Math.sin(tgtRad) * (cr - 8));
  ctx.stroke();
  ctx.setLineDash([]);

  // Actual athlete heading needle
  const actRad = ((facingDeg - 90) * Math.PI) / 180;
  ctx.strokeStyle = fault === 'wrong-direction' ? '#E63946' : '#F0B93A';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(actRad) * (cr - 7), cy + Math.sin(actRad) * (cr - 7));
  ctx.stroke();

  ctx.fillStyle = '#F5F2EB';
  ctx.font = '700 9.5px "JetBrains Mono", monospace';
  ctx.fillText(`${Math.round(facingDeg)}°`, cx, cy + cr + 14);

  // Suppress unused h lint
  void h;

  ctx.restore();
}

export default PoomsaeCanvas;
