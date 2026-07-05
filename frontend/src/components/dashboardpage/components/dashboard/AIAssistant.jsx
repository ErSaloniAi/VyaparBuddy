const SUGGESTIONS = [
  "Why is my profit low?",
  "Which products should I reorder?",
  "How can I reduce expenses?",
  "Analyse my business health",
];

/* AI Assistant chat — welcome state with suggestion chips (click-to-send),
   scroll-to-bottom on new message, and a thinking indicator while waiting
   on the API. Structurally unchanged from the original, just isolated. */
export default function AIAssistant({ chatHistory, chatInput, setChatInput, aiLoading, sendChat, chatEndRef }) {
  return (
    <>
      <div className="section-eyebrow">🤖 Gemini AI</div>
      <div className="section-title" style={{ marginBottom: 6 }}>AI Business Assistant</div>
      <div style={{ color: "var(--muted)", fontSize: 14, marginBottom: 20 }}>
        Ask anything about your business — profit reasons, stock advice, customer insights, financial forecasting.
      </div>

      <div className="panel">
        <div className="chat-container">
          <div className="chat-messages" role="log" aria-live="polite">
            {chatHistory.length === 0 && (
              <div style={{ textAlign: "center", padding: "40px 0", color: "var(--muted)" }}>
                <div style={{ fontSize: 36, marginBottom: 10 }}>🤖</div>
                <div style={{ fontWeight: 700, color: "var(--vd)", marginBottom: 6 }}>VyaparBuddy AI is ready</div>
                <div style={{ fontSize: 13 }}>
                  Try: "What was my best selling product this week?" or "How can I improve my profit margin?"
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginTop: 16 }}>
                  {SUGGESTIONS.map((q) => (
                    <button key={q} className="btn btn-secondary btn-sm" onClick={() => sendChat(q)}>
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {chatHistory.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role}`}>
                <div className="chat-bubble">{m.content}</div>
                <div className="chat-meta">{m.ts}</div>
              </div>
            ))}

            {aiLoading && (
              <div className="chat-msg ai">
                <div className="chat-bubble">
                  <div className="chat-thinking" aria-label="AI is thinking">
                    <div className="chat-dot" /><div className="chat-dot" /><div className="chat-dot" />
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="chat-input-row">
            <label htmlFor="ai-chat-input" className="sr-only">Ask your AI business advisor</label>
            <input
              id="ai-chat-input"
              className="chat-input"
              placeholder="Ask your AI business advisor…"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendChat()}
            />
            <button className="chat-send" onClick={() => sendChat()} disabled={aiLoading || !chatInput.trim()} aria-label="Send message">➤</button>
          </div>
        </div>
      </div>
    </>
  );
}
