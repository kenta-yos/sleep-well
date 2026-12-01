/**
 * 心配ごと: Reivich & Shatté's "putting it in perspective", checked later as
 * in LaFreniere & Newman's Worry Outcome Journal (2020): on a chosen day, did
 * the worst case happen, and did things go better or worse than expected.
 * The chance of the worst case is rated when the worry is written, because
 * memory adjusts the number afterwards. Written any time, any number a day.
 */

export const WORRIES_LABEL = "心配ごと";

export type WorryText = {
  concern: string;
  reason: string;
  worst: string;
  best: string;
  likely: string;
  action: string;
};

export const WORRY_FIELDS: { key: keyof WorryText; question: string; short: string }[] = [
  { key: "concern", question: "いま気になっている未来のことは？", short: "気になっていたこと" },
  { key: "reason", question: "そう思ったきっかけは？", short: "きっかけ" },
  { key: "worst", question: "最悪の場合、どうなる？", short: "最悪の場合" },
  { key: "best", question: "最高の場合、どうなる？", short: "最高の場合" },
  { key: "likely", question: "いちばんありそうなのは？", short: "いちばんありそう" },
  { key: "action", question: "ありそうな展開に向けて、何ができる？", short: "できること" },
];

export const WORST_CHANCE_QUESTION = "最悪の場合が起こる確率は？";
export const CHECK_ON_QUESTION = "検証する日";
export const CHANCES = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const;

export type Compared = "better" | "same" | "worse";

export const HAPPENED_QUESTION = "最悪の場合は起きた？";
export const COMPARED_QUESTION = "予想と比べてどうだった？";
export const ACTUAL_QUESTION = "実際どうなった？";
export const COMPARED_OPTIONS: { value: Compared; label: string }[] = [
  { value: "better", label: "良かった" },
  { value: "same", label: "同じくらい" },
  { value: "worse", label: "悪かった" },
];

export function comparedLabel(c: string | null) {
  return COMPARED_OPTIONS.find((o) => o.value === c)?.label ?? "—";
}

export function isCompared(v: unknown): v is Compared {
  return COMPARED_OPTIONS.some((o) => o.value === v);
}

export function isChance(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 100 && v % 10 === 0;
}

export function isDate(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

/** "2026-12-01" + n days. */
export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "2026-12-01" → "2026/12/1". The year stays, as check days can be next year. */
export function shortDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return `${y}/${m}/${d}`;
}

/** Days from `from` to `to`, both "YYYY-MM-DD"; negative when `to` is earlier. */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** For lists: "12/11" this year, "2027/1/15" in another year. */
export function listDate(date: string, today: string) {
  return date.slice(0, 4) === today.slice(0, 4) ? shortDate(date).slice(5) : shortDate(date);
}

/** How far off the check day is: "あと 9 日", "今日", "3 日すぎ". */
export function checkCountdown(checkOn: string, today: string) {
  const n = daysBetween(today, checkOn);
  return n > 0 ? `あと ${n} 日` : n === 0 ? "今日" : `${-n} 日すぎ`;
}

export type WorryStats = {
  checked: number;
  notHappened: number;
  better: number;
  same: number;
  worse: number;
  /** Mean of the chances rated when written, over checked worries. */
  meanChance: number | null;
  /** Share of checked worries whose worst case happened, 0-100. */
  happenedRate: number | null;
};

export function worryStats(
  rows: { worstChance: number | null; happened: boolean | null; compared: string | null }[]
): WorryStats {
  const checked = rows.filter((r) => r.happened != null);
  const chances = checked.map((r) => r.worstChance).filter((c): c is number => c != null);
  const happened = checked.filter((r) => r.happened).length;
  return {
    checked: checked.length,
    notHappened: checked.length - happened,
    better: checked.filter((r) => r.compared === "better").length,
    same: checked.filter((r) => r.compared === "same").length,
    worse: checked.filter((r) => r.compared === "worse").length,
    meanChance: chances.length ? Math.round(chances.reduce((a, b) => a + b, 0) / chances.length) : null,
    happenedRate: checked.length ? Math.round((happened / checked.length) * 100) : null,
  };
}
