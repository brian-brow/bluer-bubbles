INSERT INTO handle (ROWID, id, country, service, uncanonicalized_id) VALUES
    (1, '+15550100001', 'us', 'iMessage', '5550100001'),
    (2, '+15550100002', 'us', 'iMessage', '5550100002'),
    (3, '+15550100003', 'us', 'iMessage', '5550100003'),
    (4, '+15550100004', 'us', 'SMS', '5550100004'),
    (5, 'alex.kim@example.com', NULL, 'iMessage', NULL),
    (6, '72345', 'us', 'SMS', '72345');

INSERT INTO chat (ROWID, guid, style, chat_identifier, service_name, display_name, room_name) VALUES
    (1, 'iMessage;-;+15550100001', 45, '+15550100001', 'iMessage', '', NULL),
    (2, 'iMessage;+;chat200000000000000001', 43, 'chat200000000000000001', 'iMessage', 'Weekend Trip 🏕️', 'chat200000000000000001'),
    (3, 'iMessage;-;+15550100002', 45, '+15550100002', 'iMessage', '', NULL),
    (4, 'SMS;-;+15550100004', 45, '+15550100004', 'SMS', '', NULL),
    (5, 'iMessage;-;alex.kim@example.com', 45, 'alex.kim@example.com', 'iMessage', '', NULL),
    (6, 'SMS;-;72345', 45, '72345', 'SMS', '', NULL);

INSERT INTO chat_handle_join (chat_id, handle_id) VALUES
    (1, 1),
    (2, 1), (2, 2), (2, 3),
    (3, 2),
    (4, 4),
    (5, 5),
    (6, 6);

CREATE TEMP TABLE seed_message (
    id INTEGER PRIMARY KEY,
    chat_id INTEGER,
    handle_id INTEGER,
    is_from_me INTEGER,
    service TEXT,
    text TEXT,
    minutes_ago INTEGER,
    associated_message_guid TEXT,
    associated_message_type INTEGER DEFAULT 0
);

INSERT INTO seed_message (id, chat_id, handle_id, is_from_me, service, text, minutes_ago) VALUES
    (1,  1, 1, 0, 'iMessage', 'are we still on for dinner tonight?', 95),
    (2,  1, 1, 1, 'iMessage', 'yes! 7:30 at that ramen place?', 93),
    (3,  1, 1, 0, 'iMessage', 'perfect. I already put us on the waitlist', 92),
    (4,  1, 1, 0, 'iMessage', 'https://maps.example.com/ramen-house', 92),
    (5,  1, 1, 1, 'iMessage', 'you''re the best', 90),
    (6,  1, 1, 1, 'iMessage', 'running like 10 min late, traffic is wild', 12),
    (7,  1, 1, 0, 'iMessage', 'no worries, grabbing a table now', 9),

    (20, 2, 2, 0, 'iMessage', 'ok who''s bringing the tent', 340),
    (21, 2, 0, 1, 'iMessage', 'I have the big one, fits 4', 338),
    (22, 2, 3, 0, 'iMessage', 'I''ll handle snacks 🍫', 336),
    (23, 2, 3, 0, 'iMessage', 'and coffee. lots of coffee', 336),
    (24, 2, 1, 0, 'iMessage', 'leaving friday at 8am?', 330),
    (25, 2, 2, 0, 'iMessage', '8 is brutal but fine', 327),
    (26, 2, 0, 1, 'iMessage', 'I''ll drive, pick everyone up in that order', 45),
    (27, 2, 1, 0, 'iMessage', 'forecast says clear skies all weekend ☀️', 30),

    (40, 3, 2, 0, 'iMessage', 'did you finish the rust book yet', 1500),
    (41, 3, 2, 1, 'iMessage', 'halfway. the borrow checker and I are on speaking terms now', 1495),
    (42, 3, 2, 0, 'iMessage', 'lifetimes are next, good luck', 1490),

    (50, 4, 4, 0, 'SMS', 'Hi sweetie, call me when you get a chance', 2900),
    (51, 4, 4, 1, 'SMS', 'will do after work!', 2880),

    (60, 5, 5, 0, 'iMessage', 'sent you the slides for thursday', 5000),
    (61, 5, 5, 1, 'iMessage', 'got them, thanks Alex', 4990),

    (70, 6, 6, 0, 'SMS', 'Your package was delivered. Reply STOP to opt out.', 8000);

INSERT INTO seed_message (id, chat_id, handle_id, is_from_me, service, text, minutes_ago, associated_message_guid, associated_message_type) VALUES
    (8,  1, 1, 0, 'iMessage', 'Loved “you''re the best”', 89, 'p:0/00000000-0000-0000-0000-000000000005', 2000),
    (28, 2, 2, 0, 'iMessage', 'Liked “I have the big one, fits 4”', 337, 'p:0/00000000-0000-0000-0000-000000000021', 2001),
    (29, 2, 1, 0, 'iMessage', 'Liked “I have the big one, fits 4”', 335, 'p:0/00000000-0000-0000-0000-000000000021', 2001),
    (30, 2, 0, 1, 'iMessage', 'Laughed at “and coffee. lots of coffee”', 334, 'p:0/00000000-0000-0000-0000-000000000023', 2003),
    (31, 2, 2, 0, 'iMessage', 'Loved “forecast says clear skies all weekend ☀️”', 28, 'p:0/00000000-0000-0000-0000-000000000027', 2000),
    (43, 3, 2, 0, 'iMessage', 'Laughed at “halfway. the borrow checker and I are on speaking terms now”', 1494, 'p:0/00000000-0000-0000-0000-000000000041', 2003);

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
    (CAST(strftime('%s', 'now', '-' || minutes_ago || ' minutes') AS INTEGER) - 978307200) * 1000000000,
    (CAST(strftime('%s', 'now', '-' || minutes_ago || ' minutes') AS INTEGER) - 978307200 + 60) * 1000000000,
    (CAST(strftime('%s', 'now', '-' || minutes_ago || ' minutes') AS INTEGER) - 978307200 + 1) * 1000000000,
    1, 1, is_from_me, 1, is_from_me,
    associated_message_guid,
    associated_message_type
FROM seed_message;

INSERT INTO chat_message_join (chat_id, message_id, message_date)
SELECT chat_id, id, (CAST(strftime('%s', 'now', '-' || minutes_ago || ' minutes') AS INTEGER) - 978307200) * 1000000000
FROM seed_message;
