use serde::Serialize;
use serde_json::Value;

pub type LsResult<T> = Result<T, LsError>;

#[derive(Debug, Clone, thiserror::Error)]
#[error("{code}: {message}")]
pub struct LsError {
    pub code: &'static str,
    pub http: u16,
    pub message: String,
    pub hint: Option<String>,
    pub retryable: bool,
    pub detail: Option<Value>,
}

#[derive(Debug, Serialize)]
pub struct ErrorBody {
    pub code: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<Value>,
    pub retryable: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hint: Option<String>,
}

impl LsError {
    pub fn new(code: &'static str, http: u16, message: impl Into<String>) -> Self {
        Self {
            code,
            http,
            message: message.into(),
            hint: None,
            retryable: matches!(http, 429 | 500 | 502 | 503 | 504),
            detail: None,
        }
    }

    pub fn hint(mut self, hint: impl Into<String>) -> Self {
        self.hint = Some(hint.into());
        self
    }

    pub fn detail(mut self, detail: Value) -> Self {
        self.detail = Some(detail);
        self
    }

    pub fn retryable(mut self, retryable: bool) -> Self {
        self.retryable = retryable;
        self
    }

    pub fn body(&self) -> ErrorBody {
        ErrorBody {
            code: self.code.to_string(),
            message: self.message.clone(),
            detail: self.detail.clone(),
            retryable: self.retryable,
            hint: self.hint.clone(),
        }
    }

    pub fn bad_request(message: impl Into<String>) -> Self {
        Self::new("LS-1001", 400, message).retryable(false)
    }

    pub fn unauthorized() -> Self {
        Self::new("LS-1002", 401, "未认证或 Token 无效")
            .retryable(false)
            .hint("从 runtime.json 读取 token，并以 Authorization: Bearer <token> 携带")
    }

    pub fn forbidden(message: impl Into<String>) -> Self {
        Self::new("LS-1003", 403, message).retryable(false)
    }

    pub fn not_found(message: impl Into<String>) -> Self {
        Self::new("LS-1004", 404, message).retryable(false)
    }

    pub fn conflict(message: impl Into<String>) -> Self {
        Self::new("LS-1005", 409, message).retryable(false)
    }

    pub fn internal(message: impl Into<String>) -> Self {
        Self::new("LS-1000", 500, message)
    }

    pub fn not_ready(feature: &str) -> Self {
        Self::new("LS-1000", 501, format!("能力尚未接通：{feature}"))
            .retryable(false)
            .hint("该接口已按 OpenAPI 登记，将在后续里程碑接入真实运行时")
    }
}
