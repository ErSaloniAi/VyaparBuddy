import { useState } from "react";
import { fmtINR } from "../../../utils/format";

/* Daily Entry — tabs (Sales / Expenses / Fixed Expenses) instead of one long
   scroll, matching the "hide advanced details behind expandable sections" goal. */
export default function DailyEntryView({
  todayStr,
  todaySales,
  todayExp,
  todayRevenue,
  todayOrders,
  avgBill,
  todayExpAmt,
  pendingAmt,
  fixedExpenses,
  updateFixed,
  onOpenModal,
  onRemove,
}) {
  const [activeTab, setActiveTab] = useState(0)

  const safeTodaySales = Array.isArray(todaySales) ? todaySales : []
  const safeTodayExp = Array.isArray(todayExp) ? todayExp : []
  const safeFixedExpenses = fixedExpenses && typeof fixedExpenses === 'object' ? fixedExpenses : {}
  const safePendingAmt = typeof pendingAmt === 'number' ? pendingAmt : Number(pendingAmt || 0)
  const safeTodayRevenue = typeof todayRevenue === 'number' ? todayRevenue : Number(todayRevenue || 0)
  const safeTodayOrders = typeof todayOrders === 'number' ? todayOrders : Number(todayOrders || 0)
  const safeAvgBill = typeof avgBill === 'number' ? avgBill : Number(avgBill || 0)
  const safeTodayExpAmt = typeof todayExpAmt === 'number' ? todayExpAmt : Number(todayExpAmt || 0)

  const safeOnOpenModal = typeof onOpenModal === 'function' ? onOpenModal : () => {}
  const safeUpdateFixed = typeof updateFixed === 'function' ? updateFixed : () => {}
  const safeOnRemove = typeof onRemove === 'function' ? onRemove : () => {}


  return (
    <>
      <div className="section-eyebrow">📝 Data Collection</div>
      <div className="section-header">
        <div className="section-title">Daily Entry</div>
        <div style={{ display: "flex", gap: 10 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => safeOnOpenModal("addExpense")}>+ Expense</button>
            <button className="btn btn-primary btn-sm" onClick={() => safeOnOpenModal("quickSale")}>+ Sale</button>

        </div>
      </div>

      {safePendingAmt > 0 && (
        <div className="alert-banner warn">

          <span className="ab-icon">⚠️</span>
          <div className="ab-text">
            <b>Pending Collections: {fmtINR(safePendingAmt)}</b>

            <p>You have outstanding receivables. Go to Payments to follow up.</p>
          </div>
        </div>
      )}

      <div className="tab-row" role="tablist">
        {["Today's Sales", "Today's Expenses", "Fixed Expenses"].map((t, i) => (
          <button key={i} role="tab" aria-selected={activeTab === i} className={`tab-btn ${activeTab === i ? "active" : ""}`} onClick={() => setActiveTab(i)}>
            {t}
          </button>
        ))}
      </div>

      {activeTab === 0 && (
        <div className="panel">
          <div className="panel-head">
            <div className="panel-title">Sales — {todayStr}</div>
            <button className="btn btn-primary btn-sm" onClick={() => safeOnOpenModal("quickSale")}>+ Add Sale</button>

          </div>
          <div className="panel-sub">
            Revenue: <b>{fmtINR(safeTodayRevenue)}</b> · Orders: <b>{safeTodayOrders}</b> · Avg bill: <b>{fmtINR(safeAvgBill)}</b>
          </div>
          {safeTodaySales.length === 0 ? (

            <div className="empty-state">
              <div className="empty-icon">🛍️</div>
              <div className="empty-title">No sales recorded today</div>
              <div className="empty-sub">Click "Add Sale" to record your first transaction.</div>
              <button className="btn btn-primary" onClick={() => safeOnOpenModal("quickSale")}>+ Record First Sale</button>

            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="vb-table">
                <thead>
                  <tr><th>Product</th><th>Category</th><th>Qty</th><th>Selling ₹</th><th>Cost ₹</th><th>Revenue</th><th>Profit</th><th>Customer</th><th>Mode</th><th></th></tr>
                </thead>
                <tbody>
                  {safeTodaySales.map((s) => (

                    <tr key={s.id}>
                      <td className="td-bold">{s.product}</td>
                      <td><span className="badge badge-info">{s.category}</span></td>
                      <td>{s.qty}</td>
                      <td>{fmtINR(s.price)}</td>
                      <td style={{ color: "var(--muted)" }}>{fmtINR(s.costPrice)}</td>
                      <td className="delta-up td-bold">{fmtINR(s.qty * s.price)}</td>
                      <td className={s.qty * (s.price - s.costPrice) >= 0 ? "delta-up" : "delta-down"}>
                        {fmtINR(s.qty * (s.price - (s.costPrice || 0)))}
                      </td>
                      <td>{s.customer || "Walk-in"}</td>
                      <td><span className="badge badge-neutral">{s.payMode}</span></td>
                      <td><button className="btn btn-danger btn-sm" onClick={() => safeOnRemove("sales", s.id)} aria-label={`Delete sale of ${s.product}`}>✕</button></td>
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
            <button className="btn btn-secondary btn-sm" onClick={() => safeOnOpenModal("addExpense")}>+ Add Expense</button>

          </div>
          <div className="panel-sub">Total today: <b style={{ color: "var(--rose)" }}>{fmtINR(safeTodayExpAmt)}</b></div>

          {safeTodayExp.length === 0 ? (

            <div className="empty-state">
              <div className="empty-icon">💸</div>
              <div className="empty-title">No expenses recorded today</div>
              <button className="btn btn-secondary" onClick={() => onOpenModal("addExpense")}>+ Add Expense</button>
            </div>
          ) : (
            <table className="vb-table">
              <thead><tr><th>Category</th><th>Amount</th><th>Description</th><th>Payment Mode</th><th></th></tr></thead>
              <tbody>
                {safeTodayExp.map((e) => (

                  <tr key={e.id}>
                    <td><span className="badge badge-warn">{e.category}</span></td>
                    <td className="delta-down td-bold">{fmtINR(e.amount)}</td>
                    <td style={{ color: "var(--muted)" }}>{e.description || "—"}</td>
                    <td>{e.payMode || "Cash"}</td>
                    <td><button className="btn btn-danger btn-sm" onClick={() => safeOnRemove("expenses", e.id)} aria-label="Delete expense">✕</button></td>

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
          <div className="panel-sub">These are added to every month's P&amp;L automatically. Update once per month.</div>
          <div className="form-row" style={{ marginBottom: 14 }}>
            <div className="form-group">
              <label className="form-label">Shop Rent (Monthly) <span className="required">*</span></label>
              <input className="form-input" type="number" placeholder="e.g. 80000" value={safeFixedExpenses.rent || ""} onChange={(e) => safeUpdateFixed({ rent: e.target.value })} />

              <div className="form-hint">Your monthly shop/office rent amount</div>
            </div>
            <div className="form-group">
              <label className="form-label">Total Salary Payout (Monthly) <span className="required">*</span></label>
              <input className="form-input" type="number" placeholder="e.g. 120000" value={safeFixedExpenses.salary || ""} onChange={(e) => safeUpdateFixed({ salary: e.target.value })} />
              <div className="form-hint">Total wages paid to all staff this month</div>
            </div>
          </div>
          <div style={{ padding: "14px 16px", background: "var(--paper)", borderRadius: 10, fontSize: 13 }}>
            Total fixed overhead this month:{" "}
            <b style={{ color: "var(--rose)" }}>{fmtINR(Number(safeFixedExpenses.rent || 0) + Number(safeFixedExpenses.salary || 0))}</b>
          </div>
        </div>
      )}
    </>
  );
}
