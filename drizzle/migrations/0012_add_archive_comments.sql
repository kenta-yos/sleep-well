-- むかしのつぶやき: the comments left on a post, oldest first: [{ "at": ISO time, "body": text }].
ALTER TABLE "archive_posts" ADD COLUMN IF NOT EXISTS "comments" json;
