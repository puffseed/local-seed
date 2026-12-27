//! 文档解析与切分。M1 先覆盖纯文本类；PDF/Office 解析在后续接入。

use ls_core::{LsError, LsResult};
use sha2::{Digest, Sha256};

const TEXT_EXT: &[&str] = &[
    "txt", "md", "markdown", "csv", "json", "html", "htm", "xml", "rs", "ts", "js", "py", "toml",
    "yaml", "yml",
];

pub fn content_hash(bytes: &[u8]) -> String {
    hex::encode(Sha256::digest(bytes))
}

pub fn is_supported_text(path: &str) -> bool {
    PathExt::ext(path)
        .map(|ext| TEXT_EXT.contains(&ext.as_str()))
        .unwrap_or(false)
}

pub fn parse_text_file(path: &std::path::Path) -> LsResult<String> {
    let ext = path
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if !TEXT_EXT.contains(&ext.as_str()) {
        return Err(LsError::new("LS-4003", 415, format!("暂不支持的文档类型: .{ext}"))
            .hint("当前里程碑支持 TXT / MD / CSV / HTML / 代码文本；PDF 与 Office 将在后续接入"));
    }
    std::fs::read_to_string(path).map_err(|e| {
        LsError::new("LS-4002", 422, format!("文档解析失败: {e}"))
    })
}

/// 按固定窗口切分，保留 overlap，避免把段落拦腰截断到不可检索。
pub fn chunk_text(text: &str, size: usize, overlap: usize) -> Vec<String> {
    let chars: Vec<char> = text.chars().collect();
    if chars.is_empty() {
        return Vec::new();
    }
    let size = size.max(64);
    let overlap = overlap.min(size / 2);
    let mut out = Vec::new();
    let mut start = 0;
    while start < chars.len() {
        let end = (start + size).min(chars.len());
        out.push(chars[start..end].iter().collect());
        if end == chars.len() {
            break;
        }
        start = end.saturating_sub(overlap);
    }
    out
}

struct PathExt;
impl PathExt {
    fn ext(path: &str) -> Option<String> {
        std::path::Path::new(path)
            .extension()
            .and_then(|s| s.to_str())
            .map(|s| s.to_ascii_lowercase())
    }
}
