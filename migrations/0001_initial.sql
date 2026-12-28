CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  site TEXT NOT NULL,
  event TEXT NOT NULL,
  path TEXT NOT NULL,
  source TEXT NOT NULL,
  is_ai_referral INTEGER NOT NULL DEFAULT 0,
  device TEXT NOT NULL,
  ts INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_analytics_site_ts ON analytics_events (site, ts DESC);

CREATE TABLE IF NOT EXISTS audit_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  status INTEGER NOT NULL,
  ttfb_ms INTEGER NOT NULL,
  html_size_kb REAL NOT NULL,
  health_score INTEGER NOT NULL,
  issues_count INTEGER NOT NULL,
  title TEXT,
  crawled_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_url_time ON audit_history (url, crawled_at DESC);

CREATE TABLE IF NOT EXISTS api_keys (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free',
  quota_limit INTEGER NOT NULL DEFAULT 1000,
  quota_used INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
