WITH top AS (
    SELECT chat_id
    FROM chat_message_join
    GROUP BY chat_id
    ORDER BY MAX(message_date) DESC
    LIMIT :limit
)
SELECT chj.chat_id, h.id
FROM top t
JOIN chat_handle_join chj ON chj.chat_id = t.chat_id
JOIN handle h ON h.ROWID = chj.handle_id
ORDER BY chj.chat_id, h.id
