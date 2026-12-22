use axum::extract::State;
use axum::response::sse::{Event, KeepAlive, Sse};
use axum::routing::{get, post};
use axum::{Json, Router};
use local_seed_provider::{ChatProvider, ChunkSink, MockProvider};
use local_seed_types::{Capabilities, ChatRequest, ModelEntry, ProviderView};
use serde::Deserialize;
use std::convert::Infallible;
use std::net::SocketAddr;
use std::sync::{Arc, Mutex};
use tokio::sync::mpsc;
use tokio_stream::wrappers::ReceiverStream;
use tokio_stream::StreamExt;
use tower_http::cors::CorsLayer;

#[derive(Clone, Default)]
struct GatewayState {
    keys: Arc<Mutex<Vec<KeyRecord>>>,
}

#[derive(Clone)]
struct KeyRecord {
    provider_id: String,
    masked: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct KeyInput {
    provider_id: String,
    api_key: String,
}

struct ChannelSink {
    tx: mpsc::Sender<String>,
}

impl ChunkSink for ChannelSink {
    fn delta(&mut self, text: &str) {
        let payload = serde_json::json!({
            "choices": [{ "delta": { "content": text } }]
        });
        let _ = self.tx.try_send(format!("data: {payload}"));
    }
}

async fn health() -> Json<serde_json::Value> {
    Json(serde_json::json!({ "ok": true, "service": "local-seed-gateway" }))
}

async fn probe() -> Json<Capabilities> {
    Json(Capabilities::web())
}

async fn providers() -> Json<Vec<ProviderView>> {
    Json(vec![ProviderView {
        id: "dev-mock".into(),
        kind: "dev-mock".into(),
        label: "开发模拟厂商".into(),
        base_url: None,
        auth_mode: "none".into(),
        models: vec![ModelEntry {
            id: "mock-chat".into(),
            display_name: "Mock Chat".into(),
            caps: vec!["chat".into()],
            context_window: Some(8192),
            max_output: Some(1024),
        }],
        enabled: true,
        created_at: 0,
        masked_key: None,
        has_key: false,
    }])
}

async fn list_keys(State(state): State<GatewayState>) -> Json<Vec<serde_json::Value>> {
    let keys = state.keys.lock().unwrap();
    Json(
        keys.iter()
            .map(|k| serde_json::json!({ "providerId": k.provider_id, "maskedKey": k.masked }))
            .collect(),
    )
}

async fn save_key(State(state): State<GatewayState>, Json(input): Json<KeyInput>) -> Json<serde_json::Value> {
    let masked = local_seed_types::mask_key(&input.api_key);
    let mut keys = state.keys.lock().unwrap();
    keys.retain(|k| k.provider_id != input.provider_id);
    keys.push(KeyRecord {
        provider_id: input.provider_id,
        masked: masked.clone(),
    });
    Json(serde_json::json!({ "masked": masked }))
}

async fn chat(Json(req): Json<ChatRequest>) -> Sse<impl tokio_stream::Stream<Item = Result<Event, Infallible>>> {
    let (tx, rx) = mpsc::channel::<String>(32);
    tokio::spawn(async move {
        let mut sink = ChannelSink { tx: tx.clone() };
        let _ = MockProvider.stream_chat(req, &mut sink).await;
        let _ = tx.send("data: [DONE]".into()).await;
    });
    let stream = ReceiverStream::new(rx).map(|line| {
        let data = line.strip_prefix("data: ").unwrap_or(&line).to_string();
        Ok(Event::default().data(data))
    });
    Sse::new(stream).keep_alive(KeepAlive::new().interval(std::time::Duration::from_secs(15)))
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt::init();
    let app = Router::new()
        .route("/v1/health", get(health))
        .route("/v1/capabilities", get(probe))
        .route("/v1/providers", get(providers))
        .route("/v1/keys", get(list_keys).post(save_key))
        .route("/v1/chat", post(chat))
        .layer(CorsLayer::permissive())
        .with_state(GatewayState::default());

    let addr = SocketAddr::from(([127, 0, 0, 1], 9873));
    tracing::info!("gateway listening on {addr}");
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
