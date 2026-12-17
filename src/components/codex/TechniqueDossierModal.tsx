import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Play,
  ShieldCheck,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import type {
  BeltRankId,
  BlockDef,
  ComboDefinition,
  FeintDef,
  FootworkDef,
  KukkiwonVideoRef,
  PoomsaeForm,
  TechniqueCodexEntry,
} from '../../types/taekwondo';
import {
  getCombatMoveVideoRef,
  getTechniqueVideoRef,
} from '../../data/kukkiwonVideos';
import { BELT_VISUALS } from '../../store/useDojangStore';
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import { KoreanTerm } from '../common/KoreanTerm';
import { KukkiwonVideoEmbed } from '../common/KukkiwonVideoEmbed';
import { BeltVisual } from '../simsa/BeltVisual';
import { TechniqueVideo3DPlayer } from './TechniqueVideo3DPlayer';

export type CombatStudioSubject =
  | { kind: 'footwork'; item: FootworkDef }
  | { kind: 'feint'; item: FeintDef }
  | { kind: 'block'; item: BlockDef }
  | { kind: 'combo'; item: ComboDefinition };

export interface TechniqueDossierModalProps {
  technique: TechniqueCodexEntry | null;
  combatSubject?: CombatStudioSubject | null;
  featuredForms: PoomsaeForm[];
  isMastered: boolean;
  onMarkMastered: (id: string) => { alreadyMastered: boolean; xpEarned: number };
  onClose: () => void;
  onTrainPoomsae: (formId: string) => void;
  onTrainDrills?: (beltId?: BeltRankId) => void;
}

const CATEGORY_LABELS: Record<
  TechniqueCodexEntry['category'],
  { ko: string; roman: string; en: string; zh: string }
> = {
  seogi: { ko: '서기', roman: 'Seogi', en: 'Stance', zh: '步型' },
  makgi: { ko: '막기', roman: 'Makgi', en: 'Block', zh: '格挡' },
  jireugi: { ko: '지르기', roman: 'Jireugi', en: 'Punch', zh: '拳法/冲拳' },
  chigi: { ko: '치기', roman: 'Chigi', en: 'Strike', zh: '击打' },
  chagi: { ko: '차기', roman: 'Chagi', en: 'Kick', zh: '腿法' },
};

const ZONE_LABELS: Record<
  TechniqueCodexEntry['targetZone'],
  { zh: string; en: string; ko: string; hangul: string }
> = {
  high: { zh: '上段 (面部)', en: 'High (Olgul)', ko: '상단 (얼굴)', hangul: '얼굴' },
  middle: { zh: '中段 (躯干)', en: 'Middle (Momtong)', ko: '중단 (몸통)', hangul: '몸통' },
  low: { zh: '下段 (下盘)', en: 'Low (Arae)', ko: '하단 (아래)', hangul: '아래' },
  neutral: { zh: '下盘步型', en: 'Stance Base', ko: '기본 서기', hangul: '서기' },
};

export const TechniqueDossierModal: React.FC<TechniqueDossierModalProps> = ({
  technique,
  combatSubject = null,
  featuredForms,
  isMastered,
  onMarkMastered,
  onClose,
  onTrainPoomsae,
  onTrainDrills,
}) => {
  const { locale, lt, pick, pickList, t } = useI18n();
  const [videoPhase, setVideoPhase] = useState<number>(0);
  const [justAwardedXp, setJustAwardedXp] = useState<number | null>(null);

  const activeSubjectId = technique?.id ?? combatSubject?.item.id ?? null;

  useEffect(() => {
    setJustAwardedXp(null);
    setVideoPhase(0);
  }, [activeSubjectId]);

  useEffect(() => {
    if (!activeSubjectId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSubjectId, onClose]);

  const resolvedVideo = useMemo<KukkiwonVideoRef | null>(() => {
    if (technique) {
      return technique.kukkiwonVideo ?? getTechniqueVideoRef(technique.id);
    }
    if (combatSubject) {
      return (
        combatSubject.item.kukkiwonVideo ??
        getCombatMoveVideoRef(combatSubject.item.id)
      );
    }
    return null;
  }, [technique, combatSubject]);

  if (!activeSubjectId || (!technique && !combatSubject)) return null;

  const isCombat = Boolean(!technique && combatSubject);
  const beltLevel: BeltRankId =
    technique?.beltLevel ?? combatSubject?.item.beltLevel ?? '10-geup';
  const belt = BELT_VISUALS[beltLevel] ?? BELT_VISUALS['10-geup'];
  const beltRankText =
    locale === 'zh'
      ? `${belt.shortNameZh} · ${belt.chineseName}`
      : locale === 'ko'
        ? belt.koreanName
        : `${belt.shortName} · ${belt.englishName}`;

  const headerTitle = technique
    ? pick({
        zh: technique.chinese,
        en: technique.english,
        ko: technique.hangul,
      })
    : combatSubject
      ? lt(combatSubject.item.name)
      : '';

  const headerHangul =
    technique?.hangul ?? combatSubject?.item.hangul ?? '';
  const headerRoman =
    technique?.romanization ?? combatSubject?.item.romanization ?? '';

  const handleMaster = () => {
    if (!technique) return;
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2.5 sm:p-5 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="technique-dossier-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hud-card relative max-h-[92dvh] w-full max-w-6xl overflow-y-auto overscroll-contain rounded-2xl border border-gold/35 p-4 sm:p-6 lg:p-7">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1 rounded-t-2xl" />

        {/* Sticky Close Row so close button is never clipped or scrolled away on mobile */}
        <div className="sticky top-0 z-30 -mr-1 mb-1 flex justify-end pointer-events-none">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-[#0E1525]/95 text-hanji shadow-lg backdrop-blur transition hover:border-gold/50 hover:text-gold-bright cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* HEADER ROW */}
        <div className="-mt-9 mb-5 pr-12">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {technique ? (
              <>
                <KoreanTerm
                  hangul={CATEGORY_LABELS[technique.category].ko}
                  romanization={CATEGORY_LABELS[technique.category].roman}
                  label={`${CATEGORY_LABELS[technique.category].ko} · ${pick({
                    zh: CATEGORY_LABELS[technique.category].zh,
                    en: CATEGORY_LABELS[technique.category].en,
                    ko: CATEGORY_LABELS[technique.category].ko,
                  })}`}
                  size="xs"
                  variant="badge"
                />
                <KoreanTerm
                  hangul={(ZONE_LABELS[technique.targetZone] ?? ZONE_LABELS.middle).hangul}
                  label={`${pick({ zh: '高度', en: 'Zone', ko: '구역' })}: ${pick({
                    zh: (ZONE_LABELS[technique.targetZone] ?? ZONE_LABELS.middle).zh,
                    en: (ZONE_LABELS[technique.targetZone] ?? ZONE_LABELS.middle).en,
                    ko: (ZONE_LABELS[technique.targetZone] ?? ZONE_LABELS.middle).ko,
                  })}`}
                  size="xs"
                  variant="badge"
                />
                {technique.kyorugiPoints && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/15 px-2.5 py-0.5 font-score text-xs font-bold text-gold-bright">
                    <Zap className="h-3.5 w-3.5" />
                    WT +{technique.kyorugiPoints} PT
                  </span>
                )}
                {isMastered && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-jade/40 bg-jade/15 px-2.5 py-0.5 text-xs font-semibold text-jade">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t('common.mastered')}
                  </span>
                )}
              </>
            ) : combatSubject ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-hong/45 bg-hong/15 px-2.5 py-0.5 text-xs font-bold text-hong-bright">
                <Swords className="h-3.5 w-3.5" />
                {combatSubject.kind === 'footwork'
                  ? pick({ zh: '实战步法 · 3D 示范', en: 'Kyorugi Footwork · 3D Studio', ko: '겨루기 스텝 · 3D 시범' })
                  : combatSubject.kind === 'feint'
                    ? pick({ zh: '晃动假动作 · 3D 示范', en: 'Rhythm Feint · 3D Studio', ko: '페이크 · 3D 시범' })
                    : combatSubject.kind === 'block'
                      ? pick({ zh: '三区格挡 · 3D 示范', en: '3-Zone Block · 3D Studio', ko: '3구역 막기 · 3D 시범' })
                      : pick({ zh: '考级腿法组合 · 3D 示范', en: 'Belt Kick Combo · 3D Studio', ko: '승급 콤보 · 3D 시범' })}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h2
              id="technique-dossier-title"
              className="font-display-regal text-2xl font-bold tracking-tight text-hanji sm:text-3xl"
            >
              {headerTitle}
            </h2>
            <KoreanTerm
              hangul={headerHangul}
              romanization={headerRoman}
              size="md"
              variant="pill"
            />
          </div>
          {technique && locale !== 'en' && (
            <p className="mt-0.5 text-sm font-medium text-hanji-muted">
              {technique.english}
            </p>
          )}
        </div>

        {/* DUAL-PANE SPLIT-SCREEN: LEFT 3D INTERACTIVE MOTION VIDEO | RIGHT OFFICIAL KUKKIWON VIDEO COMPARISON */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <TechniqueVideo3DPlayer
              techniqueId={activeSubjectId}
              comboSequence={
                combatSubject?.kind === 'combo'
                  ? combatSubject.item.sequence
                  : undefined
              }
              mode={isCombat ? 'kyorugi' : undefined}
              beltLevel={beltLevel}
              category={technique?.category}
              targetZone={technique?.targetZone ?? 'middle'}
              kyorugiPoints={technique?.kyorugiPoints}
              onPhaseChange={setVideoPhase}
            />
          </div>

          <div className="min-w-0 lg:col-span-5">
            {resolvedVideo && (
              <KukkiwonVideoEmbed
                video={resolvedVideo}
                activeRatio={videoPhase}
                compact
                className="h-full"
              />
            )}
          </div>
        </div>

        {/* LOWER TECHNICAL DOSSIER SECTION */}
        {technique ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            {/* Left: Belt Curriculum + Mastery Button */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-white/10 bg-dojang-deep/80 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="uppercase tracking-wider text-hanji-muted">
                    {pick({ zh: '对应考级带位', en: 'Curriculum Rank', ko: '수련 급수/단위' })}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-hanji">{beltRankText}</span>
                    <KoreanTerm hangul={belt.koreanName} size="xs" variant="inline" />
                  </div>
                </div>
                <BeltVisual belt={belt} variant="bar" className="w-full" />
                <p className="mt-3 text-xs leading-relaxed text-hanji-muted">
                  {pick({
                    zh: technique.descriptionZh,
                    en: technique.description,
                    ko: technique.descriptionKo,
                  })}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                {isMastered ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-jade/15 text-jade">
                        <Award className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-jade">
                          {pick({
                            zh: '已收录至个人掌握图鉴',
                            en: 'Technique Mastered',
                            ko: '기술 숙달 완료',
                          })}
                        </p>
                        <p className="text-xs text-hanji-muted">
                          {justAwardedXp
                            ? pick({
                                zh: `已奖励 +${justAwardedXp} 道馆经验值！`,
                                en: `+${justAwardedXp} XP awarded to your Dojang profile!`,
                                ko: `+${justAwardedXp} XP가 도장 프로필에 적립되었습니다!`,
                              })
                            : pick({
                                zh: '已记录在国技院技术修习档案中',
                                en: 'Recorded in your Kukkiwon Technical Log',
                                ko: '국기원 수련 기록에 저장되었습니다',
                              })}
                        </p>
                      </div>
                    </div>
                    <CheckCircle2 className="h-6 w-6 text-jade" />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleMaster}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E5A728] px-4 py-3 text-sm font-bold text-obsidian shadow-[0_10px_24px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110 active:scale-[0.99] cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      {pick({
                        zh: '标记为已掌握 (+25 XP)',
                        en: 'Mark Technique Mastered (+25 XP)',
                        ko: '기술 숙달 완료 표시 (+25 XP)',
                      })}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Right: Biomechanics + Judge Deductions + Poomsae Links */}
            <div className="space-y-4 lg:col-span-7">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-chung/25 bg-dojang-deep/70 p-4">
                  <div className="mb-2.5 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-chung-bright" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-hanji">
                      {pick({
                        zh: '国技院生物力学要点',
                        en: 'Kukkiwon Biomechanics',
                        ko: '국기원 생체역학 체크리스트',
                      })}
                    </h3>
                  </div>
                  <ul className="space-y-2">
                    {pickList({
                      zh: technique.biomechanicsZh,
                      en: technique.biomechanics,
                      ko: technique.biomechanicsKo,
                    }).map((cue, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-hanji/90"
                      >
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-chung/20 font-score text-[10px] font-bold text-chung-bright">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">{cue}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-hong/25 bg-hong/[0.04] p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-hong-bright" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-hanji">
                        {pick({
                          zh: 'WT 裁判常见扣分误区',
                          en: 'Common Judge Deductions',
                          ko: 'WT 심판 주요 감점',
                        })}
                      </h3>
                    </div>
                    <span className="font-score text-[10px] text-hong-bright">
                      -0.1 / -0.3
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {pickList({
                      zh: technique.commonErrorsZh,
                      en: technique.commonErrors,
                      ko: technique.commonErrorsKo,
                    }).map((err, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-hanji/85"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-hong-bright" />
                        <span className="leading-relaxed">{err}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Featured 3D Poomsae Links */}
              <div className="rounded-xl border border-gold/20 bg-dojang-deep/70 p-4">
                <div className="mb-2.5 flex items-center gap-2">
                  <Compass className="h-4 w-4 text-gold" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-hanji">
                    {pick({
                      zh: '在官方国技院 3D 品势中实练',
                      en: 'Practice in Official 3D Kukkiwon Poomsae',
                      ko: '국기원 공인 3D 품새에서 수련하기',
                    })}
                  </h3>
                </div>
                {featuredForms.length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {featuredForms.slice(0, 4).map((form) => (
                      <div
                        key={form.id}
                        onClick={() => {
                          soundEngine.playClapper();
                          onClose();
                          onTrainPoomsae(form.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            soundEngine.playClapper();
                            onClose();
                            onTrainPoomsae(form.id);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        className="group flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-left transition hover:border-gold/45 hover:bg-gold/10"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-hanji group-hover:text-gold-bright">
                            {pick({ zh: form.nameZh, en: form.nameEn, ko: form.nameKo })}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <KoreanTerm hangul={form.nameKo} size="xs" variant="inline" />
                            <span className="text-[10px] text-hanji-muted">
                              · {t('common.moves', { count: form.movementCount })}
                            </span>
                          </div>
                        </div>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-gold transition group-hover:bg-gold group-hover:text-obsidian">
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-hanji-muted">
                      {pick({
                        zh: '国技院全阶段通用核心技术，贯穿色带与黑带品势修习。',
                        en: 'Foundational Kukkiwon technique applied across all Geup & Dan forms.',
                        ko: '전 과정에 걸쳐 수련하는 국기원 핵심 기본 기술입니다.',
                      })}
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
                      {t('nav.poomsae')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : combatSubject ? (
          /* COMBAT SUBJECT LOWER BRIEFING */
          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-white/10 bg-dojang-deep/80 p-4 lg:col-span-5">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <span className="uppercase tracking-wider text-hanji-muted">
                  {pick({ zh: '对应考级带位', en: 'Belt Curriculum', ko: '수련 급수' })}
                </span>
                <span className="font-semibold text-hanji">{beltRankText}</span>
              </div>
              <BeltVisual belt={belt} variant="bar" className="w-full" />

              {onTrainDrills && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClapper();
                    onClose();
                    onTrainDrills(beltLevel);
                  }}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E2A523] px-4 py-3 text-xs font-black uppercase tracking-wider text-obsidian shadow-lg transition hover:brightness-110 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{t('codex.trainInDrills')}</span>
                </button>
              )}
            </div>

            <div className="rounded-xl border border-chung/25 bg-dojang-deep/75 p-5 lg:col-span-7 space-y-3">
              {combatSubject.kind === 'footwork' && (
                <>
                  <div className="flex flex-wrap gap-2 font-score text-xs">
                    <span className="rounded-md border border-gold/40 bg-gold/15 px-2.5 py-0.5 font-bold text-gold-bright">
                      KEY: {combatSubject.item.hotkey}
                    </span>
                    <span className="rounded-md border border-chung/40 bg-chung/15 px-2.5 py-0.5 text-chung-bright">
                      Δ {combatSubject.item.distanceDeltaM >= 0 ? '+' : ''}
                      {combatSubject.item.distanceDeltaM.toFixed(2)}m
                    </span>
                    <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-0.5 text-hanji-muted">
                      {combatSubject.item.durationMs}ms
                    </span>
                  </div>
                  <p className="text-sm text-hanji/95">{lt(combatSubject.item.purpose)}</p>
                  <p className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-chung-bright">
                    {lt(combatSubject.item.tacticalTip)}
                  </p>
                </>
              )}

              {combatSubject.kind === 'feint' && (
                <>
                  <div className="flex flex-wrap gap-2 font-score text-xs">
                    <span className="rounded-md border border-gold/40 bg-gold/15 px-2.5 py-0.5 font-bold text-gold-bright">
                      KEY: {combatSubject.item.hotkey}
                    </span>
                    <span className="rounded-md border border-jade/40 bg-jade/15 px-2.5 py-0.5 text-jade">
                      +{combatSubject.item.counterBonusPct}% TIMING COUNTER
                    </span>
                    <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-0.5 text-hanji-muted">
                      BAIT {combatSubject.item.baitWindowMs}ms
                    </span>
                  </div>
                  <p className="text-sm text-hanji/95">{lt(combatSubject.item.purpose)}</p>
                  <p className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-gold-bright">
                    {lt(combatSubject.item.tacticalTip)}
                  </p>
                </>
              )}

              {combatSubject.kind === 'block' && (
                <>
                  <div className="flex flex-wrap gap-2 font-score text-xs">
                    <span className="rounded-md border border-gold/40 bg-gold/15 px-2.5 py-0.5 font-bold text-gold-bright">
                      KEY: {combatSubject.item.hotkey}
                    </span>
                    <span className="rounded-md border border-jade/40 bg-jade/15 px-2.5 py-0.5 text-jade">
                      JUST BLOCK {combatSubject.item.justBlockWindowMs}ms
                    </span>
                  </div>
                  <p className="text-sm text-hanji/95">{lt(combatSubject.item.description)}</p>
                  <p className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-hanji/85">
                    {lt(combatSubject.item.biomechanics)}
                  </p>
                </>
              )}

              {combatSubject.kind === 'combo' && (
                <>
                  <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#090C12]/85 p-3">
                    {combatSubject.item.sequence.map((m, idx) => (
                      <React.Fragment key={`${combatSubject.item.id}-${idx}-${m}`}>
                        {idx > 0 && <ArrowRight className="h-3.5 w-3.5 text-gold" />}
                        <span className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 font-score text-xs font-semibold text-hanji">
                          {idx + 1}. {m}
                        </span>
                      </React.Fragment>
                    ))}
                  </div>
                  <p className="text-sm text-hanji/95">
                    {lt(combatSubject.item.tacticalGoal)}
                  </p>
                  <p className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-chung-bright">
                    {lt(combatSubject.item.coachingCue)}
                  </p>
                </>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default TechniqueDossierModal;
