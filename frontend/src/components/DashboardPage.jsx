import { useState, useEffect, useRef, useCallback } from "react";
import "./DashboardPage.css";

/* ─── helpers ─────────────────────────────────────────── */
const today = () => new Date().toISOString().split("T")[0];
const ts    = () => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
const fmtINR = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const uid   = () => Math.random().toString(36).slice(2, 9);
const STORAGE_KEY = "vyapar_data_v1";

const CATEGORIES = ["Sarees","Kurtis","Lehengas","Dupattas","Ethnic Dresses","Western Wear","Accessories","Other"];
const EXP_CATS   = ["Staff Salary","Shop Rent","Transport","Electricity","Marketing & Ads","Packaging","Maintenance","Miscellaneous"];
const PAY_MODES  = ["Cash","UPI","Card","Cheque","Credit/Pending"];
const SUPPLIERS  = ["ABC Textiles, Surat","XYZ Fashion, Ahmedabad","Surat Weaves Co.","Metro Denim Mills","Northline Apparel","Other"];

/* ─── initial state ────────────────────────────────────── */
const INIT = {
  business: { name: "Saloni Textiles", owner: "Saloni", gstin: "", address: "", city: "Ahmedabad", phone: "", email: "" },
  products: [],
  customers: [],
  suppliers: [],
  sales: [],
  expenses: [],
  purchases: [],
  payments: [],
  chatHistory: [],
  monthlyTargets: { revenue: 0, profit: 0, orders: 0 },
  fixedExpenses: { rent: 0, salary: 0 },
};

function loadState() {
  try { return { ...INIT, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) }; }
  catch { return INIT; }
}

/* ═══════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════ */
export default function DashboardPage() {
  const [data, setData]           = useState(loadState);
  const [view, setView]           = useState("overview");
  const [modal, setModal]         = useState(null);   // string key
  const [histFilter, setHistFilter] = useState("all");
  const [chatInput, setChatInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const chatEndRef = useRef(null);

  // persist
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [data.chatHistory]);

  /* ─── mutators ─────────────────────────────────────────── */
  const push = (key, item) =>
    setData(d => ({ ...d, [key]: [{ ...item, id: uid(), createdAt: new Date().toISOString() }, ...d[key]] }));

  const remove = (key, id) =>
    setData(d => ({ ...d, [key]: d[key].filter(x => x.id !== id) }));

  const updateBusiness = (patch) =>
    setData(d => ({ ...d, business: { ...d.business, ...patch } }));

  const updateTargets = (patch) =>
    setData(d => ({ ...d, monthlyTargets: { ...d.monthlyTargets, ...patch } }));

  const updateFixed = (patch) =>
    setData(d => ({ ...d, fixedExpenses: { ...d.fixedExpenses, ...patch } }));

  /* ─── KPI calculations ─────────────────────────────────── */
  const todayStr = today();
  const thisMonth = todayStr.slice(0, 7);

  const todaySales   = data.sales.filter(s => s.date === todayStr);
  const monthSales   = data.sales.filter(s => s.date?.startsWith(thisMonth));
  const todayExp     = data.expenses.filter(e => e.date === todayStr);
  const monthExp     = data.expenses.filter(e => e.date?.startsWith(thisMonth));

  const todayRevenue = todaySales.reduce((a, s) => a + (s.qty * s.price), 0);
  const monthRevenue = monthSales.reduce((a, s) => a + (s.qty * s.price), 0);
  const todayCOGS    = todaySales.reduce((a, s) => a + (s.qty * (s.costPrice || 0)), 0);
  const monthCOGS    = monthSales.reduce((a, s) => a + (s.qty * (s.costPrice || 0)), 0);
  const todayExpAmt  = todayExp.reduce((a, e) => a + Number(e.amount), 0);
  const monthExpAmt  = monthExp.reduce((a, e) => a + Number(e.amount), 0)
                      + Number(data.fixedExpenses.rent || 0)
                      + Number(data.fixedExpenses.salary || 0);
  const todayProfit  = todayRevenue - todayCOGS - todayExpAmt;
  const monthProfit  = monthRevenue - monthCOGS - monthExpAmt;
  const todayOrders  = todaySales.length;
  const monthOrders  = monthSales.length;
  const avgBill      = todayOrders ? (todayRevenue / todayOrders) : 0;
  const pendingAmt   = data.payments.filter(p => p.type === "receivable" && !p.received)
                                     .reduce((a, p) => a + Number(p.amount), 0);

  // health score
  const profitMargin = monthRevenue ? (monthProfit / monthRevenue) * 100 : 0;
  const targetHit    = data.monthlyTargets.revenue
    ? Math.min(100, (monthRevenue / data.monthlyTargets.revenue) * 100) : 50;
  const healthScore  = Math.round((Math.min(100, profitMargin * 2.5) * 0.3)
    + (targetHit * 0.3) + (pendingAmt < 10000 ? 80 : 50) * 0.2 + 70 * 0.2);

  /* ─── AI chat ──────────────────────────────────────────── */
  const buildContext = useCallback(() => {
    const recentSales = data.sales.slice(0, 20).map(s =>
      `${s.date}: ${s.product} x${s.qty} @ ₹${s.price} (${s.customer || "walk-in"})`).join("\n");
    const recentExp = data.expenses.slice(0, 10).map(e =>
      `${e.date}: ${e.category} ₹${e.amount}`).join("\n");
    return `You are VyaparBuddy AI, a smart business advisor for Indian SME retail businesses. 
Business: ${data.business.name}, ${data.business.city}.
Today's Revenue: ₹${todayRevenue}, Profit: ₹${todayProfit}, Orders: ${todayOrders}.
Month Revenue: ₹${monthRevenue}, Month Profit: ₹${monthProfit}.
Pending Receivables: ₹${pendingAmt}.
Health Score: ${healthScore}/100.
Recent Sales:\n${recentSales || "No sales yet."}\nRecent Expenses:\n${recentExp || "No expenses yet."}
Products in catalogue: ${data.products.length}. Customers: ${data.customers.length}.
Answer in concise, practical business advice. Use ₹ for Indian Rupees. Be specific with numbers.`;
  }, [data, todayRevenue, todayProfit, todayOrders, monthRevenue, monthProfit, pendingAmt, healthScore]);

  const sendChat = async () => {
    const q = chatInput.trim();
    if (!q || aiLoading) return;
    const userMsg = { role: "user", content: q, ts: ts() };
    setData(d => ({ ...d, chatHistory: [...d.chatHistory, userMsg] }));
    setChatInput("");
    setAiLoading(true);
    try {
      const messages = [
        { role: "user", content: buildContext() },
        ...data.chatHistory.slice(-8).map(m => ({ role: m.role === "ai" ? "assistant" : "user", content: m.content })),
        { role: "user", content: q },
      ];
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1000, messages }),
      });
      const json = await res.json();
      const reply = json.content?.[0]?.text || "Sorry, I couldn't process that. Please try again.";
      setData(d => ({ ...d, chatHistory: [...d.chatHistory, { role: "ai", content: reply, ts: ts() }] }));
    } catch {
      setData(d => ({ ...d, chatHistory: [...d.chatHistory, { role: "ai", content: "Connection error. Please check your API key and try again.", ts: ts() }] }));
    }
    setAiLoading(false);
  };

  /* ─── history list ─────────────────────────────────────── */
  const allHistory = [
    ...data.sales.map(x => ({ ...x, _type: "sale", _label: `Sale: ${x.product}`, _amt: x.qty * x.price, _color: "sale" })),
    ...data.expenses.map(x => ({ ...x, _type: "expense", _label: `Expense: ${x.category}`, _amt: x.amount, _color: "expense" })),
    ...data.purchases.map(x => ({ ...x, _type: "purchase", _label: `Purchase: ${x.product}`, _amt: x.totalAmount, _color: "stock" })),
    ...data.payments.map(x => ({ ...x, _type: "payment", _label: `Payment: ${x.party}`, _amt: x.amount, _color: "payment" })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const filteredHistory = histFilter === "all" ? allHistory : allHistory.filter(x => x._type === histFilter);

  /* ─── close modal on Escape ────────────────────────────── */
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") setModal(null); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  /* ═══════════════════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════════════════ */
  return (
    <div className="db-root">
      {/* ── SIDEBAR ── */}
      <aside className="db-sidebar">
        <div className="sb-brand">
          <div className="sb-logo">VB</div>
          <div className="sb-brand-text">
            <div className="sb-name">VyaparBuddy</div>
            <div className="sb-tagline">Business AI</div>
          </div>
        </div>

        <div className="sb-section-label">Main</div>
        <div className="sb-nav">
          {[
            { key: "overview",  icon: "📊", label: "Overview" },
            { key: "daily",     icon: "📝", label: "Daily Entry" },
            { key: "stock",     icon: "📦", label: "Inventory" },
            { key: "customers", icon: "👥", label: "Customers" },
            { key: "payments",  icon: "💰", label: "Payments" },
          ].map(n => (
            <button key={n.key} className={`sb-item ${view === n.key ? "active" : ""}`} onClick={() => setView(n.key)}>
              <span className="sb-icon">{n.icon}</span> {n.label}
            </button>
          ))}
        </div>

        <div className="sb-section-label">Intelligence</div>
        <div className="sb-nav">
          {[
            { key: "ai",      icon: "🤖", label: "AI Assistant", badge: data.chatHistory.filter(m => m.role === "ai").length || null },
            { key: "history", icon: "🕐", label: "History", badge: allHistory.length || null },
            { key: "setup",   icon: "⚙️", label: "Business Setup" },
          ].map(n => (
            <button key={n.key} className={`sb-item ${view === n.key ? "active" : ""}`} onClick={() => setView(n.key)}>
              <span className="sb-icon">{n.icon}</span> {n.label}
              {n.badge ? <span className="sb-badge">{n.badge}</span> : null}
            </button>
          ))}
        </div>

        <div className="sb-user">
          <div className="sb-avatar">{data.business.owner?.[0] || "S"}</div>
          <div>
            <div className="sb-user-name">{data.business.owner || "Owner"}</div>
            <div className="sb-user-role">{data.business.city || "Ahmedabad"}</div>
          </div>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <div className="db-main">
        {/* HEADER */}
        <header className="db-header">
          <div className="dh-left">
            <div className="dh-title">
              {view === "overview" && "Dashboard Overview"}
              {view === "daily"    && "Daily Entry"}
              {view === "stock"    && "Inventory & Stock"}
              {view === "customers"&& "Customer Management"}
              {view === "payments" && "Payments & Cash Flow"}
              {view === "ai"       && "AI Business Assistant"}
              {view === "history"  && "Transaction History"}
              {view === "setup"    && "Business Setup"}
            </div>
            <div className="dh-breadcrumb">
              {data.business.name} · {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </div>
          </div>
          <div className="dh-right">
            <span className="dh-date-badge">📅 {todayStr}</span>
            <div className="dh-btn" title="Alerts">
              🔔 {pendingAmt > 0 && <span className="dh-notif-dot" />}
            </div>
            <button className="dh-add-btn" onClick={() => setModal("quickSale")}>＋ Add Sale</button>
          </div>
        </header>

        <div className="db-content">
          {/* ═══════════ OVERVIEW ═══════════ */}
          {view === "overview" && (
            <>
              {/* Quick actions */}
              <div className="quick-actions">
                {[
                  { icon: "🛍️", label: "Record Sale", sub: "Add today's sale", action: "quickSale" },
                  { icon: "💸", label: "Add Expense", sub: "Log any expense",  action: "addExpense" },
                  { icon: "📥", label: "Stock Purchase", sub: "Add purchased stock", action: "addPurchase" },
                  { icon: "💳", label: "Payment In", sub: "Customer paid you", action: "addPayment" },
                ].map(q => (
                  <div key={q.action} className="qa-card" onClick={() => setModal(q.action)}>
                    <div className="qa-icon">{q.icon}</div>
                    <div className="qa-label">{q.label}</div>
                    <div className="qa-sub">{q.sub}</div>
                  </div>
                ))}
              </div>

              {/* KPI Cards */}
              <div className="kpi-row">
                <div className="kpi-card" style={{"--accent":"var(--violet)"}}>
                  <div className="kpi-icon">💰</div>
                  <div className="kpi-label">Today's Revenue</div>
                  <div className="kpi-value">{fmtINR(todayRevenue)}</div>
                  <div className="kpi-delta">
                    <span className={monthRevenue ? "delta-up" : "delta-neutral"}>
                      Month: {fmtINR(monthRevenue)}
                    </span>
                  </div>
                </div>
                <div className="kpi-card" style={{"--accent":"var(--teal)"}}>
                  <div className="kpi-icon">📈</div>
                  <div className="kpi-label">Today's Net Profit</div>
                  <div className="kpi-value">{fmtINR(todayProfit)}</div>
                  <div className="kpi-delta">
                    <span className={todayRevenue ? (todayProfit/todayRevenue*100).toFixed(1)+"% margin" : "No sales yet"}>{todayRevenue ? (todayProfit/todayRevenue*100).toFixed(1)+"% margin" : "No sales yet"}</span>
                  </div>
                </div>
                <div className="kpi-card" style={{"--accent":"var(--amber)"}}>
                  <div className="kpi-icon">🧾</div>
                  <div className="kpi-label">Orders Today</div>
                  <div className="kpi-value">{todayOrders}</div>
                  <div className="kpi-delta delta-neutral">Avg bill: {fmtINR(avgBill)}</div>
                </div>
                <div className="kpi-card" style={{"--accent":"var(--rose)"}}>
                  <div className="kpi-icon">⏳</div>
                  <div className="kpi-label">Pending Collections</div>
                  <div className="kpi-value">{fmtINR(pendingAmt)}</div>
                  <div className="kpi-delta delta-down">{data.payments.filter(p => p.type === "receivable" && !p.received).length} overdue entries</div>
                </div>
              </div>

              {/* Health + Activity */}
              <div className="two-col">
                {/* Health Score */}
                <div className="panel">
                  <div className="panel-head">
                    <div>
                      <div className="panel-title">Business Health Score</div>
                      <div className="panel-sub">Weighted score across 5 operational dimensions</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" }}>
                    {/* SVG Ring */}
                    <div className="health-score-ring">
                      <svg width="130" height="130" viewBox="0 0 130 130">
                        <circle cx="65" cy="65" r="54" fill="none" stroke="var(--line2)" strokeWidth="12" />
                        <circle cx="65" cy="65" r="54" fill="none" stroke={healthScore >= 75 ? "var(--teal)" : healthScore >= 50 ? "var(--amber)" : "var(--rose)"}
                          strokeWidth="12" strokeLinecap="round"
                          strokeDasharray={`${2 * Math.PI * 54}`}
                          strokeDashoffset={`${2 * Math.PI * 54 * (1 - healthScore / 100)}`} />
                      </svg>
                      <div className="health-score-center">
                        <div className="health-score-num">{healthScore}</div>
                        <div className="health-score-label">/100</div>
                      </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      {[
                        { label: "Sales Growth",     score: Math.min(100, targetHit),                           color: "var(--violet)" },
                        { label: "Profit Margin",    score: Math.min(100, profitMargin * 2.5),                   color: "var(--teal)" },
                        { label: "Inventory Health", score: data.products.length > 0 ? 74 : 30,                  color: "var(--amber)" },
                        { label: "Customer Retention", score: data.customers.length > 0 ? 80 : 40,              color: "var(--vl)" },
                        { label: "Payment Recovery", score: pendingAmt < 5000 ? 92 : pendingAmt < 20000 ? 70 : 45, color: "var(--rose)" },
                      ].map(d => (
                        <div key={d.label} className="mini-bar-row" style={{ marginBottom: 10 }}>
                          <div className="mini-bar-label">{d.label}</div>
                          <div className="mini-bar-track">
                            <div className="mini-bar-fill" style={{ width: `${Math.round(d.score)}%`, background: d.color }} />
                          </div>
                          <div className="mini-bar-pct">{Math.round(d.score)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Month progress */}
                  {data.monthlyTargets.revenue > 0 && (
                    <div style={{ marginTop: 18, padding: "14px 16px", background: "var(--paper)", borderRadius: 10 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 12 }}>
                        <span style={{ color: "var(--muted)" }}>Monthly Revenue Target Progress</span>
                        <span style={{ fontWeight: 700, color: "var(--vd)" }}>
                          {fmtINR(monthRevenue)} / {fmtINR(data.monthlyTargets.revenue)}
                        </span>
                      </div>
                      <div className="mini-bar-track" style={{ height: 10 }}>
                        <div className="mini-bar-fill" style={{ width: `${Math.min(100, (monthRevenue / data.monthlyTargets.revenue) * 100)}%`, background: "var(--violet)" }} />
                      </div>
                      <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 5 }}>
                        {Math.min(100, (monthRevenue / data.monthlyTargets.revenue) * 100).toFixed(1)}% achieved
                      </div>
                    </div>
                  )}
                </div>

                {/* Recent Activity */}
                <div className="panel">
                  <div className="panel-head">
                    <div className="panel-title">Recent Activity</div>
                    <button className="panel-action" onClick={() => setView("history")}>View All →</button>
                  </div>
                  <div className="panel-sub">Latest transactions across all categories</div>
                  {allHistory.length === 0 ? (
                    <div className="empty-state" style={{ padding: 24 }}>
                      <div className="empty-icon">📋</div>
                      <div className="empty-title">No transactions yet</div>
                      <div className="empty-sub">Use Quick Actions above to record your first sale or expense.</div>
                    </div>
                  ) : (
                    <div className="activity-feed">
                      {allHistory.slice(0, 7).map(item => (
                        <div key={item.id} className="activity-item">
                          <div className={`activity-dot ${item._color}`}>
                            {item._type === "sale" ? "🛍️" : item._type === "expense" ? "💸" : item._type === "purchase" ? "📦" : "💳"}
                          </div>
                          <div className="activity-text">
                            <div className="at-primary">{item._label}</div>
                            <div className="at-secondary">{item.date} {item.customer ? `· ${item.customer}` : ""}</div>
                          </div>
                          <div className={`activity-amount ${item._type === "expense" || item._type === "purchase" ? "delta-down" : "delta-up"}`}>
                            {item._type === "expense" || item._type === "purchase" ? "-" : "+"}{fmtINR(item._amt)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Month P&L Summary */}
              <div className="panel">
                <div className="panel-title">Month P&L Summary — {new Date().toLocaleString("en-IN", { month: "long", year: "numeric" })}</div>
                <div className="panel-sub">Live profit & loss calculated from all entries this month</div>
                <div className="stat-row">
                  <div className="stat-cell">
                    <div className="stat-cell-label">Gross Revenue</div>
                    <div className="stat-cell-value" style={{ color: "var(--teal)" }}>{fmtINR(monthRevenue)}</div>
                  </div>
                  <div className="stat-cell">
                    <div className="stat-cell-label">Cost of Goods</div>
                    <div className="stat-cell-value" style={{ color: "var(--rose)" }}>−{fmtINR(monthCOGS)}</div>
                  </div>
                  <div className="stat-cell">
                    <div className="stat-cell-label">Total Expenses</div>
                    <div className="stat-cell-value" style={{ color: "var(--rose)" }}>−{fmtINR(monthExpAmt)}</div>
                  </div>
                  <div className="stat-cell">
                    <div className="stat-cell-label">Net Profit</div>
                    <div className="stat-cell-value" style={{ color: monthProfit >= 0 ? "var(--teal)" : "var(--rose)" }}>{fmtINR(monthProfit)}</div>
                  </div>
                  <div className="stat-cell">
                    <div className="stat-cell-label">Profit Margin</div>
                    <div className="stat-cell-value" style={{ color: "var(--violet)" }}>{monthRevenue ? profitMargin.toFixed(1) + "%" : "—"}</div>
                  </div>
                  <div className="stat-cell">
                    <div className="stat-cell-label">Total Orders</div>
                    <div className="stat-cell-value">{monthOrders}</div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ═══════════ DAILY ENTRY ═══════════ */}
          {view === "daily" && (
            <>
              <div className="section-eyebrow">📝 Data Collection</div>
              <div className="section-header">
                <div className="section-title">Daily Entry</div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setModal("addExpense")}>+ Expense</button>
                  <button className="btn btn-primary btn-sm" onClick={() => setModal("quickSale")}>+ Sale</button>
                </div>
              </div>

              {pendingAmt > 0 && (
                <div className="alert-banner warn">
                  <span className="ab-icon">⚠️</span>
                  <div className="ab-text"><b>Pending Collections: {fmtINR(pendingAmt)}</b><p>You have outstanding receivables. Go to Payments to follow up.</p></div>
                </div>
              )}

              <div className="tab-row">
                {["Today's Sales", "Today's Expenses", "Fixed Expenses"].map((t, i) => (
                  <button key={i} className={`tab-btn ${activeTab === i ? "active" : ""}`} onClick={() => setActiveTab(i)}>{t}</button>
                ))}
              </div>

              {activeTab === 0 && (
                <div className="panel">
                  <div className="panel-head">
                    <div className="panel-title">Sales — {todayStr}</div>
                    <button className="btn btn-primary btn-sm" onClick={() => setModal("quickSale")}>+ Add Sale</button>
                  </div>
                  <div className="panel-sub">Revenue: <b>{fmtINR(todayRevenue)}</b> · Orders: <b>{todayOrders}</b> · Avg bill: <b>{fmtINR(avgBill)}</b></div>
                  {todaySales.length === 0 ? (
                    <div className="empty-state"><div className="empty-icon">🛍️</div><div className="empty-title">No sales recorded today</div><div className="empty-sub">Click "Add Sale" to record your first transaction.</div><button className="btn btn-primary" onClick={() => setModal("quickSale")}>+ Record First Sale</button></div>
                  ) : (
                    <div style={{ overflowX: "auto" }}>
                      <table className="vb-table">
                        <thead><tr><th>Product</th><th>Category</th><th>Qty</th><th>Selling ₹</th><th>Cost ₹</th><th>Revenue</th><th>Profit</th><th>Customer</th><th>Mode</th><th></th></tr></thead>
                        <tbody>
                          {todaySales.map(s => (
                            <tr key={s.id}>
                              <td className="td-bold">{s.product}</td>
                              <td><span className="badge badge-info">{s.category}</span></td>
                              <td>{s.qty}</td>
                              <td>{fmtINR(s.price)}</td>
                              <td style={{ color: "var(--muted)" }}>{fmtINR(s.costPrice)}</td>
                              <td className="delta-up td-bold">{fmtINR(s.qty * s.price)}</td>
                              <td className={s.qty * (s.price - s.costPrice) >= 0 ? "delta-up" : "delta-down"}>{fmtINR(s.qty * (s.price - (s.costPrice || 0)))}</td>
                              <td>{s.customer || "Walk-in"}</td>
                              <td><span className="badge badge-neutral">{s.payMode}</span></td>
                              <td><button className="btn btn-danger btn-sm" onClick={() => remove("sales", s.id)}>✕</button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 1 && (
                <div className="panel">
                  <div className="panel-head">
                    <div className="panel-title">Expenses — {todayStr}</div>
                    <button className="btn btn-secondary btn-sm" onClick={() => setModal("addExpense")}>+ Add Expense</button>
                  </div>
                  <div className="panel-sub">Total today: <b style={{ color: "var(--rose)" }}>{fmtINR(todayExpAmt)}</b></div>
                  {todayExp.length === 0 ? (
                    <div className="empty-state"><div className="empty-icon">💸</div><div className="empty-title">No expenses recorded today</div><button className="btn btn-secondary" onClick={() => setModal("addExpense")}>+ Add Expense</button></div>
                  ) : (
                    <table className="vb-table">
                      <thead><tr><th>Category</th><th>Amount</th><th>Description</th><th>Payment Mode</th><th></th></tr></thead>
                      <tbody>
                        {todayExp.map(e => (
                          <tr key={e.id}>
                            <td><span className="badge badge-warn">{e.category}</span></td>
                            <td className="delta-down td-bold">{fmtINR(e.amount)}</td>
                            <td style={{ color: "var(--muted)" }}>{e.description || "—"}</td>
                            <td>{e.payMode || "Cash"}</td>
                            <td><button className="btn btn-danger btn-sm" onClick={() => remove("expenses", e.id)}>✕</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {activeTab === 2 && (
                <div className="panel">
                  <div className="panel-title">Monthly Fixed Expenses</div>
                  <div className="panel-sub">These are added to every month's P&L automatically. Update once per month.</div>
                  <div className="form-row" style={{ marginBottom: 14 }}>
                    <div className="form-group">
                      <label className="form-label">Shop Rent (Monthly) <span className="required">*</span></label>
                      <input className="form-input" type="number" placeholder="e.g. 80000" value={data.fixedExpenses.rent || ""}
                        onChange={e => updateFixed({ rent: e.target.value })} />
                      <div className="form-hint">Your monthly shop/office rent amount</div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Total Salary Payout (Monthly) <span className="required">*</span></label>
                      <input className="form-input" type="number" placeholder="e.g. 120000" value={data.fixedExpenses.salary || ""}
                        onChange={e => updateFixed({ salary: e.target.value })} />
                      <div className="form-hint">Total wages paid to all staff this month</div>
                    </div>
                  </div>
                  <div style={{ padding: "14px 16px", background: "var(--paper)", borderRadius: 10, fontSize: 13 }}>
                    Total fixed overhead this month: <b style={{ color: "var(--rose)" }}>{fmtINR(Number(data.fixedExpenses.rent || 0) + Number(data.fixedExpenses.salary || 0))}</b>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ═══════════ INVENTORY ═══════════ */}
          {view === "stock" && (
            <>
              <div className="section-eyebrow">📦 Inventory Management</div>
              <div className="section-header">
                <div className="section-title">Products & Stock</div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setModal("addPurchase")}>+ Purchase</button>
                  <button className="btn btn-primary btn-sm" onClick={() => setModal("addProduct")}>+ Add Product</button>
                </div>
              </div>
              {data.products.length === 0 ? (
                <div className="panel"><div className="empty-state">
                  <div className="empty-icon">📦</div>
                  <div className="empty-title">No products added yet</div>
                  <div className="empty-sub">Add your product catalogue to enable stock tracking, reorder alerts and AI demand forecasting.</div>
                  <button className="btn btn-primary" onClick={() => setModal("addProduct")}>+ Add First Product</button>
                </div></div>
              ) : (
                <div className="panel">
                  <div style={{ overflowX: "auto" }}>
                    <table className="vb-table">
                      <thead><tr><th>Product Name</th><th>SKU</th><th>Category</th><th>Purchase ₹</th><th>Selling ₹</th><th>Stock</th><th>Reorder Level</th><th>Supplier</th><th>Margin %</th><th>Status</th><th></th></tr></thead>
                      <tbody>
                        {data.products.map(p => {
                          const margin = p.sellingPrice && p.purchasePrice ? (((p.sellingPrice - p.purchasePrice) / p.sellingPrice) * 100).toFixed(1) : 0;
                          const status = p.stock <= 0 ? "urgent" : p.stock <= p.reorderLevel ? "warn" : "ok";
                          return (
                            <tr key={p.id}>
                              <td className="td-bold">{p.name}</td>
                              <td style={{ color: "var(--muted)", fontSize: 12 }}>{p.sku}</td>
                              <td><span className="badge badge-info">{p.category}</span></td>
                              <td>{fmtINR(p.purchasePrice)}</td>
                              <td>{fmtINR(p.sellingPrice)}</td>
                              <td style={{ fontWeight: 700, color: status === "urgent" ? "var(--rose)" : status === "warn" ? "var(--amber)" : "var(--teal)" }}>{p.stock} {p.unit}</td>
                              <td>{p.reorderLevel} {p.unit}</td>
                              <td style={{ fontSize: 12 }}>{p.supplier}</td>
                              <td><span className="badge badge-ok">{margin}%</span></td>
                              <td><span className={`badge badge-${status === "urgent" ? "urgent" : status === "warn" ? "warn" : "ok"}`}>{status === "urgent" ? "Out of Stock" : status === "warn" ? "Low Stock" : "Sufficient"}</span></td>
                              <td><button className="btn btn-danger btn-sm" onClick={() => remove("products", p.id)}>✕</button></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ═══════════ CUSTOMERS ═══════════ */}
          {view === "customers" && (
            <>
              <div className="section-eyebrow">👥 Customer Management</div>
              <div className="section-header">
                <div className="section-title">Customers</div>
                <button className="btn btn-primary btn-sm" onClick={() => setModal("addCustomer")}>+ Add Customer</button>
              </div>
              {data.customers.length === 0 ? (
                <div className="panel"><div className="empty-state">
                  <div className="empty-icon">👥</div>
                  <div className="empty-title">No customers added</div>
                  <div className="empty-sub">Build your customer database to track credit, purchase history and retention.</div>
                  <button className="btn btn-primary" onClick={() => setModal("addCustomer")}>+ Add First Customer</button>
                </div></div>
              ) : (
                <div className="panel">
                  <div style={{ overflowX: "auto" }}>
                    <table className="vb-table">
                      <thead><tr><th>Name</th><th>Phone</th><th>City</th><th>Business</th><th>Credit Limit</th><th>GSTIN</th><th>Notes</th><th></th></tr></thead>
                      <tbody>
                        {data.customers.map(c => (
                          <tr key={c.id}>
                            <td className="td-bold">{c.name}</td>
                            <td>{c.phone}</td>
                            <td>{c.city}</td>
                            <td>{c.businessName || "—"}</td>
                            <td>{c.creditLimit ? fmtINR(c.creditLimit) : "—"}</td>
                            <td style={{ fontSize: 12, color: "var(--muted)" }}>{c.gstin || "—"}</td>
                            <td style={{ fontSize: 12, color: "var(--muted)" }}>{c.notes || "—"}</td>
                            <td><button className="btn btn-danger btn-sm" onClick={() => remove("customers", c.id)}>✕</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ═══════════ PAYMENTS ═══════════ */}
          {view === "payments" && (
            <>
              <div className="section-eyebrow">💰 Cash Flow Management</div>
              <div className="section-header">
                <div className="section-title">Payments</div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setModal("addPaymentOut")}>− Pay Supplier</button>
                  <button className="btn btn-teal btn-sm" onClick={() => setModal("addPayment")}>+ Payment Received</button>
                </div>
              </div>
              <div className="kpi-row" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
                <div className="kpi-card" style={{ "--accent": "var(--teal)" }}>
                  <div className="kpi-label">Total Received (Month)</div>
                  <div className="kpi-value">{fmtINR(data.payments.filter(p => p.type === "receivable" && p.received).reduce((a, p) => a + Number(p.amount), 0))}</div>
                </div>
                <div className="kpi-card" style={{ "--accent": "var(--rose)" }}>
                  <div className="kpi-label">Pending Receivables</div>
                  <div className="kpi-value">{fmtINR(pendingAmt)}</div>
                </div>
                <div className="kpi-card" style={{ "--accent": "var(--amber)" }}>
                  <div className="kpi-label">Supplier Payments Due</div>
                  <div className="kpi-value">{fmtINR(data.payments.filter(p => p.type === "payable" && !p.received).reduce((a, p) => a + Number(p.amount), 0))}</div>
                </div>
              </div>
              {data.payments.length === 0 ? (
                <div className="panel"><div className="empty-state">
                  <div className="empty-icon">💳</div>
                  <div className="empty-title">No payment records</div>
                  <button className="btn btn-teal" onClick={() => setModal("addPayment")}>+ Record Payment</button>
                </div></div>
              ) : (
                <div className="panel">
                  <div style={{ overflowX: "auto" }}>
                    <table className="vb-table">
                      <thead><tr><th>Party</th><th>Type</th><th>Amount</th><th>Due Date</th><th>Mode</th><th>Notes</th><th>Status</th><th></th></tr></thead>
                      <tbody>
                        {data.payments.map(p => (
                          <tr key={p.id}>
                            <td className="td-bold">{p.party}</td>
                            <td><span className={`badge ${p.type === "receivable" ? "badge-ok" : "badge-warn"}`}>{p.type === "receivable" ? "Customer Owes" : "We Owe Supplier"}</span></td>
                            <td className={p.type === "receivable" ? "delta-up td-bold" : "delta-down td-bold"}>{fmtINR(p.amount)}</td>
                            <td>{p.dueDate || "—"}</td>
                            <td>{p.payMode || "—"}</td>
                            <td style={{ fontSize: 12, color: "var(--muted)" }}>{p.notes || "—"}</td>
                            <td>
                              <span className={`badge ${p.received ? "badge-ok" : "badge-urgent"}`}>{p.received ? "Settled" : "Pending"}</span>
                            </td>
                            <td>
                              {!p.received && (
                                <button className="btn btn-teal btn-sm" onClick={() => setData(d => ({ ...d, payments: d.payments.map(x => x.id === p.id ? { ...x, received: true } : x) }))}>Mark Paid</button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ═══════════ AI ASSISTANT ═══════════ */}
          {view === "ai" && (
            <>
              <div className="section-eyebrow">🤖 Gemini AI</div>
              <div className="section-title" style={{ marginBottom: 6 }}>AI Business Assistant</div>
              <div style={{ color: "var(--muted)", fontSize: 14, marginBottom: 20 }}>
                Ask anything about your business — profit reasons, stock advice, customer insights, financial forecasting.
              </div>
              <div className="panel">
                <div className="chat-container">
                  <div className="chat-messages">
                    {data.chatHistory.length === 0 && (
                      <div style={{ textAlign: "center", padding: "40px 0", color: "var(--muted)" }}>
                        <div style={{ fontSize: 36, marginBottom: 10 }}>🤖</div>
                        <div style={{ fontWeight: 700, color: "var(--vd)", marginBottom: 6 }}>VyaparBuddy AI is ready</div>
                        <div style={{ fontSize: 13 }}>Try: "What was my best selling product this week?" or "How can I improve my profit margin?"</div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginTop: 16 }}>
                          {["Why is my profit low?", "Which products should I reorder?", "How can I reduce expenses?", "Analyse my business health"].map(q => (
                            <button key={q} className="btn btn-secondary btn-sm" onClick={() => { setChatInput(q); }}>{q}</button>
                          ))}
                        </div>
                      </div>
                    )}
                    {data.chatHistory.map((m, i) => (
                      <div key={i} className={`chat-msg ${m.role}`}>
                        <div className="chat-bubble">{m.content}</div>
                        <div className="chat-meta">{m.ts}</div>
                      </div>
                    ))}
                    {aiLoading && (
                      <div className="chat-msg ai">
                        <div className="chat-bubble">
                          <div className="chat-thinking">
                            <div className="chat-dot" /><div className="chat-dot" /><div className="chat-dot" />
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                  <div className="chat-input-row">
                    <input className="chat-input" placeholder="Ask your AI business advisor…" value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && sendChat()} />
                    <button className="chat-send" onClick={sendChat} disabled={aiLoading || !chatInput.trim()}>➤</button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ═══════════ HISTORY ═══════════ */}
          {view === "history" && (
            <>
              <div className="section-eyebrow">🕐 Complete Audit Log</div>
              <div className="section-title" style={{ marginBottom: 16 }}>Transaction History</div>
              <div className="history-filters">
                {[["all","All Entries"],["sale","Sales"],["expense","Expenses"],["purchase","Purchases"],["payment","Payments"]].map(([k,l]) => (
                  <button key={k} className={`filter-chip ${histFilter === k ? "active" : ""}`} onClick={() => setHistFilter(k)}>{l}</button>
                ))}
              </div>
              {filteredHistory.length === 0 ? (
                <div className="panel"><div className="empty-state"><div className="empty-icon">🕐</div><div className="empty-title">No entries yet</div></div></div>
              ) : (
                <div className="panel">
                  <div style={{ overflowX: "auto" }}>
                    <table className="vb-table">
                      <thead><tr><th>Date</th><th>Type</th><th>Description</th><th>Amount</th><th>Reference</th><th></th></tr></thead>
                      <tbody>
                        {filteredHistory.map(item => (
                          <tr key={item.id}>
                            <td style={{ fontSize: 12, color: "var(--muted)" }}>{item.date}<br />{new Date(item.createdAt).toLocaleTimeString("en-IN")}</td>
                            <td><span className={`badge ${item._type === "sale" ? "badge-ok" : item._type === "expense" ? "badge-urgent" : "badge-info"}`}>{item._type.toUpperCase()}</span></td>
                            <td className="td-bold">{item._label}</td>
                            <td className={item._type === "sale" || item._type === "payment" ? "delta-up td-bold" : "delta-down td-bold"}>{fmtINR(item._amt)}</td>
                            <td style={{ fontSize: 12, color: "var(--muted)" }}>{item.customer || item.supplier || item.party || "—"}</td>
                            <td><button className="btn btn-danger btn-sm" onClick={() => remove(item._type === "sale" ? "sales" : item._type === "expense" ? "expenses" : item._type === "purchase" ? "purchases" : "payments", item.id)}>✕</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ═══════════ SETUP ═══════════ */}
          {view === "setup" && (
            <>
              <div className="section-eyebrow">⚙️ Configuration</div>
              <div className="section-title" style={{ marginBottom: 20 }}>Business Setup</div>
              <div className="two-col">
                <div className="panel">
                  <div className="panel-title">Business Profile</div>
                  <div className="panel-sub">Core business information used across all reports and AI analysis</div>
                  {[
                    { label: "Business Name", key: "name", placeholder: "e.g. Saloni Textiles", required: true },
                    { label: "Owner Name", key: "owner", placeholder: "Your name", required: true },
                    { label: "GSTIN", key: "gstin", placeholder: "e.g. 24XXXXX" },
                    { label: "Phone Number", key: "phone", placeholder: "10-digit mobile" },
                    { label: "Email Address", key: "email", placeholder: "For report delivery" },
                    { label: "City", key: "city", placeholder: "e.g. Ahmedabad" },
                    { label: "Shop Address", key: "address", placeholder: "Full shop/office address" },
                  ].map(f => (
                    <div key={f.key} className="form-group">
                      <label className="form-label">{f.label}{f.required && <span className="required">*</span>}</label>
                      <input className="form-input" placeholder={f.placeholder} value={data.business[f.key] || ""}
                        onChange={e => updateBusiness({ [f.key]: e.target.value })} />
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                  <div className="panel">
                    <div className="panel-title">Monthly Targets</div>
                    <div className="panel-sub">Set targets for AI tracking and health score calculation</div>
                    {[
                      { label: "Revenue Target (₹)", key: "revenue", placeholder: "e.g. 1500000" },
                      { label: "Profit Target (₹)", key: "profit", placeholder: "e.g. 400000" },
                      { label: "Orders Target", key: "orders", placeholder: "e.g. 2000" },
                    ].map(f => (
                      <div key={f.key} className="form-group">
                        <label className="form-label">{f.label}</label>
                        <input className="form-input" type="number" placeholder={f.placeholder}
                          value={data.monthlyTargets[f.key] || ""}
                          onChange={e => updateTargets({ [f.key]: e.target.value })} />
                      </div>
                    ))}
                  </div>
                  <div className="panel">
                    <div className="panel-title">Data Management</div>
                    <div className="panel-sub">Manage stored business data</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <div style={{ fontSize: 13, color: "var(--muted)" }}>Products: <b>{data.products.length}</b> · Customers: <b>{data.customers.length}</b> · Transactions: <b>{allHistory.length}</b></div>
                      <button className="btn btn-danger" onClick={() => { if (window.confirm("Clear ALL data? This cannot be undone.")) { setData(INIT); localStorage.removeItem(STORAGE_KEY); } }}>🗑 Clear All Data</button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ══════════════════════════════
          MODALS
      ══════════════════════════════ */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className={`modal-box ${modal === "addProduct" ? "modal-lg" : ""}`}>
            <div className="modal-accent-bar" />
            <div className="modal-header">
              <div>
                <div className="modal-title">
                  {modal === "quickSale"    && "🛍️ Record Sale"}
                  {modal === "addExpense"   && "💸 Add Expense"}
                  {modal === "addProduct"   && "📦 Add Product to Catalogue"}
                  {modal === "addCustomer"  && "👤 Add Customer"}
                  {modal === "addPurchase"  && "📥 Record Stock Purchase"}
                  {modal === "addPayment"   && "💳 Record Payment Received"}
                  {modal === "addPaymentOut"&& "💸 Record Supplier Payment"}
                </div>
                <div className="modal-subtitle">All fields marked * are mandatory for accurate reporting</div>
              </div>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {/* ── Sale Form ── */}
              {modal === "quickSale" && <SaleForm products={data.products} customers={data.customers} onSave={item => { push("sales", item); setModal(null); }} onCancel={() => setModal(null)} />}
              {/* ── Expense Form ── */}
              {modal === "addExpense" && <ExpenseForm onSave={item => { push("expenses", item); setModal(null); }} onCancel={() => setModal(null)} />}
              {/* ── Product Form ── */}
              {modal === "addProduct" && <ProductForm onSave={item => { push("products", item); setModal(null); }} onCancel={() => setModal(null)} />}
              {/* ── Customer Form ── */}
              {modal === "addCustomer" && <CustomerForm onSave={item => { push("customers", item); setModal(null); }} onCancel={() => setModal(null)} />}
              {/* ── Purchase Form ── */}
              {modal === "addPurchase" && <PurchaseForm products={data.products} onSave={item => { push("purchases", item); setModal(null); }} onCancel={() => setModal(null)} />}
              {/* ── Payment In ── */}
              {modal === "addPayment" && <PaymentForm type="receivable" customers={data.customers} onSave={item => { push("payments", item); setModal(null); }} onCancel={() => setModal(null)} />}
              {/* ── Payment Out ── */}
              {modal === "addPaymentOut" && <PaymentForm type="payable" customers={data.customers} onSave={item => { push("payments", item); setModal(null); }} onCancel={() => setModal(null)} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   SUB-FORMS
══════════════════════════════════════════════════════════ */

function SaleForm({ products, customers, onSave, onCancel }) {
  const [f, setF] = useState({ product: "", sku: "", category: "", qty: 1, price: "", costPrice: "", customer: "", payMode: "Cash", notes: "", date: today() });
  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));
  const autofill = name => {
    const p = products.find(x => x.name === name);
    if (p) setF(prev => ({ ...prev, product: name, sku: p.sku, category: p.category, price: p.sellingPrice, costPrice: p.purchasePrice }));
  };
  const profit = f.qty && f.price && f.costPrice ? (f.qty * (f.price - f.costPrice)) : null;
  const submit = () => { if (!f.product || !f.price || !f.qty) return alert("Product, price and quantity are required."); onSave(f); };

  return (
    <>
      <div className="form-section-divider">Transaction Details</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Date <span className="required">*</span></label>
          <input className="form-input" type="date" value={f.date} onChange={set("date")} />
        </div>
        <div className="form-group">
          <label className="form-label">Product Name <span className="required">*</span></label>
          <input className="form-input" list="product-list" placeholder="Type or select product" value={f.product}
            onChange={e => { set("product")(e); autofill(e.target.value); }} />
          <datalist id="product-list">{products.map(p => <option key={p.id} value={p.name} />)}</datalist>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">SKU / Product Code</label>
          <input className="form-input" placeholder="e.g. VB-CS-001" value={f.sku} onChange={set("sku")} />
        </div>
        <div className="form-group">
          <label className="form-label">Category</label>
          <select className="form-select" value={f.category} onChange={set("category")}>
            <option value="">Select category</option>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Quantity <span className="required">*</span></label>
          <input className="form-input" type="number" min="1" value={f.qty} onChange={set("qty")} />
        </div>
        <div className="form-group">
          <label className="form-label">Selling Price per Unit (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="e.g. 850" value={f.price} onChange={set("price")} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Cost / Purchase Price per Unit (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="e.g. 510 — needed for profit calc" value={f.costPrice} onChange={set("costPrice")} />
          <div className="form-hint">Used for gross profit and margin calculation</div>
        </div>
        <div className="form-group">
          <label className="form-label">Payment Mode <span className="required">*</span></label>
          <select className="form-select" value={f.payMode} onChange={set("payMode")}>
            {PAY_MODES.map(m => <option key={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <div className="form-section-divider">Customer & Notes</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Customer Name</label>
          <input className="form-input" list="customer-list" placeholder="Walk-in or existing customer" value={f.customer} onChange={set("customer")} />
          <datalist id="customer-list">{customers.map(c => <option key={c.id} value={c.name} />)}</datalist>
        </div>
        <div className="form-group">
          <label className="form-label">Notes / Invoice Ref</label>
          <input className="form-input" placeholder="Any notes or invoice number" value={f.notes} onChange={set("notes")} />
        </div>
      </div>
      {profit !== null && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 4, padding: "12px 14px", background: "var(--paper)", borderRadius: 10, fontSize: 13 }}>
          <div>Revenue: <b style={{ color: "var(--teal)" }}>{fmtINR(f.qty * f.price)}</b></div>
          <div>COGS: <b style={{ color: "var(--rose)" }}>−{fmtINR(f.qty * f.costPrice)}</b></div>
          <div>Profit: <b style={{ color: profit >= 0 ? "var(--teal)" : "var(--rose)" }}>{fmtINR(profit)}</b></div>
        </div>
      )}
      <div className="btn-row"><button className="btn btn-secondary" onClick={onCancel}>Cancel</button><button className="btn btn-primary" onClick={submit}>✓ Save Sale</button></div>
    </>
  );
}

function ExpenseForm({ onSave, onCancel }) {
  const [f, setF] = useState({ category: "", amount: "", description: "", payMode: "Cash", vendor: "", receipt: "", date: today() });
  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));
  const submit = () => { if (!f.category || !f.amount) return alert("Category and amount are required."); onSave(f); };
  return (
    <>
      <div className="form-section-divider">Expense Details</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Date <span className="required">*</span></label>
          <input className="form-input" type="date" value={f.date} onChange={set("date")} />
        </div>
        <div className="form-group">
          <label className="form-label">Expense Category <span className="required">*</span></label>
          <select className="form-select" value={f.category} onChange={set("category")}>
            <option value="">Select category</option>
            {EXP_CATS.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Amount (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="e.g. 2500" value={f.amount} onChange={set("amount")} />
        </div>
        <div className="form-group">
          <label className="form-label">Payment Mode <span className="required">*</span></label>
          <select className="form-select" value={f.payMode} onChange={set("payMode")}>
            {PAY_MODES.map(m => <option key={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Vendor / Paid To</label>
          <input className="form-input" placeholder="e.g. UGVCL, Landlord name" value={f.vendor} onChange={set("vendor")} />
        </div>
        <div className="form-group">
          <label className="form-label">Receipt / Bill Number</label>
          <input className="form-input" placeholder="For audit trail" value={f.receipt} onChange={set("receipt")} />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Description / Notes</label>
        <textarea className="form-textarea" rows={2} placeholder="What was this expense for?" value={f.description} onChange={set("description")} />
      </div>
      <div className="btn-row"><button className="btn btn-secondary" onClick={onCancel}>Cancel</button><button className="btn btn-primary" onClick={submit}>✓ Save Expense</button></div>
    </>
  );
}

function ProductForm({ onSave, onCancel }) {
  const [f, setF] = useState({ name: "", sku: "", category: "", purchasePrice: "", sellingPrice: "", stock: "", unit: "pcs", reorderLevel: "", supplier: "", description: "", hsnCode: "", gstRate: "5" });
  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));
  const margin = f.sellingPrice && f.purchasePrice ? (((f.sellingPrice - f.purchasePrice) / f.sellingPrice) * 100).toFixed(1) : null;
  const submit = () => { if (!f.name || !f.purchasePrice || !f.sellingPrice) return alert("Name, purchase price and selling price are required."); onSave(f); };
  return (
    <>
      <div className="form-section-divider">Product Identity</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Product Name <span className="required">*</span></label>
          <input className="form-input" placeholder="e.g. Cotton Saree — Classic Print" value={f.name} onChange={set("name")} />
        </div>
        <div className="form-group">
          <label className="form-label">SKU / Item Code <span className="required">*</span></label>
          <input className="form-input" placeholder="e.g. VB-CS-001" value={f.sku} onChange={set("sku")} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Category <span className="required">*</span></label>
          <select className="form-select" value={f.category} onChange={set("category")}>
            <option value="">Select category</option>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">HSN Code</label>
          <input className="form-input" placeholder="e.g. 5208 for cotton fabric" value={f.hsnCode} onChange={set("hsnCode")} />
        </div>
      </div>
      <div className="form-section-divider">Pricing & Margins</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Purchase / Cost Price (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="Price you pay the supplier" value={f.purchasePrice} onChange={set("purchasePrice")} />
        </div>
        <div className="form-group">
          <label className="form-label">Selling / MRP (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="Price you charge the customer" value={f.sellingPrice} onChange={set("sellingPrice")} />
        </div>
      </div>
      {margin !== null && (
        <div style={{ padding: "10px 14px", background: "var(--paper)", borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
          Gross Margin: <b style={{ color: "var(--teal)" }}>{margin}%</b> · Profit per unit: <b>{fmtINR(f.sellingPrice - f.purchasePrice)}</b>
        </div>
      )}
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">GST Rate (%)</label>
          <select className="form-select" value={f.gstRate} onChange={set("gstRate")}>
            {["0","5","12","18","28"].map(r => <option key={r} value={r}>{r}% GST</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Unit of Measure</label>
          <select className="form-select" value={f.unit} onChange={set("unit")}>
            {["pcs","meters","kg","dozen","box","set"].map(u => <option key={u}>{u}</option>)}
          </select>
        </div>
      </div>
      <div className="form-section-divider">Inventory & Supplier</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Opening Stock <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="Current units in hand" value={f.stock} onChange={set("stock")} />
        </div>
        <div className="form-group">
          <label className="form-label">Reorder Level <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="Alert me when stock falls below this" value={f.reorderLevel} onChange={set("reorderLevel")} />
          <div className="form-hint">Low-stock alert triggers when stock ≤ this number</div>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Primary Supplier</label>
          <select className="form-select" value={f.supplier} onChange={set("supplier")}>
            <option value="">Select supplier</option>
            {SUPPLIERS.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Product Description</label>
          <input className="form-input" placeholder="Optional details for AI context" value={f.description} onChange={set("description")} />
        </div>
      </div>
      <div className="btn-row"><button className="btn btn-secondary" onClick={onCancel}>Cancel</button><button className="btn btn-amber" onClick={submit}>✓ Add to Catalogue</button></div>
    </>
  );
}

function CustomerForm({ onSave, onCancel }) {
  const [f, setF] = useState({ name: "", phone: "", email: "", city: "", address: "", businessName: "", gstin: "", creditLimit: "", payTerms: "Cash", notes: "" });
  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));
  const submit = () => { if (!f.name || !f.phone) return alert("Name and phone are required."); onSave(f); };
  return (
    <>
      <div className="form-section-divider">Customer Identity</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Full Name <span className="required">*</span></label>
          <input className="form-input" placeholder="Customer's full name" value={f.name} onChange={set("name")} />
        </div>
        <div className="form-group">
          <label className="form-label">Phone Number <span className="required">*</span></label>
          <input className="form-input" placeholder="10-digit mobile" value={f.phone} onChange={set("phone")} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Business / Shop Name</label>
          <input className="form-input" placeholder="If a business customer" value={f.businessName} onChange={set("businessName")} />
        </div>
        <div className="form-group">
          <label className="form-label">GSTIN</label>
          <input className="form-input" placeholder="For B2B invoice" value={f.gstin} onChange={set("gstin")} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">City</label>
          <input className="form-input" placeholder="e.g. Ahmedabad, Surat" value={f.city} onChange={set("city")} />
        </div>
        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="form-input" type="email" placeholder="For sending reports" value={f.email} onChange={set("email")} />
        </div>
      </div>
      <div className="form-section-divider">Credit & Payment Terms</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Credit Limit (₹)</label>
          <input className="form-input" type="number" placeholder="Max outstanding allowed" value={f.creditLimit} onChange={set("creditLimit")} />
        </div>
        <div className="form-group">
          <label className="form-label">Payment Terms</label>
          <select className="form-select" value={f.payTerms} onChange={set("payTerms")}>
            {["Cash","Net-7","Net-14","Net-30","Advance"].map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Address & Notes</label>
        <textarea className="form-textarea" rows={2} placeholder="Address or any notes about this customer" value={f.notes} onChange={set("notes")} />
      </div>
      <div className="btn-row"><button className="btn btn-secondary" onClick={onCancel}>Cancel</button><button className="btn btn-primary" onClick={submit}>✓ Save Customer</button></div>
    </>
  );
}

function PurchaseForm({ products, onSave, onCancel }) {
  const [f, setF] = useState({ product: "", sku: "", supplier: "", qty: "", ratePerUnit: "", totalAmount: "", payMode: "Cheque", invoiceNo: "", notes: "", date: today() });
  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));
  const calcTotal = () => { if (f.qty && f.ratePerUnit) setF(p => ({ ...p, totalAmount: (p.qty * p.ratePerUnit).toString() })); };
  const submit = () => { if (!f.product || !f.qty || !f.totalAmount) return alert("Product, quantity and total amount are required."); onSave(f); };
  return (
    <>
      <div className="form-section-divider">Purchase Details</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Date <span className="required">*</span></label>
          <input className="form-input" type="date" value={f.date} onChange={set("date")} />
        </div>
        <div className="form-group">
          <label className="form-label">Product / Item Name <span className="required">*</span></label>
          <input className="form-input" list="prod-purchase-list" placeholder="Type or select" value={f.product} onChange={set("product")} />
          <datalist id="prod-purchase-list">{products.map(p => <option key={p.id} value={p.name} />)}</datalist>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Supplier <span className="required">*</span></label>
          <select className="form-select" value={f.supplier} onChange={set("supplier")}>
            <option value="">Select supplier</option>
            {SUPPLIERS.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Invoice / Bill Number</label>
          <input className="form-input" placeholder="Supplier invoice ref" value={f.invoiceNo} onChange={set("invoiceNo")} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Quantity Purchased <span className="required">*</span></label>
          <input className="form-input" type="number" value={f.qty} onChange={set("qty")} onBlur={calcTotal} />
        </div>
        <div className="form-group">
          <label className="form-label">Rate per Unit (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" value={f.ratePerUnit} onChange={set("ratePerUnit")} onBlur={calcTotal} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Total Amount (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" value={f.totalAmount} onChange={set("totalAmount")} />
          <div className="form-hint">Including GST/transport if applicable</div>
        </div>
        <div className="form-group">
          <label className="form-label">Payment Mode</label>
          <select className="form-select" value={f.payMode} onChange={set("payMode")}>
            {PAY_MODES.map(m => <option key={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Notes</label>
        <textarea className="form-textarea" rows={2} placeholder="Any additional notes about this purchase" value={f.notes} onChange={set("notes")} />
      </div>
      <div className="btn-row"><button className="btn btn-secondary" onClick={onCancel}>Cancel</button><button className="btn btn-amber" onClick={submit}>✓ Save Purchase</button></div>
    </>
  );
}

function PaymentForm({ type, customers, onSave, onCancel }) {
  const isIn = type === "receivable";
  const [f, setF] = useState({ party: "", amount: "", dueDate: "", payMode: "UPI", notes: "", received: false, type });
  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));
  const submit = () => { if (!f.party || !f.amount) return alert("Party name and amount are required."); onSave({ ...f, date: today() }); };
  return (
    <>
      <div className="form-section-divider">{isIn ? "Customer Payment Received" : "Supplier Payment Made"}</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">{isIn ? "Customer Name" : "Supplier Name"} <span className="required">*</span></label>
          <input className="form-input" list="party-list" placeholder={isIn ? "Who paid you?" : "Who did you pay?"} value={f.party} onChange={set("party")} />
          <datalist id="party-list">{customers.map(c => <option key={c.id} value={c.name} />)}{SUPPLIERS.map(s => <option key={s} value={s} />)}</datalist>
        </div>
        <div className="form-group">
          <label className="form-label">Amount (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="Payment amount" value={f.amount} onChange={set("amount")} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Payment Mode <span className="required">*</span></label>
          <select className="form-select" value={f.payMode} onChange={set("payMode")}>
            {PAY_MODES.map(m => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Due Date</label>
          <input className="form-input" type="date" value={f.dueDate} onChange={set("dueDate")} />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Notes / Reference</label>
        <textarea className="form-textarea" rows={2} placeholder="Invoice ref, order details, etc." value={f.notes} onChange={set("notes")} />
      </div>
      <div className="btn-row"><button className="btn btn-secondary" onClick={onCancel}>Cancel</button><button className="btn btn-teal" onClick={submit}>✓ Save Payment</button></div>
    </>
  );
}
