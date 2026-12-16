import { describe, expect, it } from 'vitest';
import {
  calculateAccuracyScore,
  calculatePresentationScore,
  createDeduction,
  derivePresentationFromExecution,
  evaluateRefereeCalibration,
  scorePoomsaePerformance,
} from '../poomsaeScoring';

describe('WT 10.00-Point Recognized Poomsae Scoring Engine', () => {
  it('awards a perfect 10.00 score (4.00 Accuracy + 6.00 Presentation) with S grade & 3 stars', () => {
    const result = scorePoomsaePerformance({
      deductions: [],
      presentation: {
        speedPower: 2.0,
        rhythmTempo: 2.0,
        expressionEnergy: 2.0,
      },
    });

    expect(result.accuracy).toBe(4.0);
    expect(result.presentation.subtotal).toBe(6.0);
    expect(result.total).toBe(10.0);
    expect(result.minorCount).toBe(0);
    expect(result.majorCount).toBe(0);
    expect(result.grade).toBe('S');
    expect(result.stars).toBe(3);
    expect(result.passed).toBe(true);
  });

  it('deducts exact -0.1 minor and -0.3 major penalties without floating-point drift', () => {
    const deductions = [
      createDeduction(2, 'minor', 'Rear foot over-rotated in Ap-kubi'),
      createDeduction(5, 'minor', 'High block slightly flat'),
      createDeduction(12, 'minor', 'Minor timing rush'),
      createDeduction(14, 'major', 'Wrong stance on landing'),
      createDeduction(18, 'major', 'Missed Kihap'),
    ];

    // 3 * 0.1 + 2 * 0.3 = 0.90 deducted -> 4.00 - 0.90 = 3.10
    expect(calculateAccuracyScore(deductions)).toBe(3.1);

    const breakdown = scorePoomsaePerformance({
      deductions,
      presentation: {
        speedPower: 1.7,
        rhythmTempo: 1.6,
        expressionEnergy: 1.5,
      },
    });

    expect(breakdown.accuracy).toBe(3.1);
    expect(breakdown.presentation.subtotal).toBe(4.8);
    expect(breakdown.total).toBe(7.9);
    expect(breakdown.minorCount).toBe(3);
    expect(breakdown.majorCount).toBe(2);
    expect(breakdown.grade).toBe('B');
    expect(breakdown.stars).toBe(2);
    expect(breakdown.passed).toBe(true);
  });

  it('clamps Accuracy strictly at a 0.00 floor regardless of excessive deductions', () => {
    const manyMajor = Array.from({ length: 20 }, (_, i) =>
      createDeduction(i + 1, 'major', 'Major fault')
    );

    expect(calculateAccuracyScore(manyMajor)).toBe(0.0);

    const breakdown = scorePoomsaePerformance({
      deductions: manyMajor,
      presentation: {
        speedPower: 0.8,
        rhythmTempo: 0.8,
        expressionEnergy: 0.8,
      },
    });

    expect(breakdown.accuracy).toBe(0.0);
    expect(breakdown.total).toBe(2.4);
    expect(breakdown.grade).toBe('D');
    expect(breakdown.stars).toBe(0);
    expect(breakdown.passed).toBe(false);
  });

  it('clamps individual Presentation axes to [0.00, 2.00]', () => {
    const pres = calculatePresentationScore({
      speedPower: 2.8,
      rhythmTempo: -0.5,
      expressionEnergy: 1.456,
    });

    expect(pres.speedPower).toBe(2.0);
    expect(pres.rhythmTempo).toBe(0.0);
    expect(pres.expressionEnergy).toBe(1.46);
    expect(pres.subtotal).toBe(3.46);
  });

  it('derives higher Presentation for perfect timing, streaks, and Kihap execution', () => {
    const elite = derivePresentationFromExecution({
      totalSteps: 18,
      perfectTimingCount: 18,
      goodTimingCount: 0,
      missCount: 0,
      maxStreak: 18,
      kihapsExpected: 1,
      kihapsHit: 1,
    });

    const sloppy = derivePresentationFromExecution({
      totalSteps: 18,
      perfectTimingCount: 2,
      goodTimingCount: 4,
      missCount: 12,
      maxStreak: 2,
      kihapsExpected: 1,
      kihapsHit: 0,
    });

    expect(elite.subtotal).toBeGreaterThan(5.5);
    expect(elite.subtotal).toBeLessThanOrEqual(6.0);
    expect(sloppy.subtotal).toBeLessThan(3.5);
    expect(elite.expressionEnergy).toBeGreaterThan(sloppy.expressionEnergy);
  });

  it('calibrates Referee Eye Judge calls accurately', () => {
    const perfect = evaluateRefereeCalibration(
      ['clean', 'minor', 'major', 'clean', 'minor', 'major'],
      ['clean', 'minor', 'major', 'clean', 'minor', 'major']
    );
    expect(perfect.exactMatches).toBe(6);
    expect(perfect.accuracyPercent).toBe(100);
    expect(perfect.scoreDelta).toBe(0);
    expect(perfect.grade).toBe('S');

    const partial = evaluateRefereeCalibration(
      ['clean', 'minor', 'major', 'clean'],
      ['clean', 'clean', 'major', 'minor']
    );
    expect(partial.exactMatches).toBe(2);
    expect(partial.accuracyPercent).toBe(50);
    expect(partial.officialDeductionTotal).toBe(0.4);
    expect(partial.playerDeductionTotal).toBe(0.4);
    expect(partial.scoreDelta).toBe(0);
  });
});
