use std::convert::Infallible;

use axum::{
    extract::State,
    response::{
        Sse,
        sse::{Event, KeepAlive},
    },
};
use tokio_stream::{Stream, StreamExt, wrappers::BroadcastStream};

use crate::{AppState, models::ChatsChanged};

pub async fn events(
    State(state): State<AppState>,
) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    let stream = BroadcastStream::new(state.tx.subscribe()).map(|msg| {
        Ok(match msg {
            Ok(chat_ids) => Event::default()
                .json_data(ChatsChanged { chat_ids })
                .unwrap_or_else(|_| Event::default().event("resync")),
            Err(_) => Event::default().event("resync"),
        })
    });

    Sse::new(stream).keep_alive(KeepAlive::default())
}
