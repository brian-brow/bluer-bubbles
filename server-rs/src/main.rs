use std::path::PathBuf;

use imessage_database::util::dirs::default_db_path;

mod db;
mod models;
mod routes;
mod send;

#[derive(Clone)]
pub struct AppState {
    pub db_path: PathBuf,
}

#[tokio::main]
async fn main() {
    let db_path = std::env::var("CHAT_DB")
        .map(PathBuf::from)
        .unwrap_or_else(|_| default_db_path().unwrap());

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    axum::serve(listener, routes::router(AppState { db_path }))
        .await
        .unwrap();
}
