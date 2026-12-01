/**
 * Night check-in step 4 (ふりかえり). One exercise a night:
 * - good / bad: Seligman's explanatory style. As in the ASQ, the *cause* of
 *   the event is rated, on permanence, pervasiveness and personalization.
 *   Every score is 1-5 with 5 = optimistic, so the bad tab flips its anchors
 *   and the stored value keeps that direction.
 * - future: Reivich & Shatté's "putting it in perspective".
 */

export type Score = 1 | 2 | 3 | 4 | 5;

export type ExplanatoryEntry = {
  event: string;
  cause: string;
  permanence: Score | null;
  pervasiveness: Score | null;
  personalization: Score | null;
};

export type Reflection = {
  good?: ExplanatoryEntry;
  bad?: ExplanatoryEntry & { alternative: string };
  future?: { concern: string; worst: string; best: string; likely: string; action: string };
};

export type ReflectionTab = "good" | "bad" | "future";

export const REFLECTION_TABS: { tab: ReflectionTab; label: string }[] = [
  { tab: "good", label: "良かったこと" },
  { tab: "bad", label: "嫌だったこと" },
  { tab: "future", label: "未来のこと" },
];

export type Axis = "permanence" | "pervasiveness" | "personalization";

/** Anchors for 1 and 5. The 5 side is always the optimistic one. */
export const AXES: {
  axis: Axis;
  question: string;
  good: [string, string];
  bad: [string, string];
}[] = [
  { axis: "permanence", question: "これからも続く？", good: ["一時的", "永続的"], bad: ["永続的", "一時的"] },
  { axis: "pervasiveness", question: "他の場面にも広がる？", good: ["個別的", "普遍的"], bad: ["普遍的", "個別的"] },
  { axis: "personalization", question: "自分によるもの？", good: ["外向的", "内向的"], bad: ["内向的", "外向的"] },
];

export const EVENT_QUESTION: Record<"good" | "bad", string> = {
  good: "今日いちばん良かったことは？",
  bad: "今日いちばん嫌だったことは？",
};
export const CAUSE_QUESTION = "いちばんの理由は？";
export const ALTERNATIVE_QUESTION = "別の理由があるとしたら？";

export const FUTURE_FIELDS: { key: keyof NonNullable<Reflection["future"]>; question: string }[] = [
  { key: "concern", question: "いま気になっている未来のことは？" },
  { key: "worst", question: "最悪の場合、どうなる？" },
  { key: "best", question: "最高の場合、どうなる？" },
  { key: "likely", question: "いちばんありそうなのは？" },
  { key: "action", question: "ありそうな展開に向けて、何ができる？" },
];

/** 3-15, or null while any axis is unanswered. */
export function explanatoryTotal(e: Partial<ExplanatoryEntry> | undefined): number | null {
  if (!e) return null;
  const { permanence: a, pervasiveness: b, personalization: c } = e;
  return a != null && b != null && c != null ? a + b + c : null;
}

function isScore(v: unknown): v is Score {
  return typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5;
}

function text(v: unknown) {
  return typeof v === "string" ? v.trim() : "";
}

/**
 * Trims text, drops out-of-range scores, and leaves out tabs with nothing in
 * them. Returns null when every tab is empty.
 */
export function normalizeReflection(input: Reflection | null | undefined): Reflection | null {
  if (!input) return null;
  const out: Reflection = {};

  for (const key of ["good", "bad"] as const) {
    const e = input[key];
    if (!e) continue;
    const entry = {
      event: text(e.event),
      cause: text(e.cause),
      permanence: isScore(e.permanence) ? e.permanence : null,
      pervasiveness: isScore(e.pervasiveness) ? e.pervasiveness : null,
      personalization: isScore(e.personalization) ? e.personalization : null,
    };
    const alternative = key === "bad" ? text((e as Reflection["bad"])?.alternative) : "";
    const filled =
      entry.event || entry.cause || alternative ||
      entry.permanence != null || entry.pervasiveness != null || entry.personalization != null;
    if (!filled) continue;
    if (key === "good") out.good = entry;
    else out.bad = { ...entry, alternative };
  }

  if (input.future) {
    const f = input.future;
    const future = {
      concern: text(f.concern),
      worst: text(f.worst),
      best: text(f.best),
      likely: text(f.likely),
      action: text(f.action),
    };
    if (Object.values(future).some(Boolean)) out.future = future;
  }

  return out.good || out.bad || out.future ? out : null;
}

export function hasReflection(r: Reflection | null | undefined) {
  return normalizeReflection(r) != null;
}
