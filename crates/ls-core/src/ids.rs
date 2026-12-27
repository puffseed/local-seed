/// 生成带类型前缀的 ULID，例如 `mdl_01J9F3K2Q7X8Y6Z5W4V3T2S1R0`。
pub fn new_id(prefix: &str) -> String {
    format!("{prefix}_{}", ulid::Ulid::new())
}
