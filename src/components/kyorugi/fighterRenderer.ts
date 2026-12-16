import type {
  CombatCorner,
  CombatTechniqueId,
  CombatVfx,
  FighterState,
  RefereeCallout,
  ReplayFighterSnapshot,
  TargetZone,
} from '../../engine/combat/combatTypes';
import { KYORUGI_TECHNIQUES } from '../../engine/combat/techniques';

export interface ArenaProjection {
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  scaleX: number;
  scaleY: number;
}

export function createArenaProjection(width: number, height: number): ArenaProjection {
  return {
    width,
    height,
    centerX: width * 0.5,
    centerY: height * 0.67,
    scaleX: Math.min(width * 0.105, height * 0.195),
    scaleY: Math.min(height * 0.068, width * 0.036),
  };
}

/**
 * Projects 3D Olympic mat coordinates (x: left/right meters, z: depth meters, y: elevation meters)
 * into 2.5D stadium broadcast canvas coordinates with subtle perspective foreshortening.
 */
export function projectPoint(
  proj: ArenaProjection,
  x: number,
  z: number,
  y = 0
): { px: number; py: number; depthScale: number } {
  // z = -4 is far side of octagon, z = +4 is near camera edge
  const depthScale = 1 + z * 0.055;
  const px = proj.centerX + x * proj.scaleX * depthScale;
  const py = proj.centerY + z * proj.scaleY - y * proj.scaleX * 0.96 * depthScale;
  return { px, py, depthScale };
}

/**
 * Generates vertices for a regular octagon inscribed in a square of half-width `apothem` meters.
 * Vertices lie on (±apothem, ±k) and (±k, ±apothem) where k = apothem * (sqrt(2) - 1).
 */
export function getOctagonVertices(apothem: number): Array<{ x: number; z: number }> {
  const k = apothem * (Math.SQRT2 - 1);
  return [
    { x: -k, z: -apothem },
    { x: k, z: -apothem },
    { x: apothem, z: -k },
    { x: apothem, z: k },
    { x: k, z: apothem },
    { x: -k, z: apothem },
    { x: -apothem, z: k },
    { x: -apothem, z: -k },
  ];
}

export function computeOctagonDistance(x: number, z: number): number {
  return Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2);
}

/**
 * Draws the illuminated Olympic Taekwondo Finals Stadium & 8m × 8m Octagonal Competition Mat.
 */
export function drawOlympicArena(
  ctx: CanvasRenderingContext2D,
  proj: ArenaProjection,
  options: {
    simTime: number;
    chungBoundaryDist: number;
    hongBoundaryDist: number;
    chungX: number;
    hongX: number;
    trainingGuide?: {
      enabled: boolean;
      distance: number;
      zoneColor: string;
      zoneLabel: string;
    };
    isReplayMode?: boolean;
  }
) {
  const { width, height } = proj;
  const { simTime, chungBoundaryDist, hongBoundaryDist, trainingGuide, isReplayMode } = options;

  // 1. Deep Obsidian Olympic Stadium Backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, isReplayMode ? '#060912' : '#050811');
  bgGrad.addColorStop(0.45, '#0B1222');
  bgGrad.addColorStop(0.7, '#0F172A');
  bgGrad.addColorStop(1, '#070A12');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle upper stadium tiers & bokeh audience lights
  const horizonY = height * 0.37;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(0, 0, width, horizonY);

  // Arena digital ribbon wall (Chung Blue on left, Gold center, Hong Red on right)
  const ribbonGrad = ctx.createLinearGradient(0, horizonY - 18, width, horizonY - 18);
  ribbonGrad.addColorStop(0, 'rgba(30, 107, 255, 0.42)');
  ribbonGrad.addColorStop(0.35, 'rgba(30, 107, 255, 0.16)');
  ribbonGrad.addColorStop(0.5, 'rgba(240, 185, 58, 0.34)');
  ribbonGrad.addColorStop(0.65, 'rgba(230, 57, 70, 0.16)');
  ribbonGrad.addColorStop(1, 'rgba(230, 57, 70, 0.42)');
  ctx.fillStyle = ribbonGrad;
  ctx.fillRect(0, horizonY - 22, width, 16);

  // Crisp LED line beneath ribbon
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, horizonY - 6);
  ctx.lineTo(width, horizonY - 6);
  ctx.stroke();

  // Subtle distant spectator lights
  for (let i = 0; i < 34; i++) {
    const sx = ((i * 97 + 23) % 100) * 0.01 * width;
    const sy = 18 + ((i * 53) % 100) * 0.01 * (horizonY - 48);
    const pulse = 0.16 + 0.14 * Math.sin(simTime * 1.4 + i * 1.7);
    ctx.fillStyle =
      i % 5 === 0
        ? `rgba(240, 185, 58, ${pulse})`
        : i % 2 === 0
          ? `rgba(96, 165, 250, ${pulse * 0.85})`
          : `rgba(248, 113, 113, ${pulse * 0.85})`;
    ctx.beginPath();
    ctx.arc(sx, sy, i % 4 === 0 ? 2.1 : 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Overhead Volumetric Spotlight Cones
  const drawSpot = (xFrac: number, color: string) => {
    const topX = width * xFrac;
    const spotGrad = ctx.createRadialGradient(topX, -10, 6, topX, height * 0.58, width * 0.34);
    spotGrad.addColorStop(0, color);
    spotGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.moveTo(topX - 30, 0);
    ctx.lineTo(topX + 30, 0);
    ctx.lineTo(topX + width * 0.25, height * 0.82);
    ctx.lineTo(topX - width * 0.25, height * 0.82);
    ctx.closePath();
    ctx.fill();
  };
  drawSpot(0.24, 'rgba(37, 99, 235, 0.13)');
  drawSpot(0.5, 'rgba(248, 250, 252, 0.10)');
  drawSpot(0.76, 'rgba(220, 38, 38, 0.13)');
  ctx.restore();

  // 2. Outer Raised Arena Platform Skirt (dark metallic border around the 8m × 8m mat)
  const drawOctagonPath = (apothem: number, yOffset = 0) => {
    const verts = getOctagonVertices(apothem);
    ctx.beginPath();
    verts.forEach((v, idx) => {
      const pt = projectPoint(proj, v.x, v.z, yOffset);
      if (idx === 0) ctx.moveTo(pt.px, pt.py);
      else ctx.lineTo(pt.px, pt.py);
    });
    ctx.closePath();
  };

  // Platform shadow
  ctx.save();
  drawOctagonPath(4.55, -0.14);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fill();

  // Outer safety surround (charcoal mat perimeter)
  drawOctagonPath(4.42, 0);
  const surroundGrad = ctx.createLinearGradient(0, proj.centerY - 120, 0, proj.centerY + 140);
  surroundGrad.addColorStop(0, '#1E293B');
  surroundGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = surroundGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 3. Official 8m × 8m Red Outer Warning Zone (3.2m .. 4.0m apothem)
  drawOctagonPath(4.0, 0);
  const redGrad = ctx.createLinearGradient(0, proj.centerY - 110, 0, proj.centerY + 125);
  redGrad.addColorStop(0, '#B91C1C');
  redGrad.addColorStop(0.5, '#DC2626');
  redGrad.addColorStop(1, '#991B1B');
  ctx.fillStyle = redGrad;
  ctx.fill();

  // Pulsing crimson boundary alert when either fighter steps onto the red zone (>3.15m)
  const maxBoundaryDist = Math.max(chungBoundaryDist, hongBoundaryDist);
  if (maxBoundaryDist > 3.15) {
    const intensity = Math.min(1, (maxBoundaryDist - 3.15) / 0.85);
    const pulse = 0.5 + 0.5 * Math.sin(simTime * 14);
    ctx.strokeStyle = `rgba(254, 202, 202, ${0.4 + 0.55 * intensity * pulse})`;
    ctx.lineWidth = 3 + intensity * 3;
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 4. Inner Blue Contest Area (0 .. 3.2m apothem)
  drawOctagonPath(3.2, 0);
  const blueGrad = ctx.createRadialGradient(
    proj.centerX,
    proj.centerY - 8,
    12,
    proj.centerX,
    proj.centerY,
    proj.scaleX * 4.1
  );
  blueGrad.addColorStop(0, '#2563EB');
  blueGrad.addColorStop(0.55, '#1D4ED8');
  blueGrad.addColorStop(1, '#1E3A8A');
  ctx.fillStyle = blueGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Subtle EVA interlocking mat tile lines inside blue zone
  ctx.save();
  drawOctagonPath(3.2, 0);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = -3; gx <= 3; gx += 1) {
    const p1 = projectPoint(proj, gx, -3.5);
    const p2 = projectPoint(proj, gx, 3.5);
    ctx.beginPath();
    ctx.moveTo(p1.px, p1.py);
    ctx.lineTo(p2.px, p2.py);
    ctx.stroke();
  }
  for (let gz = -3; gz <= 3; gz += 1) {
    const p1 = projectPoint(proj, -3.5, gz);
    const p2 = projectPoint(proj, 3.5, gz);
    ctx.beginPath();
    ctx.moveTo(p1.px, p1.py);
    ctx.lineTo(p2.px, p2.py);
    ctx.stroke();
  }

  // Center Olympic Octagon Ring & Subtle Taegeuk Watermark
  const centerPt = projectPoint(proj, 0, 0);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(centerPt.px, centerPt.py, proj.scaleX * 0.95, proj.scaleY * 0.95, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle Taegeuk halves in center circle
  ctx.fillStyle = 'rgba(230, 57, 70, 0.14)';
  ctx.beginPath();
  ctx.ellipse(centerPt.px, centerPt.py, proj.scaleX * 0.56, proj.scaleY * 0.56, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(96, 165, 250, 0.16)';
  ctx.beginPath();
  ctx.ellipse(centerPt.px, centerPt.py, proj.scaleX * 0.56, proj.scaleY * 0.56, 0, 0, Math.PI);
  ctx.fill();

  // Contestant starting line marks (Blue left at -1.0m, Red right at +1.0m)
  const drawStartMark = (mx: number, color: string) => {
    const top = projectPoint(proj, mx, -0.45);
    const bot = projectPoint(proj, mx, 0.45);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(top.px, top.py);
    ctx.lineTo(bot.px, bot.py);
    ctx.stroke();
  };
  drawStartMark(-1.1, 'rgba(147, 197, 253, 0.85)');
  drawStartMark(1.1, 'rgba(252, 165, 165, 0.85)');
  ctx.restore();

  // 5. Optional Dojo Training Distance-Zone Bracket painted onto the mat between fighters
  if (trainingGuide?.enabled) {
    const pChung = projectPoint(proj, options.chungX, 0.35);
    const pHong = projectPoint(proj, options.hongX, 0.35);
    ctx.save();
    ctx.strokeStyle = trainingGuide.zoneColor;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(pChung.px, pChung.py);
    ctx.lineTo(pHong.px, pHong.py);
    ctx.stroke();
    ctx.setLineDash([]);

    const midX = (pChung.px + pHong.px) * 0.5;
    const midY = (pChung.py + pHong.py) * 0.5 + 16;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const labelText = `${trainingGuide.distance.toFixed(2)}m · ${trainingGuide.zoneLabel}`;
    const textW = ctx.measureText(labelText).width + 16;
    ctx.fillStyle = 'rgba(9, 12, 18, 0.85)';
    roundRect(ctx, midX - textW / 2, midY - 10, textW, 20, 6);
    ctx.fill();
    ctx.strokeStyle = trainingGuide.zoneColor;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = trainingGuide.zoneColor;
    ctx.fillText(labelText, midX, midY + 4);
    ctx.restore();
  }

  // Subtle corner "8m × 8m WT OCTAGON" watermark on outer edge
  const leftLabel = projectPoint(proj, -3.55, 3.35);
  ctx.save();
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.textAlign = 'left';
  ctx.fillText('CHUNG · 청', leftLabel.px - 24, leftLabel.py + 12);
  const rightLabel = projectPoint(proj, 3.55, 3.35);
  ctx.textAlign = 'right';
  ctx.fillText('HONG · 홍', rightLabel.px + 24, rightLabel.py + 12);
  ctx.restore();

  ctx.restore();
}

interface RenderableFighter {
  corner: CombatCorner;
  x: number;
  z: number;
  facing: 1 | -1;
  guard: 'none' | 'body' | 'high';
  techniqueId: CombatTechniqueId | null;
  actionPhase: 'windup' | 'active' | 'recovery' | null;
  actionProgress: number;
  hitstun: number;
  knockdown: number;
  bouncePhase: number;
  hitFlashTimer: number;
  hitFlashZone: TargetZone | null;
  beltColor: string;
}

export function fighterStateToRenderable(f: FighterState): RenderableFighter {
  return {
    corner: f.corner,
    x: f.x,
    z: f.z,
    facing: f.facing,
    guard: f.guard,
    techniqueId: f.action?.techniqueId ?? null,
    actionPhase: f.action?.phase ?? null,
    actionProgress: f.action ? Math.min(1, f.action.elapsed / Math.max(0.01, f.action.totalDuration)) : 0,
    hitstun: f.hitstun,
    knockdown: f.knockdown,
    bouncePhase: f.bouncePhase,
    hitFlashTimer: f.hitFlashTimer,
    hitFlashZone: f.hitFlashZone,
    beltColor: f.beltColor,
  };
}

export function replaySnapshotToRenderable(
  snap: ReplayFighterSnapshot,
  corner: CombatCorner,
  beltColor: string
): RenderableFighter {
  return {
    corner,
    x: snap.x,
    z: snap.z,
    facing: snap.facing,
    guard: snap.guard,
    techniqueId: snap.techniqueId,
    actionPhase: snap.actionPhase,
    actionProgress: snap.actionProgress,
    hitstun: snap.hitstun,
    knockdown: snap.knockdown,
    bouncePhase: snap.bouncePhase,
    hitFlashTimer: snap.hitFlashTimer,
    hitFlashZone: snap.hitFlashZone,
    beltColor,
  };
}

interface Vec2 {
  x: number;
  y: number;
}

/**
 * Draws an articulated 2.5D Olympic Taekwondo fighter in crisp Dobok + Blue/Red PSS Hogu + Headgear.
 */
export function drawOlympicFighter(
  ctx: CanvasRenderingContext2D,
  proj: ArenaProjection,
  fighter: RenderableFighter
) {
  const footPt = projectPoint(proj, fighter.x, fighter.z, 0);
  // Athlete height in canvas pixels (~1.78m Olympic athlete scaled to mat)
  const unit = proj.scaleX * 0.96 * footPt.depthScale;
  const dir = fighter.facing;

  const isChung = fighter.corner === 'chung';
  const gearPrimary = isChung ? '#2563EB' : '#DC2626';
  const gearDark = isChung ? '#1E3A8A' : '#991B1B';
  const gearHighlight = isChung ? '#60A5FA' : '#F87171';
  const gearGlow = isChung ? 'rgba(59, 130, 246, 0.55)' : 'rgba(239, 68, 68, 0.55)';

  // Compute kinematic extension factor (0..1) during technique
  let ext = 0;
  let chamber = 0;
  let spinFactor = 0;
  if (fighter.techniqueId && fighter.actionPhase) {
    const spec = KYORUGI_TECHNIQUES[fighter.techniqueId];
    const p = fighter.actionProgress;
    const windupEnd = spec.windup / (spec.windup + spec.active + spec.recovery);
    const activeEnd = (spec.windup + spec.active) / (spec.windup + spec.active + spec.recovery);

    if (p < windupEnd) {
      const t = p / Math.max(0.01, windupEnd);
      chamber = Math.sin(t * Math.PI * 0.5);
      spinFactor = spec.isTurning ? t : 0;
    } else if (p < activeEnd) {
      const t = (p - windupEnd) / Math.max(0.01, activeEnd - windupEnd);
      ext = Math.sin(Math.min(1, t * 1.45) * Math.PI * 0.5);
      chamber = 1;
      spinFactor = spec.isTurning ? 1 : 0;
    } else {
      const t = (p - activeEnd) / Math.max(0.01, 1 - activeEnd);
      ext = Math.max(0, 1 - t * 1.25);
      chamber = Math.max(0, 1 - t);
      spinFactor = spec.isTurning ? Math.max(0, 1 - t) : 0;
    }
  }

  // Olympic bounce rhythm
  const bounce =
    fighter.knockdown > 0
      ? 0
      : fighter.techniqueId
        ? 0.02
        : Math.abs(Math.sin(fighter.bouncePhase)) * 0.055;

  // Ground shadow
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
  ctx.beginPath();
  ctx.ellipse(
    footPt.px,
    footPt.py + 3,
    unit * (fighter.knockdown > 0 ? 0.62 : 0.36),
    unit * 0.11,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Subtle corner floor ring underneath fighter
  ctx.strokeStyle = isChung ? 'rgba(59, 130, 246, 0.32)' : 'rgba(239, 68, 68, 0.32)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(footPt.px, footPt.py + 3, unit * 0.42, unit * 0.13, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Helper to transform local meter coords (lx forward, ly upward) to screen pixels
  const pt = (lx: number, ly: number): Vec2 => ({
    x: footPt.px + lx * dir * unit,
    y: footPt.py - ly * unit,
  });

  // Compute skeleton joints in local space (meters, origin at mat center between feet)
  let hip: Vec2 = { x: 0, y: 0.88 + bounce };
  let torsoLean = 0.08;
  let head: Vec2 = { x: 0.06, y: 1.58 + bounce };
  let backFoot: Vec2 = { x: -0.26, y: 0.02 };
  let backKnee: Vec2 = { x: -0.14, y: 0.46 + bounce * 0.5 };
  let leadFoot: Vec2 = { x: 0.28, y: 0.02 };
  let leadKnee: Vec2 = { x: 0.22, y: 0.48 + bounce * 0.5 };

  let backElbow: Vec2 = { x: -0.14, y: 1.12 + bounce };
  let backHand: Vec2 = { x: 0.12, y: 1.32 + bounce };
  let leadElbow: Vec2 = { x: 0.16, y: 1.06 + bounce };
  let leadHand: Vec2 = { x: 0.32, y: 1.18 + bounce };

  let kickTrailPoints: Vec2[] | null = null;
  let kickTrailColor = gearHighlight;

  // Guard poses
  if (fighter.guard === 'high') {
    torsoLean = -0.05;
    leadElbow = { x: 0.22, y: 1.24 + bounce };
    leadHand = { x: 0.26, y: 1.56 + bounce };
    backElbow = { x: 0.12, y: 1.26 + bounce };
    backHand = { x: 0.18, y: 1.58 + bounce };
  } else if (fighter.guard === 'body') {
    torsoLean = 0.02;
    leadElbow = { x: 0.22, y: 0.98 + bounce };
    leadHand = { x: 0.28, y: 1.24 + bounce };
    backElbow = { x: 0.06, y: 1.02 + bounce };
    backHand = { x: 0.2, y: 1.32 + bounce };
  }

  // Hitstun recoil
  if (fighter.hitstun > 0 && fighter.knockdown <= 0) {
    const recoil = Math.min(1, fighter.hitstun * 4);
    hip.x -= 0.14 * recoil;
    torsoLean = -0.26 * recoil;
    leadHand = { x: 0.15 - 0.1 * recoil, y: 1.34 };
    backHand = { x: -0.25 * recoil, y: 1.25 };
  }

  // Knockdown pose
  if (fighter.knockdown > 0) {
    hip = { x: -0.15, y: 0.22 };
    torsoLean = -1.05;
    backFoot = { x: 0.38, y: 0.08 };
    backKnee = { x: 0.12, y: 0.24 };
    leadFoot = { x: 0.45, y: 0.04 };
    leadKnee = { x: 0.22, y: 0.18 };
    leadElbow = { x: -0.35, y: 0.25 };
    leadHand = { x: -0.5, y: 0.06 };
    backElbow = { x: -0.2, y: 0.38 };
    backHand = { x: 0.05, y: 0.44 };
  }
  // Technique Kinematics
  else if (fighter.techniqueId) {
    const tId = fighter.techniqueId;
    const spec = KYORUGI_TECHNIQUES[tId];
    kickTrailColor = spec.accentColor;

    if (tId === 'punch') {
      // Momtong Jireugi: sharp forward step + straight body punch
      hip.x += 0.16 * ext;
      torsoLean = 0.22 * ext;
      leadFoot.x = 0.34 + 0.14 * ext;
      backFoot.x = -0.24 + 0.08 * ext;
      // Rear fist explodes straight forward at Hogu height
      backElbow = { x: 0.14 + 0.28 * ext, y: 1.18 };
      backHand = { x: 0.22 + 0.72 * ext, y: 1.18 };
      // Lead arm pulls back cleanly to rib chamber
      leadElbow = { x: -0.16 * ext + 0.08, y: 1.04 };
      leadHand = { x: -0.02, y: 1.12 };
      if (ext > 0.25) {
        kickTrailPoints = [
          { x: 0.2, y: 1.18 },
          { x: 0.22 + 0.78 * ext, y: 1.18 },
        ];
      }
    } else if (tId === 'cut-kick') {
      // Yeop-chagi / Cut-kick: lead knee high chamber -> piston horizontal push kick
      hip.x += 0.08 * ext;
      hip.y = 0.92;
      torsoLean = -0.28 * chamber - 0.12 * ext;
      backFoot = { x: -0.22, y: 0.02 };
      backKnee = { x: -0.16, y: 0.48 };
      leadKnee = { x: 0.26 + 0.22 * ext, y: 1.06 + 0.06 * chamber };
      leadFoot = { x: 0.32 + 0.92 * ext, y: 0.96 + 0.18 * ext };
      leadElbow = { x: -0.08, y: 1.14 };
      leadHand = { x: 0.14, y: 1.24 };
      backElbow = { x: -0.22, y: 1.12 };
      backHand = { x: -0.04, y: 1.32 };
      if (ext > 0.25) {
        kickTrailPoints = [
          { x: 0.3, y: 1.08 },
          { x: 0.32 + 0.98 * ext, y: 1.14 },
        ];
      }
    } else if (tId === 'body-kick') {
      // Dollyeo-chagi: rear leg hip turnover whip across Hogu height
      hip.x += 0.14 * ext;
      hip.y = 0.94;
      torsoLean = -0.22 * ext;
      leadFoot = { x: 0.02, y: 0.02 };
      leadKnee = { x: 0.0, y: 0.48 };
      backKnee = { x: 0.26 * chamber + 0.22 * ext, y: 1.04 + 0.08 * ext };
      backFoot = { x: 0.16 * chamber + 1.04 * ext, y: 0.84 + 0.32 * ext };
      leadElbow = { x: -0.14, y: 1.15 };
      leadHand = { x: 0.08, y: 1.34 };
      backElbow = { x: 0.04, y: 1.04 };
      backHand = { x: 0.2, y: 1.2 };
      if (ext > 0.2) {
        kickTrailPoints = [
          { x: 0.38, y: 0.65 },
          { x: 0.95 * ext + 0.24, y: 0.92 },
          { x: 1.12 * ext + 0.18, y: 1.18 },
        ];
      }
    } else if (tId === 'head-kick') {
      // Naeryeo / Olgul High Head Kick: steep high arc toward opponent's headgear
      hip.x += 0.12 * ext;
      hip.y = 0.94;
      torsoLean = -0.34 * ext;
      leadFoot = { x: -0.02, y: 0.02 };
      leadKnee = { x: -0.02, y: 0.48 };
      backKnee = { x: 0.22 + 0.24 * ext, y: 1.16 + 0.16 * ext };
      backFoot = { x: 0.18 + 0.98 * ext, y: 1.15 + 0.56 * ext };
      leadElbow = { x: -0.18, y: 1.14 };
      leadHand = { x: 0.05, y: 1.28 };
      backElbow = { x: -0.05, y: 1.04 };
      backHand = { x: 0.16, y: 1.18 };
      if (ext > 0.18) {
        kickTrailPoints = [
          { x: 0.45, y: 1.72 },
          { x: 0.92 * ext + 0.24, y: 1.74 },
          { x: 1.08 * ext + 0.18, y: 1.56 },
        ];
      }
    } else if (tId === 'turn-body-kick') {
      // Dwit-chagi: 180° spinning back kick thrust straight into Hogu
      hip.x += 0.12 * ext;
      hip.y = 0.93;
      torsoLean = -0.36 * ext - 0.12 * spinFactor;
      leadFoot = { x: -0.05, y: 0.02 };
      leadKnee = { x: -0.04, y: 0.47 };
      backKnee = { x: 0.18 + 0.34 * ext, y: 0.98 + 0.08 * ext };
      backFoot = { x: 0.1 + 1.12 * ext, y: 0.94 + 0.22 * ext };
      leadElbow = { x: -0.22, y: 1.16 };
      leadHand = { x: -0.05, y: 1.32 };
      backElbow = { x: 0.05, y: 1.05 };
      backHand = { x: -0.1, y: 1.2 };
      if (ext > 0.15 || spinFactor > 0.3) {
        kickTrailPoints = [
          { x: -0.22, y: 1.02 },
          { x: 0.55 * ext + 0.15, y: 1.08 },
          { x: 1.16 * ext + 0.12, y: 1.16 },
        ];
      }
    } else if (tId === 'turn-head-kick') {
      // Dwi-huryeo-chagi: 360° high spinning hook kick across headgear!
      hip.x += 0.16 * ext;
      hip.y = 0.98;
      torsoLean = -0.4 * ext - 0.1 * spinFactor;
      leadFoot = { x: -0.04, y: 0.04 + 0.06 * ext };
      leadKnee = { x: -0.04, y: 0.48 + 0.05 * ext };
      backKnee = { x: 0.2 + 0.32 * ext, y: 1.22 + 0.16 * ext };
      backFoot = { x: 0.14 + 1.06 * ext, y: 1.32 + 0.42 * ext };
      leadElbow = { x: -0.24, y: 1.18 };
      leadHand = { x: -0.06, y: 1.34 };
      backElbow = { x: 0.02, y: 1.1 };
      backHand = { x: 0.18, y: 1.24 };
      if (ext > 0.12 || spinFactor > 0.25) {
        kickTrailPoints = [
          { x: -0.18, y: 1.48 },
          { x: 0.6 * ext + 0.22, y: 1.78 },
          { x: 1.14 * ext + 0.16, y: 1.68 },
          { x: 0.72 * ext + 0.12, y: 1.42 },
        ];
      }
    }
  }

  // Derive shoulder & head from hip + torsoLean
  const shoulder: Vec2 = {
    x: hip.x + Math.sin(torsoLean) * 0.54,
    y: hip.y + Math.cos(torsoLean) * 0.54,
  };
  head = {
    x: shoulder.x + Math.sin(torsoLean * 0.85) * 0.21,
    y: shoulder.y + Math.cos(torsoLean * 0.85) * 0.21,
  };

  // Helper to draw tapered Dobok limb segment
  const drawDobokLimb = (
    a: Vec2,
    b: Vec2,
    widthStart: number,
    widthEnd: number,
    fill: string,
    stroke = 'rgba(15, 23, 42, 0.32)'
  ) => {
    const p1 = pt(a.x, a.y);
    const p2 = pt(b.x, b.y);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const w1 = widthStart * unit;
    const w2 = widthEnd * unit;

    ctx.beginPath();
    ctx.moveTo(p1.x + nx * w1, p1.y + ny * w1);
    ctx.lineTo(p2.x + nx * w2, p2.y + ny * w2);
    ctx.lineTo(p2.x - nx * w2, p2.y - ny * w2);
    ctx.lineTo(p1.x - nx * w1, p1.y - ny * w1);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  };

  // Draw kinetic kick/punch arc trail behind limb
  if (kickTrailPoints && kickTrailPoints.length >= 2) {
    ctx.save();
    ctx.strokeStyle = kickTrailColor;
    ctx.lineWidth = unit * (fighter.techniqueId?.startsWith('turn') ? 0.16 : 0.1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.42 + ext * 0.4;
    ctx.shadowColor = kickTrailColor;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    kickTrailPoints.forEach((kp, idx) => {
      const sp = pt(kp.x, kp.y);
      if (idx === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Spinning golden vortex halo for 4pt/5pt turning kicks
  if (spinFactor > 0.25) {
    const cPt = pt(hip.x, hip.y + 0.26);
    ctx.save();
    ctx.strokeStyle =
      fighter.techniqueId === 'turn-head-kick'
        ? 'rgba(244, 63, 94, 0.72)'
        : 'rgba(245, 158, 11, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(cPt.x, cPt.y, unit * 0.46, unit * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // === 1. BACK ARM ===
  drawDobokLimb(shoulder, backElbow, 0.095, 0.08, '#CBD5E1');
  drawDobokLimb(backElbow, backHand, 0.075, 0.055, '#E2E8F0');
  // Back hand / glove
  const bHandPt = pt(backHand.x, backHand.y);
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(bHandPt.x, bHandPt.y, unit * 0.058, 0, Math.PI * 2);
  ctx.fill();

  // === 2. BACK LEG ===
  drawDobokLimb(hip, backKnee, 0.135, 0.105, '#D8E0EB');
  drawDobokLimb(backKnee, backFoot, 0.105, 0.075, '#E2E8F0');
  // Electronic PSS e-sock on foot
  const bFootPt = pt(backFoot.x, backFoot.y);
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(bFootPt.x + dir * unit * 0.04, bFootPt.y, unit * 0.095, unit * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.arc(bFootPt.x + dir * unit * 0.05, bFootPt.y - unit * 0.01, unit * 0.025, 0, Math.PI * 2);
  ctx.fill();

  // === 3. LEAD LEG ===
  drawDobokLimb(hip, leadKnee, 0.145, 0.11, '#F1F5F9');
  drawDobokLimb(leadKnee, leadFoot, 0.11, 0.078, '#FFFFFF');
  // Shin guard & e-sock
  const lFootPt = pt(leadFoot.x, leadFoot.y);
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(lFootPt.x + dir * unit * 0.045, lFootPt.y, unit * 0.1, unit * 0.048, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.arc(lFootPt.x + dir * unit * 0.05, lFootPt.y - unit * 0.01, unit * 0.028, 0, Math.PI * 2);
  ctx.fill();

  // === 4. TORSO DOBOK + OLYMPIC PSS HOGU (CHEST PROTECTOR) ===
  const hipPt = pt(hip.x, hip.y);
  const shPt = pt(shoulder.x, shoulder.y);
  const bodyAngle = Math.atan2(shPt.y - hipPt.y, shPt.x - hipPt.x);

  ctx.save();
  ctx.translate((hipPt.x + shPt.x) * 0.5, (hipPt.y + shPt.y) * 0.5);
  ctx.rotate(bodyAngle + Math.PI * 0.5);

  // White Dobok base torso
  const torsoW = unit * 0.34;
  const torsoH = unit * 0.56;
  ctx.fillStyle = '#F8FAFC';
  roundRect(ctx, -torsoW * 0.5, -torsoH * 0.5, torsoW, torsoH, unit * 0.08);
  ctx.fill();

  // Colored Electronic PSS Hogu Armor
  const hoguFlash = fighter.hitFlashTimer > 0 && fighter.hitFlashZone === 'body';
  const hoguW = unit * 0.37;
  const hoguH = unit * 0.44;
  const hoguGrad = ctx.createLinearGradient(-hoguW * 0.5, -hoguH * 0.5, hoguW * 0.5, hoguH * 0.5);
  if (hoguFlash) {
    hoguGrad.addColorStop(0, '#FEF08A');
    hoguGrad.addColorStop(0.5, '#FFFFFF');
    hoguGrad.addColorStop(1, gearHighlight);
  } else {
    hoguGrad.addColorStop(0, gearHighlight);
    hoguGrad.addColorStop(0.35, gearPrimary);
    hoguGrad.addColorStop(1, gearDark);
  }

  ctx.fillStyle = hoguGrad;
  if (hoguFlash) {
    ctx.shadowColor = '#FDE047';
    ctx.shadowBlur = 20;
  }
  roundRect(ctx, -hoguW * 0.5, -hoguH * 0.44, hoguW, hoguH, unit * 0.09);
  ctx.fill();
  ctx.shadowBlur = 0;

  // White WT Hogu border trim & electronic sensor grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Subtle electronic sensor target badge on Hogu center
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, unit * 0.085, 0, Math.PI * 2);
  ctx.stroke();

  // Black/Colored Taekwondo Belt + Flowing Tails
  ctx.fillStyle = fighter.beltColor;
  roundRect(ctx, -torsoW * 0.55, torsoH * 0.34, torsoW * 1.1, unit * 0.075, 2);
  ctx.fill();
  // Animated belt tails
  const tailSway = Math.sin(fighter.bouncePhase * 1.2) * unit * 0.05;
  ctx.strokeStyle = fighter.beltColor;
  ctx.lineWidth = unit * 0.052;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(dir * unit * 0.04, torsoH * 0.4);
  ctx.lineTo(dir * unit * 0.1 + tailSway, torsoH * 0.68);
  ctx.moveTo(-dir * unit * 0.02, torsoH * 0.4);
  ctx.lineTo(-dir * unit * 0.07 + tailSway * 0.6, torsoH * 0.64);
  ctx.stroke();

  ctx.restore();

  // === 5. HEAD + ELECTRONIC PSS HEADGEAR ===
  const headPt = pt(head.x, head.y);
  const headR = unit * 0.155;
  const headFlash = fighter.hitFlashTimer > 0 && fighter.hitFlashZone === 'head';

  ctx.save();
  // Face silhouette
  ctx.fillStyle = '#F1C6A4';
  ctx.beginPath();
  ctx.arc(headPt.x + dir * headR * 0.18, headPt.y + headR * 0.06, headR * 0.82, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted Olympic PSS Headgear (covers crown, back, ear, cheek)
  ctx.fillStyle = headFlash ? '#FEF08A' : gearPrimary;
  if (headFlash) {
    ctx.shadowColor = '#FDE047';
    ctx.shadowBlur = 22;
  }
  ctx.beginPath();
  ctx.arc(headPt.x, headPt.y, headR * 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Open face cutout on front of headgear
  ctx.fillStyle = '#F1C6A4';
  ctx.beginPath();
  ctx.ellipse(
    headPt.x + dir * headR * 0.48,
    headPt.y + headR * 0.12,
    headR * 0.44,
    headR * 0.56,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Headgear brow ridge & ear guard highlight
  ctx.strokeStyle = headFlash ? '#FFFFFF' : gearHighlight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(headPt.x, headPt.y, headR * 0.98, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();

  // Ear sensor cup
  ctx.fillStyle = gearDark;
  ctx.beginPath();
  ctx.arc(headPt.x - dir * headR * 0.15, headPt.y + headR * 0.12, headR * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // === 6. LEAD ARM ===
  drawDobokLimb(shoulder, leadElbow, 0.1, 0.082, '#F8FAFC');
  drawDobokLimb(leadElbow, leadHand, 0.078, 0.058, '#FFFFFF');
  const lHandPt = pt(leadHand.x, leadHand.y);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = gearPrimary;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(lHandPt.x, lHandPt.y, unit * 0.062, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Guard Shield Visual Aura when blocking
  if (fighter.guard !== 'none') {
    const shieldPt = pt(0.32, fighter.guard === 'high' ? 1.46 : 1.14);
    ctx.save();
    ctx.strokeStyle = gearGlow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(
      shieldPt.x,
      shieldPt.y,
      unit * 0.24,
      dir === 1 ? -Math.PI * 0.42 : Math.PI * 0.58,
      dir === 1 ? Math.PI * 0.42 : Math.PI * 1.42
    );
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draws active combat VFX (PSS sensor rings, sparks, kinetic arcs, dust puffs, floating score badges).
 */
export function drawCombatVfx(
  ctx: CanvasRenderingContext2D,
  proj: ArenaProjection,
  vfxList: CombatVfx[]
) {
  for (const fx of vfxList) {
    const t = Math.min(1, fx.age / Math.max(0.01, fx.maxAge));
    const alpha = 1 - t;
    const p = projectPoint(proj, fx.x, fx.z, fx.yOffset);

    ctx.save();
    if (fx.kind === 'pss-ring') {
      const radius = (18 + t * 62) * (fx.scale ?? 1);
      ctx.globalAlpha = alpha * 0.92;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = Math.max(1.5, 5 * (1 - t));
      ctx.shadowColor = fx.color;
      ctx.shadowBlur = 18;
      // Hexagonal Olympic electronic sensor ring
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + t * 0.4;
        const hx = p.px + Math.cos(a) * radius;
        const hy = p.py + Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();

      // Inner flash circle
      ctx.beginPath();
      ctx.arc(p.px, p.py, radius * 0.65, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (fx.kind === 'spark') {
      ctx.globalAlpha = alpha;
      const count = 8;
      const maxR = (16 + t * 44) * (fx.scale ?? 1);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 2.4 * (1 - t * 0.6);
      ctx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (fx.angle ?? 0);
        const r0 = maxR * 0.35;
        const r1 = maxR;
        ctx.beginPath();
        ctx.moveTo(p.px + Math.cos(angle) * r0, p.py + Math.sin(angle) * r0);
        ctx.lineTo(p.px + Math.cos(angle) * r1, p.py + Math.sin(angle) * r1);
        ctx.stroke();
      }
    } else if (fx.kind === 'dust') {
      ctx.globalAlpha = alpha * 0.45;
      ctx.fillStyle = fx.color;
      ctx.beginPath();
      ctx.ellipse(p.px, p.py, 10 + t * 24, 4 + t * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.kind === 'popup' && fx.text) {
      const floatY = p.py - t * 52;
      const popScale = t < 0.16 ? 0.7 + (t / 0.16) * 0.42 : 1.05 - t * 0.08;
      ctx.globalAlpha = t > 0.72 ? (1 - t) / 0.28 : 1;
      ctx.translate(p.px, floatY);
      ctx.scale(popScale, popScale);

      ctx.font = '800 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(5, 8, 17, 0.92)';
      ctx.strokeText(fx.text, 0, 0);
      ctx.fillStyle = fx.color;
      ctx.fillText(fx.text, 0, 0);

      if (fx.subtext) {
        ctx.font = '700 10px "Space Grotesk", sans-serif';
        ctx.strokeText(fx.subtext, 0, 15);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(fx.subtext, 0, 15);
      }
    }
    ctx.restore();
  }
}

/**
 * Draws the dramatic centered Olympic Korean Referee Callout banner (SI-JAK!, KAL-YEO!, GAM-JEOM!).
 */
export function drawRefereeCalloutOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  callout: RefereeCallout | null
) {
  if (!callout || callout.timer <= 0) return;

  const progress = 1 - callout.timer / Math.max(0.01, callout.duration);
  const enterAlpha = Math.min(1, progress * 7);
  const exitAlpha = Math.min(1, callout.timer * 4);
  const alpha = Math.min(enterAlpha, exitAlpha);

  const palette = {
    neutral: { border: '#F0B93A', glow: 'rgba(240, 185, 58, 0.35)', text: '#FDE68A' },
    chung: { border: '#3B82F6', glow: 'rgba(59, 130, 246, 0.45)', text: '#93C5FD' },
    hong: { border: '#EF4444', glow: 'rgba(239, 68, 68, 0.45)', text: '#FCA5A5' },
    penalty: { border: '#F59E0B', glow: 'rgba(245, 158, 11, 0.48)', text: '#FCD34D' },
    gold: { border: '#F0B93A', glow: 'rgba(240, 185, 58, 0.55)', text: '#FEF08A' },
  }[callout.tone];

  ctx.save();
  ctx.globalAlpha = alpha;
  const boxW = Math.min(420, width * 0.72);
  const boxH = 88;
  const cx = width * 0.5;
  const cy = height * 0.28;

  // Translucent obsidian glass pill
  ctx.fillStyle = 'rgba(7, 10, 18, 0.84)';
  ctx.shadowColor = palette.glow;
  ctx.shadowBlur = 24;
  roundRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, 14);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Korean Hangul Title
  ctx.textAlign = 'center';
  ctx.font = '800 28px "Noto Sans KR", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(callout.korean, cx, cy - 4);

  // Romanized + English sublabel
  ctx.font = '800 13px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.text;
  ctx.fillText(`${callout.roman}  ·  ${callout.english}`, cx, cy + 23);
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
