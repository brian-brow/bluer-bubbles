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
