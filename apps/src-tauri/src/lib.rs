// 仅桌面端：不引入 mobile_entry_point。
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
#[cfg(feature = "reload")]
mod gateway_host;

use tauri::Manager;

pub fn run() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "localseed=info,tower_http=warn,ls_gateway=info".into()),
        )
        .init();

    let app = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            commands::runtime_info,
            commands::pick_path
        ])
        .setup(|app| {
            let handle = app.handle().clone();
            #[cfg(feature = "reload")]
            {
                gateway_host::start(handle);
            }
            #[cfg(not(feature = "reload"))]
            {
                tauri::async_runtime::spawn(async move {
                    let version = handle.package_info().version.to_string();
                    if let Err(e) = ls_gateway::start_gateway(version).await {
                        tracing::error!("本地网关启动失败: {e:#}");
                    }
                });
            }
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("构建 Tauri 应用失败");

    app.run(|_handle, event| {
        if let tauri::RunEvent::Exit = event {
            #[cfg(feature = "reload")]
            gateway_host::shutdown();
            #[cfg(not(feature = "reload"))]
            ls_gateway::cleanup_runtime_file();
        }
    });
}
