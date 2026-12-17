import React, { useMemo, useState } from 'react';
import type { PoomsaeForm, PoomsaeStep } from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import {
  POOMSAE_UI,
  getFormName,
  getStepTechniqueLabel,
  getYeonmuseonName,
} from './poomsaeCopy';

export type StepResultBadge = 'clean' | 'minor' | 'major';

export interface YeonmuseonMapProps {
  form: PoomsaeForm;
  currentStepIndex: number; // 0-indexed into form.steps
  interactive?: boolean;
  onSelectStep?: (stepIndex: number) => void;
  stepStatuses?: Record<number, StepResultBadge>; // keyed by stepNumber (1-indexed)
  compact?: boolean;
  className?: string;
}

interface PlottedNode {
  index: number;
  step: PoomsaeStep;
  x: number; // SVG 0..240 space
  y: number;
  rawX: number;
  rawY: number;
}

const VIEW_SIZE = 240;
const PAD = 28;

function toSvgCoord(norm: number): number {
  const clamped = Math.max(0, Math.min(100, norm));
  return PAD + (clamped / 100) * (VIEW_SIZE - PAD * 2);
}

export const YeonmuseonMap: React.FC<YeonmuseonMapProps> = ({
  form,
  currentStepIndex,
  interactive = false,
  onSelectStep,
  stepStatuses,
  compact = false,
  className = '',
}) => {
  const { locale, t } = useI18n();
  const ui = POOMSAE_UI[locale];
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const isDenseDanForm = form.steps.length >= 23;

  const nodes: PlottedNode[] = useMemo(() => {
    // Group nodes falling within a 4-unit spatial bucket so dense overlapping
    // High-Dan return tracks (e.g. Pyongwon 一 21m, Sipjin 十 28m, Jitae ㅗ 28m,
    // Chonkwon ㅜ 27m, Hansoo 水 27m, Ilyeo 卍 23m) fan out cleanly for 1-click study.
    const bucketMembers = new Map<string, number[]>();
    const rawCoords = form.steps.map((step, index) => {
      const rawX = toSvgCoord(step.floorX);
      const rawY = toSvgCoord(step.floorY);
      const key = `${Math.round(step.floorX / 4)}_${Math.round(step.floorY / 4)}`;
      const list = bucketMembers.get(key) ?? [];
      list.push(index);
      bucketMembers.set(key, list);
      return { rawX, rawY, key };
    });

    return form.steps.map((step, index) => {
      const { rawX, rawY, key } = rawCoords[index];
      const members = bucketMembers.get(key) ?? [index];
      const slot = members.indexOf(index);
      const totalInBucket = members.length;

      let jitterX = 0;
      let jitterY = 0;
      if (totalInBucket > 1) {
        // Golden-angle compact micro-ring keeps every stacked step individually clickable
        const ringLayer = Math.floor(slot / 6);
        const angle = (slot * 2.39996) % (Math.PI * 2);
        const radius = Math.min(11.5, 4.4 + ringLayer * 3.6 + (totalInBucket > 3 ? 1.2 : 0));
        jitterX = Math.cos(angle) * radius;
        jitterY = Math.sin(angle) * radius;
      }

      return {
        index,
        step,
        rawX,
        rawY,
        x: Math.max(15, Math.min(VIEW_SIZE - 15, rawX + jitterX)),
        y: Math.max(15, Math.min(VIEW_SIZE - 15, rawY + jitterY)),
      };
    });
  }, [form.steps]);

  const fullPathD = useMemo(() => {
    if (nodes.length === 0) return '';
    return nodes
      .map((n, i) => `${i === 0 ? 'M' : 'L'} ${n.rawX.toFixed(1)} ${n.rawY.toFixed(1)}`)
      .join(' ');
  }, [nodes]);

  const completedPathD = useMemo(() => {
    if (nodes.length === 0 || currentStepIndex <= 0) return '';
    const slice = nodes.slice(0, Math.min(currentStepIndex + 1, nodes.length));
    return slice
      .map((n, i) => `${i === 0 ? 'M' : 'L'} ${n.rawX.toFixed(1)} ${n.rawY.toFixed(1)}`)
      .join(' ');
  }, [nodes, currentStepIndex]);

  const activeNode = nodes[Math.max(0, Math.min(currentStepIndex, nodes.length - 1))];
  const hoveredNode = hoveredIdx !== null ? nodes[hoveredIdx] : null;
  const inspectedNode = hoveredNode ?? activeNode;

  return (
    <div
      className={`hud-card rounded-2xl p-3.5 flex flex-col gap-2.5 border border-white/10 ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#F0B93A]/15 border border-[#F0B93A]/35 text-[#F0B93A] font-korean text-sm font-bold shrink-0">
            {form.yeonmuseonGlyph}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F0B93A] leading-tight">
                {t('poomsae.yeonmuseon')}
              </span>
              <KoreanTerm hangul="연무선" size="xs" variant="inline" />
            </div>
            <div className="text-xs text-[#A9B2C3] truncate">
              {getYeonmuseonName(form, locale)}
            </div>
          </div>
        </div>
        <span className="font-score text-[11px] px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[#F5F2EB] shrink-0">
          {Math.min(currentStepIndex + 1, form.steps.length)}/{form.steps.length}
        </span>
      </div>

      {/* SVG Floor Diagram */}
      <div className={`relative w-full ${compact ? 'aspect-square max-h-[210px]' : 'aspect-square'} mx-auto`}>
        <svg
          viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
          className="w-full h-full rounded-xl bg-[#090D16] border border-white/10 overflow-visible"
          role="img"
          aria-label={`${getFormName(form, locale)} ${t('poomsae.yeonmuseon')}`}
        >
          <defs>
            <linearGradient id={`ym-progress-${form.id}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1E6BFF" />
              <stop offset="60%" stopColor="#4C8DFF" />
              <stop offset="100%" stopColor="#F0B93A" />
            </linearGradient>
            <filter id={`ym-glow-${form.id}`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id={`ym-floor-${form.id}`} cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#152036" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#090C12" stopOpacity="0.95" />
            </radialGradient>
          </defs>

          <rect
            x="2"
            y="2"
            width={VIEW_SIZE - 4}
            height={VIEW_SIZE - 4}
            rx="12"
            fill={`url(#ym-floor-${form.id})`}
          />

          {[48, 84, 120, 156, 192].map((pos) => (
            <g key={pos} stroke="rgba(245, 242, 235, 0.045)" strokeWidth="0.8">
              <line x1={pos} y1={14} x2={pos} y2={VIEW_SIZE - 14} />
              <line x1={14} y1={pos} x2={VIEW_SIZE - 14} y2={pos} />
            </g>
          ))}

          <g
            fill="rgba(245, 242, 235, 0.36)"
            fontSize="8.5"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            textAnchor="middle"
          >
            <text x={VIEW_SIZE / 2} y="12" fill="rgba(240, 185, 58, 0.78)">
              {ui.ymFront}
            </text>
            <text x={VIEW_SIZE / 2} y={VIEW_SIZE - 5}>
              S
            </text>
            <text x="10" y={VIEW_SIZE / 2 + 3}>
              W
            </text>
            <text x={VIEW_SIZE - 10} y={VIEW_SIZE / 2 + 3}>
              E
            </text>
          </g>

          <text
            x={VIEW_SIZE / 2}
            y={VIEW_SIZE / 2 + 18}
            textAnchor="middle"
            fontSize="82"
            fontFamily="Noto Sans KR, serif"
            fontWeight="700"
            fill="rgba(240, 185, 58, 0.055)"
            pointerEvents="none"
          >
            {form.yeonmuseonGlyph}
          </text>

          {fullPathD && (
            <path
              d={fullPathD}
              fill="none"
              stroke="rgba(169, 178, 195, 0.24)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="4 4"
            />
          )}

          {completedPathD && (
            <path
              d={completedPathD}
              fill="none"
              stroke={`url(#ym-progress-${form.id})`}
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={`url(#ym-glow-${form.id})`}
            />
          )}

          {nodes[0] && (
            <g transform={`translate(${nodes[0].rawX}, ${nodes[0].rawY})`}>
              <circle
                r="8.5"
                fill="none"
                stroke="rgba(30, 107, 255, 0.45)"
                strokeWidth="1.1"
                strokeDasharray="2 2"
              />
            </g>
          )}

          {nodes.map((node) => {
            const isCurrent = node.index === currentStepIndex;
            const isCompleted = node.index < currentStepIndex;
            const isKihap = node.step.isKihap;
            const status = stepStatuses?.[node.step.stepNumber];

            let fill = '#1E293B';
            let stroke = 'rgba(245, 242, 235, 0.35)';
            if (status === 'clean') {
              fill = '#22C58B';
              stroke = '#A7F3D0';
            } else if (status === 'minor') {
              fill = '#F0B93A';
              stroke = '#FEF08A';
            } else if (status === 'major') {
              fill = '#E63946';
              stroke = '#FCA5A5';
            } else if (isCurrent) {
              fill = '#F0B93A';
              stroke = '#FFFFFF';
            } else if (isKihap) {
              fill = isCompleted ? '#F0B93A' : '#7C2D12';
              stroke = '#F0B93A';
            } else if (isCompleted) {
              fill = '#1E6BFF';
              stroke = '#93C5FD';
            }

            return (
              <g
                key={node.step.stepNumber}
                transform={`translate(${node.x}, ${node.y})`}
                className={interactive ? 'cursor-pointer' : undefined}
                onClick={() => {
                  if (interactive && onSelectStep) {
                    onSelectStep(node.index);
                  }
                }}
                onMouseEnter={() => setHoveredIdx(node.index)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {interactive && <circle r="10.5" fill="transparent" />}

                {isKihap && (
                  <polygon
                    points="0,-9 2.3,-2.8 8.8,-2.8 3.6,1.2 5.4,7.5 0,3.8 -5.4,7.5 -3.6,1.2 -8.8,-2.8 -2.3,-2.8"
                    fill="rgba(240, 185, 58, 0.28)"
                    stroke="#F0B93A"
                    strokeWidth="1"
                  />
                )}

                <circle
                  r={isCurrent ? 5.2 : isKihap ? 4.1 : isDenseDanForm ? 2.9 : 3.4}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isCurrent ? 1.8 : 1.05}
                />
              </g>
            );
          })}

          {activeNode && (
            <g transform={`translate(${activeNode.x}, ${activeNode.y})`} pointerEvents="none">
              <circle
                r="11"
                fill="rgba(240, 185, 58, 0.14)"
                stroke="#F0B93A"
                strokeWidth="1.2"
                className="animate-pulse"
              />
              <g transform={`rotate(${activeNode.step.directionDeg})`}>
                <polygon
                  points="0,-16 4.4,-8.5 0,-10.4 -4.4,-8.5"
                  fill="#F0B93A"
                  stroke="#090C12"
                  strokeWidth="0.7"
                />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* Footer Micro-Readout */}
      {inspectedNode && (
        <div className="flex items-center justify-between gap-2 text-[11px] bg-white/[0.03] rounded-lg px-2.5 py-1.5 border border-white/5">
          <div className="truncate text-[#F5F2EB] flex items-center gap-1.5 min-w-0">
            <span className="font-score text-[#F0B93A] font-bold shrink-0">
              #{inspectedNode.step.stepNumber}
            </span>
            <span className="text-[#A9B2C3] truncate">
              {getStepTechniqueLabel(inspectedNode.step, locale)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {inspectedNode.step.isKihap && (
              <KoreanTerm hangul="기합" size="xs" variant="pill" />
            )}
            <span className="font-score text-[10px] text-[#A9B2C3]">
              {inspectedNode.step.directionDeg}°
            </span>
          </div>
        </div>
      )}

      {interactive && (
        <div className="text-[10px] text-[#A9B2C3]/80 text-center">
          {ui.ymClickHint}
        </div>
      )}
    </div>
  );
};

export default YeonmuseonMap;
