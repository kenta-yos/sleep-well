"use client";

// 楽観トレーニングの楽観度の推移。良かったこと・嫌だったことを切り替えて、
// 合計（3〜15）と3軸（各1〜5）を別の帯に描く。どちらも5が楽観的。
// 毎晩どちらか1つしか書かないので、点は飛び飛びになる。線は書いた日どうしを結ぶ。

import { useState } from "react";
import { dayLabel } from "@/lib/date-utils";
import {
  AXES,
  REFLECTION_TABS,
  explanatoryTotal,
  normalizeReflection,
  type Reflection,
  type ReflectionTab,
} from "@/lib/reflection";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const TOTAL_COLOR = "oklch(0.7 0.15 250)"; // accent-blue
const AXIS_COLORS = [
  "oklch(0.72 0.17 155)", // accent-green
  "oklch(0.8 0.15 85)", // accent-yellow
  "oklch(0.65 0.2 25)", // accent-red
];
const TICK = { fontSize: 9, fill: "#596178" };

type Row = {
  label: string;
  tip: string;
  total: number | null;
  permanence: number | null;
  pervasiveness: number | null;
  personalization: number | null;
};

export function OptimismChart({
  data,
}: {
  data: { date: string; reflection: Reflection | null }[];
}) {
  const [tab, setTab] = useState<ReflectionTab>("good");

  const rows: Row[] = data.flatMap((d) => {
    const e = normalizeReflection(d.reflection)?.[tab];
    if (!e) return [];
    return [
      {
        label: d.date.slice(5),
        tip: dayLabel(d.date),
        total: explanatoryTotal(e),
        permanence: e.permanence,
        pervasiveness: e.pervasiveness,
        personalization: e.personalization,
      },
    ];
  });
  const interval = Math.max(0, Math.ceil(rows.length / 6) - 1);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">楽観度</h3>
        <div className="grid grid-cols-2 gap-1">
          {REFLECTION_TABS.map((t) => (
            <button
              key={t.tab}
              type="button"
              aria-pressed={tab === t.tab}
              onClick={() => setTab(t.tab)}
              className={`min-h-[32px] rounded-full px-3 text-xs transition-colors ${
                tab === t.tab
                  ? "border border-primary bg-primary-soft font-bold text-text"
                  : "border border-border text-text-muted"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-2xl border border-border bg-surface">
          <p className="px-4 text-center text-sm text-text-muted">
            楽観トレーニングで{tab === "good" ? "良かったこと" : "嫌だったこと"}を記録すると、ここに推移が出ます
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-0.5">
            <div className="flex items-baseline justify-between px-1">
              <p className="text-xs font-medium">合計</p>
              <p className="text-[10px] text-text-muted">3〜15・大きいほど楽観的</p>
            </div>
            <div className="h-28">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ left: -6, right: 8, top: 4, bottom: 0 }}>
                  <XAxis dataKey="label" tick={false} height={4} />
                  <YAxis domain={[3, 15]} ticks={[3, 9, 15]} tick={TICK} width={34} />
                  <Line
                    type="monotone"
                    dataKey="total"
                    name="合計"
                    stroke={TOTAL_COLOR}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                    connectNulls
                    isAnimationActive={false}
                  />
                  <Tooltip content={<Tip tab={tab} />} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-1">
              <p className="text-xs font-medium">3つの軸</p>
              <p className="flex gap-2 text-[10px] text-text-muted">
                {AXES.map((a, i) => (
                  <span key={a.axis} className="flex items-center gap-1">
                    <span className="inline-block h-0.5 w-3" style={{ background: AXIS_COLORS[i] }} />
                    {a[tab][1]}
                  </span>
                ))}
              </p>
            </div>
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ left: -6, right: 8, top: 4, bottom: 0 }}>
                  <XAxis dataKey="label" tick={TICK} interval={interval} height={18} />
                  <YAxis domain={[1, 5]} ticks={[1, 3, 5]} tick={TICK} width={34} />
                  {AXES.map((a, i) => (
                    <Line
                      key={a.axis}
                      type="monotone"
                      dataKey={a.axis}
                      name={a[tab][1]}
                      stroke={AXIS_COLORS[i]}
                      strokeWidth={1.75}
                      dot={{ r: 1.75 }}
                      connectNulls
                      isAnimationActive={false}
                    />
                  ))}
                  <Tooltip content={<Tip tab={tab} />} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <p className="px-1 text-[11px] leading-relaxed text-text-muted">
            どちらも5が楽観的です。嫌だったことは「一時的・個別的・外向的」と捉えるほど大きくなります。
          </p>
        </>
      )}
    </div>
  );
}

function Tip({
  tab,
  active,
  payload,
}: {
  tab: ReflectionTab;
  active?: boolean;
  payload?: { payload: Row }[];
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 text-xs shadow-sm">
      <p className="mb-1 text-text-muted">{d.tip}</p>
      <p className="font-medium">合計 {d.total ?? "-"}</p>
      {AXES.map((a) => (
        <p key={a.axis} className="text-text-muted">
          {a[tab][1]} {d[a.axis] ?? "-"}
        </p>
      ))}
    </div>
  );
}
