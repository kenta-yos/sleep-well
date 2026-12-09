import Link from "next/link";
import { getArchivePosts } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
const NO_TAG = "タグなし";

type Comment = { at: string; body: string };
type Post = {
  id: number;
  body: string;
  tag: string | null;
  imageText: string | null;
  comments: Comment[];
  date: string;
  time: string;
};

/** JST calendar date and time of day of a timestamp. */
function jst(at: Date) {
  const iso = new Date(at.getTime() + 9 * 60 * 60 * 1000).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

function archiveHref(tag: string | null, q: string) {
  const p = new URLSearchParams();
  if (tag) p.set("tag", tag);
  if (q) p.set("q", q);
  const s = p.toString();
  return s ? `/archive?${s}` : "/archive";
}

/** むかしのつぶやき: posts imported from シークログ, apart from the diary. */
export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string; q?: string }>;
}) {
  const { tag = null, q: rawQ = "" } = await searchParams;
  const q = rawQ.trim();
  const rows = await getArchivePosts();
  const all: Post[] = rows.map((r) => ({
    id: r.id,
    body: r.body,
    tag: r.tag,
    imageText: r.imageText,
    comments: r.comments ?? [],
    ...jst(r.postedAt),
  }));

  const tagCounts = new Map<string, number>();
  for (const p of all) {
    const t = p.tag || NO_TAG;
    tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  }
  const tags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]);

  const keywords = q.split(/[\s　]+/).filter(Boolean).map((k) => k.toLowerCase());
  const shown = all.filter(
    (p) =>
      (!tag || (p.tag || NO_TAG) === tag) &&
      keywords.every((k) => searchText(p).includes(k))
  );

  // Month → day → posts, newest first (rows already come newest first).
  const months: { month: string; count: number; days: { date: string; posts: Post[] }[] }[] = [];
  for (const p of shown) {
    const month = p.date.slice(0, 7);
    let m = months[months.length - 1];
    if (m?.month !== month) months.push((m = { month, count: 0, days: [] }));
    let d = m.days[m.days.length - 1];
    if (d?.date !== p.date) m.days.push((d = { date: p.date, posts: [] }));
    d.posts.push(p);
    m.count++;
  }

  const first = all[all.length - 1]?.date;
  const last = all[0]?.date;
  const ym = (d: string) => `${Number(d.slice(0, 4))}年${Number(d.slice(5, 7))}月`;

  return (
    <div className="space-y-4">
      <Link href="/log" className="inline-flex min-h-[40px] items-center gap-1 text-sm text-text-muted">
        <span aria-hidden>‹</span> カレンダー
      </Link>

      <div className="space-y-1">
        <h1 className="text-xl font-bold">むかしのつぶやき</h1>
        <p className="text-xs text-text-muted">
          シークログより
          {first && last && `・${ym(first)}〜${ym(last)}`}・{all.length}件
        </p>
      </div>

      {all.length > 0 && (
        <>
          <form action="/archive" className="flex gap-2">
            {tag && <input type="hidden" name="tag" value={tag} />}
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="キーワードで探す"
              className="min-h-[44px] flex-1 rounded-xl border border-border bg-surface px-3 text-base"
            />
            <button type="submit" className="min-h-[44px] rounded-xl bg-primary-soft px-4 text-sm text-primary">
              探す
            </button>
          </form>

          <div className="-mx-1 flex flex-wrap gap-1.5">
            <TagChip href={archiveHref(null, q)} active={!tag} label="すべて" />
            {tags.map(([t, n]) => (
              <TagChip key={t} href={archiveHref(t, q)} active={tag === t} label={`${t} ${n}`} />
            ))}
          </div>
        </>
      )}

      {(tag || q) && (
        <p className="text-xs text-text-muted">
          {shown.length}件
          <Link href="/archive" className="ml-3 text-primary">
            絞り込みを外す
          </Link>
        </p>
      )}

      {all.length === 0 ? (
        <p className="py-10 text-center text-sm text-text-muted">まだ取り込まれていません</p>
      ) : shown.length === 0 ? (
        <p className="py-10 text-center text-sm text-text-muted">見つかりませんでした</p>
      ) : (
        <div>
          {months.map((m) => (
            <section key={m.month}>
              <h2 className="sticky top-[env(safe-area-inset-top,0px)] z-10 -mx-4 flex items-baseline justify-between border-b border-border bg-background/95 px-4 py-2 backdrop-blur-sm">
                <span className="text-sm font-bold">{ym(m.month)}</span>
                <span className="text-[11px] text-text-muted">{m.count}件</span>
              </h2>
              {m.days.map((d) => (
                <div key={d.date} className="border-b border-border/60 py-3">
                  <p className="pb-1.5 text-[11px] text-text-muted">{dayLabel(d.date)}</p>
                  <ul className="space-y-2.5">
                    {d.posts.map((p) => (
                      <li key={p.id} className="flex gap-3">
                        <span className="w-10 shrink-0 pt-[3px] text-[11px] tabular-nums text-text-muted">
                          {p.time}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{p.body}</p>
                          {p.imageText && (
                            <div className="rounded-lg border border-border/70 px-2.5 py-1.5">
                              <p className="text-[10px] text-text-muted">画像</p>
                              <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-text-muted">
                                {p.imageText}
                              </p>
                            </div>
                          )}
                          {p.comments.map((c, i) => (
                            <div key={i} className="border-l-2 border-border pl-2.5">
                              <p className="text-[10px] text-text-muted">{commentStamp(p.date, c.at)}</p>
                              <p className="whitespace-pre-wrap break-words text-xs leading-relaxed">{c.body}</p>
                            </div>
                          ))}
                          {p.tag && <p className="text-[11px] text-text-muted">#{p.tag}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function searchText(p: Post) {
  return [p.body, p.imageText ?? "", ...p.comments.map((c) => c.body)].join("\n").toLowerCase();
}

/** A comment's time; with its date when written on a later day than the post. */
function commentStamp(postDate: string, at: string) {
  const { date, time } = jst(new Date(at));
  return date === postDate ? `コメント・${time}` : `コメント・${dayLabel(date)} ${time}`;
}

function dayLabel(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return `${m}/${d}（${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}）`;
}

function TagChip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-[36px] items-center rounded-full px-3 text-xs ${
        active ? "bg-primary-soft font-bold text-text" : "bg-surface text-text-muted"
      }`}
    >
      {label}
    </Link>
  );
}
