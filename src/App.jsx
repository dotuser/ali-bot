import { useEffect, useRef, useState } from "react";
import "./index.css";

const ENDPOINT = "https://chatbot-ashy-xi.vercel.app/askchikachino"; // your endpoint

function timeStamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const hh = pad(date.getHours() % 12 || 12);
  const mm = pad(date.getMinutes());
  const month = date.toLocaleString("en-US", { month: "short" });
  const day = date.getDate();
  return `${hh}:${mm} | ${month} ${day}`;
}

export default function App() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]); // { id, sender: 'user'|'bot', text, time }
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    // auto-scroll to bottom whenever messages change
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text) return;
    const ts = new Date();
    const userMsg = {
      id: `u-${Date.now()}`,
      sender: "user",
      text,
      time: timeStamp(ts),
    };

    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text }),
      });

      if (!res.ok) {
        throw new Error(`Status ${res.status}`);
      }

      // Backend returns plain text or JSON string — handle both
      const contentType = res.headers.get("content-type") || "";
      let botText;
      if (contentType.includes("application/json")) {
        const json = await res.json();
        // if backend returns { answer: "..." } or plain string, handle gracefully
        botText = typeof json === "string" ? json : json.answer || JSON.stringify(json);
      } else {
        botText = await res.text();
      }

      const botMsg = {
        id: `b-${Date.now()}`,
        sender: "bot",
        text: botText,
        time: timeStamp(new Date()),
      };
      setMessages((m) => [...m, botMsg]);
    } catch (err) {
      const botMsg = {
        id: `b-err-${Date.now()}`,
        sender: "bot",
        text:
          "Sorry, something went wrong while fetching the response. Please try again or call the restaurant.",
        time: timeStamp(new Date()),
      };
      setMessages((m) => [...m, botMsg]);
      console.error("chat fetch error:", err);
    } finally {
      setLoading(false);
      // focus back to input on mobile
      inputRef.current?.focus();
    }
  };

  return (
    <div className="app-bg">
      <div className="chat-shell" role="application" aria-label="ChikaChino chat">
        <header className="chat-header">
          <div className="logo">
            <div className="logo-circle">CC</div>
            <div className="logo-text">
              <div className="title">ChikaChino</div>
              <div className="subtitle">Ask about menu, deals or hours</div>
            </div>
          </div>
        </header>

        <main className="chat-body" ref={listRef}>
          {/* if you want an empty start, do nothing. messages will appear after user sends */}
          {messages.length === 0 && (
            <div className="chat-empty">
              <div className="hint">Tap the input below to ask about the menu, deals or hours</div>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={m.sender === "user" ? "msg-row msg-row-right" : "msg-row msg-row-left"}
            >
              <div className={m.sender === "user" ? "bubble user-bubble" : "bubble bot-bubble"}>
                <div className="bubble-text new-line">{m.text}</div>
                <div className="bubble-time">{m.time}</div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="msg-row msg-row-left">
              <div className="bubble bot-bubble">
                <div className="typing">
                  <span className="dot" />
                  <span className="dot" />
                  <span className="dot" />
                </div>
              </div>
            </div>
          )}
        </main>

        <form className="chat-input-bar" onSubmit={sendMessage}>
          <input
            ref={inputRef}
            className="chat-input"
            placeholder="Write message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Type a message"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                sendMessage(e);
              }
            }}
          />
          <button
            type="submit"
            className="send-btn"
            aria-label="Send"
            disabled={loading || input.trim() === ""}
          >
            <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor">
              <path d="M15.854.146a.5.5 0 0 1 .11.54l-5.819 14.547a.75.75 0 0 1-1.329.124l-3.178-4.995L.643 7.184a.75.75 0 0 1 .124-1.33L15.314.037a.5.5 0 0 1 .54.11ZM6.636 10.07l2.761 4.338L14.13 2.576 6.636 10.07Zm6.787-8.201L1.591 6.602l4.339 2.76 7.494-7.493Z"></path>
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}
