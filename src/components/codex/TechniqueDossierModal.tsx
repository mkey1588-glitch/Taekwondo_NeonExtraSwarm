import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Compass,
  Play,
  ShieldCheck,
  Sparkles,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import type {
  PoomsaeForm,
  TechniqueCodexEntry,
} from '../../types/taekwondo';
import { BELT_VISUALS } from '../../store/useDojangStore';
import { soundEngine } from '../../audio/soundEngine';
import { TechniqueDiagram } from './TechniqueDiagram';
import { BeltVisual } from '../simsa/BeltVisual';

export interface TechniqueDossierModalProps {
  technique: TechniqueCodexEntry | null;
  featuredForms: PoomsaeForm[];
  isMastered: boolean;
  onMarkMastered: (id: string) => { alreadyMastered: boolean; xpEarned: number };
  onClose: () => void;
  onTrainPoomsae: (formId: string) => void;
}

const CATEGORY_LABELS: Record<TechniqueCodexEntry['category'], { ko: string; en: string; color: string }> = {
  seogi: { ko: '서기', en: 'Stance', color: '#22C58B' },
  makgi: { ko: '막기', en: 'Block', color: '#1E6BFF' },
  jireugi: { ko: '지르기', en: 'Punch', color: '#F0B93A' },
  chigi: { ko: '치기', en: 'Strike', color: '#FF7B54' },
  chagi: { ko: '차기', en: 'Kick', color: '#E63946' },
};

export const TechniqueDossierModal: React.FC<TechniqueDossierModalProps> = ({
  technique,
  featuredForms,
  isMastered,
  onMarkMastered,
  onClose,
  onTrainPoomsae,
}) => {
  const [speaking, setSpeaking] = useState(false);
  const [justAwardedXp, setJustAwardedXp] = useState<number | null>(null);

  useEffect(() => {
    setJustAwardedXp(null);
    setSpeaking(false);
  }, [technique?.id]);

  useEffect(() => {
    if (!technique) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [technique, onClose]);

  if (!technique) return null;

  const cat = CATEGORY_LABELS[technique.category];
  const belt = BELT_VISUALS[technique.beltLevel] ?? BELT_VISUALS['10-geup'];

  const handleSpeak = () => {
    soundEngine.unlockAudio();
    setSpeaking(true);
    const spoken = soundEngine.speakKorean(technique.hangul);
    if (!spoken) {
      soundEngine.playClapper();
    }
    window.setTimeout(() => setSpeaking(false), 1100);
  };

  const handleMaster = () => {
    soundEngine.unlockAudio();
    const res = onMarkMastered(technique.id);
    if (!res.alreadyMastered) {
      soundEngine.playSuccess();
      setJustAwardedXp(res.xpEarned);
    } else {
      soundEngine.playUiClick();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="technique-dossier-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hud-card relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-gold/30 p-6 sm:p-8">
        {/* Top Taegeuk accent strip */}
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1 rounded-t-2xl" />

        {/* Close Button */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onClose();
          }}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-hanji-muted transition hover:border-gold/40 hover:text-hanji"
          aria-label="Close technical dossier"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header Row */}
        <div className="mb-6 flex flex-col gap-4 pr-10 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider"
                style={{
                  borderColor: `${cat.color}55`,
                  backgroundColor: `${cat.color}18`,
                  color: cat.color,
                }}
              >
                <span className="font-korean">{cat.ko}</span>
                <span>· {cat.en}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-hanji-muted">
                Zone: <strong className="uppercase text-hanji">{technique.targetZone}</strong>
              </span>
              {technique.kyorugiPoints && (
                <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/15 px-2.5 py-0.5 font-score text-xs font-bold text-gold-bright">
                  <Zap className="h-3.5 w-3.5" />
                  WT Kyorugi +{technique.kyorugiPoints} PT
                </span>
              )}
              {isMastered && (
                <span className="inline-flex items-center gap-1 rounded-full border border-jade/40 bg-jade/15 px-2.5 py-0.5 text-xs font-semibold text-jade">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mastered
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <h2
                id="technique-dossier-title"
                className="font-korean text-3xl font-bold tracking-tight text-hanji sm:text-4xl"
              >
                {technique.hangul}
              </h2>
              <span className="font-display-regal text-lg font-semibold text-gold">
                {technique.romanization}
              </span>
            </div>
            <p className="mt-1 text-base font-medium text-hanji-muted">
              {technique.english}
            </p>
          </div>

          {/* Audio Pronunciation & Belt Requirement */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSpeak}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                speaking
                  ? 'border-gold bg-gold/20 text-gold-bright shadow-[0_0_20px_rgba(240,185,58,0.35)]'
                  : 'border-chung/40 bg-chung/15 text-chung-bright hover:border-chung hover:bg-chung/25'
              }`}
            >
              <Volume2 className={`h-4 w-4 ${speaking ? 'animate-pulse' : ''}`} />
              <span>{speaking ? 'Speaking…' : 'Pronounce (KR)'}</span>
            </button>
          </div>
        </div>

        {/* Main 2-Column Content */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Blueprint + Belt + Mastery Action */}
          <div className="space-y-4 lg:col-span-5">
            <TechniqueDiagram
              id={technique.id}
              category={technique.category}
              targetZone={technique.targetZone}
              romanization={technique.romanization}
              kyorugiPoints={technique.kyorugiPoints}
              size="dossier"
            />

            {/* Belt Curriculum Card */}
            <div className="rounded-xl border border-white/10 bg-dojang-deep/80 p-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="uppercase tracking-wider text-hanji-muted">
                  Curriculum Rank
                </span>
                <span className="font-korean font-semibold text-hanji">
                  {belt.koreanName} · {belt.shortName}
                </span>
              </div>
              <BeltVisual belt={belt} variant="bar" className="w-full" />
              <p className="mt-3 text-xs leading-relaxed text-hanji-muted">
                {technique.description}
              </p>
            </div>

            {/* Mastery Action CTA */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              {isMastered ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-jade/15 text-jade">
                      <Award className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-jade">
                        Technique Mastered
                      </p>
                      <p className="text-xs text-hanji-muted">
                        {justAwardedXp
                          ? `+${justAwardedXp} XP awarded to your Dojang profile!`
                          : 'Recorded in your Kukkiwon Technical Log'}
                      </p>
                    </div>
                  </div>
                  <CheckCircle2 className="h-6 w-6 text-jade" />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleMaster}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E5A728] px-4 py-3 text-sm font-bold text-obsidian shadow-[0_10px_24px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110 active:scale-[0.99]"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Mark Technique Mastered (+25 XP)</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Biomechanics Checklist + Common Judge Deductions + Poomsae Links */}
          <div className="space-y-4 lg:col-span-7">
            {/* Kukkiwon Biomechanics Checklist */}
            <div className="rounded-xl border border-chung/25 bg-dojang-deep/70 p-5">
              <div className="mb-3 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-chung-bright" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-hanji">
                  Kukkiwon Biomechanics Checklist
                </h3>
              </div>
              <ul className="space-y-2.5">
                {technique.biomechanics.map((cue, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-sm text-hanji/90"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-chung/20 font-score text-[11px] font-bold text-chung-bright">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{cue}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Common Judge Deductions */}
            <div className="rounded-xl border border-hong/25 bg-hong/[0.04] p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-hong-bright" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-hanji">
                    Common WT Judge Deductions to Avoid
                  </h3>
                </div>
                <span className="font-score text-[11px] text-hong-bright">
                  -0.1 / -0.3 ACC
                </span>
              </div>
              <ul className="space-y-2">
                {technique.commonErrors.map((err, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-hanji/85"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-hong-bright" />
                    <span className="leading-relaxed">{err}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Featured in Poomsae */}
            <div className="rounded-xl border border-gold/20 bg-dojang-deep/70 p-5">
              <div className="mb-3 flex items-center gap-2">
                <Compass className="h-4 w-4 text-gold" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-hanji">
                  Practice in Official Kukkiwon Poomsae
                </h3>
              </div>
              {featuredForms.length > 0 ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {featuredForms.slice(0, 4).map((form) => (
                    <button
                      key={form.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClapper();
                        onClose();
                        onTrainPoomsae(form.id);
                      }}
                      className="group flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-left transition hover:border-gold/45 hover:bg-gold/10"
                    >
                      <div>
                        <p className="text-sm font-semibold text-hanji group-hover:text-gold-bright">
                          {form.nameEn}
                        </p>
                        <p className="font-korean text-xs text-hanji-muted">
                          {form.nameKo} · {form.movementCount} moves
                        </p>
                      </div>
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gold/15 text-gold transition group-hover:bg-gold group-hover:text-obsidian">
                        <Play className="h-3.5 w-3.5 fill-current" />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3.5 py-2.5">
                  <p className="text-xs text-hanji-muted">
                    Foundational Kukkiwon curriculum technique applied across all Geup &amp; Dan training.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClapper();
                      onClose();
                      onTrainPoomsae('taegeuk-1');
                    }}
                    className="shrink-0 rounded-lg border border-gold/40 bg-gold/15 px-3 py-1.5 text-xs font-semibold text-gold-bright hover:bg-gold/25"
                  >
                    Open Poomsae Arena
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TechniqueDossierModal;
