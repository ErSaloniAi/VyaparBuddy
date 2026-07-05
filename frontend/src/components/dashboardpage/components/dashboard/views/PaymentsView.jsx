import { fmtINR } from "../../../utils/format";

export default function PaymentsView({ payments, pendingAmt, onOpenModal, onMarkPaid }) {
  const receivedTotal = payments.filter((p) => p.type === "receivable" && p.received).reduce((a, p) => a + Number(p.amount), 0);
  const payableDue = payments.filter((p) => p.type === "payable" && !p.received).reduce((a, p) => a + Number(p.amount), 0);

  return (
    <>
      <div className="section-eyebrow">💰 Cash Flow Management</div>
      <div className="section-header">
        <div className="section-title">Payments</div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => onOpenModal("addPaymentOut")}>− Pay Supplier</button>
          <button className="btn btn-teal btn-sm" onClick={() => onOpenModal("addPayment")}>+ Payment Received</button>
        </div>
      </div>

      <div className="kpi-row" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        <div className="kpi-card" style={{ "--accent": "var(--teal)" }}>
          <div className="kpi-label">Total Received (Month)</div>
          <div className="kpi-value">{fmtINR(receivedTotal)}</div>
        </div>
        <div className="kpi-card" style={{ "--accent": "var(--rose)" }}>
          <div className="kpi-label">Pending Receivables</div>
          <div className="kpi-value">{fmtINR(pendingAmt)}</div>
        </div>
        <div className="kpi-card" style={{ "--accent": "var(--amber)" }}>
          <div className="kpi-label">Supplier Payments Due</div>
          <div className="kpi-value">{fmtINR(payableDue)}</div>
        </div>
      </div>

      {payments.length === 0 ? (
        <div className="panel">
          <div className="empty-state">
            <div className="empty-icon">💳</div>
            <div className="empty-title">No payment records</div>
            <button className="btn btn-teal" onClick={() => onOpenModal("addPayment")}>+ Record Payment</button>
          </div>
        </div>
      ) : (
        <div className="panel">
          <div style={{ overflowX: "auto" }}>
            <table className="vb-table">
              <thead><tr><th>Party</th><th>Type</th><th>Amount</th><th>Due Date</th><th>Mode</th><th>Notes</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="td-bold">{p.party}</td>
                    <td><span className={`badge ${p.type === "receivable" ? "badge-ok" : "badge-warn"}`}>{p.type === "receivable" ? "Customer Owes" : "We Owe Supplier"}</span></td>
                    <td className={p.type === "receivable" ? "delta-up td-bold" : "delta-down td-bold"}>{fmtINR(p.amount)}</td>
                    <td>{p.dueDate || "—"}</td>
                    <td>{p.payMode || "—"}</td>
                    <td style={{ fontSize: 12, color: "var(--muted)" }}>{p.notes || "—"}</td>
                    <td><span className={`badge ${p.received ? "badge-ok" : "badge-urgent"}`}>{p.received ? "Settled" : "Pending"}</span></td>
                    <td>{!p.received && <button className="btn btn-teal btn-sm" onClick={() => onMarkPaid(p.id)}>Mark Paid</button>}</td>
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
