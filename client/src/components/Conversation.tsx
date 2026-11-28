import { useLayoutEffect, useRef } from "react";
import { useMessages } from "../hooks/useMessages";
import { sendMessage } from "../lib/api";
import { chatTitle } from "../lib/format";
import { Chat, Contacts } from "../lib/schema";
import { Composer } from "./Composer";
import { MessageBubble } from "./MessageBubble";

type ConversationProps = {
  chat: Chat;
  contacts: Contacts;
};

export function Conversation({ chat, contacts }: ConversationProps) {
  const { messages, hasMore, loading, loadOlder, refresh } = useMessages(
    chat.id,
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const heightBeforeOlder = useRef<number | null>(null);
  const isGroup = chat.participants.length > 1;

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || messages.length === 0) return;

    if (stickToBottom.current) {
      stickToBottom.current = false;
      element.scrollTop = element.scrollHeight;
    } else if (heightBeforeOlder.current !== null) {
      element.scrollTop += element.scrollHeight - heightBeforeOlder.current;
      heightBeforeOlder.current = null;
    }
  }, [messages]);

  function onSend(text: string) {
    sendMessage(chat.id, text)
      .then(() => {
        stickToBottom.current = true;
        refresh();
        setTimeout(refresh, 1500);
      })
      .catch((err) => console.error("Failed to send:", err));
  }

  function onScroll(element: HTMLDivElement) {
    if (element.scrollTop > 40 || !hasMore || loading) return;
    heightBeforeOlder.current = element.scrollHeight;
    loadOlder();
  }

  return (
    <div
      className="flex-1 flex flex-col min-w-0"
      style={{ backgroundColor: "var(--background)" }}
    >
      <div
        className="h-16 shrink-0 flex items-center justify-center"
        style={{ borderBottom: "1px solid var(--outline-variant)" }}
      >
        <div
          style={{
            fontSize: "15px",
            fontWeight: 600,
            letterSpacing: "-0.2px",
            color: "var(--text)",
          }}
        >
          {chatTitle(chat, contacts)}
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={(e) => onScroll(e.currentTarget)}
        className="flex-1 overflow-y-auto px-6 py-6 flex flex-col"
      >
        <div className="mt-auto flex flex-col gap-2">
          {loading && (
            <div className="text-center" style={{ color: "var(--text-muted)" }}>
              Loading…
            </div>
          )}
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              showSender={isGroup}
              contacts={contacts}
            />
          ))}
        </div>
      </div>

      <Composer onSend={onSend} />
    </div>
  );
}
