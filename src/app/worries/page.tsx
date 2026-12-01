import Link from "next/link";
import { getWorries } from "@/lib/db/queries";
import { getEffectiveToday } from "@/lib/date-utils";
import { WORRIES_LABEL, checkCountdown, comparedLabel, listDate, worryStats } from "@/lib/worries";
import type { Worry } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export default async function WorriesPage() {
  const today = getEffectiveToday();
  const all = await getWorries();

  const byCheckOn = (a: Worry, b: Worry) => a.checkOn.localeCompare(b.checkOn) || a.id - b.id;
  // Due: waiting longest first. Waiting: soonest first. Checked: latest check first.
  const due = all.filter((w) => w.happened == null && w.checkOn <= today).sort(byCheckOn);
  const waiting = all.filter((w) => w.happened == null && w.checkOn > today).sort(byCheckOn);
  const checked = all
    .filter((w) => w.happened != null)
    .sort((a, b) => (b.checkedOn ?? "").localeCompare(a.checkedOn ?? "") || b.id - a.id);
  const stats = worryStats(all);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{WORRIES_LABEL}</h1>
        <Link
          href="/worries/new"
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          書く
        </Link>
      </div>

      {stats.checked > 0 && (
        <div className="space-y-2 rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs text-text-muted">検証した {stats.checked} 件のうち</p>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="最悪の場合が起きなかった" value={`${stats.notHappened}件`} />
            <Stat
              label="予想より良かった"
              value={`${stats.better}件`}
              note={`同じくらい ${stats.same}・悪かった ${stats.worse}`}
            />
            <Stat
              label="記録したときの確率（平均）"
              value={stats.meanChance != null ? `${stats.meanChance}%` : "—"}
            />
            <Stat
              label="実際に起きた割合"
              value={stats.happenedRate != null ? `${stats.happenedRate}%` : "—"}
            />
          </div>
        </div>
      )}

      {all.length === 0 && (
        <div className="rounded-2xl border border-border bg-surface p-5 text-sm text-text-muted">
          まだありません。気になっている未来のことが浮かんだら「書く」から記録します。
        </div>
      )}

      <Section title="検証する日です" items={due} today={today} />
      <Section title="検証待ち" items={waiting} today={today} />
      <Section title="検証済み" items={checked} today={today} />
    </div>
  );
}

function Section({ title, items, today }: { title: string; items: Worry[]; today: string }) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-medium text-text-muted">
        {title}（{items.length}）
      </h2>
      <ul className="space-y-1.5">
        {items.map((w) => (
          <li key={w.id}>
            <WorryRow worry={w} today={today} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function WorryRow({ worry: w, today }: { worry: Worry; today: string }) {
  const checked = w.happened != null;
  const due = !checked && w.checkOn <= today;
  return (
    <Link
      href={`/worries/${w.id}`}
      className={`flex items-center gap-3 rounded-xl border bg-surface px-3.5 py-3 ${
        due ? "border-primary/60" : "border-border"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">{w.concern || w.worst || "（未記入）"}</p>
        <p className="mt-0.5 truncate text-[11px] text-text-muted">
          確率 {w.worstChance}%{checked && `・予想より${comparedLabel(w.compared)}`}
        </p>
      </div>
      {/* The check day, or the outcome once checked. */}
      <div className="shrink-0 text-right">
        {checked ? (
          <p className="text-sm font-bold">{w.happened ? "起きた" : "起きなかった"}</p>
        ) : (
          <>
            <p className="text-sm font-bold tabular-nums">{listDate(w.checkOn, today)}</p>
            <p className={`text-[11px] tabular-nums ${due ? "font-medium text-primary" : "text-text-muted"}`}>
              {checkCountdown(w.checkOn, today)}
            </p>
          </>
        )}
      </div>
      <svg className="h-4 w-4 shrink-0 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <path d="m9 5 7 7-7 7" />
      </svg>
    </Link>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <p className="text-[11px] text-text-muted">{label}</p>
      <p className="mt-0.5 text-lg font-bold tabular-nums">{value}</p>
      {note && <p className="text-[10px] text-text-muted">{note}</p>}
    </div>
  );
}
