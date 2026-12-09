-- むかしのつぶやき: the text read off a post's images (the images themselves are not kept).
ALTER TABLE "archive_posts" ADD COLUMN IF NOT EXISTS "image_text" text;
