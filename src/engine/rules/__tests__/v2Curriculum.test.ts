import { describe, expect, it } from 'vitest';
import type { BeltRankId, LocalizedText } from '../../../types/taekwondo';
import { POOMSAE_LIST } from '../../../data/poomsae';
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
  SIMSA_EXAMS,
} from '../../../data/curriculum';
import {
  BELT_DRILLS,
  BLOCK_MOVES,
  COMBAT_MOVE_LABELS,
  COMBO_CATALOG,
  FEINT_MOVES,
  FOOTWORK_MOVES,
  getComboById,
} from '../../../data/combatCurriculum';

function expectLocalizedText(text: LocalizedText | undefined, ctx: string) {
  expect(text, `${ctx} defined`).toBeDefined();
  expect(text!.zh.trim().length, `${ctx}.zh`).toBeGreaterThan(0);
  expect(text!.en.trim().length, `${ctx}.en`).toBeGreaterThan(0);
  expect(text!.ko.trim().length, `${ctx}.ko`).toBeGreaterThan(0);
}

describe('v2.0 Complete 10-Geup + 9-Dan Belt Progression & Trilingual Integrity', () => {
  it('defines ALL 10 Geup ranks (incl. intermediate striped belts) + 9 Dan ranks with full ZH/EN/KO fields', () => {
    const geupIds: BeltRankId[] = [
      '10-geup',
      '9-geup',
      '8-geup',
      '7-geup',
      '6-geup',
      '5-geup',
      '4-geup',
      '3-geup',
      '2-geup',
      '1-geup',
    ];
    const stripedGeups: BeltRankId[] = [
      '9-geup',
      '7-geup',
      '5-geup',
      '3-geup',
      '1-geup',
    ];

    expect(BELT_RANKS).toHaveLength(19);
    expect(BELT_RANKS.filter((b) => b.tier === 'geup').map((b) => b.id)).toEqual(
      geupIds
    );
    expect(BELT_RANKS.filter((b) => b.tier === 'dan')).toHaveLength(9);

    for (const sid of stripedGeups) {
      const belt = getBeltById(sid);
      expect(belt?.stripeColor, `${sid} stripeColor`).toBeTruthy();
    }

    for (const belt of BELT_RANKS) {
      expect(belt.chineseName?.trim().length, `${belt.id} chineseName`).toBeGreaterThan(0);
      expect(belt.shortNameZh?.trim().length, `${belt.id} shortNameZh`).toBeGreaterThan(0);
      expect(belt.titleZh?.trim().length, `${belt.id} titleZh`).toBeGreaterThan(0);
      expect(belt.titleKo?.trim().length, `${belt.id} titleKo`).toBeGreaterThan(0);
      expect(belt.philosophyZh?.trim().length, `${belt.id} philosophyZh`).toBeGreaterThan(0);
      expect(belt.philosophyKo?.trim().length, `${belt.id} philosophyKo`).toBeGreaterThan(0);
      expect(belt.unlocksZh?.length, `${belt.id} unlocksZh`).toBe(belt.unlocks.length);
      expect(belt.unlocksKo?.length, `${belt.id} unlocksKo`).toBe(belt.unlocks.length);
    }
  });

  it('populates complete ZH & KO localization on all 17 Poomsae forms and all 404 canonical steps', () => {
    let totalSteps = 0;
    for (const form of POOMSAE_LIST) {
      expect(form.isFullSequence, `${form.id} isFullSequence`).toBe(true);
      expect(form.nameZh?.trim().length, `${form.id} nameZh`).toBeGreaterThan(0);
      expect(form.requiredBeltLabelZh?.trim().length).toBeGreaterThan(0);
      expect(form.requiredBeltLabelKo?.trim().length).toBeGreaterThan(0);
      expect(form.yeonmuseonNameZh?.trim().length).toBeGreaterThan(0);
      expect(form.yeonmuseonNameKo?.trim().length).toBeGreaterThan(0);
      expect(form.philosophyZh?.trim().length).toBeGreaterThan(0);
      expect(form.philosophyKo?.trim().length).toBeGreaterThan(0);
      expect(form.summaryZh?.trim().length).toBeGreaterThan(0);
      expect(form.summaryKo?.trim().length).toBeGreaterThan(0);
      expect(form.judgeFocusZh?.length).toBeGreaterThan(0);
      expect(form.judgeFocusKo?.length).toBeGreaterThan(0);

      if (form.trigram) {
        expect(form.trigram.zh?.trim().length).toBeGreaterThan(0);
        expect(form.trigram.elementZh?.trim().length).toBeGreaterThan(0);
        expect(form.trigram.elementKo?.trim().length).toBeGreaterThan(0);
        expect(form.trigram.meaningZh?.trim().length).toBeGreaterThan(0);
        expect(form.trigram.meaningKo?.trim().length).toBeGreaterThan(0);
      }

      for (const step of form.steps) {
        totalSteps += 1;
        expect(step.stanceZh?.trim().length, `${form.id}#${step.stepNumber} stanceZh`).toBeGreaterThan(0);
        expect(step.techniqueZh?.trim().length, `${form.id}#${step.stepNumber} techniqueZh`).toBeGreaterThan(0);
        expect(step.keyCheckpointsZh?.length, `${form.id}#${step.stepNumber} checkpointsZh`).toBeGreaterThan(0);
        expect(step.keyCheckpointsKo?.length, `${form.id}#${step.stepNumber} checkpointsKo`).toBeGreaterThan(0);
        if (step.secondaryTechniqueId) {
          expect(step.secondaryTechniqueZh?.trim().length, `${form.id}#${step.stepNumber} secZh`).toBeGreaterThan(0);
          expect(step.secondaryTechniqueKo?.trim().length, `${form.id}#${step.stepNumber} secKo`).toBeGreaterThan(0);
        }
        for (const err of step.commonErrors) {
          expect(err.descZh?.trim().length).toBeGreaterThan(0);
          expect(err.descKo?.trim().length).toBeGreaterThan(0);
        }
      }
    }
    expect(totalSteps).toBe(404);
  });

  it('populates complete ZH & KO localization on Codex, Rules, Referee Scenarios, Simsa Exams, and Daily Quests', () => {
    for (const cat of TECHNIQUE_CATEGORIES) {
      expect(cat.chinese?.trim().length).toBeGreaterThan(0);
      expect(cat.descriptionZh?.trim().length).toBeGreaterThan(0);
      expect(cat.descriptionKo?.trim().length).toBeGreaterThan(0);
    }
    for (const tech of TECHNIQUES) {
      expect(tech.chinese?.trim().length, `${tech.id} chinese`).toBeGreaterThan(0);
      expect(tech.descriptionZh?.trim().length).toBeGreaterThan(0);
      expect(tech.descriptionKo?.trim().length).toBeGreaterThan(0);
      expect(tech.biomechanicsZh?.length).toBeGreaterThan(0);
      expect(tech.biomechanicsKo?.length).toBeGreaterThan(0);
      expect(tech.commonErrorsZh?.length).toBeGreaterThan(0);
      expect(tech.commonErrorsKo?.length).toBeGreaterThan(0);
    }
    for (const tri of PALGWAE_TRIGRAMS) {
      expect(tri.chinese?.trim().length).toBeGreaterThan(0);
      expect(tri.elementZh?.trim().length).toBeGreaterThan(0);
      expect(tri.elementKo?.trim().length).toBeGreaterThan(0);
      expect(tri.philosophyZh?.trim().length).toBeGreaterThan(0);
      expect(tri.philosophyKo?.trim().length).toBeGreaterThan(0);
      expect(tri.poomsaeNameZh?.trim().length).toBeGreaterThan(0);
      expect(tri.poomsaeNameKo?.trim().length).toBeGreaterThan(0);
    }
    for (const tenet of TAEKWONDO_TENETS) {
      expect(tenet.chinese?.trim().length).toBeGreaterThan(0);
      expect(tenet.meaningZh?.trim().length).toBeGreaterThan(0);
      expect(tenet.meaningKo?.trim().length).toBeGreaterThan(0);
      expect(tenet.dojangApplicationZh?.trim().length).toBeGreaterThan(0);
      expect(tenet.dojangApplicationKo?.trim().length).toBeGreaterThan(0);
    }

    for (const r of KYORUGI_POINT_VALUES) {
      expect(r.nameZh?.trim().length).toBeGreaterThan(0);
      expect(r.descriptionZh?.trim().length).toBeGreaterThan(0);
      expect(r.descriptionKo?.trim().length).toBeGreaterThan(0);
    }
    for (const g of GAMJEOM_RULES) {
      expect(g.nameZh?.trim().length).toBeGreaterThan(0);
      expect(g.descriptionZh?.trim().length).toBeGreaterThan(0);
      expect(g.descriptionKo?.trim().length).toBeGreaterThan(0);
    }
    for (const w of OLYMPIC_WEIGHT_CLASSES) {
      expect(w.labelZh?.trim().length).toBeGreaterThan(0);
      expect(w.labelKo?.trim().length).toBeGreaterThan(0);
      expect(w.archetypeNoteZh?.trim().length).toBeGreaterThan(0);
      expect(w.archetypeNoteKo?.trim().length).toBeGreaterThan(0);
    }
    for (const c of REFEREE_COMMANDS) {
      expect(c.chinese?.trim().length).toBeGreaterThan(0);
      expect(c.contextZh?.trim().length).toBeGreaterThan(0);
      expect(c.contextKo?.trim().length).toBeGreaterThan(0);
      expect(c.handSignalZh?.trim().length).toBeGreaterThan(0);
      expect(c.handSignalKo?.trim().length).toBeGreaterThan(0);
    }
    for (const s of REFEREE_SCENARIOS) {
      expect(s.titleZh?.trim().length, `${s.id} titleZh`).toBeGreaterThan(0);
      expect(s.titleKo?.trim().length, `${s.id} titleKo`).toBeGreaterThan(0);
      expect(s.situationZh?.trim().length).toBeGreaterThan(0);
      expect(s.situationKo?.trim().length).toBeGreaterThan(0);
      expect(s.questionZh?.trim().length).toBeGreaterThan(0);
      expect(s.questionKo?.trim().length).toBeGreaterThan(0);
      expect(s.explanationZh?.trim().length).toBeGreaterThan(0);
      expect(s.explanationKo?.trim().length).toBeGreaterThan(0);
      expect(s.visualCue.actionLabelZh?.trim().length).toBeGreaterThan(0);
      expect(s.visualCue.actionLabelKo?.trim().length).toBeGreaterThan(0);
      for (const opt of s.options) {
        expect(opt.labelZh?.trim().length).toBeGreaterThan(0);
        expect(opt.labelKo?.trim().length).toBeGreaterThan(0);
      }
    }
    for (const guide of POOMSAE_DEDUCTION_GUIDE) {
      expect(guide.titleZh?.trim().length).toBeGreaterThan(0);
      expect(guide.titleKo?.trim().length).toBeGreaterThan(0);
      expect(guide.descriptionZh?.trim().length).toBeGreaterThan(0);
      expect(guide.descriptionKo?.trim().length).toBeGreaterThan(0);
      expect(guide.examplesZh?.length).toBeGreaterThan(0);
      expect(guide.examplesKo?.length).toBeGreaterThan(0);
    }

    for (const exam of SIMSA_EXAMS) {
      expect(exam.titleZh?.trim().length, `${exam.id} titleZh`).toBeGreaterThan(0);
      for (const q of exam.questions) {
        expect(q.promptZh?.trim().length).toBeGreaterThan(0);
        expect(q.promptKo?.trim().length).toBeGreaterThan(0);
        expect(q.optionsZh?.length).toBe(q.options.length);
        expect(q.optionsKo?.length).toBe(q.options.length);
        expect(q.explanationZh?.trim().length).toBeGreaterThan(0);
        expect(q.explanationKo?.trim().length).toBeGreaterThan(0);
      }
    }
    for (const quest of DAILY_QUESTS) {
      expect(quest.titleZh?.trim().length).toBeGreaterThan(0);
      expect(quest.titleKo?.trim().length).toBeGreaterThan(0);
      expect(quest.descriptionZh?.trim().length).toBeGreaterThan(0);
      expect(quest.descriptionKo?.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('v2.0 Combat Curriculum (9 Footworks, 3 Feints, 3-Zone Blocks, Combos & Belt Drills)', () => {
  it('defines all 9 Taekwondo footwork moves, 3 feints, and 3-zone blocks cleanly in ZH/EN/KO', () => {
    expect(FOOTWORK_MOVES).toHaveLength(9);
    expect(new Set(FOOTWORK_MOVES.map((m) => m.id)).size).toBe(9);
    for (const fw of FOOTWORK_MOVES) {
      expectLocalizedText(fw.name, `fw:${fw.id}.name`);
      expectLocalizedText(fw.purpose, `fw:${fw.id}.purpose`);
      expectLocalizedText(fw.tacticalTip, `fw:${fw.id}.tip`);
      expect(fw.hangul.length).toBeGreaterThan(0);
      expect(getBeltById(fw.beltLevel)).toBeDefined();
    }

    expect(FEINT_MOVES).toHaveLength(3);
    for (const fn of FEINT_MOVES) {
      expectLocalizedText(fn.name, `feint:${fn.id}.name`);
      expectLocalizedText(fn.purpose, `feint:${fn.id}.purpose`);
      expectLocalizedText(fn.tacticalTip, `feint:${fn.id}.tip`);
      expect(fn.hangul.length).toBeGreaterThan(0);
    }

    expect(BLOCK_MOVES).toHaveLength(3);
    expect(BLOCK_MOVES.map((b) => b.zone).sort()).toEqual(['high', 'low', 'mid']);
    for (const blk of BLOCK_MOVES) {
      expectLocalizedText(blk.name, `block:${blk.id}.name`);
      expectLocalizedText(blk.description, `block:${blk.id}.desc`);
      expectLocalizedText(blk.biomechanics, `block:${blk.id}.bio`);
      expect(blk.countersAttacks.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('defines 12+ belt-exam kick combos and progressive drills spanning ALL 10 Geup ranks + Dan ranks', () => {
    expect(COMBO_CATALOG.length).toBeGreaterThanOrEqual(12);
    for (const combo of COMBO_CATALOG) {
      expectLocalizedText(combo.name, `combo:${combo.id}.name`);
      expectLocalizedText(combo.tacticalGoal, `combo:${combo.id}.goal`);
      expectLocalizedText(combo.coachingCue, `combo:${combo.id}.cue`);
      expect(getBeltById(combo.beltLevel)).toBeDefined();
      expect(combo.sequence.length).toBeGreaterThanOrEqual(2);
      for (const moveId of combo.sequence) {
        expect(COMBAT_MOVE_LABELS[moveId], `${combo.id} move ${moveId}`).toBeDefined();
        expectLocalizedText(COMBAT_MOVE_LABELS[moveId].name, `label:${moveId}`);
      }
    }

    const expectedGeups: BeltRankId[] = [
      '10-geup',
      '9-geup',
      '8-geup',
      '7-geup',
      '6-geup',
      '5-geup',
      '4-geup',
      '3-geup',
      '2-geup',
      '1-geup',
    ];
    const coveredBelts = new Set(BELT_DRILLS.map((d) => d.beltLevel));
    for (const g of expectedGeups) {
      expect(coveredBelts.has(g), `BELT_DRILLS covers ${g}`).toBe(true);
    }
    expect(coveredBelts.has('1-dan')).toBe(true);

    const pillars = new Set(BELT_DRILLS.map((d) => d.pillar));
    expect(pillars).toEqual(new Set(['footwork', 'blocking', 'combo']));

    for (const drill of BELT_DRILLS) {
      expectLocalizedText(drill.name, `drill:${drill.id}.name`);
      expectLocalizedText(drill.description, `drill:${drill.id}.desc`);
      expectLocalizedText(drill.objective, `drill:${drill.id}.obj`);
      expect(getBeltById(drill.beltLevel)).toBeDefined();
      expect(drill.requiredMoves.length).toBeGreaterThan(0);
      for (const m of drill.requiredMoves) {
        expect(COMBAT_MOVE_LABELS[m], `${drill.id} move ${m}`).toBeDefined();
      }
      if (drill.comboId) {
        expect(getComboById(drill.comboId), `${drill.id} comboId`).toBeDefined();
      }
    }
  });
});
