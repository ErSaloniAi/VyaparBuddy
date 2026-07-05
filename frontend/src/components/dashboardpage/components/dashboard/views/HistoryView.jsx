import { useState } from "react";
import { fmtINR } from "../../../utils/format";

const FILTERS = [["all", "All Entries"], ["sale", "Sales"], ["expense", "Expenses"], ["purchase", "Purchases"], ["payment", "Payments"]];
const KEY_BY_TYPE = { sale: "sales", expense: "expenses", purchase: "purchases", payment: "payments" };

export default function HistoryView({ allHistory, onRemove }) {
  const [histFilter, setHistFilter] = useState("all");
  const filtered = histFilter === "all" ? allHistory : allHistory.filter((x) => x._type === histFilter);

  return (
    <>
      <div className="section-eyebrow">🕐 Complete Audit Log</div>
      <div className="section-title" style={{ marginBottom: 16 }}>Transaction History</div>
      <div className="history-filters" role="tablist">
        {FILTERS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={histFilter === k} className={`filter-chip ${histFilter === k ? "active" : ""}`} onClick={() => setHistFilter(k)}>
            {l}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="panel"><div className="empty-state"><div className="empty-icon">🕐</div><div className="empty-title">No entries yet</div></div></div>
      ) : (
        <div className="panel">
          <div style={{ overflowX: "auto" }}>
            <table className="vb-table">
              <thead><tr><th>Date</th><th>Type</th><th>Description</th><th>Amount</th><th>Reference</th><th></th></tr></thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontSize: 12, color: "var(--muted)" }}>{item.date}<br />{new Date(item.createdAt).toLocaleTimeString("en-IN")}</td>
                    <td><span className={`badge ${item._type === "sale" ? "badge-ok" : item._type === "expense" ? "badge-urgent" : "badge-info"}`}>{item._type.toUpperCase()}</span></td>
                    <td className="td-bold">{item._label}</td>
                    <td className={item._type === "sale" || item._type === "payment" ? "delta-up td-bold" : "delta-down td-bold"}>{fmtINR(item._amt)}</td>
                    <td style={{ fontSize: 12, color: "var(--muted)" }}>{item.customer || item.supplier || item.party || "—"}</td>
                    <td><button className="btn btn-danger btn-sm" onClick={() => onRemove(KEY_BY_TYPE[item._type], item.id)} aria-label="Delete entry">✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
