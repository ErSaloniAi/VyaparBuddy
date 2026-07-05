import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { fmtINR } from "../../../utils/format";

/* 7-day revenue trend — answers "is this week better or worse than last?" at a glance. */
export default function SalesTrendChart({ data }) {
  return (
    <div className="chart-card">
      <div className="chart-card-title">Sales Trend (Last 7 Days)</div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--violet)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--violet)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line2)" vertical={false} />
          <XAxis dataKey="day" tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
          <Tooltip
            contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: "var(--vd)" }}
            formatter={(v) => fmtINR(v)}
          />
          <Area type="monotone" dataKey="revenue" stroke="var(--violet)" strokeWidth={2} fill="url(#revGrad)" name="Revenue" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
