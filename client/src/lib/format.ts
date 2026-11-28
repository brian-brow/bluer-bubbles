import { Chat } from "./schema";

export function chatTitle(chat: Chat): string {
  return chat.displayName ?? chat.participants.join(", ");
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
