use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::Json;
use ls_core::LsError;
use serde::Serialize;
use serde_json::json;

pub fn ok<T: Serialize>(data: T) -> Response {
    Json(json!({
        "ok": true,
        "data": data,
        "trace_id": ls_core::new_id("tr")
    }))
    .into_response()
}

pub fn created<T: Serialize>(data: T) -> Response {
    (
        StatusCode::CREATED,
        Json(json!({
            "ok": true,
            "data": data,
            "trace_id": ls_core::new_id("tr")
        })),
    )
        .into_response()
}

pub fn accepted<T: Serialize>(data: T) -> Response {
    (
        StatusCode::ACCEPTED,
        Json(json!({
            "ok": true,
            "data": data,
            "trace_id": ls_core::new_id("tr")
        })),
    )
        .into_response()
}

pub fn no_content() -> Response {
    StatusCode::NO_CONTENT.into_response()
}

pub fn fail(err: LsError) -> Response {
    let status = StatusCode::from_u16(err.http).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);
    (
        status,
        Json(json!({
            "ok": false,
            "error": err.body(),
            "trace_id": ls_core::new_id("tr")
        })),
    )
        .into_response()
}

pub fn openai_error(status: StatusCode, message: &str, code: &str) -> Response {
    (
        status,
        Json(json!({
            "error": {
                "message": message,
                "type": "invalid_request_error",
                "code": code
            }
        })),
    )
        .into_response()
}

pub fn page(items: Vec<serde_json::Value>) -> serde_json::Value {
    json!({
        "items": items,
        "next_cursor": null,
        "has_more": false,
        "total": items.len()
    })
}
