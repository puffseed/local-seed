use serde_json::Value;

#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct SseDelta {
    pub content: Option<String>,
    pub reasoning: Option<String>,
    pub done: bool,
}

pub fn parse_sse_block(raw: &str) -> Option<SseDelta> {
    let mut data = String::new();
    for line in raw.lines() {
        if line.is_empty() || line.starts_with(':') {
            continue;
        }
        if let Some(rest) = line.strip_prefix("data:") {
            data.push_str(rest.trim_start());
        }
    }
    if data.is_empty() {
        return None;
    }
    if data == "[DONE]" {
        return Some(SseDelta {
            done: true,
            ..SseDelta::default()
        });
    }
    let json: Value = serde_json::from_str(&data).ok()?;
    let delta = json.pointer("/choices/0/delta")?;
    Some(SseDelta {
        content: delta
            .get("content")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string()),
        reasoning: delta
            .get("reasoning_content")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string()),
        done: false,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_content() {
        let delta = parse_sse_block("data: {\"choices\":[{\"delta\":{\"content\":\"你好\"}}]}").unwrap();
        assert_eq!(delta.content.as_deref(), Some("你好"));
    }

    #[test]
    fn parse_done() {
        assert!(parse_sse_block("data: [DONE]").unwrap().done);
    }
}
