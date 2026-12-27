use ls_gateway::RuntimeInfo;

#[tauri::command]
pub fn runtime_info() -> Result<RuntimeInfo, String> {
    ls_gateway::read_runtime_info().map_err(|e| format!("{e:#}"))
}

/// 宿主能力：文件选择结果回传给 UI，业务仍走本地网关。
#[tauri::command]
pub fn pick_path(path: String) -> Result<String, String> {
    if path.trim().is_empty() {
        return Err("路径为空".into());
    }
    Ok(path)
}
