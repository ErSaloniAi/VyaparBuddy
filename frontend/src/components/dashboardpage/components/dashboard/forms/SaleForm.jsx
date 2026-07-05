import { useState } from "react";
import { today, fmtINR } from "../../../utils/format";
import { CATEGORIES, PAY_MODES } from "../../../utils/constants";
import { useToast } from "../../../context/ToastContext";

export default function SaleForm({ products, customers, onSave, onCancel }) {
  const { showToast } = useToast();
  const [f, setF] = useState({ product: "", sku: "", category: "", qty: 1, price: "", costPrice: "", customer: "", payMode: "Cash", notes: "", date: today() });
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const autofill = (name) => {
    const p = products.find((x) => x.name === name);
    if (p) setF((prev) => ({ ...prev, product: name, sku: p.sku, category: p.category, price: p.sellingPrice, costPrice: p.purchasePrice }));
  };

  const profit = f.qty && f.price && f.costPrice ? f.qty * (f.price - f.costPrice) : null;

  const submit = () => {
    if (!f.product || !f.price || !f.qty) return showToast("Product, price and quantity are required.", "error");
    onSave(f);
  };

  return (
    <>
      <div className="form-section-divider">Transaction Details</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Date <span className="required">*</span></label>
          <input className="form-input" type="date" value={f.date} onChange={set("date")} />
        </div>
        <div className="form-group">
          <label className="form-label">Product Name <span className="required">*</span></label>
          <input className="form-input" list="product-list" placeholder="Type or select product" value={f.product}
            onChange={(e) => { set("product")(e); autofill(e.target.value); }} />
          <datalist id="product-list">{products.map((p) => <option key={p.id} value={p.name} />)}</datalist>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">SKU / Product Code</label>
          <input className="form-input" placeholder="e.g. VB-CS-001" value={f.sku} onChange={set("sku")} />
        </div>
        <div className="form-group">
          <label className="form-label">Category</label>
          <select className="form-select" value={f.category} onChange={set("category")}>
            <option value="">Select category</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Quantity <span className="required">*</span></label>
          <input className="form-input" type="number" min="1" value={f.qty} onChange={set("qty")} />
        </div>
        <div className="form-group">
          <label className="form-label">Selling Price per Unit (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="e.g. 850" value={f.price} onChange={set("price")} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Cost / Purchase Price per Unit (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="e.g. 510 — needed for profit calc" value={f.costPrice} onChange={set("costPrice")} />
          <div className="form-hint">Used for gross profit and margin calculation</div>
        </div>
        <div className="form-group">
          <label className="form-label">Payment Mode <span className="required">*</span></label>
          <select className="form-select" value={f.payMode} onChange={set("payMode")}>
            {PAY_MODES.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <div className="form-section-divider">Customer &amp; Notes</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Customer Name</label>
          <input className="form-input" list="customer-list" placeholder="Walk-in or existing customer" value={f.customer} onChange={set("customer")} />
          <datalist id="customer-list">{customers.map((c) => <option key={c.id} value={c.name} />)}</datalist>
        </div>
        <div className="form-group">
          <label className="form-label">Notes / Invoice Ref</label>
          <input className="form-input" placeholder="Any notes or invoice number" value={f.notes} onChange={set("notes")} />
        </div>
      </div>
      {profit !== null && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 4, padding: "12px 14px", background: "var(--paper)", borderRadius: 10, fontSize: 13 }}>
          <div>Revenue: <b style={{ color: "var(--teal)" }}>{fmtINR(f.qty * f.price)}</b></div>
          <div>COGS: <b style={{ color: "var(--rose)" }}>−{fmtINR(f.qty * f.costPrice)}</b></div>
          <div>Profit: <b style={{ color: profit >= 0 ? "var(--teal)" : "var(--rose)" }}>{fmtINR(profit)}</b></div>
        </div>
      )}
      <div className="btn-row">
        <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" onClick={submit}>✓ Save Sale</button>
      </div>
    </>
  );
}
