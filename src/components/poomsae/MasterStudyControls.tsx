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
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import { getPoomsaeStanceBiomechanics } from '../../engine/humanoid3d';
import {
  POOMSAE_UI,
  type PoomsaeCameraPreset,
  getFormJudgeFocus,
  getFormName,
  getFormPhilosophy,
  getLimbLabel,
  getStepCheckpoints,
  getStepSecondaryLabel,
  getStepStanceLabel,
  getStepTechniqueLabel,
  getTargetZoneMeta,
  getTempoLabel,
} from './poomsaeCopy';

export interface MasterStudyControlsProps {
  form: PoomsaeForm;
  step: PoomsaeStep;
  stepIndex: number;
  isPlaying: boolean;
  speed: 0.5 | 1.0 | 1.25;
  loopStep: boolean;
  showBiomechanics: boolean;
  cameraPreset: PoomsaeCameraPreset;
  onTogglePlay: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onSelectStep: (index: number) => void;
  onRestart: () => void;
  onChangeSpeed: (speed: 0.5 | 1.0 | 1.25) => void;
  onToggleLoopStep: () => void;
  onToggleBiomechanics: () => void;
  onChangeCameraPreset: (preset: PoomsaeCameraPreset) => void;
  onSpeakStep: () => void;
  onStartExecution?: () => void;
}

const TARGET_BADGE_STYLE: Record<string, string> = {
  high: 'bg-[#E63946]/15 text-[#FF858E] border-[#E63946]/40',
  middle: 'bg-[#1E6BFF]/15 text-[#7BB2FF] border-[#1E6BFF]/40',
  low: 'bg-[#F0B93A]/15 text-[#FDE08B] border-[#F0B93A]/40',
  neutral: 'bg-white/5 text-[#A9B2C3] border-white/15',
};

export const MasterStudyControls: React.FC<MasterStudyControlsProps> = ({
  form,
  step,
  stepIndex,
  isPlaying,
  speed,
  loopStep,
  showBiomechanics,
  cameraPreset,
  onTogglePlay,
  onPrevStep,
  onNextStep,
  onSelectStep,
  onRestart,
  onChangeSpeed,
  onToggleLoopStep,
  onToggleBiomechanics,
  onChangeCameraPreset,
  onSpeakStep,
  onStartExecution,
}) => {
  const { locale, t, pick } = useI18n();
  const ui = POOMSAE_UI[locale];
  const stanceSpec = getPoomsaeStanceBiomechanics(step.stanceId);
  const targetMeta = getTargetZoneMeta(step.targetZone, locale);
  const checkpoints = getStepCheckpoints(step, locale);
  const judgeFocus = getFormJudgeFocus(form, locale);
  const secondaryLabel = getStepSecondaryLabel(step, locale);

  const cameraButtons: Array<{ id: PoomsaeCameraPreset; label: string }> = [
    { id: 'dojang-34', label: t('poomsae.camDojang34') },
    { id: 'front-judge', label: t('poomsae.camFront') },
    { id: 'side-bio', label: t('poomsae.camSide') },
    { id: 'top-down', label: t('poomsae.camTop') },
  ];

  return (
    <div className="space-y-3.5">
      {/* Transport & 3D Camera Control Strip */}
      <div className="hud-card rounded-2xl p-3.5 border border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Playback Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRestart}
              title={ui.restart}
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[#A9B2C3] hover:text-[#F5F2EB] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onPrevStep}
              disabled={stepIndex <= 0}
              title={ui.prevMove}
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
              <span>{isPlaying ? ui.pause : ui.playForm}</span>
            </button>
            <button
              type="button"
              onClick={onNextStep}
              disabled={stepIndex >= form.steps.length - 1}
              title={ui.nextMove}
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/10 disabled:opacity-35 border border-white/10 text-[#F5F2EB] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {/* Speed + Loop + Korean Voice */}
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
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                loopStep
                  ? 'bg-[#F0B93A]/20 border-[#F0B93A]/55 text-[#F0B93A]'
                  : 'bg-white/[0.04] border-white/10 text-[#A9B2C3] hover:text-[#F5F2EB]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{ui.loopStep}</span>
            </button>

            <button
              type="button"
              onClick={onSpeakStep}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#1E6BFF]/15 hover:bg-[#1E6BFF]/25 border border-[#1E6BFF]/40 text-[#93C5FD] transition-all cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{t('poomsae.speakMove')}</span>
            </button>
          </div>

          {/* 3D Biomechanics + 4 Camera Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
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
              <span>{t('poomsae.bioOverlay')}</span>
            </button>

            <div className="flex items-center gap-1 p-0.5 rounded-xl bg-white/[0.04] border border-white/10">
              <Camera className="w-3.5 h-3.5 text-[#F0B93A] ml-1.5 mr-0.5 shrink-0 hidden sm:block" />
              {cameraButtons.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onChangeCameraPreset(cam.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    cameraPreset === cam.id
                      ? 'bg-[#F0B93A] text-[#090C12]'
                      : 'text-[#A9B2C3] hover:text-[#F5F2EB]'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>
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
                title={`#${st.stepNumber}: ${getStepStanceLabel(st, locale)} · ${getStepTechniqueLabel(st, locale)}`}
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
        <div className="lg:col-span-7 hud-card rounded-2xl p-4 border border-white/10 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-score text-xs font-bold px-2.5 py-1 rounded-lg bg-[#F0B93A]/15 border border-[#F0B93A]/40 text-[#F0B93A]">
                {t('poomsae.stepProgress', { current: step.stepNumber, total: form.steps.length })}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${
                  TARGET_BADGE_STYLE[step.targetZone] ?? TARGET_BADGE_STYLE.neutral
                }`}
              >
                <span>{targetMeta.label}</span>
                <KoreanTerm hangul={targetMeta.hangul} size="xs" variant="inline" />
              </span>
              <span className="text-[11px] px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-[#A9B2C3]">
                {getLimbLabel(step.handOrFoot, locale)} · {getTempoLabel(step.tempo, locale)}
              </span>
            </div>

            {step.isKihap && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0B93A]/20 border border-[#F0B93A]/60 text-[#F0B93A] text-xs font-bold animate-kihap-pulse">
                <Flame className="w-3.5 h-3.5" />
                <span>{t('poomsae.kihapMove')}</span>
                <KoreanTerm hangul="기합" size="xs" variant="inline" />
              </div>
            )}
          </div>

          {/* Stance + Technique Side-by-Side with Click-to-Speak KoreanTerm */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl p-3 bg-white/[0.03] border border-white/10">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] uppercase tracking-widest text-[#4C8DFF] font-bold">
                  {ui.stanceHeader}
                </span>
                <KoreanTerm hangul="서기" size="xs" variant="inline" />
              </div>
              <div className="text-base font-bold text-[#F5F2EB] leading-snug">
                {getStepStanceLabel(step, locale)}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                <KoreanTerm
                  hangul={step.stanceKo}
                  romanization={step.stanceRoman}
                  size="sm"
                  variant="pill"
                />
              </div>
              <div className="mt-2 pt-2 border-t border-white/5 flex flex-wrap gap-1.5 text-[10px] font-score text-[#A9B2C3]">
                <span className="px-1.5 py-0.5 rounded bg-black/30">{stanceSpec.footLengthRatio}</span>
                <span className="px-1.5 py-0.5 rounded bg-black/30">{stanceSpec.weightDistribution}</span>
                {stanceSpec.rearFootAngleDeg > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-black/30">{stanceSpec.rearFootAngleDeg}°</span>
                )}
              </div>
            </div>

            <div className="rounded-xl p-3 bg-white/[0.03] border border-white/10">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] uppercase tracking-widest text-[#E63946] font-bold">
                  {ui.techniqueHeader}
                </span>
                <KoreanTerm hangul="기술" size="xs" variant="inline" />
              </div>
              <div className="text-base font-bold text-[#F5F2EB] leading-snug">
                {getStepTechniqueLabel(step, locale)}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                <KoreanTerm
                  hangul={step.techniqueKo}
                  romanization={step.techniqueRoman}
                  size="sm"
                  variant="pill"
                />
              </div>
              {secondaryLabel && (
                <div className="mt-1.5 text-[11px] text-[#6EE7B7] bg-[#22C58B]/10 border border-[#22C58B]/25 rounded-md px-2 py-0.5 inline-block">
                  + {secondaryLabel}
                </div>
              )}
              <div className="mt-2 pt-2 border-t border-white/5 flex items-center gap-2 text-[10px] font-score text-[#A9B2C3]">
                <Compass className="w-3 h-3 text-[#F0B93A]" />
                <span>
                  {ui.heading} {step.directionDeg}°
                </span>
                <span>•</span>
                <span>
                  {ui.actions}: {step.actionCount}
                </span>
              </div>
            </div>
          </div>

          {/* Kukkiwon Technical Checkpoints */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#22C58B] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t('poomsae.checkpoints')}</span>
            </div>
            <ul className="space-y-1">
              {checkpoints.map((cp, idx) => (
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

        {/* Right Column: Common Deductions + Philosophy */}
        <div className="lg:col-span-5 space-y-3.5">
          <div className="hud-card rounded-2xl p-4 border border-white/10 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#E63946] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{t('poomsae.commonErrors')}</span>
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
                  <span className="text-[#A9B2C3] leading-snug">
                    {pick({ zh: err.descZh, en: err.desc, ko: err.descKo })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="hud-card rounded-2xl p-4 border border-[#F0B93A]/20 bg-gradient-to-br from-[#F0B93A]/[0.06] to-transparent space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#F0B93A] flex items-center gap-1.5 flex-wrap">
                <BookOpen className="w-3.5 h-3.5" />
                {form.trigram ? (
                  <>
                    <span>{form.trigram.symbol}</span>
                    <KoreanTerm
                      hangul={form.trigram.hangul}
                      romanization={form.trigram.romanization}
                      size="xs"
                      variant="pill"
                    />
                    <span>
                      {locale === 'zh'
                        ? form.trigram.elementZh || form.trigram.element
                        : locale === 'ko'
                        ? form.trigram.elementKo || form.trigram.element
                        : form.trigram.element}
                    </span>
                  </>
                ) : (
                  <span>{getFormName(form, locale)}</span>
                )}
              </div>
              {onStartExecution && (
                <button
                  type="button"
                  onClick={onStartExecution}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#F0B93A] hover:brightness-110 text-[#090C12] transition-all cursor-pointer"
                >
                  {ui.performLive}
                </button>
              )}
            </div>
            <p className="text-xs text-[#F5F2EB]/85 leading-relaxed">
              {getFormPhilosophy(form, locale)}
            </p>
            {judgeFocus.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {judgeFocus.slice(0, 3).map((focus, idx) => (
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
