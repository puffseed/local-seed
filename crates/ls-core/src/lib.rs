//! LocalSeed 通用内核：错误码、ID、时间、数据目录。
//!
//! 本 crate 不依赖 Tauri，可供网关、CLI 与测试复用。

mod error;
mod ids;
mod paths;
mod time;

pub use error::{ErrorBody, LsError, LsResult};
pub use ids::new_id;
pub use paths::{data_root, ensure_data_dirs, runtime_json_path};
pub use time::now_rfc3339;

pub const API_VERSION: &str = "1.0";
pub const APP_VERSION: &str = env!("CARGO_PKG_VERSION");
