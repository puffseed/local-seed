PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS models (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  family TEXT,
  type TEXT NOT NULL,
  format TEXT NOT NULL,
  quant TEXT,
  params_b REAL,
  context_length INTEGER,
  vram_required_mb INTEGER,
  has_mmproj INTEGER DEFAULT 0,
  license_id TEXT,
  license_accepted INTEGER DEFAULT 0,
  path TEXT NOT NULL,
  size_bytes INTEGER,
  sha256 TEXT,
  tags_json TEXT,
  status TEXT NOT NULL DEFAULT 'ready',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS model_aliases (
  alias TEXT PRIMARY KEY,
  model_id TEXT,
  kind TEXT
);

CREATE TABLE IF NOT EXISTS collections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  embedding_model TEXT,
  chunking_json TEXT,
  retrieval_json TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  collection_id TEXT REFERENCES collections(id),
  name TEXT,
  path TEXT,
  mime TEXT,
  pages INTEGER,
  size_bytes INTEGER,
  content_hash TEXT,
  status TEXT,
  ocr_used INTEGER DEFAULT 0,
  indexed_at TEXT
);

CREATE TABLE IF NOT EXISTS chunks (
  id TEXT PRIMARY KEY,
  document_id TEXT REFERENCES documents(id),
  collection_id TEXT,
  seq INTEGER,
  page INTEGER,
  text TEXT,
  bbox_json TEXT,
  token_count INTEGER
);

CREATE VIRTUAL TABLE IF NOT EXISTS chunk_fts USING fts5(
  text,
  chunk_id UNINDEXED,
  collection_id UNINDEXED,
  tokenize = 'trigram'
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  title TEXT,
  model TEXT,
  settings_json TEXT,
  agent_id TEXT,
  collection_ids_json TEXT,
  archived INTEGER DEFAULT 0,
  created_at TEXT,
  updated_at TEXT,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  session_id TEXT,
  parent_id TEXT,
  role TEXT,
  content TEXT,
  reasoning TEXT,
  citations_json TEXT,
  tool_calls_json TEXT,
  usage_json TEXT,
  model TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,
  name TEXT,
  model TEXT,
  system_prompt TEXT,
  tools_json TEXT,
  budget_json TEXT,
  approval_json TEXT,
  collection_ids_json TEXT,
  version INTEGER
);

CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  agent_id TEXT,
  session_id TEXT,
  status TEXT,
  input TEXT,
  final_output TEXT,
  usage_json TEXT,
  started_at TEXT,
  finished_at TEXT
);

CREATE TABLE IF NOT EXISTS run_steps (
  id TEXT PRIMARY KEY,
  run_id TEXT,
  idx INTEGER,
  type TEXT,
  payload_json TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  kind TEXT,
  status TEXT,
  progress_json TEXT,
  message TEXT,
  payload_json TEXT,
  result_json TEXT,
  error_json TEXT,
  started_at TEXT,
  finished_at TEXT
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  at TEXT NOT NULL,
  event TEXT,
  actor TEXT,
  run_id TEXT,
  tool TEXT,
  args_digest TEXT,
  risk TEXT,
  decision TEXT,
  reason TEXT,
  approval_id TEXT
);

CREATE TABLE IF NOT EXISTS approvals (
  id TEXT PRIMARY KEY,
  run_id TEXT,
  call_id TEXT,
  tool TEXT,
  risk TEXT,
  status TEXT,
  decided_at TEXT,
  ttl_seconds INTEGER
);

CREATE TABLE IF NOT EXISTS plugins (
  id TEXT PRIMARY KEY,
  name TEXT,
  version TEXT,
  api_version TEXT,
  kind TEXT,
  state TEXT,
  permissions_json TEXT,
  path TEXT
);

CREATE TABLE IF NOT EXISTS prompts (
  id TEXT PRIMARY KEY,
  name TEXT,
  content TEXT,
  variables_json TEXT,
  category TEXT,
  tags_json TEXT,
  version INTEGER,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS memory_entries (
  id TEXT PRIMARY KEY,
  kind TEXT,
  text TEXT,
  scope TEXT,
  confidence REAL,
  source_message_id TEXT,
  created_at TEXT,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS tools (
  name TEXT PRIMARY KEY,
  title TEXT,
  description TEXT,
  kind TEXT,
  plugin_id TEXT,
  spec_json TEXT,
  enabled INTEGER DEFAULT 1,
  builtin INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  name TEXT,
  path TEXT,
  mime TEXT,
  size_bytes INTEGER,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_chunks_collection ON chunks(collection_id);
CREATE INDEX IF NOT EXISTS idx_audit_at ON audit_logs(at);
CREATE INDEX IF NOT EXISTS idx_run_steps ON run_steps(run_id, idx);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
