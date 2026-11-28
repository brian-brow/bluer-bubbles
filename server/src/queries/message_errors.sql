SELECT m.ROWID, m.error
FROM chat_message_join j
JOIN message m ON m.ROWID = j.message_id
WHERE j.chat_id = :chat_id
  AND (j.message_date, j.message_id) < (:before_date, :before_id)
  AND m.associated_message_type = 0
ORDER BY j.message_date DESC, j.message_id DESC
LIMIT :limit
