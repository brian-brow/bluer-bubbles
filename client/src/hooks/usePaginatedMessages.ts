import { useState, useEffect, useRef } from "react";
import { Message, mergeMessages, oldestId } from "../lib/messages.ts";

const PAGE_LEN = 30;

export function usePaginatedMessages(
  fetchPage: (beforeId: number | null) => Promise<Message[]>,
  key: string | null,
) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const inFlight = useRef(false);
  const generation = useRef(0);

  async function loadOlderPage() {
    if (inFlight.current || !hasMore) return;
    inFlight.current = true;

    setLoadingOlder(true);
    const gen = generation.current;

    fetchPage(oldestId(messages))
      .then((data) => {
        if (gen !== generation.current) return;
        setMessages((current) => mergeMessages(current, data));
        setHasMore(data.length === PAGE_LEN);
      })
      .catch((err) => console.error("Failed to load older page: ", err))
      .finally(() => {
        inFlight.current = false;
        setLoadingOlder(false);
      });
  }

  async function loadAll() {
    if (inFlight.current || !hasMore) return;
    inFlight.current = true;

    setLoadingOlder(true);
    let beforeId = oldestId(messages);
    const gen = generation.current;

    try {
      while (true) {
        const data = await fetchPage(beforeId);
        if (gen !== generation.current) break;
        setMessages((current) => mergeMessages(current, data));

        if (data.length < PAGE_LEN) {
          setHasMore(false);
          break;
        }

        beforeId = oldestId(data);
      }
    } catch (err) {
      console.error("Failed to load all: ", err);
    } finally {
      inFlight.current = false;
      setLoadingOlder(false);
    }
  }

  function refresh() {
    const gen = generation.current;

    fetchPage(null)
      .then((data) => {
        if (gen !== generation.current) return;
        setMessages((current) => mergeMessages(current, data));
      })
      .catch((err) => console.error("Failed to refresh:", err));
  }

  useEffect(() => {
    const gen = ++generation.current;
    setMessages([]);
    if (key === null) return;

    fetchPage(null).then((data) => {
      if (gen !== generation.current) return;
      setMessages(mergeMessages([], data));
      setHasMore(data.length === PAGE_LEN);
    }).catch((err) => console.error("Failed to load new key: ", err));
  }, [key]);

  return { messages, hasMore, loadingOlder, loadOlder: loadOlderPage, loadAll, refresh };
}
