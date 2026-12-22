use crate::state::AppState;
use local_seed_types::{Capabilities, LocalSeedError};
use tauri::State;

#[tauri::command]
pub fn probe_capabilities(state: State<'_, AppState>) -> Result<Capabilities, LocalSeedError> {
    Ok(Capabilities::desktop(state.offline.enabled()))
}
