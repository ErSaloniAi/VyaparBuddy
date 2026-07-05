const TITLES = {
  overview: "Dashboard Overview",
  daily: "Daily Entry",
  stock: "Inventory & Stock",
  customers: "Customer Management",
  payments: "Payments & Cash Flow",
  ai: "AI Business Assistant",
  history: "Transaction History",
  setup: "Business Setup",
};

/* Header: business name, date, notification bell, and the primary "Add Sale" action —
   kept sticky so the most-used action is always reachable without scrolling back up. */
export default function DashboardHeader({ view, business, todayStr, pendingAmt, onAddSale }) {
  return (
    <header className="db-header">
      <div className="dh-left">
        <div className="dh-title">{TITLES[view] || "Dashboard"}</div>
        <div className="dh-breadcrumb">
          {business.name} ·{" "}
          {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </div>
      </div>
      <div className="dh-right">
        <span className="dh-date-badge">📅 {todayStr}</span>
        <button className="dh-btn" title="Alerts" aria-label={pendingAmt > 0 ? "You have pending collections" : "No alerts"}>
          🔔 {pendingAmt > 0 && <span className="dh-notif-dot" />}
        </button>
        <button className="dh-add-btn" onClick={onAddSale}>＋ Add Sale</button>
      </div>
    </header>
  );
}
