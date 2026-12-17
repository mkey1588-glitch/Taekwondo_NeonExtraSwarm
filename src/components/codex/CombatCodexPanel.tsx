import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Crosshair,
  Footprints,
  Play,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import type {
  BeltRankId,
  BlockDef,
  CombatMoveId,
  ComboDefinition,
  FeintDef,
  FootworkDef,
} from '../../types/taekwondo';
import { BELT_ORDER, BELT_VISUALS } from '../../store/useDojangStore';
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import { bakeTechniqueThumbnails3D } from '../../engine/humanoid3d';
import { KoreanTerm } from '../common/KoreanTerm';
import { BeltVisual } from '../simsa/BeltVisual';
import { TechniqueCard3DThumb } from './TechniqueCard3DThumb';
import type { CombatStudioSubject } from './TechniqueDossierModal';

export interface CombatCodexPanelProps {
  footworkMoves: FootworkDef[];
  feintMoves: FeintDef[];
  blockMoves: BlockDef[];
  combos: ComboDefinition[];
  onTrainDrills: (beltId?: BeltRankId) => void;
  onOpenStudio: (subject: CombatStudioSubject) => void;
}

type CombatSubSection = 'all' | 'footwork' | 'feints' | 'blocks' | 'combos';

const ATTACK_LABELS: Record<
  string,
  { zh: string; en: string; ko: string; hangul: string }
> = {
  punch: { zh: '直拳', en: 'Punch', ko: '지르기', hangul: '몸통 지르기' },
  'ap-chagi': { zh: '前踢', en: 'Front Kick', ko: '앞차기', hangul: '앞차기' },
  'cut-kick': { zh: '侧截踢', en: 'Cut-Kick', ko: '커트 킥', hangul: '옆차기' },
  'dollyeo-chagi': { zh: '横踢', en: 'Roundhouse', ko: '돌려차기', hangul: '돌려차기' },
  'double-roundhouse': { zh: '双飞踢', en: 'Double Roundhouse', ko: '이단 돌려차기', hangul: '이단 돌려차기' },
  'naeryeo-chagi': { zh: '下劈', en: 'Axe Kick', ko: '내려차기', hangul: '내려차기' },
  'dwit-chagi': { zh: '后踢(4分)', en: 'Spin Back Kick', ko: '뒤차기', hangul: '뒤차기' },
  'tornado-kick': { zh: '360°旋风踢', en: 'Tornado Kick', ko: '나래차기', hangul: '나래차기' },
  'dwi-huryeo-chagi': { zh: '后旋踢(5分)', en: 'Spin Hook Kick', ko: '뒤후려차기', hangul: '뒤후려차기' },
};

export const CombatCodexPanel: React.FC<CombatCodexPanelProps> = ({
  footworkMoves,
  feintMoves,
  blockMoves,
  combos,
  onTrainDrills,
  onOpenStudio,
}) => {
  const { locale, lt, pick, t } = useI18n();
  const [section, setSection] = useState<CombatSubSection>('all');
  const [comboTier, setComboTier] = useState<'all' | 'geup' | 'dan'>('all');
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  // Single-context batch bake of all combat 3D studio portraits
  useEffect(() => {
    let cancelled = false;
    const reqs = [
      ...footworkMoves.map((f) => ({ id: f.id, beltLevel: f.beltLevel })),
      ...feintMoves.map((f) => ({ id: f.id, beltLevel: f.beltLevel })),
      ...blockMoves.map((b) => ({ id: b.id, beltLevel: b.beltLevel })),
      ...combos.map((c) => ({ id: c.id, beltLevel: c.beltLevel })),
    ].map(({ id, beltLevel }) => {
      const b = BELT_VISUALS[beltLevel] ?? BELT_VISUALS['1-dan'];
      return {
        id,
        mode: 'kyorugi' as const,
        beltPrimary: b.primaryColor,
        beltSecondary: b.secondaryColor,
        beltStripe: b.stripeColor,
        danBars: b.danBars,
        collarStyle: b.dobokCollar,
      };
    });

    bakeTechniqueThumbnails3D(reqs).then((baked) => {
      if (!cancelled) setThumbs(baked);
    });

    return () => {
      cancelled = true;
    };
  }, [footworkMoves, feintMoves, blockMoves, combos]);

  const moveLookup = useMemo(() => {
    const map = new Map<CombatMoveId, { label: string; hangul: string }>();
    footworkMoves.forEach((f) =>
      map.set(f.id, { label: lt(f.name), hangul: f.hangul })
    );
    feintMoves.forEach((f) =>
      map.set(f.id, { label: lt(f.name), hangul: f.hangul })
    );
    blockMoves.forEach((b) =>
      map.set(b.id, { label: lt(b.name), hangul: b.hangul })
    );
    Object.entries(ATTACK_LABELS).forEach(([id, meta]) => {
      map.set(id as CombatMoveId, {
        label: pick({ zh: meta.zh, en: meta.en, ko: meta.ko }),
        hangul: meta.hangul,
      });
    });
    return map;
  }, [footworkMoves, feintMoves, blockMoves, lt, pick]);

  const filteredCombos = useMemo(() => {
    const sorted = [...combos].sort(
      (a, b) => BELT_ORDER.indexOf(a.beltLevel) - BELT_ORDER.indexOf(b.beltLevel)
    );
    if (comboTier === 'all') return sorted;
    return sorted.filter((c) =>
      comboTier === 'dan'
        ? c.beltLevel.endsWith('-dan')
        : c.beltLevel.endsWith('-geup')
    );
  }, [combos, comboTier]);

  const formatBeltLabel = (beltId: BeltRankId) => {
    const vis = BELT_VISUALS[beltId] ?? BELT_VISUALS['10-geup'];
    if (locale === 'zh') return `${vis.shortNameZh} · ${vis.chineseName}`;
    if (locale === 'ko') return vis.koreanName;
    return `${vis.shortName} · ${vis.englishName}`;
  };

  const distanceLabel = (zone: ComboDefinition['targetDistance']) => {
    const map: Record<
      ComboDefinition['targetDistance'],
      { zh: string; en: string; ko: string }
    > = {
      clinch: { zh: '贴身区', en: 'Clinch', ko: '클린치' },
      close: { zh: '近距区', en: 'Close Range', ko: '근거리' },
      mid: { zh: '中距黄金区', en: 'Mid Kick Zone', ko: '중거리' },
      long: { zh: '远距滑步区', en: 'Long Slide Zone', ko: '원거리' },
      'out-of-range': { zh: '游走外圈', en: 'Outer Range', ko: '외곽 거리' },
    };
    return pick(map[zone] ?? map.mid);
  };

  const sectionButtons: { id: CombatSubSection; label: string; count: number }[] = [
    {
      id: 'all',
      label: pick({ zh: '全部实战技法', en: 'All Combat Arts', ko: '전체 겨루기 기술' }),
      count: footworkMoves.length + feintMoves.length + blockMoves.length + combos.length,
    },
    {
      id: 'footwork',
      label: pick({ zh: '9大战术步法', en: '9 Footworks', ko: '9종 전술 스텝' }),
      count: footworkMoves.length,
    },
    {
      id: 'feints',
      label: pick({ zh: '3种晃动假动作', en: '3 Feints', ko: '3종 페이크' }),
      count: feintMoves.length,
    },
    {
      id: 'blocks',
      label: pick({ zh: '上/中/下三区格挡', en: '3-Zone Blocks', ko: '3구역 능동 막기' }),
      count: blockMoves.length,
    },
    {
      id: 'combos',
      label: pick({ zh: '白→黑考级腿法组合', en: 'Belt Kick Combos', ko: '승급 연계 콤보' }),
      count: combos.length,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Filter & Direct Drill Launch Bar */}
      <div className="hud-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          {sectionButtons.map((btn) => {
            const active = section === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setSection(btn.id);
                }}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'border-gold bg-gold/15 text-gold-bright'
                    : 'border-white/10 bg-dojang-deep text-hanji-muted hover:border-white/25 hover:text-hanji'
                }`}
              >
                <span>{btn.label}</span>
                <span className="font-score opacity-75">({btn.count})</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClapper();
            onTrainDrills();
          }}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E2A523] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-obsidian shadow-[0_10px_24px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110 cursor-pointer"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>{t('codex.trainInDrills')}</span>
        </button>
      </div>

      {/* 1. 9 TACTICAL FOOTWORKS */}
      {(section === 'all' || section === 'footwork') && (
        <section className="hud-card rounded-2xl p-4 sm:p-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-chung-bright">
                <Footprints className="h-4 w-4" />
                <span>
                  {pick({
                    zh: '距离与节奏控制 · 点击卡片打开 3D 示范与国技院对照',
                    en: 'Distance & Angle Footwork · Click any card for 3D Video & Kukkiwon Ref',
                    ko: '거리·각도 조절 스텝 · 카드 클릭 시 3D 시범 + 국기원 영상 비교',
                  })}
                </span>
              </div>
              <h3 className="mt-1 font-display-regal text-2xl font-bold text-hanji">
                {pick({
                  zh: '9 大核心实战步法体系',
                  en: 'Nine Tactical Kyorugi Footworks',
                  ko: '9대 핵심 겨루기 전술 스텝',
                })}
              </h3>
            </div>
            <KoreanTerm hangul="스텝" romanization="Seutep" size="sm" />
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {footworkMoves.map((fw) => {
              const belt = BELT_VISUALS[fw.beltLevel] ?? BELT_VISUALS['10-geup'];
              return (
                <article
                  key={fw.id}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onOpenStudio({ kind: 'footwork', item: fw });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      soundEngine.playUiClick();
                      onOpenStudio({ kind: 'footwork', item: fw });
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className="hud-card-hover group flex cursor-pointer flex-col justify-between rounded-xl border border-white/10 bg-dojang-deep/85 p-4 focus:outline-none focus:ring-2 focus:ring-gold/60"
                >
                  <div>
                    <TechniqueCard3DThumb
                      id={fw.id}
                      mode="kyorugi"
                      beltLevel={fw.beltLevel}
                      prebakedUrl={thumbs[fw.id]}
                      compact
                    />

                    <div className="mt-3 flex items-start justify-between gap-2">
                      <KoreanTerm
                        hangul={fw.hangul}
                        romanization={fw.romanization}
                        size="xs"
                      />
                      <span className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-score text-[10px] font-bold text-gold-bright">
                        {fw.hotkey}
                      </span>
                    </div>

                    <h4 className="mt-2 text-base font-bold text-hanji group-hover:text-gold-bright">
                      {lt(fw.name)}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-hanji-muted">
                      {lt(fw.purpose)}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-1.5 font-score text-[10px]">
                      <span className="rounded-md border border-chung/35 bg-chung/10 px-2 py-0.5 text-chung-bright">
                        {fw.distanceDeltaM >= 0
                          ? `+${fw.distanceDeltaM.toFixed(2)}m`
                          : `${fw.distanceDeltaM.toFixed(2)}m`}
                      </span>
                      {Math.abs(fw.lateralDeltaM) > 0.05 && (
                        <span className="rounded-md border border-gold/35 bg-gold/10 px-2 py-0.5 text-gold-bright">
                          ∠ {Math.abs(fw.lateralDeltaM).toFixed(2)}m
                        </span>
                      )}
                      <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-hanji-muted">
                        {fw.durationMs}ms
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <div className="flex items-center gap-2">
                      <BeltVisual belt={belt} variant="compact" className="w-10" />
                      <span className="text-[11px] text-hanji-muted">
                        {formatBeltLabel(fw.beltLevel)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playClapper();
                        onTrainDrills(fw.beltLevel);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-gold hover:text-gold-bright cursor-pointer"
                    >
                      <span>{t('common.train')}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. 3 FEINTS & RHYTHM BOUNCING */}
      {(section === 'all' || section === 'feints') && (
        <section className="hud-card rounded-2xl p-4 sm:p-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-gold">
                <Sparkles className="h-4 w-4" />
                <span>
                  {pick({
                    zh: '节奏诱敌与迎击时机 · 페이크',
                    en: 'Rhythm Baiting & Counter Timing',
                    ko: '리듬 바운스 및 페이크 전술',
                  })}
                </span>
              </div>
              <h3 className="mt-1 font-display-regal text-2xl font-bold text-hanji">
                {pick({
                  zh: '3 种实战晃动与假动作',
                  en: 'Three Feints & Rhythm Bounces',
                  ko: '3대 실전 페이크 기술',
                })}
              </h3>
            </div>
            <KoreanTerm hangul="페이크" romanization="Peikeu" size="sm" />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {feintMoves.map((feint) => {
              const belt = BELT_VISUALS[feint.beltLevel] ?? BELT_VISUALS['8-geup'];
              return (
                <article
                  key={feint.id}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onOpenStudio({ kind: 'feint', item: feint });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      soundEngine.playUiClick();
                      onOpenStudio({ kind: 'feint', item: feint });
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className="hud-card-hover group flex cursor-pointer flex-col justify-between rounded-xl border border-gold/25 bg-dojang-deep/85 p-4 focus:outline-none focus:ring-2 focus:ring-gold/60"
                >
                  <div>
                    <TechniqueCard3DThumb
                      id={feint.id}
                      mode="kyorugi"
                      beltLevel={feint.beltLevel}
                      prebakedUrl={thumbs[feint.id]}
                      compact
                    />

                    <div className="mt-3 flex items-start justify-between gap-2">
                      <KoreanTerm
                        hangul={feint.hangul}
                        romanization={feint.romanization}
                        size="xs"
                      />
                      <span className="rounded border border-gold/40 bg-gold/15 px-2 py-0.5 font-score text-[10px] font-bold text-gold-bright">
                        {feint.hotkey}
                      </span>
                    </div>
                    <h4 className="mt-2.5 text-base font-bold text-hanji group-hover:text-gold-bright">
                      {lt(feint.name)}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-hanji-muted">
                      {lt(feint.purpose)}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-2 font-score text-[10px]">
                      <span className="rounded-md border border-jade/35 bg-jade/10 px-2 py-0.5 text-jade">
                        +{feint.counterBonusPct}% COUNTER
                      </span>
                      <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-hanji-muted">
                        WINDOW {feint.baitWindowMs}ms
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <div className="flex items-center gap-2">
                      <BeltVisual belt={belt} variant="compact" className="w-10" />
                      <span className="text-[11px] text-hanji-muted">
                        {formatBeltLabel(feint.beltLevel)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playClapper();
                        onTrainDrills(feint.beltLevel);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-gold hover:text-gold-bright cursor-pointer"
                    >
                      <span>{t('common.train')}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. HIGH / MID / LOW 3-ZONE ACTIVE BLOCKS */}
      {(section === 'all' || section === 'blocks') && (
        <section className="hud-card rounded-2xl p-4 sm:p-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-jade">
                <Shield className="h-4 w-4" />
                <span>
                  {pick({
                    zh: '上 · 中 · 下 三区主动防守与完美弹反',
                    en: 'High / Mid / Low Active Defense & Just-Block',
                    ko: '상·중·하 3구역 능동 막기 및 저스트 블록',
                  })}
                </span>
              </div>
              <h3 className="mt-1 font-display-regal text-2xl font-bold text-hanji">
                {pick({
                  zh: '三区格挡与防反机制',
                  en: 'Three-Zone Active Blocking System',
                  ko: '3구역 막기 및 반격 시스템',
                })}
              </h3>
            </div>
            <KoreanTerm hangul="막기" romanization="Makgi" size="sm" />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {blockMoves.map((blk) => {
              const zoneAccent =
                blk.zone === 'high'
                  ? { color: '#E63946', tag: pick({ zh: '上段护头', en: 'HIGH · HEAD', ko: '상단 얼굴' }) }
                  : blk.zone === 'mid'
                    ? { color: '#1E6BFF', tag: pick({ zh: '中段护胸', en: 'MID · HOGU', ko: '중단 몸통' }) }
                    : { color: '#F0B93A', tag: pick({ zh: '下段防截踢', en: 'LOW · CUT', ko: '하단 아래' }) };
              return (
                <article
                  key={blk.id}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onOpenStudio({ kind: 'block', item: blk });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      soundEngine.playUiClick();
                      onOpenStudio({ kind: 'block', item: blk });
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className="hud-card-hover group flex cursor-pointer flex-col justify-between rounded-xl border bg-dojang-deep/85 p-4 focus:outline-none focus:ring-2 focus:ring-gold/60"
                  style={{ borderColor: `${zoneAccent.color}44` }}
                >
                  <div>
                    <TechniqueCard3DThumb
                      id={blk.id}
                      mode="kyorugi"
                      beltLevel={blk.beltLevel}
                      prebakedUrl={thumbs[blk.id]}
                      compact
                    />

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider"
                        style={{
                          backgroundColor: `${zoneAccent.color}22`,
                          color: zoneAccent.color,
                        }}
                      >
                        {zoneAccent.tag}
                      </span>
                      <span className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-score text-[10px] font-bold text-hanji">
                        {blk.hotkey}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-bold text-hanji group-hover:text-gold-bright">
                        {lt(blk.name)}
                      </h4>
                      <KoreanTerm
                        hangul={blk.hangul}
                        romanization={blk.romanization}
                        size="xs"
                      />
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-hanji-muted">
                      {lt(blk.description)}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {blk.countersAttacks.map((atk) => {
                        const meta = ATTACK_LABELS[atk];
                        return (
                          <span
                            key={atk}
                            className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-hanji"
                          >
                            {meta
                              ? pick({ zh: meta.zh, en: meta.en, ko: meta.ko })
                              : atk}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px]">
                    <span className="font-score text-jade">
                      JUST BLOCK: {blk.justBlockWindowMs}ms
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playClapper();
                        onTrainDrills(blk.beltLevel);
                      }}
                      className="inline-flex items-center gap-1 font-bold text-gold hover:text-gold-bright cursor-pointer"
                    >
                      <span>{t('common.train')}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. WHITE -> BLACK BELT KICK COMBINATIONS */}
      {(section === 'all' || section === 'combos') && (
        <section className="hud-card rounded-2xl p-4 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-hong-bright">
                <Swords className="h-4 w-4" />
                <span>
                  {pick({
                    zh: '白带10级 → 黑带段位 可取消连招体系',
                    en: 'White-to-Black Belt Cancelable Kick Combinations',
                    ko: '10급 흰띠 → 검은띠 승급 연계 콤보',
                  })}
                </span>
              </div>
              <h3 className="mt-1 font-display-regal text-2xl font-bold text-hanji">
                {pick({
                  zh: '考级与奥运腿法组合图谱',
                  en: 'Belt Exam & Olympic Kick Combo Catalog',
                  ko: '승급 심사 및 올림픽 발차기 콤보 도감',
                })}
              </h3>
            </div>

            <div className="inline-flex rounded-xl border border-white/10 bg-dojang-deep p-1 text-xs">
              {(
                [
                  { id: 'all', label: t('common.all') },
                  { id: 'geup', label: pick({ zh: '色带10级', en: 'Geup (10–1)', ko: '유급자' }) },
                  { id: 'dan', label: pick({ zh: '黑带段位', en: 'Black Belt Dan', ko: '유단자' }) },
                ] as const
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setComboTier(tier.id);
                  }}
                  className={`rounded-lg px-3 py-1.5 font-bold transition cursor-pointer ${
                    comboTier === tier.id
                      ? 'bg-hong text-white'
                      : 'text-hanji-muted hover:text-hanji'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {filteredCombos.map((combo) => {
              const belt = BELT_VISUALS[combo.beltLevel] ?? BELT_VISUALS['10-geup'];
              return (
                <article
                  key={combo.id}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onOpenStudio({ kind: 'combo', item: combo });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      soundEngine.playUiClick();
                      onOpenStudio({ kind: 'combo', item: combo });
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className="hud-card-hover group flex cursor-pointer flex-col justify-between rounded-xl border border-white/10 bg-dojang-deep/85 p-4 focus:outline-none focus:ring-2 focus:ring-gold/60"
                >
                  <div>
                    <div className="grid gap-4 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <TechniqueCard3DThumb
                          id={combo.id}
                          mode="kyorugi"
                          beltLevel={combo.beltLevel}
                          prebakedUrl={thumbs[combo.id]}
                          compact
                        />
                      </div>

                      <div className="flex flex-col justify-between sm:col-span-7">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <BeltVisual belt={belt} variant="compact" className="w-10" />
                              <span className="text-[11px] font-bold text-hanji">
                                {formatBeltLabel(combo.beltLevel)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 font-score text-[10px]">
                              <span className="inline-flex items-center gap-0.5 rounded-full border border-gold/40 bg-gold/15 px-2 py-0.5 font-bold text-gold-bright">
                                <Zap className="h-2.5 w-2.5" />+{combo.maxPoints} PT
                              </span>
                              <span className="inline-flex items-center gap-0.5 rounded-full border border-chung/35 bg-chung/10 px-2 py-0.5 text-chung-bright">
                                <Crosshair className="h-2.5 w-2.5" />
                                {distanceLabel(combo.targetDistance)}
                              </span>
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-bold text-hanji group-hover:text-gold-bright">
                              {lt(combo.name)}
                            </h4>
                            <KoreanTerm
                              hangul={combo.hangul}
                              romanization={combo.romanization}
                              size="xs"
                            />
                          </div>
                        </div>

                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-hanji-muted">
                          {lt(combo.tacticalGoal)}
                        </p>
                      </div>
                    </div>

                    {/* Visual Chained Move Sequence */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#090C12]/80 p-2.5">
                      {combo.sequence.map((moveId, idx) => {
                        const info = moveLookup.get(moveId);
                        return (
                          <React.Fragment key={`${combo.id}-${idx}-${moveId}`}>
                            {idx > 0 && (
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-gold" />
                            )}
                            <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[11px] font-semibold text-hanji">
                              <span className="font-score text-[10px] text-gold">
                                {idx + 1}.
                              </span>
                              <span>{info?.label ?? moveId}</span>
                            </span>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="font-score text-[11px] text-hanji-muted">
                      CANCEL: {combo.cancelWindowMs}ms · {'★'.repeat(combo.difficulty)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playClapper();
                        onTrainDrills(combo.beltLevel);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gold/40 bg-gold/15 px-3 py-1.5 text-xs font-bold text-gold-bright transition hover:bg-gold/25 cursor-pointer"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>{t('codex.trainInDrills')}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

export default CombatCodexPanel;
