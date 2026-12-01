import { AppColors, NightVisionColors } from '@/core/constants/appConstants';
import { getActiveLanguage, getTranslations } from '@/core/i18n/activeLanguage';
import type { AppLanguage } from '@/core/i18n/translations';
import type { ScoreCategory } from '@/domain/models';

export type VisualMode = 'midnight' | 'night-vision';

export interface ScoreVisualMeta {
  readonly category: ScoreCategory;
  readonly label: string;
  readonly shortLabel: string;
  readonly color: string;
  readonly accentColor: string;
  readonly glowColor: string;
  readonly recommendation: string;
}

export const AppTheme = {
  colors: AppColors,
  nightVisionColors: NightVisionColors,
  fonts: {
    display: "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif",
    body: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  },
  radii: {
    sm: '10px',
    md: '16px',
    lg: '22px',
    xl: '28px',
    full: '9999px',
  },
  shadows: {
    card: '0 12px 32px rgba(3, 8, 22, 0.45)',
    moonGlow: '0 0 42px rgba(247, 210, 106, 0.22)',
  },
} as const;

export function getActivePalette(nightVision: boolean) {
  return nightVision ? NightVisionColors : AppColors;
}

/**
 * Escala Semántica y Semáforo UI oficial de Moon Walking Score 2.0.
 * En modo Visión Nocturna sustituye verdes/blancos por rojos de baja luminancia
 * para evitar deslumbrar al usuario en plena oscuridad.
 */
export function getScoreVisualMeta(
  score: number,
  nightVision = false,
  lang: AppLanguage = getActiveLanguage(),
): ScoreVisualMeta {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const palette = getActivePalette(nightVision);
  const labels = getTranslations(lang).scoreLabels;

  if (clamped >= 81) {
    return {
      category: 'excellent',
      label: labels.excellent.label,
      shortLabel: labels.excellent.shortLabel,
      color: palette.scoreExcellent,
      accentColor: palette.accentGold,
      glowColor: nightVision ? 'rgba(223, 72, 64, 0.16)' : 'rgba(38, 173, 124, 0.20)',
      recommendation: labels.excellent.recommendation,
    };
  }
  if (clamped >= 61) {
    return {
      category: 'good',
      label: labels.good.label,
      shortLabel: labels.good.shortLabel,
      color: palette.scoreGood,
      accentColor: palette.scoreGood,
      glowColor: nightVision ? 'rgba(196, 59, 53, 0.14)' : 'rgba(78, 184, 146, 0.18)',
      recommendation: labels.good.recommendation,
    };
  }
  if (clamped >= 41) {
    return {
      category: 'acceptable',
      label: labels.acceptable.label,
      shortLabel: labels.acceptable.shortLabel,
      color: palette.scoreAcceptable,
      accentColor: palette.scoreAcceptable,
      glowColor: nightVision ? 'rgba(164, 48, 43, 0.14)' : 'rgba(251, 191, 36, 0.24)',
      recommendation: labels.acceptable.recommendation,
    };
  }
  if (clamped >= 21) {
    return {
      category: 'poor',
      label: labels.poor.label,
      shortLabel: labels.poor.shortLabel,
      color: palette.scorePoor,
      accentColor: palette.scorePoor,
      glowColor: nightVision ? 'rgba(130, 36, 32, 0.14)' : 'rgba(249, 115, 22, 0.24)',
      recommendation: labels.poor.recommendation,
    };
  }
  return {
    category: 'very_poor',
    label: labels.very_poor.label,
    shortLabel: labels.very_poor.shortLabel,
    color: palette.scoreVeryPoor,
    accentColor: palette.scoreVeryPoor,
    glowColor: nightVision ? 'rgba(94, 24, 22, 0.14)' : 'rgba(239, 68, 68, 0.24)',
    recommendation: labels.very_poor.recommendation,
  };
}
