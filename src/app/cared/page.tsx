import Link from "next/link";
import { getCaredEntries } from "@/lib/db/queries";
import { formatDateJP } from "@/lib/date-utils";
import { CARED_LABEL, CARED_WHY, splitCared } from "@/lib/cared";
import { ReviewTabs } from "@/components/layout/review-tabs";

export const dynamic = "force-dynamic";

/** One warm accent per card, in a fixed order, so neighbouring cards differ. */
const ACCENTS = [
  { bar: "bg-coral", dot: "text-coral" },
  { bar: "bg-accent-yellow", dot: "text-accent-yellow" },
  { bar: "bg-accent-green", dot: "text-accent-green" },
  { bar: "bg-accent-purple", dot: "text-accent-purple" },
  { bar: "bg-sky", dot: "text-sky" },
];

/** Every 大切にされたこと so far, newest first, a month at a time. */
export default async function CaredListPage() {
  const entries = await getCaredEntries();
  const months = new Map<string, { date: string; items: string[] }[]>();
  let total = 0;
  for (const e of entries) {
    const m = e.date.slice(0, 7);
    const items = splitCared(e.cared);
    total += items.length;
    months.set(m, [...(months.get(m) ?? []), { date: e.date, items }]);
  }

  let n = 0;

  return (
    <div className="space-y-5">
      <ReviewTabs />

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-coral-soft via-[#fff4dc] to-[#fde9f1] p-5">
        <span aria-hidden className="pointer-events-none absolute -right-2 -top-3 text-[88px] leading-none text-coral/15">
          ♥
        </span>
        <h1 className="text-lg font-bold text-coral-text">{CARED_LABEL}</h1>
        {total > 0 ? (
          <p className="mt-2 flex items-baseline gap-1.5 text-coral-text">
            <span className="text-5xl font-bold tabular-nums tracking-tight">{total}</span>
            <span className="text-base font-bold">件 受け取ってきた</span>
            <span className="ml-1 text-xs opacity-70">{entries.length}日分</span>
          </p>
        ) : (
          <p className="mt-2 text-sm text-coral-text">まだありません。夜のチェックインの最後に書いたものが貯まっていきます。</p>
        )}
        <p className="mt-3 text-[12.5px] leading-relaxed text-coral-text/80">{CARED_WHY}</p>
      </section>

      {[...months].map(([m, list]) => (
        <section key={m} className="space-y-4">
          <h2 className="flex items-baseline gap-2 text-base font-bold">
            {Number(m.slice(0, 4))}年{Number(m.slice(5, 7))}月
            <span className="text-xs font-normal text-text-muted">
              {list.reduce((sum, e) => sum + e.items.length, 0)}件
            </span>
          </h2>

          {list.map((e) => (
            <div key={e.date} className="space-y-2">
              <Link href={`/log?date=${e.date}`} className="flex items-center gap-2 text-xs text-text-muted">
                <span className="font-bold text-text">{formatDateJP(e.date)}</span>
                <span>{e.items.length}件</span>
                <span className="h-px flex-1 bg-border" />
              </Link>
              <ul className="space-y-2">
                {e.items.map((c, i) => {
                  const a = ACCENTS[n++ % ACCENTS.length];
                  return (
                    <li key={i} className="flex overflow-hidden rounded-2xl bg-surface shadow-[0_1px_3px_rgba(30,35,51,0.06)]">
                      <span aria-hidden className={`w-1.5 shrink-0 ${a.bar}`} />
                      <div className="flex flex-1 gap-2.5 px-3.5 py-3">
                        <span aria-hidden className={`pt-px text-sm ${a.dot}`}>
                          ♥
                        </span>
                        <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{c}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
