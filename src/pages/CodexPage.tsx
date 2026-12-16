import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Filter,
  Scale,
  Search,
  Sparkles,
  Swords,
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
  BLOCK_MOVES,
  COMBO_CATALOG,
  FEINT_MOVES,
  FOOTWORK_MOVES,
} from '../data/combatCurriculum';
import {
  GAMJEOM_RULES,
  KYORUGI_POINT_VALUES,
  OLYMPIC_WEIGHT_CLASSES,
  POOMSAE_DEDUCTION_GUIDE,
  REFEREE_COMMANDS,
} from '../data/kyorugiRules';
import { POOMSAE_LIST } from '../data/poomsae';
import { BELT_VISUALS, useDojangStore } from '../store/useDojangStore';
import { useI18n } from '../i18n';
import { soundEngine } from '../audio/soundEngine';
import { KoreanTerm } from '../components/common/KoreanTerm';
import { BeltVisual } from '../components/simsa/BeltVisual';
import { TechniqueDiagram } from '../components/codex/TechniqueDiagram';
import { TechniqueDossierModal } from '../components/codex/TechniqueDossierModal';
import { CombatCodexPanel } from '../components/codex/CombatCodexPanel';
import { PalgwaeWheel } from '../components/codex/PalgwaeWheel';
import { WtRulebookReference } from '../components/codex/WtRulebookReference';
import { TerminologyBlitz } from '../components/codex/TerminologyBlitz';

type CodexTab = 'encyclopedia' | 'combat' | 'philosophy' | 'rulebook' | 'blitz';
type BeltTierFilter = 'all' | 'geup' | 'dan';
type MasteryFilter = 'all' | 'mastered' | 'unmastered';

const VALID_TABS: CodexTab[] = [
  'encyclopedia',
  'combat',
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
  const { locale, pick, t } = useI18n();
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
    const found = TECHNIQUES.find((item) => item.id === initialTechniqueId);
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
          tech.chinese ?? '',
          tech.description,
          tech.descriptionZh ?? '',
          tech.descriptionKo ?? '',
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
    TECHNIQUES.forEach((item) => {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    });
    return counts;
  }, []);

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
      label: t('codex.tabEncyclopedia'),
      ko: '기술 도감',
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      id: 'combat',
      label: t('codex.tabCombat'),
      ko: '스텝·콤보',
      icon: <Swords className="h-4 w-4" />,
    },
    {
      id: 'philosophy',
      label: t('codex.tabPhilosophy'),
      ko: '팔괘 철학',
      icon: <Compass className="h-4 w-4" />,
    },
    {
      id: 'rulebook',
      label: t('codex.tabRulebook'),
      ko: '경기 규정',
      icon: <Scale className="h-4 w-4" />,
    },
    {
      id: 'blitz',
      label: t('codex.tabBlitz'),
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
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-chung/40 bg-chung/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-chung-bright">
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {pick({
                    zh: '国技院技术规范与韩语道馆百科',
                    en: 'Kukkiwon Technical Reference & Korean Academy',
                    ko: '국기원 공인 기술 도감 및 철학 아카이브',
                  })}
                </span>
              </div>
              <KoreanTerm hangul="국기원 기술도감" romanization="Kukkiwon Gisul Dogam" size="xs" />
            </div>

            <h1 className="mt-2 font-display-regal text-3xl font-black tracking-tight text-hanji sm:text-4xl">
              {t('codex.title')}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-hanji-muted">
              {pick({
                zh: '研习全部步型、格挡、拳法、腿法生物力学蓝图、9大实战步法与考级腿法连招，探索太极八卦哲学与 WT 竞赛规则；点击任意韩语徽章即时听取标准发音。',
                en: 'Explore biomechanical blueprints across stances, blocks, strikes, kicks, 9 tactical footworks & belt kick combos, meditate on the Palgwae Trigrams, review WT rules, and click any Korean term to hear pronunciation.',
                ko: '서기·막기·지르기·치기·차기 생체역학 도면과 9종 스텝·3단 막기·승급 콤보, 태극 팔괘 철학 및 WT 규정을 클릭 발음으로 익히세요.',
              })}
            </p>
          </div>

          {/* Mastery & Blitz KPI Strip */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-[180px] rounded-xl border border-white/10 bg-dojang-deep/90 px-4 py-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="uppercase tracking-wider text-hanji-muted">
                  {pick({ zh: '图鉴掌握率', en: 'Codex Mastery', ko: '도감 숙달도' })}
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
                {pick({ zh: '闪电战最高分', en: 'Blitz Record', ko: '블리츠 최고점' })}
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
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition sm:text-sm ${
                  active
                    ? 'border-gold bg-gold/15 text-gold-bright shadow-[0_0_20px_-8px_rgba(240,185,58,0.55)]'
                    : 'border-white/10 bg-dojang-deep/75 text-hanji-muted hover:border-white/25 hover:text-hanji'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {locale !== 'ko' && (
                  <span className="hidden font-korean text-[11px] opacity-75 xl:inline">
                    {tab.ko}
                  </span>
                )}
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
                  placeholder={pick({
                    zh: '搜索中文（弓步/横踢）、韩文（앞굽이）、罗马音（Dollyeo）或英文…',
                    en: 'Search Hangul (앞굽이), Romanization (Dollyeo-chagi), Chinese, or English…',
                    ko: '한글(앞굽이), 로마자(Dollyeo-chagi), 영문 또는 중국어로 검색…',
                  })}
                  className="w-full rounded-xl border border-white/10 bg-dojang-deep py-2.5 pl-10 pr-4 text-sm text-hanji placeholder:text-hanji-muted/70 focus:border-gold/50 focus:outline-none"
                  aria-label="Search Kukkiwon techniques"
                />
              </div>

              {/* Belt Tier & Mastery Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-xl border border-white/10 bg-dojang-deep p-1 text-xs">
                  {(
                    [
                      { id: 'all', label: pick({ zh: '全部带位', en: 'All Belts', ko: '전체 띠' }) },
                      { id: 'geup', label: pick({ zh: '色带', en: 'Geup', ko: '유급자' }) },
                      { id: 'dan', label: pick({ zh: '黑带', en: 'Dan', ko: '유단자' }) },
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
                      { id: 'all', label: t('common.all') },
                      { id: 'unmastered', label: pick({ zh: '待学', en: 'To Learn', ko: '미숙달' }) },
                      { id: 'mastered', label: t('common.mastered') },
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
                {pick({ zh: '技术分类：', en: 'Category:', ko: '기술 분류:' })}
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
                {t('common.all')} ({categoryCounts.all ?? 0})
              </button>

              {TECHNIQUE_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                const catName = pick({
                  zh: cat.chinese,
                  en: `${cat.romanization} / ${cat.english}`,
                  ko: cat.hangul,
                });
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
                    {locale !== 'ko' && <span>{catName}</span>}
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
              {pick({
                zh: `共显示 ${filteredTechniques.length} 项国技院标准技术`,
                en: `Showing ${filteredTechniques.length} Kukkiwon techniques`,
                ko: `총 ${filteredTechniques.length}개 국기원 기술 표시 중`,
              })}
            </span>
            {(searchQuery ||
              selectedCategory !== 'all' ||
              beltTier !== 'all' ||
              masteryFilter !== 'all') && (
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
                {pick({ zh: '重置筛选', en: 'Reset Filters', ko: '필터 초기화' })}
              </button>
            )}
          </div>

          {/* AAA Technique Blueprint Cards Grid */}
          {filteredTechniques.length === 0 ? (
            <div className="hud-card rounded-2xl p-10 text-center">
              <p className="font-display-regal text-lg font-bold text-hanji">
                {pick({
                  zh: '未找到匹配的技术条目',
                  en: 'No Matching Techniques Found',
                  ko: '일치하는 기술이 없습니다',
                })}
              </p>
              <p className="mt-1 text-xs text-hanji-muted">
                {pick({
                  zh: '请尝试清空筛选条件或输入中文、韩文、罗马音关键词。',
                  en: 'Try clearing filters or searching by Hangul, Romanization, Chinese, or English.',
                  ko: '필터를 초기화하거나 한글·로마자·영문 검색어를 입력하세요.',
                })}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTechniques.map((tech) => {
                const isMastered = masteredSet.has(tech.id);
                const belt =
                  BELT_VISUALS[tech.beltLevel] ?? BELT_VISUALS['10-geup'];
                const techTitle = pick({
                  zh: tech.chinese,
                  en: tech.english,
                  ko: tech.hangul,
                });
                const techDesc = pick({
                  zh: tech.descriptionZh,
                  en: tech.description,
                  ko: tech.descriptionKo,
                });
                const beltShortLabel =
                  locale === 'zh'
                    ? `${belt.shortNameZh} · ${belt.chineseName}`
                    : locale === 'ko'
                      ? belt.koreanName
                      : belt.shortName;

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
                          {t('common.mastered')}
                        </span>
                      )}
                    </div>

                    <div className="mt-3.5 flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-base font-bold text-hanji transition group-hover:text-gold-bright">
                            {techTitle}
                          </h3>
                          <KoreanTerm
                            hangul={tech.hangul}
                            romanization={tech.romanization}
                            size="xs"
                          />
                        </div>

                        {locale !== 'en' && (
                          <p className="mt-0.5 text-xs font-medium text-hanji-muted">
                            {tech.english}
                          </p>
                        )}
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-hanji-muted">
                          {techDesc}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                        <div className="flex items-center gap-2">
                          <BeltVisual
                            belt={belt}
                            variant="compact"
                            className="w-10"
                          />
                          <span className="text-[11px] font-medium text-hanji-muted">
                            {beltShortLabel}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-chung-bright group-hover:text-gold-bright">
                          {pick({ zh: '技术档案 →', en: 'Open Dossier →', ko: '상세 도감 →' })}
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

      {/* TAB 2: FOOTWORK, FEINTS, 3-ZONE BLOCKS & BELT KICK COMBOS */}
      {activeTab === 'combat' && (
        <CombatCodexPanel
          footworkMoves={FOOTWORK_MOVES}
          feintMoves={FEINT_MOVES}
          blockMoves={BLOCK_MOVES}
          combos={COMBO_CATALOG}
          onTrainDrills={(beltId) =>
            onNavigate('kyorugi', { tab: 'drills', beltId })
          }
        />
      )}

      {/* TAB 3: TAEGEUK PALGWAE WHEEL & 5 TENETS */}
      {activeTab === 'philosophy' && (
        <PalgwaeWheel
          trigrams={PALGWAE_TRIGRAMS}
          tenets={TAEKWONDO_TENETS}
          poomsaeRecords={state.poomsaeRecords}
          onTrainPoomsae={(formId) => onNavigate('poomsae', { formId })}
        />
      )}

      {/* TAB 4: OFFICIAL WT RULEBOOK QUICK-REFERENCE */}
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

      {/* TAB 5: TERMINOLOGY BLITZ 60s MINI-GAME */}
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
