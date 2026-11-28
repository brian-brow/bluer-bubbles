SELECT
    m.*,
    j.chat_id,
    (SELECT COUNT(*) FROM message_attachment_join a WHERE a.message_id = m.ROWID) AS num_attachments,
    (SELECT COUNT(*) FROM message r WHERE r.thread_originator_guid = m.guid) AS num_replies
FROM chat_message_join j
JOIN message m ON m.ROWID = j.message_id
WHERE j.chat_id = :chat_id
  AND (j.message_date, j.message_id) < (:before_date, :before_id)
  AND m.associated_message_type = 0
ORDER BY j.message_date DESC, j.message_id DESC
LIMIT :limit
