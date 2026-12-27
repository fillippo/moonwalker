import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Check, Crown, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  purchaseProPlan,
  restoreProPurchases,
  useEntitlementsStore,
} from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

/**
 * Modal de suscripción / compra única de MoonWalker Pro (Anual + Vitalicio).
 * Compatible con Google Play Billing (Android), StoreKit 2 (iOS) y modo Visión Nocturna OLED.
 */
export const ProPaywallModal: React.FC = () => {
  const { lang, t } = useI18n();
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const paywallOpen = useEntitlementsStore((s) => s.paywallOpen);
  const paywallFeature = useEntitlementsStore((s) => s.paywallFeature);
  const closePaywall = useEntitlementsStore((s) => s.closePaywall);
  const annualOffer = useEntitlementsStore((s) => s.annualOffer);
  const lifetimeOffer = useEntitlementsStore((s) => s.lifetimeOffer);
  const isBusy = useEntitlementsStore((s) => s.isBusy);
  const billingFeedbackKey = useEntitlementsStore((s) => s.billingFeedbackKey);

  const [selectedPlan, setSelectedPlan] = useState<'annual' | 'lifetime'>('lifetime');
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!paywallOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) closePaywall();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paywallOpen, isBusy, closePaywall]);

  if (!paywallOpen) return null;

  const selectedPrice =
    selectedPlan === 'lifetime' ? lifetimeOffer.priceString : annualOffer.priceString;

  const handlePurchase = async () => {
    const ok = await purchaseProPlan(selectedPlan);
    if (ok) {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        useEntitlementsStore.getState().closePaywall();
      }, 900);
    }
  };

  const handleRestore = async () => {
    const ok = await restoreProPurchases();
    if (ok) {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        useEntitlementsStore.getState().closePaywall();
      }, 900);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.pro.paywallTitle}
      onClick={() => {
        if (!isBusy) closePaywall();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        background: nightVision ? 'rgba(0, 0, 0, 0.92)' : 'rgba(3, 8, 22, 0.82)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '430px',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '24px',
          padding: '20px 18px 16px',
          background: nightVision
            ? '#080102'
            : 'linear-gradient(160deg, rgba(22, 34, 66, 0.98) 0%, rgba(10, 18, 40, 0.99) 100%)',
          border: `1.5px solid ${nightVision ? 'var(--mw-border-hero)' : 'rgba(247, 210, 106, 0.42)'}`,
          boxShadow: nightVision
            ? '0 0 0 1px rgba(224, 72, 62, 0.25)'
            : '0 24px 64px rgba(0, 0, 0, 0.72)',
          animation: 'mwZoomIn 170ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Cabecera */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '14px',
                background: 'var(--mw-gold-soft)',
                border: '1px solid var(--mw-border-hero)',
                color: 'var(--mw-gold)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Crown size={20} />
            </div>
            <div>
              <div className="mw-display" style={{ fontSize: '20px', fontWeight: 800, color: 'var(--mw-gold)', lineHeight: 1.15 }}>
                {t.pro.paywallTitle}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                {t.pro.paywallSubtitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={closePaywall}
            aria-label={t.common.tapOutsideToClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: '9999px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
              color: 'var(--mw-text-secondary)',
              display: 'grid',
              placeItems: 'center',
              cursor: isBusy ? 'wait' : 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Motivo contextual de la función bloqueada */}
        <div
          style={{
            marginTop: '12px',
            padding: '9px 11px',
            borderRadius: '12px',
            background: 'var(--mw-gold-soft)',
            border: '1px solid var(--mw-border-hero)',
            fontSize: '12.5px',
            lineHeight: 1.4,
            color: 'var(--mw-text-primary)',
          }}
        >
          {t.pro.featureReasons[paywallFeature]}
        </div>

        {/* Lista de ventajas Pro */}
        <ul
          style={{
            margin: '12px 0',
            padding: 0,
            listStyle: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: '7px',
          }}
        >
          {t.pro.benefits.map((benefit) => (
            <li
              key={benefit}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                fontSize: '12.5px',
                lineHeight: 1.35,
                color: 'var(--mw-text-primary)',
              }}
            >
              <Check size={14} color="var(--mw-gold)" style={{ marginTop: '2px', flexShrink: 0 }} />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>

        {/* Selector de planes: Vitalicio vs Anual */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setSelectedPlan('lifetime')}
            style={{
              position: 'relative',
              textAlign: 'left',
              padding: '12px 10px',
              borderRadius: '14px',
              border:
                selectedPlan === 'lifetime'
                  ? '1.5px solid var(--mw-gold)'
                  : '1px solid var(--mw-border)',
              background:
                selectedPlan === 'lifetime' ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
              cursor: isBusy ? 'wait' : 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: '-9px',
                right: '8px',
                fontSize: '9.5px',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                padding: '2px 7px',
                borderRadius: '9999px',
                background: 'var(--mw-gold)',
                color: '#081229',
              }}
            >
              {t.pro.bestValueTag}
            </span>
            <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--mw-text-primary)' }}>
              {t.pro.lifetimeTitle}
            </span>
            <span className="mw-display mw-tabular" style={{ fontSize: '21px', fontWeight: 800, color: 'var(--mw-gold)' }}>
              {lifetimeOffer.priceString}
            </span>
            <span style={{ fontSize: '10.5px', lineHeight: 1.3, color: 'var(--mw-text-secondary)' }}>
              {t.pro.lifetimeSub}
            </span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => setSelectedPlan('annual')}
            style={{
              textAlign: 'left',
              padding: '12px 10px',
              borderRadius: '14px',
              border:
                selectedPlan === 'annual'
                  ? '1.5px solid var(--mw-gold)'
                  : '1px solid var(--mw-border)',
              background:
                selectedPlan === 'annual' ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
              cursor: isBusy ? 'wait' : 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--mw-text-primary)' }}>
              {t.pro.annualTitle}
            </span>
            <span className="mw-display mw-tabular" style={{ fontSize: '21px', fontWeight: 800, color: 'var(--mw-text-primary)' }}>
              {annualOffer.priceString}
            </span>
            <span style={{ fontSize: '10.5px', lineHeight: 1.3, color: 'var(--mw-text-secondary)' }}>
              {t.pro.annualSub}
            </span>
          </button>
        </div>

        {/* Feedback de tienda / compra / restauración */}
        {billingFeedbackKey && (
          <div
            style={{
              marginTop: '10px',
              padding: '8px 10px',
              borderRadius: '10px',
              background: 'var(--mw-surface-subtle)',
              border: '1px solid var(--mw-border-hero)',
              fontSize: '12px',
              lineHeight: 1.35,
              color: 'var(--mw-gold)',
              textAlign: 'center',
            }}
          >
            {t.pro.feedback[billingFeedbackKey]}
          </div>
        )}

        {/* Botón principal de compra */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void handlePurchase()}
          style={{
            marginTop: '12px',
            width: '100%',
            minHeight: '46px',
            borderRadius: '14px',
            border: 'none',
            background: 'var(--mw-gold)',
            color: '#081229',
            fontSize: '14.5px',
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '7px',
            cursor: isBusy ? 'wait' : 'pointer',
            opacity: isBusy ? 0.75 : 1,
          }}
        >
          <Sparkles size={16} />
          <span>{isBusy ? t.pro.processing : t.pro.continueBtn(selectedPrice)}</span>
        </button>

        {/* Restaurar compras + nota legal */}
        <div
          style={{
            marginTop: '10px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleRestore()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '4px 10px',
              borderRadius: '9999px',
              border: 'none',
              background: 'transparent',
              color: 'var(--mw-text-secondary)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: isBusy ? 'wait' : 'pointer',
            }}
          >
            <RotateCcw size={12} />
            <span>{isBusy ? t.pro.restoring : t.pro.restoreBtn}</span>
          </button>

          <p
            style={{
              margin: 0,
              fontSize: '10.5px',
              lineHeight: 1.35,
              color: 'var(--mw-text-muted)',
              textAlign: 'center',
            }}
          >
            {t.pro.legalNote}
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              fontSize: '10.5px',
              color: 'var(--mw-text-secondary)',
            }}
          >
            <a
              href="https://moonwalker.alvarvaillo.workers.dev/privacy.html"
              target="_blank"
              rel="noreferrer"
              style={{ color: 'inherit', textDecoration: 'underline', opacity: 0.85 }}
            >
              {lang === 'ca'
                ? 'Privacitat'
                : lang === 'en'
                  ? 'Privacy Policy'
                  : lang === 'fr'
                    ? 'Confidentialité'
                    : lang === 'de'
                      ? 'Datenschutz'
                      : lang === 'no'
                        ? 'Personvern'
                        : lang === 'zh'
                          ? '隐私政策'
                          : lang === 'ja'
                            ? 'プライバシー'
                            : 'Privacidad'}
            </a>
            {Capacitor.getPlatform() === 'ios' && (
              <>
                <span aria-hidden="true" style={{ opacity: 0.4 }}>
                  ·
                </span>
                <a
                  href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: 'inherit', textDecoration: 'underline', opacity: 0.85 }}
                >
                  {lang === 'en' ? 'Terms (EULA)' : lang === 'ca' ? 'Termes (EULA)' : 'Términos (EULA)'}
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
