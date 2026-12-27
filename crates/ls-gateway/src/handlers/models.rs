use std::path::{Path, PathBuf};

use axum::extract::{Path as AxumPath, Query, State};
use axum::response::Response;
use axum::Json;
use ls_core::{now_rfc3339, LsError};
use rusqlite::params;
use serde::Deserialize;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};

use crate::engine::{find_sidecar, free_port, spawn_llama, wait_http_ready, EngineSlot};
use crate::gguf::parse_gguf;
use crate::http::{created, fail, no_content, ok, page};
use crate::state::SharedState;

#[derive(Deserialize)]
pub struct ListQuery {
    r#type: Option<String>,
    status: Option<String>,
    q: Option<String>,
}

pub async fn list(State(st): State<SharedState>, Query(q): Query<ListQuery>) -> Response {
    let result = st.store.with(|conn| {
        let mut stmt = conn
            .prepare("SELECT id, name, family, type, format, quant, params_b, context_length, vram_required_mb, has_mmproj, license_id, license_accepted, path, size_bytes, sha256, tags_json, status FROM models")
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map([], |row| Ok(model_row(row)))
            .map_err(|e| LsError::internal(e.to_string()))?;
        let mut items = Vec::new();
        for row in rows {
            let item = row.map_err(|e| LsError::internal(e.to_string()))?;
            if let Some(t) = &q.r#type {
                if item.get("type").and_then(Value::as_str) != Some(t) {
                    continue;
                }
            }
            if let Some(status) = &q.status {
                if item.get("status").and_then(Value::as_str) != Some(status) {
                    continue;
                }
            }
            if let Some(keyword) = &q.q {
                let name = item.get("name").and_then(Value::as_str).unwrap_or("");
                if !name.to_ascii_lowercase().contains(&keyword.to_ascii_lowercase()) {
                    continue;
                }
            }
            items.push(item);
        }
        Ok(items)
    });
    match result {
        Ok(items) => ok(page(items)),
        Err(e) => fail(e),
    }
}

#[derive(Deserialize)]
pub struct ImportBody {
    path: String,
    #[serde(default = "default_mode")]
    mode: String,
    tags: Option<Vec<String>>,
}
fn default_mode() -> String {
    "link".into()
}

pub async fn import(State(st): State<SharedState>, Json(body): Json<ImportBody>) -> Response {
    match import_inner(&st, body).await {
        Ok(v) => created(v),
        Err(e) => fail(e),
    }
}

async fn import_inner(st: &SharedState, body: ImportBody) -> Result<Value, LsError> {
    let src = PathBuf::from(&body.path);
    if !src.exists() {
        return Err(LsError::not_found("模型文件不存在"));
    }
    let ext = src
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if ext == "safetensors" {
        return Err(LsError::new("LS-2004", 422, "Safetensors 需先转换为 GGUF")
            .hint("请下载对应的 GGUF 版本，或安装可选 Python 转换组件"));
    }
    if ext != "gguf" {
        return Err(LsError::new("LS-2004", 422, "当前仅支持导入 GGUF"));
    }
    let meta = parse_gguf(&src)?;
    let bytes = std::fs::read(&src).map_err(|e| LsError::internal(e.to_string()))?;
    let sha = hex::encode(Sha256::digest(&bytes));
    let size = bytes.len() as i64;
    drop(bytes);

    let dest = if body.mode == "copy" || body.mode == "move" {
        let dest = st.data_root.join("models").join(src.file_name().unwrap());
        if body.mode == "copy" {
            std::fs::copy(&src, &dest).map_err(|e| LsError::internal(e.to_string()))?;
        } else {
            std::fs::rename(&src, &dest).map_err(|e| LsError::internal(e.to_string()))?;
        }
        dest
    } else {
        src
    };

    let id = ls_core::new_id("mdl");
    let name = meta
        .get("name")
        .and_then(Value::as_str)
        .unwrap_or("model")
        .to_string();
    st.store.with(|conn| {
        conn.execute(
            "INSERT INTO models(id, name, family, type, format, quant, context_length, path, size_bytes, sha256, tags_json, status, created_at)
             VALUES (?1, ?2, ?3, 'chat', 'gguf', ?4, ?5, ?6, ?7, ?8, ?9, 'ready', ?10)",
            params![
                id,
                name,
                meta.get("family").and_then(Value::as_str),
                meta.get("quant").and_then(Value::as_str),
                meta.get("context_length").and_then(Value::as_u64).map(|n| n as i64),
                dest.to_string_lossy(),
                size,
                sha,
                json!(body.tags.unwrap_or_default()).to_string(),
                now_rfc3339()
            ],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    })?;
    let _ = st.store.audit("model.import", "ui", None, "allow", &id);
    get_model(st, &id)
}

pub async fn download() -> Response {
    fail(LsError::new("LS-6003", 403, "默认禁止出网下载")
        .hint("请从本地路径导入模型，或在设置中加入局域网镜像白名单后再试"))
}

pub async fn get(State(st): State<SharedState>, AxumPath(model_id): AxumPath<String>) -> Response {
    match get_model(&st, &model_id) {
        Ok(v) => ok(v),
        Err(e) => fail(e),
    }
}

pub async fn delete(
    State(st): State<SharedState>,
    AxumPath(model_id): AxumPath<String>,
    Query(q): Query<PurgeQuery>,
) -> Response {
    let model = match get_model(&st, &model_id) {
        Ok(v) => v,
        Err(e) => return fail(e),
    };
    if q.purge.unwrap_or(false) {
        if let Some(path) = model.get("path").and_then(Value::as_str) {
            let _ = std::fs::remove_file(path);
        }
    }
    let _ = st.store.with(|conn| {
        conn.execute("DELETE FROM models WHERE id = ?1", params![model_id])
            .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    no_content()
}

#[derive(Deserialize)]
pub struct PurgeQuery {
    purge: Option<bool>,
}

#[derive(Deserialize)]
pub struct LoadBody {
    context_length: Option<u32>,
}

pub async fn load(
    State(st): State<SharedState>,
    AxumPath(model_id): AxumPath<String>,
    Json(body): Json<LoadBody>,
) -> Response {
    match load_inner(&st, &model_id, body.context_length.unwrap_or(8192)).await {
        Ok(v) => ok(v),
        Err(e) => fail(e),
    }
}

async fn load_inner(st: &SharedState, model_id: &str, ctx: u32) -> Result<Value, LsError> {
    let model = get_model(st, model_id)?;
    let path = model
        .get("path")
        .and_then(Value::as_str)
        .ok_or_else(|| LsError::not_found("模型路径缺失"))?;
    if !Path::new(path).exists() {
        return Err(LsError::new("LS-2001", 404, "模型文件缺失").hint("文件可能已被外部删除"));
    }
    let Some(binary) = find_sidecar(&st.data_root, "llama-server") else {
        return Err(LsError::new("LS-3001", 503, "未找到可用的 llama-server")
            .hint("将 CPU 版 llama-server 放入数据目录 runtime/cpu，或确保 PATH 中可执行"));
    };
    let port = free_port().await?;
    let child = spawn_llama(&binary, Path::new(path), port, ctx).await?;
    {
        let mut slots = st.engines.lock().await;
        let mut slot = EngineSlot::idle("llama");
        slot.child = Some(child);
        slot.port = Some(port);
        slot.state = "starting".into();
        slot.binary = Some(binary);
        slots.insert("llama".into(), slot);
    }
    if !wait_http_ready(port, 20_000).await {
        return Err(LsError::new("LS-2003", 500, "llama-server 启动超时")
            .hint("检查模型是否损坏，或先用 CPU 运行时验证"));
    }
    {
        let mut slots = st.engines.lock().await;
        if let Some(slot) = slots.get_mut("llama") {
            slot.state = "running".into();
        }
        *st.loaded_model.lock().await = Some(model_id.to_string());
    }
    let _ = st.store.with(|conn| {
        conn.execute(
            "UPDATE models SET status = 'loaded' WHERE id = ?1",
            params![model_id],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        conn.execute(
            "INSERT INTO model_aliases(alias, model_id, kind) VALUES ('localseed-default', ?1, 'default')
             ON CONFLICT(alias) DO UPDATE SET model_id = excluded.model_id",
            params![model_id],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    Ok(json!({
        "model_id": model_id,
        "status": "loaded",
        "applied": { "gpu_layers": 0, "context_length": ctx },
        "engine_port": port
    }))
}

pub async fn unload(State(st): State<SharedState>, AxumPath(model_id): AxumPath<String>) -> Response {
    {
        let mut slots = st.engines.lock().await;
        if let Some(slot) = slots.get_mut("llama") {
            if let Some(child) = slot.child.as_mut() {
                let _ = child.kill().await;
            }
            slot.state = "stopped".into();
            slot.child = None;
            slot.port = None;
        }
        *st.loaded_model.lock().await = None;
    }
    let _ = st.store.with(|conn| {
        conn.execute(
            "UPDATE models SET status = 'ready' WHERE id = ?1",
            params![model_id],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    no_content()
}

pub fn get_model(st: &SharedState, model_id: &str) -> Result<Value, LsError> {
    st.store.with(|conn| {
        conn.query_row(
            "SELECT id, name, family, type, format, quant, params_b, context_length, vram_required_mb, has_mmproj, license_id, license_accepted, path, size_bytes, sha256, tags_json, status FROM models WHERE id = ?1",
            params![model_id],
            |row| Ok(model_row(row)),
        )
        .map_err(|_| LsError::new("LS-2001", 404, "模型不存在"))
    })
}

pub fn resolve_alias(st: &SharedState, alias: &str) -> Result<(String, Option<u16>), LsError> {
    if let Ok(model) = get_model(st, alias) {
        let id = model.get("model_id").and_then(Value::as_str).unwrap_or(alias).to_string();
        return Ok((id, engine_port_blocking(st)));
    }
    let mapped = st.store.with(|conn| {
        conn.query_row(
            "SELECT model_id FROM model_aliases WHERE alias = ?1",
            params![alias],
            |r| r.get::<_, String>(0),
        )
        .map_err(|_| LsError::new("LS-2001", 404, format!("模型别名未解析: {alias}")))
    })?;
    Ok((mapped, engine_port_blocking(st)))
}

fn engine_port_blocking(st: &SharedState) -> Option<u16> {
    st.engines.try_lock().ok().and_then(|g| g.get("llama").and_then(|s| s.port))
}

fn model_row(row: &rusqlite::Row<'_>) -> Value {
    json!({
        "model_id": row.get::<_, String>(0).unwrap_or_default(),
        "name": row.get::<_, String>(1).unwrap_or_default(),
        "family": row.get::<_, Option<String>>(2).ok().flatten(),
        "type": row.get::<_, String>(3).unwrap_or_default(),
        "format": row.get::<_, String>(4).unwrap_or_default(),
        "quant": row.get::<_, Option<String>>(5).ok().flatten(),
        "params_b": row.get::<_, Option<f64>>(6).ok().flatten(),
        "context_length": row.get::<_, Option<i64>>(7).ok().flatten(),
        "vram_required_mb": row.get::<_, Option<i64>>(8).ok().flatten(),
        "has_mmproj": row.get::<_, Option<i64>>(9).ok().flatten().unwrap_or(0) == 1,
        "license": {
            "id": row.get::<_, Option<String>>(10).ok().flatten(),
            "accepted": row.get::<_, Option<i64>>(11).ok().flatten().unwrap_or(0) == 1
        },
        "path": row.get::<_, String>(12).unwrap_or_default(),
        "size_bytes": row.get::<_, Option<i64>>(13).ok().flatten(),
        "sha256": row.get::<_, Option<String>>(14).ok().flatten(),
        "tags": row.get::<_, Option<String>>(15).ok().flatten().and_then(|s| serde_json::from_str::<Value>(&s).ok()).unwrap_or(json!([])),
        "status": row.get::<_, String>(16).unwrap_or_else(|_| "ready".into()),
        "alias": []
    })
}
