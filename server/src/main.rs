use std::{collections::HashMap, path::PathBuf, sync::Arc};

use imessage_database::util::dirs::{default_db_path, expand_home};

mod contacts;
mod db;
mod models;
mod routes;
mod send;

#[derive(Clone)]
pub struct AppState {
    pub db_path: PathBuf,
    pub contacts: Arc<HashMap<String, String>>,
}

#[tokio::main]
async fn main() {
    let db_path = std::env::var("CHAT_DB")
        .map(PathBuf::from)
        .unwrap_or_else(|_| default_db_path().unwrap());

    let contacts_dir = std::env::var("CONTACTS_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|_| {
            PathBuf::from(expand_home("~/Library/Application Support/AddressBook/Sources").as_ref())
        });

    let bind_addr = std::env::var("BIND_ADDR").unwrap_or_else(|_| "127.0.0.1:3000".to_string());
    println!("listening on {bind_addr}");

    let listener = tokio::net::TcpListener::bind(&bind_addr).await.unwrap();

    let contacts = contacts::load(&contacts_dir);

    axum::serve(
        listener,
        routes::router(AppState {
            db_path,
            contacts: Arc::new(contacts),
        }),
    )
    .await
    .unwrap();
}
