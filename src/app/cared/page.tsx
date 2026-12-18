import Link from "next/link";
import { getCaredEntries } from "@/lib/db/queries";
import { formatDateJP } from "@/lib/date-utils";
import { CARED_LABEL, CARED_WHY, splitCared } from "@/lib/cared";
import { ReviewTabs } from "@/components/layout/review-tabs";
import { MonthPicker } from "./month-picker";

export const dynamic = "force-dynamic";

/** One heart colour per card, in a fixed order, so neighbouring cards differ. */
const HEARTS = ["text-coral", "text-accent-yellow", "text-accent-green", "text-accent-purple", "text-sky"];

/** The running total, then one chosen month: a day per fold, newest day open. */
export default async function CaredListPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month } = await searchParams;
  const entries = await getCaredEntries();
  const months = new Map<string, { date: string; items: string[] }[]>();
  let total = 0;
  for (const e of entries) {
    const m = e.date.slice(0, 7);
    const items = splitCared(e.cared);
    total += items.length;
    months.set(m, [...(months.get(m) ?? []), { date: e.date, items }]);
  }

  const monthList = [...months].map(([key, list]) => ({
    key,
    count: list.reduce((sum, e) => sum + e.items.length, 0),
  }));
  const shown = month && months.has(month) ? month : monthList[0]?.key;
  const days = shown ? (months.get(shown) ?? []) : [];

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

      {shown && (
        <section className="space-y-3">
          <MonthPicker months={monthList} value={shown} />

          {days.map((e, d) => (
            <details key={e.date} open={d === 0} className="group">
              <summary className="flex cursor-pointer list-none items-center gap-2 py-1.5 text-sm [&::-webkit-details-marker]:hidden">
                <span className="font-bold">{formatDateJP(e.date)}</span>
                <span className="text-xs text-text-muted">{e.items.length}件</span>
                <span className="h-px flex-1 bg-border" />
                <span aria-hidden className="text-xs text-text-muted transition-transform group-open:rotate-180">
                  ▼
                </span>
              </summary>
              <ul className="mt-1.5 space-y-2 pb-2">
                {e.items.map((c, i) => {
                  const heart = HEARTS[n++ % HEARTS.length];
                  return (
                    <li key={i} className="flex gap-2.5 rounded-2xl bg-surface px-4 py-3">
                      <span aria-hidden className={`pt-px text-sm ${heart}`}>
                        ♥
                      </span>
                      <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{c}</p>
                    </li>
                  );
                })}
              </ul>
              <Link href={`/log?date=${e.date}`} className="block pb-2 text-right text-xs text-primary">
                この日のページへ
              </Link>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
