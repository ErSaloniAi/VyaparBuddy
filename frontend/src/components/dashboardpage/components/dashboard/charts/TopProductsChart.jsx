import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { fmtINR } from "../../../utils/format";

/* Top 5 products by revenue — tells the owner what to keep stocking without reading a table. */
export default function TopProductsChart({ data }) {
  if (!data.length) {
    return (
      <div className="chart-card">
        <div className="chart-card-title">Top Selling Products</div>
        <div className="empty-state" style={{ padding: 24 }}>
          <div className="empty-sub">Record a few sales to see your top products here.</div>
        </div>
      </div>
    );
  }
  return (
    <div className="chart-card">
      <div className="chart-card-title">Top Selling Products</div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 20, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line2)" horizontal={false} />
          <XAxis type="number" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tick={{ fill: "var(--body)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: "var(--vd)" }}
            formatter={(v) => fmtINR(v)}
          />
          <Bar dataKey="revenue" fill="var(--amber)" radius={[0, 4, 4, 0]} name="Revenue" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
