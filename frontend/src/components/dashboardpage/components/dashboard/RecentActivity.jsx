/* Ported as-is from the original overview "Recent Activity" feed. */
export default function RecentActivity({ items, onViewAll }) {
  return (
    <div className="panel">
      <div className="panel-head">
        <div className="panel-title">Recent Activity</div>
        <button className="panel-action" onClick={onViewAll}>View All →</button>
      </div>
      <div className="panel-sub">Latest transactions across all categories</div>

      {items.length === 0 ? (
        <div className="empty-state" style={{ padding: 24 }}>
          <div className="empty-icon">📋</div>
          <div className="empty-title">No transactions yet</div>
          <div className="empty-sub">Use Quick Actions above to record your first sale or expense.</div>
        </div>
      ) : (
        <div className="activity-feed">
          {items.slice(0, 7).map((item) => (
            <div key={item.id} className="activity-item">
              <div className={`activity-dot ${item._color}`}>
                {item._type === "sale" ? "🛍️" : item._type === "expense" ? "💸" : item._type === "purchase" ? "📦" : "💳"}
              </div>
              <div className="activity-text">
                <div className="at-primary">{item._label}</div>
                <div className="at-secondary">{item.date} {item.customer ? `· ${item.customer}` : ""}</div>
              </div>
              <div className={`activity-amount ${item._type === "expense" || item._type === "purchase" ? "delta-down" : "delta-up"}`}>
                {item._type === "expense" || item._type === "purchase" ? "-" : "+"}
                {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(item._amt)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
