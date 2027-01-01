/**
 * Modelos de Dominio Inmutables — MoonWalker (MVP v1.0)
 * Equivalente estricto en TypeScript a los modelos @freezed de Clean Architecture:
 * MoonPosition, MoonData, WeatherData, HourlyMoonEvaluation, OptimalWindow, SavedLocation.
 */

export type ScoreCategory =
  | 'excellent'
  | 'good'
  | 'acceptable'
  | 'poor'
  | 'very_poor';

export type MoonPhaseName =
  | 'Luna Nueva'
  | 'Creciente Iluminante'
  | 'Cuarto Creciente'
  | 'Gibosa Creciente'
  | 'Luna Llena'
  | 'Gibosa Menguante'
  | 'Cuarto Menguante'
  | 'Menguante';

export type AltitudeTrend = 'rising' | 'culminating' | 'setting';

export type WeatherSeverity =
  | 'clear'
  | 'partly_cloudy'
  | 'overcast'
  | 'rain'
  | 'sleet'
  | 'storm'
  | 'snow'
  | 'fog';

export type PrecipitationType = 'none' | 'rain' | 'sleet' | 'snow' | 'freezing_rain';

/**
 * Posición topocéntrica instantánea de la Luna para un (lat, lon, utcMs).
 */
export interface MoonPosition {
  /** Instante de cálculo en epoch UTC (ms) */
  readonly timestampUtcMs: number;
  /** Altitud sobre el horizonte en grados (-90 a +90) */
  readonly altitudeDeg: number;
  /** Azimut desde el Norte geográfico en sentido horario (0°=N, 90°=E, 180°=S, 270°=O) */
  readonly azimuthDeg: number;
  /** Distancia Tierra-Luna en km */
  readonly distanceKm: number;
  /** Ángulo paraláctico (q) en radianes */
  readonly parallacticAngleRad: number;
  /** Ángulo de posición del limbo brillante (chi) en radianes */
  readonly brightLimbAngleRad: number;
  /**
   * Ángulo neto de rotación topocéntrica del disco lunar en pantalla (radianes):
   * `brightLimbAngleRad - parallacticAngleRad`.
   * Garantiza que la inclinación del terminador coincida con el cielo real del observador.
   */
  readonly visualTiltRad: number;
  /** Indica si la luna está ascendiendo, culminando o descendiendo en este instante */
  readonly trend: AltitudeTrend;
}

/**
 * Efemérides e iluminación lunar para un instante y noche operativa.
 */
export interface MoonData {
  readonly timestampUtcMs: number;
  /** Fracción de iluminación (0.0 a 1.0) */
  readonly illuminationFraction: number;
  /** Porcentaje de iluminación (0 a 100) */
  readonly illuminationPercent: number;
  /**
   * Ciclo sinódico normalizado (0.0 a 1.0):
   * 0.0 = Nueva, 0.25 = Cuarto Creciente, 0.5 = Llena, 0.75 = Cuarto Menguante
   */
  readonly phase: number;
  /** Edad lunar aproximada en días (0 a 29.53) */
  readonly ageDays: number;
  /** Nombre localizado de la fase */
  readonly phaseName: MoonPhaseName;
  /** true si está en fase creciente (phase < 0.5) */
  readonly isWaxing: boolean;
  /** Posición topocéntrica actual */
  readonly position: MoonPosition;
  /** Instante UTC (ms) de salida lunar dentro de la Noche Operativa (null si no sale) */
  readonly moonriseUtcMs: number | null;
  /** Instante UTC (ms) de puesta lunar dentro de la Noche Operativa (null si no se pone) */
  readonly moonsetUtcMs: number | null;
  /** Altitud solar en grados para evaluar crepúsculo */
  readonly sunAltitudeDeg: number;
  /** Crepúsculo náutico vespertino (inicio oscuridad lunar) */
  readonly nauticalDuskUtcMs: number | null;
  /** Crepúsculo náutico matutino (fin oscuridad lunar) */
  readonly nauticalDawnUtcMs: number | null;
}

/**
 * Datos meteorológicos horarios o interpolados para un instante UTC.
 */
export interface WeatherData {
  readonly timestampUtcMs: number;
  /** Cobertura nubosa total reportada por el modelo (0 a 100 %) */
  readonly cloudsPercent: number;
  /** Capa de nubes bajas (0 a 100 %; en MET Norway puede incluir niebla/estratos bajos) */
  readonly cloudLowPercent?: number;
  /** Capa de nubes medias (0 a 100 %) */
  readonly cloudMediumPercent?: number;
  /** Capa de nubes altas / cirros (0 a 100 %; menor opacidad óptica que nubes bajas) */
  readonly cloudHighPercent?: number;
  /** Fracción de niebla superficial reportada por el modelo (0 a 100 %) */
  readonly fogPercent?: number;
  /** Visibilidad horizontal en metros (0 a 24000+) */
  readonly visibilityMeters: number;
  /** Temperatura del aire en °C */
  readonly temperatureC: number;
  /** Sensación térmica aparente en °C (Wind Chill / Steadman a partir de T, viento y humedad) */
  readonly feelsLikeC?: number;
  /** Humedad relativa del aire (0 a 100 %) */
  readonly relativeHumidityPercent?: number;
  /** Punto de rocío en °C (MET Norway `dew_point_temperature`) */
  readonly dewPointC?: number;
  /** Presión atmosférica a nivel del mar en hPa (MET Norway `air_pressure_at_sea_level`) */
  readonly pressureHpa?: number;
  /** Velocidad del viento en m/s */
  readonly windSpeedMs: number;
  /** Dirección meteorológica desde la que sopla el viento (0°=N, 90°=E, 180°=S, 270°=O) */
  readonly windFromDirectionDeg?: number;
  /** Probabilidad de precipitación (0 a 100 %) */
  readonly precipitationProbabilityPercent: number;
  /** Precipitación estimada en mm/h */
  readonly precipitationMm: number;
  /** Código WMO de condición meteorológica */
  readonly weatherCode: number;
  /** Categoría simplificada */
  readonly severity: WeatherSeverity;
  /** Fase física de precipitación cerca de 0 °C (lluvia, aguanieve, nieve o lluvia helada) */
  readonly precipitationType?: PrecipitationType;
  /** true si existe tormenta o nieve intensa (activa veto <= 20) */
  readonly isSevereWeather: boolean;
  /** true si el punto procede de interpolación lineal entre horas enteras */
  readonly isInterpolated: boolean;
  /** Altitud estimada de la isoterma 0 °C en metros sobre el nivel del mar (Open-Meteo opcional) */
  readonly freezingLevelHeightM?: number;
  /** Espesor de nieve en el suelo en metros (Open-Meteo opcional) */
  readonly snowDepthM?: number;
  /** Temperatura superficial suelo/nieve a 0 cm en °C (Open-Meteo opcional) */
  readonly soilTemperature0cmC?: number;
  /**
   * true si los datos proceden de previsión meteorológica real (~9 días MET Norway);
   * false si son una referencia astronómica neutra (fechas lejanas u offline sin caché).
   */
  readonly hasRealWeather?: boolean;
}

/**
 * Desglose transparente del Moon Walking Score 2.0 en un instante de 15 minutos.
 */
export interface ScoreBreakdown {
  readonly illuminationComponent: number;
  readonly clearSkyComponent: number;
  readonly visibilityComponent: number;
  readonly altitudeComponent: number;
  /** Penalización progresiva por lluvia moderada/activa o viento fuerte (>= 32 km/h) */
  readonly weatherPenalty: number;
  readonly vetoReason:
    | 'none'
    | 'daylight_twilight'
    | 'moon_below_horizon'
    | 'light_precipitation'
    | 'severe_precipitation_or_weather';
}

export interface DaytimeVisibilityFactors {
  /** Contraste frente al brillo del cielo solar (100% crepúsculo/noche, ~62% mediodía por dispersión Rayleigh) */
  readonly skyContrastPercent: number;
  /** Separación angular Sol–Luna en grados (por debajo de 22° se pierde en el resplandor solar) */
  readonly solarElongationDeg: number;
  /** Factor de transmisión atmosférica según altitud/masa de aire (0–100%, < 18° sufre extinción cerca del horizonte) */
  readonly atmosphericTransmissionPercent: number;
  /** Factor combinado de cielo despejado y visibilidad horizontal (0–100%) */
  readonly weatherClarityPercent: number;
  /** Tope activo por nubes densas o lluvia/tormenta (null si no aplica) */
  readonly cappedReason: 'severe_weather' | 'overcast' | null;
}

/**
 * Estimación de visibilidad visual de la Luna durante el día o el crepúsculo
 * (contraste del disco lunar frente al brillo del cielo diurno/crepuscular).
 */
export interface DaytimeVisibilityInfo {
  /** Porcentaje estimado de visibilidad visual diurna/crepuscular (0 a 100 %) */
  readonly visibilityPercent: number;
  /** true si corresponde a crepúsculo (-12° < Sol <= 0°), false si es pleno día (Sol > 0°) */
  readonly isTwilight: boolean;
  /** Etiqueta corta de estado (ej. "Visibilidad diurna alta", "Visibilidad crepuscular") */
  readonly label: string;
  /** Explicación clara en español para mostrar debajo del porcentaje */
  readonly description: string;
  /** Factores físicos que justifican el porcentaje calculado */
  readonly factors?: DaytimeVisibilityFactors;
}

/**
 * Evaluación combinada (astronomía + meteo + score) para un punto de la línea temporal (cada 15 min).
 */
export interface HourlyMoonEvaluation {
  readonly timestampUtcMs: number;
  readonly moon: MoonData;
  readonly weather: WeatherData;
  /** Puntuación final Moon Walking Score 2.0 para caminar de noche (0 a 100) */
  readonly score: number;
  readonly category: ScoreCategory;
  readonly breakdown: ScoreBreakdown;
  /** Presente durante el día/crepúsculo para indicar si la Luna es visible a simple vista */
  readonly daytimeVisibility?: DaytimeVisibilityInfo | null;
}

/**
 * Ventana Óptima Lunar™ detectada en la Noche Operativa.
 */
export interface OptimalWindow {
  readonly startUtcMs: number;
  readonly endUtcMs: number;
  readonly durationMinutes: number;
  readonly averageScore: number;
  readonly peakScore: number;
  readonly peakUtcMs: number;
  readonly averageIlluminationPercent: number;
  readonly averageCloudsPercent: number;
  /** true si cumple Score >= 65 continuo; false si se usó el bloque alternativo >= 60 min */
  readonly meetsIdealThreshold: boolean;
  /** Recomendación accionable en lenguaje natural */
  readonly summaryText: string;
}

/**
 * Ubicación guardada (Favoritos / Mis Lugares).
 */
export interface SavedLocation {
  readonly id: string;
  readonly name: string;
  readonly region: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly elevationMeters?: number;
  /** Zona horaria IANA de la ubicación (ej. "Europe/Madrid", "Asia/Yakutsk") */
  readonly timeZone?: string;
  readonly isPrimary?: boolean;
  readonly createdAtUtcMs?: number;
}

/**
 * Preferencias de usuario (Settings).
 */
export interface UserSettings {
  readonly temperatureUnit: 'C' | 'F';
  readonly windUnit: 'kmh' | 'ms' | 'mph';
  readonly twilightThresholdDeg: -12 | -6;
  readonly notificationScoreThreshold: number;
  readonly notificationsEnabled: boolean;
  /** Modo Visión Nocturna (filtro rojo OLED anti-deslumbramiento en caminatas) */
  readonly nightVisionMode: boolean;
  /** Idioma de la interfaz ('es' | 'ca' | 'en' | 'fr' | 'de' | 'no' | 'zh' | 'ja') */
  readonly language?: 'es' | 'ca' | 'en' | 'fr' | 'de' | 'no' | 'zh' | 'ja';
}
