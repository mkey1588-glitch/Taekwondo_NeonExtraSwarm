import { useEffect, useRef } from 'react';
import type {
  CombatVfx,
  FighterState,
  RefereeCallout,
} from '../../engine/combat/combatTypes';
import { classifyDistanceZone, DISTANCE_ZONE_META } from '../../engine/combat/techniques';
import {
  computeOctagonDistance,
  createArenaProjection,
  drawCombatVfx,
  drawOlympicArena,
  drawOlympicFighter,
  drawRefereeCalloutOverlay,
  fighterStateToRenderable,
} from './fighterRenderer';

export interface OctagonCanvasProps {
  /** Ref pointing to latest mutable 60fps simulation visual snapshot to avoid React render thrash */
  renderStateRef: React.MutableRefObject<{
    simTime: number;
    chung: FighterState;
    hong: FighterState;
    vfx: CombatVfx[];
    refereeCallout: RefereeCallout | null;
    screenShake: number;
    trainingMode: boolean;
  }>;
  /** Optional height class override */
  className?: string;
}

export function OctagonCanvas({ renderStateRef, className }: OctagonCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let rafId = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(260, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const render = () => {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = canvas.width / dpr;
        const height = canvas.height / dpr;

        ctx.save();
        ctx.scale(dpr, dpr);

        const state = renderStateRef.current;
        const { chung, hong, vfx, refereeCallout, screenShake, simTime, trainingMode } = state;

        // Micro screen shake on heavy Olympic PSS impacts
        if (screenShake > 0.05) {
          const sx = (Math.random() - 0.5) * screenShake * 10;
          const sy = (Math.random() - 0.5) * screenShake * 7;
          ctx.translate(sx, sy);
        }

        const proj = createArenaProjection(width, height);
        const chungDist = computeOctagonDistance(chung.x, chung.z);
        const hongDist = computeOctagonDistance(hong.x, hong.z);
        const fighterGap = Math.hypot(hong.x - chung.x, hong.z - chung.z);
        const zone = classifyDistanceZone(fighterGap);
        const zoneMeta = DISTANCE_ZONE_META[zone];

        drawOlympicArena(ctx, proj, {
          simTime,
          chungBoundaryDist: chungDist,
          hongBoundaryDist: hongDist,
          chungX: chung.x,
          hongX: hong.x,
          trainingGuide: {
            enabled: trainingMode,
            distance: fighterGap,
            zoneColor: zoneMeta.color,
            zoneLabel: zoneMeta.label,
          },
        });

        // Painter's algorithm: draw farther fighter (smaller z) first
        const fighters = [
          fighterStateToRenderable(chung),
          fighterStateToRenderable(hong),
        ].sort((a, b) => a.z - b.z);

        for (const f of fighters) {
          drawOlympicFighter(ctx, proj, f);
        }

        drawCombatVfx(ctx, proj, vfx);
        drawRefereeCalloutOverlay(ctx, width, height, refereeCallout);

        ctx.restore();
      }
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [renderStateRef]);

  return (
    <div
      ref={containerRef}
      className={
        className ??
        'relative w-full h-[380px] sm:h-[430px] lg:h-[470px] overflow-hidden rounded-2xl border border-white/10 bg-[#050811] shadow-2xl'
      }
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full select-none"
        aria-label="Olympic Taekwondo 8m x 8m Octagonal Sparring Arena"
      />
    </div>
  );
}
