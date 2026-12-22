use local_seed_types::LocalSeedError;

pub struct Chunk {
    pub text: String,
    pub heading: Option<String>,
}

pub fn chunk_text(input: &str, chunk_size: usize, overlap: usize) -> Vec<Chunk> {
    if input.is_empty() {
        return Vec::new();
    }
    let chars: Vec<char> = input.chars().collect();
    let mut out = Vec::new();
    let mut start = 0;
    while start < chars.len() {
        let end = (start + chunk_size).min(chars.len());
        out.push(Chunk {
            text: chars[start..end].iter().collect(),
            heading: None,
        });
        if end == chars.len() {
            break;
        }
        start = end.saturating_sub(overlap);
        if start == 0 {
            break;
        }
    }
    out
}

pub fn parse_plain(input: &str) -> Result<String, LocalSeedError> {
    Ok(input.replace('\u{0000}', ""))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn chunks_with_overlap() {
        let chunks = chunk_text("abcdefghij", 4, 1);
        assert!(chunks.len() >= 3);
        assert_eq!(chunks[0].text, "abcd");
    }
}
