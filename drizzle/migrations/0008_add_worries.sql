-- 心配ごと: a future worry put in perspective (worst / best / most likely /
-- what to do), with the chance of the worst case rated when written, then
-- checked on a chosen day (LaFreniere & Newman's Worry Outcome Journal):
-- did the worst case happen, and was it better or worse than expected.
-- Written any time, any number a day, so it does not live in daily_logs.
-- Outcome columns stay null until the worry is checked.
CREATE TABLE IF NOT EXISTS "worries" (
  "id" serial PRIMARY KEY,
  "written_on" date NOT NULL,
  "concern" text NOT NULL DEFAULT '',
  "worst" text NOT NULL DEFAULT '',
  "best" text NOT NULL DEFAULT '',
  "likely" text NOT NULL DEFAULT '',
  "action" text NOT NULL DEFAULT '',
  "worst_chance" integer NOT NULL,
  "check_on" date NOT NULL,
  "happened" boolean,
  "compared" text,
  "actual" text,
  "checked_on" date,
  "created_at" timestamp with time zone DEFAULT now(),
  "updated_at" timestamp with time zone DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "worries_check_on_idx" ON "worries" ("check_on");
