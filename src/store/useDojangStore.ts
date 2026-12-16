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
  DojangState,
  KyorugiMatchRecord,
  PoomsaeScoreBreakdown,
  SimsaCertificate,
} from '../types/taekwondo';
import { soundEngine } from '../audio/soundEngine';

const STORAGE_KEY = 'kukkiwon_neo_dojang_state_v1';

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

export interface BeltVisualSpec {
  id: BeltRankId;
  order: number;
  shortName: string;
  englishName: string;
  koreanName: string;
  primaryColor: string;
  secondaryColor?: string;
  stripeColor?: string;
  danBars?: number;
  dobokCollar: 'white' | 'poom' | 'black';
  requiredXP: number;
  nextPoomsaeId?: string;
}

export const BELT_VISUALS: Record<BeltRankId, BeltVisualSpec> = {
  '10-geup': {
    id: '10-geup',
    order: 0,
    shortName: '10th Geup',
    englishName: 'White Belt',
    koreanName: '10급 흰띠',
    primaryColor: '#F3F4F6',
    dobokCollar: 'white',
    requiredXP: 0,
    nextPoomsaeId: 'taegeuk-1',
  },
  '9-geup': {
    id: '9-geup',
    order: 1,
    shortName: '9th Geup',
    englishName: 'White-Yellow Stripe',
    koreanName: '9급 흰노랑띠',
    primaryColor: '#F3F4F6',
    stripeColor: '#FACC15',
    dobokCollar: 'white',
    requiredXP: 250,
    nextPoomsaeId: 'taegeuk-1',
  },
  '8-geup': {
    id: '8-geup',
    order: 2,
    shortName: '8th Geup',
    englishName: 'Yellow Belt',
    koreanName: '8급 노랑띠',
    primaryColor: '#FACC15',
    dobokCollar: 'white',
    requiredXP: 550,
    nextPoomsaeId: 'taegeuk-2',
  },
  '7-geup': {
    id: '7-geup',
    order: 3,
    shortName: '7th Geup',
    englishName: 'Yellow-Green Stripe',
    koreanName: '7급 노랑초록띠',
    primaryColor: '#FACC15',
    stripeColor: '#22C55E',
    dobokCollar: 'white',
    requiredXP: 900,
    nextPoomsaeId: 'taegeuk-3',
  },
  '6-geup': {
    id: '6-geup',
    order: 4,
    shortName: '6th Geup',
    englishName: 'Green Belt',
    koreanName: '6급 초록띠',
    primaryColor: '#16A34A',
    dobokCollar: 'white',
    requiredXP: 1350,
    nextPoomsaeId: 'taegeuk-4',
  },
  '5-geup': {
    id: '5-geup',
    order: 5,
    shortName: '5th Geup',
    englishName: 'Green-Blue Stripe',
    koreanName: '5급 초록파랑띠',
    primaryColor: '#16A34A',
    stripeColor: '#2563EB',
    dobokCollar: 'white',
    requiredXP: 1850,
    nextPoomsaeId: 'taegeuk-5',
  },
  '4-geup': {
    id: '4-geup',
    order: 6,
    shortName: '4th Geup',
    englishName: 'Blue Belt',
    koreanName: '4급 파랑띠',
    primaryColor: '#1E6BFF',
    dobokCollar: 'white',
    requiredXP: 2450,
    nextPoomsaeId: 'taegeuk-6',
  },
  '3-geup': {
    id: '3-geup',
    order: 7,
    shortName: '3rd Geup',
    englishName: 'Blue-Red Stripe',
    koreanName: '3급 파랑빨강띠',
    primaryColor: '#1E6BFF',
    stripeColor: '#E63946',
    dobokCollar: 'white',
    requiredXP: 3150,
    nextPoomsaeId: 'taegeuk-7',
  },
  '2-geup': {
    id: '2-geup',
    order: 8,
    shortName: '2nd Geup',
    englishName: 'Red Belt',
    koreanName: '2급 빨강띠',
    primaryColor: '#E63946',
    dobokCollar: 'white',
    requiredXP: 3950,
    nextPoomsaeId: 'taegeuk-8',
  },
  '1-geup': {
    id: '1-geup',
    order: 9,
    shortName: '1st Geup',
    englishName: 'Red-Black Belt (Bo-Dan)',
    koreanName: '1급 품띠',
    primaryColor: '#E63946',
    secondaryColor: '#111827',
    stripeColor: '#111827',
    dobokCollar: 'poom',
    requiredXP: 4900,
    nextPoomsaeId: 'koryo',
  },
  '1-dan': {
    id: '1-dan',
    order: 10,
    shortName: '1st Dan',
    englishName: 'Black Belt — Chodan',
    koreanName: '1단 초단',
    primaryColor: '#111622',
    danBars: 1,
    dobokCollar: 'black',
    requiredXP: 6000,
    nextPoomsaeId: 'koryo',
  },
  '2-dan': {
    id: '2-dan',
    order: 11,
    shortName: '2nd Dan',
    englishName: 'Black Belt — Idan',
    koreanName: '2단 이단',
    primaryColor: '#111622',
    danBars: 2,
    dobokCollar: 'black',
    requiredXP: 7400,
    nextPoomsaeId: 'keumgang',
  },
  '3-dan': {
    id: '3-dan',
    order: 12,
    shortName: '3rd Dan',
    englishName: 'Black Belt — Samdan',
    koreanName: '3단 삼단',
    primaryColor: '#111622',
    danBars: 3,
    dobokCollar: 'black',
    requiredXP: 9000,
    nextPoomsaeId: 'taebaek',
  },
  '4-dan': {
    id: '4-dan',
    order: 13,
    shortName: '4th Dan',
    englishName: 'Master — Sadan (Sabumnim)',
    koreanName: '4단 사범',
    primaryColor: '#111622',
    danBars: 4,
    dobokCollar: 'black',
    requiredXP: 11000,
    nextPoomsaeId: 'pyongwon',
  },
  '5-dan': {
    id: '5-dan',
    order: 14,
    shortName: '5th Dan',
    englishName: 'Master — Odan',
    koreanName: '5단 오단',
    primaryColor: '#111622',
    danBars: 5,
    dobokCollar: 'black',
    requiredXP: 13500,
    nextPoomsaeId: 'sipjin',
  },
  '6-dan': {
    id: '6-dan',
    order: 15,
    shortName: '6th Dan',
    englishName: 'Master — Yukdan',
    koreanName: '6단 육단',
    primaryColor: '#111622',
    danBars: 6,
    dobokCollar: 'black',
    requiredXP: 16500,
    nextPoomsaeId: 'jitae',
  },
  '7-dan': {
    id: '7-dan',
    order: 16,
    shortName: '7th Dan',
    englishName: 'Senior Master — Childan',
    koreanName: '7단 칠단',
    primaryColor: '#111622',
    danBars: 7,
    dobokCollar: 'black',
    requiredXP: 20000,
    nextPoomsaeId: 'chonkwon',
  },
  '8-dan': {
    id: '8-dan',
    order: 17,
    shortName: '8th Dan',
    englishName: 'Grandmaster — Paldan',
    koreanName: '8단 팔단',
    primaryColor: '#111622',
    danBars: 8,
    dobokCollar: 'black',
    requiredXP: 24000,
    nextPoomsaeId: 'hansoo',
  },
  '9-dan': {
    id: '9-dan',
    order: 18,
    shortName: '9th Dan',
    englishName: 'Supreme Grandmaster — Gudan',
    koreanName: '9단 대사범',
    primaryColor: '#111622',
    danBars: 9,
    dobokCollar: 'black',
    requiredXP: 30000,
    nextPoomsaeId: 'ilyeo',
  },
};

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createInitialDojangState(): DojangState {
  return {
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
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<DojangState>;
    const merged: DojangState = {
      ...base,
      ...parsed,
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
    };

    // Update daily streak gracefully on new day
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

export interface DojangStoreContextValue {
  state: DojangState;
  currentBeltVisual: BeltVisualSpec;
  nextBeltVisual: BeltVisualSpec | null;
  xpProgressPercent: number;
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
  passSimsaExam: (input: PassSimsaExamInput) => SimsaCertificate;
  completeDailyQuest: (questId: string, xpReward?: number) => boolean;
  incrementQuestProgress: (questId: string, delta?: number) => void;
  setPlayerName: (name: string) => void;
  setAudioSettings: (partial: Partial<AudioSettings>) => void;
  toggleMute: () => void;
  resetProgress: () => void;
}

const DojangStoreContext = createContext<DojangStoreContextValue | null>(null);

export function DojangStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<DojangState>(() => loadInitialState());

  // Sync audio settings with soundEngine
  useEffect(() => {
    soundEngine.setSettings(state.audio);
  }, [state.audio]);

  // Persist to localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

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
      addXP,
      recordPoomsaeResult,
      recordKyorugiMatch,
      recordRefereeScore,
      markTechniqueMastered,
      recordTerminologyScore,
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
      addXP,
      recordPoomsaeResult,
      recordKyorugiMatch,
      recordRefereeScore,
      markTechniqueMastered,
      recordTerminologyScore,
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
