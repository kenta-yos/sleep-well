-- 仮眠・昼寝。夜の睡眠（sleep_records, 1日1件）とは別に、1日に何件でも持てる。
-- 開始・終了は日本時間の 0時からの分（0-1439）。終了が開始より小さければ日付をまたいだ仮眠。
CREATE TABLE IF NOT EXISTS "naps" (
  "id" serial PRIMARY KEY,
  "date" date NOT NULL,
  "start_minute" integer NOT NULL,
  "end_minute" integer NOT NULL,
  "created_at" timestamp with time zone DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "naps_date_idx" ON "naps" ("date");
