// Import シークログ posts (JSON from the Mac app's Firestore cache) into archive_posts.
// Usage: npx tsx --env-file=.env.local scripts/import-seclog.ts <posts.json>
// Re-running upserts by the post's id, so it is safe to import a fuller cache later.
// imageText is the text read off the post's images; a row without it keeps what is stored.
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

type Row = { id: string; date: string; message: string; tag: string | null; imageText?: string | null };

const sql = neon(process.env.DATABASE_URL!);
const rows: Row[] = JSON.parse(readFileSync(process.argv[2], "utf8"));

async function main() {
  for (const r of rows) {
    await sql`
      INSERT INTO archive_posts (source, source_id, posted_at, body, tag, image_text)
      VALUES ('seclog', ${r.id}, ${r.date}, ${r.message}, ${r.tag || null}, ${r.imageText || null})
      ON CONFLICT (source, source_id) DO UPDATE
        SET posted_at = EXCLUDED.posted_at, body = EXCLUDED.body, tag = EXCLUDED.tag,
            image_text = COALESCE(EXCLUDED.image_text, archive_posts.image_text)`;
  }
  const [{ count }] = await sql`SELECT count(*) FROM archive_posts`;
  console.log(`imported ${rows.length}, table now has ${count}`);
}
main();
