import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export default function AiChatboard({ onAskQuestion, liveKpis }) {
  const { t, i18n } = useTranslation();
  const [inputText, setInputText] = useState('');
  const [chatHistory, setChatHistory] = useState([
    {
      id: 'welcome',
      sender: 'ai',
      text: t('partner.default_greeting', 'Namaste! I am your VyaparBuddy AI Advisor. Ask me anything in English, Hindi, or Gujarati about your sales, stock, expenses, or profit!'),
      confidence: '100% DB Synced',
      sources: 'PostgreSQL Real-time Engine'
    }
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // Persistent Saved Sessions State (stored in localStorage)
  const [savedSessions, setSavedSessions] = useState(() => {
    try {
      const stored = localStorage.getItem('vyaparbuddy_ai_saved_sessions');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });

  const chatEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const cardContainerRef = useRef(null);

  // Update initial welcome greeting text whenever language changes
  useEffect(() => {
    setChatHistory((prev) =>
      prev.map((msg) =>
        msg.id === 'welcome'
          ? {
              ...msg,
              text: t('partner.default_greeting', 'Namaste! I am your VyaparBuddy AI Advisor. Ask me anything in English, Hindi, or Gujarati about your sales, stock, expenses, or profit!')
            }
          : msg
      )
    );
  }, [i18n.language, t]);

  const scrollToBottom = () => {
    setTimeout(() => {
      if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      }
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      cardContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  };

  useEffect(() => {
    if (chatHistory.length > 1 || isThinking) {
      scrollToBottom();
    }
  }, [chatHistory, isThinking]);

  // Save current conversation session to localStorage
  const handleSaveCurrentSession = () => {
    if (chatHistory.length <= 1) return;
    const firstUserQuery = chatHistory.find((m) => m.sender === 'user')?.text || 'AI Advisor Inquiry';
    const newSession = {
      id: 'session_' + Date.now(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }),
      preview: firstUserQuery,
      messages: chatHistory
    };

    const updated = [newSession, ...savedSessions.filter((s) => s.preview !== firstUserQuery)];
    setSavedSessions(updated);
    try {
      localStorage.setItem('vyaparbuddy_ai_saved_sessions', JSON.stringify(updated));
    } catch (err) {
      console.warn('LocalStorage save failed:', err);
    }
  };

  // Load a saved chat session into active chat window
  const handleLoadSession = (session) => {
    setChatHistory(session.messages);
    setIsHistoryOpen(false);
  };

  // Delete specific session from history
  const handleDeleteSession = (sessionId) => {
    const updated = savedSessions.filter((s) => s.id !== sessionId);
    setSavedSessions(updated);
    try {
      localStorage.setItem('vyaparbuddy_ai_saved_sessions', JSON.stringify(updated));
    } catch (err) {
      console.warn('LocalStorage update failed:', err);
    }
  };

  // Clear all saved chat history
  const handleClearAllHistory = () => {
    setSavedSessions([]);
    try {
      localStorage.removeItem('vyaparbuddy_ai_saved_sessions');
    } catch (err) {
      console.warn('LocalStorage clear failed:', err);
    }
  };

  const handleSend = async (queryText) => {
    const text = (queryText || inputText).trim();
    if (!text) return;

    const userMsg = {
      id: 'msg_' + Date.now(),
      sender: 'user',
      text: text
    };

    const updatedHistory = [...chatHistory, userMsg];
    setChatHistory(updatedHistory);
    if (!queryText) setInputText('');
    setIsThinking(true);

    try {
      let aiMsg;
      if (onAskQuestion) {
        const res = await onAskQuestion(text);
        const replyText = typeof res === 'string' ? res : (res?.text || 'Data query processed successfully.');
        const confidence = typeof res === 'object' ? (res.confidence || 'Authentic DB Pipeline') : 'Authentic DB Pipeline';
        const sources = typeof res === 'object' ? (res.sources || 'PostgreSQL Ledger Query') : 'PostgreSQL Ledger Query';

        aiMsg = {
          id: 'msg_ai_' + Date.now(),
          sender: 'ai',
          text: replyText,
          confidence: confidence,
          sources: sources
        };
      } else {
        const score = liveKpis?.bi?.business_score ?? liveKpis?.business_health_score ?? 100;
        aiMsg = {
          id: 'msg_ai_' + Date.now(),
          sender: 'ai',
          text: `Based on your PostgreSQL business data: Today's Revenue is ₹${(liveKpis?.revenue_today || 0).toLocaleString('en-IN')}, Net Profit is ₹${(liveKpis?.net_profit || 0).toLocaleString('en-IN')}, and Business Health Score is ${score}/100.`,
          confidence: 'PostgreSQL Real-time Engine',
          sources: 'PostgreSQL Database'
        };
      }

      setChatHistory((prev) => {
        const next = [...prev, aiMsg];
        // Auto-save ongoing chat session to localStorage history
        if (next.length > 2) {
          const firstQuery = next.find((m) => m.sender === 'user')?.text || 'AI Inquiry';
          const autoSession = {
            id: 'session_auto_' + Date.now(),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }),
            preview: firstQuery,
            messages: next
          };
          setSavedSessions((old) => {
            const filtered = old.filter((s) => s.preview !== firstQuery);
            const merged = [autoSession, ...filtered];
            try {
              localStorage.setItem('vyaparbuddy_ai_saved_sessions', JSON.stringify(merged));
            } catch (e) {}
            return merged;
          });
        }
        return next;
      });
    } catch (err) {
      setChatHistory((prev) => [
        ...prev,
        {
          id: 'msg_err_' + Date.now(),
          sender: 'ai',
          text: 'I could not process that request. Please ensure your backend server is running.',
          confidence: 'Error',
          sources: 'System Exception'
        }
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const recognitionRef = useRef(null);

  // Clean up voice recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    if (isListening) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      setIsListening(false);
      return;
    }

    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert(t('partner.mic_not_supported', 'Voice recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.'));
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    const currentLang = i18n.language || 'en';
    recognition.lang = currentLang.startsWith('gu') ? 'gu-IN' : currentLang.startsWith('hi') ? 'hi-IN' : 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += text;
        } else {
          interim += text;
        }
      }
      const textToSet = final || interim;
      if (textToSet) {
        setInputText(textToSet);
        if (final && final.trim().length > 1) {
          setTimeout(() => {
            handleSend(final.trim());
          }, 350);
        }
      }
    };

    recognition.onerror = (err) => {
      console.warn('[VoiceInput] Speech recognition error:', err);
      setIsListening(false);
      if (err.error === 'not-allowed' || err.error === 'service-not-allowed') {
        alert(t('partner.mic_blocked', 'Microphone access was blocked. Please allow microphone permissions in your browser address bar.'));
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch (err) {
      console.warn('[VoiceInput] Failed to start:', err);
      setIsListening(false);
    }
  };

  const suggestionChips = [
    { label: t('today.suggested_questions.profit', '💰 Net Profit Today'), query: t('today.suggested_questions.profit', 'What is my net profit today?') },
    { label: t('today.suggested_questions.sales_today', '🛍️ Today Sales'), query: t('today.suggested_questions.sales_today', 'What is my total sales revenue today?') },
    { label: t('today.suggested_questions.stock', '📦 Low Stock Alert'), query: t('today.suggested_questions.stock', 'Show low stock items') },
    { label: t('today.suggested_questions.customer', '👥 Pending Customer Dues'), query: t('today.suggested_questions.customer', 'Which customers haven\'t paid?') },
    { label: t('today.suggested_questions.expenses_today', '💸 Today Expenses'), query: t('today.suggested_questions.expenses_today', 'How much money did I spend on expenses today?') },
    { label: t('today.suggested_questions.supplier_dues', '🏢 Supplier Dues'), query: t('today.suggested_questions.supplier_dues', 'Which suppliers do I owe money to?') },
    { label: t('today.suggested_questions.improve_sales', '💡 Grow Sales'), query: t('today.suggested_questions.improve_sales', 'How can I increase my retail store sales?') },
    { label: t('today.suggested_questions.reduce_expenses', '📉 Cut Expenses'), query: t('today.suggested_questions.reduce_expenses', 'What are some ways to reduce daily business expenses?') },
    { label: t('today.suggested_questions.cashflow_tips', '⚖️ Cash Flow'), query: t('today.suggested_questions.cashflow_tips', 'How can I manage and improve my cash flow?') }
  ];

  return (
    <div ref={cardContainerRef} className="dp-ai-command-card" style={{
      background: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      border: '1px solid rgba(99, 102, 241, 0.2)',
      borderRadius: '12px',
      padding: '20px',
      margin: '0 0 24px 0',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
      position: 'relative'
    }}>
      {/* Top Header Bar with Chat History & Save Session Buttons aligned strictly to right */}
      <div style={{
        display: 'flex',
        justify: 'space-between',
        alignItems: 'center',
        marginBottom: '14px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        paddingBottom: '10px',
        width: '100%'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '18px' }}>🤖</span>
          <strong style={{ color: '#F8FAFC', fontSize: '14px', fontWeight: 700 }}>
            {t('partner.title', 'VyaparPartner AI')}
          </strong>
        </div>

        {/* Buttons Group strictly locked to right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
          {chatHistory.length > 1 && (
            <button
              type="button"
              onClick={handleSaveCurrentSession}
              style={{
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid #10B981',
                color: '#10B981',
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              💾 {t('partner.save_current', 'Save Session')}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            style={{
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.25), rgba(168, 85, 247, 0.25))',
              border: '1px solid #818CF8',
              color: '#F8FAFC',
              padding: '6px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 2px 10px rgba(99, 102, 241, 0.2)',
              transition: 'all 0.15s ease'
            }}
          >
            <span>📜</span>
            <span>{t('partner.chat_history', 'Chat History')}</span>
            <span style={{ background: '#6366F1', color: '#FFF', borderRadius: '10px', padding: '1px 7px', fontSize: '11px', fontWeight: 800 }}>
              {savedSessions.length}
            </span>
          </button>
        </div>
      </div>

      {/* Search Input Bar (Row 2 Command Bar) */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        background: 'rgba(30, 41, 59, 0.6)',
        border: isListening ? '2px solid #22C55E' : '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '10px',
        padding: '6px 10px 6px 16px',
        boxShadow: isListening ? '0 0 15px rgba(34, 197, 94, 0.3), inset 0 2px 6px rgba(0, 0, 0, 0.4)' : 'inset 0 2px 6px rgba(0, 0, 0, 0.4)',
        minHeight: '50px',
        transition: 'all 200ms ease',
        position: 'relative'
      }}>
        <span style={{ fontSize: '20px' }}>⚡</span>
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend();
          }}
          placeholder={isListening ? '🎙️ Listening... Speak your question now' : t('today.ask_placeholder', 'Ask VyaparBuddy... e.g. "What is my profit today?" or "आज की बिक्री बताओ"')}
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: isListening ? '#22C55E' : '#F0F0F0',
            fontSize: '14px',
            fontFamily: 'inherit',
            fontWeight: 500
          }}
        />

        {isListening && (
          <span style={{
            fontSize: '11px',
            fontWeight: 700,
            color: '#22C55E',
            background: 'rgba(34, 197, 94, 0.15)',
            border: '1px solid rgba(34, 197, 94, 0.4)',
            borderRadius: '12px',
            padding: '2px 8px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            animation: 'pulse 1.5s infinite'
          }}>
            🔴 Speaking...
          </span>
        )}

        <button
          type="button"
          onClick={toggleVoiceInput}
          title={isListening ? 'Stop Listening' : 'Voice Query (English, Hindi, Gujarati)'}
          style={{
            background: isListening ? '#22C55E' : 'rgba(255, 255, 255, 0.05)',
            color: isListening ? '#FFF' : '#9B9B9B',
            border: isListening ? '1px solid #16A34A' : '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
            padding: '6px 12px',
            cursor: 'pointer',
            fontSize: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            boxShadow: isListening ? '0 0 10px rgba(34, 197, 94, 0.5)' : 'none',
            transition: 'all 180ms ease'
          }}
        >
          <span>🎤</span>
        </button>

        <button
          type="button"
          onClick={() => handleSend()}
          disabled={!inputText.trim() || isThinking}
          style={{
            background: inputText.trim() ? 'linear-gradient(135deg, #A855F7, #9333EA)' : '#232325',
            color: inputText.trim() ? '#ffffff' : '#9B9B9B',
            border: 'none',
            borderRadius: '8px',
            padding: '8px 18px',
            fontSize: '13px',
            fontWeight: 700,
            cursor: inputText.trim() ? 'pointer' : 'not-allowed',
            boxShadow: inputText.trim() ? '0 4px 14px rgba(168, 85, 247, 0.4)' : 'none',
            transition: 'all 180ms ease'
          }}
        >
          {isThinking ? 'Analyzing...' : 'Ask ➔'}
        </button>
      </div>

      {/* Suggestion Chips */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8px',
        marginTop: '12px'
      }}>
        {suggestionChips.map((chip, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(chip.query)}
            style={{
              background: '#232325',
              border: '1px solid #2E2E30',
              color: '#9B9B9B',
              padding: '5px 12px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 180ms ease'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.borderColor = '#A855F7';
              e.currentTarget.style.color = '#F0F0F0';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.borderColor = '#2E2E30';
              e.currentTarget.style.color = '#9B9B9B';
            }}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Log Output if conversation active */}
      {chatHistory.length > 1 && (
        <div ref={chatContainerRef} style={{
          maxHeight: '220px',
          overflowY: 'auto',
          marginTop: '16px',
          paddingTop: '12px',
          borderTop: '1px solid #2E2E30',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}>
          {chatHistory.slice(1).map((msg) => (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start'
              }}
            >
              <div style={{
                maxWidth: '85%',
                background: msg.sender === 'user'
                  ? 'linear-gradient(135deg, #A855F7, #9333EA)'
                  : '#232325',
                border: msg.sender === 'user' ? 'none' : '1px solid #2E2E30',
                borderRadius: msg.sender === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                padding: '10px 14px',
                color: '#F0F0F0',
                fontSize: '13px',
                lineHeight: '1.5'
              }}>
                {msg.text}
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>
      )}

      {/* Chat History Overlay Modal */}
      {isHistoryOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justify: 'center',
          zIndex: 9999,
          padding: '16px'
        }}>
          <div style={{
            background: '#0F172A',
            border: '1px solid #334155',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '540px',
            maxHeight: '80vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
            overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid #334155',
              display: 'flex',
              justify: 'space-between',
              alignItems: 'center',
              background: '#1E293B'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '20px' }}>📜</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#F8FAFC' }}>
                    {t('partner.saved_chats', 'Saved Conversations')}
                  </h3>
                  <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                    {savedSessions.length} sessions stored in local memory
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsHistoryOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#94A3B8', fontSize: '18px', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {/* Session List */}
            <div style={{ padding: '16px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {savedSessions.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 16px', color: '#94A3B8', fontSize: '13px' }}>
                  <p style={{ margin: '0 0 8px 0', fontSize: '24px' }}>💬</p>
                  <p>{t('partner.no_saved', "No saved conversations yet. Click 'Save Current Session' to store your chat history.")}</p>
                </div>
              ) : (
                savedSessions.map((session) => (
                  <div
                    key={session.id}
                    style={{
                      background: '#1E293B50',
                      border: '1px solid #334155',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#38BDF8' }}>
                        🕒 {session.timestamp}
                      </span>
                      <span style={{ fontSize: '11px', color: '#64748B', background: '#0F172A', padding: '2px 8px', borderRadius: '10px' }}>
                        {session.messages?.length || 0} msgs
                      </span>
                    </div>

                    <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: '#E2E8F0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      "{session.preview}"
                    </p>

                    <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                      <button
                        type="button"
                        onClick={() => handleLoadSession(session)}
                        style={{
                          background: '#2563EB',
                          color: '#FFF',
                          border: 'none',
                          padding: '5px 12px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        📥 {t('partner.load_session', 'Load Session')}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSession(session.id)}
                        style={{
                          background: 'transparent',
                          color: '#EF4444',
                          border: '1px solid #EF444450',
                          padding: '5px 10px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            {savedSessions.length > 0 && (
              <div style={{ padding: '12px 20px', borderTop: '1px solid #334155', background: '#1E293B', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={handleClearAllHistory}
                  style={{
                    background: '#EF444415',
                    color: '#EF4444',
                    border: '1px solid #EF4444',
                    padding: '6px 14px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  🗑️ {t('partner.clear_all', 'Clear History')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
