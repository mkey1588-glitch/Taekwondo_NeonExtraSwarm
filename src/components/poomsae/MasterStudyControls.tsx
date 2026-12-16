import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  Camera,
  CheckCircle2,
  Compass,
  Eye,
  Flame,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import type { PoomsaeForm, PoomsaeStep } from '../../types/taekwondo';
import { CameraMode, getStanceSpec } from './kinematics';

export interface MasterStudyControlsProps {
  form: PoomsaeForm;
  step: PoomsaeStep;
  stepIndex: number;
  isPlaying: boolean;
  speed: 0.5 | 1.0 | 1.25;
  loopStep: boolean;
  showBiomechanics: boolean;
  cameraMode: CameraMode;
  onTogglePlay: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onSelectStep: (index: number) => void;
  onRestart: () => void;
  onChangeSpeed: (speed: 0.5 | 1.0 | 1.25) => void;
  onToggleLoopStep: () => void;
  onToggleBiomechanics: () => void;
  onChangeCameraMode: (mode: CameraMode) => void;
  onSpeakStep: () => void;
  onStartExecution?: () => void;
}

const TARGET_BADGE_STYLE: Record<string, string> = {
  high: 'bg-[#E63946]/15 text-[#FF858E] border-[#E63946]/40',
  middle: 'bg-[#1E6BFF]/15 text-[#7BB2FF] border-[#1E6BFF]/40',
  low: 'bg-[#F0B93A]/15 text-[#FDE08B] border-[#F0B93A]/40',
  neutral: 'bg-white/5 text-[#A9B2C3] border-white/15',
};

const TARGET_LABELS: Record<string, string> = {
  high: 'Olgul · 얼굴 (High)',
  middle: 'Momtong · 몸통 (Middle)',
  low: 'Arae · 아래 (Low)',
  neutral: 'Neutral / Ready',
};

export const MasterStudyControls: React.FC<MasterStudyControlsProps> = ({
  form,
  step,
  stepIndex,
  isPlaying,
  speed,
  loopStep,
  showBiomechanics,
  cameraMode,
  onTogglePlay,
  onPrevStep,
  onNextStep,
  onSelectStep,
  onRestart,
  onChangeSpeed,
  onToggleLoopStep,
  onToggleBiomechanics,
  onChangeCameraMode,
  onSpeakStep,
  onStartExecution,
}) => {
  const stanceSpec = getStanceSpec(step.stanceId);

  return (
    <div className="space-y-3.5">
      {/* Transport & Camera Control Strip */}
      <div className="hud-card rounded-2xl p-3.5 border border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Playback Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRestart}
              title="Restart from Move 1"
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[#A9B2C3] hover:text-[#F5F2EB] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onPrevStep}
              disabled={stepIndex <= 0}
              title="Previous Movement (Left Arrow)"
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/10 disabled:opacity-35 border border-white/10 text-[#F5F2EB] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#1E6BFF] to-[#2B7BFF] hover:brightness-110 text-white font-semibold text-xs shadow-[0_0_20px_-4px_rgba(30,107,255,0.65)] transition-all cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isPlaying ? 'Pause' : 'Play Form'}</span>
            </button>
            <button
              type="button"
              onClick={onNextStep}
              disabled={stepIndex >= form.steps.length - 1}
              title="Next Movement (Right Arrow)"
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/10 disabled:opacity-35 border border-white/10 text-[#F5F2EB] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {/* Speed + Loop + Audio */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center p-0.5 rounded-xl bg-white/[0.04] border border-white/10">
              {([0.5, 1.0, 1.25] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeSpeed(s)}
                  className={`px-2.5 py-1 rounded-lg font-score text-[11px] font-semibold transition-all cursor-pointer ${
                    speed === s
                      ? 'bg-[#F0B93A] text-[#090C12]'
                      : 'text-[#A9B2C3] hover:text-[#F5F2EB]'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleLoopStep}
              title="Loop current movement to study posture & chamber"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                loopStep
                  ? 'bg-[#F0B93A]/20 border-[#F0B93A]/55 text-[#F0B93A]'
                  : 'bg-white/[0.04] border-white/10 text-[#A9B2C3] hover:text-[#F5F2EB]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Loop Step</span>
            </button>

            <button
              type="button"
              onClick={onSpeakStep}
              title="Speak Korean movement command (ko-KR)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#1E6BFF]/15 hover:bg-[#1E6BFF]/25 border border-[#1E6BFF]/40 text-[#93C5FD] transition-all cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>한국어 Cue</span>
            </button>
          </div>

          {/* Biomechanics + Camera Perspective Toggles */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleBiomechanics}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                showBiomechanics
                  ? 'bg-[#22C58B]/20 border-[#22C58B]/55 text-[#6EE7B7]'
                  : 'bg-white/[0.04] border-white/10 text-[#A9B2C3] hover:text-[#F5F2EB]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Biomechanics</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onChangeCameraMode(cameraMode === 'three-quarter' ? 'side-profile' : 'three-quarter')
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[#F5F2EB] transition-all cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#F0B93A]" />
              <span>{cameraMode === 'three-quarter' ? '3/4 Dojang' : 'Side Profile'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Movement Scrubber Strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 pt-0.5">
          {form.steps.map((st, idx) => {
            const active = idx === stepIndex;
            const passed = idx < stepIndex;
            return (
              <button
                key={st.stepNumber}
                type="button"
                onClick={() => onSelectStep(idx)}
                title={`#${st.stepNumber}: ${st.stanceEn} · ${st.techniqueEn}`}
                className={`relative shrink-0 min-w-[30px] h-7 px-1.5 rounded-lg font-score text-[11px] font-bold border transition-all cursor-pointer flex items-center justify-center gap-0.5 ${
                  active
                    ? 'bg-[#F0B93A] text-[#090C12] border-[#FFD466] scale-105 shadow-[0_0_14px_-2px_rgba(240,185,58,0.75)]'
                    : st.isKihap
                    ? 'bg-[#E63946]/18 text-[#FCA5A5] border-[#E63946]/45 hover:bg-[#E63946]/30'
                    : passed
                    ? 'bg-[#1E6BFF]/22 text-[#93C5FD] border-[#1E6BFF]/35 hover:bg-[#1E6BFF]/35'
                    : 'bg-white/[0.04] text-[#A9B2C3] border-white/10 hover:bg-white/10'
                }`}
              >
                <span>{st.stepNumber}</span>
                {st.isKihap && <Flame className="w-2.5 h-2.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Kukkiwon Movement Technical Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Core Stance & Technique Dossier */}
        <div className="lg:col-span-7 hud-card rounded-2xl p-4 border border-white/10 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-score text-xs font-bold px-2.5 py-1 rounded-lg bg-[#F0B93A]/15 border border-[#F0B93A]/40 text-[#F0B93A]">
                MOVE {step.stepNumber} / {form.steps.length}
              </span>
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${
                  TARGET_BADGE_STYLE[step.targetZone] ?? TARGET_BADGE_STYLE.neutral
                }`}
              >
                {TARGET_LABELS[step.targetZone] ?? step.targetZone}
              </span>
              <span className="text-[11px] uppercase tracking-wider px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-[#A9B2C3]">
                {step.handOrFoot} · {step.tempo}
              </span>
            </div>

            {step.isKihap && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0B93A]/20 border border-[#F0B93A]/60 text-[#F0B93A] text-xs font-bold animate-kihap-pulse">
                <Flame className="w-3.5 h-3.5" />
                <span>KIHAP · 기합!</span>
              </span>
            )}
          </div>

          {/* Stance + Technique Side-by-Side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl p-3 bg-white/[0.03] border border-white/10">
              <div className="text-[10px] uppercase tracking-widest text-[#4C8DFF] font-bold mb-1">
                Stance · 서기
              </div>
              <div className="font-korean text-lg font-bold text-[#F5F2EB] leading-snug">
                {step.stanceKo}
              </div>
              <div className="text-xs font-semibold text-[#F0B93A]">{step.stanceRoman}</div>
              <div className="text-xs text-[#A9B2C3] mt-0.5">{step.stanceEn}</div>
              <div className="mt-2 pt-2 border-t border-white/5 flex flex-wrap gap-1.5 text-[10px] font-score text-[#A9B2C3]">
                <span className="px-1.5 py-0.5 rounded bg-black/30">{stanceSpec.footLengthRatio}</span>
                <span className="px-1.5 py-0.5 rounded bg-black/30">{stanceSpec.weightDistribution}</span>
                {stanceSpec.rearFootAngleDeg > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-black/30">Rear {stanceSpec.rearFootAngleDeg}°</span>
                )}
              </div>
            </div>

            <div className="rounded-xl p-3 bg-white/[0.03] border border-white/10">
              <div className="text-[10px] uppercase tracking-widest text-[#E63946] font-bold mb-1">
                Technique · 기술
              </div>
              <div className="font-korean text-lg font-bold text-[#F5F2EB] leading-snug">
                {step.techniqueKo}
              </div>
              <div className="text-xs font-semibold text-[#F0B93A]">{step.techniqueRoman}</div>
              <div className="text-xs text-[#A9B2C3] mt-0.5">{step.techniqueEn}</div>
              {step.secondaryTechniqueEn && (
                <div className="mt-1.5 text-[11px] text-[#6EE7B7] bg-[#22C58B]/10 border border-[#22C58B]/25 rounded-md px-2 py-0.5 inline-block">
                  + {step.secondaryTechniqueEn}
                </div>
              )}
              <div className="mt-2 pt-2 border-t border-white/5 flex items-center gap-2 text-[10px] font-score text-[#A9B2C3]">
                <Compass className="w-3 h-3 text-[#F0B93A]" />
                <span>Heading {step.directionDeg}°</span>
                <span>•</span>
                <span>{step.actionCount} Action{step.actionCount > 1 ? 's' : ''}</span>
              </div>
            </div>
          </div>

          {/* Kukkiwon Technical Checkpoints */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#22C58B] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Kukkiwon Technical Checkpoints</span>
            </div>
            <ul className="space-y-1">
              {step.keyCheckpoints.map((cp, idx) => (
                <li
                  key={idx}
                  className="text-xs text-[#F5F2EB]/90 flex items-start gap-2 bg-white/[0.02] rounded-lg px-2.5 py-1.5 border border-white/5"
                >
                  <span className="text-[#22C58B] font-bold mt-0.5">•</span>
                  <span>{cp}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Column: Common WT Deductions + Philosophy Card */}
        <div className="lg:col-span-5 space-y-3.5">
          {/* Common Errors */}
          <div className="hud-card rounded-2xl p-4 border border-white/10 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#E63946] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>WT Judge Deductions to Avoid</span>
            </div>
            <div className="space-y-1.5">
              {step.commonErrors.map((err, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 text-xs rounded-lg p-2 bg-white/[0.025] border border-white/5"
                >
                  <span
                    className={`font-score text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                      err.type === 'major'
                        ? 'bg-[#E63946]/20 text-[#FCA5A5] border border-[#E63946]/40'
                        : 'bg-[#F0B93A]/15 text-[#FDE08B] border border-[#F0B93A]/35'
                    }`}
                  >
                    {err.type === 'major' ? '-0.3' : '-0.1'}
                  </span>
                  <span className="text-[#A9B2C3] leading-snug">{err.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Trigram / Form Philosophy Card */}
          <div className="hud-card rounded-2xl p-4 border border-[#F0B93A]/20 bg-gradient-to-br from-[#F0B93A]/[0.06] to-transparent space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#F0B93A] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {form.trigram
                    ? `${form.trigram.symbol} ${form.trigram.hangul} (${form.trigram.romanization}) · ${form.trigram.element}`
                    : `${form.nameEn} Philosophy`}
                </span>
              </div>
              {onStartExecution && (
                <button
                  type="button"
                  onClick={onStartExecution}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#F0B93A] hover:brightness-110 text-[#090C12] transition-all cursor-pointer"
                >
                  Perform Live →
                </button>
              )}
            </div>
            <p className="text-xs text-[#F5F2EB]/85 leading-relaxed">{form.philosophy}</p>
            {form.judgeFocus.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {form.judgeFocus.slice(0, 3).map((focus, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[#A9B2C3]"
                  >
                    {focus}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MasterStudyControls;
