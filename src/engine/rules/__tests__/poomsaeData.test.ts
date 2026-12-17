import { describe, expect, it } from 'vitest';
import {
  CANONICAL_STANCE_IDS,
  CANONICAL_TECHNIQUE_IDS,
  DAN_FORMS,
  getPoomsaeById,
  POOMSAE_LIST,
  TAEGEUK_FORMS,
} from '../../../data/poomsae';
import {
  PALGWAE_TRIGRAMS,
  TAEKWONDO_TENETS,
  TECHNIQUE_CATEGORIES,
  TECHNIQUES,
} from '../../../data/techniques';
import {
  GAMJEOM_RULES,
  KYORUGI_POINT_VALUES,
  OLYMPIC_WEIGHT_CLASSES,
  POOMSAE_DEDUCTION_GUIDE,
  REFEREE_COMMANDS,
  REFEREE_SCENARIOS,
} from '../../../data/kyorugiRules';
import {
  BELT_RANKS,
  DAILY_QUESTS,
  getBeltById,
  getNextBelt,
  SIMSA_EXAMS,
} from '../../../data/curriculum';

describe('Kukkiwon Poomsae Data Integrity', () => {
  it('exposes all 17 official Kukkiwon forms (8 Taegeuk + 9 Dan)', () => {
    expect(TAEGEUK_FORMS).toHaveLength(8);
    expect(DAN_FORMS).toHaveLength(9);
    expect(POOMSAE_LIST).toHaveLength(17);

    const uniqueIds = new Set(POOMSAE_LIST.map((f) => f.id));
    expect(uniqueIds.size).toBe(17);

    for (const form of POOMSAE_LIST) {
      expect(getPoomsaeById(form.id)).toBe(form);
    }
  });

  it('matches exact official Kukkiwon movement counts and Kihap placements for Taegeuk 1–8', () => {
    const expected: Array<{
      id: string;
      moves: number;
      kihaps: number[];
      trigram: string;
    }> = [
      { id: 'taegeuk-1', moves: 18, kihaps: [18], trigram: '☰' },
      { id: 'taegeuk-2', moves: 18, kihaps: [18], trigram: '☱' },
      { id: 'taegeuk-3', moves: 20, kihaps: [20], trigram: '☲' },
      { id: 'taegeuk-4', moves: 20, kihaps: [20], trigram: '☳' },
      { id: 'taegeuk-5', moves: 20, kihaps: [20], trigram: '☴' },
      { id: 'taegeuk-6', moves: 19, kihaps: [12], trigram: '☵' },
      { id: 'taegeuk-7', moves: 25, kihaps: [25], trigram: '☶' },
      { id: 'taegeuk-8', moves: 27, kihaps: [19, 27], trigram: '☷' },
    ];

    for (const spec of expected) {
      const form = getPoomsaeById(spec.id);
      expect(form).toBeDefined();
      expect(form!.isFullSequence).toBe(true);
      expect(form!.movementCount).toBe(spec.moves);
      expect(form!.steps).toHaveLength(spec.moves);
      expect(form!.kihapSteps).toEqual(spec.kihaps);
      expect(form!.trigram?.symbol).toBe(spec.trigram);

      const stepKihaps = form!.steps
        .filter((s) => s.isKihap)
        .map((s) => s.stepNumber);
      expect(stepKihaps).toEqual(spec.kihaps);
    }
  });

  it('matches exact Kukkiwon full canonical specs for all 9 Dan forms (Koryo–Ilyeo) and 404 total movements', () => {
    const expectedDan: Array<{
      id: string;
      moves: number;
      kihaps: number[];
      glyph: string;
    }> = [
      { id: 'koryo', moves: 30, kihaps: [16, 30], glyph: '士' },
      { id: 'keumgang', moves: 27, kihaps: [13, 27], glyph: '山' },
      { id: 'taebaek', moves: 26, kihaps: [12, 26], glyph: '工' },
      { id: 'pyongwon', moves: 21, kihaps: [10, 21], glyph: '一' },
      { id: 'sipjin', moves: 28, kihaps: [15, 28], glyph: '十' },
      { id: 'jitae', moves: 28, kihaps: [14, 28], glyph: 'ㅗ' },
      { id: 'chonkwon', moves: 27, kihaps: [13, 27], glyph: 'ㅜ' },
      { id: 'hansoo', moves: 27, kihaps: [15, 27], glyph: '水' },
      { id: 'ilyeo', moves: 23, kihaps: [12, 23], glyph: '卍' },
    ];

    for (const spec of expectedDan) {
      const form = getPoomsaeById(spec.id);
      expect(form, `Missing Dan form ${spec.id}`).toBeDefined();
      expect(form!.isFullSequence, `${spec.id} isFullSequence`).toBe(true);
      expect(form!.movementCount, `${spec.id} movementCount`).toBe(spec.moves);
      expect(form!.steps, `${spec.id} steps length`).toHaveLength(spec.moves);
      expect(form!.kihapSteps, `${spec.id} kihapSteps`).toEqual(spec.kihaps);
      expect(form!.yeonmuseonGlyph, `${spec.id} glyph`).toBe(spec.glyph);

      const stepKihaps = form!.steps
        .filter((s) => s.isKihap)
        .map((s) => s.stepNumber);
      expect(stepKihaps, `${spec.id} step isKihap markers`).toEqual(spec.kihaps);
    }

    const totalMovements = POOMSAE_LIST.reduce((sum, f) => sum + f.steps.length, 0);
    expect(totalMovements).toBe(404);
  });

  it('validates normalized Yeonmuseon floor coordinates, directions, and canonical IDs across all 17 forms (404 steps)', () => {
    const validStances = new Set<string>(CANONICAL_STANCE_IDS);
    const validTechniques = new Set<string>(CANONICAL_TECHNIQUE_IDS);

    for (const form of POOMSAE_LIST) {
      expect(form.isFullSequence).toBe(true);
      expect(form.steps).toHaveLength(form.movementCount);
      form.steps.forEach((step, index) => {
        expect(step.stepNumber).toBe(index + 1);
        expect(step.floorX).toBeGreaterThanOrEqual(0);
        expect(step.floorX).toBeLessThanOrEqual(100);
        expect(step.floorY).toBeGreaterThanOrEqual(0);
        expect(step.floorY).toBeLessThanOrEqual(100);
        expect(step.directionDeg).toBeGreaterThanOrEqual(0);
        expect(step.directionDeg).toBeLessThan(360);
        expect(validStances.has(step.stanceId), `${form.id}#${step.stepNumber} stance ${step.stanceId}`).toBe(true);
        expect(validTechniques.has(step.techniqueId), `${form.id}#${step.stepNumber} tech ${step.techniqueId}`).toBe(true);
        if (step.secondaryTechniqueId) {
          expect(
            validTechniques.has(step.secondaryTechniqueId),
            `${form.id}#${step.stepNumber} secondary ${step.secondaryTechniqueId}`
          ).toBe(true);
        }
        expect(step.stanceKo.length).toBeGreaterThan(0);
        expect(step.techniqueKo.length).toBeGreaterThan(0);
        expect(step.keyCheckpoints.length).toBeGreaterThan(0);
      });

      const stepKihaps = form.steps
        .filter((s) => s.isKihap)
        .map((s) => s.stepNumber);
      expect(stepKihaps).toEqual(form.kihapSteps);
    }
  });
});

describe('Codex, Rules, and Curriculum Integrity', () => {
  it('provides 35+ authentic techniques across all 5 categories, 8 trigrams, and 5 tenets', () => {
    expect(TECHNIQUES.length).toBeGreaterThanOrEqual(35);
    expect(TECHNIQUE_CATEGORIES).toHaveLength(5);
    expect(PALGWAE_TRIGRAMS).toHaveLength(8);
    expect(TAEKWONDO_TENETS).toHaveLength(5);

    for (const cat of TECHNIQUE_CATEGORIES) {
      const count = TECHNIQUES.filter((t) => t.category === cat.id).length;
      expect(count).toBeGreaterThanOrEqual(5);
    }

    for (const trigram of PALGWAE_TRIGRAMS) {
      expect(getPoomsaeById(trigram.poomsaeId)).toBeDefined();
    }
  });

  it('provides complete WT Kyorugi rules, 8 Olympic weight classes, commands, and 15+ Referee scenarios', () => {
    expect(KYORUGI_POINT_VALUES.length).toBeGreaterThanOrEqual(6);
    expect(GAMJEOM_RULES.length).toBeGreaterThanOrEqual(8);
    expect(OLYMPIC_WEIGHT_CLASSES).toHaveLength(8);
    expect(
      OLYMPIC_WEIGHT_CLASSES.filter((w) => w.division === 'men')
    ).toHaveLength(4);
    expect(
      OLYMPIC_WEIGHT_CLASSES.filter((w) => w.division === 'women')
    ).toHaveLength(4);
    expect(REFEREE_COMMANDS.length).toBeGreaterThanOrEqual(10);
    expect(REFEREE_SCENARIOS.length).toBeGreaterThanOrEqual(15);
    expect(POOMSAE_DEDUCTION_GUIDE.length).toBeGreaterThanOrEqual(5);

    for (const scenario of REFEREE_SCENARIOS) {
      const hasCorrect = scenario.options.some(
        (opt) => opt.id === scenario.correctOptionId
      );
      expect(hasCorrect).toBe(true);
    }
  });

  it('provides complete 10th Geup -> 9th Dan belt ladder, Simsa exams, and Daily Quests', () => {
    expect(BELT_RANKS).toHaveLength(19);
    expect(BELT_RANKS[0].id).toBe('10-geup');
    expect(BELT_RANKS[18].id).toBe('9-dan');
    expect(getBeltById('8-geup')?.koreanName).toContain('8급');
    expect(getBeltById('1-dan')?.koreanName).toContain('1단');
    expect(getNextBelt('1-geup')?.id).toBe('1-dan');
    expect(getNextBelt('9-dan')).toBeUndefined();

    expect(SIMSA_EXAMS.length).toBeGreaterThanOrEqual(10);
    for (const exam of SIMSA_EXAMS) {
      expect(getBeltById(exam.targetBeltId)).toBeDefined();
      expect(getPoomsaeById(exam.requiredPoomsaeId)).toBeDefined();
      expect(exam.questions.length).toBeGreaterThanOrEqual(6);
      for (const q of exam.questions) {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
      }
    }

    expect(DAILY_QUESTS.length).toBeGreaterThanOrEqual(5);
  });
});
