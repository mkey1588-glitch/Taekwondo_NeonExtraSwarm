import React from 'react';
import type { PageId } from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

const TENET_LINKS = [
  { hangul: '예의', zh: '礼仪', en: 'Courtesy', ko: '예의' },
  { hangul: '염치', zh: '廉耻', en: 'Integrity', ko: '염치' },
  { hangul: '인내', zh: '忍耐', en: 'Perseverance', ko: '인내' },
  { hangul: '극기', zh: '克己', en: 'Self-Control', ko: '극기' },
  { hangul: '백절불굴', zh: '百折不屈', en: 'Indomitable Spirit', ko: '백절불굴' },
];

export function Footer({ onNavigate }: FooterProps) {
  const { locale, t } = useI18n();

  return (
    <footer className="mt-16 border-t border-white/10 bg-[#070A10]/90">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src="/assets/kukkiwon-emblem.svg"
              alt="Kukkiwon Neo-Dojang"
              className="h-9 w-9 opacity-90"
            />
            <div>
              <div className="font-display-regal text-xs font-bold tracking-[0.14em] text-[#F5F2EB]">
                {t('footer.title')}
              </div>
              <p className="text-xs text-[#A9B2C3] mt-0.5">
                {t('footer.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#A9B2C3]">
            {(
              [
                ['hub', 'nav.hub'],
                ['poomsae', 'nav.poomsae'],
                ['kyorugi', 'nav.kyorugi'],
                ['codex', 'nav.codex'],
                ['simsa', 'nav.simsa'],
              ] as [PageId, string][]
            ).map(([id, key]) => (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className="hover:text-[#FFD466] transition-colors cursor-pointer"
              >
                {t(key)}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-white/[0.06] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 text-[11px] text-[#A9B2C3]/80">
          <div className="flex flex-wrap items-center gap-1.5">
            {TENET_LINKS.map((tenet) => (
              <KoreanTerm
                key={tenet.hangul}
                hangul={tenet.hangul}
                label={
                  locale === 'ko'
                    ? tenet.ko
                    : `${tenet.hangul} (${locale === 'zh' ? tenet.zh : tenet.en})`
                }
                size="xs"
                variant="inline"
              />
            ))}
          </div>
          <div className="font-score text-[11px]">{t('footer.meta')}</div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
