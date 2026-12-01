"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  HAPPENED_QUESTION,
  COMPARED_QUESTION,
  ACTUAL_QUESTION,
  COMPARED_OPTIONS,
  type Compared,
} from "@/lib/worries";
import { saveWorryOutcome } from "@/actions/worry-actions";
import { Spinner } from "@/components/ui/spinner";
import { Toast, useToast } from "@/components/ui/toast";
import { AutoTextarea } from "@/components/ui/auto-textarea";

const choiceClass = (selected: boolean) =>
  `h-10 rounded-[10px] text-sm transition-colors ${
    selected
      ? "border-2 border-primary bg-primary-soft font-bold text-text"
      : "border border-border bg-surface text-text-muted"
  }`;

/**
 * The check-day questions from the Worry Outcome Journal. With `initial` it
 * rewrites an outcome already recorded, and `onDone` closes it again.
 */
export function OutcomeForm({
  id,
  initial,
  early,
  onDone,
}: {
  id: number;
  /** Opened before the check day because the outcome is already known. */
  early?: boolean;
  initial?: { happened: boolean; compared: Compared; actual: string };
  onDone?: () => void;
}) {
  const [happened, setHappened] = useState<boolean | null>(initial?.happened ?? null);
  const [compared, setCompared] = useState<Compared | null>(initial?.compared ?? null);
  const [actual, setActual] = useState(initial?.actual ?? "");
  const [isPending, startTransition] = useTransition();
  const { toast, showToast } = useToast();
  const router = useRouter();

  const ready = happened != null && compared != null;

  function save() {
    if (happened == null || compared == null) return;
    startTransition(async () => {
      try {
        await saveWorryOutcome(id, { happened, compared, actual });
      } catch {
        showToast("保存に失敗しました", "error");
        return;
      }
      onDone?.();
      router.refresh();
    });
  }

  return (
    <div className="space-y-4 rounded-2xl border border-primary/40 p-4">
      <Toast toast={toast} />
      <p className="text-sm font-bold">{initial ? "結果を直す" : early ? "結果を記録する" : "検証する日です"}</p>

      <div className="space-y-1.5">
        <p className="text-sm">{HAPPENED_QUESTION}</p>
        <div className="grid grid-cols-2 gap-1">
          {([true, false] as const).map((v) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={happened === v}
              onClick={() => setHappened(v)}
              className={choiceClass(happened === v)}
            >
              {v ? "起きた" : "起きなかった"}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-sm">{COMPARED_QUESTION}</p>
        <div className="grid grid-cols-3 gap-1">
          {COMPARED_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={compared === o.value}
              onClick={() => setCompared(o.value)}
              className={choiceClass(compared === o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <label className="block space-y-1.5">
        <span className="block text-sm">{ACTUAL_QUESTION}</span>
        <AutoTextarea
          value={actual}
          onChange={(e) => setActual(e.target.value)}
          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-base text-text focus:border-primary focus:outline-none"
        />
      </label>

      <button
        type="button"
        onClick={save}
        disabled={isPending || !ready}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-primary text-base font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-40"
      >
        {isPending && <Spinner className="text-white" />}
        {initial ? "保存する" : "結果を記録する"}
      </button>
      {onDone && (
        <button
          type="button"
          onClick={onDone}
          className="min-h-[44px] w-full text-sm text-text-muted"
        >
          やめる
        </button>
      )}
    </div>
  );
}
