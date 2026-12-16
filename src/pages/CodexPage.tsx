import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Filter,
  Scale,
  Search,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import type {
  PageProps,
  PoomsaeForm,
  TechniqueCategory,
  TechniqueCodexEntry,
} from '../types/taekwondo';
import {
  PALGWAE_TRIGRAMS,
  TAEKWONDO_TENETS,
  TECHNIQUES,
  TECHNIQUE_CATEGORIES,
} from '../data/techniques';
import {
  GAMJEOM_RULES,
  KYORUGI_POINT_VALUES,
  OLYMPIC_WEIGHT_CLASSES,
  POOMSAE_DEDUCTION_GUIDE,
  REFEREE_COMMANDS,
} from '../data/kyorugiRules';
import { POOMSAE_LIST } from '../data/poomsae';
import { BELT_VISUALS, useDojangStore } from '../store/useDojangStore';
import { soundEngine } from '../audio/soundEngine';
import { TechniqueDiagram } from '../components/codex/TechniqueDiagram';
import { TechniqueDossierModal } from '../components/codex/TechniqueDossierModal';
import { PalgwaeWheel } from '../components/codex/PalgwaeWheel';
import { WtRulebookReference } from '../components/codex/WtRulebookReference';
import { TerminologyBlitz } from '../components/codex/TerminologyBlitz';

type CodexTab = 'encyclopedia' | 'philosophy' | 'rulebook' | 'blitz';
type BeltTierFilter = 'all' | 'geup' | 'dan';
type MasteryFilter = 'all' | 'mastered' | 'unmastered';

const VALID_TABS: CodexTab[] = [
  'encyclopedia',
  'philosophy',
  'rulebook',
  'blitz',
];

function resolveInitialTab(tab?: string): CodexTab {
  if (tab && VALID_TABS.includes(tab as CodexTab)) {
    return tab as CodexTab;
  }
  return 'encyclopedia';
}

export function CodexPage({
  onNavigate,
  initialTab,
  initialTechniqueId,
}: PageProps) {
  const { state, markTechniqueMastered, recordTerminologyScore } =
    useDojangStore();

  const [activeTab, setActiveTab] = useState<CodexTab>(() =>
    resolveInitialTab(initialTab)
  );
  const [selectedCategory, setSelectedCategory] = useState<
    'all' | TechniqueCategory
  >('all');
  const [beltTier, setBeltTier] = useState<BeltTierFilter>('all');
  const [masteryFilter, setMasteryFilter] = useState<MasteryFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTechnique, setSelectedTechnique] =
    useState<TechniqueCodexEntry | null>(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(resolveInitialTab(initialTab));
    }
  }, [initialTab]);

  useEffect(() => {
    if (!initialTechniqueId) return;
    const found = TECHNIQUES.find((t) => t.id === initialTechniqueId);
    if (found) {
      setActiveTab('encyclopedia');
      setSelectedTechnique(found);
    }
  }, [initialTechniqueId]);

  const masteredSet = useMemo(
    () => new Set(state.masteredTechniqueIds),
    [state.masteredTechniqueIds]
  );

  const filteredTechniques = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TECHNIQUES.filter((tech) => {
      if (selectedCategory !== 'all' && tech.category !== selectedCategory) {
        return false;
      }
      if (beltTier !== 'all') {
        const isDan = tech.beltLevel.endsWith('-dan');
        if (beltTier === 'dan' && !isDan) return false;
        if (beltTier === 'geup' && isDan) return false;
      }
      if (masteryFilter === 'mastered' && !masteredSet.has(tech.id)) {
        return false;
      }
      if (masteryFilter === 'unmastered' && masteredSet.has(tech.id)) {
        return false;
      }
      if (q) {
        const hay = [
          tech.hangul,
          tech.romanization,
          tech.english,
          tech.description,
          tech.id,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [selectedCategory, beltTier, masteryFilter, searchQuery, masteredSet]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: TECHNIQUES.length };
    TECHNIQUES.forEach((t) => {
      counts[t.category] = (counts[t.category] ?? 0) + 1;
    });
    return counts;
  }, []);

  // Find Poomsae forms featuring the selected technique (explicit metadata + step match)
  const featuredFormsForSelected = useMemo<PoomsaeForm[]>(() => {
    if (!selectedTechnique) return [];
    const matchedIds = new Set<string>(selectedTechnique.featuredInPoomsae ?? []);
    POOMSAE_LIST.forEach((form) => {
      if (matchedIds.has(form.id)) return;
      const appears = form.steps.some(
        (step) =>
          step.stanceId === selectedTechnique.id ||
          step.techniqueId === selectedTechnique.id ||
          step.secondaryTechniqueId === selectedTechnique.id
      );
      if (appears) matchedIds.add(form.id);
    });
    return POOMSAE_LIST.filter((f) => matchedIds.has(f.id));
  }, [selectedTechnique]);

  const masteryPct =
    TECHNIQUES.length > 0
      ? Math.round((state.masteredTechniqueIds.length / TECHNIQUES.length) * 100)
      : 0;

  const tabs: {
    id: CodexTab;
    label: string;
    ko: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'encyclopedia',
      label: 'Technique Encyclopedia',
      ko: '기술 도감',
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      id: 'philosophy',
      label: 'Palgwae & Tenets',
      ko: '팔괘 철학',
      icon: <Compass className="h-4 w-4" />,
    },
    {
      id: 'rulebook',
      label: 'WT Rulebook',
      ko: '경기 규정',
      icon: <Scale className="h-4 w-4" />,
    },
    {
      id: 'blitz',
      label: 'Terminology Blitz',
      ko: '용어 블리츠',
      icon: <Zap className="h-4 w-4" />,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* HERO HEADER BANNER */}
      <header className="hud-card korean-lattice relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1" />

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-chung/40 bg-chung/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-chung-bright">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Kukkiwon Technical Reference &amp; Korean Academy</span>
            </div>
            <h1 className="mt-2 font-display-regal text-3xl font-black tracking-tight text-hanji sm:text-4xl">
              Kukkiwon Technique Codex
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-hanji-muted">
              Explore biomechanical blueprints across all stances, blocks, strikes, and kicks, meditate on the{' '}
              <span className="font-korean text-gold">태극 팔괘</span> Trigrams, review official World Taekwondo rules, and test your Korean reflexes.
            </p>
          </div>

          {/* Mastery & Blitz KPI Strip */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-[180px] rounded-xl border border-white/10 bg-dojang-deep/90 px-4 py-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="uppercase tracking-wider text-hanji-muted">
                  Codex Mastery
                </span>
                <span className="font-score font-bold text-jade">
                  {state.masteredTechniqueIds.length}/{TECHNIQUES.length}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-chung via-gold to-jade transition-all duration-500"
                  style={{ width: `${masteryPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-gold/25 bg-gold/[0.07] px-4 py-3">
              <p className="text-[11px] uppercase tracking-wider text-gold">
                Blitz Record
              </p>
              <p className="mt-0.5 font-score text-xl font-black text-gold-bright">
                {state.terminologyBestScore.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <nav
          className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-5"
          aria-label="Codex sections"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveTab(tab.id);
                }}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                  active
                    ? 'border-gold bg-gold/15 text-gold-bright shadow-[0_0_20px_-8px_rgba(240,185,58,0.55)]'
                    : 'border-white/10 bg-dojang-deep/75 text-hanji-muted hover:border-white/25 hover:text-hanji'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span className="hidden font-korean text-[11px] opacity-75 md:inline">
                  {tab.ko}
                </span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* TAB 1: VISUAL TECHNIQUE ENCYCLOPEDIA */}
      {activeTab === 'encyclopedia' && (
        <section className="space-y-5">
          {/* Search & Multi-Axis Filter Toolbar */}
          <div className="hud-card rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* Search Box */}
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-hanji-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Hangul (앞굽이), Romanization (Dollyeo-chagi), or English (Block)…"
                  className="w-full rounded-xl border border-white/10 bg-dojang-deep py-2.5 pl-10 pr-4 text-sm text-hanji placeholder:text-hanji-muted/70 focus:border-gold/50 focus:outline-none"
                  aria-label="Search Kukkiwon techniques"
                />
              </div>

              {/* Belt Tier & Mastery Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-xl border border-white/10 bg-dojang-deep p-1 text-xs">
                  {(
                    [
                      { id: 'all', label: 'All Belts' },
                      { id: 'geup', label: 'Geup' },
                      { id: 'dan', label: 'Dan' },
                    ] as const
                  ).map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setBeltTier(tier.id);
                      }}
                      className={`rounded-lg px-2.5 py-1 font-bold transition ${
                        beltTier === tier.id
                          ? 'bg-chung text-white'
                          : 'text-hanji-muted hover:text-hanji'
                      }`}
                    >
                      {tier.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center rounded-xl border border-white/10 bg-dojang-deep p-1 text-xs">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'unmastered', label: 'To Learn' },
                      { id: 'mastered', label: 'Mastered' },
                    ] as const
                  ).map((mf) => (
                    <button
                      key={mf.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setMasteryFilter(mf.id);
                      }}
                      className={`rounded-lg px-2.5 py-1 font-bold transition ${
                        masteryFilter === mf.id
                          ? 'bg-jade/20 text-jade'
                          : 'text-hanji-muted hover:text-hanji'
                      }`}
                    >
                      {mf.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Category Filter Chips */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-hanji-muted">
                <Filter className="h-3.5 w-3.5" />
                Category:
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setSelectedCategory('all');
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  selectedCategory === 'all'
                    ? 'border-gold bg-gold/15 text-gold-bright'
                    : 'border-white/10 bg-dojang-deep text-hanji-muted hover:text-hanji'
                }`}
              >
                All ({categoryCounts.all ?? 0})
              </button>

              {TECHNIQUE_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setSelectedCategory(cat.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-gold bg-gold/15 text-gold-bright'
                        : 'border-white/10 bg-dojang-deep text-hanji-muted hover:border-white/25 hover:text-hanji'
                    }`}
                  >
                    <span className="font-korean">{cat.hangul}</span>
                    <span>
                      {cat.romanization} / {cat.english}
                    </span>
                    <span className="font-score opacity-70">
                      ({categoryCounts[cat.id] ?? 0})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Results Count */}
          <div className="flex items-center justify-between px-1 text-xs text-hanji-muted">
            <span>
              Showing <strong className="text-hanji">{filteredTechniques.length}</strong>{' '}
              Kukkiwon techniques
            </span>
            {(searchQuery || selectedCategory !== 'all' || beltTier !== 'all' || masteryFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setBeltTier('all');
                  setMasteryFilter('all');
                }}
                className="font-semibold text-gold hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* AAA Technique Blueprint Cards Grid */}
          {filteredTechniques.length === 0 ? (
            <div className="hud-card rounded-2xl p-10 text-center">
              <p className="font-display-regal text-lg font-bold text-hanji">
                No Matching Techniques Found
              </p>
              <p className="mt-1 text-xs text-hanji-muted">
                Try clearing filters or searching by Hangul, Romanization, or English keyword.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTechniques.map((tech) => {
                const isMastered = masteredSet.has(tech.id);
                const belt =
                  BELT_VISUALS[tech.beltLevel] ?? BELT_VISUALS['10-geup'];

                return (
                  <article
                    key={tech.id}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setSelectedTechnique(tech);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        soundEngine.playUiClick();
                        setSelectedTechnique(tech);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    className={`hud-card hud-card-hover group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-gold/60 ${
                      isMastered ? 'border-jade/35' : ''
                    }`}
                  >
                    {/* Blueprint SVG */}
                    <div className="relative">
                      <TechniqueDiagram
                        id={tech.id}
                        category={tech.category}
                        targetZone={tech.targetZone}
                        romanization={tech.romanization}
                        kyorugiPoints={tech.kyorugiPoints}
                        size="card"
                      />
                      {isMastered && (
                        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-jade/50 bg-[#090C12]/85 px-2 py-0.5 text-[10px] font-bold text-jade backdrop-blur">
                          <CheckCircle2 className="h-3 w-3" />
                          Mastered
                        </span>
                      )}
                    </div>

                    {/* Text Body */}
                    <div className="mt-3.5 flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-korean text-lg font-bold text-hanji transition group-hover:text-gold-bright">
                              {tech.hangul}
                            </h3>
                            <p className="font-display-regal text-xs font-semibold text-gold">
                              {tech.romanization}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              soundEngine.unlockAudio();
                              const spoken = soundEngine.speakKorean(tech.hangul);
                              if (!spoken) soundEngine.playUiClick();
                            }}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-hanji-muted transition hover:border-chung/50 hover:bg-chung/15 hover:text-chung-bright"
                            aria-label={`Pronounce ${tech.romanization}`}
                            title="Pronounce Korean"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                        </div>

                        <p className="mt-1 text-sm font-bold text-hanji">
                          {tech.english}
                        </p>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-hanji-muted">
                          {tech.description}
                        </p>
                      </div>

                      {/* Card Footer */}
                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-5 rounded-sm border border-white/25"
                            style={{ backgroundColor: belt.primaryColor }}
                          />
                          <span className="text-[11px] font-medium text-hanji-muted">
                            {belt.shortName}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-chung-bright group-hover:text-gold-bright">
                          Open Dossier →
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: TAEGEUK PALGWAE WHEEL & 5 TENETS */}
      {activeTab === 'philosophy' && (
        <PalgwaeWheel
          trigrams={PALGWAE_TRIGRAMS}
          tenets={TAEKWONDO_TENETS}
          poomsaeRecords={state.poomsaeRecords}
          onTrainPoomsae={(formId) => onNavigate('poomsae', { formId })}
        />
      )}

      {/* TAB 3: OFFICIAL WT RULEBOOK QUICK-REFERENCE */}
      {activeTab === 'rulebook' && (
        <WtRulebookReference
          pointValues={KYORUGI_POINT_VALUES}
          gamJeomRules={GAMJEOM_RULES}
          weightClasses={OLYMPIC_WEIGHT_CLASSES}
          refereeCommands={REFEREE_COMMANDS}
          poomsaeDeductionGuide={POOMSAE_DEDUCTION_GUIDE}
          onNavigate={onNavigate}
        />
      )}

      {/* TAB 4: TERMINOLOGY BLITZ 60s MINI-GAME */}
      {activeTab === 'blitz' && (
        <TerminologyBlitz
          techniques={TECHNIQUES}
          refereeCommands={REFEREE_COMMANDS}
          bestScore={state.terminologyBestScore}
          onComplete={(score, xpEarned) =>
            recordTerminologyScore(score, xpEarned)
          }
        />
      )}

      {/* MASTER TECHNICAL DOSSIER MODAL */}
      <TechniqueDossierModal
        technique={selectedTechnique}
        featuredForms={featuredFormsForSelected}
        isMastered={
          selectedTechnique ? masteredSet.has(selectedTechnique.id) : false
        }
        onMarkMastered={markTechniqueMastered}
        onClose={() => setSelectedTechnique(null)}
        onTrainPoomsae={(formId) => onNavigate('poomsae', { formId })}
      />
    </div>
  );
}

export default CodexPage;
