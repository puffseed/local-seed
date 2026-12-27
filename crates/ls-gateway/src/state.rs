use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::Instant;

use ls_store::Store;
use tokio::process::Child;
use tokio::sync::Mutex;

use crate::engine::EngineSlot;

pub struct PluginProc {
    pub child: Child,
    pub port: u16,
    pub token: String,
    pub dir: PathBuf,
}

pub struct AppState {
    pub token: String,
    pub started: Instant,
    pub store: Store,
    pub data_root: PathBuf,
    pub engines: Mutex<HashMap<String, EngineSlot>>,
    pub plugins: Mutex<HashMap<String, PluginProc>>,
    pub loaded_model: Mutex<Option<String>>,
}

impl AppState {
    pub fn new(token: String, store: Store, data_root: PathBuf) -> Self {
        Self {
            token,
            started: Instant::now(),
            store,
            data_root,
            engines: Mutex::new(HashMap::new()),
            plugins: Mutex::new(HashMap::new()),
            loaded_model: Mutex::new(None),
        }
    }

    pub fn uptime_ms(&self) -> u128 {
        self.started.elapsed().as_millis()
    }
}

pub type SharedState = Arc<AppState>;
