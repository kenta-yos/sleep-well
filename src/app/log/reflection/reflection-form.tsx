"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AXES,
  REFLECTION_TABS,
  EVENT_QUESTION,
  CAUSE_QUESTION,
  ALTERNATIVE_QUESTION,
  FUTURE_FIELDS,
  explanatoryTotal,
  normalizeReflection,
  type Axis,
  type ExplanatoryEntry,
  type Reflection,
  type ReflectionTab,
  type Score,
} from "@/lib/reflection";
import { saveReflection } from "@/actions/log-actions";
import { Spinner } from "@/components/ui/spinner";
import { Toast, useToast } from "@/components/ui/toast";

type Draft = {
  good: ExplanatoryEntry;
  bad: ExplanatoryEntry & { alternative: string };
  future: NonNullable<Reflection["future"]>;
};

const emptyEntry: ExplanatoryEntry = {
  event: "",
  cause: "",
  permanence: null,
  pervasiveness: null,
  personalization: null,
};

function toDraft(r: Reflection | null): Draft {
  return {
    good: { ...emptyEntry, ...r?.good },
    bad: { ...emptyEntry, alternative: "", ...r?.bad },
    future: { concern: "", worst: "", best: "", likely: "", action: "", ...r?.future },
  };
}

const inputClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-base text-text placeholder:text-text-muted focus:border-primary focus:outline-none";

/** Night check-in step 4: one of three short exercises. Any one is enough. */
export function ReflectionForm({ date, initial }: { date: string; initial: Reflection | null }) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [tab, setTab] = useState<ReflectionTab>(
    () => REFLECTION_TABS.find((t) => initial?.[t.tab])?.tab ?? "good"
  );
  const [isPending, startTransition] = useTransition();
  const { toast, showToast } = useToast();
  const router = useRouter();

  const filled = normalizeReflection(draft) != null;

  function finish() {
    startTransition(async () => {
      try {
        await saveReflection(date, draft);
      } catch {
        showToast("保存に失敗しました", "error");
        return;
      }
      router.push("/");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <Toast toast={toast} />

      <div role="tablist" className="grid grid-cols-3 gap-1">
        {REFLECTION_TABS.map((t) => {
          const selected = t.tab === tab;
          return (
            <button
              key={t.tab}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(t.tab)}
              className={`h-10 rounded-[10px] text-sm transition-colors ${
                selected
                  ? "border-2 border-primary bg-primary-soft font-bold text-text"
                  : "border border-border bg-surface text-text-muted"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "future" ? (
        <div className="space-y-3">
          {FUTURE_FIELDS.map((f) => (
            <Field key={f.key} label={f.question}>
              <input
                type="text"
                value={draft.future[f.key]}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, future: { ...d.future, [f.key]: e.target.value } }))
                }
                className={inputClass}
              />
            </Field>
          ))}
        </div>
      ) : (
        <ExplanatoryTab
          kind={tab}
          entry={draft[tab]}
          alternative={draft.bad.alternative}
          onChange={(patch) => setDraft((d) => ({ ...d, [tab]: { ...d[tab], ...patch } }))}
        />
      )}

      <button
        type="button"
        onClick={finish}
        disabled={isPending || !filled}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-primary text-base font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-40"
      >
        {isPending && <Spinner className="text-white" />}
        記録を終える
      </button>

      <div className="flex items-center justify-center text-xs text-text-muted">
        <Link href="/" className="underline">
          ふりかえりはスキップ
        </Link>
      </div>
    </div>
  );
}

function ExplanatoryTab({
  kind,
  entry,
  alternative,
  onChange,
}: {
  kind: "good" | "bad";
  entry: ExplanatoryEntry;
  alternative: string;
  onChange: (patch: Partial<ExplanatoryEntry> & { alternative?: string }) => void;
}) {
  const total = explanatoryTotal(entry);

  return (
    <div className="space-y-4">
      <Field label={EVENT_QUESTION[kind]}>
        <input
          type="text"
          value={entry.event}
          onChange={(e) => onChange({ event: e.target.value })}
          className={inputClass}
        />
      </Field>
      <Field label={CAUSE_QUESTION}>
        <input
          type="text"
          value={entry.cause}
          onChange={(e) => onChange({ cause: e.target.value })}
          className={inputClass}
        />
      </Field>

      <div className="space-y-3">
        {AXES.map((a) => (
          <ScoreRow
            key={a.axis}
            question={a.question}
            anchors={a[kind]}
            value={entry[a.axis]}
            onChange={(v) => onChange({ [a.axis]: v } as Partial<Record<Axis, Score>>)}
          />
        ))}
      </div>

      {kind === "bad" && (
        <Field label={ALTERNATIVE_QUESTION}>
          <input
            type="text"
            value={alternative}
            onChange={(e) => onChange({ alternative: e.target.value })}
            className={inputClass}
          />
        </Field>
      )}

      <div className="flex justify-around rounded-2xl border border-border bg-surface px-3 py-3 text-center">
        {AXES.map((a) => (
          <Summary key={a.axis} label={a[kind][1]} value={entry[a.axis]?.toString() ?? "-"} />
        ))}
        <Summary label="合計" value={total?.toString() ?? "-"} />
      </div>
    </div>
  );
}

function ScoreRow({
  question,
  anchors,
  value,
  onChange,
}: {
  question: string;
  anchors: [string, string];
  value: Score | null;
  onChange: (v: Score) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm">{question}</p>
      <div className="grid grid-cols-5 gap-1">
        {([1, 2, 3, 4, 5] as const).map((n) => {
          const selected = value === n;
          return (
            <button
              key={n}
              type="button"
              aria-label={`${question} ${n}`}
              aria-pressed={selected}
              onClick={() => onChange(n)}
              className={`h-10 rounded-[10px] text-sm tabular-nums transition-colors ${
                selected
                  ? "border-2 border-primary bg-primary-soft font-bold text-text"
                  : "border border-border bg-surface text-text-muted"
              }`}
            >
              {n}
            </button>
          );
        })}
      </div>
      <div className="flex justify-between text-[10px] text-text-muted">
        <span>{anchors[0]}</span>
        <span>{anchors[1]}</span>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm">{label}</span>
      {children}
    </label>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] text-text-muted">{label}</p>
      <p className="mt-0.5 text-lg font-bold tabular-nums">{value}</p>
    </div>
  );
}
