-- むかしのつぶやき: posts imported from シークログ, kept apart from daily_logs.
-- source_id is the source app's document id, so re-importing upserts.
CREATE TABLE IF NOT EXISTS "archive_posts" (
  "id" serial PRIMARY KEY,
  "source" text NOT NULL,
  "source_id" text NOT NULL,
  "posted_at" timestamp with time zone NOT NULL,
  "body" text NOT NULL,
  "tag" text,
  "created_at" timestamp with time zone DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "archive_posts_source_idx" ON "archive_posts" ("source", "source_id");
CREATE INDEX IF NOT EXISTS "archive_posts_posted_at_idx" ON "archive_posts" ("posted_at");
