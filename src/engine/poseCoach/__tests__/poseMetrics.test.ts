import { describe, expect, it } from 'vitest';
import type { PoseCoachTargetId, PoseLandmark2D } from '../../../types/taekwondo';
import {
  POSE_COACH_TARGETS,
  computeJointAngleDeg,
  evaluateKukkiwonPose,
  generateSyntheticDemoLandmarks,
} from '../poseMetrics';

const ALL_TARGET_IDS: PoseCoachTargetId[] = [
  'ap-kubi',
  'dwit-kubi',
  'juchum-seogi',
  'ap-chagi',
  'dollyeo-chagi',
  'yeop-chagi',
  'olgul-makgi',
  'momtong-jireugi',
];

describe('Kukkiwon AI Pose Coach — poseMetrics.ts', () => {
  it('computes accurate 2D interior joint angles and handles degenerate inputs safely', () => {
    expect(
      computeJointAngleDeg({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 })
    ).toBe(90);
    expect(
      computeJointAngleDeg({ x: 0, y: 0 }, { x: 0.5, y: 0.5 }, { x: 1, y: 1 })
    ).toBe(180);
    expect(
      computeJointAngleDeg({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, { x: 1, y: 1 })
    ).toBe(0);
    expect(
      Number.isFinite(
        computeJointAngleDeg(
          { x: Number.NaN, y: 0 },
          { x: 0, y: 0 },
          { x: 1, y: 1 }
        )
      )
    ).toBe(true);
  });

  it('scores >= 85 (excellent) on ideal synthetic landmarks for ALL 8 Kukkiwon postures', () => {
    expect(POSE_COACH_TARGETS).toHaveLength(8);
    for (const targetId of ALL_TARGET_IDS) {
      const lm = generateSyntheticDemoLandmarks(targetId, 0.5, 'perfect');
      expect(lm).toHaveLength(33);
      const result = evaluateKukkiwonPose(targetId, lm);
      expect(result.targetId).toBe(targetId);
      expect(Number.isFinite(result.overallScore)).toBe(true);
      expect(result.overallScore).toBeGreaterThanOrEqual(85);
      expect(result.status).toBe('excellent');
      expect(result.metrics.length).toBeGreaterThanOrEqual(3);
      for (const m of result.metrics) {
        expect(m.passed).toBe(true);
        expect(Number.isFinite(m.measuredDeg)).toBe(true);
        expect(m.label.zh.length).toBeGreaterThan(0);
        expect(m.label.en.length).toBeGreaterThan(0);
        expect(m.label.ko.length).toBeGreaterThan(0);
      }
      expect(result.coachingTips.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('drops meaningfully and surfaces localized coaching tips on flawed landmarks across ALL 8 postures', () => {
    for (const targetId of ALL_TARGET_IDS) {
      const perfect = evaluateKukkiwonPose(
        targetId,
        generateSyntheticDemoLandmarks(targetId, 0.5, 'perfect')
      );
      const flawed = evaluateKukkiwonPose(
        targetId,
        generateSyntheticDemoLandmarks(targetId, 0.5, 'flawed')
      );
      expect(Number.isFinite(flawed.overallScore)).toBe(true);
      expect(flawed.overallScore).toBeLessThan(perfect.overallScore - 20);
      expect(flawed.overallScore, `${targetId} flawed score`).toBeLessThan(70);
      expect(flawed.status).toBe('adjust');
      expect(flawed.metrics.some((m) => !m.passed)).toBe(true);
      expect(flawed.coachingTips.length).toBeGreaterThanOrEqual(1);
      for (const tip of flawed.coachingTips) {
        expect(tip.zh.length).toBeGreaterThan(0);
        expect(tip.en.length).toBeGreaterThan(0);
        expect(tip.ko.length).toBeGreaterThan(0);
      }
    }
  });

  it('never emits NaN or throws on empty, partial, or corrupted landmark arrays', () => {
    const weirdCases: PoseLandmark2D[][] = [
      [],
      [{ x: 0.2, y: 0.3 }],
      Array.from({ length: 33 }, () => ({ x: Number.NaN, y: Number.POSITIVE_INFINITY })),
    ];
    for (const targetId of ALL_TARGET_IDS) {
      for (const lm of weirdCases) {
        const res = evaluateKukkiwonPose(targetId, lm);
        expect(Number.isFinite(res.overallScore)).toBe(true);
        for (const m of res.metrics) {
          expect(Number.isFinite(m.measuredDeg)).toBe(true);
        }
      }
    }
  });
});
