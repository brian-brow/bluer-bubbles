use axum::{
    Json,
    extract::{Path, Query, State},
    http::StatusCode,
};

use crate::{
    AppState, db,
    models::{Chat, ChatsQuery, Message, MessagesQuery, Page, SendMessage},
    send,
};

pub async fn chats(
    State(state): State<AppState>,
    Query(q): Query<ChatsQuery>,
) -> Result<Json<Vec<Chat>>, StatusCode> {
    let limit = q.limit.unwrap_or(50).min(200);
    let result = tokio::task::spawn_blocking(move || {
        let conn = db::open(&state.db_path)?;
        db::chats(&conn, limit)
    })
    .await;

    match result {
        Ok(Ok(chats)) => Ok(Json(chats)),
        Ok(Err(e)) => {
            eprintln!("chats failed: {e:?}");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
        Err(e) => {
            eprintln!("chats task panicked: {e:?}");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

pub async fn messages(
    State(state): State<AppState>,
    Query(q): Query<MessagesQuery>,
    Path(chat_id): Path<i64>,
) -> Result<Json<Page<Message>>, StatusCode> {
    let cursor = match q.cursor.as_deref() {
        Some(s) => Some(db::Cursor::parse(s).ok_or(StatusCode::BAD_REQUEST)?),
        None => None,
    };
    let limit = q.limit.unwrap_or(50).min(200);

    let result = tokio::task::spawn_blocking(move || {
        let conn = db::open(&state.db_path)?;
        db::messages(&conn, chat_id, cursor, limit)
    })
    .await;

    match result {
        Ok(Ok((items, next))) => Ok(Json(Page {
            items,
            next_cursor: next.map(|c| c.encode()),
        })),
        Ok(Err(e)) => {
            eprintln!("messages failed: {e:?}");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
        Err(e) => {
            eprintln!("messages task panicked: {e:?}");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

pub async fn send_message(
    State(state): State<AppState>,
    Path(chat_id): Path<i64>,
    Json(body): Json<SendMessage>,
) -> Result<StatusCode, StatusCode> {
    if body.text.trim().is_empty() {
        return Err(StatusCode::BAD_REQUEST);
    }

    let result = tokio::task::spawn_blocking(move || {
        let conn = db::open(&state.db_path)?;
        db::chat_guid(&conn, chat_id)
    })
    .await;

    let guid = match result {
        Ok(Ok(Some(guid))) => guid,
        Ok(Ok(None)) => return Err(StatusCode::NOT_FOUND),
        Ok(Err(e)) => {
            eprintln!("chat lookup failed: {e:?}");
            return Err(StatusCode::INTERNAL_SERVER_ERROR);
        }
        Err(e) => {
            eprintln!("chat lookup task panicked: {e:?}");
            return Err(StatusCode::INTERNAL_SERVER_ERROR);
        }
    };

    match send::to_chat(&guid, &body.text).await {
        Ok(()) => Ok(StatusCode::ACCEPTED),
        Err(e) => {
            eprintln!("send failed: {e}");
            Err(StatusCode::BAD_GATEWAY)
        }
    }
}
