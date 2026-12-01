"use server";

import { db } from "@/lib/db";
import { worries } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getEffectiveToday } from "@/lib/date-utils";
import {
  WORRY_FIELDS,
  isChance,
  isCompared,
  isDate,
  type Compared,
  type WorryText,
} from "@/lib/worries";

type WorryInput = WorryText & { worstChance: number; checkOn: string };

/** Trimmed text, or an error when the input can't be saved. */
function cleanWorry(data: WorryInput, today: string, keepCheckOn?: string) {
  const text = Object.fromEntries(
    WORRY_FIELDS.map((f) => [f.key, (data[f.key] ?? "").trim()])
  ) as WorryText;
  if (!WORRY_FIELDS.some((f) => text[f.key])) throw new Error("empty worry");
  if (!isChance(data.worstChance)) throw new Error("bad chance");
  // A new check day must be after today; an edit may keep the one it has.
  if (!isDate(data.checkOn) || (data.checkOn <= today && data.checkOn !== keepCheckOn)) {
    throw new Error("bad check date");
  }
  return { ...text, worstChance: data.worstChance, checkOn: data.checkOn };
}

async function findWorry(id: number) {
  const [row] = await db.select().from(worries).where(eq(worries.id, id));
  if (!row) throw new Error("no worry");
  return row;
}

export async function createWorry(data: WorryInput) {
  const today = getEffectiveToday();
  const [row] = await db
    .insert(worries)
    .values({ writtenOn: today, ...cleanWorry(data, today) })
    .returning({ id: worries.id });
  return { id: row.id };
}

/**
 * Rewrites what was expected. Only before the worry is checked: afterwards
 * the expectation is what the outcome is compared with, and hindsight would
 * bend it.
 */
export async function updateWorry(id: number, data: WorryInput) {
  const row = await findWorry(id);
  if (row.happened != null) throw new Error("already checked");
  await db
    .update(worries)
    .set({ ...cleanWorry(data, getEffectiveToday(), row.checkOn), updatedAt: new Date() })
    .where(eq(worries.id, id));
  return { ok: true };
}

/** Records the outcome, or rewrites it. The first day it was recorded is kept. */
export async function saveWorryOutcome(
  id: number,
  outcome: { happened: boolean; compared: Compared; actual: string }
) {
  if (typeof outcome.happened !== "boolean" || !isCompared(outcome.compared)) {
    throw new Error("bad outcome");
  }
  // Allowed before the check day too: an outcome known early is best written down then.
  const row = await findWorry(id);
  const today = getEffectiveToday();
  await db
    .update(worries)
    .set({
      happened: outcome.happened,
      compared: outcome.compared,
      actual: outcome.actual.trim(),
      checkedOn: row.checkedOn ?? today,
      updatedAt: new Date(),
    })
    .where(eq(worries.id, id));
  return { ok: true };
}

export async function deleteWorry(id: number) {
  await db.delete(worries).where(eq(worries.id, id));
  return { ok: true };
}
