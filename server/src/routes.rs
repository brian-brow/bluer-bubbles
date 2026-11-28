use axum::{Router, routing::get};

use crate::AppState;

pub mod chats;
pub mod contacts;
pub mod events;
pub mod health;

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/health", get(health::health))
        .route(
            "/chats/{id}/messages",
            get(chats::messages).post(chats::send_message),
        )
        .route("/chats", get(chats::chats))
        .route("/contacts", get(contacts::contacts))
        .route("/events", get(events::events))
        .with_state(state)
}
