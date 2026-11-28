import { useEffect, useState } from "react";
import { chatTitle } from "../lib/format";
import { Chat, Contacts } from "../lib/schema";
import { getChats } from "../lib/api";
import Fuse from "fuse.js";

export function useChats(search: string, contacts: Contacts) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);

  function reload() {
    getChats()
      .then(setChats)
      .catch((err) => console.error("Failed to load chats:", err))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    reload();
  }, []);

  const filtered =
    search.trim() !== ""
      ? new Fuse(
          chats.map((chat) => ({ chat, title: chatTitle(chat, contacts) })),
          { keys: ["title", "chat.participants"], threshold: 0.3 },
        )
          .search(search)
          .map((r) => r.item.chat)
      : chats;

  return { chats: filtered, loading, reload };
}
