//! 本地 HTTP 网关。业务全走 HTTP，特权能力留给 Tauri IPC。

mod engine;
mod gguf;
mod handlers;
mod http;
mod runtime;
mod state;

pub use runtime::{cleanup_runtime_file, read_runtime_info, start_gateway, RuntimeInfo};
pub use state::AppState;

use std::net::SocketAddr;
use std::sync::Arc;

use anyhow::Result;
use ls_core::ensure_data_dirs;
use ls_store::Store;
use tokio::net::TcpListener;

pub async fn bind_local() -> Result<(TcpListener, SocketAddr)> {
    let listener = TcpListener::bind(("127.0.0.1", 0)).await?;
    let addr = listener.local_addr()?;
    Ok((listener, addr))
}

pub async fn serve(listener: TcpListener, token: String) -> Result<()> {
    let root = ensure_data_dirs()?;
    let store = Store::open(root.join("db").join("localseed.db"))?;
    let state = AppState::new(token, store, root);
    axum::serve(listener, handlers::router(Arc::new(state))).await?;
    Ok(())
}
