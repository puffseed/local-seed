use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::Stdio;

use axum::extract::{Path as AxumPath, State};
use axum::response::Response;
use axum::Json;
use ls_agent::load_plugin_dir;
use ls_core::LsError;
use rand::distributions::Alphanumeric;
use rand::Rng;
use rusqlite::params;
use serde::Deserialize;
use serde_json::{json, Value};
use tokio::process::Command;

use crate::engine::free_port;
use crate::http::{accepted, fail, no_content, ok, page};
use crate::state::{PluginProc, SharedState};

pub async fn list(State(st): State<SharedState>) -> Response {
    let result = st.store.with(|conn| {
        let mut stmt = conn
            .prepare("SELECT id, name, version, api_version, kind, state, permissions_json, path FROM plugins")
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map([], |row| {
                Ok(json!({
                    "plugin_id": row.get::<_, String>(0)?,
                    "name": row.get::<_, Option<String>>(1)?,
                    "version": row.get::<_, Option<String>>(2)?,
                    "api_version": row.get::<_, Option<String>>(3)?,
                    "kind": row.get::<_, Option<String>>(4)?,
                    "state": row.get::<_, Option<String>>(5)?,
                    "permissions": row.get::<_, Option<String>>(6)?.and_then(|s| serde_json::from_str::<Value>(&s).ok()),
                    "path": row.get::<_, Option<String>>(7)?
                }))
            })
            .map_err(|e| LsError::internal(e.to_string()))?;
        let mut items = Vec::new();
        for row in rows {
            items.push(row.map_err(|e| LsError::internal(e.to_string()))?);
        }
        Ok(items)
    });
    match result {
        Ok(items) => ok(page(items)),
        Err(e) => fail(e),
    }
}

#[derive(Deserialize)]
pub struct InstallBody {
    path: String,
    #[serde(default)]
    accept_permissions: bool,
}

pub async fn install(State(st): State<SharedState>, Json(body): Json<InstallBody>) -> Response {
    match install_inner(&st, body).await {
        Ok(v) => accepted(v),
        Err(e) => fail(e),
    }
}

async fn install_inner(st: &SharedState, body: InstallBody) -> Result<Value, LsError> {
    if !body.accept_permissions {
        return Err(LsError::forbidden("安装插件前需确认权限")
            .hint("将 accept_permissions 设为 true，并在 UI 展示权限清单"));
    }
    let src = PathBuf::from(&body.path);
    if !src.exists() {
        return Err(LsError::not_found("插件路径不存在"));
    }
    let staging = if src.is_file() {
        unpack_lsplugin(&src, &st.data_root.join("cache"))?
    } else {
        src
    };
    let (manifest, tools) = load_plugin_dir(&staging)?;
    let dest = st.data_root.join("plugins").join(&manifest.id);
    if dest.exists() {
        std::fs::remove_dir_all(&dest).ok();
    }
    copy_dir(&staging, &dest)?;
    st.store.with(|conn| {
        conn.execute(
            "INSERT INTO plugins(id, name, version, api_version, kind, state, permissions_json, path)
             VALUES (?1, ?2, ?3, ?4, ?5, 'installed', ?6, ?7)
             ON CONFLICT(id) DO UPDATE SET name=excluded.name, version=excluded.version, state='installed', path=excluded.path",
            params![
                manifest.id,
                manifest.name,
                manifest.version,
                manifest.api_version,
                manifest.kind,
                json!(manifest.permissions).to_string(),
                dest.to_string_lossy()
            ],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        for tool in &tools {
            let mut spec = serde_json::to_value(tool).unwrap_or(json!({}));
            spec["approval"] = json!(if tool.approval.is_empty() { "never" } else { tool.approval.as_str() });
            conn.execute(
                "INSERT INTO tools(name, title, description, kind, plugin_id, spec_json, enabled, builtin)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, 0)
                 ON CONFLICT(name) DO UPDATE SET spec_json=excluded.spec_json, plugin_id=excluded.plugin_id",
                params![
                    tool.name,
                    tool.title,
                    tool.description,
                    if tool.kind.is_empty() { "http" } else { tool.kind.as_str() },
                    manifest.id,
                    spec.to_string()
                ],
            )
            .map_err(|e| LsError::internal(e.to_string()))?;
        }
        Ok(())
    })?;
    let _ = st.store.audit("plugin.install", "ui", None, "allow", &manifest.id);
    Ok(json!({
        "plugin_id": manifest.id,
        "status": "installed",
        "unsigned": !dest.join("MANIFEST.sig").exists()
    }))
}

pub async fn enable(State(st): State<SharedState>, AxumPath(plugin_id): AxumPath<String>) -> Response {
    match enable_inner(&st, &plugin_id).await {
        Ok(v) => ok(v),
        Err(e) => fail(e),
    }
}

async fn enable_inner(st: &SharedState, plugin_id: &str) -> Result<Value, LsError> {
    let path = plugin_path(st, plugin_id)?;
    let (manifest, _) = load_plugin_dir(&path)?;
    if manifest.kind != "sidecar" && manifest.kind != "ui" {
        return Err(LsError::not_ready("wasm 插件运行时"));
    }
    if manifest.kind == "sidecar" {
        let entry = manifest
            .entry
            .ok_or_else(|| LsError::bad_request("sidecar 插件缺少 entry"))?;
        let port = free_port().await?;
        let token = random_token();
        let command = resolve_command(&entry.command)?;
        let args: Vec<String> = entry
            .args
            .iter()
            .map(|a| {
                a.replace("{port}", &port.to_string())
                    .replace("{token}", &token)
            })
            .collect();
        let mut cmd = Command::new(&command);
        cmd.args(&args)
            .current_dir(&path)
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true);
        let child = cmd.spawn().map_err(|e| {
            LsError::new("LS-3001", 503, format!("启动插件失败: {e}"))
                .hint("确认本机已安装 Python 3，并且 plugin.json 的 command 可执行")
        })?;
        st.plugins.lock().await.insert(
            plugin_id.to_string(),
            PluginProc {
                child,
                port,
                token,
                dir: path.clone(),
            },
        );
        let timeout = entry.startup_timeout_ms.unwrap_or(8000);
        if !wait_plugin_health(st, plugin_id, port, timeout).await {
            if let Some(mut proc) = st.plugins.lock().await.remove(plugin_id) {
                let exited = proc.child.try_wait().ok().flatten();
                let _ = proc.child.kill().await;
                if exited.is_some() {
                    return Err(LsError::new("LS-3001", 503, "插件进程已退出")
                        .hint("sidecar 启动失败。请安装真正的 Python 3，不要使用 Microsoft Store 占位符"));
                }
            }
            return Err(LsError::new("LS-3001", 503, "插件健康检查超时")
                .hint("确认插件暴露 GET /health，并且启动命令可执行"));
        }
    }
    let _ = st.store.with(|conn| {
        conn.execute(
            "UPDATE plugins SET state = 'enabled' WHERE id = ?1",
            params![plugin_id],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    Ok(json!({ "plugin_id": plugin_id, "state": "enabled" }))
}

pub async fn disable(State(st): State<SharedState>, AxumPath(plugin_id): AxumPath<String>) -> Response {
    if let Some(mut proc) = st.plugins.lock().await.remove(&plugin_id) {
        let _ = proc.child.kill().await;
    }
    let _ = st.store.with(|conn| {
        conn.execute(
            "UPDATE plugins SET state = 'disabled' WHERE id = ?1",
            params![plugin_id],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    ok(json!({ "plugin_id": plugin_id, "state": "disabled" }))
}

pub async fn uninstall(State(st): State<SharedState>, AxumPath(plugin_id): AxumPath<String>) -> Response {
    let _ = disable(State(st.clone()), AxumPath(plugin_id.clone())).await;
    if let Ok(path) = plugin_path(&st, &plugin_id) {
        let _ = std::fs::remove_dir_all(path);
    }
    let _ = st.store.with(|conn| {
        conn.execute("DELETE FROM tools WHERE plugin_id = ?1", params![plugin_id])
            .map_err(|e| LsError::internal(e.to_string()))?;
        conn.execute("DELETE FROM plugins WHERE id = ?1", params![plugin_id])
            .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    no_content()
}

pub async fn logs(State(st): State<SharedState>, AxumPath(plugin_id): AxumPath<String>) -> Response {
    let log_path = st.data_root.join("logs").join(format!("{plugin_id}.log"));
    let text = std::fs::read_to_string(log_path).unwrap_or_default();
    (axum::http::StatusCode::OK, text).into_response_plain()
}

trait Plain {
    fn into_response_plain(self) -> Response;
}
impl Plain for (axum::http::StatusCode, String) {
    fn into_response_plain(self) -> Response {
        axum::response::IntoResponse::into_response(self)
    }
}

pub async fn issue_token(State(st): State<SharedState>, AxumPath(plugin_id): AxumPath<String>) -> Response {
    let plugins = st.plugins.lock().await;
    if let Some(proc) = plugins.get(&plugin_id) {
        ok(json!({
            "token": proc.token,
            "scopes": ["tool:invoke"],
            "expires_at": ls_core::now_rfc3339()
        }))
    } else {
        fail(LsError::new("LS-3001", 503, "插件未启用"))
    }
}

pub async fn ui(State(st): State<SharedState>, AxumPath(plugin_id): AxumPath<String>) -> Response {
    let path = match plugin_path(&st, &plugin_id) {
        Ok(p) => p,
        Err(e) => return fail(e),
    };
    let (manifest, _) = match load_plugin_dir(&path) {
        Ok(v) => v,
        Err(e) => return fail(e),
    };
    let Some(ui) = manifest.ui else {
        return fail(LsError::not_found("插件没有 UI"));
    };
    let html_path = path.join(ui.entry);
    match std::fs::read_to_string(&html_path) {
        Ok(html) => ok(json!({
            "plugin_id": plugin_id,
            "title": ui.title,
            "html": html
        })),
        Err(e) => fail(LsError::internal(e.to_string())),
    }
}

fn plugin_path(st: &SharedState, plugin_id: &str) -> Result<PathBuf, LsError> {
    st.store.with(|conn| {
        conn.query_row(
            "SELECT path FROM plugins WHERE id = ?1",
            params![plugin_id],
            |r| r.get::<_, String>(0),
        )
        .map(PathBuf::from)
        .map_err(|_| LsError::not_found("插件不存在"))
    })
}

fn unpack_lsplugin(archive: &Path, cache: &Path) -> Result<PathBuf, LsError> {
    let file = std::fs::File::open(archive).map_err(|e| LsError::bad_request(e.to_string()))?;
    let mut zip = zip::ZipArchive::new(file).map_err(|e| LsError::bad_request(e.to_string()))?;
    let dest = cache.join(format!("plugin-{}", ls_core::new_id("tmp")));
    std::fs::create_dir_all(&dest).map_err(|e| LsError::internal(e.to_string()))?;
    for i in 0..zip.len() {
        let mut item = zip
            .by_index(i)
            .map_err(|e| LsError::bad_request(e.to_string()))?;
        let name = item.name().replace('\\', "/");
        if name.contains("..") {
            return Err(LsError::new("LS-6001", 403, "插件包路径非法"));
        }
        let out = dest.join(&name);
        if name.ends_with('/') {
            std::fs::create_dir_all(&out).ok();
            continue;
        }
        if let Some(parent) = out.parent() {
            std::fs::create_dir_all(parent).ok();
        }
        let mut buf = Vec::new();
        item.read_to_end(&mut buf)
            .map_err(|e| LsError::bad_request(e.to_string()))?;
        std::fs::write(out, buf).map_err(|e| LsError::internal(e.to_string()))?;
    }
    Ok(dest)
}

fn copy_dir(src: &Path, dest: &Path) -> Result<(), LsError> {
    std::fs::create_dir_all(dest).map_err(|e| LsError::internal(e.to_string()))?;
    for entry in std::fs::read_dir(src).map_err(|e| LsError::internal(e.to_string()))? {
        let entry = entry.map_err(|e| LsError::internal(e.to_string()))?;
        let to = dest.join(entry.file_name());
        if entry.path().is_dir() {
            copy_dir(&entry.path(), &to)?;
        } else {
            std::fs::copy(entry.path(), to).map_err(|e| LsError::internal(e.to_string()))?;
        }
    }
    Ok(())
}

fn resolve_command(command: &str) -> Result<String, LsError> {
    if command == "python3" || command == "python" {
        for candidate in ["python3", "python"] {
            if command_ok(candidate) {
                return Ok(candidate.into());
            }
        }
        return Err(LsError::new("LS-3001", 503, "未找到可用的 Python 3")
            .hint("plugin-hello 需要真正的 Python 3。Windows Store 的 python.exe 占位符不能运行 sidecar"));
    }
    Ok(command.to_string())
}

fn command_ok(cmd: &str) -> bool {
    let output = std::process::Command::new(cmd)
        .arg("--version")
        .output();
    match output {
        Ok(out) if out.status.success() => {
            let text = format!(
                "{}{}",
                String::from_utf8_lossy(&out.stdout),
                String::from_utf8_lossy(&out.stderr)
            );
            text.to_ascii_lowercase().contains("python")
        }
        _ => false,
    }
}

fn random_token() -> String {
    let mut rng = rand::thread_rng();
    (0..32).map(|_| rng.sample(Alphanumeric) as char).collect()
}

async fn wait_plugin_health(st: &SharedState, plugin_id: &str, port: u16, timeout_ms: u64) -> bool {
    let url = format!("http://127.0.0.1:{port}/health");
    let client = reqwest::Client::new();
    let start = std::time::Instant::now();
    while start.elapsed().as_millis() < timeout_ms as u128 {
        {
            let mut plugins = st.plugins.lock().await;
            if let Some(proc) = plugins.get_mut(plugin_id) {
                if proc.child.try_wait().ok().flatten().is_some() {
                    return false;
                }
            }
        }
        if client
            .get(&url)
            .send()
            .await
            .map(|r| r.status().is_success())
            .unwrap_or(false)
        {
            return true;
        }
        tokio::time::sleep(std::time::Duration::from_millis(150)).await;
    }
    false
}
