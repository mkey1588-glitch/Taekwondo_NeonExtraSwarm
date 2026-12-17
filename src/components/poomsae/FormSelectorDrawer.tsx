import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, ChevronDown, ChevronUp, Flame, Search, Sparkles, Star } from 'lucide-react';
import type { PoomsaeForm, PoomsaeRecord } from '../../types/taekwondo';
import { BELT_VISUALS, type BeltVisualSpec } from '../../store/useDojangStore';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import { POOMSAE_UI, getBeltShortLabel, getFormBeltLabel, getFormName } from './poomsaeCopy';

export interface FormSelectorDrawerProps {
  forms: PoomsaeForm[];
  selectedFormId: string;
  poomsaeRecords: Record<string, PoomsaeRecord>;
  onSelectForm: (formId: string) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
}

function renderBeltTopBar(belt: BeltVisualSpec | undefined) {
  if (!belt) {
    return <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#1E6BFF]" />;
  }
  return (
    <div
      className="absolute top-0 left-0 right-0 h-1.5 belt-fabric overflow-hidden"
      style={{ backgroundColor: belt.primaryColor }}
    >
      {belt.stripeStyle === 'center-stripe' && belt.stripeColor && (
        <div
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px]"
          style={{ backgroundColor: belt.stripeColor }}
        />
      )}
      {belt.stripeStyle === 'half-split' && belt.secondaryColor && (
        <div
          className="absolute inset-x-0 bottom-0 h-1/2"
          style={{ backgroundColor: belt.secondaryColor }}
        />
      )}
      {belt.stripeStyle === 'dan-bars' && (
        <div className="absolute right-2 inset-y-0 flex items-center gap-0.5">
          {Array.from({ length: Math.min(belt.danBars ?? 1, 5) }).map((_, idx) => (
            <span key={idx} className="w-1 h-full bg-[#F0B93A]" />
          ))}
        </div>
      )}
    </div>
  );
}

export const FormSelectorDrawer: React.FC<FormSelectorDrawerProps> = ({
  forms,
  selectedFormId,
  poomsaeRecords,
  onSelectForm,
  isOpen,
  onToggleOpen,
}) => {
  const { locale, t } = useI18n();
  const ui = POOMSAE_UI[locale];
  const [tierFilter, setTierFilter] = useState<'all' | 'taegeuk' | 'dan'>('all');
  const [query, setQuery] = useState('');

  const taegeukForms = useMemo(() => forms.filter((f) => f.tier === 'taegeuk'), [forms]);
  const danForms = useMemo(() => forms.filter((f) => f.tier === 'dan'), [forms]);

  const totalStarsEarned = useMemo(
    () => forms.reduce((acc, f) => acc + (poomsaeRecords[f.id]?.stars ?? 0), 0),
    [forms, poomsaeRecords]
  );

  const selectedForm = useMemo(
    () => forms.find((f) => f.id === selectedFormId) ?? forms[0],
    [forms, selectedFormId]
  );

  const filterList = (list: PoomsaeForm[]) => {
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter(
      (f) =>
        f.nameEn.toLowerCase().includes(q) ||
        (f.nameZh?.toLowerCase().includes(q) ?? false) ||
        f.nameKo.includes(query) ||
        f.nameRoman.toLowerCase().includes(q) ||
        f.requiredBeltLabel.toLowerCase().includes(q) ||
        (f.requiredBeltLabelZh?.toLowerCase().includes(q) ?? false) ||
        (f.trigram?.romanization.toLowerCase().includes(q) ?? false) ||
        (f.trigram?.element.toLowerCase().includes(q) ?? false) ||
        (f.trigram?.elementZh?.toLowerCase().includes(q) ?? false)
    );
  };

  const visibleTaegeuk = tierFilter === 'dan' ? [] : filterList(taegeukForms);
  const visibleDan = tierFilter === 'taegeuk' ? [] : filterList(danForms);

  const renderFormCard = (form: PoomsaeForm) => {
    const isActive = form.id === selectedFormId;
    const record = poomsaeRecords[form.id];
    const belt = BELT_VISUALS[form.beltRankId];
    const stars = record?.stars ?? 0;
    const displayName = getFormName(form, locale);
    const trigramSub = form.trigram
      ? locale === 'zh'
        ? `${form.trigram.zh || form.trigram.romanization} (${form.trigram.elementZh || form.trigram.element})`
        : locale === 'ko'
        ? `${form.trigram.hangul} (${form.trigram.elementKo || form.trigram.element})`
        : `${form.trigram.romanization} (${form.trigram.element})`
      : getBeltShortLabel(belt, locale);

    return (
      <div
        key={form.id}
        role="button"
        tabIndex={0}
        onClick={() => {
          onSelectForm(form.id);
          onToggleOpen();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectForm(form.id);
            onToggleOpen();
          }
        }}
        className={`group text-left rounded-xl p-3 border transition-all duration-200 relative overflow-hidden cursor-pointer ${
          isActive
            ? 'bg-gradient-to-br from-[#1E6BFF]/22 via-[#172030] to-[#111722] border-[#F0B93A]/70 shadow-[0_0_24px_-8px_rgba(240,185,58,0.45)]'
            : 'bg-[#111722]/85 border-white/10 hover:border-[#F0B93A]/40 hover:bg-[#172030]/90'
        }`}
      >
        {renderBeltTopBar(belt)}

        <div className="flex items-start justify-between gap-2 pt-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-korean text-base font-bold shrink-0 border ${
                form.tier === 'dan'
                  ? 'bg-[#F0B93A]/15 border-[#F0B93A]/35 text-[#F0B93A]'
                  : 'bg-[#1E6BFF]/15 border-[#1E6BFF]/35 text-[#93C5FD]'
              }`}
            >
              {form.trigram?.symbol ?? form.yeonmuseonGlyph}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#F5F2EB] truncate flex items-center gap-1.5">
                <span className="truncate">{displayName}</span>
                {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-[#F0B93A] shrink-0" />}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                <KoreanTerm hangul={form.nameKo} size="xs" variant="inline" />
                <span className="text-[11px] text-[#A9B2C3] truncate">{trigramSub}</span>
              </div>
            </div>
          </div>

          <span className="font-score text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[#A9B2C3] shrink-0">
            {t('common.moves', { count: form.movementCount })}
          </span>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-white/5">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3].map((idx) => (
              <Star
                key={idx}
                className={`w-3.5 h-3.5 ${
                  idx <= stars ? 'fill-[#F0B93A] text-[#F0B93A]' : 'text-white/15'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {record ? (
              <span className="font-score text-xs font-bold text-[#22C58B]">
                {record.bestScore.toFixed(2)}
                <span className="text-[10px] text-[#A9B2C3] font-normal">/10</span>
              </span>
            ) : (
              <span className="text-[10px] uppercase tracking-wider text-[#A9B2C3]/70">
                {t('common.unscored')}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (!selectedForm) return null;

  const activeBelt = BELT_VISUALS[selectedForm.beltRankId];
  const activeRecord = poomsaeRecords[selectedForm.id];

  return (
    <div className="hud-card rounded-2xl border border-white/10 overflow-hidden">
      {/* Compact Selected Form Bar */}
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            role="button"
            tabIndex={0}
            onClick={onToggleOpen}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggleOpen();
              }
            }}
            className="flex items-center gap-3 text-left group min-w-0 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1E6BFF]/25 to-[#F0B93A]/20 border border-[#F0B93A]/40 flex items-center justify-center font-korean text-xl font-bold text-[#F0B93A] shrink-0 shadow-inner">
              {selectedForm.trigram?.symbol ?? selectedForm.yeonmuseonGlyph}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base sm:text-lg font-bold text-[#F5F2EB] tracking-tight group-hover:text-[#F0B93A] transition-colors">
                  {getFormName(selectedForm, locale)}
                </span>
                <KoreanTerm
                  hangul={selectedForm.nameKo}
                  romanization={locale === 'en' ? selectedForm.nameRoman : undefined}
                  size="sm"
                  variant="pill"
                />
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-white/15 bg-white/5 text-[#F5F2EB]">
                  <span
                    className="relative w-3.5 h-2.5 rounded-sm border border-white/30 overflow-hidden inline-block"
                    style={{ backgroundColor: activeBelt?.primaryColor ?? '#F3F4F6' }}
                  >
                    {activeBelt?.stripeStyle === 'center-stripe' && activeBelt.stripeColor && (
                      <span
                        className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px]"
                        style={{ backgroundColor: activeBelt.stripeColor }}
                      />
                    )}
                    {activeBelt?.stripeStyle === 'half-split' && activeBelt.secondaryColor && (
                      <span
                        className="absolute inset-x-0 bottom-0 h-1/2"
                        style={{ backgroundColor: activeBelt.secondaryColor }}
                      />
                    )}
                  </span>
                  <span>{getFormBeltLabel(selectedForm, locale)}</span>
                </span>
              </div>
              <div className="text-xs text-[#A9B2C3] flex items-center gap-2.5 flex-wrap mt-0.5">
                <span className="font-score text-[#F5F2EB]/90">
                  {t('common.moves', { count: selectedForm.movementCount })}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-[#F0B93A]">
                  <Flame className="w-3 h-3" />
                  {ui.kihapPrefix} #{selectedForm.kihapSteps.join(', #')}
                </span>
                {selectedForm.trigram && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <KoreanTerm hangul={selectedForm.trigram.hangul} size="xs" variant="inline" />
                      <span>
                        {locale === 'zh'
                          ? `${selectedForm.trigram.zh || selectedForm.trigram.romanization} (${selectedForm.trigram.elementZh || selectedForm.trigram.element})`
                          : locale === 'ko'
                          ? selectedForm.trigram.elementKo || selectedForm.trigram.element
                          : `${selectedForm.trigram.romanization} (${selectedForm.trigram.element})`}
                      </span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 ml-auto">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3].map((idx) => (
                <Star
                  key={idx}
                  className={`w-3.5 h-3.5 ${
                    idx <= (activeRecord?.stars ?? 0)
                      ? 'fill-[#F0B93A] text-[#F0B93A]'
                      : 'text-white/15'
                  }`}
                />
              ))}
            </div>
            <div className="text-right">
              <div className="text-[9px] uppercase tracking-wider text-[#A9B2C3]">{ui.bestWt}</div>
              <div className="font-score text-xs font-bold text-[#F5F2EB]">
                {activeRecord ? `${activeRecord.bestScore.toFixed(2)}` : '—'}
                <span className="text-[10px] text-[#A9B2C3]">/10.00</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleOpen}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F0B93A]/15 hover:bg-[#F0B93A]/25 border border-[#F0B93A]/40 text-[#F0B93A] text-xs font-semibold transition-all cursor-pointer"
          >
            <Award className="w-4 h-4" />
            <span>{ui.allFormsBtn}</span>
            <span className="font-score text-[11px] bg-black/30 px-1.5 py-0.5 rounded text-[#F5F2EB]">
              {totalStarsEarned}/{forms.length * 3}★
            </span>
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expandable 17-Form Kukkiwon Library Drawer */}
      {isOpen && (
        <div className="border-t border-white/10 px-4 py-4 bg-[#0B101A]/95 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/10">
                {(
                  [
                    { id: 'all', label: `${ui.filterAll} (${forms.length})` },
                    { id: 'taegeuk', label: `${ui.filterTaegeuk} (${taegeukForms.length})` },
                    { id: 'dan', label: `${ui.filterDan} (${danForms.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTierFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      tierFilter === tab.id
                        ? 'bg-[#1E6BFF] text-white shadow-[0_0_14px_-3px_rgba(30,107,255,0.65)]'
                        : 'text-[#A9B2C3] hover:text-[#F5F2EB]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#22C58B]/12 border border-[#22C58B]/35 text-[11px] font-semibold text-[#6EE7B7]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t('poomsae.full17Badge')}</span>
              </span>
            </div>

            <div className="relative w-full sm:flex-1 sm:max-w-xs min-w-0">
              <Search className="w-3.5 h-3.5 text-[#A9B2C3] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={ui.searchPlaceholder}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EB] placeholder:text-[#A9B2C3]/60 focus:outline-none focus:border-[#F0B93A]/60"
              />
            </div>
          </div>

          {visibleTaegeuk.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#4C8DFF]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.taegeukSection}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {visibleTaegeuk.map(renderFormCard)}
              </div>
            </div>
          )}

          {visibleDan.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#F0B93A]">
                <Award className="w-3.5 h-3.5" />
                <span>{ui.danSection}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
                {visibleDan.map(renderFormCard)}
              </div>
            </div>
          )}

          {visibleTaegeuk.length === 0 && visibleDan.length === 0 && (
            <div className="text-center py-6 text-xs text-[#A9B2C3]">
              {ui.noFormsMatch}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FormSelectorDrawer;
