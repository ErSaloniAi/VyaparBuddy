import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';
import { manualDataService } from '../../services/manualDataService';
import { preferencesService } from '../../services/preferencesService';
import { setupStatusService } from '../../services/setupStatusService';
import './TodayView.css';

export default function TodayView({
  todayStats,
  todayEntries,
  tasks,
  handleCompleteTask,
  handleDeleteEntry,
  setActiveDrawer,
  navigate,
  user,
  setSidebarTab,
}) {
  const { t, i18n } = useTranslation();
  const isBlankDay = todayEntries.length === 0;
  const [inputText, setInputText] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isThinking, setIsThinking] = useState(false);

  const handleCompleteSetupClick = () => {
    localStorage.removeItem('vyaparbuddy_setup_skipped');
    localStorage.removeItem('vyaparbuddy_setup_completed_flag');
    const status = setupStatusService.getSetupStatus();
    navigate(status.nextStepPath || '/onboarding');
  };

  // Stats summaries
  const netProfit = (todayStats.sales || 0) - (todayStats.purchases || 0) - (todayStats.expenses || 0);
  const totalOutstanding = manualDataService.getRecords('customers')
    .reduce((acc, c) => acc + (parseFloat(c.opening_balance) || 0), 0);

  // Financial Assets & opening drawer balances
  const financials = preferencesService.getFinancials();
  const totalCashAsset = (financials.openingCash || 0) + (financials.bankBalance || 0) + (financials.upiBalance || 0);

  // Inventory Health computations
  const products = manualDataService.getRecords('products');
  const lowStockItems = useMemo(() => {
    return products.filter(p => (parseFloat(p.stock_quantity) || 0) <= (parseFloat(p.min_stock) || 0));
  }, [products]);
  const inventoryHealthPct = useMemo(() => {
    const totalProducts = products.length;
    if (totalProducts === 0) return 100;
    return Math.round(((totalProducts - lowStockItems.length) / totalProducts) * 100);
  }, [products, lowStockItems]);

  // Welcome Nudge / Greeting Helper
  const getGreeting = (name) => {
    const hr = new Date().getHours();
    if (hr < 12) return t('today.greeting_morning', { name });
    if (hr < 17) return t('today.greeting_afternoon', { name });
    return t('today.greeting_evening', { name });
  };

  // Mock answers mapping based on keyword checks
  const getSimulatedAIResponse = (query) => {
    const lowerQuery = query.toLowerCase();
    const lang = i18n.language || 'en';

    // 💰 Profit
    if (lowerQuery.includes('profit') || lowerQuery.includes('earn') || lowerQuery.includes('नफा') || lowerQuery.includes('मुनाफा') || lowerQuery.includes('कमाई')) {
      const data = [
        { day: 'Mon', Profit: 6000 },
        { day: 'Tue', Profit: 9000 },
        { day: 'Wed', Profit: 9000 },
        { day: 'Thu', Profit: 3000 },
        { day: 'Fri', Profit: 12000 },
        { day: 'Sat', Profit: 12000 },
        { day: 'Sun', Profit: 13000 },
      ];
      
      let text = `Your weekly net profit is running steady at ₹74,000. Today's profit stands at ₹${netProfit.toLocaleString('en-IN')}. Margins look positive at 34%. Here is your weekly profit trend:`;
      if (lang === 'hi') {
        text = `आपका साप्ताहिक कुल मुनाफा ₹74,000 पर स्थिर है। आज का मुनाफा ₹${netProfit.toLocaleString('en-IN')} है। मार्जिन 34% पर सकारात्मक है। यह आपका साप्ताहिक मुनाफा ग्राफ है:`;
      } else if (lang === 'gu') {
        text = `તમારો સાપ્તાહિક ચોખ્ખો નફો ₹74,000 પર સ્થિર છે. આજનો નફો ₹${netProfit.toLocaleString('en-IN')} છે. માર્જિન 34% પર પોઝિટિવ છે. આ તમારો સાપ્તાહિક નફાનો આલેખ છે:`;
      }

      return {
        text,
        confidence: lang === 'en' ? "98% Confidence" : lang === 'hi' ? "98% भरोसा" : "98% ભરોસો",
        sources: lang === 'en' ? "General Ledgers, Cash Journals" : lang === 'hi' ? "सामान्य बहीखाता, कैश जर्नल" : "સામાન્ય ચોપડા, કેશ જર્નલ",
        chart: (
          <div style={{ width: '100%', height: 160, marginTop: '12px' }}>
            <ResponsiveContainer>
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#16171e', borderColor: 'rgba(255,255,255,0.08)' }} />
                <Area type="monotone" dataKey="Profit" stroke="#10b981" fillOpacity={1} fill="url(#colorProfit)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )
      };
    }

    // 📦 Low Stock
    if (lowerQuery.includes('stock') || lowerQuery.includes('inventory') || lowerQuery.includes('item') || lowerQuery.includes('सामान') || lowerQuery.includes('સ્ટોક')) {
      if (lowStockItems.length === 0) {
        return {
          text: lang === 'en' 
            ? "All inventory products are stocked above safety margins. Your stock levels look completely healthy! ✅"
            : lang === 'hi'
            ? "सभी सामान सुरक्षा सीमा से ऊपर हैं। आपका स्टॉक बिल्कुल सही है! ✅"
            : "બધો માલ સેફ્ટી લિમિટથી ઉપર છે. તમારો સ્ટોક બિલકુલ બરાબર છે! ✅",
          confidence: "100%",
          sources: "Inventory Logs"
        };
      }
      return {
        text: lang === 'en' 
          ? `You have ${lowStockItems.length} products running below safety levels:`
          : lang === 'hi'
          ? `आपके पास ${lowStockItems.length} सामान सुरक्षा सीमा से नीचे चल रहे हैं:`
          : `તમારી પાસે ${lowStockItems.length} વસ્તુઓ સેફ્ટી લિમિટથી ઓછી છે:`,
        confidence: "95%",
        sources: "Inventory",
        table: (
          <div className="dp-ai-table-wrapper" style={{ marginTop: '10px' }}>
            <table className="dp-ai-msg-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Current Stock</th>
                  <th>Min Level</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {lowStockItems.slice(0, 3).map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.product_name}</strong></td>
                    <td className="text-danger">{p.stock_quantity} {p.unit || 'pcs'}</td>
                    <td>{p.min_stock} {p.unit || 'pcs'}</td>
                    <td><button className="tb-action-btn" onClick={() => setActiveDrawer('purchase')}>{t('today.timeline.restock')}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      };
    }

    // 👥 Customer Overdue
    if (lowerQuery.includes('customer') || lowerQuery.includes('pay') || lowerQuery.includes('due') || lowerQuery.includes('outstanding') || lowerQuery.includes('उधार') || lowerQuery.includes('બાકી')) {
      const customers = manualDataService.getRecords('customers').filter(c => parseFloat(c.opening_balance) > 0);
      if (customers.length === 0) {
        return {
          text: lang === 'en'
            ? "Great news! You have no outstanding receivables or customer credit balances pending. 🎉"
            : lang === 'hi'
            ? "अच्छी खबर! ग्राहकों से कोई उधारी लेना बाकी नहीं है। 🎉"
            : "સારા સમાચાર! કોઈ ગ્રાહક પાસે ઉધારી બાકી નથી. 🎉",
          confidence: "100%",
          sources: "Customer Dues"
        };
      }
      return {
        text: lang === 'en'
          ? `You have ₹${totalOutstanding.toLocaleString('en-IN')} pending across ${customers.length} customer ledgers. Follow-up is recommended:`
          : lang === 'hi'
          ? `ग्राहकों से कुल ₹${totalOutstanding.toLocaleString('en-IN')} उधारी लेना बाकी है। रिमाइंडर भेजने की सलाह है:`
          : `ગ્રાહકો પાસેથી કુલ ₹${totalOutstanding.toLocaleString('en-IN')} ઉધારી લેવાની બાકી છે. રિમાઇન્ડર મોકલવા જેવું છે:`,
        confidence: "99%",
        sources: "Ledger",
        table: (
          <div className="dp-ai-table-wrapper" style={{ marginTop: '10px' }}>
            <table className="dp-ai-msg-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Dues Pending</th>
                  <th>Contact</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {customers.map(c => (
                  <tr key={c.id}>
                    <td><strong>{c.customer_name}</strong></td>
                    <td className="text-warning">₹{parseFloat(c.opening_balance).toLocaleString('en-IN')}</td>
                    <td>{c.phone || '—'}</td>
                    <td>
                      <button 
                        className="tb-action-btn" 
                        onClick={() => window.open(`https://wa.me/91${c.phone}?text=Friendly%20reminder%20that%20your%20dues%20are%20Rs.%20${c.opening_balance}.`)}
                      >
                        WhatsApp
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      };
    }

    // 📊 Compare
    if (lowerQuery.includes('compare') || lowerQuery.includes('month') || lowerQuery.includes('vs') || lowerQuery.includes('last') || lowerQuery.includes('તુલના') || lowerQuery.includes('तुलना')) {
      const data = [
        { month: 'Last Month', Sales: 165000, Purchases: 110000 },
        { month: 'This Month', Sales: 184500, Purchases: 120500 },
      ];
      return {
        text: lang === 'en'
          ? "Comparison report for Sales vs Purchases over the last 30 days. Sales are up by 11.8%, while procurement overheads increased by 9.5%:"
          : lang === 'hi'
          ? "पिछले 30 दिनों की खरीद बनाम बिक्री तुलना। बिक्री 11.8% बढ़ी है, जबकि खरीद खर्च 9.5% बढ़ा है:"
          : "છેલ્લા ૩૦ દિવસની ખરીદી અને વેચાણની સરખામણી. વેચાણ ૧૧.૮% વધ્યું છે, ખરીદી ખર્ચ ૯.૫% વધ્યો છે:",
        confidence: "94%",
        sources: "Invoices & Receipts",
        chart: (
          <div style={{ width: '100%', height: 160, marginTop: '12px' }}>
            <ResponsiveContainer>
              <BarChart data={data}>
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#16171e', borderColor: 'rgba(255,255,255,0.08)' }} />
                <Bar dataKey="Sales" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Purchases" fill="#a855f7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )
      };
    }

    // 🧾 Today Summary
    if (lowerQuery.includes('summarize') || lowerQuery.includes('today') || lowerQuery.includes('report') || lowerQuery.includes('activity') || lowerQuery.includes('सारांश') || lowerQuery.includes('અહેવાલ')) {
      return {
        text: isBlankDay 
          ? (lang === 'en' 
            ? "No transaction entries registered in your logs today yet. Start logging transactions by clicking the Quick Action buttons below."
            : lang === 'hi'
            ? "आज अभी तक कोई ट्रांजैक्शन नहीं लिखा गया है। तुरंत जोड़ने के लिए नीचे दिए बटनों का उपयोग करें।"
            : "આજે હજી સુધી કોઈ એન્ટ્રી થઈ નથી. હિસાબ નોંધવા નીચેના બટનોનો ઉપયોગ કરો.")
          : (lang === 'en'
            ? `You have logged ${todayEntries.length} transaction entries today, totaling ₹${(todayStats.sales || 0).toLocaleString('en-IN')} in sales and ₹${(todayStats.expenses || 0).toLocaleString('en-IN')} in expenses:`
            : lang === 'hi'
            ? `आपने आज ${todayEntries.length} ट्रांजैक्शन लिखे हैं, कुल ₹${(todayStats.sales || 0).toLocaleString('en-IN')} की बिक्री और ₹${(todayStats.expenses || 0).toLocaleString('en-IN')} का खर्च:`
            : `તમે આજે ${todayEntries.length} એન્ટ્રી નોંધી છે, જેમાં વેચાણ ₹${(todayStats.sales || 0).toLocaleString('en-IN')} અને ખર્ચ ₹${(todayStats.expenses || 0).toLocaleString('en-IN')} છે:`),
        confidence: "100%",
        sources: "Ledger Journals",
        table: !isBlankDay && (
          <div className="dp-ai-table-wrapper" style={{ marginTop: '10px' }}>
            <table className="dp-ai-msg-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {todayEntries.map(e => (
                  <tr key={e.id}>
                    <td>{e.time}</td>
                    <td>{e.description}</td>
                    <td><strong>₹{e.amount.toLocaleString('en-IN')}</strong></td>
                    <td><span className={`status-badge badge--${e.type === 'sale' ? 'settled' : 'paid'}`}>{e.type}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      };
    }

    // Default Fallback
    return {
      text: lang === 'en'
        ? "I scanned your ledger accounts. Daily operations look stable. Try asking about profit summaries, stock levels, overdue collections, or comparing monthly records."
        : lang === 'hi'
        ? "मैंने आपके खातों की जांच की है। रोजाना का काम सामान्य चल रहा है। मुनाफे, स्टॉक या उधारी के बारे में कुछ भी पूछें।"
        : "મેં તમારા ખાતાની તપાસ કરી છે. સાધારણ રીતે ધંધો બરાબર ચાલે છે. નફો, સ્ટોક અથવા ઉધારી વિશે કંઈ પણ પૂછો.",
      confidence: "90%",
      sources: "Logs"
    };
  };

  const handleAskQuestion = (textToSend) => {
    if (!textToSend.trim()) return;

    // Add user message to history
    const userMsg = { id: Date.now().toString(), sender: 'user', text: textToSend };
    setChatHistory(prev => [...prev, userMsg]);
    setInputText('');
    setIsThinking(true);

    // Simulate Gemini streaming/thinking delay
    setTimeout(() => {
      const response = getSimulatedAIResponse(textToSend);
      const aiMsgId = (Date.now() + 1).toString();
      
      // Initialize empty AI message for streaming
      const initialAiMsg = {
        id: aiMsgId,
        sender: 'ai',
        text: '',
        confidence: response.confidence,
        sources: response.sources,
        chart: null,
        table: null
      };
      
      setIsThinking(false);
      setChatHistory(prev => [...prev, initialAiMsg]);

      // Stream words
      const words = response.text.split(' ');
      let currentWordIndex = 0;
      let currentText = '';
      
      const streamInterval = setInterval(() => {
        if (currentWordIndex < words.length) {
          currentText += (currentWordIndex === 0 ? '' : ' ') + words[currentWordIndex];
          setChatHistory(prev => 
            prev.map(msg => msg.id === aiMsgId ? { ...msg, text: currentText } : msg)
          );
          currentWordIndex++;
          // Scroll dynamically
          document.getElementById('dp-chat-anchor')?.scrollIntoView({ behavior: 'smooth' });
        } else {
          clearInterval(streamInterval);
          // Once text completes, inject tables/charts
          setChatHistory(prev => 
            prev.map(msg => msg.id === aiMsgId ? { ...msg, chart: response.chart, table: response.table } : msg)
          );
          setTimeout(() => {
            document.getElementById('dp-chat-anchor')?.scrollIntoView({ behavior: 'smooth' });
          }, 80);
        }
      }, 35);
    }, 1000);
  };

  return (
    <div className="dp-today-view animate-fade-in">

      {/* ── 1. Compact Business Operating Snapshot Strip (At Top of Page) ── */}
      <section className="dp-top-snapshot-strip">
        <div className="dp-kpis-grid dp-kpis-grid--single-line">
          {/* Card 1: Revenue */}
          <div className="dp-premium-kpi-card dp-kpi--revenue compact-kpi animate-slide-up dp-stagger-1">
            <span className="dp-kpi-title">{t('today.kpis.revenue')}</span>
            <strong className="dp-kpi-val">₹{(todayStats.sales || 0).toLocaleString('en-IN')}</strong>
          </div>

          {/* Card 2: Profit */}
          <div className="dp-premium-kpi-card dp-kpi--profit compact-kpi animate-slide-up dp-stagger-2">
            <span className="dp-kpi-title">{t('today.kpis.profit')}</span>
            <strong className={`dp-kpi-val ${netProfit >= 0 ? 'text-green' : 'text-red'}`}>
              ₹{netProfit.toLocaleString('en-IN')}
            </strong>
          </div>

          {/* Card 3: Expenses */}
          <div className="dp-premium-kpi-card dp-kpi--expenses compact-kpi animate-slide-up dp-stagger-3">
            <span className="dp-kpi-title">{t('today.kpis.expenses')}</span>
            <strong className="dp-kpi-val">₹{(todayStats.expenses || 0).toLocaleString('en-IN')}</strong>
          </div>

          {/* Card 4: Cash Drawer */}
          <div className="dp-premium-kpi-card dp-kpi--cash compact-kpi animate-slide-up dp-stagger-4">
            <span className="dp-kpi-title">{t('today.kpis.cash')}</span>
            <strong className="dp-kpi-val">₹{totalCashAsset.toLocaleString('en-IN')}</strong>
          </div>

          {/* Card 5: Pending Payments */}
          <div className="dp-premium-kpi-card dp-kpi--payments compact-kpi animate-slide-up dp-stagger-5">
            <span className="dp-kpi-title">{t('today.kpis.pending')}</span>
            <strong className="dp-kpi-val">₹{totalOutstanding.toLocaleString('en-IN')}</strong>
          </div>

          {/* Card 6: Inventory Health */}
          <div className="dp-premium-kpi-card dp-kpi--inventory compact-kpi animate-slide-up dp-stagger-5">
            <span className="dp-kpi-title">{t('today.kpis.stock_health')}</span>
            <strong className="dp-kpi-val">{inventoryHealthPct}%</strong>
          </div>
        </div>
      </section>

      {/* ── 2. Split Workspace Layout ── */}
      <div className="dp-split-workspace">
        
        {/* Left Column: Gemini AI Interactive Chat Workspace */}
        <div className="dp-workspace-main-column">
          
          {/* Incomplete Data / Skipped Import Banner */}
          {(localStorage.getItem('vyaparbuddy_import_skipped') === 'true' || 
            localStorage.getItem('vyaparbuddy_setup_skipped') === 'true' || 
            manualDataService.getRecords('products').length === 0) && (
            <div className="dp-incomplete-setup-banner animate-fade-in" style={{
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              borderRadius: '12px',
              padding: '16px 20px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: '260px' }}>
                <div style={{ fontSize: '26px' }}>⚠️</div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#F59E0B' }}>
                    {t('today.timeline.setup_incomplete', 'You skipped importing your business data')}
                  </h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#CBD5E1', lineHeight: '1.4' }}>
                    {t('today.timeline.setup_desc', 'Import your leftover products, customers, and opening balances to get accurate AI reports & stock alerts.')}
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button 
                  type="button" 
                  style={{
                    background: '#F59E0B',
                    color: '#050712',
                    border: 'none',
                    fontWeight: 800,
                    padding: '10px 18px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    whiteSpace: 'nowrap'
                  }}
                  onClick={() => setSidebarTab('import')}
                >
                  📥 {t('dashboard.nav.import_hub', 'Import Leftover Data')}
                </button>
              </div>
            </div>
          )}
          
          <section className="dp-workspace-hero">
            <h1 className="dp-workspace-greeting">{getGreeting(user.full_name?.split(' ')[0] || 'Owner')}</h1>
            <p className="dp-workspace-subtitle">{t('today.timeline.setup_desc')}</p>
          </section>

          <section className="dp-gemini-chat-workspace">
            <div className="dp-gemini-chat-box">
              {/* AI Console Header with Interactive Orb */}
              <div className="dp-ai-console-header">
                <div className="dp-ai-presence-box">
                  <span className={`dp-ai-orb-glow ${isThinking ? 'thinking' : ''}`}></span>
                  <div className="dp-ai-presence-meta">
                    <strong>{t('partner.ai_badge')}</strong>
                    <span className="status">{isThinking ? 'Scanning ledger accounts...' : 'Active Presence'}</span>
                  </div>
                </div>
                <div className="dp-ai-engine-badge">GEMINI 2.0</div>
              </div>

              {/* Messages list */}
              <div className="dp-chat-history">
                {chatHistory.length === 0 && (
                  <div className="dp-chat-intro">
                    <span>🤖</span>
                    <p>{t('partner.default_greeting')}</p>
                  </div>
                )}

                {chatHistory.map(msg => (
                  <div key={msg.id} className={`dp-chat-bubble dp-chat-bubble--${msg.sender}`}>
                    <div className="bubble-avatar">
                      {msg.sender === 'user' ? '👤' : '🤖'}
                    </div>
                    <div className="bubble-content">
                      <p className="bubble-text">{msg.text}</p>
                      {msg.chart && <div className="bubble-chart">{msg.chart}</div>}
                      {msg.table && <div className="bubble-table">{msg.table}</div>}
                      
                      {msg.sender === 'ai' && (
                        <div className="bubble-meta">
                          <span>🎯 {msg.confidence}</span>
                          <span>🔍 Source: {msg.sources}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isThinking && (
                  <div className="dp-chat-bubble dp-chat-bubble--ai dp-chat-bubble--thinking">
                    <div className="bubble-avatar">🤖</div>
                    <div className="bubble-content">
                      <div className="dp-skeleton-line" />
                      <div className="dp-skeleton-line short" />
                    </div>
                  </div>
                )}
                
                <div id="dp-chat-anchor" />
              </div>

              {/* Large Rounded Gemini Input */}
              <div className="dp-gemini-input-container">
                <span className="dp-search-brand-icon">🔍</span>
                <input
                  type="text"
                  className="dp-gemini-input"
                  placeholder={t('today.ask_placeholder')}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAskQuestion(inputText);
                  }}
                />
                <div className="dp-input-actions">
                  <button type="button" className="action-btn" title="Image upload" onClick={() => alert('Image attachments requires workspace premium subscription.')}>🖼️</button>
                  <button type="button" className="action-btn" title="Voice query" onClick={() => alert('Voice queries will utilize browser speech engines.')}>🎤</button>
                  <button 
                    type="button" 
                    className="action-submit-btn" 
                    onClick={() => handleAskQuestion(inputText)}
                    disabled={!inputText.trim()}
                  >
                    ➔
                  </button>
                </div>
              </div>
            </div>

            {/* Suggestion Chips */}
            <div className="dp-suggestion-chips-container">
              <button onClick={() => handleAskQuestion(t('today.suggested_questions.profit'))}>{t('today.suggested_questions.profit')}</button>
              <button onClick={() => handleAskQuestion(t('today.suggested_questions.loss'))}>{t('today.suggested_questions.loss')}</button>
              <button onClick={() => handleAskQuestion(t('today.suggested_questions.stock'))}>{t('today.suggested_questions.stock')}</button>
              <button onClick={() => handleAskQuestion(t('today.suggested_questions.customer'))}>{t('today.suggested_questions.customer')}</button>
              <button onClick={() => handleAskQuestion(t('today.suggested_questions.compare'))}>{t('today.suggested_questions.compare')}</button>
              <button onClick={() => handleAskQuestion(t('today.suggested_questions.summary'))}>{t('today.suggested_questions.summary')}</button>
            </div>
          </section>

        </div>

        {/* Right Column: Today's Action Items Timeline */}
        <div className="dp-workspace-sidebar-column">
          
          <section className="dp-today-business">
            <h2 className="dp-redesign-section-title">{t('today.timeline.title')}</h2>
            
            <div className="dp-sidebar-business-stack">
              {/* Complete Business Setup Checklist */}
              {localStorage.getItem('vyaparbuddy_setup_skipped') === 'true' && (
                <div className="dp-actionable-card card-setup-incomplete">
                  <div className="dp-actionable-header">
                    <h3>⚠️ {t('today.timeline.setup_incomplete')}</h3>
                    <span className="count-badge">Pending</span>
                  </div>
                  <div className="dp-actionable-body">
                    <p className="empty-nudge" style={{ textAlign: 'left', margin: '0 0 12px 0', padding: 0 }}>Configure these items to unlock full BI features:</p>
                    <div className="dp-tasks-mini-list">
                      <div className="dp-task-item" style={{ cursor: 'pointer' }} onClick={() => navigate('/onboarding')}>
                        <button className="dp-task-check-circle" style={{ borderColor: 'rgba(255,255,255,0.15)' }}>○</button>
                        <div className="dp-task-details">
                          <strong>Add your first product</strong>
                          <span>Enable inventory tracking</span>
                        </div>
                      </div>
                      <div className="dp-task-item" style={{ cursor: 'pointer' }} onClick={() => navigate('/onboarding')}>
                        <button className="dp-task-check-circle" style={{ borderColor: 'rgba(255,255,255,0.15)' }}>○</button>
                        <div className="dp-task-details">
                          <strong>Add monthly expenses</strong>
                          <span>Enable break-even analysis</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tasks list */}
              <div className="dp-actionable-card card-tasks">
                <div className="dp-actionable-header">
                  <h3>📋 {t('today.timeline.tasks')}</h3>
                  <span className="count-badge">{tasks.length}</span>
                </div>
                {tasks.length === 0 ? (
                  <p className="empty-nudge">All clean! No scheduled tasks today.</p>
                ) : (
                  <div className="dp-tasks-mini-list">
                    {tasks.map(t => (
                      <div key={t.id} className="dp-task-item">
                        <button className="dp-task-check-circle" onClick={() => handleCompleteTask(t.id, t.title)}>✓</button>
                        <div className="dp-task-details">
                          <strong>{t.title}</strong>
                          <span>Due: {t.due || 'Today'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pending Collections */}
              <div className="dp-actionable-card card-payments">
                <div className="dp-actionable-header">
                  <h3>⏳ {t('today.timeline.overdue')}</h3>
                  <span className="count-badge">Dues</span>
                </div>
                <div className="dp-actionable-body">
                  {totalOutstanding === 0 ? (
                    <p className="empty-nudge">No outstanding customer credits.</p>
                  ) : (
                    <div className="dp-dues-mini-list">
                      {manualDataService.getRecords('customers').filter(c => parseFloat(c.opening_balance) > 0).map(cust => (
                        <div key={cust.id} className="dp-due-row">
                          <div className="info">
                            <strong>{cust.customer_name}</strong>
                            <span>₹{parseFloat(cust.opening_balance).toLocaleString('en-IN')} pending</span>
                          </div>
                          <button 
                            className="dp-action-reminder-btn"
                            onClick={() => window.open(`https://wa.me/91${cust.phone}?text=Hello%20${cust.customer_name},%20this%20is%20a%20friendly%20payment%20reminder%20for%20Rs.%20${cust.opening_balance}.`)}
                          >
                            {t('today.timeline.remind')}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Inventory Alerts */}
              <div className="dp-actionable-card card-stock">
                <div className="dp-actionable-header">
                  <h3>📦 {t('today.timeline.low_stock')}</h3>
                  <span className="count-badge">{lowStockItems.length}</span>
                </div>
                <div className="dp-actionable-body">
                  {lowStockItems.length === 0 ? (
                    <p className="empty-nudge">All stocks are at healthy levels.</p>
                  ) : (
                    <div className="dp-stock-mini-list">
                      {lowStockItems.slice(0, 3).map(p => (
                        <div key={p.id} className="dp-stock-row">
                          <div className="info">
                            <strong>{p.product_name}</strong>
                            <span>Remaining: {p.stock_quantity} {p.unit || 'pcs'}</span>
                          </div>
                          <button className="dp-restock-btn" onClick={() => setActiveDrawer('purchase')}>{t('today.timeline.restock')}</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

        </div>

      </div>

    </div>
  );
}
