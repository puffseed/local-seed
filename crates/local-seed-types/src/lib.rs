use serde::{Deserialize, Serialize};
use thiserror::Error;

pub const AUTH_INVALID_KEY: &str = "LS-AUTH-001";
pub const AUTH_INSUFFICIENT: &str = "LS-AUTH-002";
pub const NET_UNREACHABLE: &str = "LS-NET-001";
pub const NET_TIMEOUT: &str = "LS-NET-002";
pub const NET_OFFLINE_MODE: &str = "LS-NET-003";
pub const MODEL_NOT_FOUND: &str = "LS-MODEL-001";
pub const MODEL_OVERLOADED: &str = "LS-MODEL-002";
pub const CTX_TOO_LONG: &str = "LS-CTX-001";
pub const RAG_PARSE_FAILED: &str = "LS-RAG-001";
pub const VAULT_UNAVAILABLE: &str = "LS-VAULT-001";
pub const PROVIDER_UNSUPPORTED: &str = "LS-PROVIDER-001";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Capabilities {
    pub local_inference: bool,
    pub local_fs: bool,
    pub key_vault: String,
    pub tray: bool,
    pub global_shortcut: bool,
    pub auto_update: bool,
    pub offline_mode: bool,
}

impl Capabilities {
    pub fn desktop(offline_mode: bool) -> Self {
        Self {
            local_inference: true,
            local_fs: true,
            key_vault: "os".into(),
            tray: true,
            global_shortcut: true,
            auto_update: true,
            offline_mode,
        }
    }

    pub fn web() -> Self {
        Self {
            local_inference: false,
            local_fs: false,
            key_vault: "gateway".into(),
            tray: false,
            global_shortcut: false,
            auto_update: false,
            offline_mode: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelEntry {
    pub id: String,
    pub display_name: String,
    pub caps: Vec<String>,
    pub context_window: Option<u32>,
    pub max_output: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProviderView {
    pub id: String,
    pub kind: String,
    pub label: String,
    pub base_url: Option<String>,
    pub auth_mode: String,
    pub models: Vec<ModelEntry>,
    pub enabled: bool,
    pub created_at: i64,
    pub masked_key: Option<String>,
    pub has_key: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProviderInput {
    pub id: Option<String>,
    pub kind: String,
    pub label: String,
    pub base_url: Option<String>,
    pub auth_mode: Option<String>,
    pub models: Option<Vec<ModelEntry>>,
    pub enabled: Option<bool>,
    pub api_key: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatRequestMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ChatParams {
    pub temperature: Option<f32>,
    pub max_tokens: Option<u32>,
    pub top_p: Option<f32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatRequest {
    pub session_id: String,
    pub provider_id: String,
    pub model: String,
    pub messages: Vec<ChatRequestMessage>,
    pub opts: Option<ChatParams>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatStartResp {
    pub stream_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatSession {
    pub id: String,
    pub title: String,
    pub provider_id: Option<String>,
    pub model_id: Option<String>,
    pub system_prompt: Option<String>,
    pub params: ChatParams,
    pub parent_id: Option<String>,
    pub pinned: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatMessage {
    pub id: String,
    pub session_id: String,
    pub parent_id: Option<String>,
    pub role: String,
    pub content: String,
    pub reasoning: Option<String>,
    pub status: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProbeReport {
    pub ok: bool,
    pub latency_ms: u64,
    pub model_count: usize,
    pub models: Vec<ModelEntry>,
    pub error: Option<IpcError>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IpcError {
    pub code: String,
    pub message: String,
    pub retryable: bool,
}

#[derive(Debug, Error)]
pub enum LocalSeedError {
    #[error("{code}: {message}")]
    Domain {
        code: &'static str,
        message: String,
        retryable: bool,
    },
    #[error(transparent)]
    Other(#[from] anyhow_lite::Error),
}

mod anyhow_lite {
    #[derive(Debug)]
    pub struct Error(pub String);
    impl std::fmt::Display for Error {
        fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
            write!(f, "{}", self.0)
        }
    }
    impl std::error::Error for Error {}
}

impl LocalSeedError {
    pub fn new(code: &'static str, message: impl Into<String>, retryable: bool) -> Self {
        Self::Domain {
            code,
            message: message.into(),
            retryable,
        }
    }

    pub fn to_ipc(&self) -> IpcError {
        match self {
            Self::Domain {
                code,
                message,
                retryable,
            } => IpcError {
                code: (*code).to_string(),
                message: message.clone(),
                retryable: *retryable,
            },
            Self::Other(err) => IpcError {
                code: "LS-NET-001".into(),
                message: err.to_string(),
                retryable: true,
            },
        }
    }
}

impl Serialize for LocalSeedError {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        self.to_ipc().serialize(serializer)
    }
}

pub fn mask_key(key: &str) -> String {
    if key.len() <= 4 {
        return "****".into();
    }
    format!("{}****{}", &key[..3.min(key.len())], &key[key.len() - 4..])
}

pub fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}
