import { describe, expect, it } from 'vitest';
import {
  PROFILE_BACKUP_SCHEMA_VERSION,
  createInitialDojangState,
  parseAndSanitizeProfileBackup,
  serializeProfileBackup,
} from '../useDojangStore';

describe('useDojangStore JSON Profile Backup & Restore', () => {
  it('exports a valid v6 DojangProfileBackup JSON and round-trips all fields cleanly', () => {
    const state = {
      ...createInitialDojangState(),
      locale: 'zh' as const,
      playerName: '李明轩 Sabum',
      currentBeltId: '2-dan' as const,
      xp: 8420,
      streakDays: 14,
      olympicRating: 1580,
      worldRankingPoints: 320,
      olympicMedals: [
        {
          id: 'medal-1',
          weightClassId: 'm-68',
          weightClassLabel: { zh: '男子 -68kg', en: 'M -68kg', ko: '남자 -68kg' },
          medal: 'gold' as const,
          worldRankingPointsEarned: 200,
          earnedAt: '2026-12-17T00:00:00.000Z',
          finalsScore: '2-0 (14-6, 12-4)',
        },
      ],
      bestPoseCoachScores: {
        'ap-kubi': 94,
        'dollyeo-chagi': 88,
      },
      masteredTechniqueIds: ['ap-kubi', 'dollyeo-chagi'],
    };

    const json = serializeProfileBackup(state);
    const parsedRaw = JSON.parse(json);
    expect(parsedRaw.app).toBe('kukkiwon-academy');
    expect(parsedRaw.schemaVersion).toBe(PROFILE_BACKUP_SCHEMA_VERSION);
    expect(typeof parsedRaw.exportedAt).toBe('string');

    const restored = parseAndSanitizeProfileBackup(json);
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.state.playerName).toBe('李明轩 Sabum');
      expect(restored.state.currentBeltId).toBe('2-dan');
      expect(restored.state.xp).toBe(8420);
      expect(restored.state.streakDays).toBe(14);
      expect(restored.state.olympicRating).toBe(1580);
      expect(restored.state.worldRankingPoints).toBe(320);
      expect(restored.state.olympicMedals).toHaveLength(1);
      expect(restored.state.bestPoseCoachScores['ap-kubi']).toBe(94);
      expect(restored.state.bestPoseCoachScores['dollyeo-chagi']).toBe(88);
    }
  });

  it('rejects malformed JSON, empty input, wrong app identifier, and unsupported schema versions', () => {
    expect(parseAndSanitizeProfileBackup('').ok).toBe(false);
    expect(parseAndSanitizeProfileBackup('{not json').ok).toBe(false);
    expect(parseAndSanitizeProfileBackup('[]').ok).toBe(false);

    const wrongApp = JSON.stringify({
      schemaVersion: 6,
      exportedAt: new Date().toISOString(),
      app: 'some-other-game',
      state: createInitialDojangState(),
    });
    expect(parseAndSanitizeProfileBackup(wrongApp).ok).toBe(false);

    const futureSchema = JSON.stringify({
      schemaVersion: 999,
      exportedAt: new Date().toISOString(),
      app: 'kukkiwon-academy',
      state: createInitialDojangState(),
    });
    expect(parseAndSanitizeProfileBackup(futureSchema).ok).toBe(false);

    const missingState = JSON.stringify({
      schemaVersion: 6,
      exportedAt: new Date().toISOString(),
      app: 'kukkiwon-academy',
    });
    expect(parseAndSanitizeProfileBackup(missingState).ok).toBe(false);
  });

  it('sanitizes and clamps tampered fields safely (invalid belt, negative XP, XSS chars, out-of-range pose scores)', () => {
    const tampered = JSON.stringify({
      schemaVersion: 6,
      exportedAt: new Date().toISOString(),
      app: 'kukkiwon-academy',
      state: {
        locale: 'fr',
        playerName: '  <script>Hack</script>  ',
        currentBeltId: '99-dan',
        xp: -500,
        streakDays: 0,
        olympicRating: 999999,
        worldRankingPoints: -40,
        bestPoseCoachScores: {
          'ap-kubi': 140,
          'dwit-kubi': -25,
        },
        audio: {
          muted: false,
          volume: 4.5,
          sfxEnabled: true,
          voiceEnabled: true,
        },
      },
    });

    const restored = parseAndSanitizeProfileBackup(tampered);
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.state.currentBeltId).toBe('10-geup');
      expect(restored.state.xp).toBe(0);
      expect(restored.state.streakDays).toBe(1);
      expect(restored.state.olympicRating).toBe(4000);
      expect(restored.state.worldRankingPoints).toBe(0);
      expect(restored.state.playerName).not.toContain('<');
      expect(restored.state.playerName).not.toContain('>');
      expect(restored.state.bestPoseCoachScores['ap-kubi']).toBe(100);
      expect(restored.state.bestPoseCoachScores['dwit-kubi']).toBe(0);
      expect(restored.state.audio.volume).toBe(1);
    }
  });
});
