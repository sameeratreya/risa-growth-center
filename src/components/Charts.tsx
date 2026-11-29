"use client";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell, LabelList } from "recharts";

// Tooltip colours come from CSS variables so the heading stays readable in light and dark mode.
const TT = {
  contentStyle: { background: "var(--tt-bg)", border: "1px solid var(--tt-border)", borderRadius: 8, boxShadow: "0 8px 24px rgb(0 0 0 / 0.25)", fontSize: 12, padding: "8px 10px" },
  labelStyle: { color: "var(--tt-fg)", fontWeight: 600, marginBottom: 4 },
  itemStyle: { padding: 0 },
  cursor: { fill: "rgb(148 163 184 / 0.12)", stroke: "rgb(148 163 184 / 0.4)" },
} as const;

const AXIS = { fontSize: 11, fill: "#64748b" };

export function FunnelChart({ data }: { data: { stage: string; value: number; conv: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(220, data.length * 34)}>
      <BarChart data={data} layout="vertical" margin={{ left: 10, right: 60 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="stage" width={120} tick={AXIS} />
        <Tooltip {...TT} itemStyle={{ color: "var(--tt-fg)", padding: 0 }} formatter={(v) => [String(v), "Count"]} />
        <Bar dataKey="value" radius={[0, 4, 4, 0]}>
          {data.map((_, i) => <Cell key={i} fill={i >= data.length - 1 ? "#10b981" : "#6366f1"} fillOpacity={1 - i * 0.06} />)}
          <LabelList dataKey="conv" position="right" style={{ fontSize: 11, fill: "#64748b" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendChart({ data }: { data: Record<string, number | string | null>[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ left: -10, right: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" />
        <XAxis dataKey="day" tick={AXIS} tickFormatter={(d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} />
        <YAxis tick={AXIS} />
        <Tooltip {...TT} labelFormatter={(d) => `Week of ${new Date(String(d)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="qualified" name="Qualified brands" stroke="#6366f1" strokeWidth={2} dot={false} />
        <Line type="stepAfter" dataKey="qualified_goal" name="Qualified goal" stroke="#6366f1" strokeDasharray="5 4" dot={false} />
        <Line type="monotone" dataKey="confirmed" name="Confirmed partners" stroke="#10b981" strokeWidth={2} dot={false} />
        <Line type="stepAfter" dataKey="confirmed_goal" name="Confirmed goal" stroke="#10b981" strokeDasharray="5 4" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function CampaignBars({ data }: { data: { name: string; qualified: number; confirmed: number; attempts: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" />
        <XAxis dataKey="name" tick={{ ...AXIS, fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={50} />
        <YAxis tick={AXIS} />
        <Tooltip {...TT} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="attempts" name="Outreach attempts" fill="#cbd5e1" />
        <Bar dataKey="qualified" name="Qualified" fill="#6366f1" />
        <Bar dataKey="confirmed" name="Confirmed" fill="#10b981" />
      </BarChart>
    </ResponsiveContainer>
  );
}
