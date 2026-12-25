import React, { useState } from 'react';
import { Check, Cloud, Copy, Eye, EyeOff, RefreshCw, Trash2, Unlink } from 'lucide-react';
import { useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { getCloudSyncStrings } from '@/core/i18n/cloudSyncStrings';
import { useCloudSyncStore } from '@/core/state/useCloudSyncStore';
import { maskSyncCode } from '@/core/utils/cloudSync';
import { formatLocalShortDate, formatLocalTime } from '@/core/utils/timeUtils';
import { GlassCard, ProBadge } from '@/design_system';

/**
 * Tarjeta discreta de sincronización en la nube (MoonWalker Pro · Cloudflare D1 · 0 €/mes).
 * - Activar / sincronizar: exclusivo Pro.
 * - Desvincular / eliminar datos en la nube: siempre disponible incluso si Pro expiró (política Play/App Store).
 */
export const CloudSyncCard: React.FC = () => {
  const { lang } = useI18n();
  const s = getCloudSyncStrings(lang);
  const isPro = useEntitlementsStore((st) => st.isPro);
  const openPaywall = useEntitlementsStore((st) => st.openPaywall);

  const enabled = useCloudSyncStore((st) => st.enabled);
  const syncCode = useCloudSyncStore((st) => st.syncCode);
  const lastSyncedAtUtcMs = useCloudSyncStore((st) => st.lastSyncedAtUtcMs);
  const isSyncing = useCloudSyncStore((st) => st.isSyncing);
  const errorKey = useCloudSyncStore((st) => st.errorKey);
  const deletedNotice = useCloudSyncStore((st) => st.deletedNotice);
  const enableWithNewCode = useCloudSyncStore((st) => st.enableWithNewCode);
  const linkExistingCode = useCloudSyncStore((st) => st.linkExistingCode);
  const pushNow = useCloudSyncStore((st) => st.pushNow);
  const unlinkLocal = useCloudSyncStore((st) => st.unlinkLocal);
  const deleteCloudData = useCloudSyncStore((st) => st.deleteCloudData);
  const clearMessages = useCloudSyncStore((st) => st.clearMessages);

  const [showLinkInput, setShowLinkInput] = useState(false);
  const [codeDraft, setCodeDraft] = useState('');
  const [revealCode, setRevealCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const hasStoredCode = Boolean(syncCode);
  const formattedLastSync = lastSyncedAtUtcMs
    ? `${formatLocalShortDate(lastSyncedAtUtcMs, lang)} · ${formatLocalTime(lastSyncedAtUtcMs, lang)}`
    : null;

  const errorMessage =
    errorKey === 'invalid_code'
      ? s.errorInvalidCode
      : errorKey === 'not_configured'
        ? s.errorNotConfigured
        : errorKey === 'network'
          ? s.errorNetwork
          : null;

  const handleCopy = async () => {
    if (!syncCode) return;
    try {
      await navigator.clipboard.writeText(syncCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setRevealCode(true);
    }
  };

  return (
    <GlassCard padding="md">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Cloud size={15} color="var(--mw-gold)" />
          <span className="mw-display" style={{ fontSize: '14.5px', fontWeight: 700 }}>
            {s.cardTitle}
          </span>
        </div>
        {!isPro && <ProBadge compact />}
      </div>

      <p style={{ margin: '6px 0 0', fontSize: '11.5px', lineHeight: 1.4, color: 'var(--mw-text-secondary)' }}>
        {s.cardDesc}
      </p>

      {deletedNotice && (
        <div style={{ marginTop: '8px', fontSize: '11.5px', color: 'var(--mw-score-excellent, #4ade80)' }}>
          {s.deletedOk}
        </div>
      )}

      {errorMessage && (
        <div style={{ marginTop: '8px', fontSize: '11.5px', color: '#f87171' }}>
          {errorMessage}
        </div>
      )}

      {!hasStoredCode ? (
        <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => {
                clearMessages();
                if (!isPro) {
                  openPaywall('cloud_sync');
                  return;
                }
                void enableWithNewCode().then((ok) => {
                  if (ok) setRevealCode(true);
                });
              }}
              style={{
                flex: '1 1 150px',
                minHeight: '36px',
                borderRadius: '10px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-gold-soft)',
                color: 'var(--mw-gold)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: isSyncing ? 'wait' : 'pointer',
              }}
            >
              {isSyncing ? s.syncingBtn : s.enableBtn}
            </button>

            <button
              type="button"
              onClick={() => {
                clearMessages();
                if (!isPro) {
                  openPaywall('cloud_sync');
                  return;
                }
                setShowLinkInput((prev) => !prev);
              }}
              style={{
                flex: '1 1 120px',
                minHeight: '36px',
                borderRadius: '10px',
                border: '1px solid var(--mw-border)',
                background: 'var(--mw-surface-subtle)',
                color: 'var(--mw-text-primary)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {showLinkInput ? s.cancelBtn : s.haveCodeBtn}
            </button>
          </div>

          {showLinkInput && isPro && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <input
                type="text"
                value={codeDraft}
                onChange={(e) => setCodeDraft(e.target.value.toUpperCase())}
                placeholder={s.codeInputPlaceholder}
                autoCapitalize="characters"
                spellCheck={false}
                style={{
                  flex: '1 1 160px',
                  minHeight: '36px',
                  padding: '0 10px',
                  borderRadius: '10px',
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-primary)',
                  fontSize: '12.5px',
                  fontFamily: 'monospace',
                }}
              />
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => {
                  void linkExistingCode(codeDraft).then((ok) => {
                    if (ok) {
                      setShowLinkInput(false);
                      setCodeDraft('');
                    }
                  });
                }}
                style={{
                  minHeight: '36px',
                  padding: '0 12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'var(--mw-gold)',
                  color: '#081229',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: isSyncing ? 'wait' : 'pointer',
                }}
              >
                {s.linkBtn}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
              padding: '7px 10px',
              borderRadius: '10px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
            }}
          >
            <code className="mw-tabular" style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--mw-gold)' }}>
              {revealCode ? syncCode : maskSyncCode(syncCode!)}
            </code>
            <div style={{ display: 'inline-flex', gap: '4px' }}>
              <button
                type="button"
                onClick={() => setRevealCode((prev) => !prev)}
                aria-label={revealCode ? s.hideCode : s.showCode}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '8px',
                  border: '1px solid var(--mw-border)',
                  background: 'transparent',
                  color: 'var(--mw-text-secondary)',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                {revealCode ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
              <button
                type="button"
                onClick={() => void handleCopy()}
                aria-label={s.copyBtn}
                style={{
                  minHeight: 30,
                  padding: '0 8px',
                  borderRadius: '8px',
                  border: '1px solid var(--mw-border)',
                  background: 'transparent',
                  color: copied ? '#4ade80' : 'var(--mw-text-primary)',
                  fontSize: '11px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer',
                }}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? s.copiedOk : s.copyBtn}</span>
              </button>
            </div>
          </div>

          <div style={{ fontSize: '11px', color: 'var(--mw-text-muted)', lineHeight: 1.35 }}>
            {s.saveCodeWarning}
          </div>

          <div className="mw-tabular" style={{ fontSize: '11px', color: 'var(--mw-text-secondary)' }}>
            {formattedLastSync ? s.lastSynced(formattedLastSync) : s.neverSynced}
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {enabled && isPro && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void pushNow()}
                style={{
                  flex: '1 1 130px',
                  minHeight: '34px',
                  borderRadius: '9px',
                  border: '1px solid var(--mw-border-hero)',
                  background: 'var(--mw-gold-soft)',
                  color: 'var(--mw-gold)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  cursor: isSyncing ? 'wait' : 'pointer',
                }}
              >
                <RefreshCw size={12} />
                <span>{isSyncing ? s.syncingBtn : s.syncNowBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={unlinkLocal}
              style={{
                flex: '1 1 110px',
                minHeight: '34px',
                borderRadius: '9px',
                border: '1px solid var(--mw-border)',
                background: 'var(--mw-surface-subtle)',
                color: 'var(--mw-text-secondary)',
                fontSize: '11.5px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                cursor: 'pointer',
              }}
            >
              <Unlink size={12} />
              <span>{s.unlinkBtn}</span>
            </button>
          </div>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              style={{
                alignSelf: 'flex-start',
                background: 'transparent',
                border: 'none',
                color: '#f87171',
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 0',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer',
              }}
            >
              <Trash2 size={11} />
              <span>{s.deleteBtn}</span>
            </button>
          ) : (
            <div
              style={{
                padding: '8px 10px',
                borderRadius: '10px',
                border: '1px solid rgba(248,113,113,0.45)',
                background: 'rgba(127,29,29,0.2)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#fca5a5' }}>
                {s.deleteConfirmTitle}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', lineHeight: 1.35 }}>
                {s.deleteConfirmBody}
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => {
                    void deleteCloudData().then(() => setConfirmDelete(false));
                  }}
                  style={{
                    minHeight: '30px',
                    padding: '0 10px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#ef4444',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {s.deleteConfirmYes}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  style={{
                    minHeight: '30px',
                    padding: '0 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--mw-border)',
                    background: 'transparent',
                    color: 'var(--mw-text-secondary)',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {s.cancelBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </GlassCard>
  );
};
