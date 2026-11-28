import { useState } from "react";
import "./App.css";
import { Conversation } from "./components/Conversation";
import { Sidebar } from "./components/Sidebar";
import { Chat } from "./lib/schema";

function App() {
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);

  return (
    <main
      className="h-screen w-screen flex flex-row"
      style={{
        fontFamily: "SF Pro Text, system-ui, -apple-system, sans-serif",
        backgroundColor: "var(--background)",
      }}
    >
      <Sidebar
        selectedChatId={selectedChat?.id ?? null}
        onSelect={setSelectedChat}
      />
      {selectedChat ? (
        <Conversation key={selectedChat.id} chat={selectedChat} />
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div style={{ fontSize: "17px", color: "var(--text-muted)" }}>
            Select a conversation
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
