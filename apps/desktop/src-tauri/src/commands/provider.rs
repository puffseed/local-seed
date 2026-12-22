use crate::state::AppState;
use local_seed_provider::{ChatProvider, MockProvider, OpenAiCompatProvider};
use local_seed_types::{LocalSeedError, ProbeReport, ProviderInput, ProviderView};
use serde::Deserialize;
use tauri::State;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IdReq {
    pub id: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VaultSetReq {
    pub provider_id: String,
    pub key: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelListReq {
    pub provider_id: Option<String>,
}

fn attach_mask(state: &AppState, mut view: ProviderView) -> Result<ProviderView, LocalSeedError> {
    view.masked_key = state.vault.masked(&view.id)?;
    view.has_key = view.masked_key.is_some();
    Ok(view)
}

#[tauri::command]
pub fn provider_list(state: State<'_, AppState>) -> Result<Vec<ProviderView>, LocalSeedError> {
    let mut list = state.store.list_providers()?;
    for item in &mut list {
        item.masked_key = state.vault.masked(&item.id)?;
        item.has_key = item.masked_key.is_some();
    }
    Ok(list)
}

#[tauri::command]
pub fn provider_upsert(
    state: State<'_, AppState>,
    req: ProviderInput,
) -> Result<ProviderView, LocalSeedError> {
    let api_key = req.api_key.clone();
    let mut view = state.store.upsert_provider(ProviderInput {
        api_key: None,
        ..req
    })?;
    if let Some(key) = api_key {
        state.vault.set(&view.id, &key)?;
    }
    view = attach_mask(&state, view)?;
    Ok(view)
}

#[tauri::command]
pub fn provider_delete(state: State<'_, AppState>, req: IdReq) -> Result<(), LocalSeedError> {
    state.store.delete_provider(&req.id)?;
    state.vault.delete(&req.id)?;
    Ok(())
}

#[tauri::command]
pub async fn provider_probe(
    state: State<'_, AppState>,
    req: IdReq,
) -> Result<ProbeReport, LocalSeedError> {
    let providers = state.store.list_providers()?;
    let provider = providers
        .into_iter()
        .find(|p| p.id == req.id)
        .ok_or_else(|| LocalSeedError::new(local_seed_types::PROVIDER_UNSUPPORTED, "厂商不存在", false))?;
    if provider.kind == "dev-mock" {
        return MockProvider.probe().await;
    }
    let key = state.vault.get(&provider.id)?.unwrap_or_default();
    let base = provider
        .base_url
        .unwrap_or_else(|| "https://api.openai.com/v1".into());
    OpenAiCompatProvider::new(base, key, state.offline.clone())
        .probe()
        .await
}

#[tauri::command]
pub fn vault_key_set(
    state: State<'_, AppState>,
    req: VaultSetReq,
) -> Result<serde_json::Value, LocalSeedError> {
    let masked = state.vault.set(&req.provider_id, &req.key)?;
    Ok(serde_json::json!({ "masked": masked }))
}

#[tauri::command]
pub async fn vault_key_test(
    state: State<'_, AppState>,
    req: IdReq,
) -> Result<serde_json::Value, LocalSeedError> {
    let report = provider_probe(state, req).await?;
    Ok(serde_json::json!({ "ok": report.ok, "latencyMs": report.latency_ms }))
}

#[tauri::command]
pub fn model_list(
    state: State<'_, AppState>,
    req: Option<ModelListReq>,
) -> Result<Vec<local_seed_types::ModelEntry>, LocalSeedError> {
    let provider_id = req.and_then(|r| r.provider_id);
    let list = provider_list(state)?;
    Ok(list
        .into_iter()
        .filter(|p| provider_id.as_ref().map(|id| id == &p.id).unwrap_or(true))
        .flat_map(|p| p.models)
        .collect())
}
