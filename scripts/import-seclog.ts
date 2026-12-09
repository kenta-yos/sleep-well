// Import シークログ posts (JSON from the Mac app's Firestore cache) into archive_posts.
// Usage: npx tsx --env-file=.env.local scripts/import-seclog.ts <posts.json>
// Re-running upserts by the post's id, so it is safe to import a fuller cache later.
// imageText (text read off the post's images) and comments: a row without them keeps what is stored.
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

type Row = {
  id: string;
  date: string;
  message: string;
  tag: string | null;
  imageText?: string | null;
  comments?: { at: string; body: string }[];
};

const sql = neon(process.env.DATABASE_URL!);
const rows: Row[] = JSON.parse(readFileSync(process.argv[2], "utf8"));

async function main() {
  for (const r of rows) {
    await sql`
      INSERT INTO archive_posts (source, source_id, posted_at, body, tag, image_text, comments)
      VALUES ('seclog', ${r.id}, ${r.date}, ${r.message}, ${r.tag || null}, ${r.imageText || null},
              ${r.comments?.length ? JSON.stringify(r.comments) : null})
      ON CONFLICT (source, source_id) DO UPDATE
        SET posted_at = EXCLUDED.posted_at, body = EXCLUDED.body, tag = EXCLUDED.tag,
            image_text = COALESCE(EXCLUDED.image_text, archive_posts.image_text),
            comments = COALESCE(EXCLUDED.comments, archive_posts.comments)`;
  }
  const [{ count }] = await sql`SELECT count(*) FROM archive_posts`;
  console.log(`imported ${rows.length}, table now has ${count}`);
}
main();
