import { fmtINR } from "../../../utils/format";

/* Inventory — table already encodes Low Stock / Out of Stock / Sufficient via
   the `status` badge, satisfying the spec's "Low Stock / Out of Stock / Top
   Selling / Slow Moving" grouping together with the InventoryStatusChart and
   TopProductsChart shown on the Overview tab. */
export default function InventoryView({ products, onOpenModal, onRemove }) {
  return (
    <>
      <div className="section-eyebrow">📦 Inventory Management</div>
      <div className="section-header">
        <div className="section-title">Products &amp; Stock</div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => onOpenModal("addPurchase")}>+ Purchase</button>
          <button className="btn btn-primary btn-sm" onClick={() => onOpenModal("addProduct")}>+ Add Product</button>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="panel">
          <div className="empty-state">
            <div className="empty-icon">📦</div>
            <div className="empty-title">No products added yet</div>
            <div className="empty-sub">Add your product catalogue to enable stock tracking, reorder alerts and AI demand forecasting.</div>
            <button className="btn btn-primary" onClick={() => onOpenModal("addProduct")}>+ Add First Product</button>
          </div>
        </div>
      ) : (
        <div className="panel">
          <div style={{ overflowX: "auto" }}>
            <table className="vb-table">
              <thead>
                <tr>
                  <th>Product Name</th><th>SKU</th><th>Category</th><th>Purchase ₹</th><th>Selling ₹</th>
                  <th>Stock</th><th>Reorder Level</th><th>Supplier</th><th>Margin %</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const margin = p.sellingPrice && p.purchasePrice
                    ? (((p.sellingPrice - p.purchasePrice) / p.sellingPrice) * 100).toFixed(1)
                    : 0;
                  const status = p.stock <= 0 ? "urgent" : p.stock <= p.reorderLevel ? "warn" : "ok";
                  return (
                    <tr key={p.id}>
                      <td className="td-bold">{p.name}</td>
                      <td style={{ color: "var(--muted)", fontSize: 12 }}>{p.sku}</td>
                      <td><span className="badge badge-info">{p.category}</span></td>
                      <td>{fmtINR(p.purchasePrice)}</td>
                      <td>{fmtINR(p.sellingPrice)}</td>
                      <td style={{ fontWeight: 700, color: status === "urgent" ? "var(--rose)" : status === "warn" ? "var(--amber)" : "var(--teal)" }}>
                        {p.stock} {p.unit}
                      </td>
                      <td>{p.reorderLevel} {p.unit}</td>
                      <td style={{ fontSize: 12 }}>{p.supplier}</td>
                      <td><span className="badge badge-ok">{margin}%</span></td>
                      <td>
                        <span className={`badge badge-${status === "urgent" ? "urgent" : status === "warn" ? "warn" : "ok"}`}>
                          {status === "urgent" ? "Out of Stock" : status === "warn" ? "Low Stock" : "Sufficient"}
                        </span>
                      </td>
                      <td><button className="btn btn-danger btn-sm" onClick={() => onRemove("products", p.id)} aria-label={`Delete ${p.name}`}>✕</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
