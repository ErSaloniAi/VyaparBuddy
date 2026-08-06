import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/authService';

export default function GlobalSearchBar({ setSidebarTab, setActiveDrawer, navigate }) {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [entityResults, setEntityResults] = useState({ customers: [], suppliers: [], products: [] });
  const [isLoading, setIsLoading] = useState(false);

  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
    };
  }, []);

  const toggleVoiceSearch = () => {
    if (isListening) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      setIsListening(false);
      return;
    }

    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert(t('partner.mic_not_supported', 'Voice recognition is not supported in this browser. Please use Chrome or Edge.'));
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    const currentLang = i18n.language || 'en';
    recognition.lang = currentLang.startsWith('gu') ? 'gu-IN' : currentLang.startsWith('hi') ? 'hi-IN' : 'en-IN';
    recognition.interimResults = true;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (e) => {
      let text = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
      }
      if (text) {
        setQuery(text);
        setIsOpen(true);
      }
    };
    recognition.onerror = (err) => {
      console.warn('[GlobalSearch] Voice recognition error:', err);
      setIsListening(false);
      if (err.error === 'not-allowed' || err.error === 'service-not-allowed') {
        alert(t('partner.mic_blocked', 'Microphone access was blocked. Please allow microphone permissions in your browser address bar.'));
      }
    };
    recognition.onend = () => setIsListening(false);

    try {
      recognition.start();
    } catch (err) {
      setIsListening(false);
    }
  };

  // Default navigation and action routes
  const staticItems = useMemo(() => [
    { id: 'nav-today', type: 'page', title: t('dashboard.search.nav_today', 'Today & Business Intelligence'), category: t('dashboard.search.cat_nav', 'Pages & Navigation'), icon: '📊', tab: 'dashboard' },
    { id: 'nav-customers', type: 'page', title: t('dashboard.search.nav_cust', 'Customer Ledgers & Dues'), category: t('dashboard.search.cat_nav', 'Pages & Navigation'), icon: '👥', tab: 'customers' },
    { id: 'nav-suppliers', type: 'page', title: t('dashboard.search.nav_supp', 'Supplier & Dealer Ledgers'), category: t('dashboard.search.cat_nav', 'Pages & Navigation'), icon: '🏬', tab: 'suppliers' },
    { id: 'nav-products', type: 'page', title: t('dashboard.search.nav_prod', 'Inventory Products & Stock'), category: t('dashboard.search.cat_nav', 'Pages & Navigation'), icon: '📦', tab: 'products' },
    { id: 'nav-reports', type: 'page', title: t('dashboard.search.nav_rep', 'BI Financial Reports & GST'), category: t('dashboard.search.cat_nav', 'Pages & Navigation'), icon: '📈', tab: 'reports' },
    { id: 'nav-settings', type: 'page', title: t('dashboard.search.nav_set', 'Business Profile & Settings'), category: t('dashboard.search.cat_nav', 'Pages & Navigation'), icon: '⚙️', tab: 'settings' },
    { id: 'nav-import', type: 'page', title: t('dashboard.search.nav_imp', 'Data Import Hub (Excel/CSV)'), category: t('dashboard.search.cat_nav', 'Pages & Navigation'), icon: '📥', tab: 'import' },

    { id: 'act-sale', type: 'action', title: t('dashboard.search.act_sale', 'Record New Sale / Create Invoice'), category: t('dashboard.search.cat_act', 'Quick Actions'), icon: '⚡', drawer: 'sale' },
    { id: 'act-purchase', type: 'action', title: t('dashboard.search.act_pur', 'Record Purchase Bill'), category: t('dashboard.search.cat_act', 'Quick Actions'), icon: '🛒', drawer: 'purchase' },
    { id: 'act-expense', type: 'action', title: t('dashboard.search.act_exp', 'Log Daily Expense Entry'), category: t('dashboard.search.cat_act', 'Quick Actions'), icon: '💸', drawer: 'expense' },
  ], [t]);

  // Fetch backend entities when query length >= 2
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setEntityResults({ customers: [], suppliers: [], products: [] });
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      const q = query.toLowerCase().trim();

      try {
        const [custRes, suppRes, prodRes] = await Promise.allSettled([
          api.get(`/customers/?search=${encodeURIComponent(q)}`),
          api.get(`/suppliers/?search=${encodeURIComponent(q)}`),
          api.get(`/products/?search=${encodeURIComponent(q)}`)
        ]);

        const customers = custRes.status === 'fulfilled' && custRes.value.data
          ? (custRes.value.data.results || custRes.value.data).slice(0, 3)
          : [];
        const suppliers = suppRes.status === 'fulfilled' && suppRes.value.data
          ? (suppRes.value.data.results || suppRes.value.data).slice(0, 3)
          : [];
        const products = prodRes.status === 'fulfilled' && prodRes.value.data
          ? (prodRes.value.data.results || prodRes.value.data).slice(0, 3)
          : [];

        setEntityResults({ customers, suppliers, products });
      } catch (err) {
        console.warn('Global search entity lookup error:', err);
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter static items based on query
  const filteredStatic = staticItems.filter(item => {
    if (!query.trim()) return true;
    const q = query.toLowerCase().trim();
    return item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
  });

  // Construct combined flat list for keyboard navigation
  const combinedResults = [];

  // 1. Pages & Actions
  filteredStatic.slice(0, 5).forEach(item => {
    combinedResults.push({ ...item, key: item.id });
  });

  // 2. Customers
  entityResults.customers.forEach(c => {
    combinedResults.push({
      id: `cust-${c.id}`,
      key: `cust-${c.id}`,
      type: 'entity-customer',
      title: c.customer_name || t('manual.fields.customer_name', 'Customer'),
      subtitle: `${t('manual.fields.phone', 'Phone')}: ${c.phone || 'N/A'} | ${t('today.kpis.dues', 'Pending Dues')}: ₹${c.opening_balance || 0}`,
      icon: '👤',
      tab: 'customers',
      entityData: c
    });
  });

  // 3. Suppliers
  entityResults.suppliers.forEach(s => {
    combinedResults.push({
      id: `supp-${s.id}`,
      key: `supp-${s.id}`,
      type: 'entity-supplier',
      title: s.supplier_name || t('manual.fields.supplier_name', 'Supplier'),
      subtitle: `${t('manual.fields.phone', 'Phone')}: ${s.phone || 'N/A'} | ${t('today.kpis.payables', 'Payables')}: ₹${s.opening_balance || 0}`,
      icon: '🏬',
      tab: 'suppliers',
      entityData: s
    });
  });

  // 4. Products
  entityResults.products.forEach(p => {
    combinedResults.push({
      id: `prod-${p.id}`,
      key: `prod-${p.id}`,
      type: 'entity-product',
      title: p.product_name || t('manual.fields.product_name', 'Product'),
      subtitle: `${t('manual.fields.sku', 'SKU')}: ${p.sku || 'N/A'} | ${t('manual.fields.selling_price', 'Price')}: ₹${p.selling_price || 0}`,
      icon: '📦',
      tab: 'products',
      entityData: p
    });
  });

  // 5. Ask VyaparBuddy AI Option
  if (query.trim()) {
    combinedResults.push({
      id: 'ai-query',
      key: 'ai-query',
      type: 'ai-query',
      title: `${t('dashboard.search.ask_ai', 'Ask VyaparBuddy AI')}: "${query}"`,
      subtitle: t('dashboard.search.ai_sub', 'Executes live semantic business intelligence query'),
      icon: '🤖',
      queryText: query
    });
  }

  // Handle execution of selected item
  const handleSelectItem = (item) => {
    setIsOpen(false);
    setQuery('');

    if (item.type === 'page') {
      setSidebarTab(item.tab);
    } else if (item.type === 'action') {
      setActiveDrawer(item.drawer);
    } else if (item.type.startsWith('entity-')) {
      setSidebarTab(item.tab);
    } else if (item.type === 'ai-query') {
      setSidebarTab('dashboard');
      // Trigger AI input in TodayView
      setTimeout(() => {
        const geminiInput = document.querySelector('.dp-gemini-input');
        if (geminiInput) {
          geminiInput.value = item.queryText;
          geminiInput.dispatchEvent(new Event('input', { bubbles: true }));
          const submitBtn = document.querySelector('.action-submit-btn');
          if (submitBtn) submitBtn.click();
        }
      }, 300);
    }
  };

  // Keyboard navigation inside search dropdown
  const handleKeyDown = (e) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % Math.max(1, combinedResults.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + combinedResults.length) % Math.max(1, combinedResults.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (combinedResults.length > 0 && selectedIndex < combinedResults.length) {
        handleSelectItem(combinedResults[selectedIndex]);
      } else if (query.trim()) {
        handleSelectItem({ type: 'ai-query', queryText: query });
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className="dp-global-search-wrapper" ref={searchRef}>
      <div className="dp-global-search">
        <span className="dp-search-icon">🔍</span>
        <input
          ref={inputRef}
          id="global-search-input"
          type="text"
          placeholder={t('dashboard.search.placeholder', 'Search ledgers, products, queries (Ctrl+F)...')}
          className="dp-search-input"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setSelectedIndex(0);
          }}
          onKeyDown={handleKeyDown}
        />
        {query && (
          <button
            type="button"
            className="dp-search-clear-btn"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
            }}
            title={t('common.clear_search', 'Clear search')}
          >
            ✕
          </button>
        )}
        <button
          type="button"
          onClick={toggleVoiceSearch}
          title={isListening ? 'Stop Listening' : 'Voice Search (Speak in English, Hindi, or Gujarati)'}
          style={{
            background: isListening ? '#22C55E' : 'transparent',
            color: isListening ? '#FFF' : '#94A3B8',
            border: isListening ? '1px solid #16A34A' : 'none',
            borderRadius: '6px',
            padding: '2px 6px',
            cursor: 'pointer',
            fontSize: '14px',
            marginRight: '6px',
            transition: 'all 180ms ease'
          }}
        >
          🎤
        </button>
        <span className="dp-search-shortcut-badge">Ctrl+F</span>
      </div>

      {/* Floating Search Results Dropdown */}
      {isOpen && (
        <div className="dp-search-dropdown-overlay animate-fade-in">
          {isLoading && (
            <div className="dp-search-loading-bar">
              <span>{t('dashboard.search.searching', 'Searching ledgers & stock...')}</span>
            </div>
          )}

          {combinedResults.length === 0 ? (
            <div className="dp-search-empty-state">
              <p>{t('dashboard.search.no_matches', 'No direct matches found for "{{query}}".', { query })}</p>
              {query.trim() && (
                <button
                  type="button"
                  className="dp-search-ai-btn"
                  onClick={() => handleSelectItem({ type: 'ai-query', queryText: query })}
                >
                  🤖 {t('dashboard.search.ask_ai', 'Ask VyaparBuddy AI')} "{query}"
                </button>
              )}
            </div>
          ) : (
            <div className="dp-search-results-list">
              {combinedResults.map((item, index) => (
                <div
                  key={item.key}
                  className={`dp-search-result-item ${index === selectedIndex ? 'selected' : ''}`}
                  onMouseEnter={() => setSelectedIndex(index)}
                  onClick={() => handleSelectItem(item)}
                >
                  <span className="result-icon">{item.icon}</span>
                  <div className="result-info">
                    <span className="result-title">{item.title}</span>
                    {item.subtitle && <span className="result-subtitle">{item.subtitle}</span>}
                  </div>
                  {item.category && <span className="result-category-tag">{item.category}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
