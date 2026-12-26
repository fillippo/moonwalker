/**
 * Utilidades puras y testeables para sincronización en la nube (MoonWalker Pro · Cloudflare D1).
 * Solo incluye preferencias y ubicaciones guardadas: excluye compras Pro, permisos del SO,
 * modo rojo OLED puntual, aviso legal por dispositivo y estado en vivo de actividad.
 */

import type { ExtendedUserSettings } from '@/core/state/useMoonWalkerStore';
import type { SavedLocation } from '@/domain/models';

export const CLOUD_SYNC_CODE_PREFIX = 'MW';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_BODY_LENGTH = 12;

export type SyncableSettings = Pick<
  ExtendedUserSettings,
  | 'language'
  | 'temperatureUnit'
  | 'windUnit'
  | 'twilightThresholdDeg'
  | 'terrainMode'
  | 'nightActivityId'
  | 'nightIntensity'
  | 'nightExperience'
  | 'snowCoverEnabled'
  | 'celestialEvents'
  | 'notificationsEnabled'
  | 'notificationScoreThreshold'
  | 'ephemerisNotificationsEnabled'
  | 'forecastViewMode'
  | 'collapsedHomeBlocks'
  | 'simplifiedHomeCards'
  | 'gpxBacktrackCleanupMeters'
  | 'activitySupportRadarEnabled'
  | 'activityForestAlertsEnabled'
  | 'activityPreferredMode'
  | 'wristTorchBrightnessPercent'
  | 'wristTorchOnlyDuringActivity'
>;

export interface CloudSyncPayload {
  readonly schemaVersion: 1;
  readonly savedLocations: SavedLocation[];
  readonly selectedLocationId: string;
  readonly plannedDurationMinutes: number | null;
  readonly settings: Partial<SyncableSettings>;
}

export function generateSyncCode(randomBytes?: Uint8Array): string {
  const bytes = randomBytes ?? new Uint8Array(CODE_BODY_LENGTH);
  if (!randomBytes) {
    crypto.getRandomValues(bytes);
  }
  let body = '';
  for (let i = 0; i < CODE_BODY_LENGTH; i += 1) {
    body += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `${CLOUD_SYNC_CODE_PREFIX}-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
}

export function normalizeSyncCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatSyncCode(raw: string): string {
  const norm = normalizeSyncCode(raw);
  if (norm.length !== 14 || !norm.startsWith(CLOUD_SYNC_CODE_PREFIX)) return raw.trim().toUpperCase();
  return `${norm.slice(0, 2)}-${norm.slice(2, 6)}-${norm.slice(6, 10)}-${norm.slice(10, 14)}`;
}

export function isValidSyncCode(raw: string): boolean {
  const norm = normalizeSyncCode(raw);
  return /^MW[A-HJ-NP-Z2-9]{12}$/.test(norm);
}

export function maskSyncCode(code: string): string {
  const formatted = formatSyncCode(code);
  const parts = formatted.split('-');
  if (parts.length !== 4) return 'MW-••••-••••-••••';
  return `${parts[0]}-••••-••••-${parts[3]}`;
}

export function extractSyncPayload(source: {
  savedLocations: readonly SavedLocation[];
  selectedLocationId: string;
  plannedDurationMinutes: number | null;
  settings: ExtendedUserSettings;
}): CloudSyncPayload {
  const s = source.settings;
  return {
    schemaVersion: 1,
    savedLocations: source.savedLocations.map((l) => ({ ...l })),
    selectedLocationId: source.selectedLocationId,
    plannedDurationMinutes: source.plannedDurationMinutes,
    settings: {
      language: s.language,
      temperatureUnit: s.temperatureUnit,
      windUnit: s.windUnit,
      twilightThresholdDeg: s.twilightThresholdDeg,
      terrainMode: s.terrainMode,
      nightActivityId: s.nightActivityId,
      nightIntensity: s.nightIntensity,
      nightExperience: s.nightExperience,
      snowCoverEnabled: s.snowCoverEnabled,
      celestialEvents: { ...s.celestialEvents },
      notificationsEnabled: s.notificationsEnabled,
      notificationScoreThreshold: s.notificationScoreThreshold,
      ephemerisNotificationsEnabled: s.ephemerisNotificationsEnabled,
      forecastViewMode: s.forecastViewMode,
      collapsedHomeBlocks: { ...s.collapsedHomeBlocks },
      simplifiedHomeCards: { ...s.simplifiedHomeCards },
      gpxBacktrackCleanupMeters: s.gpxBacktrackCleanupMeters,
      activitySupportRadarEnabled: s.activitySupportRadarEnabled,
      activityForestAlertsEnabled: s.activityForestAlertsEnabled,
      activityPreferredMode: s.activityPreferredMode,
      wristTorchBrightnessPercent: s.wristTorchBrightnessPercent,
      wristTorchOnlyDuringActivity: s.wristTorchOnlyDuringActivity,
    },
  };
}

function areLocationsSamePlace(a: SavedLocation, b: SavedLocation): boolean {
  return (
    a.id === b.id ||
    (Math.abs(a.latitude - b.latitude) < 0.01 && Math.abs(a.longitude - b.longitude) < 0.01)
  );
}

/**
 * Fusiona ubicaciones de ambos dispositivos sin perder ninguna recién añadida, y usa el
 * timestamp más reciente para las preferencias escalares.
 */
export function mergeSyncPayloads(
  local: CloudSyncPayload,
  remote: CloudSyncPayload,
  localUpdatedAtMs: number,
  remoteUpdatedAtMs: number,
): { merged: CloudSyncPayload; hasLocalAdditions: boolean } {
  const remoteWins = remoteUpdatedAtMs >= localUpdatedAtMs;
  const primaryLocs = remoteWins ? remote.savedLocations : local.savedLocations;
  const secondaryLocs = remoteWins ? local.savedLocations : remote.savedLocations;

  const mergedLocs: SavedLocation[] = primaryLocs.map((l) => ({ ...l }));
  let addedFromLocal = false;

  for (const loc of secondaryLocs) {
    if (!mergedLocs.some((existing) => areLocationsSamePlace(existing, loc))) {
      mergedLocs.push({ ...loc });
      if (remoteWins) addedFromLocal = true;
    }
  }

  const chosenSelectedId = remoteWins ? remote.selectedLocationId : local.selectedLocationId;
  const safeSelectedId = mergedLocs.some((l) => l.id === chosenSelectedId)
    ? chosenSelectedId
    : mergedLocs[0]?.id ?? '';

  return {
    merged: {
      schemaVersion: 1,
      savedLocations: mergedLocs,
      selectedLocationId: safeSelectedId,
      plannedDurationMinutes: remoteWins
        ? remote.plannedDurationMinutes
        : local.plannedDurationMinutes,
      settings: remoteWins
        ? { ...local.settings, ...remote.settings }
        : { ...remote.settings, ...local.settings },
    },
    hasLocalAdditions: addedFromLocal || !remoteWins,
  };
}

export function resolveSyncEndpoint(): string {
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname } = window.location;
    if ((protocol === 'https:' || protocol === 'http:') && hostname.endsWith('.workers.dev')) {
      return '/api/sync';
    }
  }
  return 'https://moonwalker.alvarvaillo.workers.dev/api/sync';
}
