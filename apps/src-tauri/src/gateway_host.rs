//! 开发态网关托管：把 localseed-gateway 作为子进程拉起。
//! crates 重建后二进制更新，壳复制新文件并重启子进程，窗口保持打开。
//! 发布态不启用本模块，网关仍在壳进程内启动。

use std::fs;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant, SystemTime};

use tauri::{AppHandle, Emitter};

static CHILD: Mutex<Option<Child>> = Mutex::new(None);
static STAGED: Mutex<Option<PathBuf>> = Mutex::new(None);
static WATCHING: AtomicBool = AtomicBool::new(false);

fn gateway_file_name() -> &'static str {
    if cfg!(windows) {
        "localseed-gateway.exe"
    } else {
        "localseed-gateway"
    }
}

fn find_gateway_bin() -> Result<PathBuf, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let dir = exe.parent().ok_or_else(|| "无法定位桌面壳目录".to_string())?;
    let candidate = dir.join(gateway_file_name());
    if candidate.is_file() {
        return Ok(candidate);
    }
    Err(format!(
        "未找到 {}。请先执行 `pnpm dev:lib` 构建网关二进制。",
        candidate.display()
    ))
}

fn stage_copy(src: &Path) -> Result<PathBuf, String> {
    let dir = src
        .parent()
        .ok_or_else(|| "无法定位网关输出目录".to_string())?
        .join("dev-gateway");
    fs::create_dir_all(&dir).map_err(|e| format!("创建开发态网关目录失败: {e}"))?;
    let stamp = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let dest = dir.join(format!("{stamp}-{}", gateway_file_name()));
    fs::copy(src, &dest).map_err(|e| format!("复制网关二进制失败: {e}"))?;
    Ok(dest)
}

fn stop_child() {
    if let Ok(mut guard) = CHILD.lock() {
        if let Some(mut child) = guard.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
    if let Ok(mut staged) = STAGED.lock() {
        if let Some(path) = staged.take() {
            let _ = fs::remove_file(path);
        }
    }
}

fn wait_runtime(pid: u32, timeout: Duration) -> bool {
    let start = Instant::now();
    while start.elapsed() < timeout {
        if let Ok(info) = ls_gateway::read_runtime_info() {
            if info.pid == pid {
                return true;
            }
        }
        std::thread::sleep(Duration::from_millis(80));
    }
    false
}

fn file_mtime(path: &Path) -> Option<SystemTime> {
    fs::metadata(path).ok().and_then(|m| m.modified().ok())
}

fn child_exited() -> bool {
    if let Ok(mut guard) = CHILD.lock() {
        if let Some(child) = guard.as_mut() {
            return matches!(child.try_wait(), Ok(Some(_)));
        }
    }
    true
}

fn reload_once() -> Result<(), String> {
    stop_child();
    ls_gateway::cleanup_runtime_file();
    let src = find_gateway_bin()?;
    let staged = stage_copy(&src)?;
    let mut cmd = Command::new(&staged);
    cmd.stdin(Stdio::null())
        .stdout(Stdio::inherit())
        .stderr(Stdio::inherit())
        .env("LOCALSEED_APP_VERSION", env!("CARGO_PKG_VERSION"));
    let child = cmd
        .spawn()
        .map_err(|e| format!("启动网关进程失败: {e}"))?;
    let pid = child.id();
    if let Ok(mut guard) = CHILD.lock() {
        *guard = Some(child);
    }
    if let Ok(mut staged_guard) = STAGED.lock() {
        *staged_guard = Some(staged);
    }
    if !wait_runtime(pid, Duration::from_secs(15)) {
        return Err("网关进程已启动，但 runtime.json 未就绪".into());
    }
    tracing::info!(pid, "开发态网关已热换载");
    Ok(())
}

fn watch_loop(app: AppHandle) {
    let mut last_mtime = find_gateway_bin().ok().as_deref().and_then(file_mtime);
    let mut last_error_log = Instant::now() - Duration::from_secs(10);
    loop {
        std::thread::sleep(Duration::from_millis(400));
        let src = match find_gateway_bin() {
            Ok(path) => path,
            Err(e) => {
                if last_error_log.elapsed() > Duration::from_secs(5) {
                    tracing::warn!("{e}");
                    last_error_log = Instant::now();
                }
                continue;
            }
        };
        let now = file_mtime(&src);
        let changed = now.is_some() && now != last_mtime;
        let died = child_exited();
        if !changed && !died {
            continue;
        }
        if changed {
            std::thread::sleep(Duration::from_millis(500));
        }
        match reload_once() {
            Ok(()) => {
                last_mtime = file_mtime(&src);
                let _ = app.emit("gateway-reloaded", ());
            }
            Err(e) => {
                tracing::error!("网关热换载失败: {e}");
                last_mtime = file_mtime(&src);
            }
        }
    }
}

/// 启动开发态网关并在后台监视二进制更新。窗口可立即显示。
pub fn start(app: AppHandle) {
    if WATCHING.swap(true, Ordering::SeqCst) {
        return;
    }
    std::thread::spawn(move || {
        if let Err(e) = reload_once() {
            tracing::error!("开发态网关启动失败: {e}");
        } else {
            let _ = app.emit("gateway-reloaded", ());
        }
        watch_loop(app);
    });
}

pub fn shutdown() {
    stop_child();
    ls_gateway::cleanup_runtime_file();
}
