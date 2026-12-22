use async_trait::async_trait;
use local_seed_types::{LocalSeedError, NET_UNREACHABLE};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalModel {
    pub name: String,
    pub size_bytes: Option<u64>,
    pub quantization: Option<String>,
    pub parameter_size: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineStatus {
    pub engine: String,
    pub state: String,
    pub model: Option<String>,
    pub tokens_per_sec: Option<f32>,
}

#[async_trait]
pub trait LocalEngine: Send + Sync {
    async fn status(&self) -> EngineStatus;
    async fn list_models(&self) -> Result<Vec<LocalModel>, LocalSeedError>;
}

pub struct OllamaEngine {
    base_url: String,
    client: reqwest::Client,
}

impl OllamaEngine {
    pub fn new(base_url: impl Into<String>) -> Self {
        Self {
            base_url: base_url.into().trim_end_matches('/').to_string(),
            client: reqwest::Client::new(),
        }
    }
}

#[async_trait]
impl LocalEngine for OllamaEngine {
    async fn status(&self) -> EngineStatus {
        match self.client.get(format!("{}/api/tags", self.base_url)).send().await {
            Ok(resp) if resp.status().is_success() => EngineStatus {
                engine: "ollama".into(),
                state: "online".into(),
                model: None,
                tokens_per_sec: None,
            },
            _ => EngineStatus {
                engine: "ollama".into(),
                state: "offline".into(),
                model: None,
                tokens_per_sec: None,
            },
        }
    }

    async fn list_models(&self) -> Result<Vec<LocalModel>, LocalSeedError> {
        let resp = self
            .client
            .get(format!("{}/api/tags", self.base_url))
            .send()
            .await
            .map_err(|e| LocalSeedError::new(NET_UNREACHABLE, e.to_string(), true))?;
        let json: serde_json::Value = resp
            .json()
            .await
            .map_err(|e| LocalSeedError::new(NET_UNREACHABLE, e.to_string(), true))?;
        let mut out = Vec::new();
        if let Some(arr) = json.get("models").and_then(|v| v.as_array()) {
            for item in arr {
                out.push(LocalModel {
                    name: item
                        .get("name")
                        .and_then(|v| v.as_str())
                        .unwrap_or("unknown")
                        .to_string(),
                    size_bytes: item.get("size").and_then(|v| v.as_u64()),
                    quantization: item
                        .pointer("/details/quantization_level")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                    parameter_size: item
                        .pointer("/details/parameter_size")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                });
            }
        }
        Ok(out)
    }
}
