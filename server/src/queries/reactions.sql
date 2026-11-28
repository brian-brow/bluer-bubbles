SELECT
    m.*,
    j.chat_id,
    0 AS num_attachments,
    0 AS num_replies
FROM chat_message_join j
JOIN message m ON m.ROWID = j.message_id
WHERE j.chat_id = :chat_id
  AND j.message_date >= :since
  AND m.associated_message_type BETWEEN 2000 AND 3999
ORDER BY j.message_date ASC, j.message_id ASC
