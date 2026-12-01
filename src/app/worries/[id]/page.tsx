import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorry } from "@/lib/db/queries";
import { getEffectiveToday } from "@/lib/date-utils";
import {
  WORRY_FIELDS,
  HAPPENED_QUESTION,
  COMPARED_QUESTION,
  ACTUAL_QUESTION,
  comparedLabel,
  shortDate,
} from "@/lib/worries";
import { OutcomeForm } from "./outcome-form";
import { CheckedFooter, DeleteWorry } from "./worry-actions";

export const dynamic = "force-dynamic";

export default async function WorryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const worry = /^\d+$/.test(id) ? await getWorry(Number(id)) : null;
  if (!worry) notFound();

  const today = getEffectiveToday();
  const checked = worry.happened != null;
  const due = worry.checkOn <= today;
  const byKey = Object.fromEntries(WORRY_FIELDS.map((f) => [f.key, f.short]));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link
          href="/worries"
          aria-label="戻る"
          className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-muted hover:bg-surface"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M15 19 8 12l7-7" />
          </svg>
        </Link>
        <p className="min-w-0 flex-1 text-[13px] text-text-muted">
          {shortDate(worry.writtenOn)} に記録・{shortDate(worry.checkOn)} に検証
        </p>
        {/* What was expected can be rewritten only until the outcome is in. */}
        {!checked && (
          <Link
            href={`/worries/${worry.id}/edit`}
            className="flex min-h-[36px] shrink-0 items-center rounded-full border border-border px-3 text-xs text-text-muted"
          >
            直す
          </Link>
        )}
      </div>

      <div className="space-y-1">
        <h1 className="text-lg font-bold leading-snug">{worry.concern || "（未記入）"}</h1>
        {worry.reason && (
          <p className="whitespace-pre-wrap text-sm text-text-muted">
            {byKey.reason}：{worry.reason}
          </p>
        )}
      </div>

      {/* What was expected and what happened, row by row. */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 px-3 text-xs font-medium text-text-muted">
          <p>心配していたとき</p>
          <p className="pl-3">検証</p>
        </div>
        <Compare
          label={byKey.worst}
          then={worry.worst}
          thenNote={`確率 ${worry.worstChance}%`}
          now={checked ? (worry.happened ? "起きた" : "起きなかった") : null}
          nowLabel={HAPPENED_QUESTION}
        />
        <Compare
          label={byKey.likely}
          then={worry.likely}
          now={checked ? worry.actual || "（未記入）" : null}
          nowLabel={ACTUAL_QUESTION}
        />
        {/* Weighs the whole expectation, so it has nothing to sit beside. */}
        <div className="space-y-1 rounded-2xl border border-border bg-primary-soft/40 p-3">
          <p className="text-[11px] text-text-muted">{COMPARED_QUESTION}</p>
          <p className={`text-sm ${checked ? "font-bold" : "text-text-muted"}`}>
            {checked ? comparedLabel(worry.compared) : "まだ"}
          </p>
        </div>
      </div>

      <div className="space-y-2 rounded-2xl border border-border bg-surface p-4">
        <p className="text-xs font-medium text-text-muted">そのほかに書いたこと</p>
        <Line label={byKey.best} value={worry.best} />
        <Line label={byKey.action} value={worry.action} />
      </div>

      {checked ? (
        <CheckedFooter
          id={worry.id}
          checkedLabel={worry.checkedOn ? `${shortDate(worry.checkedOn)} に検証しました` : "検証済み"}
          happened={worry.happened!}
          compared={worry.compared}
          actual={worry.actual ?? ""}
        />
      ) : due ? (
        <OutcomeForm id={worry.id} />
      ) : (
        <p className="rounded-2xl border border-border bg-surface p-4 text-center text-sm text-text-muted">
          {shortDate(worry.checkOn)} になったら、ここで結果を記録します
        </p>
      )}

      <DeleteWorry id={worry.id} />
    </div>
  );
}

function Compare({
  label,
  then,
  thenNote,
  now,
  nowLabel,
}: {
  label: string;
  then: string;
  thenNote?: string;
  now: string | null;
  nowLabel: string;
}) {
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="space-y-1 p-3">
        <p className="text-[11px] text-text-muted">{label}</p>
        <p className="whitespace-pre-wrap text-sm">{then || "（未記入）"}</p>
        {thenNote && <p className="text-[11px] font-medium tabular-nums">{thenNote}</p>}
      </div>
      <div className="space-y-1 border-l border-border bg-primary-soft/40 p-3">
        <p className="text-[11px] text-text-muted">{nowLabel}</p>
        <p className={`whitespace-pre-wrap text-sm ${now ? "font-bold" : "text-text-muted"}`}>{now ?? "まだ"}</p>
      </div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] text-text-muted">{label}</p>
      <p className="whitespace-pre-wrap text-sm">{value || "（未記入）"}</p>
    </div>
  );
}
