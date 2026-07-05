import { useState } from "react";
import { today } from "../../../utils/format";
import { PAY_MODES, SUPPLIERS } from "../../../utils/constants";
import { useToast } from "../../../context/ToastContext";

export default function PaymentForm({ type, customers, onSave, onCancel }) {
  const { showToast } = useToast();
  const isIn = type === "receivable";
  const [f, setF] = useState({ party: "", amount: "", dueDate: "", payMode: "UPI", notes: "", received: false, type });
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const submit = () => {
    if (!f.party || !f.amount) return showToast("Party name and amount are required.", "error");
    onSave({ ...f, date: today() });
  };
  return (
    <>
      <div className="form-section-divider">{isIn ? "Customer Payment Received" : "Supplier Payment Made"}</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">{isIn ? "Customer Name" : "Supplier Name"} <span className="required">*</span></label>
          <input className="form-input" list="party-list" placeholder={isIn ? "Who paid you?" : "Who did you pay?"} value={f.party} onChange={set("party")} />
          <datalist id="party-list">
            {customers.map((c) => <option key={c.id} value={c.name} />)}
            {SUPPLIERS.map((s) => <option key={s} value={s} />)}
          </datalist>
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
            {PAY_MODES.map((m) => <option key={m}>{m}</option>)}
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
      <div className="btn-row">
        <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button className="btn btn-teal" onClick={submit}>✓ Save Payment</button>
      </div>
    </>
  );
}
