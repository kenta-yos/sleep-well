/**
 * Night check-in step 4 (楽観トレーニング): Seligman's explanatory style.
 * The cause of the day's best or worst event is rated, as in the ASQ, on
 * permanence, pervasiveness and personalization. Every score is 1-5 with
 * 5 = optimistic, so the bad tab flips its anchors and the stored value keeps
 * that direction. Future worries live in their own table (src/lib/worries.ts).
 */

export const REFLECTION_LABEL = "楽観トレーニング";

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
};

export type ReflectionTab = "good" | "bad";

export const REFLECTION_TABS: { tab: ReflectionTab; label: string }[] = [
  { tab: "good", label: "良かったこと" },
  { tab: "bad", label: "嫌だったこと" },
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

export const EVENT_QUESTION: Record<ReflectionTab, string> = {
  good: "今日いちばん良かったことは？",
  bad: "今日いちばん嫌だったことは？",
};
export const CAUSE_QUESTION = "いちばんの理由は？";
// Seligman's disputation: another cause that is just as believable but
// temporary, specific and not all one's own doing (the 5 side of each axis).
export const ALTERNATIVE_QUESTION = "ほかに考えられる理由は？";
export const ALTERNATIVE_HINT = "一時的・その場だけ・自分のせいではない理由";
export const ALTERNATIVE_EXAMPLE = "例：たまたま向こうが忙しかった";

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

  return out.good || out.bad ? out : null;
}

export function hasReflection(r: Reflection | null | undefined) {
  return normalizeReflection(r) != null;
}
