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

export async function createWorry(
  data: WorryText & { worstChance: number; checkOn: string }
) {
  const today = getEffectiveToday();
  const text = Object.fromEntries(
    WORRY_FIELDS.map((f) => [f.key, (data[f.key] ?? "").trim()])
  ) as WorryText;
  if (!WORRY_FIELDS.some((f) => text[f.key])) throw new Error("empty worry");
  if (!isChance(data.worstChance)) throw new Error("bad chance");
  if (!isDate(data.checkOn) || data.checkOn <= today) throw new Error("bad check date");

  const [row] = await db
    .insert(worries)
    .values({ writtenOn: today, ...text, worstChance: data.worstChance, checkOn: data.checkOn })
    .returning({ id: worries.id });
  return { id: row.id };
}

export async function saveWorryOutcome(
  id: number,
  outcome: { happened: boolean; compared: Compared; actual: string }
) {
  if (typeof outcome.happened !== "boolean" || !isCompared(outcome.compared)) {
    throw new Error("bad outcome");
  }
  await db
    .update(worries)
    .set({
      happened: outcome.happened,
      compared: outcome.compared,
      actual: outcome.actual.trim(),
      checkedOn: getEffectiveToday(),
      updatedAt: new Date(),
    })
    .where(eq(worries.id, id));
  return { ok: true };
}
