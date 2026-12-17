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
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import { KoreanTerm } from '../common/KoreanTerm';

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
    title: {
      zh: '旋转腿法得分最多者胜',
      en: 'Most Points from Turning / Spinning Kicks',
      ko: '회전 발차기 득점이 많은 선수',
    },
    desc: {
      zh: '优先比较该回合内 4 分旋转护具踢与 5 分旋转头部踢累计得分。',
      en: 'Total points accumulated via 4-pt turning body kicks and 5-pt turning head kicks in the tied round.',
      ko: '동점 라운드에서 4점 회전 몸통 및 5점 회전 머리 발차기로 획득한 총점을 우선 비교합니다.',
    },
  },
  {
    rank: '02',
    title: {
      zh: '高分值技术级联比较 (5 > 4 > 3 > 2 > 1)',
      en: 'Highest-Value Technique Cascade (5 > 4 > 3 > 2 > 1)',
      ko: '고득점 기술 횟수 비교 (5 > 4 > 3 > 2 > 1)',
    },
    desc: {
      zh: '依次比较 5 分、4 分、3 分、2 分与 1 分直拳的有效得分次数。',
      en: 'Compare count of 5-pt techniques first; if equal, compare 4-pt, then 3-pt, then 2-pt, then 1-pt punches.',
      ko: '5점 기술 횟수부터 차례로 4점, 3점, 2점, 1점 주먹 순으로 비교합니다.',
    },
  },
  {
    rank: '03',
    title: {
      zh: '电子护具 (PSS) 有效感应击打次数最多',
      en: 'Most PSS Protector Electronic Hits',
      ko: '전자호구(PSS) 유효 타격 횟수',
    },
    desc: {
      zh: '比较电子护具系统（Daedo / KP&P）记录的总有效击打次数。',
      en: 'Highest number of registered Protector & Scoring System (Daedo / KP&P) valid impact hits.',
      ko: '전자호구(PSS) 센서에 기록된 총 유효 타격 횟수가 많은 선수가 승리합니다.',
    },
  },
  {
    rank: '04',
    title: {
      zh: '犯规(Gam-jeom)更少 / 优势判定 (우세기록)',
      en: 'Fewer Gam-jeom / Superiority (Woo-se-girok)',
      ko: '감점이 적은 선수 / 우세 판정 (우세기록)',
    },
    desc: {
      zh: '比较该回合扣分次数更少者；若仍完全持平则由主裁及边裁综合主动性判胜。',
      en: 'Athlete with fewer Gam-jeom penalties (or referee technical superiority decision if still completely level).',
      ko: '감점이 더 적은 선수가 승자가 되며, 완전 동률 시 심판진 우세 판정으로 결정합니다.',
    },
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
  const { pick, pickList } = useI18n();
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
      <section className="hud-card rounded-2xl p-4 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-chung-bright">
              <Swords className="h-4 w-4" />
              <span>
                {pick({
                  zh: '世界跆拳道联盟 (WT) 奥运竞技规则',
                  en: 'World Taekwondo Olympic Kyorugi Rules',
                  ko: '세계태권도연맹(WT) 올림픽 겨루기 규정',
                })}
              </span>
              <KoreanTerm hangul="겨루기" romanization="Kyorugi" size="xs" />
            </div>
            <h3 className="mt-1 font-display-regal text-2xl font-bold text-hanji">
              {pick({
                zh: '电子护具 PSS 得分矩阵 (1–5 分)',
                en: 'Official PSS Scoring Matrix (1–5 Points)',
                ko: '공식 전자호구(PSS) 득점 체계 (1~5점)',
              })}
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
            {pick({
              zh: '前往 3D 八角场实战检验',
              en: 'Test in 3D Kyorugi Octagon',
              ko: '3D 옥타곤에서 실전 테스트',
            })}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pointValues.map((rule) => {
            const isHead = rule.target === 'head';
            const isHighlighted = activePssPreview === rule.id;
            const ruleName = pick({
              zh: rule.nameZh,
              en: rule.nameEn,
              ko: rule.nameKo,
            });
            const ruleDesc = pick({
              zh: rule.descriptionZh,
              en: rule.description,
              ko: rule.descriptionKo,
            });

            return (
              <div
                key={rule.id}
                onClick={() => handlePssDemo(rule)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handlePssDemo(rule);
                  }
                }}
                role="button"
                tabIndex={0}
                className={`group relative cursor-pointer overflow-hidden rounded-xl border p-4 text-left transition ${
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
                      {isHead
                        ? pick({ zh: '头部', en: 'HEAD', ko: '얼굴' })
                        : pick({ zh: '护具', en: 'HOGU', ko: '몸통' })}
                    </span>
                    {rule.isTurning && (
                      <span className="rounded-full border border-gold/40 bg-gold/15 px-2 py-0.5 text-[10px] font-bold uppercase text-gold-bright">
                        {pick({ zh: '旋转 +2', en: 'Turning +2', ko: '회전 +2' })}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <h4 className="text-sm font-bold text-hanji">{ruleName}</h4>
                  <div className="mt-1.5">
                    <KoreanTerm
                      hangul={rule.nameKo.replace(/\s*\([^)]*\)/g, '').trim()}
                      label={rule.nameKo}
                      romanization={rule.nameRoman}
                      size="xs"
                    />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-hanji-muted">
                    {ruleDesc}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px]">
                  <span className="font-score text-hanji-muted">
                    {pick({ zh: 'PSS 力度阈值：', en: 'PSS Threshold: ', ko: 'PSS 강도 기준: ' })}
                    <strong className="text-hanji">{rule.pssThreshold}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-gold/90 group-hover:text-gold-bright">
                    <Volume2 className="h-3.5 w-3.5" />
                    {pick({ zh: '试听得分音', en: 'PSS Chime', ko: '득점음' })}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Best-of-3, PTG, Gam-jeom Limit & IVR Mechanics */}
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-chung/25 bg-chung/[0.06] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-chung-bright">
              <Trophy className="h-4 w-4" />
              {pick({ zh: '三局两胜赛制', en: 'Best-of-3 Rounds', ko: '3전 2선승제' })}
            </div>
            <p className="mt-1.5 font-score text-lg font-bold text-hanji">
              {pick({ zh: '2:00 × 3 回合', en: '2:00 × 3 Rounds', ko: '2:00 × 3라운드' })}
            </p>
            <p className="mt-1 text-xs text-hanji-muted">
              {pick({
                zh: '局间休息 1 分钟。每回合比分清零独立计胜，先胜两局者获胜。',
                en: '1:00 rest between rounds. Score resets to 0–0 each round; first fighter to win 2 rounds wins the bout.',
                ko: '라운드 간 휴식 1분. 매 라운드 점수가 초기화되며 2라운드를 먼저 이긴 선수가 승리합니다.',
              })}
            </p>
          </div>

          <div className="rounded-xl border border-gold/25 bg-gold/[0.06] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-bright">
              <Zap className="h-4 w-4" />
              {pick({ zh: '分差胜 (PTG)', en: 'Point Gap (PTG)', ko: '점수차승 (PTG)' })}
            </div>
            <p className="mt-1.5 font-score text-lg font-bold text-hanji">
              {pick({ zh: '领先 12 分终结', en: '12-Point Lead', ko: '12점 차 즉시 종료' })}
            </p>
            <p className="mt-1 text-xs text-hanji-muted">
              {pick({
                zh: '单回合内任意时刻分差达到 12 分，即刻以分差优势胜 (PTG) 结束本局。',
                en: 'A 12-point differential at any point immediately awards that round by Point Gap (PTG).',
                ko: '라운드 중 언제든 12점 차가 발생하면 즉시 점수차승(PTG)으로 라운드가 종료됩니다.',
              })}
            </p>
          </div>

          <div className="rounded-xl border border-hong/25 bg-hong/[0.06] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-hong-bright">
              <AlertOctagon className="h-4 w-4" />
              {pick({ zh: '犯规判负 (PUN)', en: 'Gam-jeom Limit (PUN)', ko: '감점 5회 패배 (PUN)' })}
            </div>
            <p className="mt-1.5 font-score text-lg font-bold text-hanji">
              {pick({ zh: '5 次扣分 = 判负', en: '5 Penalties = Loss', ko: '감점 5회 = 라운드 패' })}
            </p>
            <p className="mt-1 text-xs text-hanji-muted">
              {pick({
                zh: '每次 Gam-jeom 直接给对手加 1 分，单局累计 5 次扣分即判负本局。',
                en: 'Every Gam-jeom awards +1 point to the opponent. Accumulating 5 Gam-jeom forfeits the current round immediately.',
                ko: '감점 1회당 상대에게 +1점이 부여되며, 한 라운드 누적 5회 시 해당 라운드 패배 처리됩니다.',
              })}
            </p>
          </div>

          <div className="rounded-xl border border-jade/25 bg-jade/[0.06] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-jade">
              <Video className="h-4 w-4" />
              {pick({ zh: '视频录像审议 (IVR)', en: 'IVR Replay Quota', ko: '영상판독 (IVR)' })}
            </div>
            <p className="mt-1.5 font-score text-lg font-bold text-hanji">
              {pick({ zh: '每场 1 张申诉卡', en: '1 Card / Match', ko: '경기당 1회 기본' })}
            </p>
            <p className="mt-1 text-xs text-hanji-muted">
              {pick({
                zh: '教练申诉成功则改判并保留申诉卡；申诉驳回则收回该申诉卡。',
                en: 'Successful coach appeal overturns the call and retains the IVR quota card; rejected appeal forfeits the card.',
                ko: '코치 소청이 인용되면 판정 번복 및 카드 유지, 기각 시 소청 카드가 회수됩니다.',
              })}
            </p>
          </div>
        </div>

        {/* Round Tiebreaker Hierarchy */}
        <div className="mt-6 rounded-xl border border-white/10 bg-dojang-deep/85 p-5">
          <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-gold">
            <Scale className="h-4 w-4" />
            {pick({
              zh: 'WT 回合平局裁决顺位 (Tiebreaker Hierarchy)',
              en: 'Official WT Tied-Round Resolution Hierarchy',
              ko: 'WT 동점 라운드 승자 결정 기준',
            })}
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
                  {pick(step.title)}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-hanji-muted">
                  {pick(step.desc)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2: Gam-jeom Penalties & Olympic Weight Classes */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Gam-jeom Penalty Code */}
        <section className="hud-card min-w-0 rounded-2xl p-4 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-hong-bright">
                <span>
                  {pick({
                    zh: '禁止行为与扣分条款',
                    en: 'Prohibited Acts',
                    ko: '금지 행위 및 감점 규정',
                  })}
                </span>
                <KoreanTerm hangul="감점" romanization="Gam-jeom" size="xs" />
              </div>
              <h3 className="mt-1 font-display-regal text-xl font-bold text-hanji">
                {pick({
                  zh: 'Gam-jeom 犯规图鉴（每次对手 +1 分）',
                  en: 'Gam-jeom Penalty Atlas (+1pt Opponent)',
                  ko: '감점 반칙 규정 도감 (상대 +1점)',
                })}
              </h3>
            </div>
            <span className="rounded-full border border-hong/40 bg-hong/15 px-2.5 py-1 font-score text-[11px] font-bold text-hong-bright">
              {gamJeomRules.length}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {gamJeomRules.map((gj) => (
              <div
                key={gj.id}
                className="rounded-xl border border-white/10 bg-dojang-deep/80 p-3.5 transition hover:border-hong/35"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-hanji">
                      {pick({ zh: gj.nameZh, en: gj.nameEn, ko: gj.nameKo })}
                    </h4>
                    <KoreanTerm hangul={gj.nameKo} size="xs" variant="inline" />
                  </div>
                  <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 font-score text-[10px] text-hanji-muted">
                    {gj.wtArticle}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-hanji-muted">
                  {pick({
                    zh: gj.descriptionZh,
                    en: gj.description,
                    ko: gj.descriptionKo,
                  })}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Olympic Weight Classes */}
        <section className="hud-card min-w-0 rounded-2xl p-4 sm:p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">
                {pick({
                  zh: '奥运会官方级别',
                  en: 'Olympic Divisions',
                  ko: '올림픽 공식 체급',
                })}
              </p>
              <h3 className="font-display-regal text-xl font-bold text-hanji">
                {pick({
                  zh: '8 大奥运量级与电子护具阈值',
                  en: '8 Weight Classes & PSS Levels',
                  ko: '8개 올림픽 체급 및 PSS 기준',
                })}
              </h3>
            </div>
            <div className="inline-flex rounded-lg border border-white/10 bg-dojang-deep p-1">
              {(
                [
                  { id: 'men', label: pick({ zh: '男子', en: 'Men', ko: '남자' }) },
                  { id: 'women', label: pick({ zh: '女子', en: 'Women', ko: '여자' }) },
                ] as const
              ).map((div) => (
                <button
                  key={div.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setDivision(div.id);
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                    division === div.id
                      ? 'bg-chung text-white'
                      : 'text-hanji-muted hover:text-hanji'
                  }`}
                >
                  {div.label}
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-score text-sm font-extrabold text-hanji">
                    {pick({ zh: wc.labelZh, en: wc.label, ko: wc.labelKo })}
                  </span>
                  <div className="flex items-center gap-2 font-score text-[11px]">
                    <span className="rounded-md border border-chung/40 bg-chung/15 px-2 py-0.5 text-chung-bright">
                      {pick({ zh: '护具', en: 'Hogu', ko: '호구' })} {wc.pssHoguThreshold}
                    </span>
                    <span className="rounded-md border border-hong/40 bg-hong/15 px-2 py-0.5 text-hong-bright">
                      {pick({ zh: '头盔', en: 'Head', ko: '머리' })} {wc.pssHeadThreshold}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-hanji-muted">
                  {pick({
                    zh: wc.archetypeNoteZh,
                    en: wc.archetypeNote,
                    ko: wc.archetypeNoteKo,
                  })}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* SECTION 3: WT Recognized Poomsae 10.00-Point Scoring System */}
      <section className="hud-card rounded-2xl p-4 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-gold">
              <Award className="h-4 w-4" />
              <span>
                {pick({
                  zh: 'WT 公认品势 10.00 分竞赛评分细则',
                  en: 'WT Recognized Poomsae Competition Scoring',
                  ko: 'WT 공인 품새 10.00점 채점 기준',
                })}
              </span>
              <KoreanTerm hangul="품새 채점" romanization="Poomsae Chaejeom" size="xs" />
            </div>
            <h3 className="mt-1 font-display-regal text-2xl font-bold text-hanji">
              {pick({
                zh: '准确度 4.00 + 表现力 6.00 官方评分标尺',
                en: 'Official 10.00-Point Judge Evaluation Rubric',
                ko: '정확성 4.00 + 표현성 6.00 공식 심사 기준',
              })}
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
            {pick({
              zh: '前往 3D 品势演练场',
              en: 'Open 3D Poomsae Arena',
              ko: '3D 품새 아레나 열기',
            })}
          </button>
        </div>

        {/* Visual 4.00 / 6.00 Split Meter */}
        <div className="mb-6 rounded-xl border border-white/10 bg-dojang-deep/90 p-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-score text-xs font-bold sm:text-sm">
            <span className="text-chung-bright">
              {pick({
                zh: '准确度 · 정확성 (4.00 分 — 40%)',
                en: 'ACCURACY · 정확성 (4.00 PTS — 40%)',
                ko: '정확성 · ACCURACY (4.00점 — 40%)',
              })}
            </span>
            <span className="text-gold-bright">
              {pick({
                zh: '表现力 · 표현성 (6.00 分 — 60%)',
                en: 'PRESENTATION · 표현성 (6.00 PTS — 60%)',
                ko: '표현성 · PRESENTATION (6.00점 — 60%)',
              })}
            </span>
          </div>
          <div className="flex h-5 overflow-hidden rounded-full bg-white/5">
            <div
              className="flex items-center justify-center truncate bg-gradient-to-r from-chung to-chung-bright px-1 font-score text-[10px] font-bold text-white"
              style={{ width: '40%' }}
            >
              4.00
            </div>
            <div
              className="flex items-center justify-center truncate border-l border-obsidian/60 bg-gradient-to-r from-[#D99B1F] to-gold px-1 font-score text-[10px] font-bold text-obsidian"
              style={{ width: '20%' }}
            >
              <span className="sm:hidden">2.0</span>
              <span className="hidden sm:inline">
                {pick({ zh: '2.00 速度力量', en: '2.00 Speed', ko: '2.00 숙련도' })}
              </span>
            </div>
            <div
              className="flex items-center justify-center truncate border-l border-obsidian/60 bg-gradient-to-r from-gold to-gold-bright px-1 font-score text-[10px] font-bold text-obsidian"
              style={{ width: '20%' }}
            >
              <span className="sm:hidden">2.0</span>
              <span className="hidden sm:inline">
                {pick({ zh: '2.00 节奏缓急', en: '2.00 Rhythm', ko: '2.00 리듬' })}
              </span>
            </div>
            <div
              className="flex items-center justify-center truncate border-l border-obsidian/60 bg-gradient-to-r from-hong to-hong-bright px-1 font-score text-[10px] font-bold text-white"
              style={{ width: '20%' }}
            >
              <span className="sm:hidden">2.0</span>
              <span className="hidden sm:inline">
                {pick({ zh: '2.00 气势眼神', en: '2.00 Energy', ko: '2.00 기백' })}
              </span>
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Accuracy Deductions */}
          <div className="space-y-3">
            <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-chung-bright">
              <Gavel className="h-4 w-4" />
              {pick({
                zh: '准确度扣分项（基准 4.00，最低 0.00）',
                en: 'Accuracy Deductions (Starts at 4.00, floor 0.00)',
                ko: '정확성 감점 기준 (4.00점 만점, 최저 0.00)',
              })}
            </h4>
            {accuracyGuides.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/10 bg-dojang-deep/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-hanji">
                    {pick({ zh: item.titleZh, en: item.title, ko: item.titleKo })}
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
                  {pick({
                    zh: item.descriptionZh,
                    en: item.description,
                    ko: item.descriptionKo,
                  })}
                </p>
                <ul className="mt-2.5 space-y-1">
                  {pickList({
                    zh: item.examplesZh,
                    en: item.examples,
                    ko: item.examplesKo,
                  }).map((ex, i) => (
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
              {pick({
                zh: '表现力三大评分维度（总分 6.00）',
                en: 'Presentation Pillars (Total 6.00)',
                ko: '표현성 3대 평가 항목 (총 6.00점)',
              })}
            </h4>
            {presentationGuides.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/10 bg-dojang-deep/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-hanji">
                    {pick({ zh: item.titleZh, en: item.title, ko: item.titleKo })}
                  </span>
                  <span className="rounded-full bg-gold/20 px-2.5 py-0.5 font-score text-xs font-bold text-gold-bright">
                    {item.points}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-hanji-muted">
                  {pick({
                    zh: item.descriptionZh,
                    en: item.description,
                    ko: item.descriptionKo,
                  })}
                </p>
                <ul className="mt-2.5 space-y-1">
                  {pickList({
                    zh: item.examplesZh,
                    en: item.examples,
                    ko: item.examplesKo,
                  }).map((ex, i) => (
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
      <section className="hud-card rounded-2xl p-4 sm:p-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-jade">
              <span>
                {pick({
                  zh: '主裁判标准韩语口令板',
                  en: 'Center Referee Commands',
                  ko: '주심 공식 한국어 구령',
                })}
              </span>
              <KoreanTerm hangul="심판 구령" romanization="Simpan Guryeong" size="xs" />
            </div>
            <h3 className="mt-1 font-display-regal text-xl font-bold text-hanji">
              {pick({
                zh: '全赛场韩语口令与手势对照（点击发音）',
                en: 'Interactive Korean Competition Commands',
                ko: '경기장 공식 구령 및 수신호 (클릭 발음)',
              })}
            </h3>
          </div>
          <span className="text-xs text-hanji-muted">
            {pick({
              zh: '点击任意韩语口令按钮即时朗读标准发音',
              en: 'Click any Korean term badge to hear official pronunciation',
              ko: '각 구령을 클릭하면 표준 한국어 발음이 재생됩니다',
            })}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {refereeCommands.map((cmd) => (
            <div
              key={cmd.id}
              className="rounded-xl border border-white/10 bg-dojang-deep/80 p-4 text-left transition hover:border-jade/45 hover:bg-dojang-elevated/80"
            >
              <div className="flex items-start justify-between gap-2">
                <KoreanTerm
                  hangul={cmd.hangul}
                  romanization={cmd.romanization}
                  size="md"
                  variant="pill"
                />
              </div>
              <p className="mt-2.5 text-sm font-bold text-jade">
                {pick({
                  zh: cmd.chinese,
                  en: cmd.english,
                  ko: cmd.hangul,
                })}
              </p>
              <p className="mt-1 text-xs text-hanji-muted">
                {pick({
                  zh: cmd.contextZh,
                  en: cmd.context,
                  ko: cmd.contextKo,
                })}
              </p>
              <p className="mt-2 border-t border-white/5 pt-2 text-[11px] text-chung-bright/90">
                {pick({ zh: '手势：', en: 'Signal: ', ko: '수신호: ' })}
                {pick({
                  zh: cmd.handSignalZh,
                  en: cmd.handSignal,
                  ko: cmd.handSignalKo,
                })}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default WtRulebookReference;
