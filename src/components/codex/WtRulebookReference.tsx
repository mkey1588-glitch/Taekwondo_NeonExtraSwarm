import React, { useState } from 'react';
import {
  AlertOctagon,
  Award,
  CheckCircle2,
  Gavel,
  Scale,
  Shield,
  Swords,
  Trophy,
  Video,
  Volume2,
  Zap,
} from 'lucide-react';
import type {
  GamJeomRule,
  KyorugiPointRule,
  OlympicWeightClass,
  PageProps,
  PoomsaeDeductionGuideItem,
  RefereeCommand,
} from '../../types/taekwondo';
import { soundEngine } from '../../audio/soundEngine';

export interface WtRulebookReferenceProps {
  pointValues: KyorugiPointRule[];
  gamJeomRules: GamJeomRule[];
  weightClasses: OlympicWeightClass[];
  refereeCommands: RefereeCommand[];
  poomsaeDeductionGuide: PoomsaeDeductionGuideItem[];
  onNavigate: PageProps['onNavigate'];
}

const TIEBREAKER_STEPS = [
  {
    rank: '01',
    title: 'Most Points from Turning / Spinning Kicks',
    desc: 'Total points accumulated via 4-pt turning body kicks and 5-pt turning head kicks in the tied round.',
  },
  {
    rank: '02',
    title: 'Highest-Value Technique Cascade (5 > 4 > 3 > 2 > 1)',
    desc: 'Compare count of 5-pt techniques first; if equal, compare 4-pt, then 3-pt, then 2-pt, then 1-pt punches.',
  },
  {
    rank: '03',
    title: 'Most PSS Protector Electronic Hits',
    desc: 'Highest number of registered Protector & Scoring System (Daedo / KP&P) valid impact hits.',
  },
  {
    rank: '04',
    title: 'Fewer Gam-jeom / Superiority (Woo-se-girok)',
    desc: 'Athlete with fewer Gam-jeom penalties (or referee technical superiority decision if still completely level).',
  },
];

export const WtRulebookReference: React.FC<WtRulebookReferenceProps> = ({
  pointValues,
  gamJeomRules,
  weightClasses,
  refereeCommands,
  poomsaeDeductionGuide,
  onNavigate,
}) => {
  const [division, setDivision] = useState<'men' | 'women'>('men');
  const [activePssPreview, setActivePssPreview] = useState<string | null>(null);

  const filteredWeights = weightClasses.filter((w) => w.division === division);
  const accuracyGuides = poomsaeDeductionGuide.filter(
    (g) => g.category === 'accuracy'
  );
  const presentationGuides = poomsaeDeductionGuide.filter(
    (g) => g.category === 'presentation'
  );

  const handlePssDemo = (rule: KyorugiPointRule) => {
    soundEngine.unlockAudio();
    soundEngine.playPssScore(rule.points);
    setActivePssPreview(rule.id);
    window.setTimeout(() => setActivePssPreview(null), 650);
  };

  return (
    <div className="space-y-8">
      {/* SECTION 1: WT Kyorugi Scoring Matrix (1-5 pts) */}
      <section className="hud-card rounded-2xl p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-chung-bright">
              <Swords className="h-4 w-4" />
              <span>World Taekwondo Olympic Kyorugi Rules</span>
            </div>
            <h3 className="mt-1 font-display-regal text-2xl font-bold text-hanji">
              Official PSS Scoring Matrix (1–5 Points)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playWhistle('short');
              onNavigate('kyorugi');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-chung/40 bg-chung/15 px-4 py-2 text-xs font-bold text-chung-bright transition hover:bg-chung/25"
          >
            <Zap className="h-3.5 w-3.5" />
            Test in Kyorugi Octagon
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pointValues.map((rule) => {
            const isHead = rule.target === 'head';
            const isHighlighted = activePssPreview === rule.id;
            return (
              <button
                key={rule.id}
                type="button"
                onClick={() => handlePssDemo(rule)}
                className={`group relative overflow-hidden rounded-xl border p-4 text-left transition ${
                  isHighlighted
                    ? 'scale-[1.01] border-gold bg-gold/15 shadow-[0_0_24px_rgba(240,185,58,0.3)]'
                    : 'border-white/10 bg-dojang-deep/85 hover:border-gold/40 hover:bg-dojang-elevated/80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border font-score ${
                      rule.points >= 4
                        ? 'border-gold/50 bg-gold/15 text-gold-bright'
                        : isHead
                          ? 'border-hong/50 bg-hong/15 text-hong-bright'
                          : 'border-chung/50 bg-chung/15 text-chung-bright'
                    }`}
                  >
                    <span className="text-xl font-black leading-none">
                      +{rule.points}
                    </span>
                    <span className="text-[9px] uppercase tracking-wider">
                      PTS
                    </span>
                  </div>

                  <div className="flex flex-wrap justify-end gap-1.5">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                        isHead
                          ? 'border-hong/40 bg-hong/15 text-hong-bright'
                          : 'border-chung/40 bg-chung/15 text-chung-bright'
                      }`}
                    >
                      {rule.target}
                    </span>
                    {rule.isTurning && (
                      <span className="rounded-full border border-gold/40 bg-gold/15 px-2 py-0.5 text-[10px] font-bold uppercase text-gold-bright">
                        Turning +2
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <h4 className="text-sm font-bold text-hanji">
                    {rule.nameEn}
                  </h4>
                  <p className="font-korean text-xs text-gold">
                    {rule.nameKo}{' '}
                    <span className="font-sans text-hanji-muted">
                      ({rule.nameRoman})
                    </span>
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-hanji-muted">
                    {rule.description}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px]">
                  <span className="font-score text-hanji-muted">
                    PSS Threshold: <strong className="text-hanji">{rule.pssThreshold}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-gold/90 group-hover:text-gold-bright">
                    <Volume2 className="h-3.5 w-3.5" />
                    PSS Chime
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Best-of-3, PTG, Gam-jeom Limit & IVR Mechanics */}
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-chung/25 bg-chung/[0.06] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-chung-bright">
              <Trophy className="h-4 w-4" />
              Best-of-3 Rounds
            </div>
            <p className="mt-1.5 font-score text-lg font-bold text-hanji">
              2:00 × 3 Rounds
            </p>
            <p className="mt-1 text-xs text-hanji-muted">
              1:00 rest between rounds. Score resets to 0–0 each round; first fighter to win 2 rounds wins the bout.
            </p>
          </div>

          <div className="rounded-xl border border-gold/25 bg-gold/[0.06] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-bright">
              <Zap className="h-4 w-4" />
              Point Gap (PTG)
            </div>
            <p className="mt-1.5 font-score text-lg font-bold text-hanji">
              12-Point Lead
            </p>
            <p className="mt-1 text-xs text-hanji-muted">
              A 12-point differential at any point immediately awards that round by Point Gap (PTG).
            </p>
          </div>

          <div className="rounded-xl border border-hong/25 bg-hong/[0.06] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-hong-bright">
              <AlertOctagon className="h-4 w-4" />
              Gam-jeom Limit (PUN)
            </div>
            <p className="mt-1.5 font-score text-lg font-bold text-hanji">
              5 Penalties = Loss
            </p>
            <p className="mt-1 text-xs text-hanji-muted">
              Every Gam-jeom awards +1 point to the opponent. Accumulating 5 Gam-jeom forfeits the current round immediately.
            </p>
          </div>

          <div className="rounded-xl border border-jade/25 bg-jade/[0.06] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-jade">
              <Video className="h-4 w-4" />
              IVR Replay Quota
            </div>
            <p className="mt-1.5 font-score text-lg font-bold text-hanji">
              1 Card / Match
            </p>
            <p className="mt-1 text-xs text-hanji-muted">
              Successful coach appeal overturns the call and retains the IVR quota card; rejected appeal forfeits the card.
            </p>
          </div>
        </div>

        {/* Round Tiebreaker Hierarchy */}
        <div className="mt-6 rounded-xl border border-white/10 bg-dojang-deep/85 p-5">
          <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-gold">
            <Scale className="h-4 w-4" />
            Official WT Tied-Round Resolution Hierarchy
          </h4>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {TIEBREAKER_STEPS.map((step) => (
              <div
                key={step.rank}
                className="rounded-lg border border-white/10 bg-white/[0.02] p-3.5"
              >
                <span className="font-score text-xs font-black text-gold">
                  STEP {step.rank}
                </span>
                <p className="mt-1 text-sm font-bold text-hanji">
                  {step.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-hanji-muted">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2: Gam-jeom Penalties & Olympic Weight Classes */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Gam-jeom Penalty Code */}
        <section className="hud-card rounded-2xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-hong-bright">
                Prohibited Acts · 감점
              </p>
              <h3 className="font-display-regal text-xl font-bold text-hanji">
                Gam-jeom Penalty Atlas (+1pt Opponent)
              </h3>
            </div>
            <span className="rounded-full border border-hong/40 bg-hong/15 px-2.5 py-1 font-score text-[11px] font-bold text-hong-bright">
              {gamJeomRules.length} Infractions
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {gamJeomRules.map((gj) => (
              <div
                key={gj.id}
                className="rounded-xl border border-white/10 bg-dojang-deep/80 p-3.5 transition hover:border-hong/35"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-hanji">
                      {gj.nameEn}
                    </h4>
                    <p className="font-korean text-xs text-hong-bright">
                      {gj.nameKo}
                    </p>
                  </div>
                  <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 font-score text-[10px] text-hanji-muted">
                    {gj.wtArticle}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-hanji-muted">
                  {gj.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Olympic Weight Classes */}
        <section className="hud-card rounded-2xl p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">
                Olympic Divisions
              </p>
              <h3 className="font-display-regal text-xl font-bold text-hanji">
                8 Weight Classes &amp; PSS Levels
              </h3>
            </div>
            <div className="inline-flex rounded-lg border border-white/10 bg-dojang-deep p-1">
              {(['men', 'women'] as const).map((div) => (
                <button
                  key={div}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setDivision(div);
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-bold capitalize transition ${
                    division === div
                      ? 'bg-chung text-white'
                      : 'text-hanji-muted hover:text-hanji'
                  }`}
                >
                  {div}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredWeights.map((wc) => (
              <div
                key={wc.id}
                className="rounded-xl border border-white/10 bg-dojang-deep/85 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-score text-base font-extrabold text-hanji">
                    {wc.label}
                  </span>
                  <div className="flex items-center gap-2 font-score text-[11px]">
                    <span className="rounded-md border border-chung/40 bg-chung/15 px-2 py-0.5 text-chung-bright">
                      Hogu {wc.pssHoguThreshold}
                    </span>
                    <span className="rounded-md border border-hong/40 bg-hong/15 px-2 py-0.5 text-hong-bright">
                      Head {wc.pssHeadThreshold}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-hanji-muted">
                  {wc.archetypeNote}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* SECTION 3: WT Recognized Poomsae 10.00-Point Scoring System */}
      <section className="hud-card rounded-2xl p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-gold">
              <Award className="h-4 w-4" />
              <span>WT Recognized Poomsae Competition Scoring</span>
            </div>
            <h3 className="mt-1 font-display-regal text-2xl font-bold text-hanji">
              Official 10.00-Point Judge Evaluation Rubric
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClapper();
              onNavigate('poomsae');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-gold/40 bg-gold/15 px-4 py-2 text-xs font-bold text-gold-bright transition hover:bg-gold/25"
          >
            <Shield className="h-3.5 w-3.5" />
            Open Poomsae Arena
          </button>
        </div>

        {/* Visual 4.00 / 6.00 Split Meter */}
        <div className="mb-6 rounded-xl border border-white/10 bg-dojang-deep/90 p-5">
          <div className="mb-2 flex items-center justify-between font-score text-sm font-bold">
            <span className="text-chung-bright">
              ACCURACY · 정확성 (4.00 PTS — 40%)
            </span>
            <span className="text-gold-bright">
              PRESENTATION · 표현성 (6.00 PTS — 60%)
            </span>
          </div>
          <div className="flex h-4 overflow-hidden rounded-full bg-white/5">
            <div
              className="flex items-center justify-center bg-gradient-to-r from-chung to-chung-bright font-score text-[10px] font-bold text-white"
              style={{ width: '40%' }}
            >
              4.00
            </div>
            <div
              className="flex items-center justify-center border-l border-obsidian/60 bg-gradient-to-r from-[#D99B1F] to-gold font-score text-[10px] font-bold text-obsidian"
              style={{ width: '20%' }}
            >
              2.00 Speed
            </div>
            <div
              className="flex items-center justify-center border-l border-obsidian/60 bg-gradient-to-r from-gold to-gold-bright font-score text-[10px] font-bold text-obsidian"
              style={{ width: '20%' }}
            >
              2.00 Rhythm
            </div>
            <div
              className="flex items-center justify-center border-l border-obsidian/60 bg-gradient-to-r from-hong to-hong-bright font-score text-[10px] font-bold text-white"
              style={{ width: '20%' }}
            >
              2.00 Energy
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Accuracy Deductions */}
          <div className="space-y-3">
            <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-chung-bright">
              <Gavel className="h-4 w-4" />
              Accuracy Deductions (Starts at 4.00, floor 0.00)
            </h4>
            {accuracyGuides.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/10 bg-dojang-deep/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-hanji">
                    {item.title}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-score text-xs font-bold ${
                      item.severity === 'major'
                        ? 'bg-hong/20 text-hong-bright'
                        : 'bg-gold/20 text-gold-bright'
                    }`}
                  >
                    {item.points}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-hanji-muted">
                  {item.description}
                </p>
                <ul className="mt-2.5 space-y-1">
                  {item.examples.map((ex, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs text-hanji/85"
                    >
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-chung-bright" />
                      <span>{ex}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Presentation Criteria */}
          <div className="space-y-3">
            <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-bright">
              <CheckCircle2 className="h-4 w-4" />
              Presentation Pillars (Total 6.00)
            </h4>
            {presentationGuides.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/10 bg-dojang-deep/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-hanji">
                    {item.title}
                  </span>
                  <span className="rounded-full bg-gold/20 px-2.5 py-0.5 font-score text-xs font-bold text-gold-bright">
                    {item.points}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-hanji-muted">
                  {item.description}
                </p>
                <ul className="mt-2.5 space-y-1">
                  {item.examples.map((ex, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs text-hanji/85"
                    >
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-gold" />
                      <span>{ex}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: Official Korean Referee Commands Audio Board */}
      <section className="hud-card rounded-2xl p-6 sm:p-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
              Center Referee Commands · 심판 구령
            </p>
            <h3 className="mt-1 font-display-regal text-xl font-bold text-hanji">
              Interactive Korean Competition Commands
            </h3>
          </div>
          <span className="text-xs text-hanji-muted">
            Click any command to hear Korean pronunciation
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {refereeCommands.map((cmd) => (
            <button
              key={cmd.id}
              type="button"
              onClick={() => {
                soundEngine.unlockAudio();
                const spoken = soundEngine.speakKorean(cmd.hangul);
                if (!spoken) soundEngine.playWhistle('short');
              }}
              className="group rounded-xl border border-white/10 bg-dojang-deep/80 p-4 text-left transition hover:border-jade/45 hover:bg-dojang-elevated/80"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-korean text-lg font-bold text-hanji">
                    {cmd.hangul}
                  </span>
                  <span className="ml-2 font-display-regal text-sm font-semibold text-gold">
                    {cmd.romanization}
                  </span>
                </div>
                <Volume2 className="h-4 w-4 shrink-0 text-hanji-muted transition group-hover:text-jade" />
              </div>
              <p className="mt-1 text-sm font-semibold text-jade">
                {cmd.english}
              </p>
              <p className="mt-1 text-xs text-hanji-muted">{cmd.context}</p>
              <p className="mt-2 border-t border-white/5 pt-2 text-[11px] text-chung-bright/90">
                Signal: {cmd.handSignal}
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

export default WtRulebookReference;
