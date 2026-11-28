import { Paperclip } from "lucide-react";
import { contactName } from "../lib/format";
import { Contacts, Message, Reaction } from "../lib/schema";
import { cn } from "../lib/utils";
import { Avatar } from "./Avatar";
import { LinkifiedText } from "./LinkifiedText";

const REACTION_GLYPHS: Record<Reaction["kind"], string> = {
  loved: "❤️",
  liked: "👍",
  disliked: "👎",
  laughed: "😂",
  emphasized: "‼️",
  questioned: "❓",
  emoji: "🙂",
  sticker: "🏷️",
};

const ATTACHMENT_PLACEHOLDER = "￼";

type MessageBubbleProps = {
  message: Message;
  contacts: Contacts;
  showSender: boolean;
  avatar: "show" | "space" | "none";
  timestamp: string | null;
};

const SMS_STYLE = "bg-message-sms text-message-sms-foreground";

const SENT_STYLES: Record<string, string> = {
  SMS: SMS_STYLE,
  SatelliteSMS: SMS_STYLE,
  RCS: "bg-message-rcs text-message-rcs-foreground",
};

function sentStyle(service: string | null): string {
  return (
    SENT_STYLES[service ?? ""] ??
    "bg-message-imessage text-message-imessage-foreground"
  );
}

type ReactionGroup = {
  glyph: string;
  count: number;
  mine: boolean;
  names: string[];
};

function groupReactions(
  reactions: Reaction[],
  contacts: Contacts,
): ReactionGroup[] {
  const groups = new Map<string, ReactionGroup>();

  for (const reaction of reactions) {
    const glyph =
      reaction.kind === "emoji" && reaction.emoji
        ? reaction.emoji
        : REACTION_GLYPHS[reaction.kind];
    const name = reaction.isFromMe
      ? "You"
      : reaction.sender
        ? contactName(contacts, reaction.sender)
        : "Someone";

    const group = groups.get(glyph) ?? {
      glyph,
      count: 0,
      mine: false,
      names: [],
    };
    group.count += 1;
    group.mine ||= reaction.isFromMe;
    group.names.push(name);
    groups.set(glyph, group);
  }

  return Array.from(groups.values());
}

function bodyText(message: Message): string | null {
  if (message.isUnsent) return null;
  const text = message.text?.split(ATTACHMENT_PLACEHOLDER).join("").trim();
  return text ? text : null;
}

export function MessageBubble({
  message,
  contacts,
  showSender,
  avatar,
  timestamp,
}: MessageBubbleProps) {
  const fromMe = message.isFromMe;
  const text = bodyText(message);
  const reactions = groupReactions(message.reactions, contacts);
  const senderName = message.sender
    ? contactName(contacts, message.sender)
    : null;

  return (
    <div
      className={cn(
        "flex w-full gap-2",
        fromMe ? "justify-end" : "justify-start",
      )}
    >
      {avatar !== "none" &&
        (avatar === "show" && senderName ? (
          <div className={cn(showSender && senderName && "pt-5")}>
            <Avatar title={senderName} size="sm" />
          </div>
        ) : (
          <div className="w-6 shrink-0" />
        ))}

      <div
        className={cn(
          "flex max-w-[72%] flex-col gap-1",
          fromMe ? "items-end" : "items-start",
        )}
      >
        {showSender && !fromMe && senderName && (
          <p className="px-3 text-app-meta font-medium tracking-[0.08em] text-muted-foreground uppercase">
            {senderName}
          </p>
        )}

        <div
          className={cn(
            "rounded-[1.4rem] px-4 py-2 text-app-message break-words whitespace-pre-wrap",
            fromMe
              ? sentStyle(message.service)
              : "bg-message-incoming text-message-incoming-foreground",
            message.isUnsent &&
              "bg-transparent text-muted-foreground ring-1 ring-border",
          )}
        >
          {message.isUnsent ? (
            <span className="italic">Message unsent</span>
          ) : (
            <>
              {message.hasAttachments && (
                <span className="flex items-center gap-1.5 italic opacity-75">
                  <Paperclip className="size-3.5" />
                  Attachment
                </span>
              )}
              {text && <LinkifiedText text={text} />}
            </>
          )}
        </div>

        {reactions.length > 0 && (
          <div
            className={cn(
              "-mt-2.5 flex flex-wrap gap-1 px-2",
              fromMe ? "justify-end" : "justify-start",
            )}
          >
            {reactions.map((group) => (
              <span
                key={group.glyph}
                title={group.names.join(", ")}
                className={cn(
                  "flex h-6 items-center gap-1 rounded-full border px-1.5 text-app-meta shadow-sm",
                  group.mine
                    ? "border-message-imessage/50 bg-message-imessage/15 text-foreground"
                    : "border-border/70 bg-background text-muted-foreground",
                )}
              >
                <span className="text-[0.8rem] leading-none">
                  {group.glyph}
                </span>
                {group.count > 1 && (
                  <span className="font-medium tabular-nums">
                    {group.count}
                  </span>
                )}
              </span>
            ))}
          </div>
        )}

        {(timestamp || message.isEdited || message.error) && (
          <div className="flex items-center gap-1.5 px-2 text-app-meta text-muted-foreground">
            {timestamp && <span>{timestamp}</span>}
            {message.isEdited && <span>· Edited</span>}
            {message.error && (
              <span className="font-medium text-destructive">
                · Not delivered
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
