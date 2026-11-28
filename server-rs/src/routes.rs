use axum::{Router, routing::{get, post}};

use crate::AppState;

pub mod chats;
pub mod health;

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/health", get(health::health))
        .route("/chats/{id}/messages", get(chats::messages).post(chats::send_message))
        .route("/chats", get(chats::chats))
        .with_state(state)
}
