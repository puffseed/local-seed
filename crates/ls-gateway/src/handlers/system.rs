use axum::extract::{Path, Query, State};
use axum::response::sse::{Event, KeepAlive, Sse};
use axum::response::Response;
use axum::Json;
use futures_util::stream;
use ls_core::{now_rfc3339, API_VERSION};
use rusqlite::params;
use serde::Deserialize;
use serde_json::{json, Value};
use sysinfo::System;

use crate::engine::find_sidecar;
use crate::http::{fail, ok, page};
use crate::state::SharedState;

pub async fn health(State(st): State<SharedState>) -> Response {
    Json(json!({
        "ok": true,
        "data": {
            "status": "ready",
            "uptime_ms": st.uptime_ms(),
            "engines_ready": 0,
            "api_version": API_VERSION
        },
        "trace_id": ls_core::new_id("tr")
    }))
    .into_response_ok()
}

trait IntoOk {
    fn into_response_ok(self) -> Response;
}
impl IntoOk for Json<Value> {
    fn into_response_ok(self) -> Response {
        axum::response::IntoResponse::into_response(self)
    }
}

pub async fn info(State(st): State<SharedState>) -> Response {
    ok(json!({
        "app_version": env!("CARGO_PKG_VERSION"),
        "api_version": API_VERSION,
        "data_root": st.data_root.to_string_lossy(),
        "uptime_ms": st.uptime_ms()
    }))
}

pub async fn capabilities(State(st): State<SharedState>) -> Response {
    let mut sys = System::new();
    sys.refresh_memory();
    sys.refresh_cpu_all();
    let llama = find_sidecar(&st.data_root, "llama-server").is_some();
    ok(json!({
        "api_version": API_VERSION,
        "app_version": env!("CARGO_PKG_VERSION"),
        "platform": platform(),
        "arch": std::env::consts::ARCH,
        "hardware": {
            "cpu_cores": sys.cpus().len().max(1),
            "ram_gb": ((sys.total_memory() as f64) / 1024.0 / 1024.0 / 1024.0 * 10.0).round() / 10.0,
            "disk_free_gb": 0,
            "gpu": []
        },
        "features": {
            "chat": llama,
            "embedding": false,
            "rerank": false,
            "vision": false,
            "asr": false,
            "tts": false,
            "image_gen": false,
            "video_understand": false,
            "finetune": false,
            "gui_agent": false,
            "network_egress": false
        },
        "limits": {
            "max_context_tokens_default": 8192,
            "max_upload_mb": 512,
            "max_concurrent_generations": 1,
            "max_agent_steps": 40
        },
        "policy_profile": st.store.kv_get("policy").ok().flatten()
            .and_then(|v| v.get("profile").and_then(Value::as_str).map(ToOwned::to_owned))
            .unwrap_or_else(|| "standard".into())
    }))
}

pub async fn metrics(State(st): State<SharedState>) -> Response {
    let mut sys = System::new();
    sys.refresh_cpu_all();
    sys.refresh_memory();
    ok(json!({
        "cpu_pct": sys.global_cpu_usage(),
        "ram_used_gb": ((sys.used_memory() as f64) / 1024.0 / 1024.0 / 1024.0 * 10.0).round() / 10.0,
        "vram_used_gb": 0,
        "loaded_models": [],
        "queue": { "waiting": 0, "running": 0 },
        "generation": { "tokens_per_sec_avg": 0, "ttft_ms_avg": 0 },
        "uptime_ms": st.uptime_ms()
    }))
}

pub async fn engines(State(st): State<SharedState>) -> Response {
    let slots = st.engines.lock().await;
    let names = ["llama", "whisper", "sd", "piper"];
    let items: Vec<Value> = names
        .iter()
        .map(|name| {
            let slot = slots.get(*name);
            let binary = match *name {
                "llama" => "llama-server",
                "whisper" => "whisper-server",
                other => other,
            };
            json!({
                "name": name,
                "kind": match *name {
                    "llama" => json!(["chat","embedding","rerank","vision"]),
                    "whisper" => json!(["asr"]),
                    "sd" => json!(["image"]),
                    _ => json!(["tts"])
                },
                "state": slot.map(|s| s.state.clone()).unwrap_or_else(|| "stopped".into()),
                "port": slot.and_then(|s| s.port),
                "binary": binary,
                "healthy": slot.map(|s| s.state == "running").unwrap_or(false),
                "available": find_sidecar(&st.data_root, binary).is_some()
            })
        })
        .collect();
    ok(json!({ "items": items }))
}

pub async fn engine_start(Path(name): Path<String>) -> Response {
    fail(ls_core::LsError::new(
        "LS-3001",
        503,
        format!("引擎 {name} 需在加载模型时由调度器拉起"),
    )
    .hint("先导入 GGUF，再调用 POST /api/v1/models/{id}/load"))
}

pub async fn engine_stop(State(st): State<SharedState>, Path(name): Path<String>) -> Response {
    let mut slots = st.engines.lock().await;
    if let Some(slot) = slots.get_mut(&name) {
        if let Some(child) = slot.child.as_mut() {
            let _ = child.kill().await;
        }
        slot.state = "stopped".into();
        slot.port = None;
        slot.child = None;
    }
    crate::http::no_content()
}

pub async fn engine_restart(State(st): State<SharedState>, Path(name): Path<String>) -> Response {
    engine_stop(State(st), Path(name)).await;
    crate::http::accepted(json!({ "status": "restarting" }))
}

pub async fn engine_logs(State(st): State<SharedState>, Path(name): Path<String>) -> Response {
    let slots = st.engines.lock().await;
    let logs = slots
        .get(&name)
        .map(|s| s.logs.join("\n"))
        .unwrap_or_default();
    (axum::http::StatusCode::OK, logs).into_response_plain()
}

trait Plain {
    fn into_response_plain(self) -> Response;
}
impl Plain for (axum::http::StatusCode, String) {
    fn into_response_plain(self) -> Response {
        axum::response::IntoResponse::into_response(self)
    }
}

pub async fn routing(State(st): State<SharedState>) -> Response {
    match st.store.kv_get("routing") {
        Ok(v) => ok(v.unwrap_or(json!({ "aliases": {}, "rules": [] }))),
        Err(e) => fail(e),
    }
}

pub async fn put_routing(State(st): State<SharedState>, Json(body): Json<Value>) -> Response {
    match st.store.kv_set("routing", &body) {
        Ok(()) => ok(body),
        Err(e) => fail(e),
    }
}

pub async fn put_aliases(State(st): State<SharedState>, Json(body): Json<Value>) -> Response {
    let mut routing = st
        .store
        .kv_get("routing")
        .ok()
        .flatten()
        .unwrap_or(json!({ "aliases": {}, "rules": [] }));
    routing["aliases"] = body;
    match st.store.kv_set("routing", &routing) {
        Ok(()) => ok(routing),
        Err(e) => fail(e),
    }
}

pub async fn jobs(State(st): State<SharedState>) -> Response {
    list_table(&st, "SELECT id, kind, status, progress_json, message, started_at, finished_at FROM jobs ORDER BY started_at DESC LIMIT 100", |row| {
        json!({
            "job_id": row.get::<_, String>(0).unwrap_or_default(),
            "kind": row.get::<_, Option<String>>(1).ok().flatten(),
            "status": row.get::<_, Option<String>>(2).ok().flatten(),
            "progress": row.get::<_, Option<String>>(3).ok().flatten().and_then(|s| serde_json::from_str::<Value>(&s).ok()),
            "message": row.get::<_, Option<String>>(4).ok().flatten(),
            "started_at": row.get::<_, Option<String>>(5).ok().flatten(),
            "finished_at": row.get::<_, Option<String>>(6).ok().flatten()
        })
    })
}

pub async fn job_get(State(st): State<SharedState>, Path(job_id): Path<String>) -> Response {
    let result = st.store.with(|conn| {
        conn.query_row(
            "SELECT id, kind, status, progress_json, message FROM jobs WHERE id = ?1",
            params![job_id],
            |row| {
                Ok(json!({
                    "job_id": row.get::<_, String>(0)?,
                    "kind": row.get::<_, Option<String>>(1)?,
                    "status": row.get::<_, Option<String>>(2)?,
                    "progress": row.get::<_, Option<String>>(3)?.and_then(|s| serde_json::from_str::<Value>(&s).ok()),
                    "message": row.get::<_, Option<String>>(4)?
                }))
            },
        )
        .map_err(|_| ls_core::LsError::not_found("任务不存在"))
    });
    match result {
        Ok(v) => ok(v),
        Err(e) => fail(e),
    }
}

pub async fn job_cancel(State(st): State<SharedState>, Path(job_id): Path<String>) -> Response {
    let result = st.store.with(|conn| {
        conn.execute(
            "UPDATE jobs SET status = 'canceled', finished_at = ?1 WHERE id = ?2",
            params![now_rfc3339(), job_id],
        )
        .map_err(|e| ls_core::LsError::internal(e.to_string()))?;
        Ok(())
    });
    match result {
        Ok(()) => ok(json!({ "job_id": job_id, "status": "canceled" })),
        Err(e) => fail(e),
    }
}

pub async fn runtime_packages() -> Response {
    ok(json!({ "schema_version": 1, "channel": "stable", "packages": [] }))
}

pub async fn storage_status(State(st): State<SharedState>) -> Response {
    let chunks = st
        .store
        .with(|conn| {
            conn.query_row("SELECT COUNT(*) FROM chunks", [], |r| r.get::<_, i64>(0))
                .map_err(|e| ls_core::LsError::internal(e.to_string()))
        })
        .unwrap_or(0);
    ok(json!({
        "backend": "sqlite_vec",
        "sqlite_is_source_of_truth": true,
        "chunk_count": chunks,
        "hint_switch_qdrant": chunks > 500_000,
        "backup_includes_vectors": false
    }))
}

pub async fn settings(State(st): State<SharedState>) -> Response {
    match st.store.kv_get("settings") {
        Ok(v) => ok(v.unwrap_or(json!({}))),
        Err(e) => fail(e),
    }
}

pub async fn patch_settings(State(st): State<SharedState>, Json(body): Json<Value>) -> Response {
    let mut current = st.store.kv_get("settings").ok().flatten().unwrap_or(json!({}));
    if let (Some(dst), Some(src)) = (current.as_object_mut(), body.as_object()) {
        for (k, v) in src {
            dst.insert(k.clone(), v.clone());
        }
    }
    match st.store.kv_set("settings", &current) {
        Ok(()) => ok(current),
        Err(e) => fail(e),
    }
}

pub async fn policy(State(st): State<SharedState>) -> Response {
    match st.store.kv_get("policy") {
        Ok(v) => ok(v.unwrap_or(json!({}))),
        Err(e) => fail(e),
    }
}

pub async fn put_policy(State(st): State<SharedState>, Json(body): Json<Value>) -> Response {
    match st.store.kv_set("policy", &body) {
        Ok(()) => {
            let _ = st.store.audit("policy.update", "ui", None, "allow", "策略已更新");
            ok(body)
        }
        Err(e) => fail(e),
    }
}

#[derive(Deserialize)]
pub struct PathBody {
    path: String,
}

pub async fn import_policy(State(st): State<SharedState>, Json(body): Json<PathBody>) -> Response {
    match std::fs::read_to_string(&body.path)
        .ok()
        .and_then(|t| serde_json::from_str::<Value>(&t).ok())
    {
        Some(v) => put_policy(State(st), Json(v)).await,
        None => fail(ls_core::LsError::bad_request("无法读取策略文件")),
    }
}

pub async fn audit(State(st): State<SharedState>) -> Response {
    list_table(
        &st,
        "SELECT id, at, event, actor, tool, decision, reason FROM audit_logs ORDER BY at DESC LIMIT 200",
        |row| {
            json!({
                "id": row.get::<_, String>(0).unwrap_or_default(),
                "at": row.get::<_, String>(1).unwrap_or_default(),
                "event": row.get::<_, Option<String>>(2).ok().flatten(),
                "actor": row.get::<_, Option<String>>(3).ok().flatten(),
                "tool": row.get::<_, Option<String>>(4).ok().flatten(),
                "decision": row.get::<_, Option<String>>(5).ok().flatten(),
                "reason": row.get::<_, Option<String>>(6).ok().flatten()
            })
        },
    )
}

pub async fn memory_list(State(st): State<SharedState>) -> Response {
    list_table(
        &st,
        "SELECT id, kind, text, scope, created_at FROM memory_entries WHERE deleted_at IS NULL",
        |row| {
            json!({
                "id": row.get::<_, String>(0).unwrap_or_default(),
                "kind": row.get::<_, Option<String>>(1).ok().flatten(),
                "text": row.get::<_, Option<String>>(2).ok().flatten(),
                "scope": row.get::<_, Option<String>>(3).ok().flatten(),
                "created_at": row.get::<_, Option<String>>(4).ok().flatten()
            })
        },
    )
}

pub async fn empty_list() -> Response {
    ok(page(vec![]))
}

pub async fn prompts_list(State(st): State<SharedState>) -> Response {
    list_table(
        &st,
        "SELECT id, name, content, category, version, updated_at FROM prompts ORDER BY updated_at DESC",
        |row| {
            json!({
                "prompt_id": row.get::<_, String>(0).unwrap_or_default(),
                "name": row.get::<_, Option<String>>(1).ok().flatten(),
                "content": row.get::<_, Option<String>>(2).ok().flatten(),
                "category": row.get::<_, Option<String>>(3).ok().flatten(),
                "version": row.get::<_, Option<i64>>(4).ok().flatten(),
                "updated_at": row.get::<_, Option<String>>(5).ok().flatten()
            })
        },
    )
}

pub async fn prompts_create(State(st): State<SharedState>, Json(body): Json<Value>) -> Response {
    let id = ls_core::new_id("prm");
    let now = now_rfc3339();
    let result = st.store.with(|conn| {
        conn.execute(
            "INSERT INTO prompts(id, name, content, variables_json, category, tags_json, version, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7, ?7)",
            params![
                id,
                body.get("name").and_then(Value::as_str).unwrap_or("未命名"),
                body.get("content").and_then(Value::as_str).unwrap_or(""),
                body.get("variables").cloned().unwrap_or(json!([])).to_string(),
                body.get("category").and_then(Value::as_str),
                body.get("tags").cloned().unwrap_or(json!([])).to_string(),
                now
            ],
        )
        .map_err(|e| ls_core::LsError::internal(e.to_string()))?;
        Ok(())
    });
    match result {
        Ok(()) => crate::http::created(json!({ "prompt_id": id })),
        Err(e) => fail(e),
    }
}

pub async fn prompts_get(State(st): State<SharedState>, Path(prompt_id): Path<String>) -> Response {
    let result = st.store.with(|conn| {
        conn.query_row(
            "SELECT id, name, content, variables_json, category FROM prompts WHERE id = ?1",
            params![prompt_id],
            |row| {
                Ok(json!({
                    "prompt_id": row.get::<_, String>(0)?,
                    "name": row.get::<_, Option<String>>(1)?,
                    "content": row.get::<_, Option<String>>(2)?,
                    "variables": row.get::<_, Option<String>>(3)?.and_then(|s| serde_json::from_str::<Value>(&s).ok()),
                    "category": row.get::<_, Option<String>>(4)?
                }))
            },
        )
        .map_err(|_| ls_core::LsError::not_found("提示词不存在"))
    });
    match result {
        Ok(v) => ok(v),
        Err(e) => fail(e),
    }
}

pub async fn prompts_patch(
    State(st): State<SharedState>,
    Path(prompt_id): Path<String>,
    Json(body): Json<Value>,
) -> Response {
    let result = st.store.with(|conn| {
        conn.execute(
            "UPDATE prompts SET name = COALESCE(?1, name), content = COALESCE(?2, content), updated_at = ?3, version = version + 1 WHERE id = ?4",
            params![
                body.get("name").and_then(Value::as_str),
                body.get("content").and_then(Value::as_str),
                now_rfc3339(),
                prompt_id
            ],
        )
        .map_err(|e| ls_core::LsError::internal(e.to_string()))?;
        Ok(())
    });
    match result {
        Ok(()) => prompts_get(State(st), Path(prompt_id)).await,
        Err(e) => fail(e),
    }
}

pub async fn prompts_delete(State(st): State<SharedState>, Path(prompt_id): Path<String>) -> Response {
    let _ = st.store.with(|conn| {
        conn.execute("DELETE FROM prompts WHERE id = ?1", params![prompt_id])
            .map_err(|e| ls_core::LsError::internal(e.to_string()))?;
        Ok(())
    });
    crate::http::no_content()
}

pub async fn prompts_render(
    State(st): State<SharedState>,
    Path(prompt_id): Path<String>,
    Json(body): Json<Value>,
) -> Response {
    match prompts_get(State(st), Path(prompt_id)).await {
        resp => {
            let _ = (resp, body);
            fail(ls_core::LsError::not_ready("提示词渲染将在读取实现后接通"))
        }
    }
}

pub async fn agents_list(State(st): State<SharedState>) -> Response {
    list_table(
        &st,
        "SELECT id, name, model, system_prompt FROM agents",
        |row| {
            json!({
                "agent_id": row.get::<_, String>(0).unwrap_or_default(),
                "name": row.get::<_, Option<String>>(1).ok().flatten(),
                "model": row.get::<_, Option<String>>(2).ok().flatten(),
                "system_prompt": row.get::<_, Option<String>>(3).ok().flatten()
            })
        },
    )
}

pub async fn agents_create(State(st): State<SharedState>, Json(body): Json<Value>) -> Response {
    let id = ls_core::new_id("agt");
    let result = st.store.with(|conn| {
        conn.execute(
            "INSERT INTO agents(id, name, model, system_prompt, tools_json, budget_json, approval_json, collection_ids_json, version)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 1)",
            params![
                id,
                body.get("name").and_then(Value::as_str).unwrap_or("未命名 Agent"),
                body.get("model").and_then(Value::as_str).unwrap_or("localseed-default"),
                body.get("system_prompt").and_then(Value::as_str).unwrap_or(""),
                body.get("tools").cloned().unwrap_or(json!([])).to_string(),
                body.get("budget").cloned().unwrap_or(json!({})).to_string(),
                body.get("approval").cloned().unwrap_or(json!({})).to_string(),
                body.get("collection_ids").cloned().unwrap_or(json!([])).to_string()
            ],
        )
        .map_err(|e| ls_core::LsError::internal(e.to_string()))?;
        Ok(())
    });
    match result {
        Ok(()) => crate::http::created(json!({ "agent_id": id })),
        Err(e) => fail(e),
    }
}

pub async fn agents_get(State(st): State<SharedState>, Path(agent_id): Path<String>) -> Response {
    let result = st.store.with(|conn| {
        conn.query_row(
            "SELECT id, name, model, system_prompt, tools_json FROM agents WHERE id = ?1",
            params![agent_id],
            |row| {
                Ok(json!({
                    "agent_id": row.get::<_, String>(0)?,
                    "name": row.get::<_, Option<String>>(1)?,
                    "model": row.get::<_, Option<String>>(2)?,
                    "system_prompt": row.get::<_, Option<String>>(3)?,
                    "tools": row.get::<_, Option<String>>(4)?.and_then(|s| serde_json::from_str::<Value>(&s).ok())
                }))
            },
        )
        .map_err(|_| ls_core::LsError::not_found("Agent 不存在"))
    });
    match result {
        Ok(v) => ok(v),
        Err(e) => fail(e),
    }
}

pub async fn agents_patch(
    State(st): State<SharedState>,
    Path(agent_id): Path<String>,
    Json(body): Json<Value>,
) -> Response {
    let _ = st.store.with(|conn| {
        conn.execute(
            "UPDATE agents SET name = COALESCE(?1, name), model = COALESCE(?2, model), system_prompt = COALESCE(?3, system_prompt) WHERE id = ?4",
            params![
                body.get("name").and_then(Value::as_str),
                body.get("model").and_then(Value::as_str),
                body.get("system_prompt").and_then(Value::as_str),
                agent_id
            ],
        )
        .map_err(|e| ls_core::LsError::internal(e.to_string()))?;
        Ok(())
    });
    agents_get(State(st), Path(agent_id)).await
}

pub async fn agents_delete(State(st): State<SharedState>, Path(agent_id): Path<String>) -> Response {
    let _ = st.store.with(|conn| {
        conn.execute("DELETE FROM agents WHERE id = ?1", params![agent_id])
            .map_err(|e| ls_core::LsError::internal(e.to_string()))?;
        Ok(())
    });
    crate::http::no_content()
}

pub async fn runs_list(State(st): State<SharedState>) -> Response {
    list_table(&st, "SELECT id, agent_id, status, started_at FROM runs", |row| {
        json!({
            "run_id": row.get::<_, String>(0).unwrap_or_default(),
            "agent_id": row.get::<_, Option<String>>(1).ok().flatten(),
            "status": row.get::<_, Option<String>>(2).ok().flatten(),
            "started_at": row.get::<_, Option<String>>(3).ok().flatten()
        })
    })
}

pub async fn file_link(State(st): State<SharedState>, Json(body): Json<PathBody>) -> Response {
    let id = ls_core::new_id("file");
    let path = std::path::PathBuf::from(&body.path);
    let name = path
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("file")
        .to_string();
    let size = std::fs::metadata(&path).map(|m| m.len() as i64).unwrap_or(0);
    let result = st.store.with(|conn| {
        conn.execute(
            "INSERT INTO files(id, name, path, size_bytes, created_at) VALUES (?1, ?2, ?3, ?4, ?5)",
            params![id, name, body.path, size, now_rfc3339()],
        )
        .map_err(|e| ls_core::LsError::internal(e.to_string()))?;
        Ok(())
    });
    match result {
        Ok(()) => crate::http::created(json!({ "file_id": id, "name": name, "path": body.path })),
        Err(e) => fail(e),
    }
}

pub async fn file_get(State(st): State<SharedState>, Path(file_id): Path<String>) -> Response {
    let result = st.store.with(|conn| {
        conn.query_row(
            "SELECT id, name, path, size_bytes FROM files WHERE id = ?1",
            params![file_id],
            |row| {
                Ok(json!({
                    "file_id": row.get::<_, String>(0)?,
                    "name": row.get::<_, Option<String>>(1)?,
                    "path": row.get::<_, Option<String>>(2)?,
                    "size_bytes": row.get::<_, Option<i64>>(3)?
                }))
            },
        )
        .map_err(|_| ls_core::LsError::not_found("文件不存在"))
    });
    match result {
        Ok(v) => ok(v),
        Err(e) => fail(e),
    }
}

#[derive(Deserialize)]
pub struct EventQuery {
    #[allow(dead_code)]
    topics: Option<String>,
}

pub async fn events(Query(_q): Query<EventQuery>) -> Sse<impl futures_util::Stream<Item = Result<Event, std::convert::Infallible>>> {
    let stream = stream::once(async {
        Ok(Event::default()
            .event("engine.state")
            .data(json!({ "name": "llama", "state": "stopped" }).to_string()))
    });
    Sse::new(stream).keep_alive(KeepAlive::new().interval(std::time::Duration::from_secs(15)).text("ping"))
}

fn list_table(
    st: &SharedState,
    sql: &str,
    map: impl Fn(&rusqlite::Row<'_>) -> Value,
) -> Response {
    let result = st.store.with(|conn| {
        let mut stmt = conn
            .prepare(sql)
            .map_err(|e| ls_core::LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map([], |row| Ok(map(row)))
            .map_err(|e| ls_core::LsError::internal(e.to_string()))?;
        let mut items = Vec::new();
        for row in rows {
            items.push(row.map_err(|e| ls_core::LsError::internal(e.to_string()))?);
        }
        Ok(items)
    });
    match result {
        Ok(items) => ok(page(items)),
        Err(e) => fail(e),
    }
}

fn platform() -> &'static str {
    if cfg!(target_os = "windows") {
        "windows"
    } else if cfg!(target_os = "macos") {
        "macos"
    } else {
        "linux"
    }
}
