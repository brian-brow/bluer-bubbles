use std::{collections::HashMap, path::Path};

use imessage_database::{
    error::table::TableError,
    message_types::variants::{Tapback, TapbackAction, Variant},
    rusqlite::{Connection, OptionalExtension, named_params},
    tables::{messages::Message as RawMessage, table::get_connection},
};

use crate::models::{self, ReactionKind};

pub struct Cursor {
    pub date: i64,
    pub id: i64,
}

impl Cursor {
    pub fn parse(s: &str) -> Option<Cursor> {
        let (date, id) = s.split_once(':')?;
        Some(Cursor {
            date: date.parse().ok()?,
            id: id.parse().ok()?,
        })
    }

    pub fn encode(&self) -> String {
        format!("{}:{}", self.date, self.id)
    }
}

pub struct ContactRow {
    pub first: Option<String>,
    pub last: Option<String>,
    #[allow(dead_code)]
    pub org: Option<String>,
    pub value: String,
    pub kind: String,
}

pub fn contact_rows(conn: &Connection) -> Result<Vec<ContactRow>, TableError> {
    let mut stmt = conn.prepare(include_str!("queries/contacts.sql"))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(ContactRow {
                first: row.get(0)?,
                last: row.get(1)?,
                org: row.get(2)?,
                value: row.get(3)?,
                kind: row.get(4)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    Ok(rows)
}

pub fn open(db_path: &Path) -> Result<Connection, TableError> {
    get_connection(db_path)
}

fn apple_ms(raw: i64) -> Option<i64> {
    (raw != 0).then(|| raw / 1_000_000 + 978_307_200_000)
}

fn to_model(
    raw: RawMessage,
    handles: &HashMap<i32, String>,
    errors: &HashMap<i32, bool>,
    reactions: &mut HashMap<String, Vec<models::Reaction>>,
) -> Result<models::Message, TableError> {
    let sender = if raw.is_from_me() {
        None
    } else {
        raw.handle_id.and_then(|id| handles.get(&id).cloned())
    };
    Ok(models::Message {
        id: raw.rowid.into(),
        date: apple_ms(raw.date).unwrap_or(0),
        is_from_me: raw.is_from_me(),
        has_attachments: raw.has_attachments(),
        is_edited: raw.is_edited(),
        is_unsent: raw.is_fully_unsent(),
        is_read: raw.is_read,
        error: errors.get(&raw.rowid).copied().unwrap_or(false),
        date_delivered: apple_ms(raw.date_delivered),
        date_read: apple_ms(raw.date_read),
        date_edited: apple_ms(raw.date_edited),
        reactions: reactions.remove(&raw.guid).unwrap_or_default(),
        sender,
        reply_to_guid: raw.thread_originator_guid,
        service: raw.service,
        text: raw.text,
        guid: raw.guid,
    })
}

pub fn max_rowid(conn: &Connection) -> Result<i64, TableError> {
    Ok(conn.query_row(include_str!("queries/max_rowid.sql"), [], |row| row.get(0))?)
}

pub fn changed_chats(conn: &Connection, after: i64) -> Result<Vec<i64>, TableError> {
    let mut stmt = conn.prepare(include_str!("queries/changed_chats.sql"))?;
    let changed_rows = stmt
        .query_map(
            named_params! {
                ":after": after,
            },
            |row| row.get(0),
        )?
        .collect::<Result<Vec<i64>, _>>()?;

    Ok(changed_rows)
}

pub fn chat_guid(conn: &Connection, chat_id: i64) -> Result<Option<String>, TableError> {
    Ok(conn
        .query_row(
            include_str!("queries/chat_guid.sql"),
            named_params! { ":chat_id": chat_id },
            |row| row.get(0),
        )
        .optional()?)
}

pub fn chats(conn: &Connection, limit: u32) -> Result<Vec<models::Chat>, TableError> {
    let mut stmt = conn.prepare(include_str!("queries/chats.sql"))?;
    let chat_rows = stmt
        .query_map(
            named_params! {
                ":limit": limit,
            },
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
        )?
        .collect::<Result<Vec<(i32, Option<String>, i64)>, _>>()?;

    let mut stmt = conn.prepare(include_str!("queries/chat_participants.sql"))?;
    let mut participants: HashMap<i32, Vec<String>> = HashMap::new();
    for row in stmt.query_map(named_params! { ":limit": limit }, |row| {
        Ok((row.get::<_, i32>(0)?, row.get::<_, String>(1)?))
    })? {
        let (chat_id, address) = row?;
        participants.entry(chat_id).or_default().push(address);
    }

    let mut stmt = conn.prepare(include_str!("queries/chat_last_messages.sql"))?;
    let mut previews: HashMap<i32, String> = HashMap::new();
    for row in RawMessage::rows(&mut stmt, named_params! { ":limit": limit })? {
        let raw = row?;
        if let (Some(chat_id), Some(text)) = (raw.chat_id, raw.text) {
            previews.insert(chat_id, text);
        }
    }

    let chats = chat_rows
        .into_iter()
        .map(|(id, display_name, last_date)| models::Chat {
            id: id.into(),
            display_name,
            participants: participants.remove(&id).unwrap_or_default(),
            last_message: previews.remove(&id),
            last_date: apple_ms(last_date),
        })
        .collect();

    Ok(chats)
}

pub fn reactions(
    conn: &Connection,
    chat_id: i64,
    oldest: i64,
    handles: &HashMap<i32, String>,
) -> Result<HashMap<String, Vec<models::Reaction>>, TableError> {
    let mut stmt = conn.prepare(include_str!("queries/reactions.sql"))?;
    let tapbacks = RawMessage::rows(
        &mut stmt,
        named_params! {
                ":chat_id": chat_id,
                ":since": oldest,
        },
    )?;

    let mut current: HashMap<
        (String, Option<String>, ReactionKind, Option<String>),
        models::Reaction,
    > = HashMap::new();

    for tapback in tapbacks {
        let raw = tapback?;

        let Some((_, target)) = raw.clean_associated_guid() else {
            continue;
        };
        let Variant::Tapback(_, action, kind) = raw.variant() else {
            continue;
        };

        let (kind, emoji) = match kind {
            Tapback::Loved => (ReactionKind::Loved, None),
            Tapback::Liked => (ReactionKind::Liked, None),
            Tapback::Disliked => (ReactionKind::Disliked, None),
            Tapback::Laughed => (ReactionKind::Laughed, None),
            Tapback::Emphasized => (ReactionKind::Emphasized, None),
            Tapback::Questioned => (ReactionKind::Questioned, None),
            Tapback::Emoji(e) => (ReactionKind::Emoji, e.map(String::from)),
            Tapback::Sticker => (ReactionKind::Sticker, None),
        };

        let sender = if raw.is_from_me() {
            None
        } else {
            raw.handle_id.and_then(|id| handles.get(&id).cloned())
        };
        let key = (
            target.to_string(),
            sender.clone(),
            kind.clone(),
            emoji.clone(),
        );

        match action {
            TapbackAction::Added => {
                current.insert(
                    key,
                    models::Reaction {
                        kind,
                        emoji,
                        sender,
                        is_from_me: raw.is_from_me(),
                        date: apple_ms(raw.date).unwrap_or(0),
                    },
                );
            }
            TapbackAction::Removed => {
                current.remove(&key);
            }
        }
    }

    let mut grouped: HashMap<String, Vec<models::Reaction>> = HashMap::new();
    for ((target, ..), reaction) in current {
        grouped.entry(target).or_default().push(reaction);
    }
    Ok(grouped)
}

pub fn messages(
    conn: &Connection,
    chat_id: i64,
    cursor: Option<Cursor>,
    limit: u32,
) -> Result<(Vec<models::Message>, Option<Cursor>), TableError> {
    let (before_date, before_id) = cursor.map_or((i64::MAX, i64::MAX), |c| (c.date, c.id));

    let mut stmt = conn.prepare(include_str!("queries/handles.sql"))?;
    let handles = stmt
        .query_map([], |row| Ok((row.get(0)?, row.get(1)?)))?
        .collect::<Result<HashMap<i32, String>, _>>()?;

    let mut stmt = conn.prepare(include_str!("queries/message_errors.sql"))?;
    let errors = stmt
        .query_map(
            named_params! {
                ":chat_id": chat_id,
                ":before_date": before_date,
                ":before_id": before_id,
                ":limit": limit,
            },
            |row| Ok((row.get(0)?, row.get(1)?)),
        )?
        .collect::<Result<HashMap<i32, bool>, _>>()?;

    let mut stmt = conn.prepare(include_str!("queries/messages.sql"))?;
    let rows = RawMessage::rows(
        &mut stmt,
        named_params! { ":chat_id": chat_id, ":before_date": before_date, ":before_id": before_id, ":limit": limit },
    )?;

    let raws = rows.collect::<Result<Vec<_>, _>>()?;

    let mut reactions = match raws.last() {
        Some(oldest) => reactions(conn, chat_id, oldest.date, &handles)?,
        None => HashMap::new(),
    };

    let next_cursor = if raws.len() == limit as usize {
        raws.last().map(|m| Cursor {
            date: m.date,
            id: m.rowid.into(),
        })
    } else {
        None
    };

    let messages = raws
        .into_iter()
        .map(|raw| to_model(raw, &handles, &errors, &mut reactions))
        .collect::<Result<Vec<_>, _>>()?;

    Ok((messages, next_cursor))
}
