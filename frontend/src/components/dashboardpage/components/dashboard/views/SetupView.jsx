import { useToast } from "../../../context/ToastContext";

const PROFILE_FIELDS = [
  { label: "Business Name", key: "name", placeholder: "e.g. Saloni Textiles", required: true },
  { label: "Owner Name", key: "owner", placeholder: "Your name", required: true },
  { label: "GSTIN", key: "gstin", placeholder: "e.g. 24XXXXX" },
  { label: "Phone Number", key: "phone", placeholder: "10-digit mobile" },
  { label: "Email Address", key: "email", placeholder: "For report delivery" },
  { label: "City", key: "city", placeholder: "e.g. Ahmedabad" },
  { label: "Shop Address", key: "address", placeholder: "Full shop/office address" },
];

const TARGET_FIELDS = [
  { label: "Revenue Target (₹)", key: "revenue", placeholder: "e.g. 1500000" },
  { label: "Profit Target (₹)", key: "profit", placeholder: "e.g. 400000" },
  { label: "Orders Target", key: "orders", placeholder: "e.g. 2000" },
];

export default function SetupView({ business, monthlyTargets, updateBusiness, updateTargets, clearAllData, counts }) {
  const { showToast } = useToast();

  const handleClear = () => {
    if (window.confirm("Clear ALL data? This cannot be undone.")) {
      clearAllData();
      showToast("All local data has been cleared.", "success");
    }
  };

  return (
    <>
      <div className="section-eyebrow">⚙️ Configuration</div>
      <div className="section-title" style={{ marginBottom: 20 }}>Business Setup</div>
      <div className="two-col">
        <div className="panel">
          <div className="panel-title">Business Profile</div>
          <div className="panel-sub">Core business information used across all reports and AI analysis</div>
          {PROFILE_FIELDS.map((f) => (
            <div key={f.key} className="form-group">
              <label className="form-label">{f.label}{f.required && <span className="required">*</span>}</label>
              <input className="form-input" placeholder={f.placeholder} value={business[f.key] || ""} onChange={(e) => updateBusiness({ [f.key]: e.target.value })} />
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="panel">
            <div className="panel-title">Monthly Targets</div>
            <div className="panel-sub">Set targets for AI tracking and health score calculation</div>
            {TARGET_FIELDS.map((f) => (
              <div key={f.key} className="form-group">
                <label className="form-label">{f.label}</label>
                <input className="form-input" type="number" placeholder={f.placeholder} value={monthlyTargets[f.key] || ""} onChange={(e) => updateTargets({ [f.key]: e.target.value })} />
              </div>
            ))}
          </div>

          <div className="panel">
            <div className="panel-title">Data Management</div>
            <div className="panel-sub">Manage stored business data</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>
                Products: <b>{counts.products}</b> · Customers: <b>{counts.customers}</b> · Transactions: <b>{counts.transactions}</b>
              </div>
              <button className="btn btn-danger" onClick={handleClear}>🗑 Clear All Data</button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
