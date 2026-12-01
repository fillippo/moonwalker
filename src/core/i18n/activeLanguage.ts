import {
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  type AppLanguage,
  type TranslationDict,
} from '@/core/i18n/translations';

let currentLanguage: AppLanguage = 'es';

export function isSupportedLanguage(value: unknown): value is AppLanguage {
  return (
    typeof value === 'string' && SUPPORTED_LANGUAGES.some((entry) => entry.code === value)
  );
}

/**
 * Devuelve el idioma activo sincronizado con la tienda Zustand.
 * En entornos de test (Node/Vitest) donde no se ha cambiado explícitamente, devuelve 'es'.
 */
export function getActiveLanguage(): AppLanguage {
  return currentLanguage;
}

export function setActiveLanguage(lang: AppLanguage): void {
  currentLanguage = lang;
}

export function getTranslations(lang: AppLanguage = currentLanguage): TranslationDict {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.es;
}

export function applyLanguageToDocument(lang: AppLanguage): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}
