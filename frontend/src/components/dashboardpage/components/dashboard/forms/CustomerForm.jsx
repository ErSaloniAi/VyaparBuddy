import { useState } from "react";
import { useToast } from "../../../context/ToastContext";



export default function CustomerForm({ onSave, onCancel }) {
  const { showToast } = useToast();
  const [f, setF] = useState({ name: "", phone: "", email: "", city: "", address: "", businessName: "", gstin: "", creditLimit: "", payTerms: "Cash", notes: "" });
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const submit = () => {
    if (!f.name || !f.phone) return showToast("Name and phone are required.", "error");
    onSave(f);
  };
  return (
    <>
      <div className="form-section-divider">Customer Identity</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Full Name <span className="required">*</span></label>
          <input className="form-input" placeholder="Customer's full name" value={f.name} onChange={set("name")} />
        </div>
        <div className="form-group">
          <label className="form-label">Phone Number <span className="required">*</span></label>
          <input className="form-input" placeholder="10-digit mobile" value={f.phone} onChange={set("phone")} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Business / Shop Name</label>
          <input className="form-input" placeholder="If a business customer" value={f.businessName} onChange={set("businessName")} />
        </div>
        <div className="form-group">
          <label className="form-label">GSTIN</label>
          <input className="form-input" placeholder="For B2B invoice" value={f.gstin} onChange={set("gstin")} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">City</label>
          <input className="form-input" placeholder="e.g. Ahmedabad, Surat" value={f.city} onChange={set("city")} />
        </div>
        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="form-input" type="email" placeholder="For sending reports" value={f.email} onChange={set("email")} />
        </div>
      </div>
      <div className="form-section-divider">Credit &amp; Payment Terms</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Credit Limit (₹)</label>
          <input className="form-input" type="number" placeholder="Max outstanding allowed" value={f.creditLimit} onChange={set("creditLimit")} />
        </div>
        <div className="form-group">
          <label className="form-label">Payment Terms</label>
          <select className="form-select" value={f.payTerms} onChange={set("payTerms")}>
            {["Cash", "Net-7", "Net-14", "Net-30", "Advance"].map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Address &amp; Notes</label>
        <textarea className="form-textarea" rows={2} placeholder="Address or any notes about this customer" value={f.notes} onChange={set("notes")} />
      </div>
      <div className="btn-row">
        <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" onClick={submit}>✓ Save Customer</button>
      </div>
    </>
  );
}
