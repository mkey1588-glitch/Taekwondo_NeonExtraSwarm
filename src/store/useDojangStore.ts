import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  AudioSettings,
  BeltRankId,
  DojangProfileBackup,
  DojangState,
  DrillCompletionRecord,
  KyorugiMatchRecord,
  Locale,
  MatchReplayRecording,
  MedalRecord,
  OlympicTournamentState,
  PoomsaeScoreBreakdown,
  PoseCoachTargetId,
  SimsaCertificate,
} from '../types/taekwondo';
import { soundEngine } from '../audio/soundEngine';

const STORAGE_KEY = 'kukkiwon_neo_dojang_state_v2';
const LEGACY_STORAGE_KEY = 'kukkiwon_neo_dojang_state_v1';

export const BELT_ORDER: BeltRankId[] = [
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
  '1-dan',
  '2-dan',
  '3-dan',
  '4-dan',
  '5-dan',
  '6-dan',
  '7-dan',
  '8-dan',
  '9-dan',
];

export const GEUP_BELT_IDS: BeltRankId[] = BELT_ORDER.slice(0, 10);
export const DAN_BELT_IDS: BeltRankId[] = BELT_ORDER.slice(10);

export interface BeltVisualSpec {
  id: BeltRankId;
  order: number;
  tier: 'geup' | 'dan';
  shortName: string;
  shortNameZh: string;
  englishName: string;
  chineseName: string;
  koreanName: string;
  primaryColor: string;
  secondaryColor?: string;
  stripeColor?: string;
  stripeStyle: 'solid' | 'center-stripe' | 'half-split' | 'dan-bars';
  danBars?: number;
  dobokCollar: 'white' | 'poom' | 'black';
  requiredXP: number;
  nextPoomsaeId?: string;
}

export const BELT_VISUALS: Record<BeltRankId, BeltVisualSpec> = {
  '10-geup': {
    id: '10-geup',
    order: 0,
    tier: 'geup',
    shortName: '10th Geup',
    shortNameZh: '10级',
    englishName: 'White Belt',
    chineseName: '白带',
    koreanName: '10급 흰띠',
    primaryColor: '#F3F4F6',
    stripeStyle: 'solid',
    dobokCollar: 'white',
    requiredXP: 0,
    nextPoomsaeId: 'taegeuk-1',
  },
  '9-geup': {
    id: '9-geup',
    order: 1,
    tier: 'geup',
    shortName: '9th Geup',
    shortNameZh: '9级',
    englishName: 'White-Yellow Belt',
    chineseName: '白黄带',
    koreanName: '9급 흰노랑띠',
    primaryColor: '#F3F4F6',
    stripeColor: '#FACC15',
    stripeStyle: 'center-stripe',
    dobokCollar: 'white',
    requiredXP: 250,
    nextPoomsaeId: 'taegeuk-1',
  },
  '8-geup': {
    id: '8-geup',
    order: 2,
    tier: 'geup',
    shortName: '8th Geup',
    shortNameZh: '8级',
    englishName: 'Yellow Belt',
    chineseName: '黄带',
    koreanName: '8급 노랑띠',
    primaryColor: '#FACC15',
    stripeStyle: 'solid',
    dobokCollar: 'white',
    requiredXP: 550,
    nextPoomsaeId: 'taegeuk-2',
  },
  '7-geup': {
    id: '7-geup',
    order: 3,
    tier: 'geup',
    shortName: '7th Geup',
    shortNameZh: '7级',
    englishName: 'Yellow-Green Belt',
    chineseName: '黄绿带',
    koreanName: '7급 노랑초록띠',
    primaryColor: '#FACC15',
    stripeColor: '#16A34A',
    stripeStyle: 'center-stripe',
    dobokCollar: 'white',
    requiredXP: 900,
    nextPoomsaeId: 'taegeuk-3',
  },
  '6-geup': {
    id: '6-geup',
    order: 4,
    tier: 'geup',
    shortName: '6th Geup',
    shortNameZh: '6级',
    englishName: 'Green Belt',
    chineseName: '绿带',
    koreanName: '6급 초록띠',
    primaryColor: '#16A34A',
    stripeStyle: 'solid',
    dobokCollar: 'white',
    requiredXP: 1350,
    nextPoomsaeId: 'taegeuk-4',
  },
  '5-geup': {
    id: '5-geup',
    order: 5,
    tier: 'geup',
    shortName: '5th Geup',
    shortNameZh: '5级',
    englishName: 'Green-Blue Belt',
    chineseName: '绿蓝带',
    koreanName: '5급 초록파랑띠',
    primaryColor: '#16A34A',
    stripeColor: '#1E6BFF',
    stripeStyle: 'center-stripe',
    dobokCollar: 'white',
    requiredXP: 1850,
    nextPoomsaeId: 'taegeuk-5',
  },
  '4-geup': {
    id: '4-geup',
    order: 6,
    tier: 'geup',
    shortName: '4th Geup',
    shortNameZh: '4级',
    englishName: 'Blue Belt',
    chineseName: '蓝带',
    koreanName: '4급 파랑띠',
    primaryColor: '#1E6BFF',
    stripeStyle: 'solid',
    dobokCollar: 'white',
    requiredXP: 2450,
    nextPoomsaeId: 'taegeuk-6',
  },
  '3-geup': {
    id: '3-geup',
    order: 7,
    tier: 'geup',
    shortName: '3rd Geup',
    shortNameZh: '3级',
    englishName: 'Blue-Red Belt',
    chineseName: '蓝红带',
    koreanName: '3급 파랑빨강띠',
    primaryColor: '#1E6BFF',
    stripeColor: '#E63946',
    stripeStyle: 'center-stripe',
    dobokCollar: 'white',
    requiredXP: 3150,
    nextPoomsaeId: 'taegeuk-7',
  },
  '2-geup': {
    id: '2-geup',
    order: 8,
    tier: 'geup',
    shortName: '2nd Geup',
    shortNameZh: '2级',
    englishName: 'Red Belt',
    chineseName: '红带',
    koreanName: '2급 빨강띠',
    primaryColor: '#E63946',
    stripeStyle: 'solid',
    dobokCollar: 'white',
    requiredXP: 3950,
    nextPoomsaeId: 'taegeuk-8',
  },
  '1-geup': {
    id: '1-geup',
    order: 9,
    tier: 'geup',
    shortName: '1st Geup',
    shortNameZh: '1级',
    englishName: 'Red-Black Belt (Bo-Dan)',
    chineseName: '红黑带 (品带)',
    koreanName: '1급 품띠',
    primaryColor: '#E63946',
    secondaryColor: '#111622',
    stripeColor: '#111622',
    stripeStyle: 'half-split',
    dobokCollar: 'poom',
    requiredXP: 4900,
    nextPoomsaeId: 'koryo',
  },
  '1-dan': {
    id: '1-dan',
    order: 10,
    tier: 'dan',
    shortName: '1st Dan',
    shortNameZh: '黑带一段',
    englishName: 'Black Belt — Chodan',
    chineseName: '黑带一段 (初段)',
    koreanName: '1단 초단',
    primaryColor: '#111622',
    stripeStyle: 'dan-bars',
    danBars: 1,
    dobokCollar: 'black',
    requiredXP: 6000,
    nextPoomsaeId: 'koryo',
  },
  '2-dan': {
    id: '2-dan',
    order: 11,
    tier: 'dan',
    shortName: '2nd Dan',
    shortNameZh: '黑带二段',
    englishName: 'Black Belt — Idan',
    chineseName: '黑带二段',
    koreanName: '2단 이단',
    primaryColor: '#111622',
    stripeStyle: 'dan-bars',
    danBars: 2,
    dobokCollar: 'black',
    requiredXP: 7400,
    nextPoomsaeId: 'keumgang',
  },
  '3-dan': {
    id: '3-dan',
    order: 12,
    tier: 'dan',
    shortName: '3rd Dan',
    shortNameZh: '黑带三段',
    englishName: 'Black Belt — Samdan',
    chineseName: '黑带三段',
    koreanName: '3단 삼단',
    primaryColor: '#111622',
    stripeStyle: 'dan-bars',
    danBars: 3,
    dobokCollar: 'black',
    requiredXP: 9000,
    nextPoomsaeId: 'taebaek',
  },
  '4-dan': {
    id: '4-dan',
    order: 13,
    tier: 'dan',
    shortName: '4th Dan',
    shortNameZh: '黑带四段',
    englishName: 'Master — Sadan (Sabumnim)',
    chineseName: '黑带四段 (师范)',
    koreanName: '4단 사범',
    primaryColor: '#111622',
    stripeStyle: 'dan-bars',
    danBars: 4,
    dobokCollar: 'black',
    requiredXP: 11000,
    nextPoomsaeId: 'pyongwon',
  },
  '5-dan': {
    id: '5-dan',
    order: 14,
    tier: 'dan',
    shortName: '5th Dan',
    shortNameZh: '黑带五段',
    englishName: 'Master — Odan',
    chineseName: '黑带五段',
    koreanName: '5단 오단',
    primaryColor: '#111622',
    stripeStyle: 'dan-bars',
    danBars: 5,
    dobokCollar: 'black',
    requiredXP: 13500,
    nextPoomsaeId: 'sipjin',
  },
  '6-dan': {
    id: '6-dan',
    order: 15,
    tier: 'dan',
    shortName: '6th Dan',
    shortNameZh: '黑带六段',
    englishName: 'Master — Yukdan',
    chineseName: '黑带六段',
    koreanName: '6단 육단',
    primaryColor: '#111622',
    stripeStyle: 'dan-bars',
    danBars: 6,
    dobokCollar: 'black',
    requiredXP: 16500,
    nextPoomsaeId: 'jitae',
  },
  '7-dan': {
    id: '7-dan',
    order: 16,
    tier: 'dan',
    shortName: '7th Dan',
    shortNameZh: '黑带七段',
    englishName: 'Senior Master — Childan',
    chineseName: '黑带七段 (高段师范)',
    koreanName: '7단 칠단',
    primaryColor: '#111622',
    stripeStyle: 'dan-bars',
    danBars: 7,
    dobokCollar: 'black',
    requiredXP: 20000,
    nextPoomsaeId: 'chonkwon',
  },
  '8-dan': {
    id: '8-dan',
    order: 17,
    tier: 'dan',
    shortName: '8th Dan',
    shortNameZh: '黑带八段',
    englishName: 'Grandmaster — Paldan',
    chineseName: '黑带八段 (大宗师)',
    koreanName: '8단 팔단',
    primaryColor: '#111622',
    stripeStyle: 'dan-bars',
    danBars: 8,
    dobokCollar: 'black',
    requiredXP: 24000,
    nextPoomsaeId: 'hansoo',
  },
  '9-dan': {
    id: '9-dan',
    order: 18,
    tier: 'dan',
    shortName: '9th Dan',
    shortNameZh: '黑带九段',
    englishName: 'Supreme Grandmaster — Gudan',
    chineseName: '黑带九段 (最高大宗师)',
    koreanName: '9단 대사범',
    primaryColor: '#111622',
    stripeStyle: 'dan-bars',
    danBars: 9,
    dobokCollar: 'black',
    requiredXP: 30000,
    nextPoomsaeId: 'ilyeo',
  },
};

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function detectInitialLocale(): Locale {
  if (typeof navigator !== 'undefined' && navigator.language) {
    const lang = navigator.language.toLowerCase();
    if (lang.startsWith('ko')) return 'ko';
    if (lang.startsWith('zh')) return 'zh';
  }
  return 'zh';
}

export function createInitialDojangState(): DojangState {
  return {
    locale: detectInitialLocale(),
    playerName: 'Kukkiwon Challenger',
    currentBeltId: '10-geup',
    xp: 120,
    streakDays: 1,
    lastActiveDate: todayISO(),
    olympicRating: 1200,
    poomsaeRecords: {},
    kyorugiHistory: [],
    kyorugiWins: 0,
    kyorugiLosses: 0,
    refereeCorrect: 0,
    refereeAttempted: 0,
    refereeBestStreak: 0,
    masteredTechniqueIds: [],
    passedExamIds: [],
    certificates: [],
    completedQuestIds: [],
    questProgress: {},
    completedDrills: {},
    lastReplays: [],
    activeTournament: null,
    olympicMedals: [],
    worldRankingPoints: 0,
    bestPoseCoachScores: {},
    terminologyBestScore: 0,
    audio: {
      muted: false,
      volume: 0.72,
      sfxEnabled: true,
      voiceEnabled: true,
    },
  };
}

function loadInitialState(): DojangState {
  const base = createInitialDojangState();
  if (typeof window === 'undefined') return base;
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<DojangState>;
    const validLocale: Locale =
      parsed.locale === 'zh' || parsed.locale === 'en' || parsed.locale === 'ko'
        ? parsed.locale
        : base.locale;

    const merged: DojangState = {
      ...base,
      ...parsed,
      locale: validLocale,
      audio: {
        ...base.audio,
        ...(parsed.audio ?? {}),
      },
      poomsaeRecords: parsed.poomsaeRecords ?? {},
      kyorugiHistory: Array.isArray(parsed.kyorugiHistory)
        ? parsed.kyorugiHistory
        : [],
      masteredTechniqueIds: Array.isArray(parsed.masteredTechniqueIds)
        ? parsed.masteredTechniqueIds
        : [],
      passedExamIds: Array.isArray(parsed.passedExamIds)
        ? parsed.passedExamIds
        : [],
      certificates: Array.isArray(parsed.certificates)
        ? parsed.certificates
        : [],
      completedQuestIds: Array.isArray(parsed.completedQuestIds)
        ? parsed.completedQuestIds
        : [],
      questProgress: parsed.questProgress ?? {},
      completedDrills: parsed.completedDrills ?? {},
      lastReplays: Array.isArray(parsed.lastReplays)
        ? parsed.lastReplays.slice(0, 3)
        : [],
      activeTournament: parsed.activeTournament ?? null,
      olympicMedals: Array.isArray(parsed.olympicMedals)
        ? parsed.olympicMedals
        : [],
      worldRankingPoints:
        typeof parsed.worldRankingPoints === 'number'
          ? parsed.worldRankingPoints
          : 0,
      bestPoseCoachScores:
        parsed.bestPoseCoachScores &&
        typeof parsed.bestPoseCoachScores === 'object'
          ? parsed.bestPoseCoachScores
          : {},
    };

    const today = todayISO();
    if (merged.lastActiveDate !== today) {
      const prevDate = new Date(merged.lastActiveDate);
      const currDate = new Date(today);
      const diffDays = Math.round(
        (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      merged.streakDays = diffDays === 1 ? merged.streakDays + 1 : 1;
      merged.lastActiveDate = today;
    }

    return merged;
  } catch {
    return base;
  }
}

export interface RecordKyorugiMatchInput {
  opponentName: string;
  opponentTier: string;
  weightClassId: string;
  won: boolean;
  roundsWon: number;
  roundsLost: number;
  winReason: KyorugiMatchRecord['winReason'];
  totalPointsScored: number;
  spinningKicksLanded: number;
}

export interface PassSimsaExamInput {
  examId: string;
  targetBeltId: BeltRankId;
  scorePercent: number;
  xpReward?: number;
}

export interface RecordDrillResultInput {
  drillId: string;
  accuracy: number; // 0..100
  stars: 0 | 1 | 2 | 3;
  xpReward?: number;
}

export interface ImportProfileResult {
  ok: boolean;
  error?: string;
  importedBelt?: BeltRankId;
  importedXP?: number;
}

export const PROFILE_BACKUP_SCHEMA_VERSION = 6;

/**
 * Pure serializer for JSON training profile backup (`DojangProfileBackup`).
 */
export function serializeProfileBackup(state: DojangState): string {
  const payload: DojangProfileBackup = {
    schemaVersion: PROFILE_BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'kukkiwon-academy',
    state,
  };
  return JSON.stringify(payload, null, 2);
}

function clampFiniteInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

/**
 * Pure strict validator & sanitizer for restoring a `DojangProfileBackup` JSON payload.
 * Rejects malformed JSON, wrong `app` signature, unsupported `schemaVersion`, or missing state,
 * and clamps/sanitizes every numeric/string/enum field safely.
 */
export function parseAndSanitizeProfileBackup(
  raw: string
): { ok: true; state: DojangState } | { ok: false; error: string } {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return { ok: false, error: 'Empty backup file.' };
  }
  if (raw.length > 5_000_000) {
    return { ok: false, error: 'Backup file exceeds 5MB safety limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup root must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'kukkiwon-academy') {
    return { ok: false, error: 'Not a valid Kukkiwon Academy backup file.' };
  }
  if (
    typeof obj.schemaVersion !== 'number' ||
    !Number.isInteger(obj.schemaVersion) ||
    obj.schemaVersion < 1 ||
    obj.schemaVersion > PROFILE_BACKUP_SCHEMA_VERSION
  ) {
    return { ok: false, error: 'Unsupported backup schema version.' };
  }
  if (!obj.state || typeof obj.state !== 'object' || Array.isArray(obj.state)) {
    return { ok: false, error: 'Backup is missing state payload.' };
  }

  const rawState = obj.state as Partial<DojangState>;
  const base = createInitialDojangState();

  const validLocale: Locale =
    rawState.locale === 'zh' || rawState.locale === 'en' || rawState.locale === 'ko'
      ? rawState.locale
      : base.locale;

  const validBelt: BeltRankId =
    typeof rawState.currentBeltId === 'string' &&
    BELT_ORDER.includes(rawState.currentBeltId as BeltRankId)
      ? (rawState.currentBeltId as BeltRankId)
      : '10-geup';

  const cleanName =
    typeof rawState.playerName === 'string'
      ? rawState.playerName
          .replace(/[<>]/g, '')
          .trim()
          .slice(0, 32) || base.playerName
      : base.playerName;

  const sanitizedPoseScores: Record<string, number> = {};
  if (
    rawState.bestPoseCoachScores &&
    typeof rawState.bestPoseCoachScores === 'object' &&
    !Array.isArray(rawState.bestPoseCoachScores)
  ) {
    for (const [k, v] of Object.entries(rawState.bestPoseCoachScores)) {
      if (typeof k === 'string' && k.length <= 40) {
        sanitizedPoseScores[k] = clampFiniteInt(v, 0, 100, 0);
      }
    }
  }

  const sanitizedAudio: AudioSettings = {
    muted: Boolean(rawState.audio?.muted ?? base.audio.muted),
    volume:
      typeof rawState.audio?.volume === 'number' &&
      Number.isFinite(rawState.audio.volume)
        ? Math.max(0, Math.min(1, rawState.audio.volume))
        : base.audio.volume,
    sfxEnabled: Boolean(rawState.audio?.sfxEnabled ?? base.audio.sfxEnabled),
    voiceEnabled: Boolean(
      rawState.audio?.voiceEnabled ?? base.audio.voiceEnabled
    ),
  };

  const restored: DojangState = {
    ...base,
    locale: validLocale,
    playerName: cleanName,
    currentBeltId: validBelt,
    xp: clampFiniteInt(rawState.xp, 0, 10_000_000, base.xp),
    streakDays: clampFiniteInt(rawState.streakDays, 1, 36500, base.streakDays),
    lastActiveDate:
      typeof rawState.lastActiveDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(rawState.lastActiveDate)
        ? rawState.lastActiveDate
        : todayISO(),
    olympicRating: clampFiniteInt(rawState.olympicRating, 800, 4000, 1200),
    poomsaeRecords:
      rawState.poomsaeRecords && typeof rawState.poomsaeRecords === 'object'
        ? rawState.poomsaeRecords
        : {},
    kyorugiHistory: Array.isArray(rawState.kyorugiHistory)
      ? rawState.kyorugiHistory.slice(0, 30)
      : [],
    kyorugiWins: clampFiniteInt(rawState.kyorugiWins, 0, 100000, 0),
    kyorugiLosses: clampFiniteInt(rawState.kyorugiLosses, 0, 100000, 0),
    refereeCorrect: clampFiniteInt(rawState.refereeCorrect, 0, 100000, 0),
    refereeAttempted: clampFiniteInt(rawState.refereeAttempted, 0, 100000, 0),
    refereeBestStreak: clampFiniteInt(rawState.refereeBestStreak, 0, 100000, 0),
    masteredTechniqueIds: Array.isArray(rawState.masteredTechniqueIds)
      ? rawState.masteredTechniqueIds.filter((s): s is string => typeof s === 'string').slice(0, 200)
      : [],
    passedExamIds: Array.isArray(rawState.passedExamIds)
      ? rawState.passedExamIds.filter((s): s is string => typeof s === 'string').slice(0, 50)
      : [],
    certificates: Array.isArray(rawState.certificates)
      ? rawState.certificates.slice(0, 50)
      : [],
    completedQuestIds: Array.isArray(rawState.completedQuestIds)
      ? rawState.completedQuestIds.filter((s): s is string => typeof s === 'string').slice(0, 50)
      : [],
    questProgress:
      rawState.questProgress && typeof rawState.questProgress === 'object'
        ? rawState.questProgress
        : {},
    completedDrills:
      rawState.completedDrills && typeof rawState.completedDrills === 'object'
        ? rawState.completedDrills
        : {},
    lastReplays: Array.isArray(rawState.lastReplays)
      ? rawState.lastReplays.slice(0, 3)
      : [],
    activeTournament: rawState.activeTournament ?? null,
    olympicMedals: Array.isArray(rawState.olympicMedals)
      ? rawState.olympicMedals.slice(0, 100)
      : [],
    worldRankingPoints: clampFiniteInt(rawState.worldRankingPoints, 0, 1_000_000, 0),
    bestPoseCoachScores: sanitizedPoseScores,
    terminologyBestScore: clampFiniteInt(
      rawState.terminologyBestScore,
      0,
      1_000_000,
      0
    ),
    audio: sanitizedAudio,
  };

  return { ok: true, state: restored };
}

export interface DojangStoreContextValue {
  state: DojangState;
  currentBeltVisual: BeltVisualSpec;
  nextBeltVisual: BeltVisualSpec | null;
  xpProgressPercent: number;
  setLocale: (locale: Locale) => void;
  addXP: (amount: number, reason?: string) => void;
  recordPoomsaeResult: (
    formId: string,
    breakdown: PoomsaeScoreBreakdown
  ) => { xpEarned: number; isNewBest: boolean };
  recordKyorugiMatch: (
    input: RecordKyorugiMatchInput
  ) => { xpEarned: number; ratingDelta: number; record: KyorugiMatchRecord };
  recordRefereeScore: (
    correct: boolean,
    currentStreak?: number,
    xpBonus?: number
  ) => number;
  markTechniqueMastered: (techniqueId: string) => {
    alreadyMastered: boolean;
    xpEarned: number;
  };
  recordTerminologyScore: (score: number, xpEarned?: number) => void;
  recordDrillResult: (
    input: RecordDrillResultInput
  ) => { xpEarned: number; isFirstClear: boolean };
  saveMatchReplay: (replay: MatchReplayRecording) => void;
  setActiveTournament: (tournament: OlympicTournamentState | null) => void;
  awardTournamentMedal: (record: MedalRecord) => boolean;
  addWorldRankingPoints: (points: number) => void;
  recordPoseCoachScore: (
    targetId: PoseCoachTargetId,
    score: number,
    xpReward?: number
  ) => { xpEarned: number; isNewBest: boolean };
  exportProfileJson: () => string;
  importProfileJson: (raw: string) => ImportProfileResult;
  passSimsaExam: (input: PassSimsaExamInput) => SimsaCertificate;
  completeDailyQuest: (questId: string, xpReward?: number) => boolean;
  incrementQuestProgress: (questId: string, delta?: number) => void;
  setPlayerName: (name: string) => void;
  setAudioSettings: (partial: Partial<AudioSettings>) => void;
  toggleMute: () => void;
  resetProgress: () => void;
}

const DojangStoreContext = createContext<DojangStoreContextValue | null>(null);

function trimReplayForStorage(
  replay: MatchReplayRecording
): MatchReplayRecording {
  // Keep at most 420 keyframes (~21s–42s at 10-20Hz) so localStorage stays lean
  const maxFrames = 420;
  if (replay.frames.length <= maxFrames) return replay;
  const stride = replay.frames.length / maxFrames;
  const sampled: MatchReplayRecording['frames'] = [];
  for (let i = 0; i < maxFrames; i++) {
    sampled.push(replay.frames[Math.min(replay.frames.length - 1, Math.floor(i * stride))]);
  }
  return { ...replay, frames: sampled };
}

export function DojangStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<DojangState>(() => loadInitialState());

  useEffect(() => {
    soundEngine.setSettings(state.audio);
  }, [state.audio]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang =
        state.locale === 'zh' ? 'zh-CN' : state.locale === 'ko' ? 'ko' : 'en';
    }
  }, [state.locale]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Fallback: save without replay frames if quota exceeded
      try {
        const slim = { ...state, lastReplays: [] };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
      } catch {
        // Ignore storage errors
      }
    }
  }, [state]);

  const setLocale = useCallback((locale: Locale) => {
    setState((prev) => (prev.locale === locale ? prev : { ...prev, locale }));
  }, []);

  const addXP = useCallback((amount: number) => {
    if (amount <= 0) return;
    setState((prev) => ({
      ...prev,
      xp: prev.xp + Math.round(amount),
      lastActiveDate: todayISO(),
    }));
  }, []);

  const recordPoomsaeResult = useCallback(
    (formId: string, breakdown: PoomsaeScoreBreakdown) => {
      let xpEarned = 0;
      let isNewBest = false;

      setState((prev) => {
        const existing = prev.poomsaeRecords[formId];
        isNewBest = !existing || breakdown.total > existing.bestScore;
        const baseXP = Math.round(breakdown.total * 14);
        const starBonus = breakdown.stars * 25;
        const pbBonus = isNewBest ? 35 : 0;
        xpEarned = Math.max(20, baseXP + starBonus + pbBonus);

        const nextRecord = {
          formId,
          bestScore: existing
            ? Math.max(existing.bestScore, breakdown.total)
            : breakdown.total,
          bestAccuracy: existing
            ? Math.max(existing.bestAccuracy, breakdown.accuracy)
            : breakdown.accuracy,
          bestPresentation: existing
            ? Math.max(
                existing.bestPresentation,
                breakdown.presentation.subtotal
              )
            : breakdown.presentation.subtotal,
          stars: existing
            ? (Math.max(existing.stars, breakdown.stars) as 0 | 1 | 2 | 3)
            : breakdown.stars,
          attempts: (existing?.attempts ?? 0) + 1,
          lastPlayedAt: new Date().toISOString(),
        };

        return {
          ...prev,
          xp: prev.xp + xpEarned,
          lastActiveDate: todayISO(),
          poomsaeRecords: {
            ...prev.poomsaeRecords,
            [formId]: nextRecord,
          },
          questProgress: {
            ...prev.questProgress,
            'quest-poomsae-form':
              (prev.questProgress['quest-poomsae-form'] ?? 0) + 1,
          },
        };
      });

      return { xpEarned, isNewBest };
    },
    []
  );

  const recordKyorugiMatch = useCallback((input: RecordKyorugiMatchInput) => {
    const tierWeight =
      input.opponentTier.toLowerCase().includes('olympic') ||
      input.opponentTier.toLowerCase().includes('gold')
        ? 1.5
        : input.opponentTier.toLowerCase().includes('grand')
          ? 1.25
          : input.opponentTier.toLowerCase().includes('national')
            ? 1.1
            : 1.0;

    const ratingDelta = input.won
      ? Math.round(26 * tierWeight + input.spinningKicksLanded * 3)
      : Math.round(-14 / tierWeight);

    const xpEarned = Math.round(
      (input.won ? 120 : 55) * tierWeight +
        input.totalPointsScored * 4 +
        input.spinningKicksLanded * 15
    );

    const record: KyorugiMatchRecord = {
      id: `bout-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString(),
      opponentName: input.opponentName,
      opponentTier: input.opponentTier,
      weightClassId: input.weightClassId,
      won: input.won,
      roundsWon: input.roundsWon,
      roundsLost: input.roundsLost,
      winReason: input.winReason,
      totalPointsScored: input.totalPointsScored,
      spinningKicksLanded: input.spinningKicksLanded,
      ratingDelta,
    };

    setState((prev) => ({
      ...prev,
      xp: prev.xp + xpEarned,
      olympicRating: Math.max(800, prev.olympicRating + ratingDelta),
      kyorugiWins: prev.kyorugiWins + (input.won ? 1 : 0),
      kyorugiLosses: prev.kyorugiLosses + (input.won ? 0 : 1),
      kyorugiHistory: [record, ...prev.kyorugiHistory].slice(0, 30),
      lastActiveDate: todayISO(),
      questProgress: {
        ...prev.questProgress,
        'quest-kyorugi-bout':
          (prev.questProgress['quest-kyorugi-bout'] ?? 0) + 1,
        ...(input.spinningKicksLanded > 0
          ? {
              'quest-spinning-kick':
                (prev.questProgress['quest-spinning-kick'] ?? 0) +
                input.spinningKicksLanded,
            }
          : {}),
      },
    }));

    return { xpEarned, ratingDelta, record };
  }, []);

  const recordRefereeScore = useCallback(
    (correct: boolean, currentStreak = 0, xpBonus = 30) => {
      const earned = correct ? xpBonus : 5;
      setState((prev) => ({
        ...prev,
        xp: prev.xp + earned,
        refereeCorrect: prev.refereeCorrect + (correct ? 1 : 0),
        refereeAttempted: prev.refereeAttempted + 1,
        refereeBestStreak: Math.max(prev.refereeBestStreak, currentStreak),
        lastActiveDate: todayISO(),
        questProgress: {
          ...prev.questProgress,
          'quest-referee-calls':
            (prev.questProgress['quest-referee-calls'] ?? 0) +
            (correct ? 1 : 0),
        },
      }));
      return earned;
    },
    []
  );

  const markTechniqueMastered = useCallback((techniqueId: string) => {
    let alreadyMastered = false;
    let xpEarned = 0;

    setState((prev) => {
      if (prev.masteredTechniqueIds.includes(techniqueId)) {
        alreadyMastered = true;
        return prev;
      }
      xpEarned = 25;
      return {
        ...prev,
        xp: prev.xp + xpEarned,
        masteredTechniqueIds: [...prev.masteredTechniqueIds, techniqueId],
        lastActiveDate: todayISO(),
        questProgress: {
          ...prev.questProgress,
          'quest-codex-study':
            (prev.questProgress['quest-codex-study'] ?? 0) + 1,
        },
      };
    });

    return { alreadyMastered, xpEarned };
  }, []);

  const recordTerminologyScore = useCallback(
    (score: number, xpEarned = 0) => {
      const gained = xpEarned > 0 ? xpEarned : Math.max(15, Math.round(score / 4));
      setState((prev) => ({
        ...prev,
        xp: prev.xp + gained,
        terminologyBestScore: Math.max(prev.terminologyBestScore, score),
        lastActiveDate: todayISO(),
        questProgress: {
          ...prev.questProgress,
          'quest-codex-study':
            (prev.questProgress['quest-codex-study'] ?? 0) + 1,
        },
      }));
    },
    []
  );

  const recordDrillResult = useCallback((input: RecordDrillResultInput) => {
    let xpEarned = 0;
    let isFirstClear = false;

    setState((prev) => {
      const existing = prev.completedDrills[input.drillId];
      isFirstClear = !existing;
      const base = input.xpReward ?? 70;
      xpEarned = isFirstClear
        ? base + input.stars * 15
        : Math.max(20, Math.round(base * 0.4));

      const nextRec: DrillCompletionRecord = {
        drillId: input.drillId,
        bestAccuracy: existing
          ? Math.max(existing.bestAccuracy, Math.round(input.accuracy))
          : Math.round(input.accuracy),
        stars: existing
          ? (Math.max(existing.stars, input.stars) as 0 | 1 | 2 | 3)
          : input.stars,
        attempts: (existing?.attempts ?? 0) + 1,
        completedAt: new Date().toISOString(),
      };

      return {
        ...prev,
        xp: prev.xp + xpEarned,
        lastActiveDate: todayISO(),
        completedDrills: {
          ...prev.completedDrills,
          [input.drillId]: nextRec,
        },
      };
    });

    return { xpEarned, isFirstClear };
  }, []);

  const saveMatchReplay = useCallback((replay: MatchReplayRecording) => {
    const trimmed = trimReplayForStorage(replay);
    setState((prev) => ({
      ...prev,
      lastReplays: [
        trimmed,
        ...prev.lastReplays.filter((r) => r.id !== trimmed.id),
      ].slice(0, 3),
    }));
  }, []);

  const setActiveTournament = useCallback(
    (tournament: OlympicTournamentState | null) => {
      setState((prev) => ({
        ...prev,
        activeTournament: tournament,
        lastActiveDate: todayISO(),
      }));
    },
    []
  );

  const awardTournamentMedal = useCallback((record: MedalRecord): boolean => {
    let awarded = false;
    setState((prev) => {
      if (prev.olympicMedals.some((m) => m.id === record.id)) {
        return prev;
      }
      awarded = true;
      const bonusXP =
        record.medal === 'gold'
          ? 320
          : record.medal === 'silver'
            ? 210
            : 140;
      return {
        ...prev,
        xp: prev.xp + bonusXP,
        worldRankingPoints:
          prev.worldRankingPoints + record.worldRankingPointsEarned,
        olympicMedals: [record, ...prev.olympicMedals],
        lastActiveDate: todayISO(),
      };
    });
    return awarded;
  }, []);

  const addWorldRankingPoints = useCallback((points: number) => {
    if (points <= 0) return;
    setState((prev) => ({
      ...prev,
      worldRankingPoints: prev.worldRankingPoints + Math.round(points),
      lastActiveDate: todayISO(),
    }));
  }, []);

  const recordPoseCoachScore = useCallback(
    (targetId: PoseCoachTargetId, score: number, xpReward?: number) => {
      const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
      let xpEarned = 0;
      let isNewBest = false;

      setState((prev) => {
        const prevBest = prev.bestPoseCoachScores[targetId] ?? 0;
        isNewBest = clampedScore > prevBest;
        xpEarned =
          xpReward ??
          Math.max(
            20,
            Math.round(clampedScore * 0.65) + (isNewBest ? 25 : 0)
          );
        return {
          ...prev,
          xp: prev.xp + xpEarned,
          lastActiveDate: todayISO(),
          bestPoseCoachScores: {
            ...prev.bestPoseCoachScores,
            [targetId]: Math.max(prevBest, clampedScore),
          },
        };
      });

      return { xpEarned, isNewBest };
    },
    []
  );

  const exportProfileJson = useCallback(() => {
    return serializeProfileBackup(state);
  }, [state]);

  const importProfileJson = useCallback((raw: string): ImportProfileResult => {
    const parsed = parseAndSanitizeProfileBackup(raw);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }
    setState(parsed.state);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed.state));
      } catch {
        // Ignore storage quota errors
      }
    }
    return {
      ok: true,
      importedBelt: parsed.state.currentBeltId,
      importedXP: parsed.state.xp,
    };
  }, []);

  const passSimsaExam = useCallback(
    (input: PassSimsaExamInput): SimsaCertificate => {
      const certNo = `KKW-${new Date().getFullYear()}-${Math.floor(
        100000 + Math.random() * 900000
      )}`;
      let builtCert: SimsaCertificate = {
        examId: input.examId,
        beltRankId: input.targetBeltId,
        playerName: 'Kukkiwon Challenger',
        scorePercent: input.scorePercent,
        passedAt: new Date().toISOString(),
        certificateNo: certNo,
      };

      setState((prev) => {
        builtCert = {
          ...builtCert,
          playerName: prev.playerName,
        };
        const currentOrder = BELT_ORDER.indexOf(prev.currentBeltId);
        const targetOrder = BELT_ORDER.indexOf(input.targetBeltId);
        const nextBeltId =
          targetOrder > currentOrder ? input.targetBeltId : prev.currentBeltId;

        const alreadyPassed = prev.passedExamIds.includes(input.examId);
        const xpGain = alreadyPassed ? 50 : (input.xpReward ?? 250);

        const filteredCerts = prev.certificates.filter(
          (c) => c.examId !== input.examId
        );

        return {
          ...prev,
          currentBeltId: nextBeltId,
          xp: prev.xp + xpGain,
          passedExamIds: alreadyPassed
            ? prev.passedExamIds
            : [...prev.passedExamIds, input.examId],
          certificates: [builtCert, ...filteredCerts],
          lastActiveDate: todayISO(),
          questProgress: {
            ...prev.questProgress,
            'quest-simsa-exam':
              (prev.questProgress['quest-simsa-exam'] ?? 0) + 1,
          },
        };
      });

      return builtCert;
    },
    []
  );

  const completeDailyQuest = useCallback(
    (questId: string, xpReward = 75): boolean => {
      let claimed = false;
      setState((prev) => {
        if (prev.completedQuestIds.includes(questId)) return prev;
        claimed = true;
        return {
          ...prev,
          xp: prev.xp + xpReward,
          completedQuestIds: [...prev.completedQuestIds, questId],
          lastActiveDate: todayISO(),
        };
      });
      return claimed;
    },
    []
  );

  const incrementQuestProgress = useCallback((questId: string, delta = 1) => {
    setState((prev) => ({
      ...prev,
      questProgress: {
        ...prev.questProgress,
        [questId]: (prev.questProgress[questId] ?? 0) + delta,
      },
    }));
  }, []);

  const setPlayerName = useCallback((name: string) => {
    const clean = name.trim().slice(0, 32) || 'Kukkiwon Challenger';
    setState((prev) => ({ ...prev, playerName: clean }));
  }, []);

  const setAudioSettings = useCallback((partial: Partial<AudioSettings>) => {
    setState((prev) => ({
      ...prev,
      audio: { ...prev.audio, ...partial },
    }));
  }, []);

  const toggleMute = useCallback(() => {
    setState((prev) => ({
      ...prev,
      audio: { ...prev.audio, muted: !prev.audio.muted },
    }));
  }, []);

  const resetProgress = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    setState(createInitialDojangState());
  }, []);

  const currentBeltVisual =
    BELT_VISUALS[state.currentBeltId] ?? BELT_VISUALS['10-geup'];
  const nextBeltId = BELT_ORDER[currentBeltVisual.order + 1];
  const nextBeltVisual = nextBeltId ? BELT_VISUALS[nextBeltId] : null;

  const xpProgressPercent = useMemo(() => {
    if (!nextBeltVisual) return 100;
    const floor = currentBeltVisual.requiredXP;
    const ceil = nextBeltVisual.requiredXP;
    if (ceil <= floor) return 100;
    const pct = ((state.xp - floor) / (ceil - floor)) * 100;
    return Math.max(0, Math.min(100, Math.round(pct)));
  }, [state.xp, currentBeltVisual, nextBeltVisual]);

  const value = useMemo<DojangStoreContextValue>(
    () => ({
      state,
      currentBeltVisual,
      nextBeltVisual,
      xpProgressPercent,
      setLocale,
      addXP,
      recordPoomsaeResult,
      recordKyorugiMatch,
      recordRefereeScore,
      markTechniqueMastered,
      recordTerminologyScore,
      recordDrillResult,
      saveMatchReplay,
      setActiveTournament,
      awardTournamentMedal,
      addWorldRankingPoints,
      recordPoseCoachScore,
      exportProfileJson,
      importProfileJson,
      passSimsaExam,
      completeDailyQuest,
      incrementQuestProgress,
      setPlayerName,
      setAudioSettings,
      toggleMute,
      resetProgress,
    }),
    [
      state,
      currentBeltVisual,
      nextBeltVisual,
      xpProgressPercent,
      setLocale,
      addXP,
      recordPoomsaeResult,
      recordKyorugiMatch,
      recordRefereeScore,
      markTechniqueMastered,
      recordTerminologyScore,
      recordDrillResult,
      saveMatchReplay,
      setActiveTournament,
      awardTournamentMedal,
      addWorldRankingPoints,
      recordPoseCoachScore,
      exportProfileJson,
      importProfileJson,
      passSimsaExam,
      completeDailyQuest,
      incrementQuestProgress,
      setPlayerName,
      setAudioSettings,
      toggleMute,
      resetProgress,
    ]
  );

  return React.createElement(
    DojangStoreContext.Provider,
    { value },
    children
  );
}

export function useDojangStore(): DojangStoreContextValue {
  const ctx = useContext(DojangStoreContext);
  if (!ctx) {
    throw new Error('useDojangStore must be used within a DojangStoreProvider');
  }
  return ctx;
}
