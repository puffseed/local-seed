use local_seed_store::Store;

fn main() {
    let path = std::env::var("LOCAL_SEED_DB").unwrap_or_else(|_| "data/local-seed.db".into());
    Store::open(&path).expect("migrate failed");
    println!("migrated {path}");
}
