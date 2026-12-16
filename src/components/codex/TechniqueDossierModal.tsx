import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Compass,
  Play,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type {
  PoomsaeForm,
  TechniqueCodexEntry,
} from '../../types/taekwondo';
import { BELT_VISUALS } from '../../store/useDojangStore';
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import { KoreanTerm } from '../common/KoreanTerm';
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

const CATEGORY_LABELS: Record<
  TechniqueCodexEntry['category'],
  { ko: string; roman: string; en: string; zh: string; color: string }
> = {
  seogi: { ko: '서기', roman: 'Seogi', en: 'Stance', zh: '步型', color: '#22C58B' },
  makgi: { ko: '막기', roman: 'Makgi', en: 'Block', zh: '格挡', color: '#1E6BFF' },
  jireugi: { ko: '지르기', roman: 'Jireugi', en: 'Punch', zh: '拳法/冲拳', color: '#F0B93A' },
  chigi: { ko: '치기', roman: 'Chigi', en: 'Strike', zh: '击打', color: '#FF7B54' },
  chagi: { ko: '차기', roman: 'Chagi', en: 'Kick', zh: '腿法', color: '#E63946' },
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
  featuredForms,
  isMastered,
  onMarkMastered,
  onClose,
  onTrainPoomsae,
}) => {
  const { locale, pick, pickList, t } = useI18n();
  const [justAwardedXp, setJustAwardedXp] = useState<number | null>(null);

  useEffect(() => {
    setJustAwardedXp(null);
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
  const zoneMeta = ZONE_LABELS[technique.targetZone] ?? ZONE_LABELS.middle;
  const belt = BELT_VISUALS[technique.beltLevel] ?? BELT_VISUALS['10-geup'];

  const localizedTitle = pick({
    zh: technique.chinese,
    en: technique.english,
    ko: technique.hangul,
  });
  const localizedDesc = pick({
    zh: technique.descriptionZh,
    en: technique.description,
    ko: technique.descriptionKo,
  });
  const biomechanicsList = pickList({
    zh: technique.biomechanicsZh,
    en: technique.biomechanics,
    ko: technique.biomechanicsKo,
  });
  const commonErrorsList = pickList({
    zh: technique.commonErrorsZh,
    en: technique.commonErrors,
    ko: technique.commonErrorsKo,
  });

  const beltRankText =
    locale === 'zh'
      ? `${belt.shortNameZh} · ${belt.chineseName}`
      : locale === 'ko'
        ? belt.koreanName
        : `${belt.shortName} · ${belt.englishName}`;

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
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1 rounded-t-2xl" />

        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onClose();
          }}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-hanji-muted transition hover:border-gold/40 hover:text-hanji"
          aria-label={t('common.close')}
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header Row */}
        <div className="mb-6 flex flex-col gap-4 pr-10 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <KoreanTerm
                hangul={cat.ko}
                romanization={cat.roman}
                label={`${cat.ko} · ${pick({ zh: cat.zh, en: cat.en, ko: cat.ko })}`}
                size="xs"
                variant="badge"
              />
              <KoreanTerm
                hangul={zoneMeta.hangul}
                label={`${pick({ zh: '击打高度', en: 'Zone', ko: '구역' })}: ${pick({
                  zh: zoneMeta.zh,
                  en: zoneMeta.en,
                  ko: zoneMeta.ko,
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
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h2
                id="technique-dossier-title"
                className="font-display-regal text-2xl font-bold tracking-tight text-hanji sm:text-3xl"
              >
                {localizedTitle}
              </h2>
              <KoreanTerm
                hangul={technique.hangul}
                romanization={technique.romanization}
                size="md"
                variant="pill"
              />
            </div>
            {locale !== 'en' && (
              <p className="mt-1 text-sm font-medium text-hanji-muted">
                {technique.english}
              </p>
            )}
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
                {localizedDesc}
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
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold via-[#F5C754] to-[#E5A728] px-4 py-3 text-sm font-bold text-obsidian shadow-[0_10px_24px_-8px_rgba(240,185,58,0.65)] transition hover:brightness-110 active:scale-[0.99]"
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

          {/* Right Column: Biomechanics Checklist + Common Deductions + Poomsae Links */}
          <div className="space-y-4 lg:col-span-7">
            {/* Kukkiwon Biomechanics Checklist */}
            <div className="rounded-xl border border-chung/25 bg-dojang-deep/70 p-5">
              <div className="mb-3 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-chung-bright" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-hanji">
                  {pick({
                    zh: '国技院标准生物力学要点',
                    en: 'Kukkiwon Biomechanics Checklist',
                    ko: '국기원 표준 생체역학 체크리스트',
                  })}
                </h3>
              </div>
              <ul className="space-y-2.5">
                {biomechanicsList.map((cue, idx) => (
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
                    {pick({
                      zh: 'WT 裁判常见扣分误区',
                      en: 'Common WT Judge Deductions to Avoid',
                      ko: 'WT 심판 주요 감점 요인',
                    })}
                  </h3>
                </div>
                <span className="font-score text-[11px] text-hong-bright">
                  -0.1 / -0.3 ACC
                </span>
              </div>
              <ul className="space-y-2">
                {commonErrorsList.map((err, idx) => (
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
                  {pick({
                    zh: '在官方国技院 3D 品势中实练',
                    en: 'Practice in Official 3D Kukkiwon Poomsae',
                    ko: '국기원 공인 3D 품새에서 수련하기',
                  })}
                </h3>
              </div>
              {featuredForms.length > 0 ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {featuredForms.slice(0, 4).map((form) => {
                    const formName = pick({
                      zh: form.nameZh,
                      en: form.nameEn,
                      ko: form.nameKo,
                    });
                    return (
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
                        className="group flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-left transition hover:border-gold/45 hover:bg-gold/10"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-hanji group-hover:text-gold-bright">
                            {formName}
                          </p>
                          <div className="mt-1 flex items-center gap-1.5">
                            <KoreanTerm
                              hangul={form.nameKo}
                              size="xs"
                              variant="inline"
                            />
                            <span className="text-[11px] text-hanji-muted">
                              · {t('common.moves', { count: form.movementCount })}
                            </span>
                          </div>
                        </div>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-gold transition group-hover:bg-gold group-hover:text-obsidian">
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3.5 py-2.5">
                  <p className="text-xs text-hanji-muted">
                    {pick({
                      zh: '国技院全阶段通用核心技术，贯穿色带与黑带品势修习。',
                      en: 'Foundational Kukkiwon curriculum technique applied across all Geup & Dan training.',
                      ko: '유급자 및 유단자 전 과정에 걸쳐 수련하는 국기원 핵심 기본 기술입니다.',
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
      </div>
    </div>
  );
};

export default TechniqueDossierModal;
