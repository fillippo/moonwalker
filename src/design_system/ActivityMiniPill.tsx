import React from 'react';
import { Compass, RotateCcw, Settings, X } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getV21Strings } from '@/core/i18n/v21Strings';
import { useActivitySessionStore } from '@/core/state/useActivitySessionStore';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { computeBreadcrumbsLengthM } from '@/core/utils/activityRadarEngine';
import { triggerSubtleHaptic } from '@/core/utils/formatters';

function polarMini(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function miniWedgePath(centerDeg: number, spanDeg: number): string {
  const start = centerDeg - spanDeg / 2;
  const end = centerDeg + spanDeg / 2;
  const p1 = polarMini(16, 16, 13.5, start);
  const p2 = polarMini(16, 16, 13.5, end);
  const p3 = polarMini(16, 16, 5.5, end);
  const p4 = polarMini(16, 16, 5.5, start);
  const large = spanDeg > 180 ? 1 : 0;
  return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A 13.5 13.5 0 ${large} 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} L ${p3.x.toFixed(1)} ${p3.y.toFixed(1)} A 5.5 5.5 0 ${large} 0 ${p4.x.toFixed(1)} ${p4.y.toFixed(1)} Z`;
}

/**
 * Mini-píldora compacta visible dentro de MoonWalker cuando hay una actividad en curso
 * y el usuario minimizó el Radar para consultar datos de la app.
 * Si hay un aviso activo, muestra la miniatura del quesito en vivo para volver en 1 toque.
 */
export const ActivityMiniPill: React.FC = () => {
  const { lang } = useI18n();
  const v21 = getV21Strings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const active = useActivitySessionStore((s) => s.active);
  const mode = useActivitySessionStore((s) => s.mode);
  const radarOpen = useActivitySessionStore((s) => s.radarOpen);
  const returningHome = useActivitySessionStore((s) => s.returningHome);
  const breadcrumbs = useActivitySessionStore((s) => s.breadcrumbs);
  const evaluation = useActivitySessionStore((s) => s.evaluation);
  const startNoticeKind = useActivitySessionStore((s) => s.startNoticeKind);
  const dismissStartNotice = useActivitySessionStore((s) => s.dismissStartNotice);
  const openRadar = useActivitySessionStore((s) => s.openRadar);
  const toggleReturningHome = useActivitySessionStore((s) => s.toggleReturningHome);
  const setActiveTab = useMoonWalkerStore((s) => s.setActiveTab);

  if (!active || radarOpen) return null;

  const startNoticeText =
    startNoticeKind === 'day_trial'
      ? v21.startNoticeDayTrial
      : startNoticeKind === 'day_discover'
        ? v21.startNoticeDayDiscover
        : startNoticeKind === 'night_caution'
          ? v21.startNoticeNightCaution
          : null;

  const alert = evaluation?.primaryAlert ?? null;
  const walkedM = computeBreadcrumbsLengthM(breadcrumbs);
  const walkedStr = walkedM >= 1000 ? `${(walkedM / 1000).toFixed(2)} km` : `${walkedM} m`;
  const isDanger = alert?.severity === 'danger';

  const bg = alert
    ? nightVision
      ? 'rgba(56, 8, 12, 0.96)'
      : isDanger
        ? 'rgba(127, 29, 29, 0.94)'
        : 'rgba(120, 53, 15, 0.94)'
    : nightVision
      ? 'rgba(20, 4, 6, 0.96)'
      : 'rgba(15, 29, 58, 0.94)';

  const border = alert
    ? isDanger
      ? '1px solid rgba(248, 113, 113, 0.55)'
      : '1px solid rgba(251, 191, 36, 0.5)'
    : nightVision
      ? '1px solid rgba(224, 72, 62, 0.42)'
      : '1px solid rgba(74, 222, 128, 0.42)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '8px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          rowGap: '6px',
          columnGap: '8px',
          padding: '6px 10px',
          borderRadius: '14px',
          background: bg,
          border,
          boxShadow: nightVision ? 'none' : '0 6px 18px rgba(0, 0, 0, 0.35)',
        }}
      >
      <button
        type="button"
        onClick={() => {
          triggerSubtleHaptic();
          openRadar(false);
        }}
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'transparent',
          border: 'none',
          color: nightVision ? '#fca5a5' : '#ffffff',
          padding: 0,
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        {alert ? (
          <svg width="32" height="32" viewBox="0 0 32 32" style={{ flexShrink: 0 }} aria-hidden="true">
            <circle cx="16" cy="16" r="14.5" fill="#091124" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
            <path
              d={miniWedgePath(alert.bearingDeg, alert.wedgeSpanDeg)}
              fill={isDanger ? '#ef4444' : '#f59e0b'}
              fillOpacity="0.82"
            />
            <circle cx="16" cy="16" r="5" fill="#0d172f" />
            <circle cx="16" cy="16" r="1.8" fill="#ffffff" />
          </svg>
        ) : (
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '9999px',
              background: returningHome ? '#4ade80' : '#f7d26a',
              flexShrink: 0,
            }}
          />
        )}

        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            className="mw-display"
            style={{
              fontSize: '12px',
              fontWeight: 800,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {alert
              ? `${v21.hazardLabel(alert.kind)} · ~${alert.distanceM} m`
              : returningHome
                ? v21.activityReturningBadge
                : mode === 'companion'
                  ? v21.activityCompanionBadge
                  : `${v21.activityActiveBadge}${walkedM > 0 ? ` · ${walkedStr}` : ''}`}
          </div>
          <div
            style={{
              fontSize: '10.5px',
              color: nightVision ? '#d96b64' : 'rgba(226, 232, 240, 0.82)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {alert ? v21.headsUpTapHint : v21.radarOpenBtn}
          </div>
        </div>
      </button>

      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexShrink: 0, marginLeft: 'auto' }}>
        {mode === 'full' && (
          <button
            type="button"
            onClick={() => {
              triggerSubtleHaptic();
              toggleReturningHome();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '5px 9px',
              borderRadius: '9999px',
              border: '1px solid rgba(74,222,128,0.45)',
              background: returningHome ? 'rgba(34,197,94,0.28)' : 'rgba(34,197,94,0.14)',
              color: nightVision ? '#fca5a5' : '#86efac',
              fontSize: '11px',
              fontWeight: 800,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <RotateCcw size={11} />
            <span>{v21.returnBtn}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            triggerSubtleHaptic();
            openRadar(false);
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '5px 9px',
            borderRadius: '9999px',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(255,255,255,0.12)',
            color: nightVision ? '#fca5a5' : '#ffffff',
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <Compass size={11} />
          <span>{v21.radarOpenBtn}</span>
        </button>
      </div>
      </div>

      {/* Recordatorio contextual al iniciar actividad (prueba diurna >2h o cautela nocturna) */}
      {startNoticeText && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '8px',
            padding: '7px 10px',
            borderRadius: '12px',
            background: nightVision ? 'rgba(18, 3, 5, 0.94)' : 'rgba(13, 24, 48, 0.92)',
            border: nightVision
              ? '1px solid rgba(224, 72, 62, 0.36)'
              : '1px solid rgba(247, 210, 106, 0.3)',
            fontSize: '11px',
            lineHeight: 1.38,
            color: 'var(--mw-text-primary)',
          }}
        >
          <span style={{ flex: 1 }}>
            {startNoticeKind === 'night_caution' ? '🌙 ' : startNoticeKind === 'day_trial' ? '☀️ ' : '💡 '}
            {startNoticeText}
          </span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            {startNoticeKind === 'day_discover' && (
              <button
                type="button"
                onClick={() => {
                  dismissStartNotice();
                  setActiveTab('settings');
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  padding: '3px 8px',
                  borderRadius: '9999px',
                  border: '1px solid var(--mw-border-hero)',
                  background: 'var(--mw-gold-soft)',
                  color: 'var(--mw-gold)',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Settings size={10} />
                <span>{v21.openSettingsShort}</span>
              </button>
            )}
            <button
              type="button"
              onClick={dismissStartNotice}
              aria-label="Cerrar"
              style={{
                width: 22,
                height: 22,
                borderRadius: '9999px',
                border: 'none',
                background: 'rgba(255,255,255,0.08)',
                color: 'var(--mw-text-secondary)',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={12} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
