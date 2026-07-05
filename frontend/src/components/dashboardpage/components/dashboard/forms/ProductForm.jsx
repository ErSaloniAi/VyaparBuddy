import { useState } from "react";
import { fmtINR } from "../../../utils/format";
import { CATEGORIES, SUPPLIERS } from "../../../utils/constants";
import { useToast } from "../../../context/ToastContext";

export default function ProductForm({ onSave, onCancel }) {
  const { showToast } = useToast();
  const [f, setF] = useState({ name: "", sku: "", category: "", purchasePrice: "", sellingPrice: "", stock: "", unit: "pcs", reorderLevel: "", supplier: "", description: "", hsnCode: "", gstRate: "5" });
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const margin = f.sellingPrice && f.purchasePrice ? (((f.sellingPrice - f.purchasePrice) / f.sellingPrice) * 100).toFixed(1) : null;
  const submit = () => {
    if (!f.name || !f.purchasePrice || !f.sellingPrice) return showToast("Name, purchase price and selling price are required.", "error");
    onSave(f);
  };
  return (
    <>
      <div className="form-section-divider">Product Identity</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Product Name <span className="required">*</span></label>
          <input className="form-input" placeholder="e.g. Cotton Saree — Classic Print" value={f.name} onChange={set("name")} />
        </div>
        <div className="form-group">
          <label className="form-label">SKU / Item Code <span className="required">*</span></label>
          <input className="form-input" placeholder="e.g. VB-CS-001" value={f.sku} onChange={set("sku")} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Category <span className="required">*</span></label>
          <select className="form-select" value={f.category} onChange={set("category")}>
            <option value="">Select category</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">HSN Code</label>
          <input className="form-input" placeholder="e.g. 5208 for cotton fabric" value={f.hsnCode} onChange={set("hsnCode")} />
        </div>
      </div>
      <div className="form-section-divider">Pricing &amp; Margins</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Purchase / Cost Price (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="Price you pay the supplier" value={f.purchasePrice} onChange={set("purchasePrice")} />
        </div>
        <div className="form-group">
          <label className="form-label">Selling / MRP (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="Price you charge the customer" value={f.sellingPrice} onChange={set("sellingPrice")} />
        </div>
      </div>
      {margin !== null && (
        <div style={{ padding: "10px 14px", background: "var(--paper)", borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
          Gross Margin: <b style={{ color: "var(--teal)" }}>{margin}%</b> · Profit per unit: <b>{fmtINR(f.sellingPrice - f.purchasePrice)}</b>
        </div>
      )}
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">GST Rate (%)</label>
          <select className="form-select" value={f.gstRate} onChange={set("gstRate")}>
            {["0", "5", "12", "18", "28"].map((r) => <option key={r} value={r}>{r}% GST</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Unit of Measure</label>
          <select className="form-select" value={f.unit} onChange={set("unit")}>
            {["pcs", "meters", "kg", "dozen", "box", "set"].map((u) => <option key={u}>{u}</option>)}
          </select>
        </div>
      </div>
      <div className="form-section-divider">Inventory &amp; Supplier</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Opening Stock <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="Current units in hand" value={f.stock} onChange={set("stock")} />
        </div>
        <div className="form-group">
          <label className="form-label">Reorder Level <span className="required">*</span></label>
          <input className="form-input" type="number" placeholder="Alert me when stock falls below this" value={f.reorderLevel} onChange={set("reorderLevel")} />
          <div className="form-hint">Low-stock alert triggers when stock ≤ this number</div>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Primary Supplier</label>
          <select className="form-select" value={f.supplier} onChange={set("supplier")}>
            <option value="">Select supplier</option>
            {SUPPLIERS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Product Description</label>
          <input className="form-input" placeholder="Optional details for AI context" value={f.description} onChange={set("description")} />
        </div>
      </div>
      <div className="btn-row">
        <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button className="btn btn-amber" onClick={submit}>✓ Add to Catalogue</button>
      </div>
    </>
  );
}
