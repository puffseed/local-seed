use std::path::{Component, Path, PathBuf};

use ls_core::{LsError, LsResult};

/// 路径围栏：只允许访问工作区与显式授权目录，拦截 `..` 与符号链接逃逸。
#[derive(Clone, Debug)]
pub struct Jail {
    roots: Vec<PathBuf>,
}

impl Jail {
    pub fn new(roots: Vec<PathBuf>) -> Self {
        Self { roots }
    }

    pub fn resolve(&self, raw: &str) -> LsResult<PathBuf> {
        let candidate = PathBuf::from(raw);
        if candidate.as_os_str().is_empty() {
            return Err(LsError::new("LS-6001", 403, "路径为空"));
        }
        if candidate
            .components()
            .any(|c| matches!(c, Component::ParentDir))
        {
            return Err(LsError::new("LS-6001", 403, "路径包含上级目录穿越")
                .hint("工具只能访问工作区或用户显式授权的目录"));
        }

        let joined = if candidate.is_absolute() {
            candidate
        } else {
            self.roots
                .first()
                .cloned()
                .unwrap_or_else(|| PathBuf::from("."))
                .join(candidate)
        };

        let canon = joined.canonicalize().unwrap_or(joined.clone());
        if self.roots.iter().any(|root| is_within(&canon, root)) {
            Ok(canon)
        } else {
            Err(LsError::new("LS-6001", 403, "路径越出围栏")
                .hint("把目标目录加入工作区或授权列表后再试"))
        }
    }
}

fn is_within(path: &Path, root: &Path) -> bool {
    let root = root.canonicalize().unwrap_or_else(|_| root.to_path_buf());
    path.starts_with(&root)
}
