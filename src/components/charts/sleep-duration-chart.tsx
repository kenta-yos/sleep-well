"use client";

import { dayLabel } from "@/lib/date-utils";
import {
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
} from "recharts";

interface DataPoint {
  date: string;
  deep: number;
  light: number;
  rem: number;
  totalMinutes: number;
  freshness?: number;
}

function formatMin(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

export function SleepDurationChart({ data }: { data: DataPoint[] }) {
  const chartData = data.map((d) => ({
    ...d,
    label: d.date.slice(5), // MM-DD
    tip: dayLabel(d.date),
    deepH: +(d.deep / 60).toFixed(1),
    lightH: +(d.light / 60).toFixed(1),
    remH: +(d.rem / 60).toFixed(1),
  }));

  if (chartData.length === 0) {
    return <EmptyChart message="睡眠データがありません" />;
  }

  // Aim for ~6 labels. The floor has to be 0, not 1: with a handful of
  // points a floor of 1 always drops every other label, so two days of
  // data showed only one date.
  const xInterval = Math.max(0, Math.ceil(chartData.length / 6) - 1);

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">睡眠時間とすっきり度</h3>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ left: -20, right: 5 }}>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "#596178" }}
              interval={xInterval}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 10, fill: "#596178" }}
              domain={[0, "auto"]}
              label={{ value: "時間", angle: -90, position: "insideLeft", fontSize: 10, fill: "#596178" }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[0, 5]}
              tick={{ fontSize: 10, fill: "#596178" }}
              hide
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                if (!d.totalMinutes && d.freshness == null) return null;
                return (
                  <div className="rounded-xl border border-border bg-surface shadow-sm px-3 py-2 text-xs">
                    <p className="text-text-muted">{d.tip}</p>
                    {d.totalMinutes > 0 && (
                      <p className="font-medium text-primary">{formatMin(d.totalMinutes)}</p>
                    )}
                    {d.deepH > 0 && <p>深い: {d.deepH}h</p>}
                    {d.lightH > 0 && <p>浅い: {d.lightH}h</p>}
                    {d.remH > 0 && <p>REM: {d.remH}h</p>}
                    {d.freshness != null && <p>すっきり度: {d.freshness}/5</p>}
                  </div>
                );
              }}
            />
            <Bar yAxisId="left" dataKey="deepH" stackId="sleep" fill="#4743b8" radius={[0, 0, 0, 0]} />
            <Bar yAxisId="left" dataKey="lightH" stackId="sleep" fill="#6e95d8" radius={[0, 0, 0, 0]} />
            <Bar yAxisId="left" dataKey="remH" stackId="sleep" fill="#a57be0" radius={[4, 4, 0, 0]} />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="freshness"
              stroke="#2e8b5a"
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-40 items-center justify-center rounded-2xl border border-border bg-surface">
      <p className="text-sm text-text-muted">{message}</p>
    </div>
  );
}
