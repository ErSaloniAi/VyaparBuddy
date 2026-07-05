/* Ported as-is from the original overview "Health Score" block, just extracted
   into its own component so OverviewView doesn't carry the SVG ring markup inline. */
export default function BusinessHealthPanel({ healthScore, targetHit, profitMargin, productsCount, customersCount, pendingAmt, monthRevenue, monthlyTargetRevenue }) {
  const breakdown = [
    { label: "Sales Growth", score: Math.min(100, targetHit), color: "var(--violet)" },
    { label: "Profit Margin", score: Math.min(100, profitMargin * 2.5), color: "var(--teal)" },
    { label: "Inventory Health", score: productsCount > 0 ? 74 : 30, color: "var(--amber)" },
    { label: "Customer Retention", score: customersCount > 0 ? 80 : 40, color: "var(--vl)" },
    { label: "Payment Recovery", score: pendingAmt < 5000 ? 92 : pendingAmt < 20000 ? 70 : 45, color: "var(--rose)" },
  ];

  const ringColor = healthScore >= 75 ? "var(--teal)" : healthScore >= 50 ? "var(--amber)" : "var(--rose)";
  const targetPct = monthlyTargetRevenue > 0 ? Math.min(100, (monthRevenue / monthlyTargetRevenue) * 100) : null;

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <div className="panel-title">Business Health Score</div>
          <div className="panel-sub">Weighted score across 5 operational dimensions</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
        <div className="health-score-ring">
          <svg width="130" height="130" viewBox="0 0 130 130" role="img" aria-label={`Health score ${healthScore} out of 100`}>
            <circle cx="65" cy="65" r="54" fill="none" stroke="var(--line2)" strokeWidth="12" />
            <circle
              cx="65" cy="65" r="54" fill="none" stroke={ringColor}
              strokeWidth="12" strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 54}`}
              strokeDashoffset={`${2 * Math.PI * 54 * (1 - healthScore / 100)}`}
            />
          </svg>
          <div className="health-score-center">
            <div className="health-score-num">{healthScore}</div>
            <div className="health-score-label">/100</div>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 200 }}>
          {breakdown.map((d) => (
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

      {targetPct !== null && (
        <div style={{ marginTop: 18, padding: "14px 16px", background: "var(--paper)", borderRadius: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 12 }}>
            <span style={{ color: "var(--muted)" }}>Monthly Revenue Target Progress</span>
            <span style={{ fontWeight: 700, color: "var(--vd)" }}>
              {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(monthRevenue)}
              {" / "}
              {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(monthlyTargetRevenue)}
            </span>
          </div>
          <div className="mini-bar-track" style={{ height: 10 }}>
            <div className="mini-bar-fill" style={{ width: `${targetPct}%`, background: "var(--violet)" }} />
          </div>
          <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 5 }}>{targetPct.toFixed(1)}% achieved</div>
        </div>
      )}
    </div>
  );
}
