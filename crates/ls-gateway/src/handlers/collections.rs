use std::path::PathBuf;

use axum::extract::{Path, State};
use axum::response::Response;
use axum::Json;
use ls_core::{now_rfc3339, LsError};
use ls_rag::{chunk_text, content_hash, parse_text_file};
use rusqlite::params;
use serde_json::{json, Value};

use crate::http::{created, fail, no_content, ok, page};
use crate::state::SharedState;

pub async fn list(State(st): State<SharedState>) -> Response {
    let result = st.store.with(|conn| {
        let mut stmt = conn
            .prepare("SELECT id, name, description, created_at FROM collections ORDER BY created_at DESC")
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map([], |row| {
                Ok(json!({
                    "collection_id": row.get::<_, String>(0)?,
                    "name": row.get::<_, String>(1)?,
                    "description": row.get::<_, Option<String>>(2)?,
                    "created_at": row.get::<_, Option<String>>(3)?
                }))
            })
            .map_err(|e| LsError::internal(e.to_string()))?;
        let mut items = Vec::new();
        for row in rows {
            items.push(row.map_err(|e| LsError::internal(e.to_string()))?);
        }
        Ok(items)
    });
    match result {
        Ok(items) => ok(page(items)),
        Err(e) => fail(e),
    }
}

pub async fn create(State(st): State<SharedState>, Json(body): Json<Value>) -> Response {
    let id = ls_core::new_id("col");
    let result = st.store.with(|conn| {
        conn.execute(
            "INSERT INTO collections(id, name, description, embedding_model, chunking_json, retrieval_json, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                id,
                body.get("name").and_then(Value::as_str).unwrap_or("未命名知识库"),
                body.get("description").and_then(Value::as_str),
                body.get("embedding_model").and_then(Value::as_str).unwrap_or("embed-default"),
                json!({ "size": 800, "overlap": 80 }).to_string(),
                json!({ "mode": "keyword", "top_k": 8 }).to_string(),
                now_rfc3339()
            ],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    match result {
        Ok(()) => created(json!({ "collection_id": id })),
        Err(e) => fail(e),
    }
}

pub async fn get(State(st): State<SharedState>, Path(collection_id): Path<String>) -> Response {
    match load_col(&st, &collection_id) {
        Ok(v) => ok(v),
        Err(e) => fail(e),
    }
}

pub async fn patch(
    State(st): State<SharedState>,
    Path(collection_id): Path<String>,
    Json(body): Json<Value>,
) -> Response {
    let _ = st.store.with(|conn| {
        conn.execute(
            "UPDATE collections SET name = COALESCE(?1, name), description = COALESCE(?2, description) WHERE id = ?3",
            params![
                body.get("name").and_then(Value::as_str),
                body.get("description").and_then(Value::as_str),
                collection_id
            ],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    get(State(st), Path(collection_id)).await
}

pub async fn delete(State(st): State<SharedState>, Path(collection_id): Path<String>) -> Response {
    let _ = st.store.with(|conn| {
        conn.execute("DELETE FROM chunks WHERE collection_id = ?1", params![collection_id])
            .map_err(|e| LsError::internal(e.to_string()))?;
        conn.execute("DELETE FROM documents WHERE collection_id = ?1", params![collection_id])
            .map_err(|e| LsError::internal(e.to_string()))?;
        conn.execute("DELETE FROM collections WHERE id = ?1", params![collection_id])
            .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    no_content()
}

pub async fn stats(State(st): State<SharedState>, Path(collection_id): Path<String>) -> Response {
    let result = st.store.with(|conn| {
        let docs: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM documents WHERE collection_id = ?1",
                params![collection_id],
                |r| r.get(0),
            )
            .unwrap_or(0);
        let chunks: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM chunks WHERE collection_id = ?1",
                params![collection_id],
                |r| r.get(0),
            )
            .unwrap_or(0);
        Ok(json!({ "documents": docs, "chunks": chunks, "backend": "keyword+fts5" }))
    });
    match result {
        Ok(v) => ok(v),
        Err(e) => fail(e),
    }
}

pub async fn documents(State(st): State<SharedState>, Path(collection_id): Path<String>) -> Response {
    let result = st.store.with(|conn| {
        let mut stmt = conn
            .prepare("SELECT id, name, path, status, content_hash FROM documents WHERE collection_id = ?1")
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map(params![collection_id], |row| {
                Ok(json!({
                    "doc_id": row.get::<_, String>(0)?,
                    "name": row.get::<_, Option<String>>(1)?,
                    "path": row.get::<_, Option<String>>(2)?,
                    "status": row.get::<_, Option<String>>(3)?,
                    "content_hash": row.get::<_, Option<String>>(4)?
                }))
            })
            .map_err(|e| LsError::internal(e.to_string()))?;
        let mut items = Vec::new();
        for row in rows {
            items.push(row.map_err(|e| LsError::internal(e.to_string()))?);
        }
        Ok(items)
    });
    match result {
        Ok(items) => ok(page(items)),
        Err(e) => fail(e),
    }
}

pub async fn ingest(
    State(st): State<SharedState>,
    Path(collection_id): Path<String>,
    Json(body): Json<Value>,
) -> Response {
    if load_col(&st, &collection_id).is_err() {
        return fail(LsError::new("LS-4001", 404, "知识库不存在"));
    }
    let paths = body
        .get("paths")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let mut imported = Vec::new();
    for item in paths {
        let Some(path) = item.as_str() else { continue };
        match ingest_one(&st, &collection_id, path) {
            Ok(doc) => imported.push(doc),
            Err(e) => return fail(e),
        }
    }
    created(json!({ "documents": imported }))
}

fn ingest_one(st: &SharedState, collection_id: &str, path: &str) -> Result<Value, LsError> {
    let pb = PathBuf::from(path);
    let text = parse_text_file(&pb)?;
    let hash = content_hash(text.as_bytes());
    let exists = st.store.with(|conn| {
        conn.query_row(
            "SELECT id FROM documents WHERE collection_id = ?1 AND content_hash = ?2",
            params![collection_id, hash],
            |r| r.get::<_, String>(0),
        )
        .map_err(|_| LsError::not_found("none"))
    });
    if exists.is_ok() {
        return Err(LsError::new("LS-4007", 409, "文档已存在（内容哈希重复）"));
    }
    let doc_id = ls_core::new_id("doc");
    let name = pb
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("document")
        .to_string();
    let chunks = chunk_text(&text, 800, 80);
    st.store.with(|conn| {
        conn.execute(
            "INSERT INTO documents(id, collection_id, name, path, size_bytes, content_hash, status, indexed_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'ready', ?7)",
            params![doc_id, collection_id, name, path, text.len() as i64, hash, now_rfc3339()],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        for (i, chunk) in chunks.iter().enumerate() {
            let chk = ls_core::new_id("chk");
            conn.execute(
                "INSERT INTO chunks(id, document_id, collection_id, seq, page, text, token_count)
                 VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6)",
                params![chk, doc_id, collection_id, i as i64, chunk, chunk.chars().count() as i64],
            )
            .map_err(|e| LsError::internal(e.to_string()))?;
            conn.execute(
                "INSERT INTO chunk_fts(text, chunk_id, collection_id) VALUES (?1, ?2, ?3)",
                params![chunk, chk, collection_id],
            )
            .map_err(|e| LsError::internal(e.to_string()))?;
        }
        Ok(())
    })?;
    Ok(json!({ "doc_id": doc_id, "name": name, "chunks": chunks.len() }))
}

pub async fn delete_doc(
    State(st): State<SharedState>,
    Path((collection_id, doc_id)): Path<(String, String)>,
) -> Response {
    let _ = st.store.with(|conn| {
        conn.execute("DELETE FROM chunks WHERE document_id = ?1", params![doc_id])
            .map_err(|e| LsError::internal(e.to_string()))?;
        conn.execute(
            "DELETE FROM documents WHERE id = ?1 AND collection_id = ?2",
            params![doc_id, collection_id],
        )
        .map_err(|e| LsError::internal(e.to_string()))?;
        Ok(())
    });
    no_content()
}

pub async fn search(
    State(st): State<SharedState>,
    Path(collection_id): Path<String>,
    Json(body): Json<Value>,
) -> Response {
    let query = body.get("query").and_then(Value::as_str).unwrap_or("").trim();
    if query.is_empty() {
        return fail(LsError::bad_request("query 不能为空"));
    }
    let top_k = body.get("top_k").and_then(Value::as_u64).unwrap_or(8) as i64;
    let like = format!("%{query}%");
    let result = st.store.with(|conn| {
        let mut stmt = conn
            .prepare(
                "SELECT c.id, c.document_id, d.name, c.page, c.text
                 FROM chunks c JOIN documents d ON d.id = c.document_id
                 WHERE c.collection_id = ?1 AND c.text LIKE ?2
                 LIMIT ?3",
            )
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map(params![collection_id, like, top_k], |row| {
                Ok(json!({
                    "chunk_id": row.get::<_, String>(0)?,
                    "doc_id": row.get::<_, String>(1)?,
                    "doc_name": row.get::<_, Option<String>>(2)?,
                    "page": row.get::<_, Option<i64>>(3)?,
                    "score": 1.0,
                    "text": row.get::<_, Option<String>>(4)?,
                    "snippet": row.get::<_, Option<String>>(4)?
                }))
            })
            .map_err(|e| LsError::internal(e.to_string()))?;
        let mut hits = Vec::new();
        for row in rows {
            hits.push(row.map_err(|e| LsError::internal(e.to_string()))?);
        }
        Ok(hits)
    });
    match result {
        Ok(hits) => ok(json!({ "hits": hits, "mode": "keyword" })),
        Err(e) => fail(e),
    }
}

pub async fn chat(
    State(st): State<SharedState>,
    Path(collection_id): Path<String>,
    Json(body): Json<Value>,
) -> Response {
    let query = body
        .get("query")
        .or_else(|| body.get("content"))
        .and_then(Value::as_str)
        .unwrap_or("");
    let search_resp = search(
        State(st.clone()),
        Path(collection_id),
        Json(json!({ "query": query, "top_k": 5 })),
    )
    .await;
    let _ = search_resp;
    fail(LsError::new("LS-2002", 409, "知识库问答需要已加载的对话模型")
        .hint("先加载模型，再通过会话接口提问；当前可先用 /search 验证检索"))
}

pub async fn export(State(st): State<SharedState>, Path(collection_id): Path<String>) -> Response {
    let docs = documents(State(st.clone()), Path(collection_id.clone())).await;
    let _ = docs;
    match st.store.with(|conn| {
        let mut stmt = conn
            .prepare("SELECT id, document_id, seq, page, text FROM chunks WHERE collection_id = ?1")
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map(params![collection_id], |row| {
                Ok(json!({
                    "chunk_id": row.get::<_, String>(0)?,
                    "doc_id": row.get::<_, String>(1)?,
                    "seq": row.get::<_, Option<i64>>(2)?,
                    "page": row.get::<_, Option<i64>>(3)?,
                    "text": row.get::<_, Option<String>>(4)?
                }))
            })
            .map_err(|e| LsError::internal(e.to_string()))?;
        let mut chunks = Vec::new();
        for row in rows {
            chunks.push(row.map_err(|e| LsError::internal(e.to_string()))?);
        }
        Ok(chunks)
    }) {
        Ok(chunks) => ok(json!({
            "collection_id": collection_id,
            "includes_vectors": false,
            "chunks": chunks,
            "hint": "导出不含向量；导入后可用原嵌入模型重建索引"
        })),
        Err(e) => fail(e),
    }
}

pub async fn parse_doc(Json(body): Json<Value>) -> Response {
    let Some(path) = body.get("path").and_then(Value::as_str) else {
        return fail(LsError::bad_request("缺少 path"));
    };
    match parse_text_file(std::path::Path::new(path)) {
        Ok(text) => ok(json!({ "text": text, "chars": text.chars().count() })),
        Err(e) => fail(e),
    }
}

pub async fn chunks(State(st): State<SharedState>, Path(doc_id): Path<String>) -> Response {
    let result = st.store.with(|conn| {
        let mut stmt = conn
            .prepare("SELECT id, seq, page, text FROM chunks WHERE document_id = ?1 ORDER BY seq ASC")
            .map_err(|e| LsError::internal(e.to_string()))?;
        let rows = stmt
            .query_map(params![doc_id], |row| {
                Ok(json!({
                    "chunk_id": row.get::<_, String>(0)?,
                    "seq": row.get::<_, Option<i64>>(1)?,
                    "page": row.get::<_, Option<i64>>(2)?,
                    "text": row.get::<_, Option<String>>(3)?
                }))
            })
            .map_err(|e| LsError::internal(e.to_string()))?;
        let mut items = Vec::new();
        for row in rows {
            items.push(row.map_err(|e| LsError::internal(e.to_string()))?);
        }
        Ok(items)
    });
    match result {
        Ok(items) => ok(page(items)),
        Err(e) => fail(e),
    }
}

fn load_col(st: &SharedState, id: &str) -> Result<Value, LsError> {
    st.store.with(|conn| {
        conn.query_row(
            "SELECT id, name, description, created_at FROM collections WHERE id = ?1",
            params![id],
            |row| {
                Ok(json!({
                    "collection_id": row.get::<_, String>(0)?,
                    "name": row.get::<_, String>(1)?,
                    "description": row.get::<_, Option<String>>(2)?,
                    "created_at": row.get::<_, Option<String>>(3)?
                }))
            },
        )
        .map_err(|_| LsError::new("LS-4001", 404, "知识库不存在"))
    })
}
