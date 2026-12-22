use local_seed_inference::OllamaEngine;
use local_seed_provider::OfflineGuard;
use local_seed_store::Store;
use local_seed_vault::Vault;
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};

pub struct AppState {
    pub store: Arc<Store>,
    pub vault: Arc<Vault>,
    pub ollama: OllamaEngine,
    pub offline: OfflineGuard,
    pub abort_flags: Mutex<HashMap<String, Arc<AtomicBool>>>,
    stream_seq: AtomicU64,
}

impl AppState {
    pub fn new(db_path: std::path::PathBuf) -> Result<Self, local_seed_types::LocalSeedError> {
        let store = Store::open(db_path)?;
        store.ensure_mock_provider()?;
        Ok(Self {
            store: Arc::new(store),
            vault: Arc::new(Vault::default()),
            ollama: OllamaEngine::new("http://127.0.0.1:11434"),
            offline: OfflineGuard::new(),
            abort_flags: Mutex::new(HashMap::new()),
            stream_seq: AtomicU64::new(1),
        })
    }

    pub fn next_stream_id(&self) -> String {
        format!("stm_{}", self.stream_seq.fetch_add(1, Ordering::SeqCst))
    }
}
