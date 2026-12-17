import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  Eye,
  Film,
  Flame,
  Gavel,
  GraduationCap,
  Move3d,
  PlayCircle,
  ScanFace,
  Shirt,
  Swords,
} from 'lucide-react';
import type {
  KukkiwonVideoRef,
  PageProps,
  PoomsaeFaultType,
  PoomsaeScoreBreakdown,
} from '../types/taekwondo';
import { POOMSAE_LIST, getPoomsaeById } from '../data/poomsae';
import {
  derivePresentationFromExecution,
  scorePoomsaePerformance,
} from '../engine/rules/poomsaeScoring';
import { BELT_VISUALS, useDojangStore } from '../store/useDojangStore';
import { soundEngine } from '../audio/soundEngine';
import { useI18n } from '../i18n';
import { KoreanTerm } from '../components/common/KoreanTerm';
import { KukkiwonVideoEmbed } from '../components/common/KukkiwonVideoEmbed';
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
import { WebcamPoseCoachPanel } from '../components/poomsae/WebcamPoseCoachPanel';
import {
  POOMSAE_UI,
  type PoomsaeCameraPreset,
  getBeltShortLabel,
} from '../components/poomsae/poomsaeCopy';

type ArenaMode = 'study' | 'execute' | 'referee' | 'coach';

function normalizeInitialTab(tab?: string): ArenaMode {
  if (tab === 'execute' || tab === 'game' || tab === 'sequencer') return 'execute';
  if (tab === 'referee' || tab === 'judge') return 'referee';
  if (tab === 'coach' || tab === 'pose-coach' || tab === 'camera') return 'coach';
  return 'study';
}

export function PoomsaeArena({
  onNavigate,
  initialFormId,
  initialTab,
}: PageProps) {
  const { locale, t } = useI18n();
  const ui = POOMSAE_UI[locale];
  const { state, currentBeltVisual, recordPoomsaeResult, recordRefereeScore } = useDojangStore();

  const [selectedFormId, setSelectedFormId] = useState<string>(() => {
    if (initialFormId && getPoomsaeById(initialFormId)) return initialFormId;
    return POOMSAE_LIST[0]?.id ?? 'taegeuk-1';
  });
  const [mode, setMode] = useState<ArenaMode>(() => normalizeInitialTab(initialTab));
  const [drawerOpen, setDrawerOpen] = useState(false);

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

  // Shared 3D Stage State
  const [stepIndex, setStepIndex] = useState(0);
  const [stepPhase, setStepPhase] = useState(1.0);
  const [cameraPreset, setCameraPreset] = useState<PoomsaeCameraPreset>('dojang-34');
  const [showBiomechanics, setShowBiomechanics] = useState(false);
  const [showKukkiwonRef, setShowKukkiwonRef] = useState(false);
  const [dobokBeltSource, setDobokBeltSource] = useState<'form' | 'player'>('form');
  const [transitionNonce, setTransitionNonce] = useState(0);
  const [kihapBurstNonce, setKihapBurstNonce] = useState(0);
  const [impactFlash, setImpactFlash] = useState<'perfect' | 'good' | 'miss' | null>(null);
  const [stepStatuses, setStepStatuses] = useState<Record<number, StepResultBadge>>({});

  // Study Mode Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [studySpeed, setStudySpeed] = useState<0.5 | 1.0 | 1.25>(1.0);
  const [loopStep, setLoopStep] = useState(false);

  // Referee Eye 3D Fault State
  const [activeFault, setActiveFault] = useState<PoomsaeFaultType>('none');

  // Execution Mode Scorecard Modal State
  const [scorecardResult, setScorecardResult] = useState<{
    breakdown: PoomsaeScoreBreakdown;
    xpEarned: number;
    isNewBest: boolean;
    maxStreak: number;
  } | null>(null);

  useEffect(() => {
    setStepIndex(0);
    setIsPlaying(false);
    setActiveFault('none');
    setStepStatuses({});
    setScorecardResult(null);
    setTransitionNonce((n) => n + 1);
  }, [activeForm.id, mode]);

  const currentStep =
    activeForm.steps[Math.min(stepIndex, activeForm.steps.length - 1)] ?? activeForm.steps[0];

  // Resolve 3D Dobok Belt + V-neck collar (solid, striped half-Geup, Poom split, or Dan gold bars!)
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
      label: getBeltShortLabel(spec, locale),
    };
  }, [dobokBeltSource, currentBeltVisual, activeForm.beltRankId, locale]);

  // Study Mode auto-advance / loop-step playback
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

  // Study Mode keyboard navigation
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

  const handleSelectStepStudy = useCallback(
    (idx: number) => {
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
    },
    [activeForm.steps]
  );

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
    (clipStepIndex: number, fault: PoomsaeFaultType, replayNonce: number) => {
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

  // Official Kukkiwon Video Reference for active Poomsae (with safe fallback)
  const activeVideoRef: KukkiwonVideoRef = useMemo(() => {
    if (activeForm.kukkiwonVideo) return activeForm.kukkiwonVideo;
    return {
      youtubeUrl: `https://www.youtube.com/@kukkiwonpr/search?query=${encodeURIComponent(activeForm.nameKo)}`,
      titleKo: `국기원 공식 품새 — ${activeForm.nameKo}`,
      titleEn: `Official Kukkiwon Poomsae — ${activeForm.nameEn}`,
      titleZh: `国技院官方品势示范 — ${activeForm.nameZh || activeForm.nameEn}`,
      officialChannel: 'Kukkiwon World Taekwondo Headquarters',
      verified: false,
      phases: [
        {
          phaseKey: 'chamber',
          label: { zh: '蓄力预备 (예비동작)', en: 'Chamber Prep', ko: '예비동작' },
          startRatio: 0,
          endRatio: 0.28,
          cue: {
            zh: '转头定目、重心下沉、主副手严格按国技院路径蓄力。',
            en: 'Turn gaze first, sink center of gravity, load reaction fist tightly.',
            ko: '시선 먼저 전환 후 중심을 낮추며 예비동작을 정확히 취합니다.',
          },
        },
        {
          phaseKey: 'rotation',
          label: { zh: '转髋拧臂发力', en: 'Hip & Forearm Twist', ko: '허리·팔목 회전' },
          startRatio: 0.28,
          endRatio: 0.58,
          cue: {
            zh: '蹬地送髋带动上体轴转，小臂螺旋拧转加速爆发。',
            en: 'Drive off rear leg, rotate hips into line, initiate corkscrew forearm snap.',
            ko: '뒷발 추진과 허리 회전으로 팔목 비틀기를 가속합니다.',
          },
        },
        {
          phaseKey: 'impact',
          label: { zh: '寸劲定型 (절도)', en: 'Kime Peak Lock', ko: '절도·정점 정지' },
          startRatio: 0.58,
          endRatio: 0.84,
          cue: {
            zh: '步型落稳与手脚终点同步到位，副手紧扣腰侧，展现清晰寸劲。',
            en: 'Foot plant and strike lock simultaneously with tight Hikite pulling fist.',
            ko: '발 착지와 손기술 정점을 동시에 맞추며 반대손을 허리에 당깁니다.',
          },
        },
        {
          phaseKey: 'rechamber',
          label: { zh: '稳态保持与衔接', en: 'Balanced Hold', ko: '균형 유지·연결' },
          startRatio: 0.84,
          endRatio: 1.0,
          cue: {
            zh: '上体端正不晃动，保持呼吸沉稳与目光专注，准备衔接下一动作。',
            en: 'Hold upright posture and calm focus with zero sway before next step.',
            ko: '상체 흔들림 없이 호흡과 시선을 안정시켜 다음 동작으로 연결합니다.',
          },
        },
      ],
    };
  }, [activeForm]);

  const cameraPresets: Array<{ id: PoomsaeCameraPreset; label: string }> = [
    { id: 'dojang-34', label: t('poomsae.camDojang34') },
    { id: 'front-judge', label: t('poomsae.camFront') },
    { id: 'side-bio', label: t('poomsae.camSide') },
    { id: 'top-down', label: t('poomsae.camTop') },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-5 space-y-4 overflow-x-clip">
      {/* Top Arena Header & 4-Mode Selector */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#F0B93A] flex-wrap">
            <span>{ui.studioEyebrow}</span>
            <span className="text-white/25">•</span>
            <KoreanTerm hangul="품새" romanization="Poomsae" size="xs" variant="inline" />
          </div>
          <h1 className="font-display-regal text-xl sm:text-3xl font-bold text-[#F5F2EB] tracking-tight">
            {t('poomsae.title')}
          </h1>
        </div>

        {/* 4 Interactive Modes + Kukkiwon Official Video Reference Toggle */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-panel border border-white/10">
            {(
              [
                {
                  id: 'study',
                  label: t('poomsae.modeStudy'),
                  sub: ui.modeStudySub,
                  icon: BookOpen,
                },
                {
                  id: 'execute',
                  label: t('poomsae.modeExecute'),
                  sub: ui.modeExecuteSub,
                  icon: PlayCircle,
                },
                {
                  id: 'referee',
                  label: t('poomsae.modeReferee'),
                  sub: ui.modeRefereeSub,
                  icon: Gavel,
                },
                {
                  id: 'coach',
                  label: t('poomsae.modeCoach'),
                  sub: locale === 'zh' ? '摄像头AI纠错' : locale === 'ko' ? 'AI 카메라 코치' : 'Local AI Coach',
                  icon: ScanFace,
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
                  className={`flex items-center gap-2 px-2.5 sm:px-3.5 py-2 rounded-xl transition-all cursor-pointer min-w-0 ${
                    active
                      ? tab.id === 'coach'
                        ? 'bg-gradient-to-r from-[#22C58B] to-[#10B981] text-[#090C12] shadow-[0_0_20px_-4px_rgba(34,197,139,0.65)]'
                        : 'bg-gradient-to-r from-[#1E6BFF] to-[#2B7BFF] text-white shadow-[0_0_20px_-4px_rgba(30,107,255,0.7)]'
                      : 'text-[#A9B2C3] hover:text-[#F5F2EB] hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <div className="text-left leading-tight min-w-0">
                    <div className="text-xs font-bold truncate">{tab.label}</div>
                    <div
                      className={`text-[10px] truncate ${
                        active
                          ? tab.id === 'coach'
                            ? 'text-[#090C12]/80 font-semibold'
                            : 'text-blue-100'
                          : 'text-[#A9B2C3]/75'
                      }`}
                    >
                      {tab.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {mode !== 'coach' && (
            <button
              type="button"
              onClick={() => {
                soundEngine.unlockAudio();
                soundEngine.playUiClick();
                setShowKukkiwonRef((prev) => !prev);
              }}
              aria-pressed={showKukkiwonRef}
              className={`inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                showKukkiwonRef
                  ? 'bg-gradient-to-r from-[#E63946]/25 to-[#F0B93A]/20 border-[#F0B93A]/70 text-[#FFD466] shadow-[0_0_22px_-6px_rgba(240,185,58,0.55)]'
                  : 'glass-panel border-white/15 text-[#F5F2EB] hover:border-[#F0B93A]/50 hover:text-[#FFD466]'
              }`}
            >
              <Film className="w-4 h-4 text-[#E63946] shrink-0" />
              <span>{t('poomsae.kukkiwonRefToggle')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode 4: Browser-Local AI Webcam Pose Coach Studio */}
      {mode === 'coach' ? (
        <WebcamPoseCoachPanel />
      ) : (
        <>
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

          {/* Primary Stage: TRUE 3D Kukkiwon Dojang Canvas + (Official Kukkiwon Video Comparison OR Yeonmuseon Sidebar) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* True 3D Three.js Articulated Dobok Viewport */}
            <div
              className={`${
                showKukkiwonRef ? 'lg:col-span-7' : 'lg:col-span-8 xl:col-span-9'
              } relative rounded-2xl border border-white/12 bg-[#090D16] overflow-hidden shadow-2xl h-[350px] sm:h-[460px] lg:h-[520px]`}
            >
          {currentStep && (
            <PoomsaeCanvas
              form={activeForm}
              step={currentStep}
              currentStepIndex={stepIndex}
              beltStyle={activeBeltStyle}
              cameraPreset={cameraPreset}
              showBiomechanics={showBiomechanics}
              playbackSpeed={mode === 'study' ? studySpeed : 1.05}
              stepTransitionKey={`${mode}-${activeForm.id}-${stepIndex}-${transitionNonce}`}
              fault={mode === 'referee' ? activeFault : 'none'}
              kihapBurstNonce={kihapBurstNonce}
              impactFlash={impactFlash}
              showPhaseHud={mode === 'study'}
              enableFoley={mode !== 'referee'}
              onPhaseChange={setStepPhase}
            />
          )}

          {/* Top-Left Floating Viewport HUD */}
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 pointer-events-none">
            <span className="px-2.5 py-1 rounded-lg bg-[#090C12]/82 backdrop-blur-md border border-white/15 text-[11px] font-bold text-[#F5F2EB] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#22C58B] animate-pulse" />
              <span>
                {mode === 'study'
                  ? ui.viewportStudy
                  : mode === 'execute'
                  ? ui.viewportExecute
                  : ui.viewportReferee}
              </span>
            </span>

            {currentStep && mode !== 'referee' && (
              <span className="px-2.5 py-1 rounded-lg bg-[#090C12]/82 backdrop-blur-md border border-[#F0B93A]/35 text-[11px] font-semibold text-[#F5F2EB] pointer-events-auto flex items-center gap-1.5">
                <span className="font-score text-[#F0B93A]">#{currentStep.stepNumber}</span>
                <KoreanTerm hangul={currentStep.techniqueKo} size="xs" variant="inline" />
              </span>
            )}

            {mode === 'referee' && (
              <span className="px-2.5 py-1 rounded-lg bg-[#E63946]/25 backdrop-blur-md border border-[#E63946]/55 text-[11px] font-bold text-[#FCA5A5]">
                {ui.judgeBanner}
              </span>
            )}
          </div>

          {/* Top-Right Free 3D Orbit Hint */}
          <div className="absolute top-3 right-3 hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#090C12]/75 backdrop-blur-md border border-white/10 text-[10px] text-[#A9B2C3] pointer-events-none">
            <Move3d className="w-3.5 h-3.5 text-[#F0B93A]" />
            <span>{ui.orbitHint}</span>
          </div>

          {/* Bottom-Left Dobok Belt Source Toggle */}
          <div className="absolute bottom-2.5 left-2.5 hidden sm:flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setDobokBeltSource((prev) => (prev === 'form' ? 'player' : 'form'));
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#090C12]/84 hover:bg-[#111722] backdrop-blur-md border border-white/15 text-[11px] font-semibold text-[#F5F2EB] transition-colors cursor-pointer"
            >
              <Shirt className="w-3.5 h-3.5 text-[#F0B93A]" />
              <span>
                {dobokBeltSource === 'form'
                  ? `${ui.dobokFormBelt} (${activeBeltStyle.label})`
                  : `${ui.dobokMyBelt} (${getBeltShortLabel(currentBeltVisual, locale)})`}
              </span>
            </button>
          </div>

          {/* Bottom-Right 3D Camera Presets + Biomechanics Overlay */}
          <div className="absolute bottom-2.5 right-2.5 left-2.5 sm:left-auto flex flex-wrap items-center justify-between sm:justify-end gap-1.5 sm:max-w-[65%]">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setShowBiomechanics((v) => !v);
              }}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl backdrop-blur-md border text-[10px] sm:text-[11px] font-semibold transition-all cursor-pointer ${
                showBiomechanics
                  ? 'bg-[#22C58B]/25 border-[#22C58B]/60 text-[#6EE7B7]'
                  : 'bg-[#090C12]/84 hover:bg-[#111722] border-white/15 text-[#A9B2C3] hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('poomsae.bioOverlay')}</span>
            </button>

            <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-[#090C12]/84 backdrop-blur-md border border-white/15 max-w-full overflow-x-auto no-scrollbar">
              <Camera className="w-3.5 h-3.5 text-[#F0B93A] mx-1 hidden md:block shrink-0" />
              {cameraPresets.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setCameraPreset(cam.id);
                  }}
                  className={`px-1.5 sm:px-2 py-1 rounded-lg text-[10px] font-semibold transition-all cursor-pointer shrink-0 ${
                    cameraPreset === cam.id
                      ? 'bg-[#F0B93A] text-[#090C12]'
                      : 'text-[#A9B2C3] hover:text-white'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            {currentStep?.isKihap && mode !== 'referee' && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#F0B93A]/20 backdrop-blur-md border border-[#F0B93A]/55 text-[#F0B93A] font-korean text-[11px] font-extrabold">
                <Flame className="w-3.5 h-3.5" />
                <span>기합</span>
              </span>
            )}
          </div>
        </div>

        {/* Right Sidebar: Official Kukkiwon Video Reference Comparison (when active) OR Interactive Yeonmuseon */}
        {showKukkiwonRef ? (
          <div className="lg:col-span-5 flex flex-col justify-between gap-3">
            <KukkiwonVideoEmbed
              video={activeVideoRef}
              activeRatio={stepPhase}
              compact
              className="flex-1"
            />
          </div>
        ) : (
          <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3.5 justify-between">
            <YeonmuseonMap
              form={activeForm}
              currentStepIndex={stepIndex}
              interactive={mode === 'study'}
              onSelectStep={handleSelectStepStudy}
              stepStatuses={mode === 'study' ? undefined : stepStatuses}
              className="flex-1"
            />

            <div className="hud-card rounded-2xl p-3.5 border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#A9B2C3] font-medium">{ui.personalBest}</span>
                <span className="font-score font-bold text-[#F5F2EB]">
                  {activeRecord ? `${activeRecord.bestScore.toFixed(2)} / 10.00` : ui.notScored}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#A9B2C3] font-medium">{ui.simsaPassMark}</span>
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
                  <span>{ui.codexBtn}</span>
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
                  <span>{ui.simsaBtn}</span>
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
                <span>{ui.kyorugiBtn}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* When Kukkiwon Video Comparison is expanded side-by-side, preserve Yeonmuseon Map cleanly in a compact companion strip */}
      {showKukkiwonRef && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-4">
            <YeonmuseonMap
              form={activeForm}
              currentStepIndex={stepIndex}
              interactive={mode === 'study'}
              onSelectStep={handleSelectStepStudy}
              stepStatuses={mode === 'study' ? undefined : stepStatuses}
              compact
            />
          </div>
          <div className="lg:col-span-8 hud-card rounded-2xl p-4 border border-white/10 flex flex-col justify-between gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#F0B93A]">
                {t('kukkiwonVideo.officialHeader')} · {activeForm.nameKo}
              </div>
              <span className="font-score text-xs text-[#22C58B]">
                {ui.personalBest}: {activeRecord ? `${activeRecord.bestScore.toFixed(2)}/10.00` : ui.notScored}
              </span>
            </div>
            <p className="text-xs text-[#A9B2C3] leading-relaxed">
              {locale === 'zh'
                ? activeForm.summaryZh || activeForm.summary
                : locale === 'ko'
                ? activeForm.summaryKo || activeForm.summary
                : activeForm.summary}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onNavigate('codex');
                }}
                className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#F5F2EB] transition-colors cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5 text-[#4C8DFF]" />
                <span>{ui.codexBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onNavigate('simsa');
                }}
                className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-[#F0B93A]/12 hover:bg-[#F0B93A]/20 border border-[#F0B93A]/35 text-xs font-semibold text-[#F0B93A] transition-colors cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                <span>{ui.simsaBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onNavigate('kyorugi');
                }}
                className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-[#E63946]/10 hover:bg-[#E63946]/20 border border-[#E63946]/30 text-xs font-semibold text-[#FF858E] transition-colors cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>{ui.kyorugiBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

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
          cameraPreset={cameraPreset}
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
          onChangeCameraPreset={(preset) => {
            soundEngine.playUiClick();
            setCameraPreset(preset);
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
          cameraPreset={cameraPreset}
          onToggleBiomechanics={() => {
            soundEngine.playUiClick();
            setShowBiomechanics((v) => !v);
          }}
          onChangeCameraPreset={(preset) => {
            soundEngine.playUiClick();
            setCameraPreset(preset);
          }}
          onInspectClip={handleInspectRefereeClip}
          onStepStatusUpdate={setStepStatuses}
          onRecordJudgeCall={handleRecordJudgeCall}
        />
      )}
        </>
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
