import { useState, useEffect, useLayoutEffect, useRef } from "react";
import Fuse from "fuse.js";
import "./App.css";

import { readTextFile } from "@tauri-apps/plugin-fs";
import { BaseDirectory } from "@tauri-apps/api/path";
import { invoke } from "@tauri-apps/api/core";
import { Message, compareMessages } from "./lib/messages.ts";
import { usePaginatedMessages } from "./hooks/usePaginatedMessages.ts";

async function loadTheme() {
  try {
    const css = await readTextFile(
      ".config/bluer-bubbles/colors.css",
      {
        baseDir: BaseDirectory.Home,
      }
    );

    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
  } catch (e) {
    console.error(e);
  }
}

loadTheme()

function getInitials(firstName: string, lastName: string): string {
  const first = firstName?.trim()?.[0] ?? "";
  const last = lastName?.trim()?.[0] ?? "";
  const initials = (first + last).toUpperCase();
  return initials || "?";
}

function getDisplayName(msg: Message): string {
  const first = msg.first_name?.trim() ?? "";
  const last = msg.last_name?.trim() ?? "";
  const full = (first + " " + last).trim();
  if (full) return full;
  if (msg.organization?.trim()) return msg.organization.trim();
  return msg.identifier;
}

function listLatestMessages(beforeId: number | null) {
  return invoke<Message[]>("list_latest_messages", { beforeId, limit: 30});
}

function listMessages(identifier: string, beforeId: number | null) {
  return invoke<Message[]>("list_messages", { identifier, beforeId, limit: 30 });
}

function App() {
  const [selectedIdentifier, setSelectedIdentifier] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [searchText, setSearchText] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const contactsScrollRef = useRef<HTMLUListElement>(null);
  const conversationScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [selectedIdentifier]);

  const sidebar = usePaginatedMessages(listLatestMessages, "sidebar");
  const convo = usePaginatedMessages(
    (beforeId) => listMessages(selectedIdentifier!, beforeId),
    selectedIdentifier,
  );

  // Build the contact list: unique phone -> { firstName, lastName, latest, lastText }
  // sorted by latest message descending, most recently active first
  const contactMap = new Map<
    string,
    { firstName: string; lastName: string; displayName: string; latest: Message; lastText: string }
  >();
  for (const m of sidebar.messages) {
    const existing = contactMap.get(m.identifier);
    if (!existing || compareMessages(m, existing.latest) > 0) {
      contactMap.set(m.identifier, {
        firstName: m.first_name,
        lastName: m.last_name,
        displayName: getDisplayName(m),
        latest: m,
        lastText: m.text,
      });
    }
  }
  const contacts = Array.from(contactMap.entries()).sort(
    (a, b) => compareMessages(b[1].latest, a[1].latest)
  );

  const contactEntries = contacts.map(([identifier, info]) => ({
    identifier,
    ...info,
  }));

  const fuse = new Fuse(contactEntries, {
    keys: ["displayName"],
    threshold: 0.3,
  });

  const visibleContacts = searchText.trim()
    ? fuse.search(searchText).map((result) => [result.item.identifier, result.item] as const)
    : contacts;

  const scrollToBottomPending = useRef(false);
  const heightBeforeOlder = useRef<number | null>(null);

  useLayoutEffect(() => {
    const element = conversationScrollRef.current;
    if (!element || convo.messages.length === 0) return;

    if (scrollToBottomPending.current) {
      scrollToBottomPending.current = false;
      element.scrollTop = element.scrollHeight;
    } else if (heightBeforeOlder.current !== null) {
      element.scrollTop += element.scrollHeight - heightBeforeOlder.current;
      heightBeforeOlder.current = null;
    }
  }, [convo.messages]);

  function loadOlderMessages() {
    if (convo.loadingOlder || !convo.hasMore) return;
    heightBeforeOlder.current = conversationScrollRef.current?.scrollHeight ?? null;
    convo.loadOlder();
  }

  function selectContact(identifier: string) {
    if (identifier === selectedIdentifier) return;
    scrollToBottomPending.current = true;
    heightBeforeOlder.current = null;
    setSelectedIdentifier(identifier);
  }

  function sendMessage(message: string) {
    if (!selectedIdentifier) return;

    invoke("send", {
      identifier: selectedIdentifier,
      message: message
    })
      .then((data) => console.log("Send result:", data))
      .catch((err) => console.error("Failed to send contact message:", err))
  }

  // Poll the open conversation every 3s while a contact is selected
  useEffect(() => {
    if (!selectedIdentifier) return;
    const interval = setInterval(() => {
      convo.refresh();
    }, 3000);
    return () => clearInterval(interval);
  }, [selectedIdentifier]);

  // Poll the full message list every 5s to keep the sidebar (previews/ordering) fresh
  useEffect(() => {
    const interval = setInterval(() => {
      sidebar.refresh();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const selectedContact = selectedIdentifier ? contactMap.get(selectedIdentifier) : null;

  return (
    <main
      className="h-screen w-screen flex flex-row"
      style={{
        fontFamily: "SF Pro Text, system-ui, -apple-system, sans-serif",
        backgroundColor: "var(--background)",
      }}
    >
      <div
        className="w-[300px] shrink-0 overflow-hidden flex flex-col"
        style={{
          borderRight: "1px solid var(--outline-variant)",
          backgroundColor: "var(--surface-container)",
        }}
      >
        <div
          className="px-5 pt-6 pb-3 shrink-0"
          style={{
            fontFamily: "SF Pro Display, system-ui, -apple-system, sans-serif",
            fontSize: "22px",
            fontWeight: 600,
            letterSpacing: "-0.3px",
            color: "var(--text)",
          }}
        >
          Messages
        </div>
        <div
          className="flex items-center"
          style={{
            backgroundColor: "var(--surface-variant)",
            border: "1px solid var(--outline-variant)",
            borderRadius: "20px",
            minHeight: "40px",
            padding: "8px 16px",
            margin: "8px 8px",
          }}
        >
          <input
            ref={inputRef}
            type="text"
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              if (e.target.value.trim()) void sidebar.loadAll();
            }}
            placeholder="Search"
            className="flex-1 bg-transparent outline-none"
            style={{ fontSize: "15px", fontWeight: 400, color: "var(--text)" }}
          />
          {searchText && (
            <button
              onClick={() => setSearchText("")}
              className="shrink-0 transition-colors"
              style={{ fontSize: "15px", fontWeight: 400, color: "var(--text-muted)" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text)")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
            >
              ×
            </button>
          )}
        </div>
        <ul
          ref={contactsScrollRef}
          onScroll={(event) => {
            const element = event.currentTarget;
            if (element.scrollHeight - element.clientHeight - element.scrollTop <= 40) {
              sidebar.loadOlder();
            }
          }}
          className="flex-1 overflow-y-auto"
        >
          {sidebar.messages.length === 0 && (
            <li className="px-5 py-3" style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              Loading…
            </li>
          )}
          {sidebar.loadingOlder && (
            <li className="px-5 py-3" style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              Loading contacts…
            </li>
          )}
          {visibleContacts.map(([identifier, { firstName, lastName, displayName, lastText }]) => {
            const isSelected = selectedIdentifier === identifier;
            return (
              <li
                key={identifier}
                onClick={() => selectContact(identifier)}
                className="flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: isSelected ? "var(--surface-bright)" : "transparent",
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = "var(--surface-variant)";
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = "transparent";
                }}
              >
                <div
                  className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--secondary)",
                    color: "var(--on-secondary)",
                    fontSize: "15px",
                    fontWeight: 600,
                  }}
                >
                  {getInitials(firstName, lastName)}
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="truncate"
                    style={{ fontSize: "14px", fontWeight: 600, letterSpacing: "-0.2px", color: "var(--text)" }}
                  >
                    {displayName}
                  </div>
                  <div
                    className="truncate"
                    style={{ fontSize: "13px", fontWeight: 400, color: "var(--text-muted)" }}
                  >
                    {lastText}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex-1 flex flex-col" style={{ backgroundColor: "var(--background)" }}>
        {selectedContact ? (
          <>
            <div
              className="h-16 shrink-0 flex items-center justify-center"
              style={{ borderBottom: "1px solid var(--outline-variant)" }}
            >
              <div style={{ fontSize: "15px", fontWeight: 600, letterSpacing: "-0.2px", color: "var(--text)" }}>
                {selectedContact.displayName}
              </div>
            </div>

            <div
              ref={conversationScrollRef}
              onScroll={(event) => {
                if (event.currentTarget.scrollTop <= 40) {
                  loadOlderMessages();
                }
              }}
              className="flex-1 overflow-y-auto px-6 py-6 flex flex-col"
            >
              <div className="mt-auto flex flex-col gap-2">
                {convo.loadingOlder && (
                  <div className="text-center" style={{ color: "var(--text-muted)" }}>
                    Loading older messages…
                  </div>
                )}
                {convo.messages
                  .map((msg) => {
                    const fromMe = !!msg.is_from_me;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${fromMe ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className="max-w-[60%] px-4 py-2"
                          style={{
                            backgroundColor: fromMe ? "var(--primary)" : "var(--surface-bright)",
                            color: fromMe ? "var(--on-primary)" : "var(--text)",
                            borderRadius: "18px",
                            fontSize: "15px",
                            fontWeight: 400,
                            lineHeight: 1.35,
                          }}
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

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
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && draftText.trim()) {
                      sendMessage(draftText);
                      setDraftText("");
                    }
                  }}
                  placeholder="iMessage"
                  className="flex-1 bg-transparent outline-none"
                  style={{ fontSize: "15px", fontWeight: 400, color: "var(--text)" }}
                />
              </div>
              <button
                disabled={!draftText.trim()}
                onClick={() => {
                  sendMessage(draftText);
                  setDraftText("");
                }}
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
          </>
        ) : (
            <div className="flex-1 flex items-center justify-center">
              <div style={{ fontSize: "17px", fontWeight: 400, color: "var(--text-muted)" }}>
                Select a conversation
              </div>
            </div>
          )}
      </div>
    </main>
  );
}

export default App;
