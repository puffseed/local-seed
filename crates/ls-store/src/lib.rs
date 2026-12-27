//! SQLite 仓储。SQLite 是唯一真源；向量后端可替换，但元数据始终落在本库。

use std::path::Path;
use std::sync::Mutex;

use ls_core::{now_rfc3339, LsError, LsResult};
use rusqlite::{params, Connection, OptionalExtension};
use serde_json::{json, Value};

const SCHEMA: &str = include_str!("schema.sql");

pub struct Store {
    conn: Mutex<Connection>,
}

impl Store {
    pub fn open(path: impl AsRef<Path>) -> LsResult<Self> {
        if let Some(parent) = path.as_ref().parent() {
            std::fs::create_dir_all(parent).map_err(|e| LsError::internal(e.to_string()))?;
        }
        let conn = Connection::open(path.as_ref()).map_err(db_err)?;
        conn.execute_batch(SCHEMA).map_err(db_err)?;
        let store = Self {
            conn: Mutex::new(conn),
        };
        store.seed_defaults()?;
        Ok(store)
    }

    fn seed_defaults(&self) -> LsResult<()> {
        self.with(|conn| {
            conn.execute(
                "INSERT OR IGNORE INTO kv(key, value) VALUES (?1, ?2)",
                params![
                    "settings",
                    json!({
                        "theme": "light",
                        "locale": "zh-CN",
                        "developer_fixed_token": false,
                        "default_model": "localseed-default"
                    })
                    .to_string()
                ],
            )
            .map_err(db_err)?;
            conn.execute(
                "INSERT OR IGNORE INTO kv(key, value) VALUES (?1, ?2)",
                params![
                    "policy",
                    json!({
                        "profile": "standard",
                        "network_egress": false,
                        "shell_exec": false,
                        "approval": "write"
                    })
                    .to_string()
                ],
            )
            .map_err(db_err)?;
            conn.execute(
                "INSERT OR IGNORE INTO kv(key, value) VALUES (?1, ?2)",
                params!["routing", json!({ "aliases": {}, "rules": [] }).to_string()],
            )
            .map_err(db_err)?;

            let builtins = [
                ("time.now", "当前时间", "返回本机 RFC3339 时间", "builtin"),
                ("calc.eval", "计算器", "计算简单四则运算表达式", "builtin"),
                ("kb.search", "知识库检索", "按关键词检索已索引文档", "builtin"),
            ];
            for (name, title, desc, kind) in builtins {
                conn.execute(
                    "INSERT OR IGNORE INTO tools(name, title, description, kind, spec_json, enabled, builtin)
                     VALUES (?1, ?2, ?3, ?4, ?5, 1, 1)",
                    params![name, title, desc, kind, json!({ "risk": "low", "approval": "never" }).to_string()],
                )
                .map_err(db_err)?;
            }
            Ok(())
        })
    }

    pub fn with<T>(&self, f: impl FnOnce(&Connection) -> LsResult<T>) -> LsResult<T> {
        let conn = self.conn.lock().map_err(|_| LsError::internal("数据库锁中毒"))?;
        f(&conn)
    }

    pub fn kv_get(&self, key: &str) -> LsResult<Option<Value>> {
        self.with(|conn| {
            let raw: Option<String> = conn
                .query_row("SELECT value FROM kv WHERE key = ?1", params![key], |r| r.get(0))
                .optional()
                .map_err(db_err)?;
            Ok(raw.and_then(|s| serde_json::from_str(&s).ok()))
        })
    }

    pub fn kv_set(&self, key: &str, value: &Value) -> LsResult<()> {
        self.with(|conn| {
            conn.execute(
                "INSERT INTO kv(key, value) VALUES (?1, ?2)
                 ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                params![key, value.to_string()],
            )
            .map_err(db_err)?;
            Ok(())
        })
    }

    pub fn audit(
        &self,
        event: &str,
        actor: &str,
        tool: Option<&str>,
        decision: &str,
        reason: &str,
    ) -> LsResult<()> {
        self.with(|conn| {
            conn.execute(
                "INSERT INTO audit_logs(id, at, event, actor, tool, decision, reason)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![
                    ls_core::new_id("aud"),
                    now_rfc3339(),
                    event,
                    actor,
                    tool,
                    decision,
                    reason
                ],
            )
            .map_err(db_err)?;
            Ok(())
        })
    }
}

fn db_err(err: rusqlite::Error) -> LsError {
    LsError::internal(format!("SQLite: {err}"))
}

pub fn row_json(value: Option<String>) -> Value {
    value
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or(Value::Null)
}
