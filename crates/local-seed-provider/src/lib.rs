pub mod sse;

use async_trait::async_trait;
use futures_util::StreamExt;
use local_seed_types::{
    ChatRequest, LocalSeedError, ModelEntry, ProbeReport, AUTH_INVALID_KEY, NET_OFFLINE_MODE,
    NET_UNREACHABLE,
};
use reqwest::Client;
use sse::parse_sse_block;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Instant;

pub use sse::SseDelta;

#[async_trait]
pub trait ChunkSink: Send {
    fn delta(&mut self, text: &str);
    fn reasoning(&mut self, _text: &str) {}
}

#[async_trait]
pub trait ChatProvider: Send + Sync {
    fn kind(&self) -> &str;
    async fn stream_chat(
        &self,
        req: ChatRequest,
        sink: &mut dyn ChunkSink,
    ) -> Result<(), LocalSeedError>;
    async fn list_models(&self) -> Result<Vec<ModelEntry>, LocalSeedError>;
    async fn probe(&self) -> Result<ProbeReport, LocalSeedError>;
}

#[derive(Clone)]
pub struct OfflineGuard {
    flag: Arc<AtomicBool>,
}

impl OfflineGuard {
    pub fn new() -> Self {
        Self {
            flag: Arc::new(AtomicBool::new(false)),
        }
    }

    pub fn set(&self, enabled: bool) {
        self.flag.store(enabled, Ordering::SeqCst);
    }

    pub fn enabled(&self) -> bool {
        self.flag.load(Ordering::SeqCst)
    }

    pub fn check(&self) -> Result<(), LocalSeedError> {
        if self.enabled() {
            Err(LocalSeedError::new(
                NET_OFFLINE_MODE,
                "硬离线模式已拦截出网请求",
                false,
            ))
        } else {
            Ok(())
        }
    }
}

impl Default for OfflineGuard {
    fn default() -> Self {
        Self::new()
    }
}

pub struct MockProvider;

#[async_trait]
impl ChatProvider for MockProvider {
    fn kind(&self) -> &str {
        "dev-mock"
    }

    async fn stream_chat(
        &self,
        req: ChatRequest,
        sink: &mut dyn ChunkSink,
    ) -> Result<(), LocalSeedError> {
        let last = req
            .messages
            .iter()
            .rev()
            .find(|m| m.role == "user")
            .map(|m| m.content.as_str())
            .unwrap_or("");
        let reply = format!("这是 LocalSeed 模拟回复。你刚才说：{last}");
        for ch in reply.chars() {
            sink.delta(&ch.to_string());
            tokio::time::sleep(std::time::Duration::from_millis(8)).await;
        }
        Ok(())
    }

    async fn list_models(&self) -> Result<Vec<ModelEntry>, LocalSeedError> {
        Ok(vec![ModelEntry {
            id: "mock-chat".into(),
            display_name: "Mock Chat".into(),
            caps: vec!["chat".into()],
            context_window: Some(8192),
            max_output: Some(1024),
        }])
    }

    async fn probe(&self) -> Result<ProbeReport, LocalSeedError> {
        let models = self.list_models().await?;
        Ok(ProbeReport {
            ok: true,
            latency_ms: 1,
            model_count: models.len(),
            models,
            error: None,
        })
    }
}

pub struct OpenAiCompatProvider {
    pub base_url: String,
    pub api_key: String,
    pub offline: OfflineGuard,
    client: Client,
}

impl OpenAiCompatProvider {
    pub fn new(base_url: impl Into<String>, api_key: impl Into<String>, offline: OfflineGuard) -> Self {
        Self {
            base_url: base_url.into().trim_end_matches('/').to_string(),
            api_key: api_key.into(),
            offline,
            client: Client::new(),
        }
    }
}

#[async_trait]
impl ChatProvider for OpenAiCompatProvider {
    fn kind(&self) -> &str {
        "openai-compatible"
    }

    async fn stream_chat(
        &self,
        req: ChatRequest,
        sink: &mut dyn ChunkSink,
    ) -> Result<(), LocalSeedError> {
        self.offline.check()?;
        let url = format!("{}/chat/completions", self.base_url);
        let body = serde_json::json!({
            "model": req.model,
            "stream": true,
            "messages": req.messages,
            "temperature": req.opts.as_ref().and_then(|o| o.temperature),
            "max_tokens": req.opts.as_ref().and_then(|o| o.max_tokens),
        });
        let resp = self
            .client
            .post(url)
            .bearer_auth(&self.api_key)
            .json(&body)
            .send()
            .await
            .map_err(|e| LocalSeedError::new(NET_UNREACHABLE, e.to_string(), true))?;
        if resp.status().as_u16() == 401 {
            return Err(LocalSeedError::new(AUTH_INVALID_KEY, "鉴权失败", false));
        }
        if !resp.status().is_success() {
            return Err(LocalSeedError::new(
                NET_UNREACHABLE,
                format!("厂商返回 {}", resp.status()),
                true,
            ));
        }
        let mut stream = resp.bytes_stream();
        let mut buf = String::new();
        let mut fails = 0;
        while let Some(chunk) = stream.next().await {
            let chunk = chunk.map_err(|e| LocalSeedError::new(NET_UNREACHABLE, e.to_string(), true))?;
            buf.push_str(&String::from_utf8_lossy(&chunk));
            while let Some(idx) = buf.find("\n\n") {
                let block = buf[..idx].to_string();
                buf = buf[idx + 2..].to_string();
                match parse_sse_block(&block) {
                    Some(delta) if delta.done => return Ok(()),
                    Some(delta) => {
                        fails = 0;
                        if let Some(text) = delta.reasoning {
                            sink.reasoning(&text);
                        }
                        if let Some(text) = delta.content {
                            sink.delta(&text);
                        }
                    }
                    None => {
                        fails += 1;
                        if fails > 5 {
                            return Err(LocalSeedError::new(NET_UNREACHABLE, "SSE 连续解析失败", true));
                        }
                    }
                }
            }
        }
        Ok(())
    }

    async fn list_models(&self) -> Result<Vec<ModelEntry>, LocalSeedError> {
        self.offline.check()?;
        let url = format!("{}/models", self.base_url);
        let resp = self
            .client
            .get(url)
            .bearer_auth(&self.api_key)
            .send()
            .await
            .map_err(|e| LocalSeedError::new(NET_UNREACHABLE, e.to_string(), true))?;
        if resp.status().as_u16() == 401 {
            return Err(LocalSeedError::new(AUTH_INVALID_KEY, "鉴权失败", false));
        }
        let json: serde_json::Value = resp
            .json()
            .await
            .map_err(|e| LocalSeedError::new(NET_UNREACHABLE, e.to_string(), true))?;
        let mut models = Vec::new();
        if let Some(arr) = json.get("data").and_then(|v| v.as_array()) {
            for item in arr {
                if let Some(id) = item.get("id").and_then(|v| v.as_str()) {
                    models.push(ModelEntry {
                        id: id.to_string(),
                        display_name: id.to_string(),
                        caps: vec!["chat".into()],
                        context_window: None,
                        max_output: None,
                    });
                }
            }
        }
        Ok(models)
    }

    async fn probe(&self) -> Result<ProbeReport, LocalSeedError> {
        let start = Instant::now();
        let models = self.list_models().await?;
        Ok(ProbeReport {
            ok: true,
            latency_ms: start.elapsed().as_millis() as u64,
            model_count: models.len(),
            models,
            error: None,
        })
    }
}
