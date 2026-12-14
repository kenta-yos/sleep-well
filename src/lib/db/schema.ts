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
  index,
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
    // 夜の楽観トレーニング（2026-12〜）。形は src/lib/reflection.ts の Reflection。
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

// 心配ごと（2026-12〜）。src/lib/worries.ts を参照。結果の列は検証するまで null。
export const worries = pgTable(
  "worries",
  {
    id: serial("id").primaryKey(),
    writtenOn: date("written_on").notNull(),
    concern: text("concern").notNull().default(""),
    reason: text("reason").notNull().default(""),
    worst: text("worst").notNull().default(""),
    best: text("best").notNull().default(""),
    likely: text("likely").notNull().default(""),
    action: text("action").notNull().default(""),
    worstChance: integer("worst_chance").notNull(), // 0-100, steps of 10
    checkOn: date("check_on").notNull(),
    happened: boolean("happened"),
    compared: text("compared"), // better | same | worse
    actual: text("actual"),
    checkedOn: date("checked_on"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [index("worries_check_on_idx").on(table.checkOn)]
);

// むかしのつぶやき（シークログから取り込んだ過去のつぶやき）。日記とは別枠で、
// AI の月のまとめや検索には使わない。source_id は元アプリの id で、取り込み直しは上書き。
export const archivePosts = pgTable(
  "archive_posts",
  {
    id: serial("id").primaryKey(),
    source: text("source").notNull(),
    sourceId: text("source_id").notNull(),
    postedAt: timestamp("posted_at", { withTimezone: true }).notNull(),
    body: text("body").notNull(),
    imageText: text("image_text"), // 画像に写っている文字を書き起こしたもの。画像自体は持たない
    comments: json("comments").$type<{ at: string; body: string }[]>(), // 古い順
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [
    uniqueIndex("archive_posts_source_idx").on(table.source, table.sourceId),
    index("archive_posts_posted_at_idx").on(table.postedAt),
  ]
);

// 仮眠・昼寝（2026-12〜）。夜の睡眠とは別に、1日に何件でも持てる。開始・終了は
// 日本時間 0時からの分（0-1439）で、終了が開始より小さければ日付をまたいでいる。
export const naps = pgTable(
  "naps",
  {
    id: serial("id").primaryKey(),
    date: date("date").notNull(),
    startMinute: integer("start_minute").notNull(),
    endMinute: integer("end_minute").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [index("naps_date_idx").on(table.date)]
);

// Types
export type Nap = typeof naps.$inferSelect;
export type ArchivePost = typeof archivePosts.$inferSelect;
export type Worry = typeof worries.$inferSelect;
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
  | "reflection"
>;
