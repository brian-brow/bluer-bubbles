SELECT
    c.ROWID,
    NULLIF(c.display_name, '') AS display_name,
    MAX(j.message_date) AS last_date
FROM chat c
JOIN chat_message_join j ON j.chat_id = c.ROWID
GROUP BY c.ROWID
ORDER BY last_date DESC
LIMIT :limit
