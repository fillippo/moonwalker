/**
 * Tokens de color, constantes astronómicas, semáforo UI y lugares por defecto
 * MoonWalker (MVP v1.0)
 */

export const AppColors = {
  // Superficies & Fondos (Dark Mode exclusivo - Preservación de visión nocturna)
  midnightBlue: '#081229',
  midnightBlueDeep: '#050B1A',
  surfaceCard: '#131C33',
  surfaceCardElevated: '#182442',
  surfaceBorder: '#1F2B4D',
  surfaceBorderActive: '#2E3F6E',

  // Textos
  starlight: '#F3F5FA',
  cloudGray: '#A4B0C0',
  mutedSlate: '#6C7A93',

  // Acentos Lunares
  accentGold: '#F7D26A',
  accentGoldSoft: 'rgba(247, 210, 106, 0.16)',
  moonSilver: '#DDE5F2',
  moonSilverSoft: 'rgba(221, 229, 242, 0.12)',

  // Escala Semántica / Semáforo UI (Moon Walking Score 2.0 — verdes suavizados ~16% para confort nocturno)
  scoreExcellent: '#26AD7C',
  scoreGood: '#4EB892',
  scoreAcceptable: '#E5AE24',
  scorePoor: '#E56B17',
  scoreVeryPoor: '#DC4444',
} as const;

/**
 * Paleta Modo Visión Nocturna (Filtro Rojo OLED Anti-Deslumbramiento).
 * Elimina luz azul y blanca (<580 nm) para preservar la rodopsina y la adaptación
 * a la oscuridad al consultar el móvil caminando bajo la luna.
 */
export const NightVisionColors = {
  midnightBlue: '#000000',
  midnightBlueDeep: '#000000',
  surfaceCard: '#0E0204',
  surfaceCardElevated: '#160407',
  surfaceBorder: '#340A10',
  surfaceBorderActive: '#57121C',

  starlight: '#D84A4A',
  cloudGray: '#993434',
  mutedSlate: '#682121',

  accentGold: '#E0483E',
  accentGoldSoft: 'rgba(224, 72, 62, 0.14)',
  moonSilver: '#B83939',
  moonSilverSoft: 'rgba(184, 57, 57, 0.10)',

  scoreExcellent: '#DF4840',
  scoreGood: '#C43B35',
  scoreAcceptable: '#A4302B',
  scorePoor: '#822420',
  scoreVeryPoor: '#5E1816',
} as const;

export const AstronomyConstants = {
  /** Umbral de crepúsculo náutico en grados (Sol por encima -> Score = 0) */
  NAUTICAL_TWILIGHT_DEG: -12,
  /** Umbral de crepúsculo civil en grados (opcional configurable en Ajustes) */
  CIVIL_TWILIGHT_DEG: -6,
  /** Intervalo de evaluación temporal en minutos dentro de la Noche Operativa */
  TIME_STEP_MINUTES: 15,
  /** Total de pasos de 15 min en una Noche Operativa de 24h (12:00 -> 12:00) */
  OPERATIONAL_NIGHT_STEPS: 96,
  /** Altitud de referencia para A_norm = 100 */
  MAX_ALTITUDE_NORM_DEG: 60,
  /** Visibilidad de referencia en metros para V_norm = 100 */
  MAX_VISIBILITY_METERS: 10_000,
  /** Umbral de probabilidad de precipitación (%) que aplica cap de Score <= 20 */
  SEVERE_POP_THRESHOLD_PERCENT: 60,
  /** Score máximo bajo veto por lluvia/clima severo */
  SEVERE_WEATHER_SCORE_CAP: 20,
  /** Score mínimo para calificar un tramo dentro de la Ventana Óptima Lunar™ */
  OPTIMAL_WINDOW_MIN_SCORE: 65,
  /** Duración mínima en minutos del bloque alternativo si ningún tramo alcanza 65 */
  OPTIMAL_WINDOW_FALLBACK_MINUTES: 60,
  /** TTL de caché meteorológica geoespacial con conexión en milisegundos (45 min; se conserva respaldo offline si no hay red) */
  WEATHER_CACHE_TTL_MS: 45 * 60 * 1000,
  /** Pesos exactos de la fórmula Moon Walking Score 2.0 */
  SCORE_WEIGHTS: {
    ILLUMINATION: 0.45,
    CLEAR_SKY: 0.30,
    VISIBILITY: 0.15,
    ALTITUDE: 0.10,
  },
} as const;

export const DefaultPresetLocations = [
  {
    id: 'montseny',
    name: 'Parc Natural del Montseny',
    region: 'Barcelona / Girona, ES',
    latitude: 41.7731,
    longitude: 2.3822,
    elevationMeters: 1210,
    timeZone: 'Europe/Madrid',
    isPrimary: true,
  },
  {
    id: 'sau',
    name: 'Pantà de Sau',
    region: 'Osona, ES',
    latitude: 41.9708,
    longitude: 2.4119,
    elevationMeters: 425,
    timeZone: 'Europe/Madrid',
    isPrimary: false,
  },
  {
    id: 'guilleries',
    name: 'Les Guilleries',
    region: 'Selva / Osona, ES',
    latitude: 41.9167,
    longitude: 2.4833,
    elevationMeters: 860,
    isPrimary: false,
  },
] as const;
