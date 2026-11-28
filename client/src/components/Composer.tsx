import { useEffect, useRef, useState } from "react";

type ComposerProps = {
  onSend: (text: string) => void;
};

export function Composer({ onSend }: ComposerProps) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function submit() {
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    setDraft("");
  }

  return (
    <div
      className="shrink-0 px-4 py-3 flex items-end gap-2"
      style={{ borderTop: "1px solid var(--outline-variant)" }}
    >
      <div
        className="flex-1 flex items-center"
        style={{
          backgroundColor: "var(--surface-variant)",
          border: "1px solid var(--outline-variant)",
          borderRadius: "20px",
          minHeight: "40px",
          padding: "8px 16px",
        }}
      >
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          placeholder="iMessage"
          className="flex-1 bg-transparent outline-none"
          style={{ fontSize: "15px", fontWeight: 400, color: "var(--text)" }}
        />
      </div>
      <button
        disabled={!draft.trim()}
        onClick={submit}
        className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-[0.95] disabled:opacity-40"
        style={{ backgroundColor: "var(--primary)" }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--on-primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
      </button>
    </div>
  );
}
