import { useState } from "react";
import { today } from "../../../utils/format";
import { EXP_CATS, PAY_MODES } from "../../../utils/constants";
import { useToast } from "../../../context/ToastContext";

export default function ExpenseForm({ onSave, onCancel }) {
  const { showToast } = useToast();
  const [f, setF] = useState({ category: "", amount: "", description: "", payMode: "Cash", vendor: "", receipt: "", date: today() });
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const submit = () => {
    if (!f.category || !f.amount) return showToast("Category and amount are required.", "error");
    onSave(f);
  };
  return (
    <>
      <div className="form-section-divider">Expense Details</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Date <span className="required">*</span></label>
          <input className="form-input" type="date" value={f.date} onChange={set("date")} />
        </div>
        <div className="form-group">
          <label className="form-label">Expense Category <span className="required">*</span></label>
          <select className="form-select" value={f.category} onChange={set("category")}>
            <option value="">Select category</option>
            {EXP_CATS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Amount (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="e.g. 2500" value={f.amount} onChange={set("amount")} />
        </div>
        <div className="form-group">
          <label className="form-label">Payment Mode <span className="required">*</span></label>
          <select className="form-select" value={f.payMode} onChange={set("payMode")}>
            {PAY_MODES.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Vendor / Paid To</label>
          <input className="form-input" placeholder="e.g. UGVCL, Landlord name" value={f.vendor} onChange={set("vendor")} />
        </div>
        <div className="form-group">
          <label className="form-label">Receipt / Bill Number</label>
          <input className="form-input" placeholder="For audit trail" value={f.receipt} onChange={set("receipt")} />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Description / Notes</label>
        <textarea className="form-textarea" rows={2} placeholder="What was this expense for?" value={f.description} onChange={set("description")} />
      </div>
      <div className="btn-row">
        <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" onClick={submit}>✓ Save Expense</button>
      </div>
    </>
  );
}
