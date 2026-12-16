import React, { useId } from 'react';
import type { TechniqueCategory, TargetZone } from '../../types/taekwondo';
import { useI18n } from '../../i18n';

export interface TechniqueDiagramProps {
  id: string;
  category: TechniqueCategory;
  targetZone: TargetZone;
  romanization?: string;
  kyorugiPoints?: 1 | 2 | 3 | 4 | 5;
  size?: 'card' | 'dossier';
  className?: string;
}

const ZONE_META: Record<
  TargetZone,
  { label: string; zh: string; ko: string; y: number; color: string }
> = {
  high: { label: 'OLGUL · HIGH', zh: '上段 · 얼굴', ko: '상단 · 얼굴', y: 38, color: '#E63946' },
  middle: { label: 'MOMTONG · MID', zh: '中段 · 몸통', ko: '중단 · 몸통', y: 82, color: '#1E6BFF' },
  low: { label: 'ARAE · LOW', zh: '下段 · 아래', ko: '하단 · 아래', y: 126, color: '#F0B93A' },
  neutral: { label: 'BASE · STANCE', zh: '步型 · 서기', ko: '기본 · 서기', y: 130, color: '#22C58B' },
};

function getStanceSpec(id: string) {
  const key = id.toLowerCase();
  if (key.includes('ap-kubi')) {
    return {
      code: 'AP-KUBI',
      weight: '60% FRONT / 40% REAR',
      lengthLabel: '4.5 FOOT LENGTHS',
      angleLabel: '30°',
      front: { x: 118, y: 52, rot: 0, lifted: false, label: 'LEAD', labelSide: 'left' as const },
      rear: { x: 162, y: 118, rot: 30, lifted: false, label: 'REAR', labelSide: 'right' as const },
      cog: { x: 134, y: 80 },
    };
  }
  if (key.includes('dwit-kubi')) {
    return {
      code: 'DWIT-KUBI',
      weight: '30% FRONT / 70% REAR',
      lengthLabel: '3.0 FOOT LENGTHS · L-AXIS',
      angleLabel: '90°',
      front: { x: 140, y: 52, rot: 0, lifted: false, label: 'LEAD', labelSide: 'left' as const },
      rear: { x: 140, y: 120, rot: 90, lifted: false, label: 'REAR', labelSide: 'left' as const },
      cog: { x: 140, y: 102 },
    };
  }
  if (key.includes('juchum')) {
    return {
      code: 'JUCHUM',
      weight: '50% LEFT / 50% RIGHT',
      lengthLabel: '2× SHOULDER WIDTH',
      angleLabel: '0° // 0°',
      front: { x: 86, y: 92, rot: 0, lifted: false, label: 'LEFT', labelSide: 'left' as const },
      rear: { x: 194, y: 92, rot: 0, lifted: false, label: 'RIGHT', labelSide: 'right' as const },
      cog: { x: 140, y: 92 },
    };
  }
  if (key.includes('beom')) {
    return {
      code: 'BEOM-SEOGI',
      weight: '10% FRONT / 90% REAR',
      lengthLabel: '1.5 LENGTHS · BALL ONLY',
      angleLabel: '30°',
      front: { x: 136, y: 66, rot: 0, lifted: true, label: 'BALL', labelSide: 'left' as const },
      rear: { x: 144, y: 116, rot: 30, lifted: false, label: 'REAR', labelSide: 'right' as const },
      cog: { x: 142, y: 108 },
    };
  }
  if (key.includes('hakdari')) {
    return {
      code: 'HAKDARI',
      weight: '100% BASE / 0% RAISED',
      lengthLabel: 'SINGLE-LEG CRANE',
      angleLabel: '0°',
      front: { x: 120, y: 84, rot: 0, lifted: true, label: 'RAISED', labelSide: 'left' as const },
      rear: { x: 152, y: 96, rot: 0, lifted: false, label: 'BASE', labelSide: 'right' as const },
      cog: { x: 152, y: 96 },
    };
  }
  if (key.includes('kkoa')) {
    return {
      code: 'KKOA-SEOGI',
      weight: '80% LEAD / 20% CROSS',
      lengthLabel: 'CROSSED PIVOT',
      angleLabel: '45°',
      front: { x: 134, y: 78, rot: -12, lifted: false, label: 'LEAD', labelSide: 'left' as const },
      rear: { x: 156, y: 108, rot: 35, lifted: true, label: 'CROSS', labelSide: 'right' as const },
      cog: { x: 140, y: 88 },
    };
  }
  if (key.includes('moa') || key.includes('charyeot')) {
    return {
      code: key.includes('charyeot') ? 'CHARYEOT' : 'MOA-SEOGI',
      weight: '50% LEFT / 50% RIGHT',
      lengthLabel: 'HEELS JOINED',
      angleLabel: key.includes('charyeot') ? '45°' : '0°',
      front: { x: 126, y: 92, rot: key.includes('charyeot') ? -22 : 0, lifted: false, label: 'LEFT', labelSide: 'left' as const },
      rear: { x: 154, y: 92, rot: key.includes('charyeot') ? 22 : 0, lifted: false, label: 'RIGHT', labelSide: 'right' as const },
      cog: { x: 140, y: 92 },
    };
  }
  if (key.includes('naranhi') || key.includes('pyeonhi')) {
    return {
      code: 'NARANHI',
      weight: '50% LEFT / 50% RIGHT',
      lengthLabel: '1 FOOT WIDTH APART',
      angleLabel: '0°',
      front: { x: 112, y: 92, rot: 0, lifted: false, label: 'LEFT', labelSide: 'left' as const },
      rear: { x: 168, y: 92, rot: 0, lifted: false, label: 'RIGHT', labelSide: 'right' as const },
      cog: { x: 140, y: 92 },
    };
  }
  // Default: Ap-seogi (walking stance)
  return {
    code: 'AP-SEOGI',
    weight: '50% FRONT / 50% REAR',
    lengthLabel: '1.5 FOOT LENGTHS',
    angleLabel: '30°',
    front: { x: 122, y: 66, rot: 0, lifted: false, label: 'LEAD', labelSide: 'left' as const },
    rear: { x: 158, y: 114, rot: 25, lifted: false, label: 'REAR', labelSide: 'right' as const },
    cog: { x: 140, y: 90 },
  };
}

function FootPrint({
  x,
  y,
  rot,
  lifted,
  accent,
  label,
  labelSide,
}: {
  x: number;
  y: number;
  rot: number;
  lifted: boolean;
  accent: string;
  label: string;
  labelSide: 'left' | 'right';
}) {
  // Keep label unrotated and cleanly outside the footprint / CoG / bottom pills
  const labelOffsetX =
    labelSide === 'left' ? (Math.abs(rot) >= 80 ? -24 : -18) : 19;
  const labelOffsetY = Math.abs(rot) >= 25 && Math.abs(rot) < 80 ? -4 : 3;

  return (
    <g transform={`translate(${x}, ${y})`}>
      <g transform={`rotate(${rot})`}>
        {/* Direction vector arrow */}
        <line
          x1="0"
          y1="-22"
          x2="0"
          y2="-36"
          stroke={accent}
          strokeWidth="1.5"
          strokeDasharray={lifted ? '2 2' : undefined}
        />
        <polygon points="0,-40 -3.5,-34 3.5,-34" fill={accent} />

        {/* Forefoot / ball */}
        <ellipse
          cx="0"
          cy="-8"
          rx="10"
          ry="13"
          fill={lifted ? 'rgba(240, 185, 58, 0.28)' : 'rgba(30, 107, 255, 0.24)'}
          stroke={accent}
          strokeWidth="1.8"
        />
        {/* Heel */}
        <ellipse
          cx="0"
          cy="12"
          rx="7.5"
          ry="9"
          fill={lifted ? 'none' : 'rgba(30, 107, 255, 0.16)'}
          stroke={accent}
          strokeWidth="1.4"
          strokeDasharray={lifted ? '3 2' : undefined}
        />
        {/* Contact pressure dot */}
        <circle
          cx="0"
          cy={lifted ? -8 : 1}
          r="2.6"
          fill={lifted ? '#F0B93A' : '#F5F2EB'}
        />
      </g>

      {/* Unrotated outer callout label */}
      <text
        x={labelOffsetX}
        y={labelOffsetY}
        textAnchor={labelSide === 'left' ? 'end' : 'start'}
        fill="#A9B2C3"
        fontSize="7"
        fontFamily="JetBrains Mono, monospace"
      >
        {label}
      </text>
    </g>
  );
}

function renderSeogiDiagram(id: string, isDossier: boolean) {
  const spec = getStanceSpec(id);
  return (
    <g>
      {/* Compass & centerline axes */}
      <line
        x1="140"
        y1="16"
        x2="140"
        y2="160"
        stroke="rgba(245,242,235,0.14)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />
      <line
        x1="46"
        y1="92"
        x2="234"
        y2="92"
        stroke="rgba(245,242,235,0.1)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />

      {/* Forward direction chevron */}
      <path
        d="M 134 22 L 140 15 L 146 22"
        fill="none"
        stroke="#F0B93A"
        strokeWidth="1.5"
      />
      <text
        x="150"
        y="22"
        fill="#F0B93A"
        fontSize="7"
        fontFamily="JetBrains Mono, monospace"
        letterSpacing="0.8"
      >
        FRONT
      </text>

      {/* Foot span measurement guide */}
      <line
        x1={spec.front.x}
        y1={spec.front.y}
        x2={spec.rear.x}
        y2={spec.rear.y}
        stroke="rgba(240,185,58,0.45)"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />

      {/* Center of Gravity (COG) ring */}
      <circle
        cx={spec.cog.x}
        cy={spec.cog.y}
        r="12"
        fill="rgba(240,185,58,0.12)"
        stroke="#F0B93A"
        strokeWidth="1.2"
      />
      <circle cx={spec.cog.x} cy={spec.cog.y} r="3" fill="#F0B93A" />
      <line
        x1={spec.cog.x - 16}
        y1={spec.cog.y}
        x2={spec.cog.x + 16}
        y2={spec.cog.y}
        stroke="#F0B93A"
        strokeWidth="0.8"
        opacity="0.6"
      />

      {/* Footprints */}
      <FootPrint
        x={spec.front.x}
        y={spec.front.y}
        rot={spec.front.rot}
        lifted={spec.front.lifted}
        accent="#4C8DFF"
        label={spec.front.label}
        labelSide={spec.front.labelSide}
      />
      <FootPrint
        x={spec.rear.x}
        y={spec.rear.y}
        rot={spec.rear.rot}
        lifted={spec.rear.lifted}
        accent="#22C58B"
        label={spec.rear.label}
        labelSide={spec.rear.labelSide}
      />

      {/* Technical callout badges */}
      <g transform="translate(14, 146)">
        <rect
          x="0"
          y="0"
          width="118"
          height="18"
          rx="4"
          fill="rgba(9,12,18,0.8)"
          stroke="rgba(34,197,139,0.4)"
          strokeWidth="0.9"
        />
        <text
          x="6"
          y="12"
          fill="#22C58B"
          fontSize="7.2"
          fontFamily="JetBrains Mono, monospace"
        >
          {spec.weight}
        </text>
      </g>
      <g transform="translate(186, 146)">
        <rect
          x="0"
          y="0"
          width="80"
          height="18"
          rx="4"
          fill="rgba(9,12,18,0.8)"
          stroke="rgba(240,185,58,0.4)"
          strokeWidth="0.9"
        />
        <text
          x="40"
          y="12"
          textAnchor="middle"
          fill="#F0B93A"
          fontSize="7.2"
          fontFamily="JetBrains Mono, monospace"
        >
          ANG {spec.angleLabel}
        </text>
      </g>
      {isDossier && (
        <text
          x="14"
          y="37"
          fill="#A9B2C3"
          fontSize="7.2"
          fontFamily="JetBrains Mono, monospace"
        >
          {spec.lengthLabel}
        </text>
      )}
    </g>
  );
}

function renderMakgiDiagram(id: string, targetZone: TargetZone) {
  const key = id.toLowerCase();
  const isHigh = targetZone === 'high' || key.includes('olgul') || key.includes('keumgang');
  const isLow = targetZone === 'low' || key.includes('arae') || key.includes('otgeoreo');
  const isDouble =
    key.includes('sonnal') ||
    key.includes('santeul') ||
    key.includes('hechyeo') ||
    key.includes('gawi') ||
    key.includes('geodeureo');

  const blockY = isHigh ? 40 : isLow ? 116 : 78;
  const arcPath = isHigh
    ? 'M 104 94 Q 112 52 148 36'
    : isLow
      ? 'M 102 58 Q 134 78 148 118'
      : 'M 94 64 Q 126 60 156 78';

  const deflectPath = isHigh
    ? 'M 212 30 L 154 36 L 178 16'
    : isLow
      ? 'M 218 118 L 156 116 L 186 138'
      : 'M 216 78 L 160 78 L 184 56';

  return (
    <g>
      {/* Target height horizontal band */}
      <rect
        x="16"
        y={blockY - 14}
        width="248"
        height="28"
        rx="4"
        fill={isHigh ? 'rgba(230,57,70,0.08)' : isLow ? 'rgba(240,185,58,0.08)' : 'rgba(30,107,255,0.09)'}
        stroke={isHigh ? 'rgba(230,57,70,0.32)' : isLow ? 'rgba(240,185,58,0.32)' : 'rgba(30,107,255,0.32)'}
        strokeWidth="0.9"
        strokeDasharray="3 3"
      />

      {/* Stylised martial torso & head silhouette */}
      <circle
        cx="96"
        cy="42"
        r="11"
        fill="rgba(245,242,235,0.07)"
        stroke="#A9B2C3"
        strokeWidth="1.4"
      />
      <path
        d="M 78 58 L 114 58 L 110 106 L 82 106 Z"
        fill="rgba(245,242,235,0.06)"
        stroke="#A9B2C3"
        strokeWidth="1.4"
      />
      {/* Belt line */}
      <line x1="81" y1="103" x2="111" y2="103" stroke="#F0B93A" strokeWidth="3" />
      {/* Stance legs */}
      <path
        d="M 88 106 L 74 152 M 104 106 L 122 152"
        stroke="#A9B2C3"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Hikite chamber arm */}
      <path
        d="M 80 64 L 68 88 L 84 95"
        fill="none"
        stroke="#4C8DFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="85" cy="95" r="3.5" fill="#4C8DFF" />

      {/* Active blocking arm */}
      <path
        d={
          isHigh
            ? 'M 110 64 L 126 42 L 152 36'
            : isLow
              ? 'M 110 64 L 130 92 L 150 116'
              : 'M 110 64 L 136 86 L 154 74'
        }
        fill="none"
        stroke="#F5F2EB"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {isDouble && (
        <path
          d={
            isHigh
              ? 'M 80 64 L 64 96 L 78 122'
              : 'M 80 64 L 116 74 L 132 76'
          }
          fill="none"
          stroke="#F0B93A"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="4 2"
        />
      )}

      {/* Chamber-to-block sweep arc */}
      <path
        d={arcPath}
        fill="none"
        stroke="#F0B93A"
        strokeWidth="2"
        strokeDasharray="4 2"
      />
      <circle cx="152" cy={blockY} r="7" fill="rgba(240,185,58,0.2)" stroke="#F0B93A" strokeWidth="1.5" />
      <circle cx="152" cy={blockY} r="2.8" fill="#F0B93A" />

      {/* Incoming attack vector deflected */}
      <path
        d={deflectPath}
        fill="none"
        stroke="#E63946"
        strokeWidth="1.8"
        strokeDasharray="5 3"
      />
      <text
        x="184"
        y={blockY - 18}
        fill="#E63946"
        fontSize="7"
        fontFamily="JetBrains Mono, monospace"
      >
        DEFLECT
      </text>
      <text
        x="18"
        y="158"
        fill="#4C8DFF"
        fontSize="7.2"
        fontFamily="JetBrains Mono, monospace"
      >
        {isDouble ? 'DUAL GUARD / BLADE' : 'FOREARM SNAP ROTATION'}
      </text>
    </g>
  );
}

function renderJireugiDiagram(id: string, targetZone: TargetZone) {
  const key = id.toLowerCase();
  const strikeY = targetZone === 'high' ? 46 : targetZone === 'low' ? 114 : 74;
  const isUpper = key.includes('teok') || key.includes('jechin') || key.includes('chi-jireugi');
  const isDouble = key.includes('dubeon') || key.includes('dujumeok');
  const isSpear = key.includes('pyeonsonkkeut');

  return (
    <g>
      {/* Target axis */}
      <line
        x1="112"
        y1={strikeY}
        x2="246"
        y2={strikeY}
        stroke="rgba(30,107,255,0.35)"
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />

      {/* Martial torso */}
      <circle cx="84" cy="44" r="11" fill="rgba(245,242,235,0.07)" stroke="#A9B2C3" strokeWidth="1.4" />
      <path
        d="M 68 60 L 100 60 L 97 108 L 71 108 Z"
        fill="rgba(245,242,235,0.06)"
        stroke="#A9B2C3"
        strokeWidth="1.4"
      />
      <line x1="70" y1="104" x2="98" y2="104" stroke="#F0B93A" strokeWidth="3" />
      <path d="M 76 108 L 62 152 M 92 108 L 114 152" stroke="#A9B2C3" strokeWidth="2.4" strokeLinecap="round" />

      {/* Hip torque spiral */}
      <path
        d="M 60 100 Q 84 114 108 100"
        fill="none"
        stroke="#F0B93A"
        strokeWidth="1.5"
        strokeDasharray="3 2"
      />
      <polygon points="110,99 103,97 105,103" fill="#F0B93A" />

      {/* Hikite pull-back vector */}
      <path d="M 88 86 L 54 88" stroke="#4C8DFF" strokeWidth="1.8" strokeDasharray="3 2" />
      <polygon points="50,88 57,85 57,91" fill="#4C8DFF" />
      <text x="18" y="91" fill="#4C8DFF" fontSize="6.8" fontFamily="JetBrains Mono, monospace">
        HIKITE
      </text>

      {/* Primary thrusting arm */}
      <path
        d={
          isUpper
            ? `M 98 68 L 136 92 L 188 ${strikeY}`
            : `M 98 68 L 146 ${strikeY} L 198 ${strikeY}`
        }
        fill="none"
        stroke="#F5F2EB"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Secondary double thrust ghost */}
      {isDouble && (
        <path
          d={`M 98 78 L 140 ${strikeY + 14} L 184 ${strikeY + 14}`}
          fill="none"
          stroke="#F0B93A"
          strokeWidth="2.4"
          strokeDasharray="4 2"
          strokeLinecap="round"
        />
      )}

      {/* Fist or spearhead tip */}
      {isSpear ? (
        <polygon points={`208,${strikeY} 194,${strikeY - 5} 194,${strikeY + 5}`} fill="#F0B93A" />
      ) : (
        <rect
          x="194"
          y={strikeY - 6}
          width="13"
          height="12"
          rx="3"
          fill="#F0B93A"
          stroke="#090C12"
          strokeWidth="1"
        />
      )}

      {/* Corkscrew 180-deg forearm rotation rings */}
      <ellipse
        cx="154"
        cy={strikeY}
        rx="4"
        ry="10"
        fill="none"
        stroke="#1E6BFF"
        strokeWidth="1.2"
        strokeDasharray="2 2"
      />
      <ellipse
        cx="172"
        cy={strikeY}
        rx="4"
        ry="10"
        fill="none"
        stroke="#4C8DFF"
        strokeWidth="1.2"
      />

      {/* Target impact shockwave */}
      <circle cx="212" cy={strikeY} r="10" fill="rgba(230,57,70,0.16)" stroke="#E63946" strokeWidth="1.4" />
      <circle cx="212" cy={strikeY} r="18" fill="none" stroke="rgba(230,57,70,0.45)" strokeWidth="1" strokeDasharray="3 3" />
      <text
        x="196"
        y={strikeY + 29}
        fill="#E63946"
        fontSize="7"
        fontFamily="JetBrains Mono, monospace"
      >
        180° SNAP
      </text>
    </g>
  );
}

function renderChigiDiagram(id: string, targetZone: TargetZone) {
  const key = id.toLowerCase();
  const isElbow = key.includes('palkup');
  const isKnee = key.includes('mureup');
  const isDown = key.includes('naeryeo') || key.includes('mejumeok');
  const hitY = targetZone === 'high' ? 46 : targetZone === 'low' ? 116 : 74;

  return (
    <g>
      {/* Silhouette */}
      <circle cx="90" cy="44" r="11" fill="rgba(245,242,235,0.07)" stroke="#A9B2C3" strokeWidth="1.4" />
      <path
        d="M 74 60 L 106 60 L 102 108 L 78 108 Z"
        fill="rgba(245,242,235,0.06)"
        stroke="#A9B2C3"
        strokeWidth="1.4"
      />
      <line x1="77" y1="104" x2="103" y2="104" stroke="#F0B93A" strokeWidth="3" />
      <path
        d={isKnee ? 'M 82 108 L 72 152' : 'M 82 108 L 68 152 M 98 108 L 116 152'}
        stroke="#A9B2C3"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {isKnee ? (
        <>
          <path d="M 98 108 L 146 86 L 138 122" fill="none" stroke="#F5F2EB" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 116 146 Q 144 128 152 90" fill="none" stroke="#F0B93A" strokeWidth="2" strokeDasharray="4 2" />
          <circle cx="148" cy="86" r="9" fill="rgba(230,57,70,0.22)" stroke="#E63946" strokeWidth="1.5" />
        </>
      ) : isElbow ? (
        <>
          <path d="M 104 66 L 154 68 L 132 82" fill="none" stroke="#F5F2EB" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 110 104 Q 152 106 160 72" fill="none" stroke="#F0B93A" strokeWidth="2" strokeDasharray="4 2" />
          <circle cx="156" cy="68" r="9" fill="rgba(230,57,70,0.22)" stroke="#E63946" strokeWidth="1.5" />
        </>
      ) : (
        <>
          {/* Whipping knifehand / backfist / hammerfist */}
          <path
            d={isDown ? 'M 104 64 L 148 76 L 182 104' : `M 104 64 L 146 ${hitY + 10} L 190 ${hitY}`}
            fill="none"
            stroke="#F5F2EB"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d={
              isDown
                ? 'M 136 28 Q 186 42 186 98'
                : `M 94 34 Q 162 20 194 ${hitY - 4}`
            }
            fill="none"
            stroke="#F0B93A"
            strokeWidth="2"
            strokeDasharray="4 2"
          />
          <circle
            cx={isDown ? 184 : 194}
            cy={isDown ? 104 : hitY}
            r="9"
            fill="rgba(230,57,70,0.2)"
            stroke="#E63946"
            strokeWidth="1.5"
          />
        </>
      )}

      {/* Strike surface label */}
      <text
        x="166"
        y="154"
        fill="#F0B93A"
        fontSize="7.2"
        fontFamily="JetBrains Mono, monospace"
      >
        {isKnee
          ? 'KNEE DRIVE'
          : isElbow
            ? 'ELBOW APEX'
            : isDown
              ? 'VERTICAL HAMMER ARC'
              : 'WHIPPING ARC STRIKE'}
      </text>
    </g>
  );
}

function renderChagiDiagram(
  id: string,
  targetZone: TargetZone,
  kyorugiPoints?: 1 | 2 | 3 | 4 | 5
) {
  const key = id.toLowerCase();
  const isSpinning =
    key.includes('dwi') ||
    key.includes('mom-dollyeo') ||
    key.includes('bandae') ||
    key.includes('huryeo') ||
    (kyorugiPoints !== undefined && kyorugiPoints >= 4);
  const isHigh = targetZone === 'high' || key.includes('naeryeo') || key.includes('huryeo') || kyorugiPoints === 3 || kyorugiPoints === 5;
  const isSide = key.includes('yeop') || key.includes('dwi-chagi');
  const isAxe = key.includes('naeryeo');

  const footX = isHigh ? 196 : 204;
  const footY = isHigh ? 42 : 78;

  return (
    <g>
      {/* Height zone line */}
      <line
        x1="126"
        y1={footY}
        x2="254"
        y2={footY}
        stroke={isHigh ? 'rgba(230,57,70,0.4)' : 'rgba(30,107,255,0.4)'}
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* Base foot pivot ring */}
      <ellipse
        cx="94"
        cy="152"
        rx="22"
        ry="7"
        fill="rgba(30,107,255,0.12)"
        stroke="#4C8DFF"
        strokeWidth="1.3"
        strokeDasharray="4 2"
      />
      <text
        x="56"
        y="165"
        fill="#4C8DFF"
        fontSize="6.8"
        fontFamily="JetBrains Mono, monospace"
      >
        {isSpinning ? '360° SPIN PIVOT' : '180° BASE PIVOT'}
      </text>

      {/* Spinning vortex arc if turning kick */}
      {isSpinning && (
        <path
          d="M 64 90 C 58 66, 132 66, 126 90 C 122 106, 76 108, 72 96"
          fill="none"
          stroke="#F0B93A"
          strokeWidth="1.8"
          strokeDasharray="5 2"
        />
      )}

      {/* Leaning martial kicker silhouette */}
      <circle cx="80" cy="54" r="10" fill="rgba(245,242,235,0.08)" stroke="#A9B2C3" strokeWidth="1.4" />
      {/* Leaning torso */}
      <path d="M 84 64 L 104 102" stroke="#A9B2C3" strokeWidth="5" strokeLinecap="round" />
      {/* Guard arms */}
      <path d="M 88 74 L 106 78 L 102 64" fill="none" stroke="#A9B2C3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Standing support leg */}
      <path d="M 104 102 L 94 150" stroke="#A9B2C3" strokeWidth="3.2" strokeLinecap="round" />

      {/* Chamber knee ghost line */}
      <path
        d="M 104 102 L 138 82 L 124 108"
        fill="none"
        stroke="rgba(240,185,58,0.45)"
        strokeWidth="1.8"
        strokeDasharray="3 3"
      />

      {/* Extended kicking leg */}
      <path
        d={`M 104 102 L 152 ${(102 + footY) / 2} L ${footX} ${footY}`}
        fill="none"
        stroke="#F5F2EB"
        strokeWidth="3.6"
        strokeLinecap="round"
      />

      {/* Trajectory arc */}
      <path
        d={
          isAxe
            ? 'M 142 26 Q 192 20 202 82'
            : isSide
              ? `M 122 96 L ${footX - 6} ${footY}`
              : `M 128 134 Q 178 112 ${footX} ${footY + 4}`
        }
        fill="none"
        stroke="#F0B93A"
        strokeWidth="2"
        strokeDasharray="4 2"
      />

      {/* Impact point & shockwave */}
      <circle
        cx={footX}
        cy={footY}
        r="9"
        fill={isHigh ? 'rgba(230,57,70,0.22)' : 'rgba(30,107,255,0.24)'}
        stroke={isHigh ? '#E63946' : '#4C8DFF'}
        strokeWidth="1.6"
      />
      <circle
        cx={footX}
        cy={footY}
        r="17"
        fill="none"
        stroke={isHigh ? 'rgba(230,57,70,0.45)' : 'rgba(76,141,255,0.45)'}
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <circle cx={footX} cy={footY} r="3" fill="#F0B93A" />

      {/* Point badge if Kyorugi legal */}
      {kyorugiPoints && (
        <g transform="translate(212, 136)">
          <rect
            x="0"
            y="0"
            width="54"
            height="20"
            rx="4"
            fill="rgba(240,185,58,0.16)"
            stroke="#F0B93A"
            strokeWidth="1"
          />
          <text
            x="27"
            y="13"
            textAnchor="middle"
            fill="#FFD466"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            +{kyorugiPoints} WT PT
          </text>
        </g>
      )}
    </g>
  );
}

export const TechniqueDiagram: React.FC<TechniqueDiagramProps> = ({
  id,
  category,
  targetZone,
  kyorugiPoints,
  size = 'card',
  className = '',
}) => {
  const { pick } = useI18n();
  const uid = useId().replace(/:/g, '');
  const isDossier = size === 'dossier';
  const zone = ZONE_META[targetZone] ?? ZONE_META.middle;
  const zoneText = pick({ zh: zone.zh, en: zone.label, ko: zone.ko });
  const gridId = `bp-grid-${uid}`;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#070B12] ${
        isDossier ? 'aspect-[16/10]' : 'aspect-[16/10]'
      } ${className}`}
    >
      <svg
        viewBox="0 0 280 175"
        className="h-full w-full select-none"
        role="img"
        aria-label={`Kukkiwon biomechanical diagram for ${id}`}
      >
        <defs>
          <pattern
            id={gridId}
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 14 0 L 0 0 0 14"
              fill="none"
              stroke="rgba(76, 141, 255, 0.08)"
              strokeWidth="0.6"
            />
          </pattern>
          <radialGradient id={`${gridId}-glow`} cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="rgba(30, 107, 255, 0.14)" />
            <stop offset="100%" stopColor="rgba(7, 11, 18, 0)" />
          </radialGradient>
        </defs>

        {/* Technical blueprint grid & ambient glow */}
        <rect width="280" height="175" fill={`url(#${gridId})`} />
        <rect width="280" height="175" fill={`url(#${gridId}-glow)`} />

        {/* Corner calibration brackets */}
        <path
          d="M 8 18 L 8 8 L 18 8 M 262 8 L 272 8 L 272 18 M 8 157 L 8 167 L 18 167 M 262 167 L 272 167 L 272 157"
          fill="none"
          stroke="rgba(240, 185, 58, 0.35)"
          strokeWidth="1.1"
        />

        {/* Subtle watermark */}
        <text
          x="266"
          y="20"
          textAnchor="end"
          fill="rgba(245, 242, 235, 0.22)"
          fontSize="6.5"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="1"
        >
          KKW·SPEC
        </text>

        {/* Target height zone sidebar on non-stance diagrams */}
        {category !== 'seogi' && (
          <g transform="translate(248, 32)">
            <line
              x1="10"
              y1="0"
              x2="10"
              y2="104"
              stroke="rgba(245,242,235,0.16)"
              strokeWidth="1.5"
            />
            {[
              { z: 'high', y: 8, c: '#E63946', lbl: 'H' },
              { z: 'middle', y: 52, c: '#1E6BFF', lbl: 'M' },
              { z: 'low', y: 96, c: '#F0B93A', lbl: 'L' },
            ].map((item) => {
              const active = targetZone === item.z;
              return (
                <g key={item.z}>
                  <circle
                    cx="10"
                    cy={item.y}
                    r={active ? 4.5 : 2.5}
                    fill={active ? item.c : 'rgba(169,178,195,0.3)'}
                  />
                  <text
                    x="18"
                    y={item.y + 2.5}
                    fill={active ? item.c : 'rgba(169,178,195,0.4)'}
                    fontSize="6.5"
                    fontWeight={active ? '700' : '400'}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {item.lbl}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* Main category blueprint */}
        {category === 'seogi' && renderSeogiDiagram(id, isDossier)}
        {category === 'makgi' && renderMakgiDiagram(id, targetZone)}
        {category === 'jireugi' && renderJireugiDiagram(id, targetZone)}
        {category === 'chigi' && renderChigiDiagram(id, targetZone)}
        {category === 'chagi' &&
          renderChagiDiagram(id, targetZone, kyorugiPoints)}

        {/* Zone pill (top-left) */}
        <g transform="translate(14, 11)">
          <rect
            x="0"
            y="0"
            width={isDossier ? 92 : 76}
            height="14"
            rx="3"
            fill="rgba(9,12,18,0.82)"
            stroke={zone.color}
            strokeOpacity="0.45"
            strokeWidth="0.8"
          />
          <circle cx="7" cy="7" r="2.2" fill={zone.color} />
          <text
            x="13"
            y="9.6"
            fill="#F5F2EB"
            fontSize="6.2"
            fontFamily="JetBrains Mono, Noto Sans SC, Noto Sans KR, monospace"
          >
            {zoneText}
          </text>
        </g>
      </svg>
    </div>
  );
};

export default TechniqueDiagram;
