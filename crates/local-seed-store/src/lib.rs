use local_seed_types::{
    now_ms, ChatMessage, ChatParams, ChatSession, LocalSeedError, ModelEntry, ProviderInput,
    ProviderView,
};
use rusqlite::{params, Connection};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use uuid::Uuid;

const INIT_SQL: &str = include_str!("migrations/001_init.sql");

pub struct Store {
    conn: Mutex<Connection>,
    pub path: PathBuf,
}

impl Store {
    pub fn open(path: impl AsRef<Path>) -> Result<Self, LocalSeedError> {
        let path = path.as_ref().to_path_buf();
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)
                .map_err(|e| LocalSeedError::new("LS-NET-001", e.to_string(), false))?;
        }
        let conn = Connection::open(&path)
            .map_err(|e| LocalSeedError::new("LS-NET-001", e.to_string(), false))?;
        conn.execute_batch(
            "PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON;",
        )
        .map_err(|e| LocalSeedError::new("LS-NET-001", e.to_string(), false))?;
        migrate(&conn)?;
        Ok(Self {
            conn: Mutex::new(conn),
            path,
        })
    }

    pub fn list_sessions(&self) -> Result<Vec<ChatSession>, LocalSeedError> {
        let conn = self.lock()?;
        let mut stmt = conn
            .prepare("SELECT id, title, provider_id, model_id, system_prompt, params, parent_id, pinned, created_at, updated_at FROM session ORDER BY updated_at DESC")
            .map_err(db_err)?;
        let rows = stmt
            .query_map([], |row| {
                let params_raw: Option<String> = row.get(5)?;
                Ok(ChatSession {
                    id: row.get(0)?,
                    title: row.get(1)?,
                    provider_id: row.get(2)?,
                    model_id: row.get(3)?,
                    system_prompt: row.get(4)?,
                    params: params_raw
                        .and_then(|s| serde_json::from_str(&s).ok())
                        .unwrap_or_default(),
                    parent_id: row.get(6)?,
                    pinned: row.get::<_, i64>(7)? == 1,
                    created_at: row.get(8)?,
                    updated_at: row.get(9)?,
                })
            })
            .map_err(db_err)?;
        rows.collect::<Result<Vec<_>, _>>().map_err(db_err)
    }

    pub fn upsert_session(
        &self,
        id: Option<String>,
        title: String,
        provider_id: Option<String>,
        model_id: Option<String>,
    ) -> Result<ChatSession, LocalSeedError> {
        let now = now_ms();
        let id = id.unwrap_or_else(|| Uuid::new_v4().to_string());
        let conn = self.lock()?;
        conn.execute(
            "INSERT INTO session (id, title, provider_id, model_id, params, pinned, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6, ?6)
             ON CONFLICT(id) DO UPDATE SET title=excluded.title, provider_id=excluded.provider_id, model_id=excluded.model_id, updated_at=excluded.updated_at",
            params![
                id,
                title,
                provider_id.clone().unwrap_or_else(|| "dev-mock".into()),
                model_id.clone().unwrap_or_else(|| "mock-chat".into()),
                serde_json::to_string(&ChatParams { temperature: Some(0.7), max_tokens: None, top_p: None }).unwrap(),
                now
            ],
        )
        .map_err(db_err)?;
        drop(conn);
        self.list_sessions()?
            .into_iter()
            .find(|s| s.id == id)
            .ok_or_else(|| LocalSeedError::new("LS-NET-001", "会话写入失败", false))
    }

    pub fn delete_session(&self, id: &str) -> Result<(), LocalSeedError> {
        self.lock()?
            .execute("DELETE FROM session WHERE id=?1", params![id])
            .map_err(db_err)?;
        Ok(())
    }

    pub fn list_messages(&self, session_id: &str, limit: u32) -> Result<Vec<ChatMessage>, LocalSeedError> {
        let conn = self.lock()?;
        let mut stmt = conn
            .prepare("SELECT id, session_id, parent_id, role, content, reasoning, status, created_at FROM message WHERE session_id=?1 ORDER BY created_at ASC LIMIT ?2")
            .map_err(db_err)?;
        let rows = stmt
            .query_map(params![session_id, limit], |row| {
                Ok(ChatMessage {
                    id: row.get(0)?,
                    session_id: row.get(1)?,
                    parent_id: row.get(2)?,
                    role: row.get(3)?,
                    content: row.get(4)?,
                    reasoning: row.get(5)?,
                    status: row.get::<_, Option<String>>(6)?.unwrap_or_else(|| "ok".into()),
                    created_at: row.get(7)?,
                })
            })
            .map_err(db_err)?;
        rows.collect::<Result<Vec<_>, _>>().map_err(db_err)
    }

    pub fn insert_message(&self, msg: &ChatMessage) -> Result<(), LocalSeedError> {
        self.lock()?
            .execute(
                "INSERT INTO message (id, session_id, parent_id, role, content, reasoning, status, created_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8)",
                params![msg.id, msg.session_id, msg.parent_id, msg.role, msg.content, msg.reasoning, msg.status, msg.created_at],
            )
            .map_err(db_err)?;
        Ok(())
    }

    pub fn list_providers(&self) -> Result<Vec<ProviderView>, LocalSeedError> {
        let conn = self.lock()?;
        let mut stmt = conn
            .prepare("SELECT id, kind, label, base_url, auth_mode, enabled, created_at FROM provider ORDER BY created_at DESC")
            .map_err(db_err)?;
        let rows = stmt
            .query_map([], |row| {
                Ok(ProviderView {
                    id: row.get(0)?,
                    kind: row.get(1)?,
                    label: row.get::<_, Option<String>>(2)?.unwrap_or_default(),
                    base_url: row.get(3)?,
                    auth_mode: row.get::<_, Option<String>>(4)?.unwrap_or_else(|| "bearer".into()),
                    models: Vec::new(),
                    enabled: row.get::<_, Option<i64>>(5)?.unwrap_or(1) == 1,
                    created_at: row.get::<_, Option<i64>>(6)?.unwrap_or(0),
                    masked_key: None,
                    has_key: false,
                })
            })
            .map_err(db_err)?;
        let mut providers = rows.collect::<Result<Vec<_>, _>>().map_err(db_err)?;
        for p in &mut providers {
            p.models = self.models_of(&conn, &p.id)?;
        }
        Ok(providers)
    }

    fn models_of(&self, conn: &Connection, provider_id: &str) -> Result<Vec<ModelEntry>, LocalSeedError> {
        let mut stmt = conn
            .prepare("SELECT model_id, display_name, caps, ctx_window, max_output FROM model_entry WHERE provider_id=?1")
            .map_err(db_err)?;
        let rows = stmt
            .query_map(params![provider_id], |row| {
                let caps_raw: Option<String> = row.get(2)?;
                Ok(ModelEntry {
                    id: row.get(0)?,
                    display_name: row.get::<_, Option<String>>(1)?.unwrap_or_default(),
                    caps: caps_raw
                        .and_then(|s| serde_json::from_str(&s).ok())
                        .unwrap_or_else(|| vec!["chat".into()]),
                    context_window: row.get::<_, Option<i64>>(3)?.map(|v| v as u32),
                    max_output: row.get::<_, Option<i64>>(4)?.map(|v| v as u32),
                })
            })
            .map_err(db_err)?;
        rows.collect::<Result<Vec<_>, _>>().map_err(db_err)
    }

    pub fn upsert_provider(&self, input: ProviderInput) -> Result<ProviderView, LocalSeedError> {
        let id = input.id.unwrap_or_else(|| Uuid::new_v4().to_string());
        let now = now_ms();
        let conn = self.lock()?;
        conn.execute(
            "INSERT INTO provider (id, kind, label, base_url, auth_mode, extra, enabled, created_at)
             VALUES (?1,?2,?3,?4,?5,'{}',?6,?7)
             ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, label=excluded.label, base_url=excluded.base_url, auth_mode=excluded.auth_mode, enabled=excluded.enabled",
            params![
                id,
                input.kind,
                input.label,
                input.base_url,
                input.auth_mode.unwrap_or_else(|| "bearer".into()),
                if input.enabled.unwrap_or(true) { 1 } else { 0 },
                now
            ],
        )
        .map_err(db_err)?;
        if let Some(models) = input.models {
            for m in models {
                conn.execute(
                    "INSERT INTO model_entry (provider_id, model_id, display_name, caps, ctx_window, max_output) VALUES (?1,?2,?3,?4,?5,?6)
                     ON CONFLICT(provider_id, model_id) DO UPDATE SET display_name=excluded.display_name, caps=excluded.caps",
                    params![id, m.id, m.display_name, serde_json::to_string(&m.caps).unwrap(), m.context_window, m.max_output],
                )
                .map_err(db_err)?;
            }
        }
        drop(conn);
        self.list_providers()?
            .into_iter()
            .find(|p| p.id == id)
            .ok_or_else(|| LocalSeedError::new("LS-NET-001", "厂商写入失败", false))
    }

    pub fn delete_provider(&self, id: &str) -> Result<(), LocalSeedError> {
        let conn = self.lock()?;
        conn.execute("DELETE FROM model_entry WHERE provider_id=?1", params![id])
            .map_err(db_err)?;
        conn.execute("DELETE FROM provider WHERE id=?1", params![id])
            .map_err(db_err)?;
        Ok(())
    }

    pub fn ensure_mock_provider(&self) -> Result<(), LocalSeedError> {
        let exists = self.list_providers()?.iter().any(|p| p.id == "dev-mock");
        if !exists {
            self.upsert_provider(ProviderInput {
                id: Some("dev-mock".into()),
                kind: "dev-mock".into(),
                label: "开发模拟厂商".into(),
                base_url: None,
                auth_mode: Some("none".into()),
                models: Some(vec![ModelEntry {
                    id: "mock-chat".into(),
                    display_name: "Mock Chat".into(),
                    caps: vec!["chat".into()],
                    context_window: Some(8192),
                    max_output: Some(1024),
                }]),
                enabled: Some(true),
                api_key: None,
            })?;
        }
        Ok(())
    }

    fn lock(&self) -> Result<std::sync::MutexGuard<'_, Connection>, LocalSeedError> {
        self.conn
            .lock()
            .map_err(|_| LocalSeedError::new("LS-NET-001", "数据库锁定失败", false))
    }
}

fn migrate(conn: &Connection) -> Result<(), LocalSeedError> {
    conn.execute_batch(INIT_SQL).map_err(db_err)?;
    conn.pragma_update(None, "user_version", 1).map_err(db_err)?;
    Ok(())
}

fn db_err(err: rusqlite::Error) -> LocalSeedError {
    LocalSeedError::new("LS-NET-001", err.to_string(), false)
}
