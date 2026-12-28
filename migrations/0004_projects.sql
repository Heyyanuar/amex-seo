CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  domain TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Indonesia',
  industry TEXT NOT NULL DEFAULT 'Website',
  owner_email TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tracked_keywords (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  keyword TEXT NOT NULL,
  target_url TEXT NOT NULL DEFAULT '/',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tracked_project ON tracked_keywords (project_id, created_at DESC);
