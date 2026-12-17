import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Download,
  Edit3,
  Play,
  Printer,
  Sparkles,
  X,
} from 'lucide-react';
import type { BeltRank, Locale, SimsaCertificate } from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import { KoreanTerm } from '../common/KoreanTerm';
import { BeltVisual } from './BeltVisual';

export interface BeltCeremonyModalProps {
  certificate: SimsaCertificate | null;
  belt: BeltRank | null;
  isNewPromotion?: boolean;
  xpAwarded?: number;
  playerName: string;
  onUpdatePlayerName: (name: string) => void;
  onClose: () => void;
  onTrainPoomsae?: (formId: string) => void;
}

/**
 * Generates a localized high-resolution PNG of the Kukkiwon-inspired certificate
 * directly on an offscreen HTML5 Canvas.
 */
function downloadCertificatePng(
  cert: SimsaCertificate,
  belt: BeltRank,
  displayName: string,
  locale: Locale
) {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isDan = belt.tier === 'dan';

  const bg = ctx.createLinearGradient(0, 0, 1400, 960);
  bg.addColorStop(0, '#FCF8EE');
  bg.addColorStop(0.5, '#F5EFE0');
  bg.addColorStop(1, '#EFE6D2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1400, 960);

  // Subtle center Taegeuk watermark
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.beginPath();
  ctx.arc(700, 480, 220, 0, Math.PI * 2);
  ctx.fillStyle = '#1E6BFF';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(700, 480, 220, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#E63946';
  ctx.fill();
  ctx.restore();

  // Ornate borders
  ctx.strokeStyle = '#111722';
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 36, 1328, 888);

  ctx.strokeStyle = '#C99420';
  ctx.lineWidth = 4;
  ctx.strokeRect(56, 56, 1288, 848);

  ctx.strokeStyle = 'rgba(201, 148, 32, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(70, 70, 1260, 820);

  const corners = [
    [70, 70],
    [1330, 70],
    [70, 890],
    [1330, 890],
  ];
  ctx.fillStyle = '#C99420';
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#556070';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`NO. ${cert.certificateNo}`, 110, 124);

  ctx.textAlign = 'right';
  const dateLocale =
    locale === 'zh' ? 'zh-CN' : locale === 'ko' ? 'ko-KR' : 'en-US';
  const dateStr = new Date(cert.passedAt).toLocaleDateString(dateLocale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  ctx.fillText(dateStr.toUpperCase(), 1290, 124);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#B88318';
  ctx.font = '700 26px "Noto Sans KR", "Noto Sans SC", sans-serif';
  ctx.fillText(
    isDan ? '국 기 원  승 단  합 격 증  (단 증)' : '국 기 원  승 급  합 격 증  (급 증)',
    700,
    190
  );

  ctx.fillStyle = '#111722';
  ctx.font = '700 48px "Cinzel", "Noto Sans SC", "Noto Sans KR", serif';
  ctx.fillText(
    locale === 'zh'
      ? isDan
        ? '国技院风格黑带晋段合格证书'
        : '国技院风格跆拳道晋级合格证书'
      : locale === 'ko'
        ? isDan
          ? '국기원 공인 승단 합격증'
          : '국기원 공인 승급 합격증'
        : 'CERTIFICATE OF RANK PROMOTION',
    700,
    255
  );

  const lineGrad = ctx.createLinearGradient(340, 282, 1060, 282);
  lineGrad.addColorStop(0, '#1E6BFF');
  lineGrad.addColorStop(0.5, '#C99420');
  lineGrad.addColorStop(1, '#E63946');
  ctx.fillStyle = lineGrad;
  ctx.fillRect(340, 280, 720, 4);

  ctx.fillStyle = '#4B5563';
  ctx.font = '500 22px "Outfit", "Noto Sans SC", "Noto Sans KR", sans-serif';
  ctx.fillText(
    locale === 'zh'
      ? '兹 证 明 修 习 生'
      : locale === 'ko'
        ? '위 수련생은'
        : 'THIS HEREBY CERTIFIES THAT',
    700,
    345
  );

  ctx.fillStyle = '#090C12';
  ctx.font = '700 60px "Cinzel", "Noto Sans SC", "Noto Sans KR", serif';
  ctx.fillText(displayName, 700, 425);

  ctx.fillStyle = '#4B5563';
  ctx.font = '500 21px "Outfit", "Noto Sans SC", "Noto Sans KR", sans-serif';
  if (locale === 'zh') {
    ctx.fillText('已顺利通过国技院技术理论、品势顺序与 WT 竞技三审官综合考核', 700, 485);
    ctx.fillText('特 予 授 予 正 式 跆 拳 道 级 / 段 位', 700, 520);
  } else if (locale === 'ko') {
    ctx.fillText('국기원 기술 이론 · 품새 검증 · WT 겨루기 3인 심사위원 평가를 통과하여', 700, 485);
    ctx.fillText('아래의 공식 품/급/단위를 수여함을 증명합니다', 700, 520);
  } else {
    ctx.fillText(
      'HAS SATISFIED THE KUKKIWON TECHNICAL, POOMSAE & WT KYORUGI SIMSA BOARD',
      700,
      485
    );
    ctx.fillText('AND IS OFFICIALLY CONFERRED THE RANK OF', 700, 520);
  }

  ctx.fillStyle = '#111722';
  ctx.fillRect(260, 552, 880, 128);
  ctx.strokeStyle = '#C99420';
  ctx.lineWidth = 3;
  ctx.strokeRect(260, 552, 880, 128);

  ctx.fillStyle = '#F0B93A';
  ctx.font = '700 34px "Noto Sans KR", "Noto Sans SC", sans-serif';
  ctx.fillText(belt.koreanName, 700, 606);

  ctx.fillStyle = '#F5F2EB';
  ctx.font = '700 28px "Cinzel", "Noto Sans SC", "Noto Sans KR", serif';
  const rankLine =
    locale === 'zh'
      ? `${belt.shortNameZh ?? belt.chineseName ?? belt.shortName} (${belt.shortName.toUpperCase()})`
      : `${belt.shortName.toUpperCase()} · ${belt.englishName.toUpperCase()}`;
  ctx.fillText(rankLine, 700, 654);

  ctx.fillStyle = '#1E293B';
  ctx.font = '600 20px "JetBrains Mono", "Noto Sans SC", monospace';
  ctx.fillText(
    locale === 'zh'
      ? `三审官综合评审成绩：${cert.scorePercent}% · 一致通过`
      : locale === 'ko'
        ? `심사위원회 종합 평가 점수: ${cert.scorePercent}% · 전원 합격`
        : `SIMSA BOARD EVALUATION SCORE: ${cert.scorePercent}%  ·  UNANIMOUS PASS`,
    700,
    725
  );

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(220, 822);
  ctx.lineTo(540, 822);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(860, 822);
  ctx.lineTo(1180, 822);
  ctx.stroke();

  ctx.fillStyle = '#111722';
  ctx.font = '700 19px "Cinzel", "Noto Sans SC", "Noto Sans KR", serif';
  ctx.fillText(
    locale === 'zh' ? '首席晋级评审官' : locale === 'ko' ? '수석 심사위원장' : 'GRANDMASTER EXAMINER',
    380,
    852
  );
  ctx.fillText(
    locale === 'zh' ? '国技院新道馆评审委员会' : locale === 'ko' ? '국기원 네오 도장 심사위원회' : 'KUKKIWON NEO-DOJANG BOARD',
    1020,
    852
  );

  // Crimson Korean Dojang Stamp Seal (도장)
  ctx.save();
  ctx.translate(700, 810);
  ctx.strokeStyle = '#C81E2B';
  ctx.fillStyle = 'rgba(200, 30, 43, 0.1)';
  ctx.lineWidth = 4;
  ctx.fillRect(-42, -42, 84, 84);
  ctx.strokeRect(-42, -42, 84, 84);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-35, -35, 70, 70);
  ctx.fillStyle = '#C81E2B';
  ctx.font = '900 22px "Noto Sans KR", serif';
  ctx.fillText('국기', 0, -6);
  ctx.fillText('원인', 0, 26);
  ctx.restore();

  const link = document.createElement('a');
  link.download = `kukkiwon-certificate-${belt.id}-${cert.certificateNo}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export const BeltCeremonyModal: React.FC<BeltCeremonyModalProps> = ({
  certificate,
  belt,
  isNewPromotion = false,
  xpAwarded,
  playerName,
  onUpdatePlayerName,
  onClose,
  onTrainPoomsae,
}) => {
  const { locale, pick, pickList, t } = useI18n();
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(playerName);

  useEffect(() => {
    setDraftName(playerName);
  }, [playerName]);

  useEffect(() => {
    if (!certificate || !belt) return;
    if (isNewPromotion) {
      soundEngine.unlockAudio();
      soundEngine.playPromotionFanfare();
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [certificate, belt, isNewPromotion, onClose]);

  if (!certificate || !belt) return null;

  const isDan = belt.tier === 'dan';
  const displayName = draftName.trim() || certificate.playerName || playerName;
  const dateLocale =
    locale === 'zh' ? 'zh-CN' : locale === 'ko' ? 'ko-KR' : 'en-US';
  const formattedDate = new Date(certificate.passedAt).toLocaleDateString(
    dateLocale,
    { year: 'numeric', month: 'long', day: 'numeric' }
  );

  const beltDisplayTitle = pick({
    zh: belt.shortNameZh ?? belt.chineseName ?? `${belt.shortName} · ${belt.englishName}`,
    en: `${belt.shortName} · ${belt.englishName}`,
    ko: belt.koreanName,
  });

  const handleSaveName = () => {
    const clean = draftName.trim() || 'Kukkiwon Challenger';
    setDraftName(clean);
    onUpdatePlayerName(clean);
    setEditingName(false);
    soundEngine.playUiClick();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2.5 sm:p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ceremony-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hud-card relative max-h-[92dvh] w-full max-w-4xl overflow-y-auto overscroll-contain rounded-2xl border border-gold/45 p-4 sm:p-8">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-1.5 rounded-t-2xl" />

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

        {/* Celebration Header */}
        <div className="-mt-8 mb-6 px-8 text-center">
          <div className="mx-auto mb-2 inline-flex items-center gap-2 rounded-full border border-gold/45 bg-gold/15 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-gold-bright">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {isNewPromotion
                ? isDan
                  ? pick({
                      zh: '祝贺升段 · 黑带正式授予',
                      en: '승단 축하 · Black Belt Dan Conferred',
                      ko: '승단 축하 · 공인 단증 수여',
                    })
                  : pick({
                      zh: '祝贺晋级 · 新色带正式授予',
                      en: '승급 축하 · Belt Promotion Conferred',
                      ko: '승급 축하 · 새 띠 승급 수여',
                    })
                : isDan
                  ? pick({
                      zh: '国技院黑带段证档案 · 단증',
                      en: 'Official Dan Rank Certificate · 단증',
                      ko: '공식 유단자 단증 · 단증',
                    })
                  : pick({
                      zh: '国技院色带级证档案 · 급증',
                      en: 'Official Geup Rank Certificate · 급증',
                      ko: '공식 유급자 급증 · 급증',
                    })}
            </span>
          </div>
          <h2
            id="ceremony-title"
            className="font-display-regal text-2xl font-black text-hanji sm:text-3xl"
          >
            {beltDisplayTitle}
          </h2>
          {isNewPromotion && xpAwarded && (
            <p className="mt-1 font-score text-sm font-bold text-jade">
              {pick({
                zh: `+${xpAwarded} 晋级经验值已入账！`,
                en: `+${xpAwarded} Promotion XP Awarded!`,
                ko: `+${xpAwarded} 승급 XP 획득!`,
              })}
            </p>
          )}
        </div>

        {/* Radiant Belt Showcase */}
        <div className="mb-6 flex flex-col items-center justify-center rounded-2xl border border-gold/25 bg-gradient-to-b from-gold/[0.08] via-dojang-deep/90 to-obsidian/90 px-4 py-5">
          <BeltVisual
            belt={belt}
            variant="knotted"
            className="w-full max-w-[340px] animate-float-slow"
          />
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <KoreanTerm
              hangul={belt.koreanName}
              romanization={belt.romanizedName}
              size="sm"
            />
            <span className="text-xs text-hanji-muted">
              · {pick({ zh: belt.titleZh, en: belt.title, ko: belt.titleKo })}
            </span>
          </div>
        </div>

        {/* Kukkiwon-Inspired Digital Certificate (Hanji Paper Styling) */}
        <div className="relative overflow-hidden rounded-xl border-4 border-[#111722] bg-[#FAF5E8] p-1 sm:p-1.5 text-[#111722] shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
          <div className="relative rounded-lg border-2 border-[#C99420] px-3.5 py-5 sm:px-10 sm:py-8">
            <div className="pointer-events-none absolute inset-2 rounded border border-[#C99420]/40" />

            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-48 sm:h-56 sm:w-56 -translate-x-1/2 -translate-y-1/2 opacity-[0.06]"
              aria-hidden="true"
            >
              <circle cx="50" cy="50" r="46" fill="#1E6BFF" />
              <path d="M 4 50 A 46 46 0 0 1 96 50 Z" fill="#E63946" />
              <circle cx="27" cy="50" r="23" fill="#E63946" />
              <circle cx="73" cy="50" r="23" fill="#1E6BFF" />
            </svg>

            <div className="relative flex flex-wrap items-center justify-between gap-2 font-score text-[10px] sm:text-[11px] font-semibold text-[#556070]">
              <span>NO. {certificate.certificateNo}</span>
              <span className="uppercase">{formattedDate}</span>
            </div>

            <div className="relative mt-4 text-center">
              <p className="font-korean text-xs font-bold tracking-[0.16em] text-[#B37E14] sm:text-base sm:tracking-[0.35em]">
                {isDan ? '국기원 승단 합격증 · 단증' : '국기원 승급 합격증 · 급증'}
              </p>
              <h3 className="mt-1 font-display-regal text-lg font-black tracking-wide text-[#0E131D] sm:text-3xl">
                {t('simsa.certHeader')}
              </h3>
              <div className="mx-auto mt-3 h-0.5 w-36 sm:w-48 bg-gradient-to-r from-[#1E6BFF] via-[#C99420] to-[#E63946]" />
            </div>

            {/* Recipient Name (Editable) */}
            <div className="relative mt-6 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#4B5563]">
                {pick({
                  zh: '兹证明修习生',
                  en: 'This Hereby Certifies That',
                  ko: '위 수련생은',
                })}
              </p>

              {editingName ? (
                <div className="mx-auto mt-2 flex max-w-sm items-center justify-center gap-2">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveName();
                    }}
                    maxLength={32}
                    autoFocus
                    className="w-full rounded-lg border-2 border-[#C99420] bg-white px-3 py-1.5 text-center font-display-regal text-lg font-bold text-[#090C12] focus:outline-none"
                    aria-label="Edit candidate name on certificate"
                  />
                  <button
                    type="button"
                    onClick={handleSaveName}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#111722] text-[#F0B93A]"
                    aria-label="Save candidate name"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="mt-1.5 flex items-center justify-center gap-2">
                  <p className="font-display-regal text-2xl font-black text-[#090C12] sm:text-4xl">
                    {displayName}
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditingName(true)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#C99420]/50 bg-[#C99420]/10 px-2 py-0.5 text-[10px] font-bold text-[#8A5F0B] transition hover:bg-[#C99420]/25"
                    title={pick({ zh: '修改证书姓名', en: 'Personalize name', ko: '성명 수정' })}
                  >
                    <Edit3 className="h-3 w-3" />
                    {pick({ zh: '修改', en: 'Edit', ko: '수정' })}
                  </button>
                </div>
              )}

              <p className="mx-auto mt-3 max-w-xl text-xs leading-relaxed text-[#374151]">
                {pick({
                  zh: '在国技院三审官综合评审中展现出精准的技术规范、品势修养与世界跆拳道联盟竞技规则素养，特此授予正式等级：',
                  en: 'has demonstrated technical precision, Poomsae discipline, and World Taekwondo competition judgment before the 3-Judge Simsa Examination Board and is conferred the official rank of',
                  ko: '국기원 3인 심사위원 평가에서 정통 기술·품새·WT 겨루기 규칙 역량을 입증하였기에 아래의 공인 급/단위를 수여합니다:',
                })}
              </p>
            </div>

            {/* Conferred Rank Plaque */}
            <div className="relative mx-auto mt-4 max-w-xl rounded-lg border-2 border-[#C99420] bg-[#111722] px-5 py-4 text-center text-[#F5F2EB]">
              <p className="font-korean text-xl font-bold text-[#F0B93A] sm:text-2xl">
                {belt.koreanName}
              </p>
              <p className="mt-0.5 font-display-regal text-sm font-bold tracking-wider text-[#F5F2EB] sm:text-lg">
                {beltDisplayTitle.toUpperCase()}
              </p>
              <p className="mt-1 font-score text-[11px] text-[#A9B2C3]">
                {pick({
                  zh: `三审官综合得分：${certificate.scorePercent}% · 一致通过`,
                  en: `SIMSA BOARD SCORE: ${certificate.scorePercent}% · UNANIMOUS PASS`,
                  ko: `심사위원회 평가 점수: ${certificate.scorePercent}% · 전원 합격`,
                })}
              </p>
            </div>

            {/* Signatures & Crimson Korean Seal (도장) */}
            <div className="relative mt-6 grid grid-cols-3 items-end gap-2 sm:gap-4 pt-2 text-center">
              <div className="min-w-0">
                <div className="mx-auto w-full max-w-[128px] truncate border-b border-[#334155]/70 pb-1 font-display-regal text-[10px] sm:text-xs italic text-[#1E293B]">
                  {pick({ zh: '首席评审官', en: 'Kukkiwon Chief Judge', ko: '수석 심사위원장' })}
                </div>
                <p className="mt-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#4B5563]">
                  Chief Examiner
                </p>
              </div>

              <div className="flex flex-col items-center">
                <svg
                  viewBox="0 0 84 84"
                  className="h-12 w-12 sm:h-16 sm:w-16 select-none"
                  role="img"
                  aria-label="Crimson Kukkiwon Korean stamp seal"
                >
                  <rect
                    x="4"
                    y="4"
                    width="76"
                    height="76"
                    rx="4"
                    fill="rgba(200, 30, 43, 0.08)"
                    stroke="#C81E2B"
                    strokeWidth="4"
                  />
                  <rect
                    x="10"
                    y="10"
                    width="64"
                    height="64"
                    rx="2"
                    fill="none"
                    stroke="#C81E2B"
                    strokeWidth="1.5"
                  />
                  <text
                    x="42"
                    y="38"
                    textAnchor="middle"
                    fill="#C81E2B"
                    fontSize="21"
                    fontWeight="900"
                    fontFamily="Noto Sans KR, serif"
                    letterSpacing="2"
                  >
                    국기
                  </text>
                  <text
                    x="42"
                    y="66"
                    textAnchor="middle"
                    fill="#C81E2B"
                    fontSize="21"
                    fontWeight="900"
                    fontFamily="Noto Sans KR, serif"
                    letterSpacing="2"
                  >
                    원인
                  </text>
                </svg>
              </div>

              <div className="min-w-0">
                <div className="mx-auto w-full max-w-[128px] truncate border-b border-[#334155]/70 pb-1 font-display-regal text-[10px] sm:text-xs italic text-[#1E293B]">
                  {pick({ zh: '国技院新道馆', en: 'Neo-Dojang Academy', ko: '국기원 네오 도장' })}
                </div>
                <p className="mt-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#4B5563]">
                  Simsa Committee
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Next Curriculum Unlocks */}
        {belt.unlocks.length > 0 && (
          <div className="mt-5 rounded-xl border border-white/10 bg-dojang-deep/80 p-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold">
              <Award className="h-4 w-4" />
              {pick({
                zh: '已解锁新阶段课程与道馆荣誉',
                en: 'Curriculum & Dojang Honors Unlocked',
                ko: '해금된 수련 과정 및 도장 영예',
              })}
            </p>
            <div className="flex flex-wrap gap-2">
              {pickList({
                zh: belt.unlocksZh,
                en: belt.unlocks,
                ko: belt.unlocksKo,
              }).map((u, idx) => (
                <span
                  key={idx}
                  className="rounded-lg border border-gold/25 bg-gold/10 px-2.5 py-1 text-xs font-medium text-gold-bright"
                >
                  {u}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSuccess();
                downloadCertificatePng(certificate, belt, displayName, locale);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold to-[#E2A523] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-obsidian shadow-[0_8px_20px_-6px_rgba(240,185,58,0.65)] transition hover:brightness-110"
            >
              <Download className="h-4 w-4" />
              {pick({
                zh: '下载高清 PNG 证书',
                en: 'Download PNG Certificate',
                ko: 'PNG 합격증 다운로드',
              })}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                window.print();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-hanji transition hover:border-gold/40"
            >
              <Printer className="h-4 w-4 text-gold" />
              {pick({ zh: '打印证书', en: 'Print Certificate', ko: '인쇄하기' })}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {belt.requiredPoomsaeId && onTrainPoomsae && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClapper();
                  onClose();
                  onTrainPoomsae(belt.requiredPoomsaeId!);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-chung/40 bg-chung/15 px-4 py-2.5 text-xs font-bold text-chung-bright hover:bg-chung/25"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {pick({
                  zh: '演练下一阶段 3D 品势',
                  en: 'Train Next 3D Poomsae',
                  ko: '다음 3D 품새 수련',
                })}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-hanji-muted hover:text-hanji"
            >
              {pick({ zh: '返回考级大厅', en: 'Return to Simsa Hall', ko: '심사장으로 돌아가기' })}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BeltCeremonyModal;
