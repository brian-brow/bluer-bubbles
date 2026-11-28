SELECT DISTINCT chat_id
FROM chat_message_join
WHERE message_id > :after
