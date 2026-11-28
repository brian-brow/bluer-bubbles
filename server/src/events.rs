use std::{path::PathBuf, time::Duration};

use tokio::sync::broadcast;

use crate::db;

pub async fn poll(db_path: PathBuf, tx: broadcast::Sender<Vec<i64>>, mut last_seen: i64) {
    let mut tick = tokio::time::interval(Duration::from_secs(1));
    loop {
        tick.tick().await;
        let conn = match db::open(&db_path) {
            Ok(conn) => conn,
            Err(e) => {
                eprintln!("poll: can't open db: {e:?}");
                continue;
            }
        };

        let max_row = match db::max_rowid(&conn) {
            Ok(max_row) => max_row,
            Err(e) => {
                eprintln!("poll: can't find max row: {e:?}");
                continue;
            }
        };

        if max_row <= last_seen {
            continue;
        }

        let chats = match db::changed_chats(&conn, last_seen) {
            Ok(chats) => chats,
            Err(e) => {
                eprintln!("poll: can't find changed chats: {e:?}");
                continue;
            }
        };

        let _ = tx.send(chats);
        last_seen = max_row;
    }
}
