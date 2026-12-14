import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sleepRecords, dailyLogs, worries, naps } from "@/lib/db/schema";
import { clock, napLength, napMinutes } from "@/lib/naps";
import { asc, gte, lte, and } from "drizzle-orm";
import {
  AXES,
  EVENT_QUESTION,
  CAUSE_QUESTION,
  ALTERNATIVE_QUESTION,
  REFLECTION_LABEL,
  explanatoryTotal,
  normalizeReflection,
  type Reflection,
} from "@/lib/reflection";
import { WORRY_FIELDS, WORRIES_LABEL, comparedLabel } from "@/lib/worries";
import type { Worry } from "@/lib/db/schema";

/** One worry written that day, with its outcome once checked. */
/** Indent the lines after the first so a multi-line answer stays in its item. */
const indent = (s: string) => s.replace(/\n/g, "\n    ");

function worryLines(w: Worry): string[] {
  const lines = [`${WORRIES_LABEL}:`];
  for (const f of WORRY_FIELDS) if (w[f.key]) lines.push(`  ${f.short}: ${indent(w[f.key])}`);
  lines.push(`  最悪の場合が起こる確率: ${w.worstChance}% / 検証する日: ${w.checkOn}`);
  if (w.happened != null) {
    lines.push(
      `  検証（${w.checkedOn ?? "—"}）: 最悪の場合は${w.happened ? "起きた" : "起きなかった"} / 予想より${comparedLabel(w.compared)}`
    );
    if (w.actual) lines.push(`  実際どうなった: ${indent(w.actual)}`);
  }
  return lines;
}

/** 楽観トレーニング lines for one day, or none when nothing was written. */
function reflectionLines(raw: Reflection | null): string[] {
  const r = normalizeReflection(raw);
  if (!r) return [];
  const lines = [`${REFLECTION_LABEL}:`];
  for (const key of ["good", "bad"] as const) {
    const e = r[key];
    if (!e) continue;
    lines.push(`- ${EVENT_QUESTION[key]} ${e.event || "—"}`);
    lines.push(`  ${CAUSE_QUESTION} ${e.cause || "—"}`);
    const scores = AXES.map((a) => `${a[key][1]}${e[a.axis] ?? "-"}`).join(" / ");
    lines.push(`  評価（5=楽観的）: ${scores} / 合計${explanatoryTotal(e) ?? "-"}/15`);
    if (key === "bad" && r.bad?.alternative) lines.push(`  ${ALTERNATIVE_QUESTION} ${r.bad.alternative}`);
  }
  return lines;
}

function toJST(iso: string | Date | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return new Date(d.getTime() + 9 * 60 * 60 * 1000)
    .toISOString()
    .replace("T", " ")
    .replace(/\.\d+Z$/, "");
}

const stressLabels: Record<string, string> = {
  work: "仕事",
  friends: "友人関係",
  romance: "恋愛",
  health: "体調・健康",
  money: "金銭",
  future: "将来・生き方",
  other: "その他",
};

const behaviorLabels: [string, string][] = [
  ["alcohol", "飲酒"],
  ["exercise", "運動"],
  ["socializing", "交流"],
  ["bathing", "入浴"],
  ["intenseFocus", "集中作業"],
  ["reading", "読書"],
  ["lateMeal", "遅い食事"],
];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const sleepWhere =
    from && to
      ? and(gte(sleepRecords.date, from), lte(sleepRecords.date, to))
      : from
        ? gte(sleepRecords.date, from)
        : to
          ? lte(sleepRecords.date, to)
          : undefined;

  const logWhere =
    from && to
      ? and(gte(dailyLogs.date, from), lte(dailyLogs.date, to))
      : from
        ? gte(dailyLogs.date, from)
        : to
          ? lte(dailyLogs.date, to)
          : undefined;

  const sleep = await db
    .select()
    .from(sleepRecords)
    .where(sleepWhere)
    .orderBy(asc(sleepRecords.date));

  const logs = await db
    .select()
    .from(dailyLogs)
    .where(logWhere)
    .orderBy(asc(dailyLogs.date));

  const worryWhere =
    from && to
      ? and(gte(worries.writtenOn, from), lte(worries.writtenOn, to))
      : from
        ? gte(worries.writtenOn, from)
        : to
          ? lte(worries.writtenOn, to)
          : undefined;
  const worryRows = await db
    .select()
    .from(worries)
    .where(worryWhere)
    .orderBy(asc(worries.writtenOn), asc(worries.id));
  const worryMap = new Map<string, Worry[]>();
  for (const w of worryRows) worryMap.set(w.writtenOn, [...(worryMap.get(w.writtenOn) ?? []), w]);

  const napWhere =
    from && to
      ? and(gte(naps.date, from), lte(naps.date, to))
      : from
        ? gte(naps.date, from)
        : to
          ? lte(naps.date, to)
          : undefined;
  const napRows = await db
    .select()
    .from(naps)
    .where(napWhere)
    .orderBy(asc(naps.date), asc(naps.startMinute));
  const napMap = new Map<string, string[]>();
  for (const n of napRows)
    napMap.set(n.date, [
      ...(napMap.get(n.date) ?? []),
      `${clock(n.startMinute)}〜${clock(n.endMinute)}（${napLength(napMinutes(n.startMinute, n.endMinute))}）`,
    ]);

  const logMap = new Map(logs.map((l) => [l.date, l]));
  const allDates = new Set([
    ...sleep.map((s) => s.date),
    ...logs.map((l) => l.date),
    ...worryRows.map((w) => w.writtenOn),
    ...napRows.map((n) => n.date),
  ]);
  const sortedDates = [...allDates].sort();

  const sleepMap = new Map(sleep.map((s) => [s.date, s]));

  const lines: string[] = [
    "# Sleep Well データエクスポート",
    `期間: ${sortedDates[0]} 〜 ${sortedDates[sortedDates.length - 1]}（${sortedDates.length}日分）`,
    "",
  ];

  for (const date of sortedDates) {
    const s = sleepMap.get(date);
    const l = logMap.get(date);

    lines.push(`## ${date}`);

    if (s) {
      const totalH = s.totalSleepMinutes ? `${Math.floor(s.totalSleepMinutes / 60)}h${s.totalSleepMinutes % 60}m` : "—";
      lines.push(`睡眠: ${totalH}（深い${s.deepMinutes ?? 0}分 / 浅い${s.lightMinutes ?? 0}分 / REM${s.remMinutes ?? 0}分 / 覚醒${s.awakeMinutes ?? 0}分）`);
      lines.push(`就寝: ${toJST(s.bedtime as unknown as string) ?? "—"} → 起床: ${toJST(s.wakeTime as unknown as string) ?? "—"}`);
      if (s.avgHeartRate) lines.push(`心拍: 平均${s.avgHeartRate} / 最低${s.minHeartRate ?? "—"} / 最高${s.maxHeartRate ?? "—"}`);
    }

    const dayNaps = napMap.get(date);
    if (dayNaps) lines.push(`仮眠: ${dayNaps.join(" / ")}`);

    if (l) {
      if (l.freshnessScore) lines.push(`すっきり度: ${l.freshnessScore}/5`);

      const sources = l.stressSources as Record<string, number> | null;
      if (sources) {
        const active = Object.entries(sources)
          .filter(([, v]) => v > 0)
          .map(([k, v]) => `${stressLabels[k] ?? k}:${v}`)
          .join(" / ");
        if (active) lines.push(`ストレス: ${active}`);
      }

      const tags = behaviorLabels
        .filter(([key]) => (l as Record<string, unknown>)[key] === true)
        .map(([, label]) => label);
      if (tags.length > 0) lines.push(`行動: ${tags.join("・")}`);

      if (l.note) lines.push(`日記: ${l.note}`);
      lines.push(...reflectionLines(l.reflection));
    }

    for (const w of worryMap.get(date) ?? []) lines.push(...worryLines(w));

    lines.push("");
  }

  return new NextResponse(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
