import { fmtINR } from "../../../utils/format";

export default function CustomersView({ customers, onOpenModal, onRemove }) {
  return (
    <>
      <div className="section-eyebrow">👥 Customer Management</div>
      <div className="section-header">
        <div className="section-title">Customers</div>
        <button className="btn btn-primary btn-sm" onClick={() => onOpenModal("addCustomer")}>+ Add Customer</button>
      </div>

      {customers.length === 0 ? (
        <div className="panel">
          <div className="empty-state">
            <div className="empty-icon">👥</div>
            <div className="empty-title">No customers added</div>
            <div className="empty-sub">Build your customer database to track credit, purchase history and retention.</div>
            <button className="btn btn-primary" onClick={() => onOpenModal("addCustomer")}>+ Add First Customer</button>
          </div>
        </div>
      ) : (
        <div className="panel">
          <div style={{ overflowX: "auto" }}>
            <table className="vb-table">
              <thead><tr><th>Name</th><th>Phone</th><th>City</th><th>Business</th><th>Credit Limit</th><th>GSTIN</th><th>Notes</th><th></th></tr></thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="td-bold">{c.name}</td>
                    <td>{c.phone}</td>
                    <td>{c.city}</td>
                    <td>{c.businessName || "—"}</td>
                    <td>{c.creditLimit ? fmtINR(c.creditLimit) : "—"}</td>
                    <td style={{ fontSize: 12, color: "var(--muted)" }}>{c.gstin || "—"}</td>
                    <td style={{ fontSize: 12, color: "var(--muted)" }}>{c.notes || "—"}</td>
                    <td><button className="btn btn-danger btn-sm" onClick={() => onRemove("customers", c.id)} aria-label={`Delete ${c.name}`}>✕</button></td>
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
