use crate::state::AppState;
use local_seed_provider::{ChatProvider, ChunkSink, MockProvider, OpenAiCompatProvider};
use local_seed_types::{now_ms, ChatMessage, ChatRequest, ChatStartResp, LocalSeedError};
use serde::Deserialize;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, State};
use uuid::Uuid;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AbortReq {
    pub stream_id: String,
}

struct EmitSink {
    app: AppHandle,
    stream_id: String,
    index: u32,
    aborted: Arc<AtomicBool>,
    buf: String,
}

impl ChunkSink for EmitSink {
    fn delta(&mut self, text: &str) {
        if self.aborted.load(Ordering::SeqCst) {
            return;
        }
        self.buf.push_str(text);
        self.index += 1;
        let _ = self.app.emit(
            "chat:delta",
            serde_json::json!({
                "streamId": self.stream_id,
                "text": text,
                "index": self.index
            }),
        );
    }

    fn reasoning(&mut self, text: &str) {
        let _ = self.app.emit(
            "chat:reasoning",
            serde_json::json!({ "streamId": self.stream_id, "text": text }),
        );
    }
}

#[tauri::command]
pub async fn chat_start(
    app: AppHandle,
    state: State<'_, AppState>,
    req: ChatRequest,
) -> Result<ChatStartResp, LocalSeedError> {
    let stream_id = state.next_stream_id();
    let aborted = Arc::new(AtomicBool::new(false));
    state
        .abort_flags
        .lock()
        .map_err(|_| LocalSeedError::new("LS-NET-001", "流状态锁定失败", false))?
        .insert(stream_id.clone(), aborted.clone());

    let last_user = req
        .messages
        .iter()
        .rev()
        .find(|m| m.role == "user")
        .map(|m| m.content.clone())
        .unwrap_or_default();
    state.store.insert_message(&ChatMessage {
        id: Uuid::new_v4().to_string(),
        session_id: req.session_id.clone(),
        parent_id: None,
        role: "user".into(),
        content: last_user,
        reasoning: None,
        status: "ok".into(),
        created_at: now_ms(),
    })?;

    let providers = state.store.list_providers()?;
    let provider_meta = providers.into_iter().find(|p| p.id == req.provider_id);
    let kind = provider_meta
        .as_ref()
        .map(|p| p.kind.clone())
        .unwrap_or_else(|| "dev-mock".into());
    let base_url = provider_meta.as_ref().and_then(|p| p.base_url.clone());
    let api_key = state.vault.get(&req.provider_id)?.unwrap_or_default();
    let offline = state.offline.clone();
    let store = state.store.clone();

    let sid = stream_id.clone();
    let session_id = req.session_id.clone();
    let app2 = app.clone();
    let req2 = req.clone();

    tauri::async_runtime::spawn(async move {
        let mut sink = EmitSink {
            app: app2.clone(),
            stream_id: sid.clone(),
            index: 0,
            aborted: aborted.clone(),
            buf: String::new(),
        };
        let result = if kind == "dev-mock" {
            MockProvider.stream_chat(req2, &mut sink).await
        } else {
            let base = base_url.unwrap_or_else(|| "https://api.openai.com/v1".into());
            OpenAiCompatProvider::new(base, api_key, offline)
                .stream_chat(req2, &mut sink)
                .await
        };
        let status = if aborted.load(Ordering::SeqCst) {
            "aborted"
        } else if result.is_ok() {
            "ok"
        } else {
            "error"
        };
        let _ = store.insert_message(&ChatMessage {
            id: Uuid::new_v4().to_string(),
            session_id,
            parent_id: None,
            role: "assistant".into(),
            content: sink.buf.clone(),
            reasoning: None,
            status: status.into(),
            created_at: now_ms(),
        });
        match result {
            Ok(()) => {
                let _ = app2.emit(
                    "chat:done",
                    serde_json::json!({ "streamId": sid, "finishReason": status }),
                );
            }
            Err(err) => {
                let ipc = err.to_ipc();
                let _ = app2.emit(
                    "chat:error",
                    serde_json::json!({
                        "streamId": sid,
                        "code": ipc.code,
                        "message": ipc.message,
                        "retryable": ipc.retryable
                    }),
                );
            }
        }
    });

    Ok(ChatStartResp { stream_id })
}

#[tauri::command]
pub fn chat_abort(state: State<'_, AppState>, req: AbortReq) -> Result<(), LocalSeedError> {
    if let Ok(map) = state.abort_flags.lock() {
        if let Some(flag) = map.get(&req.stream_id) {
            flag.store(true, Ordering::SeqCst);
        }
    }
    Ok(())
}
