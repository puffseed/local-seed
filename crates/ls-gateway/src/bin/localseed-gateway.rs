//! 开发态独立网关进程。发布构建仍由桌面壳在进程内启动网关。

use anyhow::Result;

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "localseed=info,tower_http=warn,ls_gateway=info".into()),
        )
        .init();

    let version = std::env::var("LOCALSEED_APP_VERSION").unwrap_or_else(|_| ls_core::APP_VERSION.to_string());
    let info = ls_gateway::start_gateway(version).await?;
    tracing::info!(pid = info.pid, base_url = %info.base_url, "开发态网关进程已就绪");

    // 开发态由桌面壳托管进程生命周期；壳退出或热换载时直接结束本进程。
    std::future::pending::<()>().await;
    Ok(())
}
