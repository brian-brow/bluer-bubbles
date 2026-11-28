import { z } from "zod";
import { Chat, Contacts, Message, Page } from "./schema";

const BASE = "/api";

async function get<T>(
  path: string,
  schema: z.ZodType<T>,
  params: Record<string, string | number | undefined> = {},
): Promise<T> {
  const urlParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) {
      continue;
    }
    urlParams.append(key, value.toString());
  }

  const url =
    urlParams.toString() === "" ? BASE + path : `${BASE + path}?${urlParams}`;

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`GET ${url} failed: ${res.status} ${res.statusText}`);
  }

  return schema.parse(await res.json());
}

export async function getContacts(): Promise<Contacts> {
  return get("/contacts", Contacts);
}

export async function getChats(limit?: number): Promise<Chat[]> {
  return get("/chats", Chat.array(), { limit });
}

export async function getMessages(
  chatId: number,
  cursor?: string,
  limit?: number,
): Promise<Page<Message>> {
  return get(`/chats/${chatId}/messages`, Page(Message), { cursor, limit });
}

export async function sendMessage(chatId: number, text: string): Promise<void> {
  const url = BASE + `/chats/${chatId}/messages`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    throw new Error(`POST ${url} failed: ${res.status} ${res.statusText}`);
  }
}
