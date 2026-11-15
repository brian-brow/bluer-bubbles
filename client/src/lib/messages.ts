export interface Message {
  id: number;
  guid: string;
  identifier: string;
  service: string;
  text: string;
  date: number;
  is_from_me: number;
  is_system_message: number;
  group_title: string;
  has_attachments: number;
  first_name: string;
  last_name: string;
  organization: string;
}

export function compareMessages(a: Message, b: Message): number {
  return a.date - b.date || a.id - b.id;
}

export function mergeMessages(existing: Message[], incoming: Message[]): Message[] {
  const messages = new Map(existing.map((message) => [message.id, message]));

  for (const message of incoming) {
    messages.set(message.id, message);
  }

  return Array.from(messages.values()).sort(compareMessages);
}

export function oldestId(messages: Message[]): number | null {
  if (messages.length === 0) return null;
  return messages.reduce((oldest, message) =>
    compareMessages(message, oldest) < 0 ? message : oldest,
  ).id;
}
