-- The AI provider an owner connects for their built-in MerQato Agent.
-- Keys are encrypted with AI_ENCRYPTION_SECRET (a Worker secret) before they reach this table.
CREATE TABLE IF NOT EXISTS ai_connections (
  business_id TEXT PRIMARY KEY REFERENCES businesses(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  api_key_cipher TEXT NOT NULL DEFAULT '',
  key_hint TEXT NOT NULL DEFAULT '',
  base_url TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT '',
  models_json TEXT NOT NULL DEFAULT '[]',
  models_fetched_at TEXT,
  status TEXT NOT NULL DEFAULT 'unconfigured',
  last_error TEXT NOT NULL DEFAULT '',
  last_tested_at TEXT,
  updated_at TEXT NOT NULL
);

-- Reports the agent produced for the owner, so the dashboard can show recent runs.
CREATE TABLE IF NOT EXISTS ai_runs (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  mode TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ok',
  summary TEXT NOT NULL DEFAULT '',
  report TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS ai_runs_business_idx ON ai_runs(business_id, created_at DESC);

-- Guest portal assistant limit: a few questions per address, so a public page cannot run up a bill.
CREATE TABLE IF NOT EXISTS ai_guest_rate (
  rate_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  window_started_at INTEGER NOT NULL DEFAULT 0
);
