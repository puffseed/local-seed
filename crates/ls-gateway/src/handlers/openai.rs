use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::sse::{Event, Sse};
use axum::response::{IntoResponse, Response};
use axum::Json;
use ls_core::LsError;
use serde_json::{json, Value};

use crate::handlers::models::resolve_alias;
use crate::http::openai_error;
use crate::state::SharedState;

pub async fn models(State(st): State<SharedState>) -> Response {
    let now = chrono::Utc::now().timestamp();
    let mut data = vec![
        json!({ "id": "localseed-default", "object": "model", "created": now, "owned_by": "localseed" }),
        json!({ "id": "chat-fast", "object": "model", "created": now, "owned_by": "localseed" }),
        json!({ "id": "chat-quality", "object": "model", "created": now, "owned_by": "localseed" }),
    ];
    if let Ok(items) = st.store.with(|conn| {
        let mut stmt = conn
            .prepare("SELECT id, name FROM models")
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map([], |row| {
                Ok(json!({
                    "id": row.get::<_, String>(0)?,
                    "object": "model",
                    "created": now,
                    "owned_by": "localseed",
                    "name": row.get::<_, String>(1)?
                }))
            })
            .map_err(|e| LsError::internal(e.to_string()))?;
        let mut out = Vec::new();
        for row in rows {
            out.push(row.map_err(|e| LsError::internal(e.to_string()))?);
        }
        Ok(out)
    }) {
        data.extend(items);
    }
    Json(json!({ "object": "list", "data": data })).into_response()
}

pub async fn model_get(State(st): State<SharedState>, Path(model): Path<String>) -> Response {
    match resolve_alias(&st, &model) {
        Ok((id, _)) => Json(json!({
            "id": model,
            "object": "model",
            "created": chrono::Utc::now().timestamp(),
            "owned_by": "localseed",
            "root": id
        }))
        .into_response(),
        Err(_) if ["localseed-default", "chat-fast", "chat-quality", "embed-default"].contains(&model.as_str()) => {
            Json(json!({
                "id": model,
                "object": "model",
                "created": chrono::Utc::now().timestamp(),
                "owned_by": "localseed"
            }))
            .into_response()
        }
        Err(e) => openai_error(StatusCode::NOT_FOUND, &e.message, e.code),
    }
}

pub async fn chat(State(st): State<SharedState>, Json(body): Json<Value>) -> Response {
    let Some(model) = body.get("model").and_then(Value::as_str) else {
        return openai_error(StatusCode::BAD_REQUEST, "缺少必填字段 model", "LS-1001");
    };
    let messages = body
        .get("messages")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let stream = body.get("stream").and_then(Value::as_bool).unwrap_or(false);
    match complete_once(&st, model, messages).await {
        Ok(answer) => {
            let id = format!("chatcmpl-{}", chrono::Utc::now().timestamp_millis());
            let created = chrono::Utc::now().timestamp();
            if !stream {
                return Json(json!({
                    "id": id,
                    "object": "chat.completion",
                    "created": created,
                    "model": model,
                    "choices": [{
                        "index": 0,
                        "message": { "role": "assistant", "content": answer },
                        "finish_reason": "stop"
                    }],
                    "usage": { "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0 }
                }))
                .into_response();
            }
            openai_stream(id, created, model, &answer)
        }
        Err(e) => openai_error(
            StatusCode::from_u16(e.http).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR),
            &e.message,
            e.code,
        ),
    }
}

pub async fn completions(State(st): State<SharedState>, Json(body): Json<Value>) -> Response {
    let model = body
        .get("model")
        .and_then(Value::as_str)
        .unwrap_or("localseed-default");
    let prompt = match body.get("prompt") {
        Some(Value::String(s)) => s.clone(),
        Some(Value::Array(arr)) => arr
            .iter()
            .filter_map(Value::as_str)
            .collect::<Vec<_>>()
            .join("\n"),
        _ => String::new(),
    };
    let chat_body = json!({
        "model": model,
        "messages": [{ "role": "user", "content": prompt }],
        "stream": body.get("stream").and_then(Value::as_bool).unwrap_or(false)
    });
    chat(State(st), Json(chat_body)).await
}

pub async fn complete_once(st: &SharedState, model: &str, messages: Vec<Value>) -> Result<String, LsError> {
    let loaded = st.loaded_model.lock().await.clone();
    if loaded.is_none() {
        return Err(LsError::new("LS-2002", 409, format!("模型未加载：{model}"))
            .retryable(true)
            .hint("请先调用 POST /api/v1/models/{id}/load"));
    }
    let port = {
        let slots = st.engines.lock().await;
        slots.get("llama").and_then(|s| s.port)
    };
    let Some(port) = port else {
        return Err(LsError::new("LS-3001", 503, "推理引擎未就绪")
            .hint("加载模型后会自动拉起 llama-server"));
    };
    let client = reqwest::Client::new();
    let res = client
        .post(format!("http://127.0.0.1:{port}/v1/chat/completions"))
        .json(&json!({
            "model": model,
            "messages": messages,
            "stream": false
        }))
        .send()
        .await
        .map_err(|e| LsError::new("LS-3004", 500, format!("引擎请求失败: {e}")))?;
    let value: Value = res
        .json()
        .await
        .map_err(|e| LsError::new("LS-3004", 500, format!("引擎响应无法解析: {e}")))?;
    value
        .pointer("/choices/0/message/content")
        .and_then(Value::as_str)
        .map(ToOwned::to_owned)
        .ok_or_else(|| LsError::new("LS-3004", 500, "引擎未返回文本"))
}

fn openai_stream(id: String, created: i64, model: &str, answer: &str) -> Response {
    let mut chunks = Vec::new();
    for piece in answer.chars().collect::<Vec<_>>().chunks(8) {
        let delta: String = piece.iter().collect();
        let payload = json!({
            "id": id,
            "object": "chat.completion.chunk",
            "created": created,
            "model": model,
            "choices": [{ "index": 0, "delta": { "content": delta }, "finish_reason": null }]
        });
        chunks.push(Ok::<_, std::convert::Infallible>(Event::default().data(payload.to_string())));
    }
    let tail = json!({
        "id": id,
        "object": "chat.completion.chunk",
        "created": created,
        "model": model,
        "choices": [{ "index": 0, "delta": {}, "finish_reason": "stop" }]
    });
    chunks.push(Ok(Event::default().data(tail.to_string())));
    chunks.push(Ok(Event::default().data("[DONE]")));
    Sse::new(futures_util::stream::iter(chunks)).into_response()
}
