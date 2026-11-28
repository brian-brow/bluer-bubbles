use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize)]
pub struct ChatsQuery {
    pub limit: Option<u32>,
}

#[derive(Debug, Deserialize)]
pub struct MessagesQuery {
    pub cursor: Option<String>,
    pub limit: Option<u32>,
}

#[derive(Debug, Deserialize)]
pub struct SendMessage {
    pub text: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatsChanged {
    pub chat_ids: Vec<i64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Page<T> {
    pub items: Vec<T>,
    pub next_cursor: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Chat {
    pub id: i64,
    pub display_name: Option<String>,
    pub participants: Vec<String>,
    pub last_message: Option<String>,
    pub last_date: Option<i64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Message {
    pub id: i64,
    pub guid: String,
    pub text: Option<String>,
    pub date: i64,
    pub is_from_me: bool,
    pub sender: Option<String>,
    pub has_attachments: bool,
    pub date_delivered: Option<i64>,
    pub date_read: Option<i64>,
    pub is_read: bool,
    pub error: bool,
    pub is_edited: bool,
    pub date_edited: Option<i64>,
    pub is_unsent: bool,
    pub reply_to_guid: Option<String>,
    pub service: Option<String>,
    pub reactions: Vec<Reaction>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Reaction {
    pub kind: ReactionKind,
    pub emoji: Option<String>,
    pub sender: Option<String>,
    pub is_from_me: bool,
    pub date: i64,
}

#[derive(Debug, Serialize, Clone, PartialEq, Eq, Hash)]
#[serde(rename_all = "camelCase")]
pub enum ReactionKind {
    Loved,
    Liked,
    Disliked,
    Laughed,
    Emphasized,
    Questioned,
    Emoji,
    Sticker,
}
