# chat.db

How Apple's Messages database stores conversations, as observed on macOS 15.7.7 (2026-11-15). The full table definitions are in [schema/chat-db.sql](../schema/chat-db.sql); refresh them with `mise run mac:schema`.

The database lives at `~/Library/Messages/chat.db`. Open it read-only. Reading it requires Full Disk Access for the process doing the reading: the server binary, the terminal, or `sshd` when queried over SSH.

## Tables that matter

| Table | Holds |
| --- | --- |
| `chat` | One row per conversation. |
| `message` | One row per message, tapback, sticker, or system event. |
| `handle` | One row per address and service: a phone number, email, or short code. |
| `chat_message_join` | Which conversation a message belongs to, plus a copy of the message date. |
| `chat_handle_join` | Which handles take part in a conversation. Does not include you. |
| `attachment`, `message_attachment_join` | Files attached to messages. |

## Conversations

`chat.guid` has the form `<service>;<kind>;<id>`:

- `iMessage;-;+15551234567`, `SMS;-;12345`: one-to-one, with a phone number, email, or short code as the id.
- `iMessage;+;chat123456789`, `SMS;+;chat…`: group, with an opaque chat id.

The guid is the value AppleScript's `chat id` expects when sending.

`chat.style` agrees with the kind in every observed row: `45` is one-to-one, `43` is group.

`chat.display_name` is set only on groups someone named. Unnamed groups have no name, so the client builds one from participant names. Names can contain emoji and heavy combining-character Unicode.

`chat.service_name` is one of `iMessage`, `SMS`, or `RCS`. The same person can have a separate conversation per service.

`chat.is_filtered = 1` marks conversations Messages files under unknown senders: short codes, spam, and numbers not in Contacts. Most of the newest conversations observed were filtered. Some filtered guids and `chat_identifier` values end in `(filtered)`. Hide these by default.

Other columns worth using later: `is_archived`, `last_read_message_timestamp` for unread counts.

## Messages

### Sender

`message.handle_id` is not the sender. In one-to-one chats, your own messages carry the other person's handle. The rule:

- `is_from_me = 1`: the sender is you, whatever `handle_id` says.
- `is_from_me = 0`: the sender is the `handle` row with `ROWID = handle_id`.

`message.destination_caller_id` is your own address, the phone number or email you sent or received on. It is not the other party.

### Text

`message.text` is empty for about 93% of messages, in both directions. Their text exists only in `message.attributedBody`, an `NSAttributedString` archived in Apple's typedstream format. Decoding `attributedBody` is the main way to read message text, not a fallback.

About 1,400 incoming messages have neither, most likely attachments with no caption.

`U+FFFC` (object replacement character) in the text marks where an attachment sits.

### Message types

`message.associated_message_type`:

| Value | Meaning |
| --- | --- |
| `0` | Normal message. |
| `2000`–`2005` | Tapback added: love, like, dislike, laugh, emphasize, question. |
| `2006` | Custom emoji tapback. |
| `3000`–`3006` | Tapback removed, matching `2000`–`2006`. |
| `1000` | Sticker placed on a message. |
| `2`, `3` | Unknown. Over 6,000 rows; check `balloon_bundle_id` before handling. |

Tapbacks point to their target through `associated_message_guid`, which prefixes the target's `guid` with a part marker such as `p:0/`. Strip everything up to the last `/` to match `message.guid`.

Tapbacks from SMS and Android arrive as ordinary text instead, such as `Liked "…"`.

`message.item_type != 0` marks system events: group renames, members joining or leaving.

### Membership in conversations

A message's conversation comes from `chat_message_join`, not from `message`.

- 6 messages belong to more than one chat. Queries that fetch by `chat_id` show them in each, which is fine.
- 958 messages belong to no chat. None are in recently deleted; 705 are system events and 24 are tapbacks. The rest are unexplained. A conversation-based view does not show them, and nothing visible is lost.

## Pagination

`chat_message_join` stores `message_date` alongside `chat_id` and `message_id`, and Apple indexes exactly `(chat_id, message_date, message_id)`. Paging a conversation by `(date, id)` runs entirely on that index:

```sql
SELECT message_id FROM chat_message_join
WHERE chat_id = ?
  AND (message_date, message_id) < (?, ?)
ORDER BY message_date DESC, message_id DESC
LIMIT ?
```

Join `message` only for the rows returned.

## Handles

`handle` is unique on `(id, service)`, so one phone number can have an `iMessage` row and an `SMS` row.

`handle.person_centric_id` is filled in for most iMessage handles, and one person's SMS and iMessage handles can share a value. It is empty on many SMS handles, and some values are just `tel:+1…`. Useful as a hint for merging a person's conversations, not as a key.

## Dates

`message.date` and `chat_message_join.message_date` count nanoseconds since 2001-01-01 UTC, Apple's reference date. Add 978307200 seconds to convert to a Unix timestamp.
