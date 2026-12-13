import React, { useRef, useState } from 'react';
import {
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Footprints,
  MapPin,
  Upload,
  X,
} from 'lucide-react';
import { useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { parseGpxXml } from '@/core/utils/gpxParser';
import { formatDurationMinutes } from '@/core/utils/timeUtils';

export interface LinkedRouteBannerProps {
  readonly onOpenCalendarModal: () => void;
}

/**
 * Píldora cerrable de color rojo vivo (atenuado en Modo Rojo OLED) que indica claramente
 * que MoonWalker está en "Modo Ruta vinculada" (desde Wikiloc, Komoot, AllTrails, Maps o .gpx).
 * Desaparece por completo cuando no hay ruta vinculada activa.
 */
export const LinkedRouteBanner: React.FC<LinkedRouteBannerProps> = ({ onOpenCalendarModal }) => {
  const { lang } = useI18n();
  const v17 = getV17Strings(lang);
  const linkedRoute = useMoonWalkerStore((s) => s.linkedRoute);
  const setLinkedRoute = useMoonWalkerStore((s) => s.setLinkedRoute);
  const clearLinkedRoute = useMoonWalkerStore((s) => s.clearLinkedRoute);
  const setActiveTab = useMoonWalkerStore((s) => s.setActiveTab);
  const plannedDurationMinutes = useMoonWalkerStore((s) => s.plannedDurationMinutes);
  const setPlannedDurationMinutes = useMoonWalkerStore((s) => s.setPlannedDurationMinutes);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const nightVision = useVisionModeStore((s) => s.nightVision);

  const [expanded, setExpanded] = useState(false);
  const gpxAttachRef = useRef<HTMLInputElement | null>(null);

  if (!linkedRoute) return null;

  const hasProfile = Boolean(linkedRoute.elevationProfile && linkedRoute.elevationProfile.length >= 4);
  const activeRouteDuration = linkedRoute.estimatedDurationMinutes ?? plannedDurationMinutes ?? null;
  const quickDurations = [60, 120, 180, 240] as const;

  const handleSelectQuickDuration = (mins: number) => {
    setLinkedRoute({
      ...linkedRoute,
      estimatedDurationMinutes: mins,
    });
    if (isPro) {
      setPlannedDurationMinutes(mins);
    }
  };

  const handleAttachGpx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseGpxXml(text, file.name);
      if (!parsed) return;
      setLinkedRoute({
        ...linkedRoute,
        distanceKm: parsed.distanceKm,
        elevationGainM: parsed.elevationGainM,
        maxElevationM: parsed.maxElevationM,
        minElevationM: parsed.minElevationM,
        estimatedDurationMinutes: parsed.estimatedDurationMinutes,
        elevationProfile: parsed.elevationProfile,
        latitude: parsed.centerLat,
        longitude: parsed.centerLon,
        locationNeedsConfirm: false,
      });
      setPlannedDurationMinutes(parsed.estimatedDurationMinutes);
    } catch {
      // ignore invalid file
    }
  };

  // Mini curva SVG del perfil de elevación si existe
  const profilePath = (() => {
    const pts = linkedRoute.elevationProfile;
    if (!pts || pts.length < 4) return null;
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const span = Math.max(10, max - min);
    const w = 260;
    const h = 38;
    const coords = pts.map((ele, idx) => {
      const x = (idx / (pts.length - 1)) * w;
      const y = h - 4 - ((ele - min) / span) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return {
      line: `M ${coords.join(' L ')}`,
      area: `M 0,${h} L ${coords.join(' L ')} L ${w},${h} Z`,
    };
  })();

  const pillBg = nightVision
    ? 'linear-gradient(135deg, #4A0B10 0%, #2D0609 100%)'
    : 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)';
  const pillBorder = nightVision ? '1px solid #B91C1C' : '1px solid rgba(254, 202, 202, 0.42)';
  const pillText = nightVision ? '#FCA5A5' : '#FFFFFF';
  const chipBg = nightVision ? 'rgba(224, 72, 62, 0.16)' : 'rgba(255, 255, 255, 0.18)';

  return (
    <>
      {/* Espaciador superior para que la píldora fija nunca tape la cabecera al estar arriba del todo */}
      <div style={{ height: '48px', marginBottom: '6px' }} aria-hidden="true" />

      <div
        className="mw-linked-route-fixed"
        style={{
          position: 'fixed',
          top: 'calc(env(safe-area-inset-top, 0px) + 8px)',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 65,
        }}
      >
        <input
          ref={gpxAttachRef}
          type="file"
          accept=".gpx,application/gpx+xml,text/xml"
          onChange={(e) => void handleAttachGpx(e)}
          style={{ display: 'none' }}
        />

        {/* Píldora principal rojo vivo fija en la parte superior */}
      <div
        style={{
          borderRadius: expanded ? '16px 16px 0 0' : '9999px',
          background: pillBg,
          border: pillBorder,
          color: pillText,
          padding: '7px 10px 7px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          boxShadow: nightVision ? 'none' : '0 8px 22px rgba(220, 38, 38, 0.34)',
        }}
      >
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          style={{
            flex: 1,
            minWidth: 0,
            background: 'transparent',
            border: 'none',
            color: 'inherit',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <Footprints size={14} style={{ flexShrink: 0 }} />
          <span
            className="mw-display"
            style={{
              fontSize: '12.5px',
              fontWeight: 800,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {linkedRoute.name}
          </span>
          <span
            style={{
              fontSize: '10px',
              fontWeight: 800,
              padding: '2px 7px',
              borderRadius: '9999px',
              background: chipBg,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              flexShrink: 0,
            }}
          >
            {linkedRoute.sourceLabel}
          </span>
          {expanded ? <ChevronUp size={14} style={{ flexShrink: 0 }} /> : <ChevronDown size={14} style={{ flexShrink: 0 }} />}
        </button>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
          <button
            type="button"
            onClick={onOpenCalendarModal}
            title={v17.linkedSaveCalBtn}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 9px',
              borderRadius: '9999px',
              border: 'none',
              background: nightVision ? 'rgba(224, 72, 62, 0.28)' : 'rgba(255, 255, 255, 0.24)',
              color: pillText,
              fontSize: '11px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            <CalendarPlus size={12} />
            <span>{v17.linkedSaveCalBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setExpanded(false);
              clearLinkedRoute();
            }}
            aria-label={v17.linkedCloseAria}
            style={{
              width: 24,
              height: 24,
              borderRadius: '9999px',
              border: 'none',
              background: nightVision ? 'rgba(0,0,0,0.45)' : 'rgba(0, 0, 0, 0.24)',
              color: pillText,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Hoja compacta desplegable con acciones y perfil */}
      {expanded && (
        <div
          style={{
            borderRadius: '0 0 16px 16px',
            background: nightVision ? '#120305' : '#181020',
            border: pillBorder,
            borderTop: 'none',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', lineHeight: 1.35 }}>
            {v17.linkedModeSubtitle}
          </div>

          {(linkedRoute.distanceKm !== undefined || linkedRoute.estimatedDurationMinutes !== undefined) && (
            <div
              className="mw-tabular"
              style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mw-text-primary)' }}
            >
              {[
                linkedRoute.distanceKm !== undefined ? `${linkedRoute.distanceKm} km` : null,
                linkedRoute.elevationGainM !== undefined ? `+${linkedRoute.elevationGainM} m` : null,
                linkedRoute.maxElevationM ? `▲ ${linkedRoute.maxElevationM} m` : null,
                linkedRoute.estimatedDurationMinutes
                  ? `~${formatDurationMinutes(linkedRoute.estimatedDurationMinutes)}`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>
          )}

          {profilePath && (
            <svg
              viewBox="0 0 260 38"
              style={{
                width: '100%',
                height: '38px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.03)',
                display: 'block',
              }}
              aria-hidden="true"
            >
              <path
                d={profilePath.area}
                fill={nightVision ? 'rgba(224,72,62,0.18)' : 'rgba(247,210,106,0.18)'}
              />
              <path
                d={profilePath.line}
                fill="none"
                stroke={nightVision ? '#E0483E' : '#F7D26A'}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}

          {linkedRoute.locationNeedsConfirm && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '11px',
                color: 'var(--mw-gold)',
              }}
            >
              <span>{v17.linkedLocationApproxHint}</span>
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  setActiveTab('favorites');
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  padding: '3px 8px',
                  borderRadius: '8px',
                  border: '1px solid var(--mw-border-hero)',
                  background: 'var(--mw-gold-soft)',
                  color: 'var(--mw-gold)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <MapPin size={11} />
                {v17.linkedAdjustLocationBtn}
              </button>
            </div>
          )}

          {/* Selector rápido de duración de actividad (heredada de la ruta o ajustable en 1 toque) */}
          <div
            className="mw-tabular"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              flexWrap: 'wrap',
            }}
          >
            <Clock size={12} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
            {quickDurations.map((mins) => {
              const selected = activeRouteDuration === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleSelectQuickDuration(mins)}
                  style={{
                    padding: '3px 8px',
                    borderRadius: '9999px',
                    border: selected
                      ? '1px solid var(--mw-border-hero)'
                      : '1px solid var(--mw-border)',
                    background: selected ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                    color: selected ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {formatDurationMinutes(mins)}
                </button>
              );
            })}
            {activeRouteDuration !== null && !(quickDurations as readonly number[]).includes(activeRouteDuration) && (
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: '9999px',
                  border: '1px solid var(--mw-border-hero)',
                  background: 'var(--mw-gold-soft)',
                  color: 'var(--mw-gold)',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                {formatDurationMinutes(activeRouteDuration)}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                setActiveTab('forecast');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 10px',
                borderRadius: '10px',
                border: '1px solid var(--mw-border)',
                background: 'var(--mw-surface-subtle)',
                color: 'var(--mw-text-primary)',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <CalendarDays size={12} color="var(--mw-gold)" />
              {v17.linkedPickNightBtn}
            </button>

            {linkedRoute.sourceUrl && (
              <a
                href={linkedRoute.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 10px',
                  borderRadius: '10px',
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-primary)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                <ExternalLink size={12} color="var(--mw-gold)" />
                {v17.linkedOpenExternal(linkedRoute.sourceLabel)}
              </a>
            )}

            {!hasProfile && (
              <button
                type="button"
                onClick={() => gpxAttachRef.current?.click()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 10px',
                  borderRadius: '10px',
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-secondary)',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Upload size={12} color="var(--mw-gold)" />
                {v17.linkedAttachGpxBtn}
              </button>
            )}
          </div>
        </div>
      )}
      </div>
    </>
  );
};
