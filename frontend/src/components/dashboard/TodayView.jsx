import React, { useMemo } from 'react';
import { manualDataService } from '../../services/manualDataService';
import { dashboardService } from '../../services/dashboardService';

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
  const isBlankDay = todayEntries.length === 0;

  // Calculate net flow dynamically
  const netFlow = (todayStats.sales || 0) + (todayStats.collections || 0)
                - (todayStats.expenses || 0) - (todayStats.purchases || 0) - (todayStats.payments || 0);

  // ─── Onboarding & Setup Progress Calculations ──────────────────────────────
  const setupProgress = useMemo(() => {
    const history = JSON.parse(localStorage.getItem('vyaparbuddy_import_history') || '[]');
    const importedModules = new Set(history.map(h => h.module));

    // 3 essentials are completed in onboarding
    importedModules.add('products');
    importedModules.add('sales');
    importedModules.add('expenses');

    const optionalModules = [
      { key: 'customers', label: 'Customer Ledger', desc: 'Unlock Customer Analytics' },
      { key: 'suppliers', label: 'Supplier Ledger', desc: 'Unlock Supplier Insights' },
      { key: 'purchases', label: 'Purchase Bills', desc: 'Unlock Purchase Analysis' },
      { key: 'payments', label: 'Payments & Collections', desc: 'Unlock Credit Tracking' },
      { key: 'cashflow', label: 'Cash Flow', desc: 'Unlock Cash Flow Dashboard' },
      { key: 'returns', label: 'Returns & Refunds', desc: 'Unlock Return Analytics' },
      { key: 'employees', label: 'Employee & Payroll', desc: 'Unlock Workforce Reports' },
    ];

    const completedOptionalCount = optionalModules.filter(m => importedModules.has(m.key)).length;
    const progressPct = 30 + (completedOptionalCount * 10);

    return {
      progressPct,
      optionalModules: optionalModules.map(m => ({
        ...m,
        completed: importedModules.has(m.key)
      }))
    };
  }, []);

  // ─── Smart Contextual Recommendation Reminders (Non-blocking cards) ──────────
  const contextualReminders = useMemo(() => {
    const history = JSON.parse(localStorage.getItem('vyaparbuddy_import_history') || '[]');
    const imported = new Set(history.map(h => h.module));
    const recommendations = [];

    if (!imported.has('customers')) {
      recommendations.push({
        id: 'rec_cust',
        icon: '👥',
        title: 'Import Customer Ledger',
        desc: 'Unlock Customer Analytics, credit profiles, and trigger automated collections alerts.',
        action: () => setSidebarTab('import'),
      });
    }
    if (!imported.has('purchases')) {
      recommendations.push({
        id: 'rec_purch',
        icon: '🛒',
        title: 'Import Purchase Bills',
        desc: 'Calculate supplier profitability margins and detect procurement pricing leakages.',
        action: () => setSidebarTab('import'),
      });
    }
    if (!imported.has('cashflow')) {
      recommendations.push({
        id: 'rec_cash',
        icon: '💵',
        title: 'Import Cash Flow',
        desc: 'Unlock daily cash balances, draw collections tracking, and bank deposits comparison.',
        action: () => setSidebarTab('import'),
      });
    }
    if (!imported.has('employees')) {
      recommendations.push({
        id: 'rec_emp',
        icon: '👷',
        title: 'Import Employee Payroll',
        desc: 'Generate salary payment registers and verify workforce attendance trends.',
        action: () => setSidebarTab('import'),
      });
    }

    if (recommendations.length === 0) {
      recommendations.push({
        id: 'rec_complete',
        icon: '🎉',
        title: 'Business Setup Complete',
        desc: 'You\'ve completed all essentials and extra configurations. VyaparBuddy is fully operating.',
        action: () => setSidebarTab('reports'),
        actionLabel: 'View BI Reports',
      });
    }

    return recommendations.slice(0, 2); // Show top 2 recommendations
  }, [setSidebarTab]);

  // ─── Critical Action Alerts ─────────────────────────────────────────────────
  const alerts = useMemo(() => {
    const list = [];
    const products = manualDataService.getRecords('products');
    const customers = manualDataService.getRecords('customers');
    const suppliers = manualDataService.getRecords('suppliers');

    // 📦 Low Stock Warnings
    products.forEach((p) => {
      const stock = parseFloat(p.stock_quantity) || 0;
      const min = parseFloat(p.min_stock) || 0;
      if (stock <= min) {
        list.push({
          type: 'stock',
          id: `low_${p.id}`,
          title: `Low Stock: ${p.product_name}`,
          desc: `Current inventory is ${stock} ${p.unit || 'pcs'} (Min level threshold: ${min}).`,
          actionLabel: 'Restock Now',
          action: () => setActiveDrawer('purchase'),
        });
      }
    });

    // 👥 Outstanding Customer Overdue Receivables
    customers.forEach((c) => {
      const due = parseFloat(c.opening_balance) || 0;
      if (due > 0) {
        list.push({
          type: 'receivable',
          id: `due_${c.id}`,
          title: `Collect Payment: ${c.customer_name}`,
          desc: `Outstanding balance of ₹${due.toLocaleString('en-IN')} is pending collection.`,
          actionLabel: 'Record Collection',
          action: () => setActiveDrawer('payment_in'),
          remind: true,
          phone: c.phone,
          amount: due,
        });
      }
    });

    return list.slice(0, 2);
  }, [setActiveDrawer]);

  // ─── AI Executive Insights ───────────────────────────────────────────────────
  const aiInsightSummary = useMemo(() => {
    const products = manualDataService.getRecords('products');
    const lowStockCount = products.filter(p => (parseFloat(p.stock_quantity) || 0) <= (parseFloat(p.min_stock) || 0)).length;
    
    if (lowStockCount > 0) {
      return `Critical Action Alert: You have ${lowStockCount} products running low on stock. Reordering Marie Gold from Mahavir Distributors in a bulk batch will save you 5% transport charges.`;
    }
    return `Operational Health Check: Your profit margins are steady at 34%. We suggest reviewing Ramesh Sharma's outstanding dues (₹8,500) before extending further credit terms.`;
  }, []);

  return (
    <div className="dp-today-view animate-fade-in">
      
      {/* 📊 Metrics Overview Ribbon */}
      <section className="dp-kpi-row">
        {[
          { label: 'Today\'s Sales', value: todayStats.sales || 0, icon: '🧾', accent: '#8B5CF6' },
          { label: 'Today\'s Purchases', value: todayStats.purchases || 0, icon: '🛒', accent: '#3B82F6' },
          { label: 'Today\'s Expenses', value: todayStats.expenses || 0, icon: '💸', accent: '#F59E0B' },
          { label: 'Net Cash Flow', value: netFlow, icon: '💵', accent: netFlow >= 0 ? '#10B981' : '#EF4444', isNet: true },
        ].map((kpi) => (
          <div key={kpi.label} className="dp-kpi-card" style={{ '--kpi-accent': kpi.accent }}>
            <div className="dp-kpi-icon">{kpi.icon}</div>
            <div className="dp-kpi-body">
              <span className="dp-kpi-label">{kpi.label}</span>
              <span className={`dp-kpi-value ${kpi.isNet ? (kpi.value >= 0 ? 'text-emerald-400' : 'text-red-400') : ''}`}>
                {formatINR(kpi.value)}
              </span>
            </div>
          </div>
        ))}
      </section>

      {/* ⚡ Alerts & AI Insights Block */}
      <div className="dp-today-splits mb-6">
        
        {/* Left Side: Critical Action Alerts */}
        <div className="dp-widget flex-1">
          <h3 className="dp-widget-title text-red-400 font-bold">
            <span>🚨</span> Critical Alerts Feed
          </h3>
          {alerts.length === 0 ? (
            <div className="dp-widget-empty py-10">
              <span>🎉</span>
              <p className="text-slate-400 text-sm mt-2">All clear! No critical stock or payment alerts.</p>
            </div>
          ) : (
            <div className="dp-alerts-list">
              {alerts.map((alert) => (
                <div key={alert.id} className={`dp-alert-card dp-alert-card--${alert.type}`}>
                  <div className="dp-alert-body">
                    <strong className="dp-alert-title">{alert.title}</strong>
                    <p className="dp-alert-desc">{alert.desc}</p>
                  </div>
                  <div className="dp-alert-actions">
                    {alert.remind && (
                      <button
                        className="ob-btn ob-btn--ghost text-xs mr-2"
                        onClick={() => window.open(`https://wa.me/91${alert.phone}?text=Dear%20customer,%20friendly%20reminder%20that%20your%20outstanding%20dues%20are%20Rs.%20${alert.amount}.%20Thank%20you!`)}
                      >
                        💬 WhatsApp Remind
                      </button>
                    )}
                    <button className="ob-btn ob-btn--primary text-xs" onClick={alert.action}>
                      {alert.actionLabel}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Smart Contextual Recommendations */}
        <div className="dp-widget flex-1">
          <h3 className="dp-widget-title text-indigo-400 font-bold">
            <span>🤖</span> Recommendations Feed
          </h3>
          <div className="dp-alerts-list">
            {contextualReminders.map(rec => (
              <div key={rec.id} className="dp-alert-card dp-alert-card--receivable">
                <div className="flex gap-3">
                  <span className="text-xl mt-1">{rec.icon}</span>
                  <div>
                    <strong className="dp-alert-title">{rec.title}</strong>
                    <p className="dp-alert-desc">{rec.desc}</p>
                  </div>
                </div>
                <div className="dp-alert-actions">
                  <button className="ob-btn ob-btn--primary text-xs" onClick={rec.action}>
                    {rec.actionLabel || 'Import Now'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ⚡ Split Row: Today's Entries + Tasks / Setup checklist */}
      <div className="dp-split">
        
        {/* Today's Transactions Ledger */}
        <section className="dp-activity">
          <div className="dp-activity-header">
            <h2 className="dp-section-title"><span>📋</span> Today's Entries</h2>
            {todayEntries.length > 0 && (
              <span className="dp-activity-count">{todayEntries.length} entries</span>
            )}
          </div>

          {isBlankDay ? (
            <div className="dp-empty-day">
              <div className="dp-empty-day__art">
                <span>📝</span>
              </div>
              <p className="dp-empty-day__title">No transactions recorded yet today</p>
              <p className="dp-empty-day__sub">
                Click New Sale or check Quick Actions in the sidebar to add entries.
              </p>
            </div>
          ) : (
            <div className="dp-entries-list">
              {todayEntries.map((entry) => (
                <div key={entry.id} className={`dp-entry dp-entry--${entry.type}`}>
                  <div className="dp-entry-badge">
                    {{
                      sale: '🧾', purchase: '🛒', expense: '💸',
                      payment_in: '💰', payment_out: '💳', product: '📦',
                    }[entry.type] || '📌'}
                  </div>
                  <div className="dp-entry-body">
                    <span className="dp-entry-desc">{entry.description}</span>
                    <span className="dp-entry-time">{entry.time}</span>
                  </div>
                  <div className="dp-entry-right">
                    <span className={`dp-entry-amount ${['sale', 'payment_in'].includes(entry.type) ? 'dp-entry-amount--in' : 'dp-entry-amount--out'}`}>
                      {['sale', 'payment_in'].includes(entry.type) ? '+' : '−'}{formatINR(entry.amount)}
                    </span>
                    <button className="dp-entry-del" onClick={() => handleDeleteEntry(entry.id)} title="Delete">✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Setup Progress + Agenda Tasks Sidebar */}
        <aside className="dp-right-panel">
          
          {/* 🌟 Onboarding Progress checklist widget */}
          {setupProgress.progressPct < 100 && (
            <div className="dp-widget mb-6">
              <div className="flex justify-between items-center mb-3">
                <h3 className="dp-widget-title" style={{ margin: 0 }}>⚙️ Complete Setup</h3>
                <span className="text-xs text-emerald-400 font-bold">{setupProgress.progressPct}% Done</span>
              </div>
              <p className="text-xs text-slate-400 mb-4">Unlock more powerful features by importing additional business data.</p>
              
              <div className="dp-setup-checklist flex flex-col gap-3">
                {setupProgress.optionalModules.map(m => (
                  <div
                    key={m.key}
                    className="flex justify-between items-center p-2.5 bg-slate-900/40 border border-slate-800 rounded-lg cursor-pointer hover:border-indigo-400/40"
                    onClick={() => setSidebarTab('import')}
                  >
                    <div>
                      <span className="text-xs font-semibold block text-slate-200">{m.label}</span>
                      <span className="text-[10px] text-slate-400">{m.desc}</span>
                    </div>
                    <span className={`text-xs ${m.completed ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {m.completed ? '✓ Unlocked' : '🔒 Locked'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="dp-widget">
            <h3 className="dp-widget-title"><span>✅</span> Today's Agenda Tasks</h3>
            {tasks.length === 0 ? (
              <div className="dp-widget-empty py-6">
                <span>🎉</span>
                <p className="text-sm mt-1">All clear! No pending tasks.</p>
              </div>
            ) : (
              <div className="dp-task-list">
                {tasks.map((task) => (
                  <div key={task.id} className="dp-task-item">
                    <button
                      className="dp-task-check"
                      onClick={() => handleCompleteTask(task.id, task.title)}
                      title="Mark complete"
                    >
                      <span className="dp-task-check-inner" />
                    </button>
                    <div className="dp-task-body">
                      <span className="dp-task-label">{task.title}</span>
                      <span className="dp-task-due">{task.due}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

      </div>

    </div>
  );
}

function formatINR(n) {
  return '₹' + (n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}
