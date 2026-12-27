use std::path::PathBuf;

use anyhow::{Context, Result};
use ls_core::{ensure_data_dirs, runtime_json_path, API_VERSION};
use rand::distributions::Alphanumeric;
use rand::Rng;
use serde::{Deserialize, Serialize};

use crate::{bind_local, serve};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RuntimeInfo {
    pub pid: u32,
    pub base_url: String,
    pub port: u16,
    pub token: String,
    pub api_version: String,
    pub app_version: String,
    pub started_at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pid_file: Option<String>,
}

pub fn read_runtime_info() -> Result<RuntimeInfo> {
    let path = runtime_json_path();
    let text = std::fs::read_to_string(&path)
        .with_context(|| format!("读取 {} 失败（网关是否已启动？）", path.display()))?;
    Ok(serde_json::from_str(&text).context("runtime.json 解析失败")?)
}

pub fn write_runtime_info(info: &RuntimeInfo) -> Result<()> {
    ensure_data_dirs()?;
    let path = runtime_json_path();
    let tmp = path.with_extension("json.tmp");
    std::fs::write(&tmp, serde_json::to_vec_pretty(info)?)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(&tmp, std::fs::Permissions::from_mode(0o600))?;
    }
    std::fs::rename(&tmp, &path)?;
    Ok(())
}

pub fn cleanup_runtime_file() {
    let path = runtime_json_path();
    if path.exists() {
        let _ = std::fs::remove_file(path);
    }
}

pub fn generate_token() -> String {
    let mut rng = rand::thread_rng();
    let body: String = (0..48).map(|_| rng.sample(Alphanumeric) as char).collect();
    format!("ls_{body}")
}

pub async fn start_gateway(app_version: String) -> Result<RuntimeInfo> {
    let (listener, addr) = bind_local().await?;
    let token = generate_token();
    let info = RuntimeInfo {
        pid: std::process::id(),
        base_url: format!("http://{addr}"),
        port: addr.port(),
        token: token.clone(),
        api_version: API_VERSION.to_string(),
        app_version,
        started_at: ls_core::now_rfc3339(),
        pid_file: Some(
            ls_core::data_root()
                .join("run")
                .join("localseed.pid")
                .to_string_lossy()
                .into_owned(),
        ),
    };
    write_runtime_info(&info)?;
    let _ = std::fs::write(
        PathBuf::from(info.pid_file.clone().unwrap_or_default()),
        info.pid.to_string(),
    );
    tracing::info!(base_url = %info.base_url, "LocalSeed 本地网关已启动");
    tokio::spawn(async move {
        if let Err(e) = serve(listener, token).await {
            tracing::error!("网关异常退出: {e:#}");
        }
    });
    Ok(info)
}
