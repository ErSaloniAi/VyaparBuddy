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
import HealthRing from './HealthRing';
import GstTimelineCard from './GstTimelineCard';
import TransactionCardRow from './TransactionCardRow';
import AiChatboard from './AiChatboard';
import UndoToast from '../common/UndoToast';
import { useCountUp } from '../../hooks/useCountUp';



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

  const [liveKpis, setLiveKpis] = useState(null);
  const [dailyStatus, setDailyStatus] = useState(null);

  // CSV Upload & Parsing Handlers for Each Section
  const [csvUploadNotice, setCsvUploadNotice] = useState(null);
  const salesCsvInputRef = React.useRef(null);
  const expenseCsvInputRef = React.useRef(null);
  const inventoryCsvInputRef = React.useRef(null);
  const paymentsCsvInputRef = React.useRef(null);

  const handleSectionCsvUpload = (e, sectionType) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const text = evt.target?.result;
        if (typeof text !== 'string') return;

        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        if (lines.length < 1) {
          setCsvUploadNotice({ type: 'error', text: `Selected ${sectionType} CSV file is empty.` });
          return;
        }

        let importedCount = 0;
        const { saveEntry } = await import('../../services/dashboardService');
        const startIndex = (lines[0].toLowerCase().includes('type') || lines[0].toLowerCase().includes('amount') || lines[0].toLowerCase().includes('name') || lines[0].toLowerCase().includes('item')) ? 1 : 0;

        for (let i = startIndex; i < lines.length; i++) {
          const parts = lines[i].split(',').map(p => p.trim());
          if (parts.length < 2) continue;

          let entryType = sectionType;
          let amount = parseFloat(parts[1]) || parseFloat(parts[0]) || 0;
          let notes = parts[2] || parts[0] || `${sectionType.toUpperCase()} entry via CSV`;

          if (amount > 0) {
            await saveEntry(entryType === 'payment' ? 'sale' : entryType, amount, `${sectionType.toUpperCase()}: ${notes}`);
            importedCount++;
          }
        }

        // Mark the specific section completed
        const mapSectionKey = {
          sale: 'sales',
          expense: 'expenses',
          purchase: 'inventory',
          payment: 'payments'
        };
        handleMarkNoActivity(mapSectionKey[sectionType] || sectionType);

        setCsvUploadNotice({
          type: 'success',
          text: `🎉 Successfully imported ${importedCount} ${sectionType.toUpperCase()} record(s) from "${file.name}"!`
        });

        fetchDailyStatus();
      } catch (err) {
        setCsvUploadNotice({ type: 'error', text: `Failed to parse ${sectionType} CSV: ${err.message}` });
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset file input
  };


  const handleDownloadSampleCsv = () => {
    const csvContent = `Type,Amount,Category,Notes
Sale,5500,Sales,Counter cash sale
Sale,12000,Sales,Bulk order payment
Expense,850,Utilities,Electricity bill
Expense,1500,Salary,Helper daily wages
Purchase,9400,Inventory,Stock replenishment`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'VyaparBuddy_Today_Update_Sample.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const fetchDailyStatus = async () => {
    try {
      const { api } = await import('../../api/authService');
      const { data } = await api.get('/reports/daily-status/today/');
      if (data && data.success) {
        setDailyStatus(data);
      }
    } catch (err) {
      // Fallback
    }
  };


  const handleMarkNoActivity = async (section) => {
    try {
      const { api } = await import('../../api/authService');
      const { data } = await api.post('/reports/daily-status/mark-no-activity/', { section });
      if (data && data.success) {
        fetchDailyStatus();
      }
    } catch (err) {
      // Fallback
    }
  };

  React.useEffect(() => {
    window.scrollTo(0, 0);
    const fetchKpis = async () => {
      try {
        const { api } = await import('../../api/authService');
        const lang = i18n.language || 'en';
        const [kpiRes, biRes] = await Promise.allSettled([
          api.get('/dashboard/summary/'),
          api.get(`/ai/business-intelligence/?lang=${lang}`)
        ]);

        let combined = {};
        if (kpiRes.status === 'fulfilled' && kpiRes.value?.data) {
          combined = { ...kpiRes.value.data };
        }
        if (biRes.status === 'fulfilled' && biRes.value?.data) {
          combined.bi = biRes.value.data;
          if (biRes.value.data.today_actions) {
            combined.ai_action_items = biRes.value.data.today_actions.map(a => ({
              id: `bi-${a.category}-${Date.now()}`,
              title: a.title,
              type: a.category.toLowerCase(),
              priority: a.priority,
              due: a.reason,
              action_type: 'none',
              action_payload: {}
            }));
          }
        }
        setLiveKpis(combined);
      } catch (err) {
        // Fallback gracefully
      }
    };
    fetchKpis();
    fetchDailyStatus();
  }, [i18n.language]);

  // Stats summaries (prefer live backend KPIs if available)
  const salesVal = liveKpis ? parseFloat(liveKpis.sales_today) : (todayStats.sales || 0);
  const purchVal = liveKpis ? parseFloat(liveKpis.purchases_today) : (todayStats.purchases || 0);
  const expVal = liveKpis ? parseFloat(liveKpis.expenses_today) : (todayStats.expenses || 0);
  const netProfit = liveKpis ? parseFloat(liveKpis.net_cash_flow) : (salesVal - purchVal - expVal);
  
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

  // Dynamic computation of daily status sections and progress percentage
  const computedSections = useMemo(() => {
    const hasSalesEntry = todayEntries.some(e => e.type === 'sale') || salesVal > 0;
    const hasExpenseEntry = todayEntries.some(e => e.type === 'expense') || expVal > 0;
    const hasPurchaseEntry = todayEntries.some(e => e.type === 'purchase') || purchVal > 0 || products.length > 0;
    const hasCustomerPayments = totalOutstanding > 0 || manualDataService.getRecords('customers').length > 0;

    const sales = dailyStatus?.sections?.sales || (hasSalesEntry ? 'COMPLETED' : 'NOT_STARTED');
    const expenses = dailyStatus?.sections?.expenses || (hasExpenseEntry ? 'COMPLETED' : 'NOT_STARTED');
    const inventory = dailyStatus?.sections?.inventory || (hasPurchaseEntry ? 'COMPLETED' : 'NOT_STARTED');
    const payments = dailyStatus?.sections?.payments || (hasCustomerPayments ? 'COMPLETED' : 'NOT_STARTED');

    return { sales, expenses, inventory, payments };
  }, [dailyStatus, todayEntries, salesVal, expVal, purchVal, products, totalOutstanding]);

  const computedProgressPercentage = useMemo(() => {
    if (dailyStatus?.progress_percentage !== undefined && dailyStatus?.progress_percentage !== null) {
      return dailyStatus.progress_percentage;
    }
    const completedCount = Object.values(computedSections).filter(s => s === 'COMPLETED' || s === 'NO_ACTIVITY').length;
    return Math.round((completedCount / 4) * 100);
  }, [dailyStatus, computedSections]);


  // Welcome Nudge / Greeting Helper
  const getGreeting = (name) => {
    const hr = new Date().getHours();
    if (hr < 12) return t('today.greeting_morning', { name });
    if (hr < 17) return t('today.greeting_afternoon', { name });
    return t('today.greeting_evening', { name });
  };

  const handleAskQuestion = async (textToSend) => {
    if (!textToSend || !textToSend.trim()) return { text: '', confidence: '0%', sources: 'None' };

    let aiText = '';
    let confidence = '95% Authenticated Pipeline';
    let sources = 'VyaparBuddy Backend AI Engine';

    try {
      const { api } = await import('../../api/authService');
      const { data } = await api.post('/ai/chat/', {
        message: textToSend,
        context: {
          screen: 'today',
          active_tab: 'overview',
          language: i18n.language || 'en'
        }
      });

      if (data && (data.response || data.reply)) {
        aiText = data.response || data.reply;
        if (data.metadata && data.metadata.confidence) {
          confidence = `${Math.round(data.metadata.confidence * 100)}% Confidence (${data.metadata.input_script || 'semantic'})`;
        }
        if (data.metadata && data.metadata.sources) {
          sources = Array.isArray(data.metadata.sources) ? data.metadata.sources.join(', ') : data.metadata.sources;
        }
      } else {
        throw new Error('Invalid backend response');
      }
    } catch (err) {
      console.error('Backend AI service call failed:', err);
      const lang = i18n.language || 'en';
      aiText = lang === 'gu'
        ? "નેટવર્ક ક્ષતિ: સરવર સાથે સંપર્ક થઈ શક્યો નથી. કૃપા કરીને થોડીવાર પછી પ્રયત્ન કરો."
        : lang === 'hi'
        ? "नेटवर्क त्रुटि: सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।"
        : "Network error: Unable to connect to VyaparBuddy AI Engine. Please check your connection and try again.";
      confidence = "0% Network Failure";
    }

    return { text: aiText, confidence, sources };
  };


  return (
    <div className="dp-today-view animate-fade-in">

      {/* ── Daily Business Data Collection Progress Card ── */}
      <div style={{
        background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
        borderRadius: '16px',
        padding: '20px 24px',
        marginBottom: '24px',
        border: '1px solid #334155',
        color: '#F8FAFC',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>📅 Today's Business Update</span>
              <span style={{
                fontSize: '11px',
                padding: '2px 8px',
                borderRadius: '12px',
                background: computedProgressPercentage === 100 ? '#10B98120' : '#F59E0B20',
                color: computedProgressPercentage === 100 ? '#10B981' : '#F59E0B',
                border: `1px solid ${computedProgressPercentage === 100 ? '#10B98140' : '#F59E0B40'}`,
                fontWeight: 600
              }}>
                {computedProgressPercentage === 100 ? '✓ Completed' : `${computedProgressPercentage}% Completed`}
              </span>
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#94A3B8' }}>
              {computedProgressPercentage === 100
                ? "Your daily business data is fully updated! AI report will be delivered at 9:00 PM."
                : "Update today's activity via quick forms or CSV upload for accurate profit analysis and AI reports."}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '24px', fontWeight: 800, color: computedProgressPercentage === 100 ? '#10B981' : '#38BDF8' }}>
              {computedProgressPercentage}%
            </span>
          </div>

        </div>

        {/* CSV Upload Status Notice Banner */}
        {csvUploadNotice && (
          <div style={{
            margin: '0 0 12px 0',
            padding: '8px 14px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 500,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: csvUploadNotice.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            border: `1px solid ${csvUploadNotice.type === 'success' ? '#10B98140' : '#EF444440'}`,
            color: csvUploadNotice.type === 'success' ? '#34D399' : '#FCA5A5'
          }}>
            <span>{csvUploadNotice.text}</span>
            <button
              onClick={() => setCsvUploadNotice(null)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700 }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Progress Bar */}
        <div style={{ width: '100%', height: '10px', background: '#334155', borderRadius: '5px', overflow: 'hidden', marginBottom: '16px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
          <div style={{
            height: '100%',
            width: `${computedProgressPercentage}%`,
            background: computedProgressPercentage === 100
              ? 'linear-gradient(90deg, #10B981 0%, #059669 100%)'
              : computedProgressPercentage > 25
              ? 'linear-gradient(90deg, #38BDF8 0%, #6366F1 100%)'
              : '#F59E0B',
            transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)'
          }} />
        </div>

        {/* 4 Section Cards with Individual CSV & No Activity Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          {/* Sales Section */}

          <div style={{ background: '#0F172A', padding: '12px 14px', borderRadius: '10px', border: '1px solid #1E293B' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#CBD5E1' }}>🛒 Sales</span>
              <span style={{ fontSize: '11px', color: computedSections.sales === 'COMPLETED' ? '#10B981' : computedSections.sales === 'NO_ACTIVITY' ? '#94A3B8' : '#F59E0B' }}>
                {computedSections.sales === 'COMPLETED' ? '✓ Added' : computedSections.sales === 'NO_ACTIVITY' ? '➖ No Activity' : '⏳ Pending'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button onClick={() => setActiveDrawer('invoice')} style={{ flex: 1, padding: '5px 8px', fontSize: '11px', borderRadius: '6px', background: '#2563EB', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                + Add Sale
              </button>
              <input type="file" ref={salesCsvInputRef} accept=".csv" onChange={(e) => handleSectionCsvUpload(e, 'sale')} style={{ display: 'none' }} />
              <button onClick={() => salesCsvInputRef.current?.click()} style={{ padding: '5px 8px', fontSize: '11px', borderRadius: '6px', background: '#1D4ED8', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }} title="Upload Sales CSV">
                📁 CSV
              </button>
              <button
                onClick={() => handleMarkNoActivity('sales')}
                style={{
                  padding: '5px 8px',
                  fontSize: '11px',
                  borderRadius: '6px',
                  background: computedSections.sales === 'NO_ACTIVITY' ? '#10B98120' : '#334155',
                  color: computedSections.sales === 'NO_ACTIVITY' ? '#10B981' : '#94A3B8',
                  border: computedSections.sales === 'NO_ACTIVITY' ? '1px solid #10B98140' : 'none',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                {computedSections.sales === 'NO_ACTIVITY' ? '✓ No Sales' : 'No Sales'}
              </button>
            </div>
          </div>

          {/* Expenses Section */}
          <div style={{ background: '#0F172A', padding: '12px 14px', borderRadius: '10px', border: '1px solid #1E293B' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#CBD5E1' }}>💸 Expenses</span>
              <span style={{ fontSize: '11px', color: computedSections.expenses === 'COMPLETED' ? '#10B981' : computedSections.expenses === 'NO_ACTIVITY' ? '#94A3B8' : '#F59E0B' }}>
                {computedSections.expenses === 'COMPLETED' ? '✓ Added' : computedSections.expenses === 'NO_ACTIVITY' ? '➖ No Activity' : '⏳ Pending'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button onClick={() => setActiveDrawer('expense')} style={{ flex: 1, padding: '5px 8px', fontSize: '11px', borderRadius: '6px', background: '#EF4444', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                + Add Expense
              </button>
              <input type="file" ref={expenseCsvInputRef} accept=".csv" onChange={(e) => handleSectionCsvUpload(e, 'expense')} style={{ display: 'none' }} />
              <button onClick={() => expenseCsvInputRef.current?.click()} style={{ padding: '5px 8px', fontSize: '11px', borderRadius: '6px', background: '#DC2626', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }} title="Upload Expense CSV">
                📁 CSV
              </button>
              <button
                onClick={() => handleMarkNoActivity('expenses')}
                style={{
                  padding: '5px 8px',
                  fontSize: '11px',
                  borderRadius: '6px',
                  background: computedSections.expenses === 'NO_ACTIVITY' ? '#10B98120' : '#334155',
                  color: computedSections.expenses === 'NO_ACTIVITY' ? '#10B981' : '#94A3B8',
                  border: computedSections.expenses === 'NO_ACTIVITY' ? '1px solid #10B98140' : 'none',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                {computedSections.expenses === 'NO_ACTIVITY' ? '✓ No Expense' : 'No Expense'}
              </button>
            </div>
          </div>

          {/* Inventory Section */}
          <div style={{ background: '#0F172A', padding: '12px 14px', borderRadius: '10px', border: '1px solid #1E293B' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#CBD5E1' }}>📦 Inventory</span>
              <span style={{ fontSize: '11px', color: computedSections.inventory === 'COMPLETED' ? '#10B981' : computedSections.inventory === 'NO_ACTIVITY' ? '#94A3B8' : '#F59E0B' }}>
                {computedSections.inventory === 'COMPLETED' ? '✓ Updated' : computedSections.inventory === 'NO_ACTIVITY' ? '➖ No Changes' : '⏳ Pending'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button onClick={() => setSidebarTab('products')} style={{ flex: 1, padding: '5px 8px', fontSize: '11px', borderRadius: '6px', background: '#8B5CF6', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                Manage Stock
              </button>
              <input type="file" ref={inventoryCsvInputRef} accept=".csv" onChange={(e) => handleSectionCsvUpload(e, 'purchase')} style={{ display: 'none' }} />
              <button onClick={() => inventoryCsvInputRef.current?.click()} style={{ padding: '5px 8px', fontSize: '11px', borderRadius: '6px', background: '#7C3AED', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }} title="Upload Inventory CSV">
                📁 CSV
              </button>
              <button
                onClick={() => handleMarkNoActivity('inventory')}
                style={{
                  padding: '5px 8px',
                  fontSize: '11px',
                  borderRadius: '6px',
                  background: computedSections.inventory === 'NO_ACTIVITY' ? '#10B98120' : '#334155',
                  color: computedSections.inventory === 'NO_ACTIVITY' ? '#10B981' : '#94A3B8',
                  border: computedSections.inventory === 'NO_ACTIVITY' ? '1px solid #10B98140' : 'none',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                {computedSections.inventory === 'NO_ACTIVITY' ? '✓ No Changes' : 'No Changes'}
              </button>
            </div>
          </div>

          {/* Customer Payments Section */}
          <div style={{ background: '#0F172A', padding: '12px 14px', borderRadius: '10px', border: '1px solid #1E293B' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#CBD5E1' }}>💳 Payments</span>
              <span style={{ fontSize: '11px', color: computedSections.payments === 'COMPLETED' ? '#10B981' : computedSections.payments === 'NO_ACTIVITY' ? '#94A3B8' : '#F59E0B' }}>
                {computedSections.payments === 'COMPLETED' ? '✓ Recorded' : computedSections.payments === 'NO_ACTIVITY' ? '➖ No Dues' : '⏳ Pending'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button onClick={() => setSidebarTab('customers')} style={{ flex: 1, padding: '5px 8px', fontSize: '11px', borderRadius: '6px', background: '#10B981', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                Record Payment
              </button>
              <input type="file" ref={paymentsCsvInputRef} accept=".csv" onChange={(e) => handleSectionCsvUpload(e, 'payment')} style={{ display: 'none' }} />
              <button onClick={() => paymentsCsvInputRef.current?.click()} style={{ padding: '5px 8px', fontSize: '11px', borderRadius: '6px', background: '#059669', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }} title="Upload Payments CSV">
                📁 CSV
              </button>
              <button
                onClick={() => handleMarkNoActivity('payments')}
                style={{
                  padding: '5px 8px',
                  fontSize: '11px',
                  borderRadius: '6px',
                  background: computedSections.payments === 'NO_ACTIVITY' ? '#10B98120' : '#334155',
                  color: computedSections.payments === 'NO_ACTIVITY' ? '#10B981' : '#94A3B8',
                  border: computedSections.payments === 'NO_ACTIVITY' ? '1px solid #10B98140' : 'none',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                {computedSections.payments === 'NO_ACTIVITY' ? '✓ No Dues' : 'No Dues'}
              </button>
            </div>
          </div>
        </div>
      </div>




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
            <strong className="dp-kpi-val">
              ₹{(liveKpis?.expenses_today !== undefined ? liveKpis.expenses_today : (todayStats.expenses || 0)).toLocaleString('en-IN')}
            </strong>
          </div>

          {/* Card 4: Cash & Bank Liquidity */}
          <div className="dp-premium-kpi-card dp-kpi--cash compact-kpi animate-slide-up dp-stagger-4" title={`Cash: ₹${(liveKpis?.cash_balance || 0).toLocaleString('en-IN')} | Bank: ₹${(liveKpis?.bank_balance || 0).toLocaleString('en-IN')}`}>
            <span className="dp-kpi-title">Cash & Bank</span>
            <strong className="dp-kpi-val">
              ₹{(liveKpis?.total_liquidity !== undefined ? liveKpis.total_liquidity : totalCashAsset).toLocaleString('en-IN')}
            </strong>
          </div>

          {/* Card 5: Pending Receivables */}
          <div className="dp-premium-kpi-card dp-kpi--payments compact-kpi animate-slide-up dp-stagger-5">
            <span className="dp-kpi-title">{t('today.kpis.pending')}</span>
            <strong className="dp-kpi-val">
              ₹{(liveKpis?.total_receivables !== undefined ? liveKpis.total_receivables : totalOutstanding).toLocaleString('en-IN')}
            </strong>
          </div>

          {/* Card 6: Inventory Health Score */}
          <div className="dp-premium-kpi-card dp-kpi--inventory compact-kpi animate-slide-up dp-stagger-5">
            <span className="dp-kpi-title">{t('today.kpis.stock_health')}</span>
            <strong className="dp-kpi-val">
              {liveKpis?.inventory_health_score !== undefined ? liveKpis.inventory_health_score : inventoryHealthPct}%
            </strong>
          </div>
        </div>

        {/* ── Phase 2: Circular "Health Ring" Progress Indicators Strip ── */}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '16px',
          marginTop: '16px'
        }}>
          <HealthRing
            percentage={liveKpis?.gross_margin_pct || 85}
            label="Profit Margin"
            valText={`${liveKpis?.gross_margin_pct || 0}% Gross`}
            color="#10B981"
            subtext={`Net Margin: ${liveKpis?.net_margin_pct || 0}%`}
          />

          <HealthRing
            percentage={Math.max(10, 100 - Math.min(90, Math.round(((liveKpis?.total_receivables || 0) / 50000) * 100)))}
            label="Receivables Control"
            valText={`₹${(liveKpis?.total_receivables || 0).toLocaleString('en-IN')}`}
            color="#F59E0B"
            subtext={`${liveKpis?.top_overdue_customers?.length || 0} overdue parties`}
          />

          <HealthRing
            percentage={liveKpis?.inventory_health_score !== undefined ? liveKpis.inventory_health_score : 100}
            label="Inventory Stock Health"
            valText={liveKpis?.inventory_status || 'Healthy'}
            color={ (liveKpis?.inventory_health_score || 100) >= 80 ? '#10B981' : '#EF4444' }
            subtext={`${liveKpis?.low_stock_count || 0} items low stock`}
          />
        </div>

        {/* ── Phase 7: GST Compliance Timeline Card ── */}
        <GstTimelineCard onPrepareReport={() => setSidebarTab('reports')} />

        {/* ── Business Health Score & Overdue Receivables Summary Strip ── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '16px',
          marginTop: '16px'
        }}>

          {/* Business Health Score Gauge */}
          <div style={{
            background: '#0F172A',
            border: '1px solid #1E293B',
            borderRadius: '12px',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justify: 'space-between'
          }}>
            <div>
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Business Health Score
              </span>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '4px' }}>
                <strong style={{ fontSize: '28px', fontWeight: 800, color: (liveKpis?.business_health_score || 100) >= 80 ? '#10B981' : (liveKpis?.business_health_score || 100) >= 60 ? '#F59E0B' : '#EF4444' }}>
                  {liveKpis?.business_health_score !== undefined ? liveKpis.business_health_score : 100}/100
                </strong>
                <span style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '10px',
                  background: (liveKpis?.business_health_score || 100) >= 80 ? '#10B98120' : '#F59E0B20',
                  color: (liveKpis?.business_health_score || 100) >= 80 ? '#10B981' : '#F59E0B'
                }}>
                  {liveKpis?.health_band || 'Healthy'}
                </span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                Gross Margin: {liveKpis?.gross_margin_pct || 0}% | Net Margin: {liveKpis?.net_margin_pct || 0}%
              </div>
            </div>
            <div style={{ fontSize: '32px' }}>
              {(liveKpis?.business_health_score || 100) >= 80 ? '🟢' : (liveKpis?.business_health_score || 100) >= 60 ? '🟡' : '🔴'}
            </div>
          </div>

          {/* Top Overdue Receivables Highlight */}
          <div style={{
            background: '#0F172A',
            border: '1px solid #1E293B',
            borderRadius: '12px',
            padding: '16px 20px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Top Overdue Customers
              </span>
              <button onClick={() => setSidebarTab('customers')} style={{ background: 'none', border: 'none', color: '#38BDF8', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}>
                View All →
              </button>
            </div>
            {liveKpis?.top_overdue_customers && liveKpis.top_overdue_customers.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {liveKpis.top_overdue_customers.slice(0, 2).map(c => (
                  <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#CBD5E1' }}>
                    <span>👤 {c.name} ({c.phone})</span>
                    <strong style={{ color: '#FCA5A5' }}>₹{c.amount.toLocaleString('en-IN')}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '12px', color: '#64748B' }}>✓ No overdue customer balances!</div>
            )}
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

          {/* 🌟 Attraction Point: AI Business Advisor Chatboard Centerpiece */}
          {/* AiChatboard moved to top */}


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

              {/* AI Model Recommended Action Items */}
              <div className="dp-actionable-card card-tasks">
                <div className="dp-actionable-header">
                  <h3>🤖 AI Model Recommended Actions</h3>
                  <span className="count-badge" style={{ background: '#8B5CF620', color: '#8B5CF6', border: '1px solid #8B5CF640' }}>
                    {liveKpis?.ai_action_items ? liveKpis.ai_action_items.length : 0}
                  </span>
                </div>
                {liveKpis?.ai_action_items && liveKpis.ai_action_items.length > 0 ? (
                  <div className="dp-tasks-mini-list">
                    {liveKpis.ai_action_items.map(item => (
                      <div key={item.id} className="dp-task-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '6px', padding: '10px 12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                          <span style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: '6px',
                            background: item.priority === 'CRITICAL' ? '#EF444420' : item.priority === 'HIGH' ? '#F59E0B20' : '#3B82F620',
                            color: item.priority === 'CRITICAL' ? '#EF4444' : item.priority === 'HIGH' ? '#F59E0B' : '#3B82F6',
                            border: `1px solid ${item.priority === 'CRITICAL' ? '#EF444440' : item.priority === 'HIGH' ? '#F59E0B40' : '#3B82F640'}`
                          }}>
                            {item.priority} • {item.due}
                          </span>

                          {item.action_type === 'whatsapp_reminder' && (
                            <button
                              className="dp-action-reminder-btn"
                              style={{ padding: '3px 8px', fontSize: '11px' }}
                              onClick={() => window.open(`https://wa.me/91${item.action_payload.phone}?text=Hello%20${encodeURIComponent(item.action_payload.name)},%20this%20is%20a%20friendly%20payment%20reminder%20for%20Rs.%20${item.action_payload.amount}.`)}
                            >
                              💬 Remind
                            </button>
                          )}
                          {item.action_type === 'switch_tab_products' && (
                            <button
                              onClick={() => setSidebarTab('products')}
                              style={{ padding: '3px 8px', fontSize: '11px', borderRadius: '6px', background: '#8B5CF6', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                            >
                              📦 Stock
                            </button>
                          )}
                          {item.action_type === 'open_drawer_sale' && (
                            <button
                              onClick={() => setActiveDrawer('invoice')}
                              style={{ padding: '3px 8px', fontSize: '11px', borderRadius: '6px', background: '#2563EB', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                            >
                              ⚡ Add Sale
                            </button>
                          )}
                          {item.action_type === 'open_drawer_purchase' && (
                            <button
                              onClick={() => setActiveDrawer('purchase')}
                              style={{ padding: '3px 8px', fontSize: '11px', borderRadius: '6px', background: '#059669', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                            >
                              🛒 Pay Bill
                            </button>
                          )}
                          {item.action_type === 'open_drawer_expense' && (
                            <button
                              onClick={() => setActiveDrawer('expense')}
                              style={{ padding: '3px 8px', fontSize: '11px', borderRadius: '6px', background: '#EF4444', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                            >
                              💸 Expense
                            </button>
                          )}
                        </div>

                        <strong style={{ fontSize: '12px', color: '#F8FAFC', fontWeight: 600 }}>
                          {item.title}
                        </strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="empty-nudge">✨ All clean! No AI recommendations pending for today.</p>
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

              {/* AI Model Low Stock Forecast & Recommendations */}
              <div className="dp-actionable-card card-stock">
                <div className="dp-actionable-header">
                  <h3>🤖 AI Low Stock Recommendations</h3>
                  <span className="count-badge" style={{ background: '#EF444420', color: '#EF4444', border: '1px solid #EF444440' }}>
                    {liveKpis?.ai_low_stock_recommendations ? liveKpis.ai_low_stock_recommendations.length : 0}
                  </span>
                </div>
                <div className="dp-actionable-body">
                  {liveKpis?.ai_low_stock_recommendations && liveKpis.ai_low_stock_recommendations.length > 0 ? (
                    <div className="dp-stock-mini-list">
                      {liveKpis.ai_low_stock_recommendations.map(p => (
                        <div key={p.id} className="dp-stock-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '6px', padding: '10px 12px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                            <div className="info">
                              <strong style={{ fontSize: '13px', color: '#F8FAFC' }}>{p.product_name}</strong>
                              <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                                Stock: <b style={{ color: p.severity === 'CRITICAL' ? '#EF4444' : '#F59E0B' }}>{p.stock_quantity} {p.unit}</b> (Min: {p.min_stock})
                              </span>
                            </div>
                            <button
                              className="dp-restock-btn"
                              style={{ padding: '4px 10px', fontSize: '11px', fontWeight: 700 }}
                              onClick={() => setActiveDrawer('purchase')}
                            >
                              🛒 Restock
                            </button>
                          </div>

                          <div style={{
                            fontSize: '11px',
                            color: '#CBD5E1',
                            background: 'rgba(30, 41, 59, 0.6)',
                            padding: '6px 8px',
                            borderRadius: '6px',
                            width: '100%',
                            borderLeft: `3px solid ${p.severity === 'CRITICAL' ? '#EF4444' : '#F59E0B'}`
                          }}>
                            {p.ai_recommendation}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="empty-nudge">✨ All stock levels are healthy according to AI inventory analysis.</p>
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
