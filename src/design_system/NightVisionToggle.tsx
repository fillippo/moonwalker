import React from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { BASIC_LIMITS, useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface NightVisionToggleProps {
  compact?: boolean;
}

/**
 * Botón táctil rápido (1 toque con el pulgar) para activar el
 * Modo Visión Nocturna (Filtro Rojo OLED anti-deslumbramiento).
 * En plan Básico: 15 min diarios gratuitos con contador visible; ilimitado en MoonWalker Pro.
 */
export const NightVisionToggle: React.FC<NightVisionToggleProps> = ({ compact = false }) => {
  const { t } = useI18n();
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const setNightVision = useVisionModeStore((s) => s.setNightVision);

  const isPro = useEntitlementsStore((s) => s.isPro);
  const nightVisionUsedSeconds = useEntitlementsStore((s) => s.nightVisionUsedSeconds);
  const getNightVisionRemainingSeconds = useEntitlementsStore(
    (s) => s.getNightVisionRemainingSeconds,
  );
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);

  const remainingSec = isPro
    ? Infinity
    : Math.max(0, BASIC_LIMITS.NIGHT_VISION_SECONDS_PER_DAY - nightVisionUsedSeconds);
  const remainingMin = Math.ceil(remainingSec / 60);
  const exhausted = !isPro && remainingSec <= 0;

  const handleClick = () => {
    if (nightVision) {
      setNightVision(false);
      return;
    }
    if (!isPro && getNightVisionRemainingSeconds() <= 0) {
      openPaywall('night_vision');
      return;
    }
    setNightVision(true);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={nightVision}
      aria-label={t.settings.redFilterLabel}
      title={exhausted ? t.pro.nightVisionLimitReached : t.settings.redFilterLabel}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: compact ? '7px 10px' : '7px 12px',
        minHeight: '36px',
        borderRadius: '9999px',
        border: nightVision
          ? '1px solid rgba(224, 72, 62, 0.55)'
          : exhausted
            ? '1px solid var(--mw-border-hero)'
            : '1px solid var(--mw-border)',
        background: nightVision
          ? 'rgba(224, 72, 62, 0.16)'
          : 'rgba(19, 28, 51, 0.72)',
        color: nightVision || exhausted ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
        fontSize: '12px',
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'all 180ms ease',
        whiteSpace: 'nowrap',
      }}
    >
      {exhausted ? <Lock size={13} /> : nightVision ? <EyeOff size={14} /> : <Eye size={14} />}
      {!compact && <span>{nightVision ? t.common.redVisionBtn : t.common.nightModeBtn}</span>}
      {!isPro && nightVision && (
        <span
          className="mw-tabular"
          style={{
            fontSize: '10px',
            fontWeight: 700,
            padding: '1px 5px',
            borderRadius: '9999px',
            background: 'rgba(224, 72, 62, 0.25)',
            color: 'var(--mw-gold)',
          }}
        >
          {remainingMin}m
        </span>
      )}
    </button>
  );
};
