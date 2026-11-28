import { useEffect, useState } from "react";
import { Chat } from "../lib/schema";
import { getChats } from "../lib/api";
import Fuse from "fuse.js";

export function useChats(search: string) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getChats()
      .then(setChats)
      .catch((err) => console.error("Failed to load chats:", err))
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    search.trim() !== ""
      ? new Fuse(chats, {
          keys: ["displayName", "participants"],
          threshold: 0.3,
        })
          .search(search)
          .map((r) => r.item)
      : chats;

  return { chats: filtered, loading };
}
