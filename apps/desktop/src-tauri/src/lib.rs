mod commands;
mod state;

use state::AppState;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("local-seed"));
            let state = AppState::new(dir.join("local-seed.db"))
                .map_err(|e| std::io::Error::other(e.to_string()))?;
            app.manage(state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::probe::probe_capabilities,
            commands::provider::provider_list,
            commands::provider::provider_upsert,
            commands::provider::provider_delete,
            commands::provider::provider_probe,
            commands::provider::model_list,
            commands::provider::vault_key_set,
            commands::provider::vault_key_test,
            commands::session::session_list,
            commands::session::session_upsert,
            commands::session::session_delete,
            commands::session::message_list,
            commands::chat::chat_start,
            commands::chat::chat_abort,
            commands::settings::settings_get,
            commands::settings::settings_set,
            commands::settings::offline_mode_set,
            commands::settings::local_runtime_status,
            commands::settings::local_models_scan
        ])
        .run(tauri::generate_context!())
        .expect("error while running LocalSeed");
}
