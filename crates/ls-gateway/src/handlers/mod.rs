mod collections;
mod models;
mod openai;
mod plugins;
mod sessions;
mod system;
mod tools;

use axum::extract::{Request, State};
use axum::http::header;
use axum::middleware::{self, Next};
use axum::response::Response;
use axum::routing::{delete, get, patch, post, put};
use axum::Router;
use ls_core::LsError;
use tower_http::cors::CorsLayer;
use tower_http::trace::TraceLayer;

use crate::http::fail;
use crate::state::SharedState;

pub fn router(state: SharedState) -> Router {
    let public = Router::new()
        .route("/api/v1/system/health", get(system::health))
        .with_state(state.clone());

    let protected = Router::new()
        .route("/api/v1/system/info", get(system::info))
        .route("/api/v1/system/capabilities", get(system::capabilities))
        .route("/api/v1/system/metrics", get(system::metrics))
        .route("/api/v1/models", get(models::list))
        .route("/api/v1/models/import", post(models::import))
        .route("/api/v1/models/download", post(models::download))
        .route("/api/v1/models/{model_id}", get(models::get).delete(models::delete))
        .route("/api/v1/models/{model_id}/load", post(models::load))
        .route("/api/v1/models/{model_id}/unload", post(models::unload))
        .route("/api/v1/models/{model_id}/quantize", post(later))
        .route("/api/v1/models/{model_id}/files", get(later_get))
        .route("/api/v1/engines", get(system::engines))
        .route("/api/v1/engines/{name}/start", post(system::engine_start))
        .route("/api/v1/engines/{name}/stop", post(system::engine_stop))
        .route("/api/v1/engines/{name}/restart", post(system::engine_restart))
        .route("/api/v1/engines/{name}/logs", get(system::engine_logs))
        .route("/api/v1/routing", get(system::routing).put(system::put_routing))
        .route("/api/v1/routing/aliases", put(system::put_aliases))
        .route("/api/v1/jobs", get(system::jobs))
        .route("/api/v1/jobs/{job_id}", get(system::job_get))
        .route("/api/v1/jobs/{job_id}/cancel", post(system::job_cancel))
        .route("/api/v1/jobs/{job_id}/retry", post(later))
        .route("/api/v1/jobs/{job_id}/logs", get(later_get))
        .route("/api/v1/runtime/packages", get(system::runtime_packages))
        .route("/api/v1/runtime/packages/{package_id}/install", post(later))
        .route("/api/v1/runtime/packages/{package_id}", delete(later_delete))
        .route("/api/v1/storage/status", get(system::storage_status))
        .route("/api/v1/storage/migrate", post(later))
        .route("/api/v1/collections", get(collections::list).post(collections::create))
        .route(
            "/api/v1/collections/{collection_id}",
            get(collections::get)
                .patch(collections::patch)
                .delete(collections::delete),
        )
        .route("/api/v1/collections/{collection_id}/stats", get(collections::stats))
        .route(
            "/api/v1/collections/{collection_id}/documents",
            get(collections::documents).post(collections::ingest),
        )
        .route(
            "/api/v1/collections/{collection_id}/documents/{doc_id}",
            delete(collections::delete_doc),
        )
        .route("/api/v1/collections/{collection_id}/search", post(collections::search))
        .route("/api/v1/collections/{collection_id}/chat", post(collections::chat))
        .route("/api/v1/collections/{collection_id}/reindex", post(later))
        .route("/api/v1/collections/{collection_id}/export", post(collections::export))
        .route("/api/v1/documents/parse", post(collections::parse_doc))
        .route("/api/v1/documents/{doc_id}/chunks", get(collections::chunks))
        .route("/api/v1/rerank", post(later))
        .route("/api/v1/sessions", get(sessions::list).post(sessions::create))
        .route(
            "/api/v1/sessions/{session_id}",
            get(sessions::get).patch(sessions::patch).delete(sessions::delete),
        )
        .route(
            "/api/v1/sessions/{session_id}/messages",
            get(sessions::messages).post(sessions::send),
        )
        .route(
            "/api/v1/sessions/{session_id}/messages/{message_id}/regenerate",
            post(later),
        )
        .route(
            "/api/v1/sessions/{session_id}/messages/{message_id}",
            patch(later_patch).delete(later_delete),
        )
        .route("/api/v1/sessions/{session_id}/export", get(sessions::export))
        .route("/api/v1/memory/entries", get(system::memory_list).post(later))
        .route(
            "/api/v1/memory/entries/{entry_id}",
            get(later_get).patch(later_patch).delete(later_delete),
        )
        .route("/api/v1/memory/extract", post(later))
        .route("/api/v1/prompts", get(system::prompts_list).post(system::prompts_create))
        .route("/api/v1/prompts/import", post(later))
        .route(
            "/api/v1/prompts/{prompt_id}",
            get(system::prompts_get)
                .patch(system::prompts_patch)
                .delete(system::prompts_delete),
        )
        .route("/api/v1/prompts/{prompt_id}/render", post(system::prompts_render))
        .route("/api/v1/prompts/{prompt_id}/export", get(later_get))
        .route("/api/v1/agents", get(system::agents_list).post(system::agents_create))
        .route(
            "/api/v1/agents/{agent_id}",
            get(system::agents_get)
                .patch(system::agents_patch)
                .delete(system::agents_delete),
        )
        .route("/api/v1/agents/{agent_id}/runs", post(later))
        .route("/api/v1/runs", get(system::runs_list))
        .route("/api/v1/runs/{run_id}", get(later_get))
        .route("/api/v1/runs/{run_id}/cancel", post(later))
        .route("/api/v1/runs/{run_id}/approve", post(later))
        .route("/api/v1/runs/{run_id}/continue", post(later))
        .route("/api/v1/runs/{run_id}/trace", get(later_get))
        .route("/api/v1/tools", get(tools::list).post(tools::register))
        .route(
            "/api/v1/tools/{name}",
            get(tools::get).patch(tools::patch).delete(tools::delete),
        )
        .route("/api/v1/tools/{name}/invoke", post(tools::invoke))
        .route("/api/v1/asr", post(later))
        .route("/api/v1/tts", post(later))
        .route("/api/v1/vision/describe", post(later))
        .route("/api/v1/vision/ocr", post(later))
        .route("/api/v1/images/generate", post(later))
        .route("/api/v1/datasets", get(system::empty_list).post(later))
        .route("/api/v1/finetune/jobs", get(system::empty_list).post(later))
        .route("/api/v1/finetune/jobs/{job_id}", get(later_get))
        .route("/api/v1/finetune/jobs/{job_id}/export", post(later))
        .route("/api/v1/finetune/evaluate", post(later))
        .route("/api/v1/security/policy", get(system::policy).put(system::put_policy))
        .route("/api/v1/security/policy/import", post(system::import_policy))
        .route("/api/v1/security/audit", get(system::audit))
        .route("/api/v1/security/approvals/{approval_id}/decide", post(tools::decide))
        .route("/api/v1/security/recycle/restore", post(later))
        .route("/api/v1/plugins", get(plugins::list))
        .route("/api/v1/plugins/install", post(plugins::install))
        .route("/api/v1/plugins/{plugin_id}/enable", post(plugins::enable))
        .route("/api/v1/plugins/{plugin_id}/disable", post(plugins::disable))
        .route("/api/v1/plugins/{plugin_id}", delete(plugins::uninstall))
        .route("/api/v1/plugins/{plugin_id}/logs", get(plugins::logs))
        .route("/api/v1/plugins/{plugin_id}/token", post(plugins::issue_token))
        .route("/api/v1/plugins/{plugin_id}/ui", get(plugins::ui))
        .route("/api/v1/files", post(later))
        .route("/api/v1/files/link", post(system::file_link))
        .route("/api/v1/files/{file_id}", get(system::file_get).delete(later_delete))
        .route("/api/v1/files/{file_id}/raw", get(later_get))
        .route("/api/v1/files/{file_id}/preview", get(later_get))
        .route("/api/v1/settings", get(system::settings).patch(system::patch_settings))
        .route("/api/v1/events", get(system::events))
        .route("/v1/models", get(openai::models))
        .route("/v1/models/{model}", get(openai::model_get))
        .route("/v1/chat/completions", post(openai::chat))
        .route("/v1/completions", post(openai::completions))
        .route("/v1/embeddings", post(later_openai))
        .route("/v1/audio/transcriptions", post(later_openai))
        .route("/v1/audio/translations", post(later_openai))
        .route("/v1/audio/speech", post(later_openai))
        .route("/v1/images/generations", post(later_openai))
        .route("/v1/rerank", post(later_openai))
        .route_layer(middleware::from_fn_with_state(state.clone(), require_bearer))
        .with_state(state);

    public
        .merge(protected)
        .layer(TraceLayer::new_for_http())
        .layer(CorsLayer::permissive())
}

async fn require_bearer(State(st): State<SharedState>, req: Request, next: Next) -> Response {
    let provided = req
        .headers()
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .map(str::trim);
    match provided {
        Some(t) if t == st.token => next.run(req).await,
        _ => fail(LsError::unauthorized()),
    }
}

async fn later() -> Response {
    fail(LsError::not_ready("该写接口"))
}
async fn later_get() -> Response {
    fail(LsError::not_ready("该读接口"))
}
async fn later_patch() -> Response {
    fail(LsError::not_ready("该更新接口"))
}
async fn later_delete() -> Response {
    fail(LsError::not_ready("该删除接口"))
}
async fn later_openai() -> Response {
    crate::http::openai_error(
        axum::http::StatusCode::NOT_IMPLEMENTED,
        "该 OpenAI 兼容能力尚未接入对应 sidecar",
        "not_implemented",
    )
}

