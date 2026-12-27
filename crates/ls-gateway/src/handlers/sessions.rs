use axum::extract::{Path, Query, State};
use axum::response::sse::{Event, Sse};
use axum::response::{IntoResponse, Response};
use axum::Json;
use ls_core::{now_rfc3339, LsError};
use rusqlite::params;
use serde::Deserialize;
use serde_json::{json, Value};

use crate::handlers::models::resolve_alias;
use crate::handlers::openai::complete_once;
use crate::http::{created, fail, no_content, ok, page};
use crate::state::SharedState;

#[derive(Deserialize)]
pub struct ListQuery {
    q: Option<String>,
    archived: Option<bool>,
}

pub async fn list(State(st): State<SharedState>, Query(q): Query<ListQuery>) -> Response {
    let archived = if q.archived.unwrap_or(false) { 1 } else { 0 };
    let result = st.store.with(|conn| {
        let mut stmt = conn
            .prepare("SELECT id, title, model, archived, created_at, updated_at FROM sessions WHERE deleted_at IS NULL AND archived = ?1 ORDER BY updated_at DESC")
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map(params![archived], |row| {
                Ok(json!({
                    "session_id": row.get::<_, String>(0)?,
                    "title": row.get::<_, Option<String>>(1)?,
                    "model": row.get::<_, Option<String>>(2)?,
                    "archived": row.get::<_, i64>(3)? == 1,
                    "created_at": row.get::<_, Option<String>>(4)?,
                    "updated_at": row.get::<_, Option<String>>(5)?
                }))
            })
            .map_err(|e| LsError::internal(e.to_string()))?;
        let mut items = Vec::new();
        for row in rows {
            let item = row.map_err(|e| LsError::internal(e.to_string()))?;
            if let Some(keyword) = &q.q {
                let title = item.get("title").and_then(Value::as_str).unwrap_or("");
                if !title.contains(keyword) {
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

pub async fn create(State(st): State<SharedState>, Json(body): Json<Value>) -> Response {
    let id = ls_core::new_id("ses");
    let now = now_rfc3339();
    let result = st.store.with(|conn| {
        conn.execute(
            "INSERT INTO sessions(id, title, model, settings_json, archived, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, 0, ?5, ?5)",
            params![
                id,
                body.get("title").and_then(Value::as_str).unwrap_or("新会话"),
                body.get("model").and_then(Value::as_str).unwrap_or("localseed-default"),
                body.get("settings").cloned().unwrap_or(json!({})).to_string(),
                now
            ],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    match result {
        Ok(()) => created(json!({ "session_id": id, "title": body.get("title").cloned().unwrap_or(json!("新会话")) })),
        Err(e) => fail(e),
    }
}

pub async fn get(State(st): State<SharedState>, Path(session_id): Path<String>) -> Response {
    match load_session(&st, &session_id) {
        Ok(v) => ok(v),
        Err(e) => fail(e),
    }
}

pub async fn patch(
    State(st): State<SharedState>,
    Path(session_id): Path<String>,
    Json(body): Json<Value>,
) -> Response {
    let result = st.store.with(|conn| {
        conn.execute(
            "UPDATE sessions SET title = COALESCE(?1, title), model = COALESCE(?2, model), archived = COALESCE(?3, archived), updated_at = ?4 WHERE id = ?5 AND deleted_at IS NULL",
            params![
                body.get("title").and_then(Value::as_str),
                body.get("model").and_then(Value::as_str),
                body.get("archived").and_then(Value::as_bool).map(|b| if b { 1 } else { 0 }),
                now_rfc3339(),
                session_id
            ],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    match result {
        Ok(()) => get(State(st), Path(session_id)).await,
        Err(e) => fail(e),
    }
}

pub async fn delete(State(st): State<SharedState>, Path(session_id): Path<String>) -> Response {
    let _ = st.store.with(|conn| {
        conn.execute(
            "UPDATE sessions SET deleted_at = ?1 WHERE id = ?2",
            params![now_rfc3339(), session_id],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    no_content()
}

pub async fn messages(State(st): State<SharedState>, Path(session_id): Path<String>) -> Response {
    let result = st.store.with(|conn| {
        let mut stmt = conn
            .prepare("SELECT id, role, content, reasoning, citations_json, usage_json, model, created_at FROM messages WHERE session_id = ?1 ORDER BY created_at ASC")
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map(params![session_id], |row| {
                Ok(json!({
                    "message_id": row.get::<_, String>(0)?,
                    "role": row.get::<_, Option<String>>(1)?,
                    "content": row.get::<_, Option<String>>(2)?,
                    "reasoning": row.get::<_, Option<String>>(3)?,
                    "citations": row.get::<_, Option<String>>(4)?.and_then(|s| serde_json::from_str::<Value>(&s).ok()),
                    "usage": row.get::<_, Option<String>>(5)?.and_then(|s| serde_json::from_str::<Value>(&s).ok()),
                    "model": row.get::<_, Option<String>>(6)?,
                    "created_at": row.get::<_, Option<String>>(7)?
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

#[derive(Deserialize)]
pub struct SendBody {
    content: String,
    stream: Option<bool>,
    model: Option<String>,
}

pub async fn send(
    State(st): State<SharedState>,
    Path(session_id): Path<String>,
    Json(body): Json<SendBody>,
) -> Response {
    if load_session(&st, &session_id).is_err() {
        return fail(LsError::not_found("会话不存在"));
    }
    let user_id = ls_core::new_id("msg");
    let _ = insert_message(&st, &user_id, &session_id, "user", &body.content, None);
    let model = body.model.clone().unwrap_or_else(|| "localseed-default".into());
    let history = collect_history(&st, &session_id);
    match complete_once(&st, &model, history).await {
        Ok(answer) => {
            let asst_id = ls_core::new_id("msg");
            let _ = insert_message(&st, &asst_id, &session_id, "assistant", &answer, Some(&model));
            if body.stream.unwrap_or(true) {
                sse_answer(&asst_id, &model, &answer)
            } else {
                ok(json!({
                    "message_id": asst_id,
                    "role": "assistant",
                    "content": answer,
                    "model": model
                }))
            }
        }
        Err(e) => fail(e),
    }
}

pub async fn export(State(st): State<SharedState>, Path(session_id): Path<String>) -> Response {
    let session = match load_session(&st, &session_id) {
        Ok(v) => v,
        Err(e) => return fail(e),
    };
    let msgs = match st.store.with(|conn| {
        let mut stmt = conn
            .prepare("SELECT role, content FROM messages WHERE session_id = ?1 ORDER BY created_at ASC")
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map(params![session_id], |row| {
                Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
            })
            .map_err(|e| LsError::internal(e.to_string()))?;
        let mut out = Vec::new();
        for row in rows {
            out.push(row.map_err(|e| LsError::internal(e.to_string()))?);
        }
        Ok(out)
    }) {
        Ok(v) => v,
        Err(e) => return fail(e),
    };
    let mut md = format!("# {}\n\n", session.get("title").and_then(Value::as_str).unwrap_or("会话"));
    for (role, content) in msgs {
        md.push_str(&format!("**{role}**\n\n{content}\n\n"));
    }
    ok(json!({ "format": "markdown", "content": md }))
}

fn load_session(st: &SharedState, session_id: &str) -> Result<Value, LsError> {
    st.store.with(|conn| {
        conn.query_row(
            "SELECT id, title, model, archived, created_at, updated_at FROM sessions WHERE id = ?1 AND deleted_at IS NULL",
            params![session_id],
            |row| {
                Ok(json!({
                    "session_id": row.get::<_, String>(0)?,
                    "title": row.get::<_, Option<String>>(1)?,
                    "model": row.get::<_, Option<String>>(2)?,
                    "archived": row.get::<_, i64>(3)? == 1,
                    "created_at": row.get::<_, Option<String>>(4)?,
                    "updated_at": row.get::<_, Option<String>>(5)?
                }))
            },
        )
        .map_err(|_| LsError::not_found("会话不存在"))
    })
}

fn insert_message(
    st: &SharedState,
    id: &str,
    session_id: &str,
    role: &str,
    content: &str,
    model: Option<&str>,
) -> Result<(), LsError> {
    st.store.with(|conn| {
        conn.execute(
            "INSERT INTO messages(id, session_id, role, content, model, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![id, session_id, role, content, model, now_rfc3339()],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        conn.execute(
            "UPDATE sessions SET updated_at = ?1 WHERE id = ?2",
            params![now_rfc3339(), session_id],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    })
}

fn collect_history(st: &SharedState, session_id: &str) -> Vec<Value> {
    st.store
        .with(|conn| {
            let mut stmt = conn
                .prepare("SELECT role, content FROM messages WHERE session_id = ?1 ORDER BY created_at ASC")
                .map_err(|e| LsError::internal(e.to_string()))?;
            let rows = stmt
                .query_map(params![session_id], |row| {
                    Ok(json!({
                        "role": row.get::<_, String>(0)?,
                        "content": row.get::<_, String>(1)?
                    }))
                })
                .map_err(|e| LsError::internal(e.to_string()))?;
            let mut items = Vec::new();
            for row in rows {
                items.push(row.map_err(|e| LsError::internal(e.to_string()))?);
            }
            Ok(items)
        })
        .unwrap_or_default()
}

fn sse_answer(message_id: &str, model: &str, answer: &str) -> Response {
    let start = json!({ "message_id": message_id, "model": model, "created_at": now_rfc3339() });
    let mut events = vec![
        Event::default().event("start").data(start.to_string()),
    ];
    for chunk in answer.chars().collect::<Vec<_>>().chunks(12) {
        let text: String = chunk.iter().collect();
        events.push(Event::default().event("delta").data(json!({ "text": text }).to_string()));
    }
    events.push(Event::default().event("usage").data(json!({ "prompt_tokens": 0, "completion_tokens": answer.chars().count(), "ttft_ms": 0, "tps": 0 }).to_string()));
    events.push(Event::default().event("end").data(json!({ "finish_reason": "stop" }).to_string()));
    let stream = futures_util::stream::iter(events.into_iter().map(Ok::<_, std::convert::Infallible>));
    Sse::new(stream).into_response()
}

#[allow(dead_code)]
fn _use_alias(st: &SharedState, alias: &str) {
    let _ = resolve_alias(st, alias);
}
