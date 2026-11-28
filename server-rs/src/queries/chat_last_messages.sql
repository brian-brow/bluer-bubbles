WITH top AS (
    SELECT chat_id
    FROM chat_message_join
    GROUP BY chat_id
    ORDER BY MAX(message_date) DESC
    LIMIT :limit
),
last AS (
    SELECT
        t.chat_id,
        (
            SELECT j.message_id
            FROM chat_message_join j
            JOIN message m ON m.ROWID = j.message_id
            WHERE j.chat_id = t.chat_id
              AND m.associated_message_type = 0
            ORDER BY j.message_date DESC, j.message_id DESC
            LIMIT 1
        ) AS message_id
    FROM top t
)
SELECT
    m.*,
    l.chat_id,
    (SELECT COUNT(*) FROM message_attachment_join a WHERE a.message_id = m.ROWID) AS num_attachments,
    0 AS num_replies
FROM last l
JOIN message m ON m.ROWID = l.message_id
