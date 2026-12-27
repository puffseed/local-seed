use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::Json;
use ls_agent::{eval_calc, time_now};
use ls_core::LsError;
use rusqlite::params;
use serde_json::{json, Value};

use crate::http::{created, fail, no_content, ok, page};
use crate::state::SharedState;

pub async fn list(State(st): State<SharedState>) -> Response {
    let result = st.store.with(|conn| {
        let mut stmt = conn
            .prepare("SELECT name, title, description, kind, plugin_id, spec_json, enabled, builtin FROM tools")
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map([], |row| {
                Ok(json!({
                    "name": row.get::<_, String>(0)?,
                    "title": row.get::<_, Option<String>>(1)?,
                    "description": row.get::<_, Option<String>>(2)?,
                    "kind": row.get::<_, Option<String>>(3)?,
                    "plugin_id": row.get::<_, Option<String>>(4)?,
                    "spec": row.get::<_, Option<String>>(5)?.and_then(|s| serde_json::from_str::<Value>(&s).ok()),
                    "enabled": row.get::<_, i64>(6)? == 1,
                    "builtin": row.get::<_, i64>(7)? == 1
                }))
            })
            .map_err(|e| LsError::internal(e.to_string()))?;
        let mut items = Vec::new();
        for row in rows {
            items.push(row.map_err(|e| LsError::internal(e.to_string()))?);
        }
        Ok(items)
    });
    match result {
        Ok(items) => ok(page(items)),
        Err(e) => fail(e),
    }
}

pub async fn register(State(st): State<SharedState>, Json(body): Json<Value>) -> Response {
    let Some(name) = body.get("name").and_then(Value::as_str) else {
        return fail(LsError::bad_request("缺少 name"));
    };
    let result = st.store.with(|conn| {
        conn.execute(
            "INSERT INTO tools(name, title, description, kind, spec_json, enabled, builtin)
             VALUES (?1, ?2, ?3, ?4, ?5, 1, 0)",
            params![
                name,
                body.get("title").and_then(Value::as_str).unwrap_or(name),
                body.get("description").and_then(Value::as_str).unwrap_or(""),
                body.get("kind").and_then(Value::as_str).unwrap_or("http"),
                body.to_string()
            ],
        )
        .map_err(|e| LsError::conflict(e.to_string()))?;
        Ok(())
    });
    match result {
        Ok(()) => created(json!({ "name": name })),
        Err(e) => fail(e),
    }
}

pub async fn get(State(st): State<SharedState>, Path(name): Path<String>) -> Response {
    match load_tool(&st, &name) {
        Ok(v) => ok(v),
        Err(e) => fail(e),
    }
}

pub async fn patch(
    State(st): State<SharedState>,
    Path(name): Path<String>,
    Json(body): Json<Value>,
) -> Response {
    if let Some(enabled) = body.get("enabled").and_then(Value::as_bool) {
        let _ = st.store.with(|conn| {
            conn.execute(
                "UPDATE tools SET enabled = ?1 WHERE name = ?2",
                params![if enabled { 1 } else { 0 }, name],
            )
            .map_err(|e| LsError::internal(e.to_string()))?;
            Ok(())
        });
    }
    get(State(st), Path(name)).await
}

pub async fn delete(State(st): State<SharedState>, Path(name): Path<String>) -> Response {
    let tool = match load_tool(&st, &name) {
        Ok(v) => v,
        Err(e) => return fail(e),
    };
    if tool.get("builtin").and_then(Value::as_bool) == Some(true) {
        return fail(LsError::forbidden("内置工具不可注销"));
    }
    let _ = st.store.with(|conn| {
        conn.execute("DELETE FROM tools WHERE name = ?1", params![name])
            .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    no_content()
}

pub async fn invoke(
    State(st): State<SharedState>,
    Path(name): Path<String>,
    Json(body): Json<Value>,
) -> Response {
    let tool = match load_tool(&st, &name) {
        Ok(v) => v,
        Err(e) => return fail(e),
    };
    if tool.get("enabled").and_then(Value::as_bool) == Some(false) {
        return fail(LsError::new("LS-5001", 404, "工具已禁用"));
    }
    let args = body.get("args").cloned().unwrap_or(json!({}));
    let spec = tool.get("spec").cloned().unwrap_or(json!({}));
    let approval = spec.get("approval").and_then(Value::as_str).unwrap_or("never");
    if approval == "always" {
        let approval_id = ls_core::new_id("apv");
        let _ = st.store.with(|conn| {
            conn.execute(
                "INSERT INTO approvals(id, call_id, tool, risk, status, ttl_seconds) VALUES (?1, ?2, ?3, ?4, 'pending', 300)",
                params![approval_id, ls_core::new_id("call"), name, spec.get("risk").and_then(Value::as_str).unwrap_or("high")],
            )
            .map_err(|e| LsError::internal(e.to_string()))?;
            Ok(())
        });
        return (
            StatusCode::ACCEPTED,
            Json(json!({
                "ok": true,
                "data": { "approval_id": approval_id, "ttl_seconds": 300 },
                "trace_id": ls_core::new_id("tr")
            })),
        )
            .into_response();
    }

    let result = if name == "time.now" {
        Ok(time_now().result)
    } else if name == "calc.eval" {
        let expr = args.get("expr").or_else(|| args.get("text")).and_then(Value::as_str).unwrap_or("");
        eval_calc(expr).map(|r| r.result)
    } else if name == "kb.search" {
        Ok(json!({ "hint": "请改用 POST /api/v1/collections/{id}/search" }))
    } else if tool.get("kind").and_then(Value::as_str) == Some("http")
        || spec.get("kind").and_then(Value::as_str) == Some("http")
    {
        invoke_plugin_http(&st, &tool, &spec, &args).await
    } else {
        Err(LsError::new("LS-5001", 404, "工具不存在或无法执行"))
    };

    match result {
        Ok(value) => {
            let _ = st.store.audit("tool.invoke", "ui", Some(&name), "allow", "ok");
            ok(json!({ "result": value, "truncated": false }))
        }
        Err(e) => {
            let _ = st.store.audit("tool.invoke", "ui", Some(&name), "deny", &e.message);
            fail(e)
        }
    }
}

pub async fn decide(
    State(st): State<SharedState>,
    Path(approval_id): Path<String>,
    Json(body): Json<Value>,
) -> Response {
    let decision = body
        .get("decision")
        .and_then(Value::as_str)
        .unwrap_or("deny");
    let _ = st.store.with(|conn| {
        conn.execute(
            "UPDATE approvals SET status = ?1, decided_at = ?2 WHERE id = ?3",
            params![decision, ls_core::now_rfc3339(), approval_id],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    ok(json!({ "approval_id": approval_id, "decision": decision }))
}

async fn invoke_plugin_http(
    st: &SharedState,
    tool: &Value,
    spec: &Value,
    args: &Value,
) -> Result<Value, LsError> {
    let plugin_id = tool
        .get("plugin_id")
        .and_then(Value::as_str)
        .ok_or_else(|| LsError::new("LS-5002", 500, "插件工具缺少 plugin_id"))?;
    let plugins = st.plugins.lock().await;
    let proc = plugins
        .get(plugin_id)
        .ok_or_else(|| LsError::new("LS-3001", 503, "插件未启用"))?;
    let endpoint = spec.get("endpoint").cloned().unwrap_or(json!({}));
    let path = endpoint
        .get("url")
        .and_then(Value::as_str)
        .unwrap_or("")
        .replace("{port}", &proc.port.to_string());
    let url = if path.starts_with("http") {
        path
    } else {
        format!("http://127.0.0.1:{}{}", proc.port, path)
    };
    let client = reqwest::Client::new();
    let res = client
        .post(url)
        .header("Authorization", format!("Bearer {}", proc.token))
        .json(args)
        .send()
        .await
        .map_err(|e| LsError::new("LS-5002", 500, format!("插件调用失败: {e}")))?;
    let body: Value = res
        .json()
        .await
        .map_err(|e| LsError::new("LS-5002", 500, e.to_string()))?;
    if body.get("ok").and_then(Value::as_bool) == Some(false) {
        return Err(LsError::new(
            "LS-5002",
            500,
            body.get("error").and_then(Value::as_str).unwrap_or("插件返回失败"),
        ));
    }
    Ok(body.get("result").cloned().unwrap_or(body))
}

fn load_tool(st: &SharedState, name: &str) -> Result<Value, LsError> {
    st.store.with(|conn| {
        conn.query_row(
            "SELECT name, title, description, kind, plugin_id, spec_json, enabled, builtin FROM tools WHERE name = ?1",
            params![name],
            |row| {
                Ok(json!({
                    "name": row.get::<_, String>(0)?,
                    "title": row.get::<_, Option<String>>(1)?,
                    "description": row.get::<_, Option<String>>(2)?,
                    "kind": row.get::<_, Option<String>>(3)?,
                    "plugin_id": row.get::<_, Option<String>>(4)?,
                    "spec": row.get::<_, Option<String>>(5)?.and_then(|s| serde_json::from_str::<Value>(&s).ok()),
                    "enabled": row.get::<_, i64>(6)? == 1,
                    "builtin": row.get::<_, i64>(7)? == 1
                }))
            },
        )
        .map_err(|_| LsError::new("LS-5001", 404, "工具不存在"))
    })
}
