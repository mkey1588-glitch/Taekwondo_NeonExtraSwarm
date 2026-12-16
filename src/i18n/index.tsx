import { useCallback } from 'react';
import type { Locale, LocalizedText } from '../types/taekwondo';
import { useDojangStore } from '../store/useDojangStore';
import { TRANSLATIONS } from './translations';

export { TRANSLATIONS };

export type TranslateVars = Record<string, string | number>;

/**
 * Resolve a LocalizedText object or fallback plain string for a given locale.
 */
export function resolveLocalizedText(
  locale: Locale,
  text: LocalizedText | string | undefined | null
): string {
  if (!text) return '';
  if (typeof text === 'string') return text;
  return text[locale] || text.en || text.zh || text.ko || '';
}

/**
 * Convenience helper for curriculum items with separate optional zh / ko / en fields.
 */
export function pickLocaleField(
  locale: Locale,
  fields: { zh?: string; en: string; ko?: string }
): string {
  if (locale === 'zh') return fields.zh || fields.en;
  if (locale === 'ko') return fields.ko || fields.en;
  return fields.en;
}

/**
 * Convenience helper for localized string arrays (e.g. biomechanics, checkpoints, options).
 */
export function pickLocaleArray(
  locale: Locale,
  fields: { zh?: string[]; en: string[]; ko?: string[] }
): string[] {
  if (locale === 'zh' && fields.zh && fields.zh.length > 0) return fields.zh;
  if (locale === 'ko' && fields.ko && fields.ko.length > 0) return fields.ko;
  return fields.en;
}

/**
 * Primary i18n hook synced directly to useDojangStore's persisted locale.
 * Supports `t(key, vars?)` and `lt(LocalizedText | string)`.
 */
export function useI18n() {
  const { state, setLocale } = useDojangStore();
  const locale = state.locale;

  const t = useCallback(
    (key: string, vars?: TranslateVars): string => {
      const table = TRANSLATIONS[locale] ?? TRANSLATIONS.en;
      let template = table[key] ?? TRANSLATIONS.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          template = template.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        }
      }
      return template;
    },
    [locale]
  );

  const lt = useCallback(
    (text: LocalizedText | string | undefined | null): string =>
      resolveLocalizedText(locale, text),
    [locale]
  );

  const pick = useCallback(
    (fields: { zh?: string; en: string; ko?: string }): string =>
      pickLocaleField(locale, fields),
    [locale]
  );

  const pickList = useCallback(
    (fields: { zh?: string[]; en: string[]; ko?: string[] }): string[] =>
      pickLocaleArray(locale, fields),
    [locale]
  );

  return {
    locale,
    setLocale,
    t,
    lt,
    pick,
    pickList,
  };
}

export default useI18n;
