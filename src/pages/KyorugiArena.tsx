import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dumbbell,
  FastForward,
  Gavel,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Swords,
  Volume2,
} from 'lucide-react';
import type {
  IVRAppealRequest,
  IVRAppealResult,
  PageProps,
} from '../types/taekwondo';
import {
  GAMJEOM_RULES,
  OLYMPIC_WEIGHT_CLASSES,
  REFEREE_COMMANDS,
  REFEREE_SCENARIOS,
} from '../data/kyorugiRules';
import { useDojangStore } from '../store/useDojangStore';
import { soundEngine } from '../audio/soundEngine';
import type {
  AiArchetypeId,
  CombatTechniqueId,
  PlayerInputState,
  ReviewableIncident,
  TrainingPartnerMode,
} from '../engine/combat/combatTypes';
import { AI_ARCHETYPES, AI_ARCHETYPE_LIST } from '../engine/combat/aiBrains';
import { HOTKEY_TO_TECHNIQUE } from '../engine/combat/techniques';
import {
  buildOnDemandIvrIncident,
  createSparringSimulation,
  getActiveRound,
  startNextMatchRound,
  stepSparringSimulation,
  WT_RULES_BRIDGE,
  type SparringSimulationState,
} from '../engine/combat/sparringEngine';
import { OctagonCanvas } from '../components/kyorugi/OctagonCanvas';
import { BroadcastHUD } from '../components/kyorugi/BroadcastHUD';
import { ActionDeck } from '../components/kyorugi/ActionDeck';
import { IVRReplayModal } from '../components/kyorugi/IVRReplayModal';
import { PostMatchScorecard } from '../components/kyorugi/PostMatchScorecard';
import { MatchSetupPanel } from '../components/kyorugi/MatchSetupPanel';
import {
  TRAINING_DRILLS,
  TrainingDojoPanel,
} from '../components/kyorugi/TrainingDojoPanel';
import { RefereeLab } from '../components/kyorugi/RefereeLab';
import { LiveEventTicker } from '../components/kyorugi/LiveEventTicker';

type KyorugiTab = 'match' | 'training' | 'referee';
type MatchPhase = 'ready' | 'live' | 'setup';

function normalizeInitialTab(tab?: string): KyorugiTab {
  if (tab === 'training' || tab === 'dojo') return 'training';
  if (tab === 'referee' || tab === 'lab' || tab === 'rules') return 'referee';
  return 'match';
}

export function KyorugiArena(props: PageProps) {
  const {
    state: dojangState,
    currentBeltVisual,
    recordKyorugiMatch,
    addXP,
  } = useDojangStore();

  const initialNormalizedTab = normalizeInitialTab(props.initialTab);
  const [activeTab, setActiveTab] = useState<KyorugiTab>(initialNormalizedTab);

  // Match setup & phase state:
  // Starts in 'ready' so the 8m×8m Olympic Octagon & Blue/Red fighters are immediately visible
  // in bouncing Olympic stance; clicking SI-JAK! or pressing any combat control starts the bout!
  const [matchPhase, setMatchPhase] = useState<MatchPhase>('ready');
  const [selectedWeightClassId, setSelectedWeightClassId] = useState<string>('m-68');
  const [selectedAiId, setSelectedAiId] = useState<AiArchetypeId>('novice');
  const [roundDurationSec, setRoundDurationSec] = useState<45 | 60 | 120>(60);
  const [isPaused, setIsPaused] = useState(false);

  // IVR modal & Post-match scorecard state
  const [activeIvrIncident, setActiveIvrIncident] =
    useState<ReviewableIncident | null>(null);
  const [matchRewardSummary, setMatchRewardSummary] = useState<{
    xpEarned: number;
    ratingDelta: number;
    spinningKicksLanded: number;
    totalPointsScored: number;
  } | null>(null);
  const matchRecordedRef = useRef(false);

  // Dojo Free Training state
  const [trainingPartnerMode, setTrainingPartnerMode] =
    useState<TrainingPartnerMode>('passive');
  const [activeDrillId, setActiveDrillId] = useState<string>(TRAINING_DRILLS[0].id);
  const [drillStepIndex, setDrillStepIndex] = useState<number>(0);
  const [completedDrillIds, setCompletedDrillIds] = useState<string[]>([]);
  const lastDrillTechEventIdRef = useRef<number>(0);

  const selectedWeightClass = useMemo(
    () =>
      OLYMPIC_WEIGHT_CLASSES.find((w) => w.id === selectedWeightClassId) ??
      OLYMPIC_WEIGHT_CLASSES[1] ??
      OLYMPIC_WEIGHT_CLASSES[0],
    [selectedWeightClassId]
  );

  const selectedAiProfile = AI_ARCHETYPES[selectedAiId];

  // Helper to build a fresh combat simulation
  const createSim = useCallback(
    (
      mode: 'match' | 'training',
      aiId: AiArchetypeId,
      wcId: string,
      duration: number,
      partner: TrainingPartnerMode
    ) => {
      const wc =
        OLYMPIC_WEIGHT_CLASSES.find((w) => w.id === wcId) ??
        OLYMPIC_WEIGHT_CLASSES[0];
      return createSparringSimulation({
        mode,
        aiArchetypeId: aiId,
        weightClassId: wc.id,
        roundDurationSec: duration,
        pssThresholds: {
          body: wc.pssHoguThreshold,
          head: wc.pssHeadThreshold,
        },
        playerBeltColor: currentBeltVisual.primaryColor,
        rules: WT_RULES_BRIDGE,
        trainingPartnerMode: partner,
      });
    },
    [currentBeltVisual.primaryColor]
  );

  const simRef = useRef<SparringSimulationState>(
    createSim(
      initialNormalizedTab === 'training' ? 'training' : 'match',
      selectedAiId,
      selectedWeightClassId,
      roundDurationSec,
      trainingPartnerMode
    )
  );

  const inputRef = useRef<PlayerInputState>({
    moveLeft: false,
    moveRight: false,
    moveUp: false,
    moveDown: false,
    guard: false,
    dash: false,
    queuedTechnique: null,
  });

  // Mutable canvas render snapshot ref (60fps zero-re-render path)
  const canvasRenderRef = useRef({
    simTime: simRef.current.simTime,
    chung: simRef.current.chung,
    hong: simRef.current.hong,
    vfx: simRef.current.vfx,
    refereeCallout: simRef.current.refereeCallout,
    screenShake: simRef.current.screenShake,
    trainingMode: initialNormalizedTab === 'training',
  });

  // Throttled React HUD tick (~20Hz)
  const [, setHudTick] = useState(0);

  const startFreshMatch = useCallback(
    (overrideAiId?: AiArchetypeId, overrideWcId?: string, overrideDur?: 45 | 60 | 120) => {
      soundEngine.unlockAudio();
      const targetAi = overrideAiId ?? selectedAiId;
      const targetWc = overrideWcId ?? selectedWeightClassId;
      const targetDur = overrideDur ?? roundDurationSec;
      if (overrideAiId) setSelectedAiId(overrideAiId);
      simRef.current = createSim('match', targetAi, targetWc, targetDur, trainingPartnerMode);
      matchRecordedRef.current = false;
      setMatchRewardSummary(null);
      setActiveIvrIncident(null);
      setIsPaused(false);
      setMatchPhase('live');
      setHudTick((t) => t + 1);
    },
    [
      createSim,
      selectedAiId,
      selectedWeightClassId,
      roundDurationSec,
      trainingPartnerMode,
    ]
  );

  const startTrainingSession = useCallback(
    (partner: TrainingPartnerMode) => {
      soundEngine.unlockAudio();
      simRef.current = createSim('training', 'counter', selectedWeightClassId, 120, partner);
      lastDrillTechEventIdRef.current = 0;
      setActiveIvrIncident(null);
      setIsPaused(false);
      setHudTick((t) => t + 1);
    },
    [createSim, selectedWeightClassId]
  );

  // Keep `props.initialTab` synced if navigated programmatically
  useEffect(() => {
    if (!props.initialTab) return;
    const next = normalizeInitialTab(props.initialTab);
    setActiveTab(next);
    if (next === 'training') {
      startTrainingSession(trainingPartnerMode);
    }
  }, [props.initialTab, startTrainingSession, trainingPartnerMode]);

  // Switch cleanly between the 3 tabs
  const handleTabChange = (nextTab: KyorugiTab) => {
    soundEngine.unlockAudio();
    soundEngine.playUiClick();
    setActiveTab(nextTab);
    setActiveIvrIncident(null);
    setIsPaused(false);

    if (nextTab === 'training') {
      startTrainingSession(trainingPartnerMode);
    } else if (nextTab === 'match') {
      if (simRef.current.mode !== 'match') {
        simRef.current = createSim(
          'match',
          selectedAiId,
          selectedWeightClassId,
          roundDurationSec,
          trainingPartnerMode
        );
        matchRecordedRef.current = false;
        setMatchRewardSummary(null);
        setMatchPhase('ready');
        setHudTick((t) => t + 1);
      }
    }
  };

  const handlePartnerModeChange = (mode: TrainingPartnerMode) => {
    soundEngine.playUiClick();
    setTrainingPartnerMode(mode);
    if (simRef.current.mode === 'training') {
      simRef.current.trainingPartnerMode = mode;
    }
  };

  // Seamless auto-engage if player presses any combat action while in 'ready' preview state
  const ensureBoutActiveIfReady = useCallback(() => {
    if (activeTab === 'match' && matchPhase === 'ready') {
      simRef.current.kalYeoFreezeTimer = 0;
      setMatchPhase('live');
      soundEngine.playWhistle('short');
      soundEngine.speakKorean('시작');
    }
  }, [activeTab, matchPhase]);

  const triggerTechnique = useCallback(
    (techId: CombatTechniqueId) => {
      soundEngine.unlockAudio();
      ensureBoutActiveIfReady();
      inputRef.current.queuedTechnique = techId;
    },
    [ensureBoutActiveIfReady]
  );

  const triggerDashBreak = useCallback(() => {
    soundEngine.unlockAudio();
    ensureBoutActiveIfReady();
    inputRef.current.dash = true;
  }, [ensureBoutActiveIfReady]);

  const handleHoldControl = useCallback(
    (control: 'moveLeft' | 'moveRight' | 'guard', active: boolean) => {
      soundEngine.unlockAudio();
      if (active) ensureBoutActiveIfReady();
      inputRef.current[control] = active;
    },
    [ensureBoutActiveIfReady]
  );

  const isArenaVisible =
    (activeTab === 'match' && (matchPhase === 'live' || matchPhase === 'ready')) ||
    activeTab === 'training';

  // Keyboard Controls Listener
  useEffect(() => {
    if (!isArenaVisible) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();

      if (key === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        ensureBoutActiveIfReady();
        inputRef.current.moveLeft = true;
      } else if (key === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        ensureBoutActiveIfReady();
        inputRef.current.moveRight = true;
      } else if (key === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        ensureBoutActiveIfReady();
        inputRef.current.guard = true;
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) {
          soundEngine.unlockAudio();
          ensureBoutActiveIfReady();
          inputRef.current.dash = true;
        }
      } else if (key in HOTKEY_TO_TECHNIQUE && !e.repeat) {
        e.preventDefault();
        soundEngine.unlockAudio();
        ensureBoutActiveIfReady();
        inputRef.current.queuedTechnique = HOTKEY_TO_TECHNIQUE[key];
      } else if (key === 'p' && !e.repeat && !activeIvrIncident && matchPhase === 'live') {
        setIsPaused((p) => !p);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'a' || e.key === 'ArrowLeft') {
        inputRef.current.moveLeft = false;
      } else if (key === 'd' || e.key === 'ArrowRight') {
        inputRef.current.moveRight = false;
      } else if (key === 's' || e.key === 'ArrowDown') {
        inputRef.current.guard = false;
      }
    };

    const onBlur = () => {
      inputRef.current.moveLeft = false;
      inputRef.current.moveRight = false;
      inputRef.current.guard = false;
      inputRef.current.dash = false;
      inputRef.current.queuedTechnique = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [isArenaVisible, activeIvrIncident, matchPhase, ensureBoutActiveIfReady]);

  // Main 60fps Combat Loop (also gently animates bouncing stance in 'ready' preview)
  useEffect(() => {
    if (!isArenaVisible) return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;
      const inPreFightReady = activeTab === 'match' && matchPhase === 'ready';

      if (inPreFightReady) {
        // Alive Olympic warm-up bounce on the octagon before Si-jak!
        sim.simTime += dt;
        sim.chung.bouncePhase += dt * 7.5;
        sim.hong.bouncePhase += dt * 7.2;
        sim.refereeCallout = null;
      } else if (!isPaused && !activeIvrIncident) {
        stepSparringSimulation(sim, inputRef.current, dt, WT_RULES_BRIDGE);
        inputRef.current.queuedTechnique = null;
        inputRef.current.dash = false;

        // Drain procedural Web Audio cues
        if (sim.pendingAudio.length > 0) {
          const events = sim.pendingAudio.splice(0, sim.pendingAudio.length);
          for (const ev of events) {
            switch (ev.kind) {
              case 'whoosh':
                soundEngine.playKickWhoosh(1.0);
                break;
              case 'hogu-thud':
                soundEngine.playHoguThud(1.05);
                break;
              case 'pss-score':
                soundEngine.playPssScore((ev.points as 1 | 2 | 3 | 4 | 5) ?? 2);
                break;
              case 'gamjeom':
                soundEngine.playGamJeom();
                break;
              case 'whistle':
                soundEngine.playWhistle('short');
                break;
              case 'kihap':
                soundEngine.playKihap();
                break;
              case 'clapper':
                soundEngine.playClapper();
                break;
              case 'fanfare':
                soundEngine.playPromotionFanfare();
                break;
            }
            if (ev.speakKorean) {
              soundEngine.speakKorean(ev.speakKorean);
            }
          }
        }

        // Track Dojo Free Training Combo Drills
        if (
          sim.mode === 'training' &&
          sim.lastChungScoredTech &&
          sim.lastChungScoredTech.id !== lastDrillTechEventIdRef.current
        ) {
          lastDrillTechEventIdRef.current = sim.lastChungScoredTech.id;
          const tech = sim.lastChungScoredTech.techniqueId;
          const drill =
            TRAINING_DRILLS.find((d) => d.id === activeDrillId) ??
            TRAINING_DRILLS[0];
          const expected = drill.sequence[drillStepIndex];
          if (tech === expected) {
            const nextIdx = drillStepIndex + 1;
            if (nextIdx >= drill.sequence.length) {
              setDrillStepIndex(0);
              soundEngine.playSuccess();
              setCompletedDrillIds((prev) => {
                if (prev.includes(drill.id)) return prev;
                addXP(drill.xpBonus, `Dojo Combo Drill: ${drill.title}`);
                return [...prev, drill.id];
              });
            } else {
              setDrillStepIndex(nextIdx);
            }
          }
        }

        // Persist Official Match Result once when match finishes
        if (
          sim.mode === 'match' &&
          sim.matchState.status === 'finished' &&
          !matchRecordedRef.current
        ) {
          matchRecordedRef.current = true;
          const won = sim.matchState.winner === 'chung';
          const outcome = recordKyorugiMatch({
            opponentName: AI_ARCHETYPES[sim.aiArchetypeId].name,
            opponentTier: AI_ARCHETYPES[sim.aiArchetypeId].name,
            weightClassId: sim.weightClassId,
            won,
            roundsWon: sim.matchState.roundsWon.chung,
            roundsLost: sim.matchState.roundsWon.hong,
            winReason: sim.matchState.winReason ?? 'PTF',
            totalPointsScored: sim.chungTotalScored,
            spinningKicksLanded: sim.chungSpinningLanded,
          });
          setMatchRewardSummary({
            xpEarned: outcome.xpEarned,
            ratingDelta: outcome.ratingDelta,
            spinningKicksLanded: sim.chungSpinningLanded,
            totalPointsScored: sim.chungTotalScored,
          });
        }
      }

      canvasRenderRef.current = {
        simTime: sim.simTime,
        chung: sim.chung,
        hong: sim.hong,
        vfx: sim.vfx,
        refereeCallout: sim.refereeCallout,
        screenShake: sim.screenShake,
        trainingMode: sim.mode === 'training',
      };

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.05) {
        hudSyncAccum = 0;
        setHudTick((t) => (t + 1) % 100000);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    isArenaVisible,
    activeTab,
    matchPhase,
    isPaused,
    activeIvrIncident,
    activeDrillId,
    drillStepIndex,
    addXP,
    recordKyorugiMatch,
  ]);

  // Request IVR (Instant Video Replay)
  const handleRequestIvr = () => {
    const sim = simRef.current;
    if (sim.mode !== 'match' || sim.matchState.ivrRemaining.chung <= 0) return;
    if (sim.matchState.status !== 'in-progress') return;
    soundEngine.unlockAudio();
    soundEngine.playWhistle('double');
    soundEngine.speakKorean('비디오 판독');
    const incident = buildOnDemandIvrIncident(sim);
    setActiveIvrIncident(incident);
  };

  // Resolve IVR Verdict via kukkiwon-data's pure WT rules engine
  const handleResolveIvrVerdict = (
    incident: ReviewableIncident
  ): IVRAppealResult => {
    const sim = simRef.current;

    let appealType: IVRAppealRequest['appealType'] = 'add-head-kick';
    let pointsDelta: number | undefined;
    let targetCorner: 'chung' | 'hong' | undefined;

    if (incident.kind === 'head-kick-review') {
      appealType = 'add-head-kick';
      pointsDelta = incident.pointsToAward?.points === 5 ? 5 : 3;
    } else if (incident.kind === 'turning-bonus-review') {
      if (incident.pointsToAward?.points === 5) {
        appealType = 'add-head-kick';
        pointsDelta = 5;
      } else {
        appealType = 'add-turning-bonus';
        pointsDelta = incident.pointsToAward?.points ?? 4;
      }
    } else if (incident.kind === 'boundary-line-review') {
      appealType = 'cancel-gam-jeom';
    } else {
      appealType = 'add-gam-jeom-opponent';
      targetCorner = 'hong';
    }

    const request: IVRAppealRequest = {
      corner: 'chung',
      appealType,
      pointsDelta,
      targetCorner,
      reason: incident.summary,
    };

    const { match, result } = WT_RULES_BRIDGE.resolveIvrAppeal(
      sim.matchState,
      request,
      incident.willOverturn
    );

    sim.matchState = match;
    sim.reviewableIncident = null;

    if (result.upheld) {
      soundEngine.playSuccess();
      if (incident.pointsToAward?.corner === 'chung') {
        sim.chungTotalScored += incident.pointsToAward.points;
      }
    } else {
      soundEngine.playGamJeom();
    }

    setHudTick((t) => t + 1);
    return result;
  };

  const sim = simRef.current;
  const currentRound = getActiveRound(sim.matchState);
  const canRequestIvr =
    sim.mode === 'match' &&
    matchPhase === 'live' &&
    sim.matchState.status === 'in-progress' &&
    sim.matchState.ivrRemaining.chung > 0 &&
    !activeIvrIncident;

  const currentAiIdx = AI_ARCHETYPE_LIST.findIndex((a) => a.id === selectedAiId);
  const nextAiProfile =
    currentAiIdx >= 0 && currentAiIdx < AI_ARCHETYPE_LIST.length - 1
      ? AI_ARCHETYPE_LIST[currentAiIdx + 1]
      : null;

  const activeDrill =
    TRAINING_DRILLS.find((d) => d.id === activeDrillId) ?? TRAINING_DRILLS[0];
  const highlightedTrainingTech =
    activeTab === 'training' ? activeDrill.sequence[drillStepIndex] ?? null : null;

  const distanceMeters = Math.hypot(
    sim.hong.x - sim.chung.x,
    sim.hong.z - sim.chung.z
  );

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
      {/* Top Module Header & 3 Primary Mode Tabs */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-korean text-xs font-bold tracking-widest text-[#F0B93A]">
              겨루기 올림픽 경기장
            </span>
            <span className="text-white/25">·</span>
            <span className="font-score text-xs font-semibold text-[#A9B2C3]">
              8M × 8M WT OLYMPIC OCTAGON
            </span>
          </div>
          <h1 className="font-display-regal text-2xl font-bold tracking-wide text-[#F5F2EB] sm:text-3xl">
            KYORUGI OCTAGON
          </h1>
        </div>

        {/* 3 Mode Tabs */}
        <div
          className="inline-flex rounded-xl border border-white/12 bg-[#0D131F] p-1"
          role="tablist"
          aria-label="Kyorugi Arena Modes"
        >
          {(
            [
              { id: 'match' as const, label: 'Olympic Match', icon: Swords },
              { id: 'training' as const, label: 'Sparring Dojo', icon: Dumbbell },
              { id: 'referee' as const, label: 'Referee Lab', icon: Gavel },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(tab.id)}
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition sm:px-4 ${
                  active
                    ? 'bg-gradient-to-r from-[#1E6BFF] to-[#3B82F6] text-white shadow-md'
                    : 'text-[#A9B2C3] hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* FULL MATCH SETUP / TOURNAMENT LADDER VIEW (when toggled) */}
      {activeTab === 'match' && matchPhase === 'setup' && (
        <MatchSetupPanel
          weightClasses={OLYMPIC_WEIGHT_CLASSES}
          selectedWeightClassId={selectedWeightClassId}
          onSelectWeightClass={(id) => {
            soundEngine.playUiClick();
            setSelectedWeightClassId(id);
          }}
          selectedAiId={selectedAiId}
          onSelectAi={(id) => {
            soundEngine.playUiClick();
            setSelectedAiId(id);
          }}
          roundDurationSec={roundDurationSec}
          onSelectRoundDuration={(sec) => {
            soundEngine.playUiClick();
            setRoundDurationSec(sec);
          }}
          olympicRating={dojangState.olympicRating}
          wins={dojangState.kyorugiWins}
          losses={dojangState.kyorugiLosses}
          onStartMatch={() => startFreshMatch()}
        />
      )}

      {/* LIVE OCTAGON ARENA (Tab 1 Olympic Match & Tab 2 Sparring Dojo) */}
      {isArenaVisible && (
        <div className="space-y-3">
          {/* Official WT Broadcast Scoreboard HUD */}
          <BroadcastHUD
            playerName={dojangState.playerName}
            playerBeltLabel={currentBeltVisual.shortName}
            aiProfile={selectedAiProfile}
            weightClass={selectedWeightClass}
            matchState={sim.matchState}
            currentRound={currentRound}
            chungFighter={sim.chung}
            hongFighter={sim.hong}
            lastImpact={sim.lastImpact}
            pssThresholds={sim.pssThresholds}
            reviewableIncident={sim.reviewableIncident}
            onRequestIvr={handleRequestIvr}
            canRequestIvr={canRequestIvr}
            isBetweenRounds={sim.matchState.status === 'between-rounds'}
            betweenRoundsTimer={sim.betweenRoundsTimer}
            trainingMode={activeTab === 'training'}
            trainingHits={sim.trainingHits}
            trainingBestPower={sim.trainingBestPower}
          />

          {/* Compact Arena Utility & Quick-Setup Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {activeTab === 'match' && (
                <>
                  {matchPhase === 'ready' ? (
                    <button
                      type="button"
                      onClick={() => startFreshMatch()}
                      className="gold-glow inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#1E6BFF] to-[#F0B93A] px-3.5 py-1.5 text-xs font-extrabold text-white transition hover:brightness-110"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      START BOUT · SI-JAK!
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsPaused((p) => !p)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-bold text-[#F5F2EB] hover:bg-white/10"
                    >
                      {isPaused ? (
                        <>
                          <Play className="h-3.5 w-3.5 text-emerald-400" /> Resume
                        </>
                      ) : (
                        <>
                          <Pause className="h-3.5 w-3.5 text-[#FFD466]" /> Pause (P)
                        </>
                      )}
                    </button>
                  )}

                  {matchPhase === 'live' && sim.matchState.status === 'between-rounds' && (
                    <button
                      type="button"
                      onClick={() => {
                        startNextMatchRound(simRef.current, WT_RULES_BRIDGE);
                        setHudTick((t) => t + 1);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#F0B93A] px-3 py-1.5 text-xs font-extrabold text-[#090C12] hover:bg-[#FFD466]"
                    >
                      <FastForward className="h-3.5 w-3.5" />
                      Start Round {sim.matchState.currentRound + 1} Now
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => startFreshMatch()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#A9B2C3] hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restart Bout
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setMatchPhase('setup');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#F0B93A]/35 bg-[#F0B93A]/10 px-3 py-1.5 text-xs font-bold text-[#FFD466] hover:bg-[#F0B93A]/20"
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    Opponent & Weight Setup
                  </button>

                  {/* Quick 4-Archetype Pills */}
                  <div className="hidden items-center gap-1 rounded-lg border border-white/10 bg-[#0A0F1A] p-0.5 xl:flex">
                    {AI_ARCHETYPE_LIST.map((ai) => (
                      <button
                        key={ai.id}
                        type="button"
                        onClick={() => startFreshMatch(ai.id)}
                        className={`cursor-pointer rounded-md px-2 py-1 text-[10px] font-bold transition ${
                          selectedAiId === ai.id
                            ? 'bg-[#E63946] text-white'
                            : 'text-[#A9B2C3] hover:text-white'
                        }`}
                      >
                        {ai.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {activeTab === 'training' && (
                <button
                  type="button"
                  onClick={() => startTrainingSession(trainingPartnerMode)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#A9B2C3] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Positions & Hits
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlockAudio();
                soundEngine.speakKorean('차렷, 경례, 준비, 시작');
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#A9B2C3] hover:text-[#FFD466]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Korean Ref Audio
            </button>
          </div>

          {/* 2.5D Olympic Octagon Canvas */}
          <div className="relative">
            <OctagonCanvas renderStateRef={canvasRenderRef} />

            {/* Subtle Top Banner in Pre-Fight Ready State (keeps fighters 100% unobstructed!) */}
            {activeTab === 'match' && matchPhase === 'ready' && (
              <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center px-4">
                <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border border-[#F0B93A]/50 bg-[#070A12]/85 px-4 py-2.5 shadow-2xl backdrop-blur-md">
                  <div className="text-left">
                    <div className="font-korean text-xs font-bold text-[#FFD466]">
                      준비 · JUNBI — {selectedWeightClass.label} vs {selectedAiProfile.name}
                    </div>
                    <div className="text-[11px] text-[#A9B2C3]">
                      Press any combat key (<span className="text-white">A/D, J–O</span>) or click below to begin Best-of-3 ({roundDurationSec === 120 ? '2:00 Olympic' : `${roundDurationSec}s`} rounds)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startFreshMatch()}
                    className="gold-glow inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1E6BFF] to-[#F0B93A] px-4 py-2 text-xs font-extrabold tracking-wide text-white transition hover:brightness-110"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    SI-JAK! (FIGHT)
                  </button>
                </div>
              </div>
            )}

            {/* Pause Overlay */}
            {isPaused && !activeIvrIncident && matchPhase === 'live' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-black/65 backdrop-blur-xs">
                <div className="font-korean text-lg font-bold text-[#F0B93A]">
                  시간 · SHI-GAN!
                </div>
                <div className="font-display-regal mt-1 text-2xl font-bold text-white">
                  BOUT PAUSED
                </div>
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#F0B93A] px-5 py-2.5 text-xs font-extrabold text-[#090C12] hover:bg-[#FFD466]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  GYE-SOK! (RESUME)
                </button>
              </div>
            )}
          </div>

          {/* Tactile On-Screen Action Deck + Keybind Guide */}
          <ActionDeck
            chung={sim.chung}
            disabled={
              isPaused ||
              Boolean(activeIvrIncident) ||
              (activeTab === 'match' &&
                matchPhase === 'live' &&
                sim.matchState.status === 'finished')
            }
            highlightTechniqueId={highlightedTrainingTech}
            onTriggerTechnique={triggerTechnique}
            onHoldControl={handleHoldControl}
            onDashBreak={triggerDashBreak}
          />

          {/* Training Dojo Telemetry Panel OR Live Match Telemetry Ticker */}
          {activeTab === 'training' ? (
            <TrainingDojoPanel
              partnerMode={trainingPartnerMode}
              onChangePartnerMode={handlePartnerModeChange}
              distanceMeters={distanceMeters}
              pssThresholds={sim.pssThresholds}
              lastImpact={sim.lastImpact}
              activeDrillId={activeDrillId}
              drillStepIndex={drillStepIndex}
              completedDrillIds={completedDrillIds}
              onSelectDrill={(id) => {
                soundEngine.playUiClick();
                setActiveDrillId(id);
                setDrillStepIndex(0);
              }}
            />
          ) : (
            <LiveEventTicker log={sim.matchState.log} />
          )}
        </div>
      )}

      {/* TAB 3: CENTER REFEREE LAB (JOO-SHIM CHALLENGE) */}
      {activeTab === 'referee' && (
        <RefereeLab
          scenarios={REFEREE_SCENARIOS}
          commands={REFEREE_COMMANDS}
          gamJeomRules={GAMJEOM_RULES}
        />
      )}

      {/* IVR Slow-Motion Video Replay Modal */}
      {activeIvrIncident && (
        <IVRReplayModal
          incident={activeIvrIncident}
          chungBeltColor={sim.chung.beltColor}
          hongBeltColor={sim.hong.beltColor}
          onResolveVerdict={handleResolveIvrVerdict}
          onClose={() => {
            setActiveIvrIncident(null);
            soundEngine.speakKorean('계속');
          }}
        />
      )}

      {/* Official WT Post-Match Scorecard Modal */}
      {activeTab === 'match' &&
        matchPhase === 'live' &&
        sim.matchState.status === 'finished' && (
          <PostMatchScorecard
            matchState={sim.matchState}
            playerName={dojangState.playerName}
            aiProfile={selectedAiProfile}
            weightClass={selectedWeightClass}
            rewardSummary={matchRewardSummary}
            onRematch={() => startFreshMatch()}
            onBackToSetup={() => {
              soundEngine.playUiClick();
              setMatchPhase('setup');
            }}
            onNextOpponent={
              nextAiProfile
                ? () => startFreshMatch(nextAiProfile.id)
                : undefined
            }
          />
        )}
    </div>
  );
}

export default KyorugiArena;
