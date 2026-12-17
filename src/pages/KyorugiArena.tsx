import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Dumbbell,
  FastForward,
  Film,
  Gamepad2,
  Gavel,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Swords,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react';
import type {
  BeltDrillDefinition,
  BlockZone,
  CombatAttackId,
  CombatMoveId,
  ControlMode,
  FeintId,
  FootworkId,
  IVRAppealRequest,
  IVRAppealResult,
  OlympicTournamentState,
  PageProps,
  TournamentPlacement,
  TournamentSeed,
  TournamentStage,
} from '../types/taekwondo';
import {
  GAMJEOM_RULES,
  OLYMPIC_WEIGHT_CLASSES,
  REFEREE_COMMANDS,
  REFEREE_SCENARIOS,
} from '../data/kyorugiRules';
import { BELT_DRILLS, COMBO_CATALOG } from '../data/combatCurriculum';
import {
  createOlympicTournament,
  getActivePlayerMatch,
  getMedalFromPlacement,
  getOpponentForPlayer,
  getRankingPointsForPlacement,
  recordPlayerTournamentMatchResult,
  startTournamentFromWeighIn,
} from '../engine/rules/tournamentEngine';
import { useDojangStore } from '../store/useDojangStore';
import { soundEngine } from '../audio/soundEngine';
import { useI18n } from '../i18n';
import { KoreanTerm } from '../components/common/KoreanTerm';
import type {
  AiArchetypeId,
  PlayerInputState,
  ReviewableIncident,
} from '../engine/combat/combatTypes';
import { AI_ARCHETYPES, AI_ARCHETYPE_LIST } from '../engine/combat/aiBrains';
import {
  classifyDistanceZone,
  HOTKEY_TO_ATTACK,
} from '../engine/combat/techniques';
import {
  buildMatchReplayRecording,
  buildOnDemandIvrIncident,
  createSparringSimulation,
  EMPTY_PLAYER_INPUT,
  getActiveRound,
  startNextMatchRound,
  stepSparringSimulation,
  WT_RULES_BRIDGE,
  type SparringSimulationState,
} from '../engine/combat/sparringEngine';
import {
  mergePlayerInputs,
  pollGamepadInputs,
  type GamepadPollMemory,
} from '../engine/combat/gamepadInput';
import {
  OctagonCanvas,
  type LiveOctagonRenderState,
} from '../components/kyorugi/OctagonCanvas';
import { BroadcastHUD } from '../components/kyorugi/BroadcastHUD';
import { ActionDeck } from '../components/kyorugi/ActionDeck';
import { TouchArcadeOverlay } from '../components/kyorugi/TouchArcadeOverlay';
import { IVRReplayModal } from '../components/kyorugi/IVRReplayModal';
import { PostMatchScorecard } from '../components/kyorugi/PostMatchScorecard';
import { MatchSetupPanel } from '../components/kyorugi/MatchSetupPanel';
import { TournamentBracketPanel } from '../components/kyorugi/TournamentBracketPanel';
import { BeltDrillsPanel } from '../components/kyorugi/BeltDrillsPanel';
import { ReplayAnalysisPanel } from '../components/kyorugi/ReplayAnalysisPanel';
import { RefereeLab } from '../components/kyorugi/RefereeLab';
import { LiveEventTicker } from '../components/kyorugi/LiveEventTicker';

type KyorugiTab = 'match' | 'tournament' | 'drills' | 'replay' | 'referee';
type MatchPhase = 'ready' | 'live' | 'setup';

function normalizeInitialTab(tab?: string): KyorugiTab {
  if (tab === 'tournament' || tab === 'bracket' || tab === 'olympic') {
    return 'tournament';
  }
  if (tab === 'drills' || tab === 'training' || tab === 'dojo') return 'drills';
  if (tab === 'replay' || tab === 'review') return 'replay';
  if (tab === 'referee' || tab === 'lab' || tab === 'rules') return 'referee';
  return 'match';
}

function mapSeedTierToAiArchetype(
  tier: TournamentSeed['aiTier']
): AiArchetypeId {
  switch (tier) {
    case 'novice':
      return 'novice';
    case 'national':
      return 'counter';
    case 'grand-prix':
      return 'tactician';
    case 'olympic':
    default:
      return 'olympian';
  }
}

function getPartnerModeForDrill(drill: BeltDrillDefinition) {
  if (drill.pillar === 'blocking') return 'drill-attacker' as const;
  return 'passive' as const;
}

export function KyorugiArena(props: PageProps) {
  const { locale, t, lt } = useI18n();
  const {
    state: dojangState,
    currentBeltVisual,
    recordKyorugiMatch,
    recordDrillResult,
    saveMatchReplay,
    setActiveTournament,
    awardTournamentMedal,
    addWorldRankingPoints,
  } = useDojangStore();

  const initialNormalizedTab = normalizeInitialTab(props.initialTab);
  const [activeTab, setActiveTab] = useState<KyorugiTab>(initialNormalizedTab);

  // Match phase & configuration
  const [matchPhase, setMatchPhase] = useState<MatchPhase>('ready');
  const [selectedWeightClassId, setSelectedWeightClassId] = useState<string>('m-68');
  const [selectedAiId, setSelectedAiId] = useState<AiArchetypeId>('novice');
  const [controlMode, setControlMode] = useState<ControlMode>('solo-ai');
  const [roundDurationSec, setRoundDurationSec] = useState<45 | 60 | 120>(60);
  const [isPaused, setIsPaused] = useState(false);
  const [gamepadCount, setGamepadCount] = useState(0);

  // v6.0 Touch Arcade Overlay: auto-enabled on coarse-pointer / <1024px viewports, toggleable anytime!
  const [touchPadEnabled, setTouchPadEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth < 1024 ||
      Boolean(window.matchMedia?.('(pointer: coarse)').matches)
    );
  });
  const touchPadManualRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      if (touchPadManualRef.current) return;
      const shouldShow =
        window.innerWidth < 1024 ||
        Boolean(window.matchMedia?.('(pointer: coarse)').matches);
      setTouchPadEnabled(shouldShow);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // v5.0 Active Olympic Tournament bout context
  const [activeTournamentBout, setActiveTournamentBout] = useState<{
    tournamentId: string;
    matchId: string;
    stage: TournamentStage;
    opponentSeed: TournamentSeed;
  } | null>(null);
  const [completedTournamentResult, setCompletedTournamentResult] = useState<{
    stage: TournamentStage;
    opponentSeed: TournamentSeed;
    nextStatus: OlympicTournamentState['status'];
    placement?: TournamentPlacement;
  } | null>(null);

  // IVR modal, Replay focus, & Post-match scorecard state
  const [activeIvrIncident, setActiveIvrIncident] =
    useState<ReviewableIncident | null>(null);
  const [selectedReplayId, setSelectedReplayId] = useState<string | null>(null);
  const [matchRewardSummary, setMatchRewardSummary] = useState<{
    xpEarned: number;
    ratingDelta: number;
    spinningKicksLanded: number;
    totalPointsScored: number;
    replayId: string;
  } | null>(null);
  const matchRecordedRef = useRef(false);

  // White → Black Belt Drills Academy state
  const initialDrill = useMemo(() => {
    if (props.initialDrillId) {
      const found = BELT_DRILLS.find((d) => d.id === props.initialDrillId);
      if (found) return found;
    }
    if (props.initialBeltId) {
      const byBelt = BELT_DRILLS.find((d) => d.beltLevel === props.initialBeltId);
      if (byBelt) return byBelt;
    }
    return BELT_DRILLS[0];
  }, [props.initialDrillId, props.initialBeltId]);

  const [activeDrill, setActiveDrill] = useState<BeltDrillDefinition>(initialDrill);
  const [drillStepIndex, setDrillStepIndex] = useState(0);
  const [drillRepsCompleted, setDrillRepsCompleted] = useState(0);
  const [drillMistakes, setDrillMistakes] = useState(0);
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [drillFeedback, setDrillFeedback] = useState<{
    tone: 'good' | 'warn' | 'complete';
    text: string;
  } | null>(null);

  const lastSeenMoveIdRef = useRef(0);
  const lastSeenBlockIdRef = useRef(0);

  const selectedWeightClass = useMemo(
    () =>
      OLYMPIC_WEIGHT_CLASSES.find((w) => w.id === selectedWeightClassId) ??
      OLYMPIC_WEIGHT_CLASSES[1] ??
      OLYMPIC_WEIGHT_CLASSES[0],
    [selectedWeightClassId]
  );

  const selectedAiProfile = AI_ARCHETYPES[selectedAiId];

  const chungBeltConfig = useMemo(
    () => ({
      primary: currentBeltVisual.primaryColor,
      secondary: currentBeltVisual.secondaryColor,
      stripe: currentBeltVisual.stripeColor,
      danBars: currentBeltVisual.danBars,
      collarStyle: currentBeltVisual.dobokCollar,
    }),
    [currentBeltVisual]
  );

  const createSim = useCallback(
    (
      mode: 'match' | 'training',
      aiId: AiArchetypeId,
      wcId: string,
      duration: number,
      drill?: BeltDrillDefinition,
      overrideControlMode: ControlMode = 'solo-ai',
      opponentSignatureMove?: CombatAttackId
    ) => {
      const wc =
        OLYMPIC_WEIGHT_CLASSES.find((w) => w.id === wcId) ??
        OLYMPIC_WEIGHT_CLASSES[0];
      return createSparringSimulation({
        mode,
        controlMode: mode === 'match' ? overrideControlMode : 'solo-ai',
        aiArchetypeId: aiId,
        opponentSignatureMove,
        weightClassId: wc.id,
        roundDurationSec: duration,
        pssThresholds: {
          body: wc.pssHoguThreshold,
          head: wc.pssHeadThreshold,
        },
        playerBeltColor: currentBeltVisual.primaryColor,
        playerBeltStripeColor: currentBeltVisual.stripeColor,
        playerDanBars: currentBeltVisual.danBars,
        rules: WT_RULES_BRIDGE,
        trainingPartnerMode: drill ? getPartnerModeForDrill(drill) : 'passive',
        drillIncomingSequence: drill?.incomingAttackSequence,
      });
    },
    [currentBeltVisual]
  );

  const simRef = useRef<SparringSimulationState>(
    createSim(
      initialNormalizedTab === 'drills' ? 'training' : 'match',
      selectedAiId,
      selectedWeightClassId,
      roundDurationSec,
      initialDrill,
      controlMode
    )
  );

  const inputRef = useRef<PlayerInputState>({ ...EMPTY_PLAYER_INPUT });
  const input2Ref = useRef<PlayerInputState>({ ...EMPTY_PLAYER_INPUT });

  // Double-tap detector for P1 (A+A / D+D) and P2 (ArrowLeft+Left / ArrowRight+Right)
  const lastTapTimeRef = useRef<{ a: number; d: number }>({ a: 0, d: 0 });
  const p2TapTimeRef = useRef<{ left: number; right: number }>({
    left: 0,
    right: 0,
  });
  const gamepadMemoryRef = useRef<Record<number, GamepadPollMemory>>({});
  const gamepadCountRef = useRef(0);

  const canvasRenderRef = useRef<LiveOctagonRenderState>({
    simTime: simRef.current.simTime,
    chung: simRef.current.chung,
    hong: simRef.current.hong,
    vfx: simRef.current.vfx,
    refereeCallout: simRef.current.refereeCallout,
    lastImpact: simRef.current.lastImpact,
    lastFootPlant: simRef.current.lastFootPlant,
    screenShake: simRef.current.screenShake,
    trainingMode: initialNormalizedTab === 'drills',
  });

  const [, setHudTick] = useState(0);

  const startFreshMatch = useCallback(
    (
      overrideAiId?: AiArchetypeId,
      overrideWcId?: string,
      overrideDur?: 45 | 60 | 120,
      overrideMode?: ControlMode,
      keepTournamentBout = false,
      signatureMove?: CombatAttackId
    ) => {
      soundEngine.unlockAudio();
      const targetAi = overrideAiId ?? selectedAiId;
      const targetWc = overrideWcId ?? selectedWeightClassId;
      const targetDur = overrideDur ?? roundDurationSec;
      const targetMode = overrideMode ?? controlMode;
      if (overrideAiId) setSelectedAiId(overrideAiId);
      if (overrideMode) setControlMode(overrideMode);
      if (!keepTournamentBout) {
        setActiveTournamentBout(null);
        setCompletedTournamentResult(null);
      }
      simRef.current = createSim(
        'match',
        targetAi,
        targetWc,
        targetDur,
        undefined,
        targetMode,
        signatureMove
      );
      input2Ref.current = { ...EMPTY_PLAYER_INPUT };
      matchRecordedRef.current = false;
      setMatchRewardSummary(null);
      setActiveIvrIncident(null);
      setIsPaused(false);
      setIsDemoPlaying(false);
      setMatchPhase('live');
      setHudTick((t) => t + 1);
    },
    [createSim, selectedAiId, selectedWeightClassId, roundDurationSec, controlMode]
  );

  const handleDrawAndStartTournament = useCallback(
    (weightClassId: string) => {
      soundEngine.unlockAudio();
      soundEngine.playClapper();
      const drawn = createOlympicTournament(
        weightClassId,
        dojangState.playerName,
        dojangState.currentBeltId
      );
      const started = startTournamentFromWeighIn(drawn);
      setActiveTournament(started);
      setSelectedWeightClassId(weightClassId);
      setActiveTournamentBout(null);
      setCompletedTournamentResult(null);
    },
    [dojangState.playerName, dojangState.currentBeltId, setActiveTournament]
  );

  const handleFightNextTournamentMatch = useCallback(() => {
    const tourney = dojangState.activeTournament;
    if (!tourney || tourney.status !== 'active') return;
    const match = getActivePlayerMatch(tourney);
    const opponent = getOpponentForPlayer(tourney);
    if (!match || !opponent) return;

    const aiTier = mapSeedTierToAiArchetype(opponent.aiTier);
    setSelectedWeightClassId(tourney.weightClassId);
    setControlMode('solo-ai');
    setActiveTournamentBout({
      tournamentId: tourney.id,
      matchId: match.matchId,
      stage: tourney.stage,
      opponentSeed: opponent,
    });
    setCompletedTournamentResult(null);
    setActiveTab('match');
    startFreshMatch(
      aiTier,
      tourney.weightClassId,
      roundDurationSec,
      'solo-ai',
      true,
      opponent.signatureMove
    );
  }, [dojangState.activeTournament, roundDurationSec, startFreshMatch]);

  const handleResetTournament = useCallback(() => {
    soundEngine.playUiClick();
    setActiveTournament(null);
    setActiveTournamentBout(null);
    setCompletedTournamentResult(null);
  }, [setActiveTournament]);

  const startDrillSession = useCallback(
    (drill: BeltDrillDefinition) => {
      soundEngine.unlockAudio();
      setActiveDrill(drill);
      setDrillStepIndex(0);
      setDrillRepsCompleted(0);
      setDrillMistakes(0);
      setIsDemoPlaying(false);
      setDrillFeedback(null);
      simRef.current = createSim('training', 'counter', selectedWeightClassId, 120, drill);
      // Position fighters cleanly for the drill's target distance
      if (drill.pillar === 'blocking') {
        simRef.current.chung.x = -0.8;
        simRef.current.hong.x = 0.72;
      } else if (drill.targetDistance === 'long') {
        simRef.current.chung.x = -1.45;
        simRef.current.hong.x = 1.0;
      } else {
        simRef.current.chung.x = -0.85;
        simRef.current.hong.x = 0.85;
      }
      lastSeenMoveIdRef.current = 0;
      lastSeenBlockIdRef.current = 0;
      setActiveIvrIncident(null);
      setIsPaused(false);
      setHudTick((t) => t + 1);
    },
    [createSim, selectedWeightClassId]
  );

  // Sync external navigation props
  useEffect(() => {
    if (!props.initialTab) return;
    const next = normalizeInitialTab(props.initialTab);
    setActiveTab(next);
    if (next === 'drills') {
      startDrillSession(initialDrill);
    }
  }, [props.initialTab, initialDrill, startDrillSession]);

  const handleTabChange = (nextTab: KyorugiTab) => {
    soundEngine.unlockAudio();
    soundEngine.playUiClick();
    setActiveTab(nextTab);
    setActiveIvrIncident(null);
    setIsPaused(false);
    setIsDemoPlaying(false);

    if (nextTab === 'drills') {
      startDrillSession(activeDrill);
    } else if (nextTab === 'match') {
      if (simRef.current.mode !== 'match') {
        simRef.current = createSim(
          'match',
          selectedAiId,
          selectedWeightClassId,
          roundDurationSec,
          undefined,
          controlMode
        );
        matchRecordedRef.current = false;
        setMatchRewardSummary(null);
        setMatchPhase('ready');
        setHudTick((t) => t + 1);
      }
    }
  };

  const ensureBoutActiveIfReady = useCallback(() => {
    if (activeTab === 'match' && matchPhase === 'ready') {
      simRef.current.kalYeoFreezeTimer = 0;
      setMatchPhase('live');
      soundEngine.playWhistle('short');
      soundEngine.speakKorean('시작');
    }
  }, [activeTab, matchPhase]);

  const triggerAttack = useCallback(
    (id: CombatAttackId) => {
      soundEngine.unlockAudio();
      ensureBoutActiveIfReady();
      setIsDemoPlaying(false);
      inputRef.current.queuedAttack = id;
    },
    [ensureBoutActiveIfReady]
  );

  const triggerFootwork = useCallback(
    (id: FootworkId) => {
      soundEngine.unlockAudio();
      ensureBoutActiveIfReady();
      setIsDemoPlaying(false);
      inputRef.current.queuedFootwork = id;
    },
    [ensureBoutActiveIfReady]
  );

  const triggerFeint = useCallback(
    (id: FeintId) => {
      soundEngine.unlockAudio();
      ensureBoutActiveIfReady();
      setIsDemoPlaying(false);
      inputRef.current.queuedFeint = id;
    },
    [ensureBoutActiveIfReady]
  );

  const holdBlock = useCallback(
    (zone: BlockZone | null) => {
      soundEngine.unlockAudio();
      if (zone) {
        ensureBoutActiveIfReady();
        setIsDemoPlaying(false);
      }
      inputRef.current.blockZone = zone;
    },
    [ensureBoutActiveIfReady]
  );

  const handleTouchDirectionalMove = useCallback(
    (dir: { left: boolean; right: boolean; up: boolean; down: boolean }) => {
      if (dir.left || dir.right || dir.up || dir.down) {
        soundEngine.unlockAudio();
        ensureBoutActiveIfReady();
        setIsDemoPlaying(false);
      }
      inputRef.current.moveLeft = dir.left;
      inputRef.current.moveRight = dir.right;
      inputRef.current.moveUp = dir.up;
      inputRef.current.moveDown = dir.down;
    },
    [ensureBoutActiveIfReady]
  );

  const isArenaVisible =
    (activeTab === 'match' && (matchPhase === 'live' || matchPhase === 'ready')) ||
    activeTab === 'drills';

  // 3D Action Demo sequencer for Belt Drills
  const activeDrillSequence = useMemo<CombatMoveId[]>(() => {
    const combo = activeDrill.comboId
      ? COMBO_CATALOG.find((c) => c.id === activeDrill.comboId)
      : null;
    return combo ? combo.sequence : activeDrill.requiredMoves;
  }, [activeDrill]);

  useEffect(() => {
    if (!isDemoPlaying || activeTab !== 'drills') return;
    let step = 0;
    const timer = window.setInterval(() => {
      const move = activeDrillSequence[step % activeDrillSequence.length];
      step += 1;
      if (!move) return;
      if (move.startsWith('block-')) {
        const zone = move.replace('block-', '') as BlockZone;
        inputRef.current.blockZone = zone;
        window.setTimeout(() => {
          inputRef.current.blockZone = null;
        }, 420);
      } else if (
        move === 'bounce-feint' ||
        move === 'knee-feint' ||
        move === 'shoulder-feint'
      ) {
        inputRef.current.queuedFeint = move;
      } else if (
        move.includes('slide') ||
        move.includes('step') ||
        move === 'switch-hop' ||
        move.startsWith('diag-')
      ) {
        inputRef.current.queuedFootwork = move as FootworkId;
      } else {
        inputRef.current.queuedAttack = move as CombatAttackId;
      }
    }, 680);
    return () => {
      window.clearInterval(timer);
      inputRef.current.blockZone = null;
    };
  }, [isDemoPlaying, activeTab, activeDrillSequence]);

  // Complete P1 + Local 2P Keyboard Controller (aligned with combatCurriculum.ts & v5.0 2P bindings!)
  useEffect(() => {
    if (!isArenaVisible) return;
    const isLocal2P = activeTab === 'match' && controlMode === 'local-2p';

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      const code = e.code;
      const now = performance.now();

      // Escape always pauses/resumes; P pauses in Solo AI mode (P is P2 Punch in Local 2P)
      if (
        (e.key === 'Escape' || (!isLocal2P && key === 'p')) &&
        !e.repeat &&
        !activeIvrIncident &&
        matchPhase === 'live'
      ) {
        e.preventDefault();
        setIsPaused((p) => !p);
        return;
      }

      // ---------------- PLAYER 2 (HONG) LOCAL 2P CONTROLS ----------------
      if (isLocal2P) {
        // P2 3-Zone Active Blocks (7 / 8 / 9 or Numpad 7 / 8 / 9)
        if (key === '7' || code === 'Numpad7') {
          e.preventDefault();
          ensureBoutActiveIfReady();
          input2Ref.current.blockZone = 'high';
          return;
        }
        if (key === '8' || code === 'Numpad8') {
          e.preventDefault();
          ensureBoutActiveIfReady();
          input2Ref.current.blockZone = 'mid';
          return;
        }
        if (key === '9' || code === 'Numpad9') {
          e.preventDefault();
          ensureBoutActiveIfReady();
          input2Ref.current.blockZone = 'low';
          return;
        }

        // P2 Footwork (Arrow keys, ',' / '.', Enter)
        if (e.key === 'ArrowLeft' && !e.repeat) {
          e.preventDefault();
          ensureBoutActiveIfReady();
          const isDouble = now - p2TapTimeRef.current.left < 280;
          p2TapTimeRef.current.left = now;
          const hongFacing = simRef.current.hong.facing;
          input2Ref.current.queuedFootwork =
            hongFacing === -1
              ? isDouble
                ? 'forward-slide-2'
                : 'forward-slide-1'
              : isDouble
                ? 'back-slide-2'
                : 'back-slide-1';
          input2Ref.current.moveLeft = true;
          return;
        }
        if (e.key === 'ArrowRight' && !e.repeat) {
          e.preventDefault();
          ensureBoutActiveIfReady();
          const isDouble = now - p2TapTimeRef.current.right < 280;
          p2TapTimeRef.current.right = now;
          const hongFacing = simRef.current.hong.facing;
          input2Ref.current.queuedFootwork =
            hongFacing === 1
              ? isDouble
                ? 'forward-slide-2'
                : 'forward-slide-1'
              : isDouble
                ? 'back-slide-2'
                : 'back-slide-1';
          input2Ref.current.moveRight = true;
          return;
        }
        if (e.key === 'ArrowUp' && !e.repeat) {
          e.preventDefault();
          ensureBoutActiveIfReady();
          input2Ref.current.queuedFootwork = 'forward-step';
          return;
        }
        if (e.key === 'ArrowDown' && !e.repeat) {
          e.preventDefault();
          ensureBoutActiveIfReady();
          input2Ref.current.queuedFootwork = 'back-step';
          return;
        }
        if (key === ',' && !e.repeat) {
          e.preventDefault();
          ensureBoutActiveIfReady();
          input2Ref.current.queuedFootwork = 'diag-advance';
          return;
        }
        if (key === '.' && !e.repeat) {
          e.preventDefault();
          ensureBoutActiveIfReady();
          input2Ref.current.queuedFootwork = 'diag-retreat';
          return;
        }
        if (
          e.key === 'Enter' &&
          !e.repeat &&
          !(e.target instanceof HTMLButtonElement)
        ) {
          e.preventDefault();
          ensureBoutActiveIfReady();
          input2Ref.current.queuedFootwork = 'switch-hop';
          return;
        }

        // P2 Feint (0 / Numpad0)
        if ((key === '0' || code === 'Numpad0') && !e.repeat) {
          e.preventDefault();
          ensureBoutActiveIfReady();
          input2Ref.current.queuedFeint = 'knee-feint';
          return;
        }

        // P2 Strikes (Numpad1..6 OR P, [, ], ;, ', /)
        if (!e.repeat) {
          let p2Attack: CombatAttackId | null = null;
          if (code === 'Numpad1' || key === 'p') p2Attack = 'punch';
          else if (code === 'Numpad2' || key === '[') p2Attack = 'cut-kick';
          else if (code === 'Numpad3' || key === ']') p2Attack = 'dollyeo-chagi';
          else if (code === 'Numpad4' || key === ';') p2Attack = 'naeryeo-chagi';
          else if (code === 'Numpad5' || key === "'") p2Attack = 'dwit-chagi';
          else if (code === 'Numpad6' || key === '/') p2Attack = 'dwi-huryeo-chagi';
          if (p2Attack) {
            e.preventDefault();
            ensureBoutActiveIfReady();
            input2Ref.current.queuedAttack = p2Attack;
            return;
          }
        }
      }

      // ---------------- PLAYER 1 (CHUNG) CONTROLS ----------------
      // 3-Zone Active Blocking (1/R = High, 2/F = Mid, 3/V = Low)
      if (key === '1' || key === 'r') {
        e.preventDefault();
        holdBlock('high');
        return;
      }
      if (key === '2' || key === 'f') {
        e.preventDefault();
        holdBlock('mid');
        return;
      }
      if (key === '3' || key === 'v') {
        e.preventDefault();
        holdBlock('low');
        return;
      }

      // 9 Footwork Patterns (Arrow keys also work for P1 when NOT in local-2p)
      if (
        (key === 'd' || (!isLocal2P && e.key === 'ArrowRight')) &&
        !e.repeat
      ) {
        e.preventDefault();
        const isDouble = e.shiftKey || now - lastTapTimeRef.current.d < 280;
        lastTapTimeRef.current.d = now;
        triggerFootwork(isDouble ? 'forward-slide-2' : 'forward-slide-1');
        inputRef.current.moveRight = true;
        return;
      }
      if (
        (key === 'a' || (!isLocal2P && e.key === 'ArrowLeft')) &&
        !e.repeat
      ) {
        e.preventDefault();
        const isDouble = e.shiftKey || now - lastTapTimeRef.current.a < 280;
        lastTapTimeRef.current.a = now;
        triggerFootwork(isDouble ? 'back-slide-2' : 'back-slide-1');
        inputRef.current.moveLeft = true;
        return;
      }
      if ((key === 'w' || (!isLocal2P && e.key === 'ArrowUp')) && !e.repeat) {
        e.preventDefault();
        triggerFootwork('forward-step');
        return;
      }
      if ((key === 's' || (!isLocal2P && e.key === 'ArrowDown')) && !e.repeat) {
        e.preventDefault();
        triggerFootwork('back-step');
        return;
      }
      if (code === 'Space' && !e.repeat) {
        e.preventDefault();
        triggerFootwork('switch-hop');
        return;
      }
      if (key === 'e' && !e.repeat) {
        e.preventDefault();
        triggerFootwork('diag-advance');
        return;
      }
      if (key === 'q' && !e.repeat) {
        e.preventDefault();
        triggerFootwork('diag-retreat');
        return;
      }

      // 3 Feints (Z, X, C)
      if (key === 'z' && !e.repeat) {
        e.preventDefault();
        triggerFeint('bounce-feint');
        return;
      }
      if (key === 'x' && !e.repeat) {
        e.preventDefault();
        triggerFeint('knee-feint');
        return;
      }
      if (key === 'c' && !e.repeat) {
        e.preventDefault();
        triggerFeint('shoulder-feint');
        return;
      }

      // 9 Attacks (H, J, K, L, M, U, I, Y, O)
      if (key in HOTKEY_TO_ATTACK && !e.repeat) {
        e.preventDefault();
        triggerAttack(HOTKEY_TO_ATTACK[key]);
        return;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const code = e.code;

      if (isLocal2P) {
        if (e.key === 'ArrowLeft') input2Ref.current.moveLeft = false;
        if (e.key === 'ArrowRight') input2Ref.current.moveRight = false;
        if (
          (key === '7' || code === 'Numpad7') &&
          input2Ref.current.blockZone === 'high'
        ) {
          input2Ref.current.blockZone = null;
        }
        if (
          (key === '8' || code === 'Numpad8') &&
          input2Ref.current.blockZone === 'mid'
        ) {
          input2Ref.current.blockZone = null;
        }
        if (
          (key === '9' || code === 'Numpad9') &&
          input2Ref.current.blockZone === 'low'
        ) {
          input2Ref.current.blockZone = null;
        }
      }

      if (key === 'a' || (!isLocal2P && e.key === 'ArrowLeft')) {
        inputRef.current.moveLeft = false;
      }
      if (key === 'd' || (!isLocal2P && e.key === 'ArrowRight')) {
        inputRef.current.moveRight = false;
      }
      if (
        (key === '1' || key === 'r') &&
        inputRef.current.blockZone === 'high'
      ) {
        inputRef.current.blockZone = null;
      }
      if (
        (key === '2' || key === 'f') &&
        inputRef.current.blockZone === 'mid'
      ) {
        inputRef.current.blockZone = null;
      }
      if (
        (key === '3' || key === 'v') &&
        inputRef.current.blockZone === 'low'
      ) {
        inputRef.current.blockZone = null;
      }
    };

    const onBlur = () => {
      inputRef.current = { ...EMPTY_PLAYER_INPUT };
      input2Ref.current = { ...EMPTY_PLAYER_INPUT };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    isArenaVisible,
    activeTab,
    controlMode,
    activeIvrIncident,
    matchPhase,
    ensureBoutActiveIfReady,
    holdBlock,
    triggerFootwork,
    triggerFeint,
    triggerAttack,
  ]);

  // Main 60fps Combat Simulation Loop + Audio Drain + Drill Progress + Auto-Save Replay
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

      const gp = pollGamepadInputs(gamepadMemoryRef.current, {
        chung: sim.chung.facing,
        hong: sim.hong.facing,
      });
      gamepadMemoryRef.current = gp.nextMemory;
      if (gp.connectedCount !== gamepadCountRef.current) {
        gamepadCountRef.current = gp.connectedCount;
        setGamepadCount(gp.connectedCount);
      }

      if (inPreFightReady) {
        sim.simTime += dt;
        sim.chung.bouncePhase += dt * 7.5;
        sim.hong.bouncePhase += dt * 7.2;
        sim.refereeCallout = null;
        if (gp.p1?.queuedAttack || gp.p1?.queuedFootwork || gp.p2?.queuedAttack) {
          ensureBoutActiveIfReady();
        }
      } else if (!isPaused && !activeIvrIncident) {
        const mergedP1 = mergePlayerInputs(inputRef.current, gp.p1);
        const mergedP2 =
          sim.controlMode === 'local-2p'
            ? mergePlayerInputs(input2Ref.current, gp.p2)
            : null;
        stepSparringSimulation(sim, mergedP1, dt, WT_RULES_BRIDGE, mergedP2);
        inputRef.current.queuedAttack = null;
        inputRef.current.queuedFootwork = null;
        inputRef.current.queuedFeint = null;
        inputRef.current.dash = false;
        input2Ref.current.queuedAttack = null;
        input2Ref.current.queuedFootwork = null;
        input2Ref.current.queuedFeint = null;
        input2Ref.current.dash = false;

        // Drain synthesized Web Audio cues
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
              case 'footwork-slide':
                soundEngine.playFootworkSlide(false);
                break;
              case 'footwork-double':
                soundEngine.playFootworkSlide(true);
                break;
              case 'switch-hop':
                soundEngine.playSwitchHop();
                break;
              case 'feint-whoosh':
                soundEngine.playFeintWhoosh();
                break;
              case 'block-parry':
                soundEngine.playBlockParry(ev.blockZone ?? 'mid', ev.perfectBlock);
                break;
              case 'combo-chain':
                soundEngine.playComboChain(ev.comboStep ?? 1);
                break;
              case 'foot-plant':
                soundEngine.playFootPlant(ev.intensity ?? 0.85);
                break;
              case 'dobok-snap':
                soundEngine.playDobokSnap(ev.intensity ?? 1.0);
                break;
            }
            if (ev.speakKorean) soundEngine.speakKorean(ev.speakKorean);
          }
        }

        // Belt Fundamental Drills Progress Tracker
        if (sim.mode === 'training' && !isDemoPlaying) {
          // 1. Blocking Pillar Verification
          if (
            activeDrill.pillar === 'blocking' &&
            sim.lastChungBlockEvent &&
            sim.lastChungBlockEvent.id !== lastSeenBlockIdRef.current
          ) {
            lastSeenBlockIdRef.current = sim.lastChungBlockEvent.id;
            const blk = sim.lastChungBlockEvent;
            if (blk.outcome === 'just-block' || blk.outcome === 'block-success') {
              const nextReps = drillRepsCompleted + 1;
              setDrillRepsCompleted(nextReps);
              soundEngine.playSuccess();
              setDrillFeedback({
                tone: 'good',
                text:
                  blk.outcome === 'just-block'
                    ? locale === 'zh'
                      ? '完美格挡 (Just Block)！立即衔接反击！'
                      : 'JUST BLOCK! Clean parry!'
                    : locale === 'zh'
                      ? '三区格挡成功！继续保持距离读招。'
                      : 'Clean zone block!',
              });
              if (nextReps >= activeDrill.targetReps) {
                const acc = Math.max(
                  50,
                  Math.round((nextReps / (nextReps + drillMistakes)) * 100)
                );
                const stars = (acc >= 90 ? 3 : acc >= 75 ? 2 : 1) as 1 | 2 | 3;
                recordDrillResult({
                  drillId: activeDrill.id,
                  accuracy: acc,
                  stars,
                  xpReward: activeDrill.xpReward,
                });
                soundEngine.playPromotionFanfare();
                setDrillFeedback({
                  tone: 'complete',
                  text:
                    locale === 'zh'
                      ? `专项考核通关！准确率 ${acc}% · 获得 +${activeDrill.xpReward} XP`
                      : `Drill Mastered! ${acc}% Accuracy · +${activeDrill.xpReward} XP`,
                });
                setDrillRepsCompleted(0);
              }
            } else {
              setDrillMistakes((m) => m + 1);
              setDrillFeedback({
                tone: 'warn',
                text:
                  locale === 'zh'
                    ? '格挡分区错误！请根据来腿高度切换上/中/下格挡。'
                    : 'Wrong block zone! Match High / Mid / Low to incoming attack.',
              });
            }
          }

          // 2. Footwork & Combo Pillars Verification
          if (
            activeDrill.pillar !== 'blocking' &&
            sim.lastChungMoveEvent &&
            sim.lastChungMoveEvent.id !== lastSeenMoveIdRef.current
          ) {
            lastSeenMoveIdRef.current = sim.lastChungMoveEvent.id;
            const mv = sim.lastChungMoveEvent;
            const expected = activeDrillSequence[drillStepIndex];
            if (mv.moveId === expected) {
              const nextStep = drillStepIndex + 1;
              if (nextStep >= activeDrillSequence.length) {
                const distZone = classifyDistanceZone(mv.distanceM);
                const distOk =
                  !activeDrill.targetDistance ||
                  distZone === activeDrill.targetDistance ||
                  activeDrill.pillar === 'combo';
                const nextReps = drillRepsCompleted + (distOk ? 1 : 0);
                setDrillStepIndex(0);
                if (distOk) {
                  setDrillRepsCompleted(nextReps);
                  soundEngine.playSuccess();
                  setDrillFeedback({
                    tone: 'good',
                    text:
                      locale === 'zh'
                        ? `完成第 ${nextReps}/${activeDrill.targetReps} 组标准演练！`
                        : `Rep ${nextReps}/${activeDrill.targetReps} completed cleanly!`,
                  });
                  if (nextReps >= activeDrill.targetReps) {
                    const acc = Math.max(
                      60,
                      Math.round((nextReps / (nextReps + drillMistakes)) * 100)
                    );
                    const stars = (acc >= 90 ? 3 : acc >= 75 ? 2 : 1) as 1 | 2 | 3;
                    recordDrillResult({
                      drillId: activeDrill.id,
                      accuracy: acc,
                      stars,
                      xpReward: activeDrill.xpReward,
                    });
                    soundEngine.playPromotionFanfare();
                    setDrillFeedback({
                      tone: 'complete',
                      text:
                        locale === 'zh'
                          ? `专项训练达成！准确率 ${acc}% · 奖励 +${activeDrill.xpReward} XP`
                          : `Drill Complete! ${acc}% Accuracy · +${activeDrill.xpReward} XP`,
                    });
                    setDrillRepsCompleted(0);
                  }
                } else {
                  setDrillMistakes((m) => m + 1);
                  setDrillFeedback({
                    tone: 'warn',
                    text:
                      locale === 'zh'
                        ? '动作正确但未落入目标距离区，请调整滑步距离！'
                        : 'Move matched, adjust footwork spacing into the highlighted Target Distance Zone!',
                  });
                }
              } else {
                setDrillStepIndex(nextStep);
              }
            }
          }
        }

        // Persist Official Match Result + Full 3D Replay + Olympic Tournament Advancement on Match End!
        if (
          sim.mode === 'match' &&
          sim.matchState.status === 'finished' &&
          !matchRecordedRef.current
        ) {
          matchRecordedRef.current = true;
          const won = sim.matchState.winner === 'chung';
          const aiProf = AI_ARCHETYPES[sim.aiArchetypeId];
          const oppName =
            sim.controlMode === 'local-2p'
              ? 'Player 2 (Local 2P)'
              : activeTournamentBout
                ? `${activeTournamentBout.opponentSeed.countryFlag} ${activeTournamentBout.opponentSeed.name}`
                : aiProf.name.en;
          const oppTier =
            sim.controlMode === 'local-2p'
              ? 'Local 2P'
              : activeTournamentBout
                ? `Seed #${activeTournamentBout.opponentSeed.seedNumber}`
                : aiProf.rankLabel.en;

          const outcome = recordKyorugiMatch({
            opponentName: oppName,
            opponentTier: oppTier,
            weightClassId: sim.weightClassId,
            won,
            roundsWon: sim.matchState.roundsWon.chung,
            roundsLost: sim.matchState.roundsWon.hong,
            winReason: sim.matchState.winReason ?? 'PTF',
            totalPointsScored: sim.chungTotalScored,
            spinningKicksLanded: sim.chungSpinningLanded,
          });

          const recording = buildMatchReplayRecording(sim, oppName, oppTier);
          saveMatchReplay(recording);
          setSelectedReplayId(recording.id);

          // Advance 16-Player Olympic Knockout Tournament if this was a seeded bout
          if (
            activeTournamentBout &&
            dojangState.activeTournament &&
            dojangState.activeTournament.id === activeTournamentBout.tournamentId
          ) {
            const roundsStr = sim.matchState.rounds
              .map((r) => `${r.chung.score}-${r.hong.score}`)
              .join(', ');
            const scoreSummary = `${sim.matchState.roundsWon.chung}-${sim.matchState.roundsWon.hong} (${roundsStr})`;
            const updatedTourney = recordPlayerTournamentMatchResult(
              dojangState.activeTournament,
              { playerWon: won, scoreSummary }
            );
            setActiveTournament(updatedTourney);
            setCompletedTournamentResult({
              stage: activeTournamentBout.stage,
              opponentSeed: activeTournamentBout.opponentSeed,
              nextStatus: updatedTourney.status,
              placement: updatedTourney.placement,
            });

            const earnedMedal = getMedalFromPlacement(updatedTourney.placement);
            const rankPts = getRankingPointsForPlacement(updatedTourney.placement);
            if (earnedMedal) {
              const wc =
                OLYMPIC_WEIGHT_CLASSES.find(
                  (w) => w.id === updatedTourney.weightClassId
                ) ?? OLYMPIC_WEIGHT_CLASSES[0];
              awardTournamentMedal({
                id: `${updatedTourney.id}-${earnedMedal}`,
                weightClassId: updatedTourney.weightClassId,
                weightClassLabel: {
                  zh: wc.labelZh ?? wc.label,
                  en: wc.label,
                  ko: wc.labelKo ?? wc.label,
                },
                medal: earnedMedal,
                worldRankingPointsEarned: rankPts,
                earnedAt: new Date().toISOString(),
                finalsScore: scoreSummary,
              });
              soundEngine.playMedalFanfare();
            } else if (updatedTourney.status === 'eliminated' && rankPts > 0) {
              addWorldRankingPoints(rankPts);
            }
          }

          setMatchRewardSummary({
            xpEarned: outcome.xpEarned,
            ratingDelta: outcome.ratingDelta,
            spinningKicksLanded: sim.chungSpinningLanded,
            totalPointsScored: sim.chungTotalScored,
            replayId: recording.id,
          });
        }
      }

      canvasRenderRef.current = {
        simTime: sim.simTime,
        chung: sim.chung,
        hong: sim.hong,
        vfx: sim.vfx,
        refereeCallout: sim.refereeCallout,
        lastImpact: sim.lastImpact,
        lastFootPlant: sim.lastFootPlant,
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
    isDemoPlaying,
    activeDrill,
    activeDrillSequence,
    drillStepIndex,
    drillRepsCompleted,
    drillMistakes,
    locale,
    ensureBoutActiveIfReady,
    activeTournamentBout,
    dojangState.activeTournament,
    recordKyorugiMatch,
    recordDrillResult,
    saveMatchReplay,
    setActiveTournament,
    awardTournamentMedal,
    addWorldRankingPoints,
  ]);

  const handleRequestIvr = () => {
    const sim = simRef.current;
    if (sim.mode !== 'match' || sim.matchState.ivrRemaining.chung <= 0) return;
    if (sim.matchState.status !== 'in-progress') return;
    soundEngine.unlockAudio();
    soundEngine.playWhistle('double');
    soundEngine.speakKorean('비디오 판독');
    setActiveIvrIncident(buildOnDemandIvrIncident(sim));
  };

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
      reason: lt(incident.summary),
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

  const highlightedDrillMove: CombatMoveId | null =
    activeTab === 'drills' ? activeDrillSequence[drillStepIndex] ?? null : null;

  const distanceMeters = Math.hypot(
    sim.hong.x - sim.chung.x,
    sim.hong.z - sim.chung.z
  );

  return (
    <div className="mx-auto max-w-7xl space-y-3 overflow-x-clip px-3 py-4 sm:space-y-4 sm:px-6 sm:py-5">
      {/* Header & 5 Primary Mode Tabs */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <KoreanTerm hangul="겨루기" romanization="Kyorugi" size="xs" variant="pill" />
            <span className="font-score text-xs font-semibold text-[#A9B2C3]">
              8M × 8M TRUE 3D OCTAGON
            </span>
          </div>
          <h1 className="font-display-regal mt-1 text-2xl font-bold tracking-wide text-[#F5F2EB] sm:text-3xl">
            {t('kyorugi.title')}
          </h1>
        </div>

        {/* 5 Tabs: Match | Olympic 16-Bracket | Belt Drills | 3D Replay & Review | Center Referee Lab */}
        <div
          className="flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/12 bg-[#0D131F] p-1 lg:inline-flex lg:w-auto lg:flex-wrap"
          role="tablist"
          aria-label="Kyorugi Arena Modes"
        >
          {(
            [
              { id: 'match' as const, label: t('kyorugi.tabMatch'), icon: Swords },
              {
                id: 'tournament' as const,
                label: t('kyorugi.tabTournament'),
                icon: Trophy,
              },
              { id: 'drills' as const, label: t('kyorugi.tabDrills'), icon: Dumbbell },
              { id: 'replay' as const, label: t('kyorugi.tabReplay'), icon: Film },
              { id: 'referee' as const, label: t('kyorugi.tabReferee'), icon: Gavel },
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
                className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-bold transition sm:px-3 ${
                  active
                    ? tab.id === 'tournament'
                      ? 'bg-gradient-to-r from-[#F0B93A] to-[#FFD466] text-[#090C12] shadow-md'
                      : 'bg-gradient-to-r from-[#1E6BFF] to-[#3B82F6] text-white shadow-md'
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

      {/* TAB 2 (v5.0): OLYMPIC 16-PLAYER KNOCKOUT TOURNAMENT & MEDAL PODIUM */}
      {activeTab === 'tournament' && (
        <TournamentBracketPanel
          weightClasses={OLYMPIC_WEIGHT_CLASSES}
          defaultWeightClassId={selectedWeightClassId}
          playerName={dojangState.playerName}
          playerBeltLabel={
            locale === 'zh'
              ? currentBeltVisual.shortNameZh
              : currentBeltVisual.shortName
          }
          activeTournament={dojangState.activeTournament}
          olympicMedals={dojangState.olympicMedals}
          worldRankingPoints={dojangState.worldRankingPoints}
          onDrawAndStartTournament={handleDrawAndStartTournament}
          onFightNextMatch={handleFightNextTournamentMatch}
          onResetTournament={handleResetTournament}
        />
      )}

      {/* FULL MATCH SETUP / TOURNAMENT LADDER VIEW */}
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
          controlMode={controlMode}
          onSelectControlMode={(mode) => {
            soundEngine.playUiClick();
            setControlMode(mode);
          }}
          gamepadCount={gamepadCount}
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

      {/* LIVE 3D OCTAGON ARENA (Tab 1 Olympic Match & Tab 2 White→Black Belt Drills) */}
      {isArenaVisible && (
        <div className="space-y-3">
          <BroadcastHUD
            playerName={dojangState.playerName}
            playerBeltLabel={
              locale === 'zh'
                ? currentBeltVisual.shortNameZh
                : currentBeltVisual.shortName
            }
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
            trainingMode={activeTab === 'drills'}
            trainingHits={sim.trainingHits}
            trainingBestPower={sim.trainingBestPower}
            controlMode={sim.controlMode}
            adaptiveTelemetry={sim.adaptiveTelemetry}
            gamepadCount={gamepadCount}
            tournamentContext={
              activeTournamentBout
                ? {
                    stage: activeTournamentBout.stage,
                    opponentSeed: activeTournamentBout.opponentSeed,
                  }
                : null
            }
          />

          {/* Compact Arena Controls Bar */}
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
                      {locale === 'zh' ? '开始实战 · 시작!' : 'START BOUT · SI-JAK!'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsPaused((p) => !p)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-bold text-[#F5F2EB] hover:bg-white/10"
                    >
                      {isPaused ? (
                        <>
                          <Play className="h-3.5 w-3.5 text-emerald-400" /> {t('common.play')}
                        </>
                      ) : (
                        <>
                          <Pause className="h-3.5 w-3.5 text-[#FFD466]" /> {t('common.pause')}{' '}
                          {controlMode === 'local-2p' ? '(Esc)' : '(P)'}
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
                      R{sim.matchState.currentRound + 1}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => startFreshMatch()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#A9B2C3] hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> {t('common.reset')}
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
                    {locale === 'zh' ? '对手与级别设置' : 'Opponent & Weight'}
                  </button>

                  {!activeTournamentBout && (
                    <div className="inline-flex items-center gap-0.5 rounded-lg border border-white/10 bg-[#0A0F1A] p-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          startFreshMatch(undefined, undefined, undefined, 'solo-ai')
                        }
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold transition ${
                          controlMode === 'solo-ai'
                            ? 'bg-[#1E6BFF] text-white'
                            : 'text-[#A9B2C3] hover:text-white'
                        }`}
                      >
                        <Bot className="h-3 w-3" />
                        <span>{locale === 'zh' ? '单人AI' : 'Solo AI'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          startFreshMatch(undefined, undefined, undefined, 'local-2p')
                        }
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold transition ${
                          controlMode === 'local-2p'
                            ? 'bg-emerald-500 text-white'
                            : 'text-[#A9B2C3] hover:text-white'
                        }`}
                      >
                        <Users className="h-3 w-3" />
                        <span>{locale === 'zh' ? '本地2P' : '2P VS'}</span>
                      </button>
                    </div>
                  )}

                  {!activeTournamentBout && controlMode === 'solo-ai' && (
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
                          {lt(ai.name).split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {activeTab === 'drills' && (
                <button
                  type="button"
                  onClick={() => startDrillSession(activeDrill)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#A9B2C3] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {locale === 'zh' ? '重置当前考级课' : 'Reset Active Drill'}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  touchPadManualRef.current = true;
                  setTouchPadEnabled((v) => !v);
                }}
                aria-pressed={touchPadEnabled}
                className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  touchPadEnabled
                    ? 'border-[#38BDF8] bg-[#1E6BFF]/25 text-white shadow-[0_0_12px_-3px_#38BDF8]'
                    : 'border-white/12 bg-white/5 text-[#A9B2C3] hover:border-white/25 hover:text-white'
                }`}
              >
                <Gamepad2 className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>{t('touch.toggleLabel')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlockAudio();
                  soundEngine.speakKorean('차렷, 경례, 준비, 시작');
                }}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#A9B2C3] hover:text-[#FFD466]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {locale === 'zh' ? '韩语裁判口令试听' : 'Korean Ref Audio'}
                </span>
                <span className="sm:hidden">
                  {locale === 'zh' ? '口令' : 'Audio'}
                </span>
              </button>
            </div>
          </div>

          {/* TRUE 3D OLYMPIC OCTAGON CANVAS */}
          <div className="relative">
            <OctagonCanvas
              renderStateRef={canvasRenderRef}
              chungBelt={chungBeltConfig}
              hongDanBars={selectedAiProfile.difficultyStars}
              initialCameraPreset="broadcast"
              showCameraBar={true}
              defaultShowDistanceRings={activeTab === 'drills'}
            />

            {/* Unobtrusive Pre-Fight Launch Strip */}
            {activeTab === 'match' && matchPhase === 'ready' && (
              <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
                <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border border-[#F0B93A]/50 bg-[#070A12]/88 px-4 py-2.5 shadow-2xl backdrop-blur-md">
                  <div className="text-left">
                    <div className="flex items-center gap-2">
                      <KoreanTerm hangul="준비" romanization="Junbi" size="xs" variant="inline" />
                      <span className="text-xs font-bold text-[#FFD466]">
                        {controlMode === 'local-2p'
                          ? `${t('controls.p1Chung')} vs ${t('controls.p2Hong')}`
                          : activeTournamentBout
                            ? `vs ${activeTournamentBout.opponentSeed.countryFlag} ${activeTournamentBout.opponentSeed.name}`
                            : `vs ${lt(selectedAiProfile.name)}`}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#A9B2C3]">
                      {controlMode === 'local-2p'
                        ? locale === 'zh'
                          ? 'P1 (WASD/J-O) 对决 P2 (方向键/P[];\'/) · 按任意键或点击 SI-JAK! 开战'
                          : 'P1 (WASD/J-O) vs P2 (Arrows/P[];\'/) · Press any key or click SI-JAK!'
                        : locale === 'zh'
                          ? '按下任意步法/攻击键（A/D/W/S/J–O）或点击开战立即进入3D实战'
                          : 'Press any combat key (A/D/W/S/J–O) or click SI-JAK! to fight'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startFreshMatch()}
                    className="gold-glow inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1E6BFF] to-[#F0B93A] px-4 py-2 text-xs font-extrabold tracking-wide text-white transition hover:brightness-110"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    SI-JAK!
                  </button>
                </div>
              </div>
            )}

            {/* Pause Banner (keeps 3D canvas orbitable so player can inspect angles while paused!) */}
            {isPaused && !activeIvrIncident && matchPhase === 'live' && (
              <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
                <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border border-[#F0B93A]/60 bg-[#070A12]/90 px-5 py-3 shadow-2xl backdrop-blur-md">
                  <div>
                    <div className="font-korean text-sm font-bold text-[#FFD466]">
                      시간 · SHI-GAN ({locale === 'zh' ? '暂停中 · 可360°拖拽检视3D动作' : 'PAUSED · Drag 3D View to Inspect'})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPaused(false)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F0B93A] px-4 py-2 text-xs font-extrabold text-[#090C12] hover:bg-[#FFD466]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    GYE-SOK!
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* v6.0 Mobile & Tablet Virtual Joystick + Curved Touch Arcade Overlay */}
          {touchPadEnabled && (
            <TouchArcadeOverlay
              chung={sim.chung}
              disabled={
                isPaused ||
                Boolean(activeIvrIncident) ||
                (activeTab === 'match' &&
                  matchPhase === 'live' &&
                  sim.matchState.status === 'finished')
              }
              highlightMoveId={highlightedDrillMove}
              onDirectionalMove={handleTouchDirectionalMove}
              onTriggerFootwork={triggerFootwork}
              onTriggerFeint={triggerFeint}
              onHoldBlock={holdBlock}
              onTriggerAttack={triggerAttack}
            />
          )}

          {/* 9-Footwork / 3-Feint / 3-Zone-Block / 9-Strike Tactical Action Deck (compact on mobile when Touch Pad is active) */}
          <div className={touchPadEnabled ? 'hidden lg:block' : 'block'}>
            <ActionDeck
              chung={sim.chung}
              disabled={
                isPaused ||
                Boolean(activeIvrIncident) ||
                (activeTab === 'match' &&
                  matchPhase === 'live' &&
                  sim.matchState.status === 'finished')
              }
              highlightMoveId={highlightedDrillMove}
              onTriggerAttack={triggerAttack}
              onTriggerFootwork={triggerFootwork}
              onTriggerFeint={triggerFeint}
              onHoldBlock={holdBlock}
            />
          </div>

          {/* Local 2P Keybind Strip (P1 Chung vs P2 Hong + Gamepad API status) */}
          {activeTab === 'match' && controlMode === 'local-2p' && (
            <div className="hud-card grid grid-cols-1 gap-2 rounded-xl border border-emerald-400/35 p-3 text-[11px] lg:grid-cols-2">
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#1E6BFF]/35 bg-[#1E6BFF]/10 px-3 py-1.5">
                <span className="rounded bg-[#1E6BFF] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {t('controls.p1Chung')}
                </span>
                <span className="text-[#D4DCEB]">
                  {locale === 'zh'
                    ? 'WASD/QE/Space 步法 · 1/2/3 三区格挡 · Z/X/C 假动作 · H-O 腿法'
                    : locale === 'ko'
                      ? 'WASD/QE/Space 스텝 · 1/2/3 막기 · Z/X/C 페이크 · H-O 발차기'
                      : 'WASD/QE/Space Footwork · 1/2/3 Block · Z/X/C Feint · H-O Strikes'}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E63946]/35 bg-[#E63946]/10 px-3 py-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#E63946] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    {t('controls.p2Hong')}
                  </span>
                  <span className="text-[#D4DCEB]">
                    {locale === 'zh'
                      ? '方向键/,./Enter 步法 · 7/8/9 三区格挡 · 0 假动作 · P [ ] ; \' / (或小键盘1-6) 腿法'
                      : locale === 'ko'
                        ? '방향키/,./Enter 스텝 · 7/8/9 막기 · 0 페이크 · P [ ] ; \' / (넘패드 1-6) 발차기'
                        : 'Arrows/,./Enter Footwork · 7/8/9 Block · 0 Feint · P [ ] ; \' / (Numpad 1-6) Strikes'}
                  </span>
                </div>
                {gamepadCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                    <Gamepad2 className="h-3 w-3" />
                    {t('controls.gamepadConnected', { count: gamepadCount })}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Belt Fundamental Drills Panel OR Tab 1: Live Competition Log */}
          {activeTab === 'drills' ? (
            <BeltDrillsPanel
              activeDrill={activeDrill}
              onSelectDrill={(d) => startDrillSession(d)}
              drillStepIndex={drillStepIndex}
              drillRepsCompleted={drillRepsCompleted}
              drillMistakes={drillMistakes}
              distanceMeters={distanceMeters}
              isDemoPlaying={isDemoPlaying}
              onToggleDemo={() => setIsDemoPlaying((p) => !p)}
              onResetDrill={() => startDrillSession(activeDrill)}
              lastFeedback={drillFeedback}
            />
          ) : (
            <LiveEventTicker log={sim.matchState.log} />
          )}
        </div>
      )}

      {/* TAB 3: FULL 3D MATCH REPLAY & TACTICAL REVIEW STUDIO */}
      {activeTab === 'replay' && (
        <ReplayAnalysisPanel
          savedReplays={dojangState.lastReplays}
          initialReplayId={selectedReplayId}
          chungBelt={chungBeltConfig}
        />
      )}

      {/* TAB 4: CENTER REFEREE LAB */}
      {activeTab === 'referee' && (
        <RefereeLab
          scenarios={REFEREE_SCENARIOS}
          commands={REFEREE_COMMANDS}
          gamJeomRules={GAMJEOM_RULES}
        />
      )}

      {/* True 3D IVR Slow-Motion Replay Modal */}
      {activeIvrIncident && (
        <IVRReplayModal
          incident={activeIvrIncident}
          chungBelt={chungBeltConfig}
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
            controlMode={sim.controlMode}
            tournamentContext={completedTournamentResult}
            rewardSummary={matchRewardSummary}
            onRematch={() => startFreshMatch()}
            onBackToSetup={() => {
              soundEngine.playUiClick();
              setActiveTournamentBout(null);
              setCompletedTournamentResult(null);
              setMatchPhase('setup');
            }}
            onReviewReplay={() => {
              soundEngine.playUiClick();
              if (matchRewardSummary?.replayId) {
                setSelectedReplayId(matchRewardSummary.replayId);
              }
              setActiveTab('replay');
            }}
            onNextOpponent={
              !activeTournamentBout && nextAiProfile
                ? () => startFreshMatch(nextAiProfile.id)
                : undefined
            }
            onReturnToTournament={
              completedTournamentResult
                ? () => {
                    soundEngine.playUiClick();
                    setActiveTournamentBout(null);
                    setCompletedTournamentResult(null);
                    setActiveTab('tournament');
                  }
                : undefined
            }
          />
        )}
    </div>
  );
}

export default KyorugiArena;
