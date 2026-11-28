import { Loader2, MessageCircle } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { useMessages } from "../hooks/useMessages";
import { sendMessage } from "../lib/api";
import { chatTitle, dayLabel, messageTime } from "../lib/format";
import { Chat, Contacts, Message } from "../lib/schema";
import { Avatar } from "./Avatar";
import { Composer } from "./Composer";
import { MessageBubble } from "./MessageBubble";
import { useEvents } from "../hooks/useEvents";

const GROUP_WINDOW_MS = 6 * 60 * 1000;

function sameDay(a: Message, b: Message): boolean {
  return new Date(a.date).toDateString() === new Date(b.date).toDateString();
}

function sameGroup(a: Message | undefined, b: Message | undefined): boolean {
  if (!a || !b) return false;
  return (
    a.isFromMe === b.isFromMe &&
    a.sender === b.sender &&
    sameDay(a, b) &&
    Math.abs(a.date - b.date) <= GROUP_WINDOW_MS
  );
}

type Day = {
  key: string;
  label: string;
  indexes: number[];
};

function groupByDay(messages: Message[]): Day[] {
  const days: Day[] = [];
  messages.forEach((message, i) => {
    const key = new Date(message.date).toDateString();
    const last = days[days.length - 1];
    if (last && last.key === key) {
      last.indexes.push(i);
    } else {
      days.push({ key, label: dayLabel(message.date), indexes: [i] });
    }
  });
  return days;
}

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
  const nearBottom = useRef(true);
  const isGroup = chat.participants.length > 1;
  const title = chatTitle(chat, contacts);
  const subtitle = isGroup
    ? `${chat.participants.length} people`
    : chat.participants[0] !== title
      ? chat.participants[0]
      : null;

  useEvents((ids) => {
    if (ids === null || ids.includes(chat.id)) refresh();
  });

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || messages.length === 0) return;

    if (heightBeforeOlder.current !== null) {
      element.scrollTop += element.scrollHeight - heightBeforeOlder.current;
      heightBeforeOlder.current = null;
    } else if (stickToBottom.current || nearBottom.current) {
      stickToBottom.current = false;
      element.scrollTop = element.scrollHeight;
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
    nearBottom.current =
      element.scrollHeight - element.scrollTop - element.clientHeight < 80;
    if (element.scrollTop > 40 || !hasMore || loading) return;
    heightBeforeOlder.current = element.scrollHeight;
    loadOlder();
  }

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-background">
      <header className="z-10 shrink-0 border-b border-border/70 bg-background/90 px-5 py-3 backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar title={title} size="lg" active />
          <div className="min-w-0">
            <h2 className="truncate text-app-header-title font-semibold tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="truncate pt-0.5 text-app-header-meta text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </header>

      <div
        ref={scrollRef}
        onScroll={(e) => onScroll(e.currentTarget)}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        <div className="mx-auto mt-auto flex w-full max-w-3xl flex-col px-6 py-6">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-4 text-app-supporting text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              {messages.length === 0
                ? "Loading messages"
                : "Loading older messages"}
            </div>
          )}
          {!loading && messages.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <div className="flex size-11 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                <MessageCircle className="size-5" />
              </div>
              <p className="text-app-supporting text-muted-foreground">
                No messages yet
              </p>
            </div>
          )}
          {groupByDay(messages).map((day) => (
            <div key={day.key} className="pt-6 first:pt-0">
              <div className="sticky top-3 z-10 flex justify-center pb-2">
                <span className="rounded-full border border-border/70 bg-background/90 px-2.5 py-0.5 text-app-day-divider font-medium tracking-[0.18em] text-muted-foreground uppercase shadow-sm backdrop-blur-sm">
                  {day.label}
                </span>
              </div>

              {day.indexes.map((i, position) => {
                const message = messages[i];
                const previous = messages[i - 1];
                const next = messages[i + 1];
                const startsGroup = !sameGroup(previous, message);
                const endsGroup = !sameGroup(message, next);
                const incomingInGroup = isGroup && !message.isFromMe;

                return (
                  <div
                    key={message.id}
                    className={startsGroup && position > 0 ? "mt-4" : "mt-0.5"}
                  >
                    <MessageBubble
                      message={message}
                      contacts={contacts}
                      showSender={incomingInGroup && startsGroup}
                      avatar={
                        incomingInGroup
                          ? startsGroup
                            ? "show"
                            : "space"
                          : "none"
                      }
                      timestamp={endsGroup ? messageTime(message.date) : null}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <Composer
        onSend={onSend}
        service={messages[messages.length - 1]?.service ?? null}
      />
    </section>
  );
}
