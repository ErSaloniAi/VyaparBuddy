import { useState } from "react";
import { today } from "../../../utils/format";
import { SUPPLIERS, PAY_MODES } from "../../../utils/constants";
import { useToast } from "../../../context/ToastContext";

export default function PurchaseForm({ products, onSave, onCancel }) {
  const { showToast } = useToast();
  const [f, setF] = useState({ product: "", sku: "", supplier: "", qty: "", ratePerUnit: "", totalAmount: "", payMode: "Cheque", invoiceNo: "", notes: "", date: today() });
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const calcTotal = () => {
    const qtyNum = Number(f.qty);
    const rateNum = Number(f.ratePerUnit);
    if (!Number.isFinite(qtyNum) || !Number.isFinite(rateNum)) return;
    if (f.qty === "" || f.ratePerUnit === "") return;
    setF((p) => ({ ...p, totalAmount: (Number(p.qty) * Number(p.ratePerUnit)).toString() }));
  };

  const submit = () => {
    if (!f.product || !f.qty || !f.totalAmount) return showToast("Product, quantity and total amount are required.", "error");
    onSave(f);
  };

  return (
    <>
      <div className="form-section-divider">Purchase Details</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Date <span className="required">*</span></label>
          <input className="form-input" type="date" value={f.date} onChange={set("date")} />
        </div>
        <div className="form-group">
          <label className="form-label">Product / Item Name <span className="required">*</span></label>
          <input className="form-input" list="prod-purchase-list" placeholder="Type or select" value={f.product} onChange={set("product")} />
          <datalist id="prod-purchase-list">{products.map((p) => <option key={p.id} value={p.name} />)}</datalist>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Supplier <span className="required">*</span></label>
          <select className="form-select" value={f.supplier} onChange={set("supplier")}>
            <option value="">Select supplier</option>
            {SUPPLIERS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Invoice / Bill Number</label>
          <input className="form-input" placeholder="Supplier invoice ref" value={f.invoiceNo} onChange={set("invoiceNo")} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Quantity Purchased <span className="required">*</span></label>
          <input className="form-input" type="number" value={f.qty} onChange={set("qty")} onBlur={calcTotal} />
        </div>
        <div className="form-group">
          <label className="form-label">Rate per Unit (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" value={f.ratePerUnit} onChange={set("ratePerUnit")} onBlur={calcTotal} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Total Amount (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" value={f.totalAmount} onChange={set("totalAmount")} />
          <div className="form-hint">Including GST/transport if applicable</div>
        </div>
        <div className="form-group">
          <label className="form-label">Payment Mode</label>
          <select className="form-select" value={f.payMode} onChange={set("payMode")}>
            {PAY_MODES.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Notes</label>
        <textarea className="form-textarea" rows={2} placeholder="Any additional notes about this purchase" value={f.notes} onChange={set("notes")} />
      </div>
      <div className="btn-row">
        <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button className="btn btn-amber" onClick={submit}>✓ Save Purchase</button>
      </div>
    </>
  );
}
