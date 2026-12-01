import type { Reflection } from "@/lib/reflection";
import {
  pgTable,
  text,
  date,
  integer,
  json,
  timestamp,
  serial,
  boolean,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const sleepRecords = pgTable(
  "sleep_records",
  {
    id: serial("id").primaryKey(),
    date: date("date").notNull(),
    bedtime: timestamp("bedtime", { withTimezone: true }),
    wakeTime: timestamp("wake_time", { withTimezone: true }),
    totalSleepMinutes: integer("total_sleep_minutes"),
    deepMinutes: integer("deep_minutes"),
    lightMinutes: integer("light_minutes"),
    remMinutes: integer("rem_minutes"),
    awakeMinutes: integer("awake_minutes"),
    avgHeartRate: integer("avg_heart_rate"),
    minHeartRate: integer("min_heart_rate"),
    maxHeartRate: integer("max_heart_rate"),
    stageItems: json("stage_items"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [uniqueIndex("sleep_records_date_idx").on(table.date)]
);

export const dailyLogs = pgTable(
  "daily_logs",
  {
    id: serial("id").primaryKey(),
    date: date("date").notNull(),
    freshnessScore: integer("freshness_score"), // 1-5
    stressSources: json("stress_sources").$type<Record<string, number>>(),
    alcohol: boolean("alcohol").default(false),
    exercise: boolean("exercise").default(false),
    socializing: boolean("socializing").default(false),
    bathing: boolean("bathing").default(false),
    intenseFocus: boolean("intense_focus").default(false),
    reading: boolean("reading").default(false),
    lateMeal: boolean("late_meal").default(false),
    note: text("note"),
    // TDMS（2026-09〜の毎晩尺度）。快適度・覚醒度は活性度と安定度から
    // 一意に決まるので保存しない。
    tdmsAnswers: json("tdms_answers"),
    tdmsVitality: integer("tdms_vitality"), // 活性度 -10〜+10
    tdmsStability: integer("tdms_stability"), // 安定度 -10〜+10
    // I-PANAS-SF（〜2026-09）。過去データを読むために残す。
    panasAnswers: json("panas_answers"),
    panasPositive: integer("panas_positive"),
    panasNegative: integer("panas_negative"),
    // 夜のふりかえり（2026-12〜）。形は src/lib/reflection.ts の Reflection。
    reflection: json("reflection").$type<Reflection>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [uniqueIndex("daily_logs_date_idx").on(table.date)]
);

export const aiInsights = pgTable(
  "ai_insights",
  {
    id: serial("id").primaryKey(),
    date: date("date").notNull(),
    type: text("type").notNull(), // 'monthly' — the month's 1st is the date
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  // One insight per (month, type): regenerating replaces instead of piling up.
  (table) => [uniqueIndex("ai_insights_date_type_idx").on(table.date, table.type)]
);

// 月末の夜ログで登録する翌月の目標。夜ログを書くたびに目に入るよう表示する。
export const monthlyGoals = pgTable(
  "monthly_goals",
  {
    id: serial("id").primaryKey(),
    month: date("month").notNull(), // the month's 1st
    goals: json("goals").$type<string[]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [uniqueIndex("monthly_goals_month_idx").on(table.month)]
);

// Types
export type SleepRecord = typeof sleepRecords.$inferSelect;
export type NewSleepRecord = typeof sleepRecords.$inferInsert;
export type DailyLog = typeof dailyLogs.$inferSelect;
export type NewDailyLog = typeof dailyLogs.$inferInsert;
export type AiInsight = typeof aiInsights.$inferSelect;

// The subsets the trends charts actually read. Keeps the page from shipping
// stage_items, PANAS answers and diary notes to the browser.
export type TrendsSleep = Pick<
  SleepRecord,
  | "date"
  | "totalSleepMinutes"
  | "deepMinutes"
  | "lightMinutes"
  | "remMinutes"
  | "avgHeartRate"
  | "minHeartRate"
  | "maxHeartRate"
> & {
  // Serialized to ISO strings before crossing the server/client boundary.
  bedtime: string | null;
  wakeTime: string | null;
};
export type TrendsLog = Pick<
  DailyLog,
  | "date"
  | "freshnessScore"
  | "stressSources"
  | "tdmsVitality"
  | "tdmsStability"
  | "exercise"
  | "alcohol"
  | "socializing"
  | "bathing"
  | "intenseFocus"
  | "reading"
  | "lateMeal"
>;
