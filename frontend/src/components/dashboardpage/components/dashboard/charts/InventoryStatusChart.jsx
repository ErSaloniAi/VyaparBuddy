import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";

const COLORS = { ok: "var(--teal)", low: "var(--amber)", out: "var(--rose)" };
const LABELS = { ok: "Sufficient", low: "Low Stock", out: "Out of Stock" };

/* Stock health at a glance — the same status logic already used in the Inventory table. */
export default function InventoryStatusChart({ status }) {
  const chartData = Object.entries(status)
    .map(([key, value]) => ({ key, name: LABELS[key], value }))
    .filter((d) => d.value > 0);

  if (!chartData.length) {
    return (
      <div className="chart-card">
        <div className="chart-card-title">Inventory Status</div>
        <div className="empty-state" style={{ padding: 24 }}>
          <div className="empty-sub">Add products to see stock health here.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="chart-card">
      <div className="chart-card-title">Inventory Status</div>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
            {chartData.map((d) => (
              <Cell key={d.key} fill={COLORS[d.key]} />
            ))}
          </Pie>
          <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 8, fontSize: 12 }} />
          <Legend wrapperStyle={{ fontSize: 12, color: "var(--muted)" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
