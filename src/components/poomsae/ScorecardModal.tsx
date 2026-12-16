import React from 'react';
import { Award, CheckCircle2, Flame, RotateCcw, Sparkles, Star, Trophy, X } from 'lucide-react';
import type { PoomsaeForm, PoomsaeScoreBreakdown } from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import { POOMSAE_UI, getFormName, getGradeLabel } from './poomsaeCopy';

export interface ScorecardModalProps {
  form: PoomsaeForm;
  breakdown: PoomsaeScoreBreakdown;
  xpEarned: number;
  isNewBest: boolean;
  maxStreak: number;
  onRetry: () => void;
  onStudyMode: () => void;
  onNextForm?: () => void;
  onClose: () => void;
}

const GRADE_STYLE: Record<PoomsaeScoreBreakdown['grade'], { ring: string; text: string; bg: string }> = {
  S: {
    ring: 'border-[#F0B93A] shadow-[0_0_32px_-4px_rgba(240,185,58,0.65)]',
    text: 'text-[#F0B93A]',
    bg: 'bg-[#F0B93A]/15',
  },
  A: {
    ring: 'border-[#22C58B] shadow-[0_0_28px_-4px_rgba(34,197,139,0.55)]',
    text: 'text-[#22C58B]',
    bg: 'bg-[#22C58B]/15',
  },
  B: {
    ring: 'border-[#1E6BFF] shadow-[0_0_26px_-4px_rgba(30,107,255,0.55)]',
    text: 'text-[#4C8DFF]',
    bg: 'bg-[#1E6BFF]/15',
  },
  C: {
    ring: 'border-amber-400/70',
    text: 'text-amber-300',
    bg: 'bg-amber-500/15',
  },
  D: {
    ring: 'border-[#E63946]/75',
    text: 'text-[#FF6B77]',
    bg: 'bg-[#E63946]/15',
  },
};

export const ScorecardModal: React.FC<ScorecardModalProps> = ({
  form,
  breakdown,
  xpEarned,
  isNewBest,
  maxStreak,
  onRetry,
  onStudyMode,
  onNextForm,
  onClose,
}) => {
  const { locale } = useI18n();
  const ui = POOMSAE_UI[locale];
  const gradeMeta = GRADE_STYLE[breakdown.grade] ?? GRADE_STYLE.B;

  const meterBar = (value: number, max: number, color: string) => {
    const pct = Math.max(0, Math.min(100, (value / max) * 100));
    return (
      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={ui.scHeader}
    >
      <div className="hud-card rounded-3xl w-full max-w-2xl border border-[#F0B93A]/35 overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
        <div className="h-1.5 w-full taegeuk-accent-bar shrink-0" />

        <div className="px-6 py-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F0B93A]">
              {ui.scHeader}
            </div>
            <h3 className="text-xl font-bold text-[#F5F2EB] flex items-center gap-2 flex-wrap mt-0.5">
              <span>{getFormName(form, locale)}</span>
              <KoreanTerm hangul={form.nameKo} size="sm" variant="pill" />
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#A9B2C3] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Hero Score + Grade + Stars */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 flex flex-col items-center justify-center rounded-2xl p-5 bg-[#0A0E17] border border-white/10 text-center">
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#A9B2C3]">
                {ui.scFinalScore}
              </div>
              <div className="font-score text-5xl font-extrabold text-[#F5F2EB] tracking-tight mt-1">
                {breakdown.total.toFixed(2)}
              </div>
              <div className="font-score text-xs text-[#A9B2C3] mt-0.5">{ui.scOutOf}</div>

              <div className="flex items-center justify-center gap-1.5 mt-3">
                {[1, 2, 3].map((idx) => (
                  <Star
                    key={idx}
                    className={`w-6 h-6 transition-transform ${
                      idx <= breakdown.stars
                        ? 'fill-[#F0B93A] text-[#F0B93A] drop-shadow-[0_0_10px_rgba(240,185,58,0.65)] scale-105'
                        : 'text-white/15'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="sm:col-span-7 space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center font-display-regal text-3xl font-extrabold shrink-0 ${gradeMeta.ring} ${gradeMeta.text} ${gradeMeta.bg}`}
                >
                  {breakdown.grade}
                </div>
                <div>
                  <div className={`text-sm font-bold ${gradeMeta.text}`}>
                    {getGradeLabel(breakdown.grade, locale)}
                  </div>
                  <div className="text-xs text-[#A9B2C3]">
                    {breakdown.passed ? ui.scPassedMsg : ui.scFailedMsg}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F0B93A]/15 border border-[#F0B93A]/40 text-[#F0B93A] text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>+{xpEarned} XP</span>
                </span>
                {isNewBest && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#22C58B]/15 border border-[#22C58B]/40 text-[#6EE7B7] text-xs font-bold">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>{ui.scNewBest}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1E6BFF]/15 border border-[#1E6BFF]/40 text-[#93C5FD] text-xs font-bold">
                  <Flame className="w-3.5 h-3.5" />
                  <span>
                    {ui.scMaxStreak}: {maxStreak}x
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Accuracy (4.00) & Presentation (6.00) Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-2xl p-4 bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#4C8DFF]">
                    {ui.accuracyLabel}
                  </span>
                  <KoreanTerm hangul="정확성" size="xs" variant="inline" />
                </div>
                <span className="font-score text-lg font-extrabold text-[#F5F2EB]">
                  {breakdown.accuracy.toFixed(2)}
                  <span className="text-xs text-[#A9B2C3] font-normal"> / 4.00</span>
                </span>
              </div>
              {meterBar(breakdown.accuracy, 4.0, '#1E6BFF')}
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-[#A9B2C3]">
                  {ui.scMinorCount}:{' '}
                  <strong className="font-score text-[#F0B93A]">{breakdown.minorCount}</strong>
                </span>
                <span className="text-[#A9B2C3]">
                  {ui.scMajorCount}:{' '}
                  <strong className="font-score text-[#E63946]">{breakdown.majorCount}</strong>
                </span>
              </div>
            </div>

            <div className="rounded-2xl p-4 bg-white/[0.03] border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#F0B93A]">
                    {ui.presentationLabel}
                  </span>
                  <KoreanTerm hangul="표현성" size="xs" variant="inline" />
                </div>
                <span className="font-score text-lg font-extrabold text-[#F5F2EB]">
                  {breakdown.presentation.subtotal.toFixed(2)}
                  <span className="text-xs text-[#A9B2C3] font-normal"> / 6.00</span>
                </span>
              </div>
              <div className="space-y-2 text-[11px]">
                <div>
                  <div className="flex justify-between text-[#A9B2C3] mb-0.5">
                    <span>{ui.scSpeedPower}</span>
                    <span className="font-score text-[#F5F2EB]">
                      {breakdown.presentation.speedPower.toFixed(2)} / 2.00
                    </span>
                  </div>
                  {meterBar(breakdown.presentation.speedPower, 2.0, '#F0B93A')}
                </div>
                <div>
                  <div className="flex justify-between text-[#A9B2C3] mb-0.5">
                    <span>{ui.scRhythmTempo}</span>
                    <span className="font-score text-[#F5F2EB]">
                      {breakdown.presentation.rhythmTempo.toFixed(2)} / 2.00
                    </span>
                  </div>
                  {meterBar(breakdown.presentation.rhythmTempo, 2.0, '#22C58B')}
                </div>
                <div>
                  <div className="flex justify-between text-[#A9B2C3] mb-0.5">
                    <span>{ui.scExpression}</span>
                    <span className="font-score text-[#F5F2EB]">
                      {breakdown.presentation.expressionEnergy.toFixed(2)} / 2.00
                    </span>
                  </div>
                  {meterBar(breakdown.presentation.expressionEnergy, 2.0, '#E63946')}
                </div>
              </div>
            </div>
          </div>

          {/* Deductions Log */}
          <div className="rounded-2xl p-4 bg-[#0A0E17] border border-white/10 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#A9B2C3] flex items-center justify-between">
              <span>
                {ui.scDeductionsLog} ({breakdown.deductions.length})
              </span>
              <span className="font-score text-[11px] text-[#F0B93A]">{ui.scRulesBadge}</span>
            </div>
            {breakdown.deductions.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-[#22C58B] py-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{ui.scZeroDeductions}</span>
              </div>
            ) : (
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {breakdown.deductions.map((ded, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 text-xs px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-score text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-[#F5F2EB] shrink-0">
                        #{ded.stepNumber}
                      </span>
                      <span className="text-[#A9B2C3] truncate">{ded.reason}</span>
                    </div>
                    <span
                      className={`font-score font-bold shrink-0 ${
                        ded.type === 'major' ? 'text-[#E63946]' : 'text-[#F0B93A]'
                      }`}
                    >
                      -{ded.amount.toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/10 bg-[#0B101A] flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onStudyMode}
            className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#F5F2EB] transition-colors cursor-pointer"
          >
            {ui.scReviewStudy}
          </button>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E6BFF] hover:brightness-110 text-white text-xs font-semibold transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{ui.scPerformAgain}</span>
          </button>
          {onNextForm && (
            <button
              type="button"
              onClick={onNextForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F0B93A] hover:brightness-110 text-[#090C12] text-xs font-bold transition-all cursor-pointer"
            >
              <Award className="w-3.5 h-3.5" />
              <span>{ui.scNextForm}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ScorecardModal;
