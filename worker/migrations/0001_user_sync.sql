-- MoonWalker Pro Cloud Sync (D1 · 0 €/mes)
-- Compatible con autenticación por código (MW-XXXX-XXXX-XXXX) hoy y OAuth (Google/Apple) mañana sin migración.

CREATE TABLE IF NOT EXISTS user_sync (
  sync_key_hash TEXT PRIMARY KEY,
  auth_provider TEXT NOT NULL DEFAULT 'code',
  payload_json TEXT NOT NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  updated_at_ms INTEGER NOT NULL,
  created_at_ms INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_sync_updated ON user_sync (updated_at_ms);
