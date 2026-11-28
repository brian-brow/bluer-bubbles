import { chatTitle, formatTime, initials } from "../lib/format";
import { Chat } from "../lib/schema";

type ChatRowProps = {
  chat: Chat;
  selected: boolean;
  onSelect: (chat: Chat) => void;
};

export function ChatRow({ chat, selected, onSelect }: ChatRowProps) {
  const title = chatTitle(chat);

  return (
    <li
      onClick={() => onSelect(chat)}
      className="flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-transform active:scale-[0.98]"
      style={{
        backgroundColor: selected ? "var(--surface-bright)" : "transparent",
      }}
      onMouseEnter={(e) => {
        if (!selected)
          e.currentTarget.style.backgroundColor = "var(--surface-variant)";
      }}
      onMouseLeave={(e) => {
        if (!selected) e.currentTarget.style.backgroundColor = "transparent";
      }}
    >
      <div
        className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center"
        style={{
          backgroundColor: "var(--secondary)",
          color: "var(--on-secondary)",
          fontSize: "15px",
          fontWeight: 600,
        }}
      >
        {initials(title)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <div
            className="truncate"
            style={{
              fontSize: "14px",
              fontWeight: 600,
              letterSpacing: "-0.2px",
              color: "var(--text)",
            }}
          >
            {title}
          </div>
          {chat.lastDate !== null && (
            <div
              className="shrink-0"
              style={{ fontSize: "12px", color: "var(--text-muted)" }}
            >
              {formatTime(chat.lastDate)}
            </div>
          )}
        </div>
        <div
          className="truncate"
          style={{
            fontSize: "13px",
            fontWeight: 400,
            color: "var(--text-muted)",
          }}
        >
          {chat.lastMessage}
        </div>
      </div>
    </li>
  );
}
