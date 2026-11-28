import { Loader2, MessageCircle, Search, X } from "lucide-react";
import { useState } from "react";
import { useChats } from "../hooks/useChats";
import { Chat, Contacts } from "../lib/schema";
import { ChatRow } from "./ChatRow";
import { useEvents } from "../hooks/useEvents";

type SidebarProps = {
  selectedChatId: number | null;
  onSelect: (chat: Chat) => void;
  contacts: Contacts;
};

export function Sidebar({ selectedChatId, onSelect, contacts }: SidebarProps) {
  const [search, setSearch] = useState("");
  const { chats, loading, reload } = useChats(search, contacts);
  useEvents(() => reload());
  const hasSearch = search.trim() !== "";

  return (
    <aside className="flex w-80 shrink-0 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="px-5 pt-6 pb-3">
        <h1 className="text-app-screen-title font-semibold tracking-tight">
          Messages
        </h1>
      </div>

      <div className="px-4 pb-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            aria-label="Search conversations"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSearch("");
                e.currentTarget.blur();
              }
            }}
            placeholder="Search"
            className="h-9 w-full rounded-lg border border-border/70 bg-background/70 pr-8 pl-9 text-app-supporting text-foreground outline-none transition-[box-shadow,border-color] placeholder:text-muted-foreground focus-visible:border-ring/60 focus-visible:ring-2 focus-visible:ring-ring/30"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch("")}
              className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="h-px bg-sidebar-border" />

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-6 text-center">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
            <p className="text-app-supporting text-muted-foreground">
              Loading conversations
            </p>
          </div>
        ) : chats.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-secondary text-muted-foreground">
              <MessageCircle className="size-5" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-app-supporting font-medium">
                {hasSearch ? "No conversations found" : "No conversations yet"}
              </p>
              <p className="text-app-supporting text-muted-foreground">
                {hasSearch
                  ? "Try a different name or number."
                  : "Conversations will appear once the server has chat data."}
              </p>
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-1 p-2">
            {chats.map((chat) => (
              <ChatRow
                key={chat.id}
                chat={chat}
                selected={chat.id === selectedChatId}
                onSelect={onSelect}
                contacts={contacts}
              />
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
