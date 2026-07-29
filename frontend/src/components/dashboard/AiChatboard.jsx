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
  const chatEndRef = useRef(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (chatHistory.length > 1 || isThinking) {
      scrollToBottom();
    }
  }, [chatHistory, isThinking]);

  const handleSend = async (queryText) => {
    const text = (queryText || inputText).trim();
    if (!text) return;

    const userMsg = {
      id: 'msg_' + Date.now(),
      sender: 'user',
      text: text
    };

    setChatHistory((prev) => [...prev, userMsg]);
    if (!queryText) setInputText('');
    setIsThinking(true);

    try {
      if (onAskQuestion) {
        const res = await onAskQuestion(text);
        const replyText = typeof res === 'string' ? res : (res?.text || 'Data query processed successfully.');
        const confidence = typeof res === 'object' ? (res.confidence || 'Authentic DB Pipeline') : 'Authentic DB Pipeline';
        const sources = typeof res === 'object' ? (res.sources || 'PostgreSQL Ledger Query') : 'PostgreSQL Ledger Query';

        const aiMsg = {
          id: 'msg_ai_' + Date.now(),
          sender: 'ai',
          text: replyText,
          confidence: confidence,
          sources: sources
        };
        setChatHistory((prev) => [...prev, aiMsg]);
      } else {
        const score = liveKpis?.bi?.business_score ?? liveKpis?.business_health_score ?? 100;
        const aiMsg = {
          id: 'msg_ai_' + Date.now(),
          sender: 'ai',
          text: `Based on your PostgreSQL business data: Today's Revenue is ₹${(liveKpis?.revenue_today || 0).toLocaleString('en-IN')}, Net Profit is ₹${(liveKpis?.net_profit || 0).toLocaleString('en-IN')}, and Business Health Score is ${score}/100.`,
          confidence: 'PostgreSQL Real-time Engine',
          sources: 'PostgreSQL Database'
        };
        setChatHistory((prev) => [...prev, aiMsg]);
      }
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

  const toggleVoiceInput = () => {
    if (!isListening) {
      setIsListening(true);
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        const currentLang = i18n.language || 'en';
        recognition.lang = currentLang.startsWith('gu') ? 'gu-IN' : currentLang.startsWith('hi') ? 'hi-IN' : 'en-IN';
        recognition.onresult = (event) => {
          const transcript = event.results[0][0].transcript;
          setInputText(transcript);
          setIsListening(false);
        };
        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
        recognition.start();
      } else {
        setTimeout(() => {
          setIsListening(false);
          alert('Voice recognition not supported by your browser.');
        }, 1000);
      }
    } else {
      setIsListening(false);
    }
  };

  const suggestionChips = [
    { label: t('partner.chips.profit', '💰 Net Profit Today'), query: 'What is my net profit today?' },
    { label: t('partner.chips.stock', '📦 Low Stock Alert'), query: 'Which items need reordering?' },
    { label: t('partner.chips.dues', '⏳ Overdue Dues'), query: 'Show my overdue receivables' },
    { label: t('partner.chips.advice', '📈 Growth Action Plan'), query: 'How to improve my business health score?' }
  ];

  return (
    <div className="dp-ai-hero-card dp-stagger-1" style={{
      padding: '20px',
      margin: '20px 0',
      position: 'relative'
    }}>
      {/* Ambient Radial Accent Glow */}
      <div style={{
        position: 'absolute',
        top: '-40px',
        right: '-40px',
        width: '180px',
        height: '180px',
        background: 'radial-gradient(circle, rgba(255, 107, 53, 0.28) 0%, transparent 70%)',
        borderRadius: '50%',
        pointerEvents: 'none'
      }} />

      {/* Header Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px',
        paddingBottom: '12px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            position: 'relative',
            width: '42px',
            height: '42px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #FF6B35, #F59E0B)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            boxShadow: '0 0 16px rgba(255, 107, 53, 0.6)'
          }}>
            🤖
            <span style={{
              position: 'absolute',
              bottom: '1px',
              right: '1px',
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              background: '#10B981',
              border: '2px solid #0F172A'
            }} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <strong style={{ fontSize: '16px', color: '#F8FAFC', fontWeight: 800 }}>{t('partner.title', 'VyaparBuddy AI Business Advisor')}</strong>
              <span style={{
                background: 'linear-gradient(135deg, rgba(255,107,53,0.25), rgba(245,158,11,0.25))',
                border: '1px solid rgba(255,107,53,0.6)',
                color: '#FF6B35',
                fontSize: '10px',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: '10px',
                letterSpacing: '0.5px'
              }}>
                {t('partner.ai_badge', 'AI ADVISOR')}
              </span>
            </div>
            <span style={{ fontSize: '11px', color: '#94A3B8' }}>
              {isThinking ? t('partner.status_thinking', '⚡ Analyzing live PostgreSQL database...') : t('partner.status_ready', '🟢 Ready for queries in EN • HI • GU')}
            </span>
          </div>
        </div>
      </div>


      {/* Suggestion Chips */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8px',
        marginBottom: '16px'
      }}>
        {suggestionChips.map((chip, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(chip.query)}
            style={{
              background: 'rgba(30, 41, 59, 0.8)',
              border: '1px solid rgba(255, 107, 53, 0.3)',
              color: '#CBD5E1',
              padding: '6px 14px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.borderColor = '#FF6B35';
              e.currentTarget.style.color = '#FFF';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.borderColor = 'rgba(255, 107, 53, 0.3)';
              e.currentTarget.style.color = '#CBD5E1';
            }}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Chat Messages Log */}
      <div style={{
        maxHeight: '280px',
        overflowY: 'auto',
        paddingRight: '6px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        marginBottom: '16px'
      }}>
        {chatHistory.map((msg) => (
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
                ? 'linear-gradient(135deg, #FF6B35, #E55620)'
                : 'rgba(30, 41, 59, 0.9)',
              border: msg.sender === 'user' ? 'none' : '1px solid #334155',
              borderRadius: msg.sender === 'user' ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
              padding: '12px 16px',
              color: '#F8FAFC',
              fontSize: '13.5px',
              lineHeight: '1.5',
              boxShadow: '0 4px 12px rgba(0,0,0,0.25)'
            }}>
              {msg.text}
            </div>

            {msg.sender === 'ai' && msg.confidence && (
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px', fontSize: '10px', color: '#64748B' }}>
                <span>🎯 {msg.confidence}</span>
                <span>• {msg.sources}</span>
              </div>
            )}
          </div>
        ))}

        {isThinking && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(30, 41, 59, 0.6)', padding: '10px 14px', borderRadius: '12px', width: 'fit-content' }}>
            <span style={{ fontSize: '14px' }}>🤖</span>
            <div className="dp-skeleton" style={{ width: '120px', height: '14px' }} />
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input Form Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        background: '#0F172A',
        border: isListening ? '1px solid #10B981' : '1px solid #334155',
        borderRadius: '14px',
        padding: '6px 8px 6px 14px',
        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.4)'
      }}>
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend();
          }}
          placeholder={t('today.ask_placeholder', 'Ask AI: "How much profit did I make today?" or "आज की बिक्री बताओ"')}
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#F8FAFC',
            fontSize: '13px',
            fontFamily: 'inherit'
          }}
        />

        <button
          type="button"
          onClick={toggleVoiceInput}
          title="Voice Query"
          style={{
            background: isListening ? '#10B981' : 'transparent',
            color: isListening ? '#FFF' : '#94A3B8',
            border: 'none',
            borderRadius: '8px',
            padding: '6px 10px',
            cursor: 'pointer',
            fontSize: '16px',
            transition: 'all 0.2s ease'
          }}
        >
          🎤
        </button>

        <button
          type="button"
          onClick={() => handleSend()}
          disabled={!inputText.trim() || isThinking}
          style={{
            background: inputText.trim() ? 'linear-gradient(135deg, #FF6B35, #F59E0B)' : '#334155',
            color: '#FFF',
            border: 'none',
            borderRadius: '10px',
            padding: '8px 16px',
            fontSize: '13px',
            fontWeight: 700,
            cursor: inputText.trim() ? 'pointer' : 'not-allowed',
            transition: 'all 0.2s ease'
          }}
        >
          Ask ➔
        </button>
      </div>
    </div>
  );
}
