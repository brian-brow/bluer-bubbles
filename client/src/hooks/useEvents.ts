import { useEffect, useRef } from "react";
import { ChatsChanged } from "../lib/schema";

export function useEvents(onChange: (chatIds: number[] | null) => void) {
  const callback = useRef(onChange);
  callback.current = onChange;

  useEffect(() => {
    const source = new EventSource("/api/events");

    source.onmessage = (event) => {
      const result = ChatsChanged.safeParse(JSON.parse(event.data));
      if (result.success) {
        callback.current(result.data.chatIds);
      }
    };

    source.addEventListener("resync", () => {
      callback.current(null);
    });

    return () => source.close();
  }, []);
}
