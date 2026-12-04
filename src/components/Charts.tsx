"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const GOLD = "#d4af37";
const PALETTE = ["#d4af37", "#f3dc8f", "#8a6d1c", "#9a9aa5", "#5b8fb9", "#c96f4a"];
const axis = { stroke: "#6b6b76", fontSize: 11 };
const tooltipStyle = {
  contentStyle: { background: "#111114", border: "1px solid #2a2a31", borderRadius: 8, color: "#ececf0", direction: "rtl" as const },
  labelStyle: { color: GOLD },
};

export function TimelineChart({ data }: { data: { label: string; count: number }[] }) {
  if (!data.length) return <p className="py-10 text-center text-sm text-ink-400">لا توجد تواريخ بدء كافية للرسم.</p>;
  return (
    <div className="h-64" dir="ltr">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#1f1f24" vertical={false} />
          <XAxis dataKey="label" {...axis} />
          <YAxis allowDecimals={false} {...axis} />
          <Tooltip {...tooltipStyle} formatter={(v) => [v, "إعلانات بدأت"]} />
          <Bar isAnimationActive={false} dataKey="count" fill={GOLD} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistributionPie({ data }: { data: { name: string; value: number }[] }) {
  if (!data.length) return <p className="py-10 text-center text-sm text-ink-400">لا توجد بيانات.</p>;
  return (
    <div className="h-64" dir="ltr">
      <ResponsiveContainer>
        <PieChart>
          <Pie isAnimationActive={false} data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2} stroke="#0c0c0e">
            {data.map((_, i) => (
              <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip {...tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12, color: "#c9c9d1" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CompareBars({
  data,
  keys,
}: {
  data: Record<string, string | number>[];
  keys: { key: string; label: string; color?: string }[];
}) {
  if (!data.length) return <p className="py-10 text-center text-sm text-ink-400">لا توجد بيانات.</p>;
  return (
    <div className="h-72" dir="ltr">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#1f1f24" vertical={false} />
          <XAxis dataKey="name" {...axis} />
          <YAxis {...axis} />
          <Tooltip {...tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {keys.map((k, i) => (
            <Bar isAnimationActive={false} key={k.key} dataKey={k.key} name={k.label} fill={k.color ?? PALETTE[i % PALETTE.length]} radius={[4, 4, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrackingChart({ data }: { data: { label: string; active: number; started: number; stopped: number }[] }) {
  if (!data.some((d) => d.active || d.started || d.stopped)) {
    return <p className="py-10 text-center text-sm text-ink-400">لا توجد تواريخ كافية لرسم التغيّرات بعد.</p>;
  }
  return (
    <div className="h-64" dir="ltr">
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#1f1f24" vertical={false} />
          <XAxis dataKey="label" {...axis} />
          <YAxis allowDecimals={false} {...axis} />
          <Tooltip {...tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar isAnimationActive={false} dataKey="started" name="بدأت" fill="#3f7d5a" radius={[3, 3, 0, 0]} />
          <Bar isAnimationActive={false} dataKey="stopped" name="توقفت" fill="#8a3b3b" radius={[3, 3, 0, 0]} />
          <Line isAnimationActive={false} type="monotone" dataKey="active" name="نشطة" stroke={GOLD} strokeWidth={2.5} dot={{ r: 3, fill: GOLD }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
