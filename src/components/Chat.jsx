import { useState, useEffect, useRef } from "react";
import { db, auth } from "../firebase";
import {
  collection, addDoc, onSnapshot,
  orderBy, query, serverTimestamp
} from "firebase/firestore";
import "./Chat.css"

export default function Chat({ lobbyCode, me, phase }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [channel, setChannel] = useState("public");
  const bottomRef = useRef(null);

  const isMafia = me?.role === "mafia";
  const isDead = !me?.isAlive;
  const canUseMafiaChat = isMafia && phase === "night";

  useEffect(() => {
    const q = query(
      collection(db, "lobbies", lobbyCode, "messages"),
      orderBy("timestamp")
    );
    const unsub = onSnapshot(q, snap => {
      const all = snap.docs.map(d => d.data());
      // Filter by what this player can see
      const visible = all.filter(m =>
        m.channel === "public" ||
        (m.channel === "mafia" && isMafia)
      );
      setMessages(visible);
    });
    return unsub;
  }, [lobbyCode, isMafia]);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage() {
    if (!text.trim() || isDead) return;
    await addDoc(collection(db, "lobbies", lobbyCode, "messages"), {
      text: text.trim(),
      senderId: me.id,
      senderName: me.displayName,
      channel,
      timestamp: serverTimestamp()
    });
    setText("");
  }

  return (
    <div className="chat-div">

      {/* Channel tabs — only show mafia tab to mafia at night */}
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <button
          onClick={() => setChannel("public")} className={`chat-tab ${channel === "public" ? "chat-tab--active" : ""}`}
        >
          Town
        </button>
        {canUseMafiaChat && (
          <button
            onClick={() => setChannel("mafia")}
            className={`chat-tab ${channel === "mafia" ? "chat-tab--active-mafia" : ""}`}
          >
            MAFIA
          </button>
        )}
      </div>

      {/* Message list */}
      <div className="message-div">
        {messages
          .filter(m => m.channel === channel)
          .map((m, i) => (
            <div key={i} style={{ marginBottom: 8 }}>
              <span style={{
                fontWeight: "bold",
                fontSize: 20,
                color: m.channel === "mafia" ? "#cd1e47" : "#ffffff"
              }}>
                {m.senderName}: 
              </span>
              <span style={{
                fontSize: 20,
                color: m.channel === "mafia" ? "#c37d8d" : "#bebebe",
                marginLeft: 6
              }}>
                {m.text}
              </span>
            </div>
          ))}
        {messages.filter(m => m.channel === channel).length === 0 && (
          <p style={{ color: "#aaa", fontSize: 13, textAlign: "left" }}>
            No messages yet...
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      {isDead ? (
        <p style={{
          textAlign: "left",
          color: "#aaa",
          fontSize: 13,
          marginTop: 8
        }}>
          You are dead. You cannot speak.
        </p>
      ) : (
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === "Enter" && sendMessage()}
            placeholder={
              channel === "mafia"
                ? "Speak to the mafias..."
                : "Say something..."
            }
            className="chat-input"
          />
          <button
            onClick={sendMessage}
            disabled={!text.trim()}
            className="chat-bottom-button"
          >
            ➤
          </button>
        </div>
      )}
    </div>
  );
}