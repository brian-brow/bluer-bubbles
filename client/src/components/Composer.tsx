import { ArrowUp } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "../lib/utils";

const MAX_HEIGHT_PX = 144;

const SEND_STYLES: Record<string, string> = {
  SMS: "bg-message-sms text-message-sms-foreground",
  SatelliteSMS: "bg-message-sms text-message-sms-foreground",
  RCS: "bg-message-rcs text-message-rcs-foreground",
};

type ComposerProps = {
  onSend: (text: string) => void;
  service: string | null;
};

export function Composer({ onSend, service }: ComposerProps) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const hasText = draft.trim() !== "";
  const isText = service === "SMS" || service === "SatelliteSMS";

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    const element = inputRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, MAX_HEIGHT_PX)}px`;
  }, [draft]);

  function submit() {
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    setDraft("");
  }

  return (
    <form
      className="shrink-0 px-4 pt-2 pb-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="mx-auto flex w-full max-w-3xl items-end gap-1 rounded-[1.6rem] border border-border/60 bg-muted/70 py-1.5 pr-1.5 pl-4 transition-[border-color,box-shadow] focus-within:border-ring/50 focus-within:ring-2 focus-within:ring-ring/20">
        <textarea
          ref={inputRef}
          rows={1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            } else if (e.key === "Escape") {
              e.currentTarget.blur();
            }
          }}
          placeholder={isText ? "Text Message" : "iMessage"}
          aria-label="Message"
          className="max-h-36 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-app-message text-foreground outline-none placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={!hasText}
          className={cn(
            "mb-0.5 flex size-8 shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform] active:scale-95",
            hasText
              ? (SEND_STYLES[service ?? ""] ??
                  "bg-message-imessage text-message-imessage-foreground")
              : "text-muted-foreground",
          )}
        >
          <ArrowUp className="size-4" strokeWidth={2.5} />
        </button>
      </div>
    </form>
  );
}
