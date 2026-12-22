CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  provider_id TEXT,
  model_id TEXT,
  kb_ids TEXT,
  system_prompt TEXT,
  params TEXT,
  parent_id TEXT,
  pinned INTEGER DEFAULT 0,
  created_at INTEGER,
  updated_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_session_updated ON session(updated_at DESC);

CREATE TABLE IF NOT EXISTS message (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES session(id) ON DELETE CASCADE,
  parent_id TEXT,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  reasoning TEXT,
  attachments TEXT,
  citations TEXT,
  usage TEXT,
  status TEXT DEFAULT 'ok',
  created_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_message_session ON message(session_id, created_at);

CREATE TABLE IF NOT EXISTS provider (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  label TEXT,
  base_url TEXT,
  auth_mode TEXT,
  extra TEXT,
  enabled INTEGER,
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS model_entry (
  provider_id TEXT NOT NULL,
  model_id TEXT NOT NULL,
  display_name TEXT,
  caps TEXT,
  ctx_window INTEGER,
  max_output INTEGER,
  price TEXT,
  PRIMARY KEY(provider_id, model_id)
);

CREATE TABLE IF NOT EXISTS setting (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER,
  kind TEXT,
  detail TEXT
);
