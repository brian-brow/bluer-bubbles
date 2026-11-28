INSERT INTO handle (ROWID, id, country, service, uncanonicalized_id) VALUES
    (1, '+15550000001', 'us', 'iMessage', '5550000001'),
    (2, 'sam@example.com', NULL, 'iMessage', NULL),
    (3, '+15550000003', 'us', 'SMS', '5550000003');

INSERT INTO chat (ROWID, guid, style, chat_identifier, service_name, display_name, room_name) VALUES
    (1, 'iMessage;-;+15550000001', 45, '+15550000001', 'iMessage', '', NULL),
    (2, 'iMessage;-;sam@example.com', 45, 'sam@example.com', 'iMessage', '', NULL),
    (3, 'iMessage;+;chat100000000000000001', 43, 'chat100000000000000001', 'iMessage', 'Weekend Plans', 'chat100000000000000001'),
    (4, 'SMS;-;+15550000003', 45, '+15550000003', 'SMS', '', NULL);

INSERT INTO chat_handle_join (chat_id, handle_id) VALUES
    (1, 1),
    (2, 2),
    (3, 1), (3, 2), (3, 3),
    (4, 3);

CREATE TEMP TABLE seed_message (
    id INTEGER PRIMARY KEY,
    chat_id INTEGER,
    handle_id INTEGER,
    is_from_me INTEGER,
    service TEXT,
    text TEXT,
    sent_at TEXT,
    associated_message_guid TEXT,
    associated_message_type INTEGER DEFAULT 0
);

INSERT INTO seed_message (id, chat_id, handle_id, is_from_me, service, text, sent_at) VALUES
    (1,  2, 2, 0, 'iMessage', 'did you finish the rust book', '2026-11-18 14:02:00'),
    (2,  2, 2, 1, 'iMessage', 'halfway, ownership chapter broke me', '2026-11-18 14:05:00'),
    (3,  2, 2, 0, 'iMessage', 'lifetimes are worse', '2026-11-18 14:06:30'),
    (4,  3, 3, 0, 'iMessage', 'who is driving saturday', '2026-11-21 09:15:00'),
    (5,  3, 0, 1, 'iMessage', 'I can', '2026-11-21 09:20:00'),
    (6,  3, 1, 0, 'iMessage', 'bringing snacks', '2026-11-21 09:22:00'),
    (7,  3, 2, 0, 'iMessage', 'leaving at 8?', '2026-11-21 09:30:00'),
    (8,  4, 3, 0, 'SMS', 'Your code is 482913', '2026-11-22 18:00:00'),
    (9,  4, 3, 0, 'SMS', 'Reply STOP to unsubscribe', '2026-11-22 18:00:05'),
    (10, 3, 0, 1, 'iMessage', NULL, '2026-11-21 09:31:00');

INSERT INTO seed_message (id, chat_id, handle_id, is_from_me, service, text, sent_at, associated_message_guid, associated_message_type) VALUES
    (11, 3, 1, 0, 'iMessage', 'Loved “leaving at 8?”', '2026-11-21 09:33:00', 'p:0/00000000-0000-0000-0000-000000000007', 2000);

WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 60)
INSERT INTO seed_message (id, chat_id, handle_id, is_from_me, service, text, sent_at)
SELECT
    100 + i,
    1,
    1,
    i % 2,
    'iMessage',
    'message ' || i,
    datetime('2026-11-24 10:00:00', '+' || (i * 3) || ' minutes')
FROM n;

INSERT INTO message (
    ROWID, guid, text, handle_id, service, account, date, date_read, date_delivered,
    is_delivered, is_finished, is_from_me, is_read, is_sent,
    associated_message_guid, associated_message_type
)
SELECT
    id,
    printf('00000000-0000-0000-0000-%012d', id),
    text,
    handle_id,
    service,
    CASE service WHEN 'SMS' THEN 'p:+15559999999' ELSE 'e:me@example.com' END,
    (CAST(strftime('%s', sent_at) AS INTEGER) - 978307200) * 1000000000,
    (CAST(strftime('%s', sent_at) AS INTEGER) - 978307200 + 60) * 1000000000,
    (CAST(strftime('%s', sent_at) AS INTEGER) - 978307200 + 1) * 1000000000,
    1, 1, is_from_me, 1, is_from_me,
    associated_message_guid,
    associated_message_type
FROM seed_message;

INSERT INTO chat_message_join (chat_id, message_id, message_date)
SELECT chat_id, id, (CAST(strftime('%s', sent_at) AS INTEGER) - 978307200) * 1000000000
FROM seed_message;

INSERT INTO attachment (ROWID, guid, original_guid, created_date, filename, uti, mime_type, transfer_state, is_outgoing, transfer_name, total_bytes)
VALUES (
    1, '00000000-0000-0000-0001-000000000001', '00000000-0000-0000-0001-000000000001',
    (CAST(strftime('%s', '2026-11-21 09:31:00') AS INTEGER) - 978307200),
    '~/Library/Messages/Attachments/00/00/seed/car.jpg',
    'public.jpeg', 'image/jpeg', 5, 1, 'car.jpg', 204800
);

INSERT INTO message_attachment_join (message_id, attachment_id) VALUES (10, 1);

UPDATE message SET text = char(65532) WHERE ROWID = 10;
