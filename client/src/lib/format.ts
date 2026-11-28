import { Chat, Contacts } from "./schema";

export function contactName(contacts: Contacts, address: string): string {
  return contacts[address] ?? address;
}

export function chatTitle(chat: Chat, contacts: Contacts): string {
  return (
    chat.displayName ??
    chat.participants.map((p) => contactName(contacts, p)).join(", ")
  );
}

export function initials(title: string): string {
  return /^\p{L}/u.test(title)
    ? title
        .split(/\s+/)
        .slice(0, 2)
        .map((c) => c[0])
        .join("")
        .toUpperCase()
    : "?";
}

export function formatTime(ms: number): string {
  const date = new Date(ms);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : date.toLocaleDateString();
}

const ATTACHMENT_PLACEHOLDER = "\uFFFC";

export function previewText(text: string | null): string {
  const cleaned = text?.split(ATTACHMENT_PLACEHOLDER).join("").trim();
  if (cleaned) return cleaned;
  return text?.includes(ATTACHMENT_PLACEHOLDER) ? "Attachment" : "";
}

export function messageTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function dayLabel(ms: number): string {
  const date = new Date(ms);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  const daysAgo = (today.getTime() - date.getTime()) / 86_400_000;
  if (daysAgo < 7) return date.toLocaleDateString([], { weekday: "long" });

  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}
