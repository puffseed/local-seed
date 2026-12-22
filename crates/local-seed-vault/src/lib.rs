use local_seed_types::{mask_key, LocalSeedError, VAULT_UNAVAILABLE};
use std::collections::HashMap;
use std::sync::Mutex;
use zeroize::Zeroize;

const SERVICE: &str = "local-seed";

pub struct Vault {
    memory: Mutex<HashMap<String, String>>,
}

impl Default for Vault {
    fn default() -> Self {
        Self {
            memory: Mutex::new(HashMap::new()),
        }
    }
}

impl Vault {
    pub fn set(&self, provider_id: &str, key: &str) -> Result<String, LocalSeedError> {
        match keyring::Entry::new(SERVICE, provider_id) {
            Ok(entry) => {
                if entry.set_password(key).is_err() {
                    self.memory
                        .lock()
                        .map_err(|_| LocalSeedError::new(VAULT_UNAVAILABLE, "凭据库锁定失败", false))?
                        .insert(provider_id.to_string(), key.to_string());
                }
            }
            Err(_) => {
                self.memory
                    .lock()
                    .map_err(|_| LocalSeedError::new(VAULT_UNAVAILABLE, "凭据库锁定失败", false))?
                    .insert(provider_id.to_string(), key.to_string());
            }
        }
        Ok(mask_key(key))
    }

    pub fn get(&self, provider_id: &str) -> Result<Option<String>, LocalSeedError> {
        if let Ok(entry) = keyring::Entry::new(SERVICE, provider_id) {
            if let Ok(secret) = entry.get_password() {
                return Ok(Some(secret));
            }
        }
        let guard = self
            .memory
            .lock()
            .map_err(|_| LocalSeedError::new(VAULT_UNAVAILABLE, "凭据库锁定失败", false))?;
        Ok(guard.get(provider_id).cloned())
    }

    pub fn delete(&self, provider_id: &str) -> Result<(), LocalSeedError> {
        if let Ok(entry) = keyring::Entry::new(SERVICE, provider_id) {
            let _ = entry.delete_credential();
        }
        if let Ok(mut guard) = self.memory.lock() {
            if let Some(mut secret) = guard.remove(provider_id) {
                secret.zeroize();
            }
        }
        Ok(())
    }

    pub fn masked(&self, provider_id: &str) -> Result<Option<String>, LocalSeedError> {
        Ok(self.get(provider_id)?.map(|k| mask_key(&k)))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mask_hides_middle() {
        let masked = mask_key("sk-abcdefghijk");
        assert!(!masked.contains("abcdefgh"));
        assert!(masked.ends_with("hijk"));
    }
}
