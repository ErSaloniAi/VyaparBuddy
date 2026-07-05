import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from "recharts";
import { fmtINR } from "../../../utils/format";

/* Revenue vs profit side-by-side — surfaces margin compression even when revenue looks fine. */
export default function RevenueProfitChart({ data }) {
  return (
    <div className="chart-card">
      <div className="chart-card-title">Revenue vs Profit (Last 7 Days)</div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line2)" vertical={false} />
          <XAxis dataKey="day" tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
          <Tooltip
            contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: "var(--vd)" }}
            formatter={(v) => fmtINR(v)}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: "var(--muted)" }} />
          <Bar dataKey="revenue" fill="var(--vl)" name="Revenue" radius={[4, 4, 0, 0]} />
          <Bar dataKey="profit" fill="var(--teal)" name="Profit" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
