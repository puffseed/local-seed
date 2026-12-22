use crate::state::AppState;
use local_seed_types::{ChatMessage, ChatSession, LocalSeedError};
use serde::Deserialize;
use tauri::State;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionUpsertReq {
    pub id: Option<String>,
    pub title: String,
    pub provider_id: Option<String>,
    pub model_id: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IdReq {
    pub id: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MessageListReq {
    pub session_id: String,
    pub cursor: Option<i64>,
    pub limit: Option<u32>,
}

#[tauri::command]
pub fn session_list(state: State<'_, AppState>) -> Result<Vec<ChatSession>, LocalSeedError> {
    state.store.list_sessions()
}

#[tauri::command]
pub fn session_upsert(
    state: State<'_, AppState>,
    req: SessionUpsertReq,
) -> Result<ChatSession, LocalSeedError> {
    state
        .store
        .upsert_session(req.id, req.title, req.provider_id, req.model_id)
}

#[tauri::command]
pub fn session_delete(state: State<'_, AppState>, req: IdReq) -> Result<(), LocalSeedError> {
    state.store.delete_session(&req.id)
}

#[tauri::command]
pub fn message_list(
    state: State<'_, AppState>,
    req: MessageListReq,
) -> Result<serde_json::Value, LocalSeedError> {
    let _ = req.cursor;
    let items: Vec<ChatMessage> = state
        .store
        .list_messages(&req.session_id, req.limit.unwrap_or(50))?;
    Ok(serde_json::json!({ "items": items }))
}
