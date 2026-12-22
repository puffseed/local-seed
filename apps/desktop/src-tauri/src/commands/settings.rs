use crate::state::AppState;
use local_seed_inference::LocalEngine;
use local_seed_types::LocalSeedError;
use serde::Deserialize;
use tauri::State;

#[derive(Deserialize)]
pub struct SettingsGetReq {
    pub key: String,
}

#[derive(Deserialize)]
pub struct SettingsSetReq {
    pub key: String,
    pub value: serde_json::Value,
}

#[derive(Deserialize)]
pub struct OfflineReq {
    pub enabled: bool,
}

#[tauri::command]
pub fn settings_get(_state: State<'_, AppState>, req: SettingsGetReq) -> Result<Option<String>, LocalSeedError> {
    let _ = req.key;
    Ok(None)
}

#[tauri::command]
pub fn settings_set(_state: State<'_, AppState>, req: SettingsSetReq) -> Result<(), LocalSeedError> {
    let _ = (req.key, req.value);
    Ok(())
}

#[tauri::command]
pub fn offline_mode_set(state: State<'_, AppState>, req: OfflineReq) -> Result<(), LocalSeedError> {
    state.offline.set(req.enabled);
    Ok(())
}

#[tauri::command]
pub async fn local_runtime_status(
    state: State<'_, AppState>,
) -> Result<local_seed_inference::EngineStatus, LocalSeedError> {
    Ok(state.ollama.status().await)
}

#[tauri::command]
pub async fn local_models_scan(
    state: State<'_, AppState>,
) -> Result<Vec<local_seed_inference::LocalModel>, LocalSeedError> {
    state.ollama.list_models().await.or_else(|_| Ok(Vec::new()))
}
