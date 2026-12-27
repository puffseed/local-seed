use std::path::Path;

use ls_core::{LsError, LsResult};
use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PluginManifest {
    pub schema_version: u32,
    pub id: String,
    pub name: String,
    pub version: String,
    pub api_version: String,
    pub kind: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub entry: Option<PluginEntry>,
    #[serde(default)]
    pub permissions: Vec<String>,
    #[serde(default)]
    pub tools: Option<String>,
    #[serde(default)]
    pub ui: Option<PluginUi>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PluginEntry {
    pub command: String,
    #[serde(default)]
    pub args: Vec<String>,
    #[serde(default)]
    pub cwd: Option<String>,
    #[serde(default)]
    pub health: Option<String>,
    #[serde(default)]
    pub startup_timeout_ms: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PluginUi {
    #[serde(rename = "type")]
    pub kind: String,
    pub entry: String,
    #[serde(default)]
    pub title: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolsFile {
    pub schema_version: u32,
    pub tools: Vec<PluginTool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PluginTool {
    pub name: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub kind: String,
    #[serde(default)]
    pub endpoint: Option<Value>,
    #[serde(default)]
    pub input_schema: Value,
    #[serde(default)]
    pub risk: String,
    #[serde(default)]
    pub approval: String,
    #[serde(default)]
    pub max_output_bytes: Option<u64>,
}

pub fn load_plugin_dir(dir: &Path) -> LsResult<(PluginManifest, Vec<PluginTool>)> {
    let manifest_path = dir.join("plugin.json");
    let text = std::fs::read_to_string(&manifest_path).map_err(|e| {
        LsError::bad_request(format!("无法读取 plugin.json: {e}"))
    })?;
    let manifest: PluginManifest = serde_json::from_str(&text)
        .map_err(|e| LsError::bad_request(format!("plugin.json 无法解析: {e}")))?;
    if !manifest.api_version.starts_with("1.") {
        return Err(LsError::new("LS-1011", 426, "插件 api_version 不受支持")
            .hint("当前底座支持 api_version 1.x"));
    }
    let tools = if let Some(file) = &manifest.tools {
        let tools_text = std::fs::read_to_string(dir.join(file))
            .map_err(|e| LsError::bad_request(format!("无法读取 {file}: {e}")))?;
        let parsed: ToolsFile = serde_json::from_str(&tools_text)
            .map_err(|e| LsError::bad_request(format!("tools.json 无法解析: {e}")))?;
        parsed.tools
    } else {
        Vec::new()
    };
    Ok((manifest, tools))
}
