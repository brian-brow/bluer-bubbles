import { chatTitle, formatTime, previewText } from "../lib/format";
import { Chat, Contacts } from "../lib/schema";
import { cn } from "../lib/utils";
import { Avatar } from "./Avatar";

type ChatRowProps = {
  chat: Chat;
  selected: boolean;
  onSelect: (chat: Chat) => void;
  contacts: Contacts;
};

export function ChatRow({ chat, selected, onSelect, contacts }: ChatRowProps) {
  const title = chatTitle(chat, contacts);

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(chat)}
        className={cn(
          "grid w-full grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-lg px-3 py-3 text-left transition-[background-color,box-shadow]",
          selected
            ? "bg-background shadow-sm ring-1 ring-border/70"
            : "hover:bg-background/60",
        )}
      >
        <Avatar title={title} active={selected} />

        <div className="grid min-w-0 gap-0.5">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2">
            <p className="truncate text-app-sidebar-title font-medium tracking-tight text-foreground">
              {title}
            </p>
            {chat.lastDate !== null && (
              <span className="shrink-0 text-app-meta text-muted-foreground">
                {formatTime(chat.lastDate)}
              </span>
            )}
          </div>

          <p
            className={cn(
              "line-clamp-2 break-words text-app-sidebar-preview",
              selected ? "text-foreground/80" : "text-muted-foreground",
            )}
          >
            {previewText(chat.lastMessage)}
          </p>
        </div>
      </button>
    </li>
  );
}
