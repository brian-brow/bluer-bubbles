import { useState } from "react";
import { useChats } from "../hooks/useChats";
import { Chat } from "../lib/schema";
import { ChatRow } from "./ChatRow";

type SidebarProps = {
  selectedChatId: number | null;
  onSelect: (chat: Chat) => void;
};

export function Sidebar({ selectedChatId, onSelect }: SidebarProps) {
  const [search, setSearch] = useState("");
  const { chats, loading } = useChats(search);

  return (
    <div
      className="w-[300px] shrink-0 overflow-hidden flex flex-col"
      style={{
        borderRight: "1px solid var(--outline-variant)",
        backgroundColor: "var(--surface-container)",
      }}
    >
      <div
        className="px-5 pt-6 pb-3 shrink-0"
        style={{
          fontFamily: "SF Pro Display, system-ui, -apple-system, sans-serif",
          fontSize: "22px",
          fontWeight: 600,
          letterSpacing: "-0.3px",
          color: "var(--text)",
        }}
      >
        Messages
      </div>
      <div
        className="flex items-center"
        style={{
          backgroundColor: "var(--surface-variant)",
          border: "1px solid var(--outline-variant)",
          borderRadius: "20px",
          minHeight: "40px",
          padding: "8px 16px",
          margin: "8px 8px",
        }}
      >
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search"
          className="flex-1 bg-transparent outline-none"
          style={{ fontSize: "15px", fontWeight: 400, color: "var(--text)" }}
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="shrink-0 transition-colors"
            style={{
              fontSize: "15px",
              fontWeight: 400,
              color: "var(--text-muted)",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text)")}
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = "var(--text-muted)")
            }
          >
            ×
          </button>
        )}
      </div>
      <ul className="flex-1 overflow-y-auto">
        {loading && (
          <li
            className="px-5 py-3"
            style={{ fontSize: "13px", color: "var(--text-muted)" }}
          >
            Loading…
          </li>
        )}
        {chats.map((chat) => (
          <ChatRow
            key={chat.id}
            chat={chat}
            selected={chat.id === selectedChatId}
            onSelect={onSelect}
          />
        ))}
      </ul>
    </div>
  );
}
