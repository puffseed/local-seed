use std::path::PathBuf;

/// Windows `%APPDATA%\LocalSeed`
/// macOS `~/Library/Application Support/LocalSeed`
/// Linux `~/.local/share/LocalSeed`
pub fn data_root() -> PathBuf {
    dirs::data_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("LocalSeed")
}

pub fn runtime_json_path() -> PathBuf {
    data_root().join("runtime.json")
}

pub fn ensure_data_dirs() -> std::io::Result<PathBuf> {
    let root = data_root();
    for dir in [
        "models",
        "collections",
        "db",
        "logs",
        "plugins",
        "workspaces",
        "cache",
        "run",
        "runtime/cpu",
        "packages",
        "files",
        "recycle",
    ] {
        std::fs::create_dir_all(root.join(dir))?;
    }
    Ok(root)
}
