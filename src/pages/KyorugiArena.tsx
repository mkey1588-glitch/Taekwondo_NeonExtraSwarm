import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dumbbell,
  FastForward,
  Film,
  Gavel,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Swords,
  Volume2,
} from 'lucide-react';
import type {
  BeltDrillDefinition,
  BlockZone,
  CombatAttackId,
  CombatMoveId,
  FeintId,
  FootworkId,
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
import { BELT_DRILLS, COMBO_CATALOG } from '../data/combatCurriculum';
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
  getActiveRound,
  startNextMatchRound,
  stepSparringSimulation,
  WT_RULES_BRIDGE,
  type SparringSimulationState,
} from '../engine/combat/sparringEngine';
import {
  OctagonCanvas,
  type LiveOctagonRenderState,
} from '../components/kyorugi/OctagonCanvas';
import { BroadcastHUD } from '../components/kyorugi/BroadcastHUD';
import { ActionDeck } from '../components/kyorugi/ActionDeck';
import { IVRReplayModal } from '../components/kyorugi/IVRReplayModal';
import { PostMatchScorecard } from '../components/kyorugi/PostMatchScorecard';
import { MatchSetupPanel } from '../components/kyorugi/MatchSetupPanel';
import { BeltDrillsPanel } from '../components/kyorugi/BeltDrillsPanel';
import { ReplayAnalysisPanel } from '../components/kyorugi/ReplayAnalysisPanel';
import { RefereeLab } from '../components/kyorugi/RefereeLab';
import { LiveEventTicker } from '../components/kyorugi/LiveEventTicker';

type KyorugiTab = 'match' | 'drills' | 'replay' | 'referee';
type MatchPhase = 'ready' | 'live' | 'setup';

function normalizeInitialTab(tab?: string): KyorugiTab {
  if (tab === 'drills' || tab === 'training' || tab === 'dojo') return 'drills';
  if (tab === 'replay' || tab === 'review') return 'replay';
  if (tab === 'referee' || tab === 'lab' || tab === 'rules') return 'referee';
  return 'match';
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
  } = useDojangStore();

  const initialNormalizedTab = normalizeInitialTab(props.initialTab);
  const [activeTab, setActiveTab] = useState<KyorugiTab>(initialNormalizedTab);

  // Match phase & configuration
  const [matchPhase, setMatchPhase] = useState<MatchPhase>('ready');
  const [selectedWeightClassId, setSelectedWeightClassId] = useState<string>('m-68');
  const [selectedAiId, setSelectedAiId] = useState<AiArchetypeId>('novice');
  const [roundDurationSec, setRoundDurationSec] = useState<45 | 60 | 120>(60);
  const [isPaused, setIsPaused] = useState(false);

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
      drill?: BeltDrillDefinition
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
      initialDrill
    )
  );

  const inputRef = useRef<PlayerInputState>({
    moveLeft: false,
    moveRight: false,
    moveUp: false,
    moveDown: false,
    blockZone: null,
    dash: false,
    queuedAttack: null,
    queuedFootwork: null,
    queuedFeint: null,
  });

  // Double-tap detector for A+A (2× Back Slide) and D+D (2× Forward Slide)
  const lastTapTimeRef = useRef<{ a: number; d: number }>({ a: 0, d: 0 });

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
    (overrideAiId?: AiArchetypeId, overrideWcId?: string, overrideDur?: 45 | 60 | 120) => {
      soundEngine.unlockAudio();
      const targetAi = overrideAiId ?? selectedAiId;
      const targetWc = overrideWcId ?? selectedWeightClassId;
      const targetDur = overrideDur ?? roundDurationSec;
      if (overrideAiId) setSelectedAiId(overrideAiId);
      simRef.current = createSim('match', targetAi, targetWc, targetDur);
      matchRecordedRef.current = false;
      setMatchRewardSummary(null);
      setActiveIvrIncident(null);
      setIsPaused(false);
      setIsDemoPlaying(false);
      setMatchPhase('live');
      setHudTick((t) => t + 1);
    },
    [createSim, selectedAiId, selectedWeightClassId, roundDurationSec]
  );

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
          roundDurationSec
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

  // Complete Keyboard Controller (aligned with combatCurriculum.ts hotkeys!)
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
      const now = performance.now();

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

      // 9 Footwork Patterns
      if ((key === 'd' || e.key === 'ArrowRight') && !e.repeat) {
        e.preventDefault();
        const isDouble = e.shiftKey || now - lastTapTimeRef.current.d < 280;
        lastTapTimeRef.current.d = now;
        triggerFootwork(isDouble ? 'forward-slide-2' : 'forward-slide-1');
        inputRef.current.moveRight = true;
        return;
      }
      if ((key === 'a' || e.key === 'ArrowLeft') && !e.repeat) {
        e.preventDefault();
        const isDouble = e.shiftKey || now - lastTapTimeRef.current.a < 280;
        lastTapTimeRef.current.a = now;
        triggerFootwork(isDouble ? 'back-slide-2' : 'back-slide-1');
        inputRef.current.moveLeft = true;
        return;
      }
      if ((key === 'w' || e.key === 'ArrowUp') && !e.repeat) {
        e.preventDefault();
        triggerFootwork('forward-step');
        return;
      }
      if ((key === 's' || e.key === 'ArrowDown') && !e.repeat) {
        e.preventDefault();
        triggerFootwork('back-step');
        return;
      }
      if (e.code === 'Space' && !e.repeat) {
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

      // Pause
      if (key === 'p' && !e.repeat && !activeIvrIncident && matchPhase === 'live') {
        setIsPaused((p) => !p);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'a' || e.key === 'ArrowLeft') inputRef.current.moveLeft = false;
      if (key === 'd' || e.key === 'ArrowRight') inputRef.current.moveRight = false;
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
      inputRef.current.moveLeft = false;
      inputRef.current.moveRight = false;
      inputRef.current.blockZone = null;
      inputRef.current.dash = false;
      inputRef.current.queuedAttack = null;
      inputRef.current.queuedFootwork = null;
      inputRef.current.queuedFeint = null;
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
    activeIvrIncident,
    matchPhase,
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

      if (inPreFightReady) {
        sim.simTime += dt;
        sim.chung.bouncePhase += dt * 7.5;
        sim.hong.bouncePhase += dt * 7.2;
        sim.refereeCallout = null;
      } else if (!isPaused && !activeIvrIncident) {
        stepSparringSimulation(sim, inputRef.current, dt, WT_RULES_BRIDGE);
        inputRef.current.queuedAttack = null;
        inputRef.current.queuedFootwork = null;
        inputRef.current.queuedFeint = null;
        inputRef.current.dash = false;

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

        // Persist Official Match Result + Full 3D Replay Recording on Match End!
        if (
          sim.mode === 'match' &&
          sim.matchState.status === 'finished' &&
          !matchRecordedRef.current
        ) {
          matchRecordedRef.current = true;
          const won = sim.matchState.winner === 'chung';
          const aiProf = AI_ARCHETYPES[sim.aiArchetypeId];
          const oppName = aiProf.name.en;
          const oppTier = aiProf.rankLabel.en;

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
    recordKyorugiMatch,
    recordDrillResult,
    saveMatchReplay,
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
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
      {/* Header & 4 Primary v2.0 Mode Tabs */}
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

        {/* 4 Tabs: Match | Belt Drills | 3D Replay & Review | Center Referee Lab */}
        <div
          className="inline-flex flex-wrap rounded-xl border border-white/12 bg-[#0D131F] p-1"
          role="tablist"
          aria-label="Kyorugi Arena Modes"
        >
          {(
            [
              { id: 'match' as const, label: t('kyorugi.tabMatch'), icon: Swords },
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
                className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition sm:px-3.5 ${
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
                          <Pause className="h-3.5 w-3.5 text-[#FFD466]" /> {t('common.pause')} (P)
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

            <button
              type="button"
              onClick={() => {
                soundEngine.unlockAudio();
                soundEngine.speakKorean('차렷, 경례, 준비, 시작');
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#A9B2C3] hover:text-[#FFD466]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              {locale === 'zh' ? '韩语裁判口令试听' : 'Korean Ref Audio'}
            </button>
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
                        vs {lt(selectedAiProfile.name)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#A9B2C3]">
                      {locale === 'zh'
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

          {/* 9-Footwork / 3-Feint / 3-Zone-Block / 9-Strike Tactical Action Deck */}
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
            rewardSummary={matchRewardSummary}
            onRematch={() => startFreshMatch()}
            onBackToSetup={() => {
              soundEngine.playUiClick();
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
