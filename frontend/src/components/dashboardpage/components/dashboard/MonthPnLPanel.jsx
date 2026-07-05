import { fmtINR } from "../../utils/format";

/* Ported as-is from the original overview "Month P&L Summary" stat row. */
export default function MonthPnLPanel({ monthRevenue, monthCOGS, monthExpAmt, monthProfit, profitMargin, monthOrders }) {
  return (
    <div className="panel">
      <div className="panel-title">
        Month P&L Summary — {new Date().toLocaleString("en-IN", { month: "long", year: "numeric" })}
      </div>
      <div className="panel-sub">Live profit &amp; loss calculated from all entries this month</div>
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
  );
}
