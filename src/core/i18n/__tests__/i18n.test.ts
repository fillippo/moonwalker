import { afterEach, describe, expect, it } from 'vitest';
import {
  getActiveLanguage,
  setActiveLanguage,
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
} from '@/core/i18n';
import { formatCacheAgeBadge } from '@/core/network/geospatialCache';
import { getScoreVisualMeta } from '@/core/theme/appTheme';
import { calculateDaytimeMoonVisibility } from '@/core/utils/moonScoreCalculator';
import { azimuthToCardinal, formatAzimuth } from '@/core/utils/timeUtils';
import type { MoonData, WeatherData } from '@/domain/models';

const sampleMoon: MoonData = {
  timestampUtcMs: Date.UTC(2025, 4, 10, 15, 0, 0),
  illuminationFraction: 0.85,
  illuminationPercent: 85,
  phase: 0.42,
  ageDays: 12.4,
  phaseName: 'Gibosa Creciente',
  isWaxing: true,
  position: {
    timestampUtcMs: Date.UTC(2025, 4, 10, 15, 0, 0),
    altitudeDeg: 30,
    azimuthDeg: 270,
    distanceKm: 384400,
    parallacticAngleRad: 0,
    brightLimbAngleRad: 0,
    visualTiltRad: 0,
    trend: 'rising',
  },
  moonriseUtcMs: null,
  moonsetUtcMs: null,
  sunAltitudeDeg: 18,
  nauticalDuskUtcMs: null,
  nauticalDawnUtcMs: null,
};

const sampleWeather: WeatherData = {
  timestampUtcMs: Date.UTC(2025, 4, 10, 15, 0, 0),
  cloudsPercent: 10,
  visibilityMeters: 15_000,
  temperatureC: 16,
  windSpeedMs: 2,
  precipitationProbabilityPercent: 0,
  precipitationMm: 0,
  weatherCode: 0,
  severity: 'clear',
  isSevereWeather: false,
  isInterpolated: false,
};

afterEach(() => {
  setActiveLanguage('es');
});

describe('Multi-language i18n (ES / CA / EN / FR / DE / NO / ZH / JA)', () => {
  it('incluye 8 idiomas completos con todas las fases lunares y etiquetas de score', () => {
    const expected = ['es', 'ca', 'en', 'fr', 'de', 'no', 'zh', 'ja'] as const;
    expect(SUPPORTED_LANGUAGES.map((l) => l.code)).toEqual(expected);
    for (const lang of expected) {
      const dict = TRANSLATIONS[lang];
      expect(dict.phases['Luna Llena'].length).toBeGreaterThanOrEqual(2);
      expect(dict.scoreLabels.excellent.label.length).toBeGreaterThanOrEqual(2);
      expect(dict.home.nowBadge.length).toBeGreaterThanOrEqual(2);
      expect(dict.cardinals8).toHaveLength(8);
      expect(dict.weekdaysShort).toHaveLength(7);
      expect(dict.pro.benefits).toHaveLength(6);
    }
  });

  it('adapta puntos cardinales y formato de azimut al idioma', () => {
    expect(azimuthToCardinal(270, 8, 'es')).toBe('O');
    expect(azimuthToCardinal(270, 8, 'ca')).toBe('O');
    expect(azimuthToCardinal(270, 8, 'fr')).toBe('O');
    expect(azimuthToCardinal(270, 8, 'en')).toBe('W');
    expect(azimuthToCardinal(270, 8, 'de')).toBe('W');
    expect(azimuthToCardinal(90, 8, 'de')).toBe('O');
    expect(azimuthToCardinal(90, 8, 'no')).toBe('Ø');
    expect(azimuthToCardinal(270, 8, 'zh')).toBe('西');
    expect(azimuthToCardinal(270, 8, 'ja')).toBe('西');
    expect(formatAzimuth(270, 'en')).toBe('270° W');
  });

  it('traduce etiquetas de score, visibilidad diurna y frescura de caché al cambiar idioma', () => {
    expect(getScoreVisualMeta(92, false, 'ca').label).toBe('NIT EXCEL·LENT');
    expect(getScoreVisualMeta(92, false, 'en').label).toBe('EXCELLENT NIGHT');
    expect(getScoreVisualMeta(92, false, 'fr').label).toBe('NUIT EXCELLENTE');
    expect(getScoreVisualMeta(92, false, 'de').label).toBe('EXZELLENTE NACHT');
    expect(getScoreVisualMeta(92, false, 'no').label).toBe('UTMERKET NATT');
    expect(getScoreVisualMeta(92, false, 'zh').label).toBe('极佳月夜');
    expect(getScoreVisualMeta(92, false, 'ja').label).toBe('最高の月夜');

    expect(calculateDaytimeMoonVisibility(sampleMoon, sampleWeather, 'ca').label).toBe(
      'Visibilitat diürna alta',
    );
    expect(calculateDaytimeMoonVisibility(sampleMoon, sampleWeather, 'no').label).toBe(
      'Høy dagsynlighet',
    );
    expect(calculateDaytimeMoonVisibility(sampleMoon, sampleWeather, 'zh').label).toBe(
      '白昼高可见度',
    );
    expect(calculateDaytimeMoonVisibility(sampleMoon, sampleWeather, 'ja').label).toBe(
      '日中の視認性・高',
    );

    const t0 = Date.UTC(2025, 4, 10, 20, 0, 0);
    expect(formatCacheAgeBadge('cache', t0 - 2 * 3_600_000, t0, 'ca')).toBe('Actualitzat fa 2h');
    expect(formatCacheAgeBadge('cache', t0 - 2 * 3_600_000, t0, 'en')).toBe('Updated 2h ago');
    expect(formatCacheAgeBadge('offline_fallback', null, t0, 'de')).toBe(
      'Offline · Lokale Astronomie',
    );

    setActiveLanguage('fr');
    expect(getActiveLanguage()).toBe('fr');
    expect(formatCacheAgeBadge('offline_fallback', null, t0)).toBe(
      'Hors ligne · Astronomie locale',
    );
  });
});
