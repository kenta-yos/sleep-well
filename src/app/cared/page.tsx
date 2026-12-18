import Link from "next/link";
import { getCaredEntries } from "@/lib/db/queries";
import { formatDateJP } from "@/lib/date-utils";
import { CARED_LABEL, CARED_WHY, splitCared } from "@/lib/cared";
import { ReviewTabs } from "@/components/layout/review-tabs";

export const dynamic = "force-dynamic";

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

  return (
    <div className="space-y-4">
      <ReviewTabs />

      <div className="space-y-2">
        <h1 className="text-xl font-bold">{CARED_LABEL}</h1>
        <p className="text-[13px] leading-relaxed text-text-muted">{CARED_WHY}</p>
      </div>

      {entries.length === 0 ? (
        <p className="rounded-2xl bg-surface p-4 text-sm text-text-muted">
          まだありません。夜のチェックインの最後に書いたものが貯まっていきます。
        </p>
      ) : (
        <>
          <p className="text-sm">
            これまでに <span className="text-lg font-bold tabular-nums">{total}</span> 件
            <span className="ml-1 text-xs text-text-muted">（{entries.length}日分）</span>
          </p>
          {[...months].map(([m, list]) => (
            <section key={m} className="space-y-2">
              <h2 className="text-sm font-bold">
                {Number(m.slice(0, 4))}年{Number(m.slice(5, 7))}月
                <span className="ml-2 text-xs font-normal text-text-muted">
                  {list.reduce((n, e) => n + e.items.length, 0)}件
                </span>
              </h2>
              <ul className="divide-y divide-border rounded-2xl bg-surface">
                {list.map((e) => (
                  <li key={e.date}>
                    <Link href={`/log?date=${e.date}`} className="flex gap-3 px-4 py-3">
                      <span className="w-[4.5em] shrink-0 pt-0.5 text-xs text-text-muted">{formatDateJP(e.date)}</span>
                      <ul className="space-y-1 text-sm leading-relaxed">
                        {e.items.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
