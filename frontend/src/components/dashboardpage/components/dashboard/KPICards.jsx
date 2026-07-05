import { fmtINR } from "../../utils/format";

/* Top-of-page KPI row — the numbers a shop owner checks first thing every morning.
   Inventory Health + Business Health Score added per spec, computed from data already
   available in the hook (product stock states / health score). */
export default function KPICards({ todayRevenue, monthRevenue, todayProfit, todayOrders, avgBill, pendingAmt, overdueCount, inventoryStatus, healthScore }) {
  const marginPct = todayRevenue ? ((todayProfit / todayRevenue) * 100).toFixed(1) + "% margin" : "No sales yet";
  const totalProducts = inventoryStatus.ok + inventoryStatus.low + inventoryStatus.out;
  const inventoryHealthPct = totalProducts ? Math.round((inventoryStatus.ok / totalProducts) * 100) : null;

  return (
    <div className="kpi-row">
      <div className="kpi-card" style={{ "--accent": "var(--violet)" }}>
        <div className="kpi-icon">💰</div>
        <div className="kpi-label">Today's Revenue</div>
        <div className="kpi-value">{fmtINR(todayRevenue)}</div>
        <div className="kpi-delta">
          <span className={monthRevenue ? "delta-up" : "delta-neutral"}>Month: {fmtINR(monthRevenue)}</span>
        </div>
      </div>

      <div className="kpi-card" style={{ "--accent": "var(--teal)" }}>
        <div className="kpi-icon">📈</div>
        <div className="kpi-label">Today's Net Profit</div>
        <div className="kpi-value">{fmtINR(todayProfit)}</div>
        <div className="kpi-delta"><span className="delta-neutral">{marginPct}</span></div>
      </div>

      <div className="kpi-card" style={{ "--accent": "var(--amber)" }}>
        <div className="kpi-icon">🧾</div>
        <div className="kpi-label">Orders Today</div>
        <div className="kpi-value">{todayOrders}</div>
        <div className="kpi-delta delta-neutral">Avg bill: {fmtINR(avgBill)}</div>
      </div>

      <div className="kpi-card" style={{ "--accent": "var(--rose)" }}>
        <div className="kpi-icon">⏳</div>
        <div className="kpi-label">Pending Collections</div>
        <div className="kpi-value">{fmtINR(pendingAmt)}</div>
        <div className="kpi-delta delta-down">{overdueCount} overdue entries</div>
      </div>

      <div className="kpi-card" style={{ "--accent": "var(--vl)" }}>
        <div className="kpi-icon">📦</div>
        <div className="kpi-label">Inventory Health</div>
        <div className="kpi-value">{inventoryHealthPct === null ? "—" : `${inventoryHealthPct}%`}</div>
        <div className="kpi-delta delta-neutral">
          {totalProducts ? `${inventoryStatus.low + inventoryStatus.out} need attention` : "No products yet"}
        </div>
      </div>

      <div className="kpi-card" style={{ "--accent": healthScore >= 75 ? "var(--teal)" : healthScore >= 50 ? "var(--amber)" : "var(--rose)" }}>
        <div className="kpi-icon">🩺</div>
        <div className="kpi-label">Business Health Score</div>
        <div className="kpi-value">{healthScore}/100</div>
        <div className="kpi-delta delta-neutral">Across 5 dimensions</div>
      </div>
    </div>
  );
}
