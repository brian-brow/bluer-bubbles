import { Message } from "./schema";

export function compareMessages(a: Message, b: Message): number {
  return a.date - b.date || a.id - b.id;
}

export function mergeMessages(
  existing: Message[],
  incoming: Message[],
): Message[] {
  const messages = new Map(existing.map((message) => [message.id, message]));

  for (const message of incoming) {
    messages.set(message.id, message);
  }

  return Array.from(messages.values()).sort(compareMessages);
}
