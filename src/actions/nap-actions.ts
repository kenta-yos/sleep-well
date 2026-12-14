"use server";

import { db } from "@/lib/db";
import { naps } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { napMinutes } from "@/lib/naps";

function valid(date: string, start: number, end: number) {
  const minute = (n: number) => Number.isInteger(n) && n >= 0 && n < 1440;
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && minute(start) && minute(end) && napMinutes(start, end) > 0;
}

/** Adds a nap, or rewrites one when `id` is given. */
export async function saveNap(data: { id?: number; date: string; start: number; end: number }) {
  if (!valid(data.date, data.start, data.end)) return { ok: false };
  const values = { date: data.date, startMinute: data.start, endMinute: data.end };
  if (data.id) await db.update(naps).set(values).where(eq(naps.id, data.id));
  else await db.insert(naps).values(values);
  return { ok: true };
}

export async function deleteNap(id: number) {
  await db.delete(naps).where(eq(naps.id, id));
  return { ok: true };
}
