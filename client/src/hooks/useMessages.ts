import { useEffect, useRef, useState } from "react";
import { getMessages } from "../lib/api";
import { mergeMessages } from "../lib/messages";
import { Message } from "../lib/schema";

type Loaded = {
  messages: Message[];
  cursor: string | null;
};

const EMPTY: Loaded = { messages: [], cursor: null };

export function useMessages(chatId: number) {
  const [loaded, setLoaded] = useState<Loaded>(EMPTY);
  const [loading, setLoading] = useState(true);
  const currentChat = useRef(chatId);

  useEffect(() => {
    let ignore = false;
    currentChat.current = chatId;

    setLoaded(EMPTY);
    setLoading(true);
    getMessages(chatId)
      .then((page) => {
        if (ignore) return;
        setLoaded({
          messages: page.items.toReversed(),
          cursor: page.nextCursor,
        });
      })
      .catch((err) => console.error("Failed to load messages:", err))
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [chatId]);

  function loadOlder() {
    const requestedCursor = loaded.cursor;
    if (requestedCursor === null || loading) return;
    const requestedChat = chatId;
    setLoading(true);
    getMessages(chatId, requestedCursor)
      .then((page) => {
        if (currentChat.current !== requestedChat) return;
        setLoaded((current) => {
          if (current.cursor !== requestedCursor) return current;
          return {
            messages: [...page.items.toReversed(), ...current.messages],
            cursor: page.nextCursor,
          };
        });
      })
      .catch((err) => console.error("Failed to load messages:", err))
      .finally(() => {
        if (currentChat.current === requestedChat) setLoading(false);
      });
  }

  function refresh() {
    const requestedChat = chatId;
    getMessages(chatId)
      .then((page) => {
        if (currentChat.current !== requestedChat) return;
        setLoaded((current) => {
          const existing = new Set(current.messages.map((m) => m.id));
          const overlaps = page.items.some((m) => existing.has(m.id));
          if (overlaps) {
            return {
              messages: mergeMessages(current.messages, page.items),
              cursor: current.cursor,
            };
          }
          return { messages: page.items.toReversed(), cursor: page.nextCursor };
        });
      })
      .catch((err) => console.error("Failed to refresh messages:", err));
  }

  return {
    messages: loaded.messages,
    hasMore: loaded.cursor !== null,
    loading,
    loadOlder,
    refresh,
  };
}
