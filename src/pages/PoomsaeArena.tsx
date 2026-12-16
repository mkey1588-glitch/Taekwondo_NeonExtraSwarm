import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  Eye,
  Flame,
  Gavel,
  GraduationCap,
  PlayCircle,
  Shirt,
  Swords,
} from 'lucide-react';
import type { PageProps, PoomsaeScoreBreakdown } from '../types/taekwondo';
import { POOMSAE_LIST, getPoomsaeById } from '../data/poomsae';
import {
  derivePresentationFromExecution,
  scorePoomsaePerformance,
} from '../engine/rules/poomsaeScoring';
import { BELT_VISUALS, useDojangStore } from '../store/useDojangStore';
import { soundEngine } from '../audio/soundEngine';
import { PoomsaeCanvas, type BeltVisualStyle } from '../components/poomsae/PoomsaeCanvas';
import { YeonmuseonMap, type StepResultBadge } from '../components/poomsae/YeonmuseonMap';
import { FormSelectorDrawer } from '../components/poomsae/FormSelectorDrawer';
import { MasterStudyControls } from '../components/poomsae/MasterStudyControls';
import {
  ExecutionGamePanel,
  type ExecutionTelemetry,
} from '../components/poomsae/ExecutionGamePanel';
import { RefereeEyePanel } from '../components/poomsae/RefereeEyePanel';
import { ScorecardModal } from '../components/poomsae/ScorecardModal';
import type { CameraMode, VisualFaultType } from '../components/poomsae/kinematics';

type ArenaMode = 'study' | 'execute' | 'referee';

function normalizeInitialTab(tab?: string): ArenaMode {
  if (tab === 'execute' || tab === 'game' || tab === 'sequencer') return 'execute';
  if (tab === 'referee' || tab === 'judge') return 'referee';
  return 'study';
}

export function PoomsaeArena({
  onNavigate,
  initialFormId,
  initialTab,
}: PageProps) {
  const { state, currentBeltVisual, recordPoomsaeResult, recordRefereeScore } = useDojangStore();

  const [selectedFormId, setSelectedFormId] = useState<string>(() => {
    if (initialFormId && getPoomsaeById(initialFormId)) return initialFormId;
    return POOMSAE_LIST[0]?.id ?? 'taegeuk-1';
  });
  const [mode, setMode] = useState<ArenaMode>(() => normalizeInitialTab(initialTab));
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Sync if user navigates into PoomsaeArena with new initialFormId / initialTab
  useEffect(() => {
    if (initialFormId && getPoomsaeById(initialFormId)) {
      setSelectedFormId(initialFormId);
    }
  }, [initialFormId]);

  useEffect(() => {
    if (initialTab) {
      setMode(normalizeInitialTab(initialTab));
    }
  }, [initialTab]);

  const activeForm = useMemo(
    () => getPoomsaeById(selectedFormId) ?? POOMSAE_LIST[0],
    [selectedFormId]
  );

  // Shared Stage Visual State
  const [stepIndex, setStepIndex] = useState(0);
  const [cameraMode, setCameraMode] = useState<CameraMode>('three-quarter');
  const [showBiomechanics, setShowBiomechanics] = useState(false);
  const [dobokBeltSource, setDobokBeltSource] = useState<'form' | 'player'>('form');
  const [transitionNonce, setTransitionNonce] = useState(0);
  const [kihapBurstNonce, setKihapBurstNonce] = useState(0);
  const [impactFlash, setImpactFlash] = useState<'perfect' | 'good' | 'miss' | null>(null);
  const [stepStatuses, setStepStatuses] = useState<Record<number, StepResultBadge>>({});

  // Study Mode Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [studySpeed, setStudySpeed] = useState<0.5 | 1.0 | 1.25>(1.0);
  const [loopStep, setLoopStep] = useState(false);

  // Referee Eye Fault Simulation State
  const [activeFault, setActiveFault] = useState<VisualFaultType>('none');

  // Execution Mode Completion Scorecard Modal State
  const [scorecardResult, setScorecardResult] = useState<{
    breakdown: PoomsaeScoreBreakdown;
    xpEarned: number;
    isNewBest: boolean;
    maxStreak: number;
  } | null>(null);

  // Reset step & playback when form or mode switches
  useEffect(() => {
    setStepIndex(0);
    setIsPlaying(false);
    setActiveFault('none');
    setStepStatuses({});
    setScorecardResult(null);
    setTransitionNonce((n) => n + 1);
  }, [activeForm.id, mode]);

  const currentStep = activeForm.steps[Math.min(stepIndex, activeForm.steps.length - 1)] ?? activeForm.steps[0];

  // Resolve Dobok Belt + Collar visual style (either active Form's official rank OR Player's current belt!)
  const activeBeltStyle: BeltVisualStyle = useMemo(() => {
    const spec =
      dobokBeltSource === 'player'
        ? currentBeltVisual
        : BELT_VISUALS[activeForm.beltRankId] ?? currentBeltVisual;
    return {
      primaryColor: spec.primaryColor,
      secondaryColor: spec.secondaryColor,
      stripeColor: spec.stripeColor,
      isDan: spec.dobokCollar === 'black',
      danBars: spec.danBars,
      dobokCollar: spec.dobokCollar,
      label: spec.shortName,
    };
  }, [dobokBeltSource, currentBeltVisual, activeForm.beltRankId]);

  // Trigger Study Mode auto-advance / loop-step playback
  useEffect(() => {
    if (mode !== 'study' || !isPlaying || !currentStep) return;

    const baseMs =
      currentStep.tempo === 'slow'
        ? 2300
        : currentStep.tempo === 'explosive'
        ? 1250
        : currentStep.tempo === 'fast'
        ? 1350
        : 1650;
    const intervalMs = Math.round(baseMs / studySpeed);

    const timer = window.setTimeout(() => {
      if (loopStep) {
        setTransitionNonce((n) => n + 1);
        soundEngine.playKickWhoosh(0.85);
        return;
      }

      if (stepIndex + 1 < activeForm.steps.length) {
        const nextStep = activeForm.steps[stepIndex + 1];
        setStepIndex(stepIndex + 1);
        setTransitionNonce((n) => n + 1);
        if (nextStep?.isKihap) {
          soundEngine.playKihap();
        } else {
          soundEngine.playKickWhoosh(0.85);
        }
      } else {
        setIsPlaying(false);
        soundEngine.playClapper();
      }
    }, intervalMs);

    return () => window.clearTimeout(timer);
  }, [mode, isPlaying, loopStep, stepIndex, studySpeed, currentStep, activeForm.steps]);

  // Study Mode keyboard controls (Left / Right / Space)
  useEffect(() => {
    if (mode !== 'study') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setStepIndex((i) => Math.min(activeForm.steps.length - 1, i + 1));
        setTransitionNonce((n) => n + 1);
        soundEngine.playKickWhoosh(0.75);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setStepIndex((i) => Math.max(0, i - 1));
        setTransitionNonce((n) => n + 1);
        soundEngine.playUiClick();
      } else if (e.code === 'Space') {
        e.preventDefault();
        soundEngine.unlockAudio();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, activeForm.steps.length]);

  const handleSelectStepStudy = useCallback((idx: number) => {
    soundEngine.unlockAudio();
    setIsPlaying(false);
    setStepIndex(idx);
    setTransitionNonce((n) => n + 1);
    const target = activeForm.steps[idx];
    if (target?.isKihap) {
      soundEngine.playKihap();
    } else {
      soundEngine.playKickWhoosh(0.8);
    }
  }, [activeForm.steps]);

  const handleSpeakCurrentStep = useCallback(() => {
    soundEngine.unlockAudio();
    if (!currentStep) return;
    const spoken = soundEngine.speakKorean(
      `${currentStep.stanceKo}, ${currentStep.techniqueKo}${currentStep.isKihap ? ', 기합!' : ''}`
    );
    if (!spoken) {
      soundEngine.playBukDrum(0.9);
    }
  }, [currentStep]);

  // Official WT 10.00 Score Calculator bridging ExecutionGamePanel telemetry -> kukkiwon-data poomsaeScoring.ts
  const computeScoreBreakdown = useCallback(
    (telemetry: ExecutionTelemetry): PoomsaeScoreBreakdown => {
      const basePresentation = derivePresentationFromExecution({
        totalSteps: Math.max(1, telemetry.totalSteps),
        perfectTimingCount: telemetry.perfectTimings,
        goodTimingCount: telemetry.goodTimings,
        missCount: Math.max(0, telemetry.totalSteps - telemetry.correctSteps),
        maxStreak: telemetry.maxStreak,
        kihapsExpected: telemetry.kihapsTotal,
        kihapsHit: telemetry.kihapsHit,
      });

      const blindBoost = telemetry.blindModeBonus ? 0.05 : 0;
      return scorePoomsaePerformance({
        deductions: telemetry.deductions,
        presentation: {
          speedPower: Math.min(2.0, basePresentation.speedPower + blindBoost),
          rhythmTempo: Math.min(2.0, basePresentation.rhythmTempo + blindBoost),
          expressionEnergy: Math.min(2.0, basePresentation.expressionEnergy + blindBoost),
        },
      });
    },
    []
  );

  const handleExecutionComplete = useCallback(
    (breakdown: PoomsaeScoreBreakdown, maxStreak: number) => {
      const { xpEarned, isNewBest } = recordPoomsaeResult(activeForm.id, breakdown);
      setScorecardResult({
        breakdown,
        xpEarned,
        isNewBest,
        maxStreak,
      });
    },
    [activeForm.id, recordPoomsaeResult]
  );

  const handleImpactFlash = useCallback((flash: 'perfect' | 'good' | 'miss') => {
    setImpactFlash(flash);
    window.setTimeout(() => setImpactFlash(null), 260);
  }, []);

  const handleInspectRefereeClip = useCallback(
    (clipStepIndex: number, fault: VisualFaultType, replayNonce: number) => {
      setStepIndex(clipStepIndex);
      setActiveFault(fault);
      setTransitionNonce(replayNonce + 1000);
    },
    []
  );

  const handleRecordJudgeCall = useCallback(
    (correct: boolean, streak: number) => recordRefereeScore(correct, streak, 35),
    [recordRefereeScore]
  );

  const activeRecord = state.poomsaeRecords[activeForm.id];
  const nextFormObj = useMemo(() => {
    const idx = POOMSAE_LIST.findIndex((f) => f.id === activeForm.id);
    if (idx < 0 || idx + 1 >= POOMSAE_LIST.length) return undefined;
    return POOMSAE_LIST[idx + 1];
  }, [activeForm.id]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
      {/* Top Arena Title & 3-Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#F0B93A]">
            <span>Kukkiwon Kinematic Studio</span>
            <span className="text-white/25">•</span>
            <span className="font-korean text-[#93C5FD]">품새 수련장</span>
          </div>
          <h1 className="font-display-regal text-2xl sm:text-3xl font-bold text-[#F5F2EB] tracking-tight">
            Poomsae Arena
          </h1>
        </div>

        {/* 3 Interactive Modes Segmented Control */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-panel border border-white/10">
          {(
            [
              {
                id: 'study',
                label: 'Master Study',
                sub: 'Choreographer',
                icon: BookOpen,
              },
              {
                id: 'execute',
                label: 'Form Execution',
                sub: 'WT 10.00 Live',
                icon: PlayCircle,
              },
              {
                id: 'referee',
                label: 'Referee Eye',
                sub: 'Judge Challenge',
                icon: Gavel,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundEngine.unlockAudio();
                  soundEngine.playUiClick();
                  setMode(tab.id);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#1E6BFF] to-[#2B7BFF] text-white shadow-[0_0_20px_-4px_rgba(30,107,255,0.7)]'
                    : 'text-[#A9B2C3] hover:text-[#F5F2EB] hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <div className="text-left leading-tight">
                  <div className="text-xs font-bold">{tab.label}</div>
                  <div className={`text-[10px] ${active ? 'text-blue-100' : 'text-[#A9B2C3]/75'}`}>
                    {tab.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 17-Form Kukkiwon Library Selector Drawer */}
      <FormSelectorDrawer
        forms={POOMSAE_LIST}
        selectedFormId={activeForm.id}
        poomsaeRecords={state.poomsaeRecords}
        onSelectForm={(formId) => {
          soundEngine.playUiClick();
          setSelectedFormId(formId);
        }}
        isOpen={drawerOpen}
        onToggleOpen={() => {
          soundEngine.playUiClick();
          setDrawerOpen((o) => !o);
        }}
      />

      {/* Primary Stage: 2.5D Kinematic Dojang Canvas + Interactive Yeonmuseon Floor Diagram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* 2.5D Articulated Dobok Kinematic Viewport */}
        <div className="lg:col-span-8 xl:col-span-9 relative rounded-2xl border border-white/12 bg-[#090C12] overflow-hidden shadow-2xl h-[380px] sm:h-[440px] lg:h-[490px]">
          {currentStep && (
            <PoomsaeCanvas
              step={currentStep}
              formWatermark={activeForm.nameKo}
              trigramGlyph={activeForm.trigram?.symbol ?? activeForm.yeonmuseonGlyph}
              beltStyle={activeBeltStyle}
              cameraMode={cameraMode}
              showBiomechanics={showBiomechanics}
              playbackSpeed={mode === 'study' ? studySpeed : 1.05}
              stepTransitionKey={`${mode}-${activeForm.id}-${stepIndex}-${transitionNonce}`}
              fault={mode === 'referee' ? activeFault : 'none'}
              kihapBurstNonce={kihapBurstNonce}
              impactFlash={impactFlash}
            />
          )}

          {/* Top-Left Floating Viewport HUD */}
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 pointer-events-none">
            <span className="px-2.5 py-1 rounded-lg bg-[#090C12]/80 backdrop-blur-md border border-white/15 text-[11px] font-bold text-[#F5F2EB] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#22C58B] animate-pulse" />
              <span>
                {mode === 'study'
                  ? 'MASTER STUDY'
                  : mode === 'execute'
                  ? 'LIVE WT SEQUENCER'
                  : 'REFEREE INSPECTION'}
              </span>
            </span>

            {currentStep && mode !== 'referee' && (
              <span className="px-2.5 py-1 rounded-lg bg-[#090C12]/80 backdrop-blur-md border border-[#F0B93A]/35 text-[11px] font-semibold text-[#F5F2EB]">
                <span className="font-score text-[#F0B93A] mr-1.5">#{currentStep.stepNumber}</span>
                <span className="font-korean">{currentStep.techniqueKo}</span>
              </span>
            )}

            {mode === 'referee' && (
              <span className="px-2.5 py-1 rounded-lg bg-[#E63946]/25 backdrop-blur-md border border-[#E63946]/55 text-[11px] font-bold text-[#FCA5A5]">
                JUDGE VIEW — EVALUATE POSTURE &amp; HEADING
              </span>
            )}
          </div>

          {/* Bottom-Left Floating Quick Dobok Belt & View Controls */}
          <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setDobokBeltSource((prev) => (prev === 'form' ? 'player' : 'form'));
              }}
              title="Switch Dobok belt & V-neck collar between Form Rank and Your Current Belt"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#090C12]/82 hover:bg-[#111722] backdrop-blur-md border border-white/15 text-[11px] font-semibold text-[#F5F2EB] transition-colors cursor-pointer"
            >
              <Shirt className="w-3.5 h-3.5 text-[#F0B93A]" />
              <span>
                Dobok: {dobokBeltSource === 'form' ? `Form (${activeBeltStyle.label})` : `My Belt (${currentBeltVisual.shortName})`}
              </span>
            </button>
          </div>

          {/* Bottom-Right Quick Camera + Biomechanics Controls */}
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setShowBiomechanics((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl backdrop-blur-md border text-[11px] font-semibold transition-all cursor-pointer ${
                showBiomechanics
                  ? 'bg-[#22C58B]/25 border-[#22C58B]/60 text-[#6EE7B7]'
                  : 'bg-[#090C12]/82 hover:bg-[#111722] border-white/15 text-[#A9B2C3] hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Biomechanics</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setCameraMode((c) => (c === 'three-quarter' ? 'side-profile' : 'three-quarter'));
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#090C12]/82 hover:bg-[#111722] backdrop-blur-md border border-white/15 text-[11px] font-semibold text-[#F5F2EB] transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#F0B93A]" />
              <span>{cameraMode === 'three-quarter' ? '3/4 Dojang' : 'Side Profile'}</span>
            </button>

            {currentStep?.isKihap && mode !== 'referee' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F0B93A]/20 backdrop-blur-md border border-[#F0B93A]/55 text-[#F0B93A] font-korean text-[11px] font-extrabold">
                <Flame className="w-3.5 h-3.5" />
                <span>기합</span>
              </span>
            )}
          </div>
        </div>

        {/* Right Sidebar: Interactive Yeonmuseon Floor Diagram + Quick Stats */}
        <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3.5 justify-between">
          <YeonmuseonMap
            form={activeForm}
            currentStepIndex={stepIndex}
            interactive={mode === 'study'}
            onSelectStep={handleSelectStepStudy}
            stepStatuses={mode === 'study' ? undefined : stepStatuses}
            className="flex-1"
          />

          {/* Compact Academy Bridge Card */}
          <div className="hud-card rounded-2xl p-3.5 border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A9B2C3] font-medium">Personal Best WT</span>
              <span className="font-score font-bold text-[#F5F2EB]">
                {activeRecord ? `${activeRecord.bestScore.toFixed(2)} / 10.00` : 'Not Scored'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A9B2C3] font-medium">Simsa Pass Mark</span>
              <span className="font-score font-bold text-[#22C58B]">≥ 6.50 / 10.00</span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onNavigate('codex');
                }}
                className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-[#F5F2EB] transition-colors cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5 text-[#4C8DFF]" />
                <span>Codex</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onNavigate('simsa');
                }}
                className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#F0B93A]/12 hover:bg-[#F0B93A]/20 border border-[#F0B93A]/35 text-[11px] font-semibold text-[#F0B93A] transition-colors cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Simsa Exam</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onNavigate('kyorugi');
              }}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl bg-[#E63946]/10 hover:bg-[#E63946]/20 border border-[#E63946]/30 text-[11px] font-semibold text-[#FF858E] transition-colors cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Enter Kyorugi Octagon →</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mode-Specific Control Deck & Interactive Workspace */}
      {mode === 'study' && currentStep && (
        <MasterStudyControls
          form={activeForm}
          step={currentStep}
          stepIndex={stepIndex}
          isPlaying={isPlaying}
          speed={studySpeed}
          loopStep={loopStep}
          showBiomechanics={showBiomechanics}
          cameraMode={cameraMode}
          onTogglePlay={() => {
            soundEngine.unlockAudio();
            if (!isPlaying && stepIndex >= activeForm.steps.length - 1) {
              setStepIndex(0);
              setTransitionNonce((n) => n + 1);
            }
            setIsPlaying((p) => !p);
          }}
          onPrevStep={() => handleSelectStepStudy(Math.max(0, stepIndex - 1))}
          onNextStep={() => handleSelectStepStudy(Math.min(activeForm.steps.length - 1, stepIndex + 1))}
          onSelectStep={handleSelectStepStudy}
          onRestart={() => {
            soundEngine.playBukDrum(0.8);
            handleSelectStepStudy(0);
          }}
          onChangeSpeed={(s) => {
            soundEngine.playUiClick();
            setStudySpeed(s);
          }}
          onToggleLoopStep={() => {
            soundEngine.playUiClick();
            setLoopStep((l) => !l);
          }}
          onToggleBiomechanics={() => {
            soundEngine.playUiClick();
            setShowBiomechanics((v) => !v);
          }}
          onChangeCameraMode={(m) => {
            soundEngine.playUiClick();
            setCameraMode(m);
          }}
          onSpeakStep={handleSpeakCurrentStep}
          onStartExecution={() => {
            soundEngine.playUiClick();
            setMode('execute');
          }}
        />
      )}

      {mode === 'execute' && (
        <ExecutionGamePanel
          form={activeForm}
          currentStepIndex={stepIndex}
          onStepIndexChange={(idx) => {
            setStepIndex(idx);
            setTransitionNonce((n) => n + 1);
          }}
          onStepStatusUpdate={setStepStatuses}
          onKihapBurst={() => setKihapBurstNonce((n) => n + 1)}
          onImpactFlash={handleImpactFlash}
          onReplayStepAnim={() => setTransitionNonce((n) => n + 1)}
          computeScoreBreakdown={computeScoreBreakdown}
          onComplete={handleExecutionComplete}
        />
      )}

      {mode === 'referee' && (
        <RefereeEyePanel
          form={activeForm}
          showBiomechanics={showBiomechanics}
          cameraMode={cameraMode}
          onToggleBiomechanics={() => {
            soundEngine.playUiClick();
            setShowBiomechanics((v) => !v);
          }}
          onChangeCameraMode={(m) => {
            soundEngine.playUiClick();
            setCameraMode(m);
          }}
          onInspectClip={handleInspectRefereeClip}
          onStepStatusUpdate={setStepStatuses}
          onRecordJudgeCall={handleRecordJudgeCall}
        />
      )}

      {/* Official WT Judges Scorecard Modal (Mode 2 Finish) */}
      {scorecardResult && (
        <ScorecardModal
          form={activeForm}
          breakdown={scorecardResult.breakdown}
          xpEarned={scorecardResult.xpEarned}
          isNewBest={scorecardResult.isNewBest}
          maxStreak={scorecardResult.maxStreak}
          onRetry={() => {
            soundEngine.playUiClick();
            setScorecardResult(null);
            setStepIndex(0);
            setStepStatuses({});
          }}
          onStudyMode={() => {
            soundEngine.playUiClick();
            setScorecardResult(null);
            setMode('study');
          }}
          onNextForm={
            nextFormObj
              ? () => {
                  soundEngine.playUiClick();
                  setScorecardResult(null);
                  setSelectedFormId(nextFormObj.id);
                }
              : undefined
          }
          onClose={() => setScorecardResult(null)}
        />
      )}
    </div>
  );
}

export default PoomsaeArena;
