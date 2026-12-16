import React from 'react';
import type { PageId } from '../../types/taekwondo';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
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
              <div className="font-display-regal text-xs font-bold tracking-[0.16em] text-[#F5F2EB]">
                KUKKIWON NEO-DOJANG ACADEMY
              </div>
              <p className="text-xs text-[#A9B2C3] mt-0.5">
                Aligned with Kukkiwon Poomsae Technical Standards &amp; World Taekwondo (WT) Olympic Competition Rules.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#A9B2C3]">
            {(
              [
                ['hub', 'Dojang Hub'],
                ['poomsae', 'Poomsae Arena'],
                ['kyorugi', 'Kyorugi Octagon'],
                ['codex', 'Technique Codex'],
                ['simsa', 'Simsa Hall'],
              ] as [PageId, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className="hover:text-[#FFD466] transition-colors cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-white/[0.06] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-[#A9B2C3]/75">
          <div className="font-korean flex items-center gap-3">
            <span>예의 (Courtesy)</span>
            <span>·</span>
            <span>염치 (Integrity)</span>
            <span>·</span>
            <span>인내 (Perseverance)</span>
            <span>·</span>
            <span>극기 (Self-Control)</span>
            <span>·</span>
            <span>백절불굴 (Indomitable Spirit)</span>
          </div>
          <div className="font-score text-[11px]">
            WT BEST-OF-3 · 10.00 POOMSAE · 17 KUKKIWON FORMS
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
