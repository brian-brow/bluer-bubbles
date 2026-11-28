import { Message, Reaction } from "../lib/schema";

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
};

function bodyText(message: Message): string | null {
  if (message.isUnsent) return null;
  const text = message.text?.split(ATTACHMENT_PLACEHOLDER).join("").trim();
  return text ? text : null;
}

export function MessageBubble({ message, showSender }: MessageBubbleProps) {
  const fromMe = message.isFromMe;
  const text = bodyText(message);

  return (
    <div className={`flex flex-col ${fromMe ? "items-end" : "items-start"}`}>
      {showSender && !fromMe && message.sender && (
        <div
          className="px-3 pb-0.5"
          style={{ fontSize: "11px", color: "var(--text-muted)" }}
        >
          {message.sender}
        </div>
      )}
      <div
        className="max-w-[60%] px-4 py-2"
        style={{
          backgroundColor: fromMe ? "var(--primary)" : "var(--surface-bright)",
          color: fromMe ? "var(--on-primary)" : "var(--text)",
          borderRadius: "18px",
          fontSize: "15px",
          fontWeight: 400,
          lineHeight: 1.35,
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
        }}
      >
        {message.isUnsent ? (
          <span style={{ fontStyle: "italic", opacity: 0.7 }}>
            Message unsent
          </span>
        ) : (
          <>
            {message.hasAttachments && (
              <div style={{ fontStyle: "italic", opacity: 0.7 }}>
                Attachment
              </div>
            )}
            {text}
          </>
        )}
      </div>
      {(message.reactions.length > 0 || message.isEdited || message.error) && (
        <div
          className="flex items-center gap-1 px-2 pt-0.5"
          style={{ fontSize: "12px", color: "var(--text-muted)" }}
        >
          {message.reactions.map((reaction, i) => (
            <span
              key={i}
              title={reaction.isFromMe ? "You" : (reaction.sender ?? undefined)}
            >
              {reaction.kind === "emoji" && reaction.emoji
                ? reaction.emoji
                : REACTION_GLYPHS[reaction.kind]}
            </span>
          ))}
          {message.isEdited && <span>Edited</span>}
          {message.error && (
            <span style={{ color: "var(--urgent)" }}>Not delivered</span>
          )}
        </div>
      )}
    </div>
  );
}
