use std::path::{Path, PathBuf};
use std::process::Stdio;

use ls_core::{LsError, LsResult};
use tokio::net::TcpListener;
use tokio::process::{Child, Command};

pub struct EngineSlot {
    pub name: String,
    pub child: Option<Child>,
    pub port: Option<u16>,
    pub state: String,
    pub binary: Option<PathBuf>,
    pub logs: Vec<String>,
}

impl EngineSlot {
    pub fn idle(name: &str) -> Self {
        Self {
            name: name.to_string(),
            child: None,
            port: None,
            state: "stopped".into(),
            binary: None,
            logs: Vec::new(),
        }
    }
}

pub fn find_sidecar(data_root: &Path, name: &str) -> Option<PathBuf> {
    let exe = if cfg!(windows) {
        format!("{name}.exe")
    } else {
        name.to_string()
    };
    let candidates = [
        data_root.join("runtime").join("cpu").join(&exe),
        data_root.join("runtime").join("cpu").join(name),
    ];
    for path in candidates {
        if path.exists() && !is_placeholder(&path) {
            return Some(path);
        }
    }
    which(name).filter(|p| !is_placeholder(p))
}

fn is_placeholder(path: &Path) -> bool {
    let Ok(meta) = std::fs::metadata(path) else {
        return true;
    };
    if meta.len() < 512 {
        if let Ok(text) = std::fs::read_to_string(path) {
            return text.contains("PLACEHOLDER") || text.contains("placeholder");
        }
        return true;
    }
    false
}

fn which(name: &str) -> Option<PathBuf> {
    let exe = if cfg!(windows) && !name.ends_with(".exe") {
        format!("{name}.exe")
    } else {
        name.to_string()
    };
    std::env::var_os("PATH").and_then(|paths| {
        std::env::split_paths(&paths).find_map(|dir| {
            let candidate = dir.join(&exe);
            candidate.exists().then_some(candidate)
        })
    })
}

pub async fn free_port() -> LsResult<u16> {
    let listener = TcpListener::bind(("127.0.0.1", 0))
        .await
        .map_err(|e| LsError::internal(e.to_string()))?;
    Ok(listener.local_addr().map_err(|e| LsError::internal(e.to_string()))?.port())
}

pub async fn spawn_llama(binary: &Path, model: &Path, port: u16, ctx: u32) -> LsResult<Child> {
    let mut cmd = Command::new(binary);
    cmd.arg("-m")
        .arg(model)
        .arg("--host")
        .arg("127.0.0.1")
        .arg("--port")
        .arg(port.to_string())
        .arg("--ctx-size")
        .arg(ctx.to_string())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);
    cmd.spawn()
        .map_err(|e| LsError::new("LS-2003", 500, format!("启动 llama-server 失败: {e}")))
}

pub async fn wait_http_ready(port: u16, timeout_ms: u64) -> bool {
    let url = format!("http://127.0.0.1:{port}/health");
    let client = reqwest::Client::new();
    let start = std::time::Instant::now();
    while start.elapsed().as_millis() < timeout_ms as u128 {
        if client.get(&url).send().await.map(|r| r.status().is_success()).unwrap_or(false) {
            return true;
        }
        let models = format!("http://127.0.0.1:{port}/v1/models");
        if client
            .get(&models)
            .send()
            .await
            .map(|r| r.status().is_success())
            .unwrap_or(false)
        {
            return true;
        }
        tokio::time::sleep(std::time::Duration::from_millis(200)).await;
    }
    false
}
