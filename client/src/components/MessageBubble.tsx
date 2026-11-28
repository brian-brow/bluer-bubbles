import { Paperclip } from "lucide-react";
import { contactName } from "../lib/format";
import { Contacts, Message, Reaction } from "../lib/schema";
import { cn } from "../lib/utils";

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
  showSender: boolean;
  contacts: Contacts;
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

function bodyText(message: Message): string | null {
  if (message.isUnsent) return null;
  const text = message.text?.split(ATTACHMENT_PLACEHOLDER).join("").trim();
  return text ? text : null;
}

export function MessageBubble({
  message,
  showSender,
  contacts,
}: MessageBubbleProps) {
  const fromMe = message.isFromMe;
  const text = bodyText(message);

  return (
    <div className={cn("flex flex-col gap-1", fromMe ? "items-end" : "items-start")}>
      {showSender && !fromMe && message.sender && (
        <p className="px-3 text-app-meta font-medium tracking-[0.08em] text-muted-foreground uppercase">
          {contactName(contacts, message.sender)}
        </p>
      )}

      <div
        className={cn(
          "max-w-[72%] rounded-[1.4rem] px-4 py-2 text-app-message break-words whitespace-pre-wrap",
          fromMe
            ? sentStyle(message.service)
            : "bg-message-incoming text-message-incoming-foreground",
          message.isUnsent && "bg-transparent text-muted-foreground ring-1 ring-border",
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
            {text}
          </>
        )}
      </div>

      {(message.reactions.length > 0 || message.isEdited || message.error) && (
        <div className="flex items-center gap-1.5 px-2 text-app-meta text-muted-foreground">
          {message.reactions.map((reaction, i) => (
            <span
              key={i}
              title={
                reaction.isFromMe
                  ? "You"
                  : reaction.sender
                    ? contactName(contacts, reaction.sender)
                    : undefined
              }
            >
              {reaction.kind === "emoji" && reaction.emoji
                ? reaction.emoji
                : REACTION_GLYPHS[reaction.kind]}
            </span>
          ))}
          {message.isEdited && <span>Edited</span>}
          {message.error && (
            <span className="font-medium text-destructive">Not delivered</span>
          )}
        </div>
      )}
    </div>
  );
}
