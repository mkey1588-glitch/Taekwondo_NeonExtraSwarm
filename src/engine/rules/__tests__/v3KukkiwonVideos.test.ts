import { describe, expect, it } from 'vitest';
import type { KukkiwonPhaseKey, KukkiwonVideoRef } from '../../../types/taekwondo';
import {
  COMBAT_KUKKIWON_VIDEOS,
  POOMSAE_KUKKIWON_VIDEOS,
  TECHNIQUE_KUKKIWON_VIDEOS,
  VERIFIED_KUKKIWON_VIDEO_IDS,
  createComboVideoRef,
  getCombatMoveVideoRef,
  getPoomsaeVideoRef,
  getTechniqueVideoRef,
} from '../../../data/kukkiwonVideos';
import { DAN_FORMS, POOMSAE_LIST, TAEGEUK_FORMS } from '../../../data/poomsae';
import { TECHNIQUES } from '../../../data/techniques';
import {
  BLOCK_MOVES,
  COMBO_CATALOG,
  FEINT_MOVES,
  FOOTWORK_MOVES,
} from '../../../data/combatCurriculum';

const EXPECTED_PHASE_ORDER: readonly KukkiwonPhaseKey[] = [
  'chamber',
  'rotation',
  'impact',
  'rechamber',
];

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const VERIFIED_ID_SET = new Set<string>(VERIFIED_KUKKIWON_VIDEO_IDS);

function assertValidKukkiwonVideoRef(
  ref: KukkiwonVideoRef | undefined,
  contextLabel: string
): void {
  expect(ref, `${contextLabel} must define kukkiwonVideo`).toBeDefined();
  if (!ref) return;

  expect(ref.officialChannel, `${contextLabel} officialChannel`).toContain('KUKKIWON');
  expect(ref.youtubeUrl, `${contextLabel} youtubeUrl`).toMatch(
    /^https:\/\/www\.youtube\.com\/(watch\?v=[A-Za-z0-9_-]{11}|results\?search_query=)/
  );

  expect(ref.titleKo.trim().length, `${contextLabel} titleKo`).toBeGreaterThan(2);
  expect(ref.titleEn.trim().length, `${contextLabel} titleEn`).toBeGreaterThan(2);
  expect(ref.titleZh.trim().length, `${contextLabel} titleZh`).toBeGreaterThan(2);

  expect(ref.verified, `${contextLabel} verified`).toBe(true);
  expect(ref.videoId, `${contextLabel} videoId`).toBeDefined();
  if (ref.videoId) {
    expect(ref.videoId, `${contextLabel} videoId format`).toMatch(YOUTUBE_ID_REGEX);
    expect(
      VERIFIED_ID_SET.has(ref.videoId),
      `${contextLabel} videoId ${ref.videoId} must belong to verified @kukkiwonpr allowlist`
    ).toBe(true);
    expect(ref.youtubeUrl, `${contextLabel} watch url matches videoId`).toBe(
      `https://www.youtube.com/watch?v=${ref.videoId}`
    );
  }

  if (ref.referenceNote) {
    expect(ref.referenceNote.zh.trim().length, `${contextLabel} referenceNote.zh`).toBeGreaterThan(4);
    expect(ref.referenceNote.en.trim().length, `${contextLabel} referenceNote.en`).toBeGreaterThan(4);
    expect(ref.referenceNote.ko.trim().length, `${contextLabel} referenceNote.ko`).toBeGreaterThan(4);
  }

  // Strictly 4 Kukkiwon biomechanical phases in order covering [0, 1]
  expect(ref.phases, `${contextLabel} phases count`).toHaveLength(4);
  expect(
    ref.phases.map((p) => p.phaseKey),
    `${contextLabel} phase order`
  ).toEqual(EXPECTED_PHASE_ORDER);

  expect(ref.phases[0].startRatio, `${contextLabel} phase 0 start`).toBe(0);
  expect(ref.phases[3].endRatio, `${contextLabel} phase 3 end`).toBe(1);

  for (let i = 0; i < ref.phases.length; i++) {
    const phase = ref.phases[i];
    expect(phase.startRatio, `${contextLabel} phase ${phase.phaseKey} startRatio >= 0`).toBeGreaterThanOrEqual(0);
    expect(phase.endRatio, `${contextLabel} phase ${phase.phaseKey} endRatio <= 1`).toBeLessThanOrEqual(1);
    expect(
      phase.startRatio < phase.endRatio,
      `${contextLabel} phase ${phase.phaseKey} startRatio < endRatio`
    ).toBe(true);
    if (i > 0) {
      expect(
        phase.startRatio,
        `${contextLabel} phase ${phase.phaseKey} contiguous with previous phase`
      ).toBeCloseTo(ref.phases[i - 1].endRatio, 6);
    }

    expect(phase.label.zh.trim().length, `${contextLabel} phase ${phase.phaseKey} label.zh`).toBeGreaterThan(0);
    expect(phase.label.en.trim().length, `${contextLabel} phase ${phase.phaseKey} label.en`).toBeGreaterThan(0);
    expect(phase.label.ko.trim().length, `${contextLabel} phase ${phase.phaseKey} label.ko`).toBeGreaterThan(0);

    expect(phase.cue.zh.trim().length, `${contextLabel} phase ${phase.phaseKey} cue.zh`).toBeGreaterThan(4);
    expect(phase.cue.en.trim().length, `${contextLabel} phase ${phase.phaseKey} cue.en`).toBeGreaterThan(4);
    expect(phase.cue.ko.trim().length, `${contextLabel} phase ${phase.phaseKey} cue.ko`).toBeGreaterThan(4);
  }
}

describe('v3.0 Official Kukkiwon Video Reference & Biomechanical Breakdowns', () => {
  it('maintains 20 unique, well-formed verified official @kukkiwonpr YouTube video IDs', () => {
    expect(VERIFIED_KUKKIWON_VIDEO_IDS).toHaveLength(20);
    expect(new Set(VERIFIED_KUKKIWON_VIDEO_IDS).size).toBe(20);
    for (const id of VERIFIED_KUKKIWON_VIDEO_IDS) {
      expect(id).toMatch(YOUTUBE_ID_REGEX);
    }
  });

  it('provides 17 unique verified official Kukkiwon Poomsae videos wired onto POOMSAE_LIST', () => {
    expect(TAEGEUK_FORMS).toHaveLength(8);
    expect(DAN_FORMS).toHaveLength(9);
    expect(POOMSAE_LIST).toHaveLength(17);

    const seenPoomsaeVideoIds = new Set<string>();
    for (const form of POOMSAE_LIST) {
      expect(
        POOMSAE_KUKKIWON_VIDEOS[form.id],
        `POOMSAE_KUKKIWON_VIDEOS missing direct key for ${form.id}`
      ).toBeDefined();
      assertValidKukkiwonVideoRef(form.kukkiwonVideo, `Poomsae ${form.id}`);
      expect(getPoomsaeVideoRef(form.id)).toEqual(form.kukkiwonVideo);
      if (form.kukkiwonVideo?.videoId) {
        seenPoomsaeVideoIds.add(form.kukkiwonVideo.videoId);
      }
    }

    // All 17 Kukkiwon Poomsae have their own distinct official video
    expect(seenPoomsaeVideoIds.size).toBe(17);
  });

  it('wires verified Kukkiwon videos and 4-phase breakdowns onto all 41 Codex TECHNIQUES', () => {
    expect(TECHNIQUES).toHaveLength(41);

    for (const tech of TECHNIQUES) {
      expect(
        TECHNIQUE_KUKKIWON_VIDEOS[tech.id],
        `TECHNIQUE_KUKKIWON_VIDEOS missing direct key for ${tech.id}`
      ).toBeDefined();
      assertValidKukkiwonVideoRef(tech.kukkiwonVideo, `Technique ${tech.id}`);
      expect(getTechniqueVideoRef(tech.id)).toEqual(tech.kukkiwonVideo);
    }
  });

  it('wires verified Kukkiwon videos onto all 9 Footworks, 3 Feints, 3 Blocks, 9 Attacks, and 14 Combos', () => {
    expect(FOOTWORK_MOVES).toHaveLength(9);
    for (const fw of FOOTWORK_MOVES) {
      expect(COMBAT_KUKKIWON_VIDEOS[fw.id], `Missing combat video key ${fw.id}`).toBeDefined();
      assertValidKukkiwonVideoRef(fw.kukkiwonVideo, `Footwork ${fw.id}`);
      expect(getCombatMoveVideoRef(fw.id)).toEqual(fw.kukkiwonVideo);
    }

    expect(FEINT_MOVES).toHaveLength(3);
    for (const feint of FEINT_MOVES) {
      expect(COMBAT_KUKKIWON_VIDEOS[feint.id], `Missing combat video key ${feint.id}`).toBeDefined();
      assertValidKukkiwonVideoRef(feint.kukkiwonVideo, `Feint ${feint.id}`);
      expect(getCombatMoveVideoRef(feint.id)).toEqual(feint.kukkiwonVideo);
    }

    expect(BLOCK_MOVES).toHaveLength(3);
    for (const block of BLOCK_MOVES) {
      expect(COMBAT_KUKKIWON_VIDEOS[block.id], `Missing combat video key ${block.id}`).toBeDefined();
      assertValidKukkiwonVideoRef(block.kukkiwonVideo, `Block ${block.id}`);
      expect(getCombatMoveVideoRef(block.id)).toEqual(block.kukkiwonVideo);
    }

    const combatAttackIds = [
      'punch',
      'ap-chagi',
      'cut-kick',
      'dollyeo-chagi',
      'double-roundhouse',
      'naeryeo-chagi',
      'dwit-chagi',
      'tornado-kick',
      'dwi-huryeo-chagi',
    ];
    for (const attackId of combatAttackIds) {
      expect(COMBAT_KUKKIWON_VIDEOS[attackId], `Missing attack video key ${attackId}`).toBeDefined();
      assertValidKukkiwonVideoRef(getCombatMoveVideoRef(attackId), `Attack ${attackId}`);
    }

    expect(COMBO_CATALOG).toHaveLength(14);
    for (const combo of COMBO_CATALOG) {
      expect(COMBAT_KUKKIWON_VIDEOS[combo.id], `Missing combo video key ${combo.id}`).toBeDefined();
      assertValidKukkiwonVideoRef(combo.kukkiwonVideo, `Combo ${combo.id}`);
      expect(getCombatMoveVideoRef(combo.id)).toEqual(combo.kukkiwonVideo);
    }
  });

  it('handles dynamic combo video creation and safe verified fallbacks for unknown IDs', () => {
    const customCombo = createComboVideoRef(
      '돌려차기 후 뒤차기',
      'Roundhouse to Back Kick',
      '横踢接后踢',
      '1st Dan'
    );
    assertValidKukkiwonVideoRef(customCombo, 'Dynamic createComboVideoRef');

    assertValidKukkiwonVideoRef(getPoomsaeVideoRef('unknown-form'), 'Fallback Poomsae');
    assertValidKukkiwonVideoRef(getTechniqueVideoRef('unknown-tech'), 'Fallback Technique');
    assertValidKukkiwonVideoRef(getCombatMoveVideoRef('unknown-move'), 'Fallback Combat Move');
  });
});
