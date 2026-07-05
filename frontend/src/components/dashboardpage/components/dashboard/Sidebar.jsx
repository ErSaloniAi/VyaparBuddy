const MAIN_NAV = [
  { key: "overview", icon: "📊", label: "Overview" },
  { key: "daily", icon: "📝", label: "Daily Entry" },
  { key: "stock", icon: "📦", label: "Inventory" },
  { key: "customers", icon: "👥", label: "Customers" },
  { key: "payments", icon: "💰", label: "Payments" },
];

/* keys for badge counts are supplied by the parent so this component stays presentational */
export default function Sidebar({ view, setView, business, aiBadge, historyBadge }) {
  const intelNav = [
    { key: "ai", icon: "🤖", label: "AI Assistant", badge: aiBadge || null },
    { key: "history", icon: "🕐", label: "History", badge: historyBadge || null },
    { key: "setup", icon: "⚙️", label: "Business Setup" },
  ];

  return (
    <aside className="db-sidebar" aria-label="Main navigation">
      <div className="sb-brand">
        <div className="sb-logo">VB</div>
        <div className="sb-brand-text">
          <div className="sb-name">VyaparBuddy</div>
          <div className="sb-tagline">Business AI</div>
        </div>
      </div>

      <div className="sb-section-label">Main</div>
      <nav className="sb-nav">
        {MAIN_NAV.map((n) => (
          <button
            key={n.key}
            className={`sb-item ${view === n.key ? "active" : ""}`}
            onClick={() => setView(n.key)}
            aria-current={view === n.key ? "page" : undefined}
          >
            <span className="sb-icon" aria-hidden="true">{n.icon}</span> {n.label}
          </button>
        ))}
      </nav>

      <div className="sb-section-label">Intelligence</div>
      <nav className="sb-nav">
        {intelNav.map((n) => (
          <button
            key={n.key}
            className={`sb-item ${view === n.key ? "active" : ""}`}
            onClick={() => setView(n.key)}
            aria-current={view === n.key ? "page" : undefined}
          >
            <span className="sb-icon" aria-hidden="true">{n.icon}</span> {n.label}
            {n.badge ? <span className="sb-badge">{n.badge}</span> : null}
          </button>
        ))}
      </nav>

      <div className="sb-user">
        <div className="sb-avatar">{business.owner?.[0] || "S"}</div>
        <div>
          <div className="sb-user-name">{business.owner || "Owner"}</div>
          <div className="sb-user-role">{business.city || "Ahmedabad"}</div>
        </div>
      </div>
    </aside>
  );
}
