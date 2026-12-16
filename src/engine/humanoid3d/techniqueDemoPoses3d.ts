import type { CanonicalStanceId, CombatMoveId, TargetZone } from '../../types/taekwondo';
import { getKyorugiFighterPose3D } from './kyorugiPoses3d';
import { getPoomsaeStepPose3D, STANCE_BASES_3D } from './poomsaePoses3d';
import {
  blendPoses,
  clamp,
  easeInOutCubic,
  easeOutExpo,
  evaluateKeyframes,
  groundPoseToFloor,
  mergePose,
  mirrorPose,
} from './poseMath';
import type { CameraPreset, HumanoidPose3D } from './types';

/* -------------------------------------------------------------------------- */
/*  Canonical Stance & Technique Demo Configuration                           */
/* -------------------------------------------------------------------------- */

const STANCE_DEMO_MAP: Record<string, CanonicalStanceId> = {
  'naranhi-seogi': 'naranhi-seogi',
  'ap-seogi': 'ap-seogi',
  'ap-kubi': 'ap-kubi',
  'dwit-kubi': 'dwit-kubi',
  'juchum-seogi': 'juchum-seogi',
  'beom-seogi': 'beom-seogi',
  'kkoa-seogi': 'kkoa-seogi',
  'hakdari-seogi': 'hakdari-seogi',
  'moa-seogi': 'moa-seogi',
  'charyeot-seogi': 'charyeot-seogi',
  'wen-seogi': 'wen-seogi',
  'oreun-seogi': 'oreun-seogi',
  'wen-oreun-seogi': 'wen-seogi',
  'pyeonhi-seogi': 'pyeonhi-seogi',
  'gyeotdari-seogi': 'gyeotdari-seogi',
  'ogeum-seogi': 'ogeum-seogi',
};

const KYORUGI_DIRECT_MOVES = new Set<string>([
  // 9 Footworks
  'forward-slide-1',
  'forward-slide-2',
  'back-slide-1',
  'back-slide-2',
  'forward-step',
  'back-step',
  'switch-hop',
  'diag-advance',
  'diag-retreat',
  // 3 Feints
  'bounce-feint',
  'knee-feint',
  'shoulder-feint',
  // 3-Zone Blocks
  'block-high',
  'block-mid',
  'block-low',
  'just-block',
  // Kyorugi-specific Attacks
  'punch',
  'cut-kick',
  'double-roundhouse',
  'tornado-kick',
  'body-kick',
  'head-kick',
  'turn-body-kick',
  'turn-head-kick',
]);

interface PoomsaeDemoPreset {
  stanceId: CanonicalStanceId;
  targetZone: TargetZone;
  handOrFoot: 'left' | 'right' | 'both';
  heroPhase: number;
  cameraPreset: CameraPreset;
}

const POOMSAE_DEMO_PRESETS: Record<string, PoomsaeDemoPreset> = {
  // Blocks (Makgi)
  'arae-makgi': { stanceId: 'ap-kubi', targetZone: 'low', handOrFoot: 'left', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'momtong-makgi': { stanceId: 'ap-kubi', targetZone: 'middle', handOrFoot: 'left', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'momtong-an-makgi': { stanceId: 'ap-kubi', targetZone: 'middle', handOrFoot: 'left', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'momtong-bakkat-makgi': { stanceId: 'ap-kubi', targetZone: 'middle', handOrFoot: 'left', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'olgul-makgi': { stanceId: 'ap-kubi', targetZone: 'high', handOrFoot: 'left', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'olgul-bakkat-makgi': { stanceId: 'ap-kubi', targetZone: 'high', handOrFoot: 'left', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'sonnal-momtong-makgi': { stanceId: 'dwit-kubi', targetZone: 'middle', handOrFoot: 'left', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'hansonnal-olgul-biteureo-makgi': { stanceId: 'ap-kubi', targetZone: 'high', handOrFoot: 'left', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'batangson-momtong-makgi': { stanceId: 'beom-seogi', targetZone: 'middle', handOrFoot: 'left', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'gawi-makgi': { stanceId: 'ap-kubi', targetZone: 'middle', handOrFoot: 'both', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'arae-hechyeo-makgi': { stanceId: 'ap-kubi', targetZone: 'low', handOrFoot: 'both', heroPhase: 0.65, cameraPreset: 'front-judge' },
  'keumgang-makgi': { stanceId: 'hakdari-seogi', targetZone: 'high', handOrFoot: 'both', heroPhase: 0.65, cameraPreset: 'front-judge' },

  // Punches & Thrusts (Jireugi)
  'momtong-jireugi': { stanceId: 'ap-kubi', targetZone: 'middle', handOrFoot: 'right', heroPhase: 0.66, cameraPreset: 'dojang-34' },
  'olgul-jireugi': { stanceId: 'ap-kubi', targetZone: 'high', handOrFoot: 'right', heroPhase: 0.66, cameraPreset: 'dojang-34' },
  'dubeon-momtong-jireugi': { stanceId: 'ap-kubi', targetZone: 'middle', handOrFoot: 'left', heroPhase: 0.72, cameraPreset: 'dojang-34' },
  'yeop-jireugi': { stanceId: 'juchum-seogi', targetZone: 'middle', handOrFoot: 'left', heroPhase: 0.66, cameraPreset: 'front-judge' },
  'danggyeo-teok-jireugi': { stanceId: 'ap-kubi', targetZone: 'high', handOrFoot: 'right', heroPhase: 0.66, cameraPreset: 'dojang-34' },
  'pyeonsonkkeut-sewo-jireugi': { stanceId: 'ap-kubi', targetZone: 'middle', handOrFoot: 'right', heroPhase: 0.66, cameraPreset: 'dojang-34' },

  // Strikes (Chigi)
  'sonnal-mok-chigi': { stanceId: 'ap-kubi', targetZone: 'high', handOrFoot: 'right', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'jebipoom-mok-chigi': { stanceId: 'ap-kubi', targetZone: 'high', handOrFoot: 'both', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'deungjumeok-ap-chigi': { stanceId: 'ap-kubi', targetZone: 'high', handOrFoot: 'right', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'mejumeok-naeryeo-chigi': { stanceId: 'ap-kubi', targetZone: 'middle', handOrFoot: 'right', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'palkup-dollyeo-chigi': { stanceId: 'ap-kubi', targetZone: 'high', handOrFoot: 'right', heroPhase: 0.65, cameraPreset: 'dojang-34' },
  'mureup-chigi': { stanceId: 'ap-kubi', targetZone: 'middle', handOrFoot: 'right', heroPhase: 0.60, cameraPreset: 'dojang-34' },
  'agwison-kaljaebi': { stanceId: 'ap-kubi', targetZone: 'high', handOrFoot: 'right', heroPhase: 0.65, cameraPreset: 'dojang-34' },

  // Kicks (Chagi)
  'ap-chagi': { stanceId: 'ap-seogi', targetZone: 'middle', handOrFoot: 'right', heroPhase: 0.56, cameraPreset: 'side-bio' },
  'dollyeo-chagi': { stanceId: 'ap-seogi', targetZone: 'middle', handOrFoot: 'right', heroPhase: 0.56, cameraPreset: 'dojang-34' },
  'yeop-chagi': { stanceId: 'ap-seogi', targetZone: 'middle', handOrFoot: 'right', heroPhase: 0.56, cameraPreset: 'side-bio' },
  'naeryeo-chagi': { stanceId: 'ap-seogi', targetZone: 'high', handOrFoot: 'right', heroPhase: 0.42, cameraPreset: 'side-bio' },
  'dwit-chagi': { stanceId: 'ap-seogi', targetZone: 'middle', handOrFoot: 'right', heroPhase: 0.58, cameraPreset: 'dojang-34' },
  'dwi-huryeo-chagi': { stanceId: 'ap-seogi', targetZone: 'high', handOrFoot: 'right', heroPhase: 0.50, cameraPreset: 'dojang-34' },
  'pyojeok-chagi': { stanceId: 'ap-seogi', targetZone: 'middle', handOrFoot: 'right', heroPhase: 0.56, cameraPreset: 'dojang-34' },
  'dubal-dangsang-ap-chagi': { stanceId: 'ap-seogi', targetZone: 'high', handOrFoot: 'right', heroPhase: 0.70, cameraPreset: 'side-bio' },
};

// Built-in sequences for all 14 Combat Curriculum Combo IDs so Codex combo cards animate seamlessly!
const COMBO_ID_SEQUENCES: Record<string, CombatMoveId[]> = {
  'combo-10g-slide-front': ['forward-slide-1', 'ap-chagi'],
  'combo-9g-step-punch': ['forward-step', 'punch'],
  'combo-8g-switch-roundhouse': ['switch-hop', 'dollyeo-chagi'],
  'combo-7g-backslide-counter': ['back-slide-1', 'dollyeo-chagi'],
  'combo-6g-diag-cut-roundhouse': ['diag-advance', 'cut-kick', 'dollyeo-chagi'],
  'combo-6g-double-roundhouse': ['forward-slide-1', 'double-roundhouse'],
  'combo-5g-feint-head': ['knee-feint', 'naeryeo-chagi'],
  'combo-4g-block-backkick': ['block-mid', 'dwit-chagi'],
  'combo-3g-double-back-spin': ['back-slide-2', 'dwit-chagi'],
  'combo-2g-tornado-surge': ['diag-retreat', 'tornado-kick'],
  'combo-1g-feint-double-hook': ['knee-feint', 'double-roundhouse', 'dwi-huryeo-chagi'],
  'combo-1d-olympic-counter': ['shoulder-feint', 'back-slide-1', 'dwit-chagi'],
  'combo-2d-chase-cyclone': ['forward-slide-2', 'cut-kick', 'tornado-kick'],
  'combo-3d-master-feint-chain': ['bounce-feint', 'diag-advance', 'double-roundhouse', 'dwi-huryeo-chagi'],
};

/* -------------------------------------------------------------------------- */
/*  Stance 4-Phase Instructional Animator                                     */
/* -------------------------------------------------------------------------- */

function buildStanceDemoPose(stanceId: CanonicalStanceId, rawId: string, phase: number): HumanoidPose3D {
  const ready = groundPoseToFloor(
    mergePose(STANCE_BASES_3D['naranhi-seogi'], {
      shoulderL: [-0.22, 0.14, 0.16],
      elbowL: [-0.46, 0.65, 0],
      handPoseL: 'fist',
      shoulderR: [-0.22, -0.14, -0.16],
      elbowR: [-0.46, -0.65, 0],
      handPoseR: 'fist',
    })
  );

  // Add proud Kukkiwon ready-belt fists to every stance showcase so silhouette reads cleanly!
  const target = groundPoseToFloor(
    mergePose(STANCE_BASES_3D[stanceId], {
      shoulderL: [0.54, -0.12, 0.18],
      elbowL: [-1.90, -1.42, 0],
      handPoseL: 'fist',
      shoulderR: [0.54, 0.12, -0.18],
      elbowR: [-1.90, 1.42, 0],
      handPoseR: 'fist',
    })
  );

  // Special showcase for Wen/Oreun-seogi: cleanly shows Left Stance then mirrors smoothly to Right Stance!
  if (rawId === 'wen-oreun-seogi') {
    const rightStance = groundPoseToFloor(mirrorPose(target));
    return evaluateKeyframes(
      [
        { t: 0.0, pose: ready },
        { t: 0.28, pose: target, ease: easeOutExpo },
        { t: 0.48, pose: target },
        { t: 0.62, pose: rightStance, ease: easeInOutCubic },
        { t: 0.84, pose: rightStance },
        { t: 1.0, pose: ready, ease: easeInOutCubic },
      ],
      phase
    );
  }

  // Standard 4-phase stance instructional loop: Ready (0) -> Step/Drop (0.25..0.52) -> Crisp Hold (0.52..0.82) -> Reset (1.0)
  return evaluateKeyframes(
    [
      { t: 0.0, pose: ready },
      { t: 0.18, pose: blendPoses(ready, target, 0.25), ease: easeInOutCubic },
      { t: 0.48, pose: target, ease: easeOutExpo },
      { t: 0.82, pose: target },
      { t: 1.0, pose: ready, ease: easeInOutCubic },
    ],
    phase
  );
}

/* -------------------------------------------------------------------------- */
/*  Public API: Combo & Single Technique 3D Video Demo Evaluators             */
/* -------------------------------------------------------------------------- */

/**
 * Animates any multi-move Kyorugi combo sequence seamlessly across `phase ∈ [0..1]`
 * with smooth cross-fading between chained moves.
 */
export function getComboDemoPose3D(
  sequence: readonly CombatMoveId[],
  phase: number,
  stanceSide: 'left' | 'right' = 'left'
): HumanoidPose3D {
  const p = clamp(Number.isFinite(phase) ? phase : 0, 0, 1);
  if (sequence.length === 0) {
    return getKyorugiFighterPose3D({ action: 'fighting-idle', phase: p, timeSec: p * 2, stanceSide });
  }

  const segLen = 1 / sequence.length;
  const idx = Math.min(sequence.length - 1, Math.floor(p / segLen));
  const localP = clamp((p - idx * segLen) / segLen, 0, 1);
  const currentPose = getKyorugiFighterPose3D({
    action: sequence[idx],
    phase: localP,
    timeSec: p * 3.0,
    stanceSide,
  });

  // Smooth 12% cross-fade seam into the next chained move!
  if (idx > 0 && localP < 0.12) {
    const prevEndPose = getKyorugiFighterPose3D({
      action: sequence[idx - 1],
      phase: 1.0,
      timeSec: p * 3.0,
      stanceSide,
    });
    return blendPoses(prevEndPose, currentPose, localP / 0.12, easeInOutCubic);
  }
  return currentPose;
}

/**
 * Returns the cleanest iconic freeze-frame phase (`0..1`) for 3D Codex card thumbnails.
 */
export function getTechniqueHeroPhase(id: string): number {
  const key = (id || '').toLowerCase();
  if (STANCE_DEMO_MAP[key]) return 0.64;
  if (POOMSAE_DEMO_PRESETS[key]) return POOMSAE_DEMO_PRESETS[key].heroPhase;
  if (key === 'forward-slide-1' || key === 'back-slide-1') return 0.44;
  if (key === 'forward-slide-2' || key === 'back-slide-2') return 0.72;
  if (key === 'forward-step' || key === 'back-step') return 0.50;
  if (key === 'switch-hop') return 0.50;
  if (key === 'diag-advance' || key === 'diag-retreat') return 0.50;
  if (key === 'knee-feint') return 0.46;
  if (key === 'shoulder-feint' || key === 'bounce-feint') return 0.44;
  if (key.startsWith('block-') || key === 'just-block') return 0.50;
  if (key === 'double-roundhouse') return 0.72;
  if (key === 'tornado-kick') return 0.66;
  if (key === 'cut-kick') return 0.52;
  if (key === 'punch') return 0.50;
  if (COMBO_ID_SEQUENCES[key]) return 0.78;
  return 0.62;
}

export interface TechniqueDemoMeta {
  recommendedMode: 'poomsae' | 'kyorugi';
  heroPhase: number;
  cameraPreset: CameraPreset;
}

/**
 * Returns recommended 3D staging metadata (Dobok vs Kyorugi gear, peak thumbnail phase,
 * and camera angle) for any Codex technique, footwork, feint, block, or combo ID.
 */
export function getTechniqueDemoMeta(id: string): TechniqueDemoMeta {
  const key = (id || '').toLowerCase();
  if (KYORUGI_DIRECT_MOVES.has(key) || COMBO_ID_SEQUENCES[key]) {
    const preset: CameraPreset =
      key === 'cut-kick' || key === 'tornado-kick' || key.includes('slide')
        ? 'side-bio'
        : 'dojang-34';
    return {
      recommendedMode: 'kyorugi',
      heroPhase: getTechniqueHeroPhase(key),
      cameraPreset: preset,
    };
  }
  if (STANCE_DEMO_MAP[key]) {
    const preset: CameraPreset =
      key === 'juchum-seogi' || key === 'naranhi-seogi' || key === 'moa-seogi' || key === 'hakdari-seogi'
        ? 'front-judge'
        : 'dojang-34';
    return {
      recommendedMode: 'poomsae',
      heroPhase: 0.64,
      cameraPreset: preset,
    };
  }
  const p = POOMSAE_DEMO_PRESETS[key];
  return {
    recommendedMode: 'poomsae',
    heroPhase: p?.heroPhase ?? 0.62,
    cameraPreset: p?.cameraPreset ?? 'dojang-34',
  };
}

/**
 * Universal 4-Phase Kukkiwon 3D Technique Demo Pose Evaluator.
 * Supports ALL 41 Codex `TECHNIQUES` IDs, ALL 9 `FootworkId`s, ALL 3 `FeintId`s,
 * ALL 3 `BlockMoveId`s, ALL 9 `CombatAttackId`s, and ALL 14 `COMBO_CATALOG` IDs!
 *
 * 4-Phase Instructional Cadence:
 * - `0.00–0.25`: Ready -> Chamber (`예비동작`)
 * - `0.25–0.55`: Axial Rotation & Execution (`축 회전·발력`)
 * - `0.55–0.80`: Crisp Kime Hold / Peak Technique (`절도 정지`)
 * - `0.80–1.00`: Controlled Rechamber & Reset (`회수`)
 */
export function getTechniqueDemoPose3D(id: string, phase: number): HumanoidPose3D {
  const key = (id || '').toLowerCase();
  const p = clamp(Number.isFinite(phase) ? phase : 0.62, 0, 1);

  // 1. Multi-step Combat Combo IDs
  if (COMBO_ID_SEQUENCES[key]) {
    return getComboDemoPose3D(COMBO_ID_SEQUENCES[key], p, 'left');
  }

  // 2. Direct Kyorugi Footworks, Feints, 3-Zone Blocks & Kyorugi Attacks
  if (KYORUGI_DIRECT_MOVES.has(key)) {
    return getKyorugiFighterPose3D({
      action: key,
      phase: p,
      timeSec: p * 2.4,
      stanceSide: 'left',
      justBlock: key === 'just-block',
    });
  }

  // 3. Canonical Kukkiwon Stances (Seogi)
  if (STANCE_DEMO_MAP[key]) {
    return buildStanceDemoPose(STANCE_DEMO_MAP[key], key, p);
  }

  // 4. Kukkiwon Blocks, Punches, Strikes & Kicks mapped onto crisp 4-phase instructional loop!
  const preset = POOMSAE_DEMO_PRESETS[key];
  const stanceId: CanonicalStanceId = preset?.stanceId ?? 'ap-kubi';
  const targetZone: TargetZone = preset?.targetZone ?? 'middle';
  const handOrFoot = preset?.handOrFoot ?? 'left';

  const isKick = key.includes('chagi') || key.includes('kick') || key.includes('mureup');
  if (isKick) {
    // Kicks natively span Ready(0) -> Chamber(0.26) -> Peak Extension(0.56) -> Rechamber(0.76) -> Set-Down(1.0)!
    return getPoomsaeStepPose3D(
      {
        stanceId,
        techniqueId: key,
        targetZone,
        handOrFoot,
      },
      p
    );
  }

  // Upper-body techniques: 0.00..0.25 Ready->Chamber, 0.25..0.55 Twist & Snap, 0.55..0.82 Crisp Kime Hold, 0.82..1.00 Reset!
  if (p <= 0.82) {
    // Map [0..0.82] cleanly onto Poomsae [0..1] (0..0.24 chamber, 0.24..0.56 snap, 0.56..0.82 hold)
    const mappedP = clamp(p / 0.82, 0, 1);
    return getPoomsaeStepPose3D(
      {
        stanceId,
        techniqueId: key,
        targetZone,
        handOrFoot,
      },
      mappedP
    );
  }

  // Controlled 0.82..1.00 smooth return to chamber/ready for seamless looping!
  const kimeHold = getPoomsaeStepPose3D(
    { stanceId, techniqueId: key, targetZone, handOrFoot },
    1.0
  );
  const startPose = getPoomsaeStepPose3D(
    { stanceId, techniqueId: key, targetZone, handOrFoot },
    0.0
  );
  return blendPoses(kimeHold, startPose, (p - 0.82) / 0.18, easeInOutCubic);
}
