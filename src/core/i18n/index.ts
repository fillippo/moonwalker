import { useCallback } from 'react';
import {
  applyLanguageToDocument,
  getActiveLanguage,
  getTranslations,
  isSupportedLanguage,
  setActiveLanguage,
} from '@/core/i18n/activeLanguage';
import {
  detectBrowserLanguage,
  getLocaleTag,
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  type AppLanguage,
  type TranslationDict,
} from '@/core/i18n/translations';
import { V12_STRINGS, type V12Strings } from '@/core/i18n/v12Strings';
import { TOUR_STRINGS, type TourStrings, type TourStepCopy } from '@/core/i18n/tourTranslations';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';

export {
  applyLanguageToDocument,
  detectBrowserLanguage,
  getActiveLanguage,
  getLocaleTag,
  getTranslations,
  isSupportedLanguage,
  setActiveLanguage,
  SUPPORTED_LANGUAGES,
  TOUR_STRINGS,
  TRANSLATIONS,
  V12_STRINGS,
};
export type { AppLanguage, TourStepCopy, TourStrings, TranslationDict, V12Strings };

export interface UseI18nResult {
  readonly lang: AppLanguage;
  readonly localeTag: string;
  readonly t: TranslationDict;
  readonly v12: V12Strings;
  readonly tour: TourStrings;
  readonly setLanguage: (lang: AppLanguage) => void;
}

/**
 * Hook ligero y reactivo de internacionalización para componentes de MoonWalker.
 */
export function useI18n(): UseI18nResult {
  const lang = useMoonWalkerStore((s) => s.settings.language);
  const updateSettings = useMoonWalkerStore((s) => s.updateSettings);

  const setLanguage = useCallback(
    (nextLang: AppLanguage) => {
      updateSettings({ language: nextLang });
    },
    [updateSettings],
  );

  return {
    lang,
    localeTag: getLocaleTag(lang),
    t: TRANSLATIONS[lang] ?? TRANSLATIONS.es,
    v12: V12_STRINGS[lang] ?? V12_STRINGS.es,
    tour: TOUR_STRINGS[lang] ?? TOUR_STRINGS.es,
    setLanguage,
  };
}
