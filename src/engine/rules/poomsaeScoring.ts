import type {
  PoomsaeDeduction,
  PoomsaeGrade,
  PoomsaePresentationScore,
  PoomsaeScoreBreakdown,
} from '../../types/taekwondo';

/* -------------------------------------------------------------------------- */
/*  WORLD TAEKWONDO (WT) RECOGNIZED POOMSAE 10.00-POINT SCORING ENGINE        */
/* -------------------------------------------------------------------------- */

export const POOMSAE_SCORING_CONSTANTS = {
  MAX_ACCURACY: 4.0,
  MIN_ACCURACY: 0.0,
  MAX_PRESENTATION_AXIS: 2.0,
  MAX_PRESENTATION: 6.0,
  MAX_TOTAL: 10.0,
  MINOR_DEDUCTION: 0.1 as const,
  MAJOR_DEDUCTION: 0.3 as const,
  DEFAULT_PASS_SCORE: 6.5,
} as const;

export interface PresentationInput {
  speedPower: number;
  rhythmTempo: number;
  expressionEnergy: number;
}

export interface PoomsaeExecutionMetrics {
  totalSteps: number;
  perfectTimingCount: number;
  goodTimingCount: number;
  missCount: number;
  maxStreak: number;
  kihapsExpected: number;
  kihapsHit: number;
}

export interface ScorePoomsaeInput {
  deductions: readonly PoomsaeDeduction[];
  presentation?: PresentationInput;
  executionMetrics?: PoomsaeExecutionMetrics;
  passThreshold?: number;
}

export type RefereeFaultCall = 'clean' | 'minor' | 'major';

export interface RefereeCalibrationResult {
  exactMatches: number;
  total: number;
  accuracyPercent: number;
  officialDeductionTotal: number;
  playerDeductionTotal: number;
  scoreDelta: number;
  grade: PoomsaeGrade;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function createDeduction(
  stepNumber: number,
  type: 'minor' | 'major',
  reason: string
): PoomsaeDeduction {
  return {
    stepNumber,
    type,
    amount:
      type === 'major'
        ? POOMSAE_SCORING_CONSTANTS.MAJOR_DEDUCTION
        : POOMSAE_SCORING_CONSTANTS.MINOR_DEDUCTION,
    reason,
  };
}

/**
 * Calculates WT Recognized Poomsae Accuracy score (starts at 4.00, floored at 0.00).
 * Minor errors deduct 0.10; major technical errors deduct 0.30.
 */
export function calculateAccuracyScore(
  deductions: readonly PoomsaeDeduction[]
): number {
  const totalDeducted = deductions.reduce((acc, d) => {
    const val =
      d.type === 'major'
        ? POOMSAE_SCORING_CONSTANTS.MAJOR_DEDUCTION
        : POOMSAE_SCORING_CONSTANTS.MINOR_DEDUCTION;
    return acc + val;
  }, 0);

  return round2(
    clamp(
      POOMSAE_SCORING_CONSTANTS.MAX_ACCURACY - totalDeducted,
      POOMSAE_SCORING_CONSTANTS.MIN_ACCURACY,
      POOMSAE_SCORING_CONSTANTS.MAX_ACCURACY
    )
  );
}

/**
 * Normalizes and sums WT Recognized Poomsae Presentation score (0.00 .. 6.00).
 * Three axes of 0.00 .. 2.00 each: Speed & Power, Rhythm & Tempo, Expression of Energy.
 */
export function calculatePresentationScore(
  input: PresentationInput
): PoomsaePresentationScore {
  const speedPower = round2(
    clamp(input.speedPower, 0, POOMSAE_SCORING_CONSTANTS.MAX_PRESENTATION_AXIS)
  );
  const rhythmTempo = round2(
    clamp(input.rhythmTempo, 0, POOMSAE_SCORING_CONSTANTS.MAX_PRESENTATION_AXIS)
  );
  const expressionEnergy = round2(
    clamp(
      input.expressionEnergy,
      0,
      POOMSAE_SCORING_CONSTANTS.MAX_PRESENTATION_AXIS
    )
  );

  return {
    speedPower,
    rhythmTempo,
    expressionEnergy,
    subtotal: round2(speedPower + rhythmTempo + expressionEnergy),
  };
}

/**
 * Derives realistic WT Presentation scores (0.00..2.00 per axis) from live game execution metrics.
 */
export function derivePresentationFromExecution(
  metrics: PoomsaeExecutionMetrics
): PoomsaePresentationScore {
  const steps = Math.max(1, metrics.totalSteps);
  const perfectRatio = clamp(metrics.perfectTimingCount / steps, 0, 1);
  const hitRatio = clamp(
    (metrics.perfectTimingCount + metrics.goodTimingCount) / steps,
    0,
    1
  );
  const streakRatio = clamp(metrics.maxStreak / steps, 0, 1);
  const kihapRatio =
    metrics.kihapsExpected > 0
      ? clamp(metrics.kihapsHit / metrics.kihapsExpected, 0, 1)
      : 1;

  // Base competence + crisp timing/streak/Kihap weighting aligned with WT judge scoring bands (typically 1.0–1.95)
  const speedPower = round2(
    clamp(0.75 + perfectRatio * 0.9 + hitRatio * 0.35, 0.3, 2.0)
  );
  const rhythmTempo = round2(
    clamp(0.7 + hitRatio * 0.75 + streakRatio * 0.55, 0.3, 2.0)
  );
  const expressionEnergy = round2(
    clamp(
      0.65 + kihapRatio * 0.7 + perfectRatio * 0.4 + streakRatio * 0.25,
      0.3,
      2.0
    )
  );

  return calculatePresentationScore({
    speedPower,
    rhythmTempo,
    expressionEnergy,
  });
}

export function gradePoomsaeTotal(total: number): {
  grade: PoomsaeGrade;
  stars: 0 | 1 | 2 | 3;
} {
  if (total >= 9.0) return { grade: 'S', stars: 3 };
  if (total >= 8.5) return { grade: 'A', stars: 3 };
  if (total >= 8.0) return { grade: 'A', stars: 2 };
  if (total >= 7.0) return { grade: 'B', stars: 2 };
  if (total >= 6.0) return { grade: 'C', stars: 1 };
  return { grade: 'D', stars: 0 };
}

/**
 * Computes complete WT 10.00-point Poomsae breakdown.
 */
export function scorePoomsaePerformance(
  input: ScorePoomsaeInput
): PoomsaeScoreBreakdown {
  const deductions = [...input.deductions];
  const accuracy = calculateAccuracyScore(deductions);

  const presentation = input.presentation
    ? calculatePresentationScore(input.presentation)
    : input.executionMetrics
      ? derivePresentationFromExecution(input.executionMetrics)
      : calculatePresentationScore({
          speedPower: 1.5,
          rhythmTempo: 1.5,
          expressionEnergy: 1.5,
        });

  const total = round2(
    clamp(accuracy + presentation.subtotal, 0, POOMSAE_SCORING_CONSTANTS.MAX_TOTAL)
  );
  const minorCount = deductions.filter((d) => d.type === 'minor').length;
  const majorCount = deductions.filter((d) => d.type === 'major').length;
  const { grade, stars } = gradePoomsaeTotal(total);
  const passThreshold =
    input.passThreshold ?? POOMSAE_SCORING_CONSTANTS.DEFAULT_PASS_SCORE;

  return {
    accuracy,
    presentation,
    total,
    deductions,
    minorCount,
    majorCount,
    stars,
    grade,
    passed: total >= passThreshold,
  };
}

/**
 * Evaluates a player's International Judge calibration against official WT fault calls (Referee Eye mode).
 */
export function evaluateRefereeCalibration(
  officialFaults: readonly RefereeFaultCall[],
  playerCalls: readonly RefereeFaultCall[]
): RefereeCalibrationResult {
  const total = officialFaults.length;
  const weight = (call: RefereeFaultCall): number =>
    call === 'major' ? 0.3 : call === 'minor' ? 0.1 : 0;

  let exactMatches = 0;
  let officialDeductionTotal = 0;
  let playerDeductionTotal = 0;

  for (let i = 0; i < total; i++) {
    const off = officialFaults[i] ?? 'clean';
    const usr = playerCalls[i] ?? 'clean';
    if (off === usr) exactMatches++;
    officialDeductionTotal += weight(off);
    playerDeductionTotal += weight(usr);
  }

  officialDeductionTotal = round2(officialDeductionTotal);
  playerDeductionTotal = round2(playerDeductionTotal);
  const scoreDelta = round2(
    Math.abs(officialDeductionTotal - playerDeductionTotal)
  );
  const accuracyPercent =
    total > 0 ? Math.round((exactMatches / total) * 100) : 100;

  const grade: PoomsaeGrade =
    accuracyPercent >= 95
      ? 'S'
      : accuracyPercent >= 80
        ? 'A'
        : accuracyPercent >= 65
          ? 'B'
          : accuracyPercent >= 50
            ? 'C'
            : 'D';

  return {
    exactMatches,
    total,
    accuracyPercent,
    officialDeductionTotal,
    playerDeductionTotal,
    scoreDelta,
    grade,
  };
}
