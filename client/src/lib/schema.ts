import { z } from "zod";

export const ChatsChanged = z.object({ chatIds: z.array(z.number()) });

export const Contacts = z.record(z.string(), z.string());

export type Contacts = z.infer<typeof Contacts>;

export const Reaction = z.object({
  kind: z.enum([
    "loved",
    "liked",
    "disliked",
    "laughed",
    "emphasized",
    "questioned",
    "emoji",
    "sticker",
  ]),
  emoji: z.string().nullable(),
  sender: z.string().nullable(),
  isFromMe: z.boolean(),
  date: z.number(),
});

export type Reaction = z.infer<typeof Reaction>;

export const Message = z.object({
  id: z.number(),
  guid: z.string(),
  text: z.string().nullable(),
  date: z.number(),
  isFromMe: z.boolean(),
  sender: z.string().nullable(),
  hasAttachments: z.boolean(),
  dateDelivered: z.number().nullable(),
  dateRead: z.number().nullable(),
  isRead: z.boolean(),
  error: z.boolean(),
  isEdited: z.boolean(),
  dateEdited: z.number().nullable(),
  isUnsent: z.boolean(),
  replyToGuid: z.string().nullable(),
  service: z.string().nullable(),
  reactions: z.array(Reaction),
});

export type Message = z.infer<typeof Message>;

export const Chat = z.object({
  id: z.number(),
  displayName: z.string().nullable(),
  participants: z.array(z.string()),
  lastMessage: z.string().nullable(),
  lastDate: z.number().nullable(),
});

export type Chat = z.infer<typeof Chat>;

export const Page = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    nextCursor: z.string().nullable(),
  });

export type Page<T> = {
  items: T[];
  nextCursor: string | null;
};
