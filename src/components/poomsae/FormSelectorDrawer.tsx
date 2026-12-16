import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, ChevronDown, ChevronUp, Flame, Search, Sparkles, Star } from 'lucide-react';
import type { PoomsaeForm, PoomsaeRecord } from '../../types/taekwondo';
import { BELT_VISUALS } from '../../store/useDojangStore';

export interface FormSelectorDrawerProps {
  forms: PoomsaeForm[];
  selectedFormId: string;
  poomsaeRecords: Record<string, PoomsaeRecord>;
  onSelectForm: (formId: string) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
}

export const FormSelectorDrawer: React.FC<FormSelectorDrawerProps> = ({
  forms,
  selectedFormId,
  poomsaeRecords,
  onSelectForm,
  isOpen,
  onToggleOpen,
}) => {
  const [tierFilter, setTierFilter] = useState<'all' | 'taegeuk' | 'dan'>('all');
  const [query, setQuery] = useState('');

  const taegeukForms = useMemo(() => forms.filter((f) => f.tier === 'taegeuk'), [forms]);
  const danForms = useMemo(() => forms.filter((f) => f.tier === 'dan'), [forms]);

  const totalStarsEarned = useMemo(
    () =>
      forms.reduce((acc, f) => acc + (poomsaeRecords[f.id]?.stars ?? 0), 0),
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
        f.nameKo.includes(query) ||
        f.nameRoman.toLowerCase().includes(q) ||
        f.requiredBeltLabel.toLowerCase().includes(q) ||
        (f.trigram?.romanization.toLowerCase().includes(q) ?? false) ||
        (f.trigram?.element.toLowerCase().includes(q) ?? false)
    );
  };

  const visibleTaegeuk = tierFilter === 'dan' ? [] : filterList(taegeukForms);
  const visibleDan = tierFilter === 'taegeuk' ? [] : filterList(danForms);

  const renderFormCard = (form: PoomsaeForm) => {
    const isActive = form.id === selectedFormId;
    const record = poomsaeRecords[form.id];
    const belt = BELT_VISUALS[form.beltRankId];
    const stars = record?.stars ?? 0;

    return (
      <button
        key={form.id}
        type="button"
        onClick={() => {
          onSelectForm(form.id);
          onToggleOpen();
        }}
        className={`group text-left rounded-xl p-3 border transition-all duration-200 relative overflow-hidden ${
          isActive
            ? 'bg-gradient-to-br from-[#1E6BFF]/22 via-[#172030] to-[#111722] border-[#F0B93A]/70 shadow-[0_0_24px_-8px_rgba(240,185,58,0.45)]'
            : 'bg-[#111722]/85 border-white/10 hover:border-[#F0B93A]/40 hover:bg-[#172030]/90'
        }`}
      >
        {/* Top Belt Accent Bar */}
        <div
          className="absolute top-0 left-0 right-0 h-1 belt-fabric"
          style={{
            backgroundColor: belt?.primaryColor ?? '#1E6BFF',
          }}
        />
        {belt?.stripeColor && (
          <div
            className="absolute top-0 right-4 w-5 h-1"
            style={{ backgroundColor: belt.stripeColor }}
          />
        )}

        <div className="flex items-start justify-between gap-2 pt-1">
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
                <span>{form.nameEn}</span>
                {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-[#F0B93A] shrink-0" />}
              </div>
              <div className="text-[11px] font-korean text-[#A9B2C3] truncate">
                {form.nameKo} · {form.trigram ? `${form.trigram.romanization} (${form.trigram.element})` : form.requiredBeltLabel}
              </div>
            </div>
          </div>

          <span className="font-score text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[#A9B2C3] shrink-0">
            {form.movementCount}m
          </span>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-white/5">
          {/* Stars */}
          <div className="flex items-center gap-0.5">
            {[1, 2, 3].map((idx) => (
              <Star
                key={idx}
                className={`w-3.5 h-3.5 ${
                  idx <= stars
                    ? 'fill-[#F0B93A] text-[#F0B93A]'
                    : 'text-white/15'
                }`}
              />
            ))}
          </div>

          {/* Best Score / Belt Pill */}
          <div className="flex items-center gap-2">
            {record ? (
              <span className="font-score text-xs font-bold text-[#22C58B]">
                {record.bestScore.toFixed(2)}
                <span className="text-[10px] text-[#A9B2C3] font-normal">/10</span>
              </span>
            ) : (
              <span className="text-[10px] uppercase tracking-wider text-[#A9B2C3]/70">
                Unscored
              </span>
            )}
          </div>
        </div>
      </button>
    );
  };

  if (!selectedForm) return null;

  const activeBelt = BELT_VISUALS[selectedForm.beltRankId];
  const activeRecord = poomsaeRecords[selectedForm.id];

  return (
    <div className="hud-card rounded-2xl border border-white/10 overflow-hidden">
      {/* Compact Selected Form Bar + Expand Toggle */}
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleOpen}
            className="flex items-center gap-3 text-left group min-w-0"
          >
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1E6BFF]/25 to-[#F0B93A]/20 border border-[#F0B93A]/40 flex items-center justify-center font-korean text-xl font-bold text-[#F0B93A] shrink-0 shadow-inner">
              {selectedForm.trigram?.symbol ?? selectedForm.yeonmuseonGlyph}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base sm:text-lg font-bold text-[#F5F2EB] tracking-tight group-hover:text-[#F0B93A] transition-colors">
                  {selectedForm.nameEn}
                </span>
                <span className="font-korean text-sm text-[#F0B93A]/90 font-semibold">
                  {selectedForm.nameKo}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/15 bg-white/5 text-[#F5F2EB]"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/30"
                    style={{ backgroundColor: activeBelt?.primaryColor ?? '#F3F4F6' }}
                  />
                  {selectedForm.requiredBeltLabel}
                </span>
              </div>
              <div className="text-xs text-[#A9B2C3] flex items-center gap-2.5 flex-wrap mt-0.5">
                <span className="font-score text-[#F5F2EB]/90">
                  {selectedForm.movementCount} Movements
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-[#F0B93A]">
                  <Flame className="w-3 h-3" />
                  Kihap #{selectedForm.kihapSteps.join(', #')}
                </span>
                {selectedForm.trigram && (
                  <>
                    <span>•</span>
                    <span>
                      {selectedForm.trigram.romanization} ({selectedForm.trigram.element} — {selectedForm.trigram.meaning})
                    </span>
                  </>
                )}
              </div>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-3 ml-auto">
          {/* Active Form Personal Best */}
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
              <div className="text-[9px] uppercase tracking-wider text-[#A9B2C3]">Best WT</div>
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
            <span>All 17 Forms</span>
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
          {/* Filter + Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/10">
              {(
                [
                  { id: 'all', label: `All Kukkiwon (${forms.length})` },
                  { id: 'taegeuk', label: `Taegeuk 1–8 (${taegeukForms.length})` },
                  { id: 'dan', label: `Black Belt Dan (${danForms.length})` },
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

            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-[#A9B2C3] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Taegeuk, Koryo, Water..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EB] placeholder:text-[#A9B2C3]/60 focus:outline-none focus:border-[#F0B93A]/60"
              />
            </div>
          </div>

          {/* Taegeuk Section */}
          {visibleTaegeuk.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#4C8DFF]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Taegeuk Geup Curriculum (태극 품새 1–8장)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {visibleTaegeuk.map(renderFormCard)}
              </div>
            </div>
          )}

          {/* Black Belt Dan Section */}
          {visibleDan.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#F0B93A]">
                <Award className="w-3.5 h-3.5" />
                <span>Yudanja Black Belt Dan Forms (유단자 품새 · 1st–9th Dan)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
                {visibleDan.map(renderFormCard)}
              </div>
            </div>
          )}

          {visibleTaegeuk.length === 0 && visibleDan.length === 0 && (
            <div className="text-center py-6 text-xs text-[#A9B2C3]">
              No Kukkiwon Poomsae matched &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FormSelectorDrawer;
