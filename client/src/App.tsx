import { useState } from "react";
import "./App.css";
import { Conversation } from "./components/Conversation";
import { Sidebar } from "./components/Sidebar";
import { useContacts } from "./hooks/useContacts";
import { Chat } from "./lib/schema";

function App() {
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const { contacts } = useContacts();

  return (
    <main className="flex h-screen w-screen flex-row bg-background">
      <Sidebar
        selectedChatId={selectedChat?.id ?? null}
        onSelect={setSelectedChat}
        contacts={contacts}
      />
      {selectedChat ? (
        <Conversation
          key={selectedChat.id}
          chat={selectedChat}
          contacts={contacts}
        />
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
