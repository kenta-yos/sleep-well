"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { saveCared } from "@/actions/log-actions";
import {
  CARED_EXAMPLES,
  CARED_HINTS,
  CARED_QUESTION,
  CARED_WHY,
  joinCared,
  splitCared,
} from "@/lib/cared";
import { Spinner } from "@/components/ui/spinner";
import { Toast, useToast } from "@/components/ui/toast";

/** Night check-in step 4: as many short items as come to mind, or "nothing today". */
export function CaredForm({
  date,
  initial,
  doneHref,
  quick = false,
  startBlank = false,
}: {
  date: string;
  initial: string;
  doneHref: string;
  /** Added from home during the day: start on a fresh row, no "nothing today". */
  quick?: boolean;
  /** Open on an empty row after what is already there (written earlier in the day). */
  startBlank?: boolean;
}) {
  const [items, setItems] = useState<string[]>(() => {
    const list = splitCared(initial);
    return quick || startBlank || list.length === 0 ? [...list, ""] : list;
  });
  const [saving, setSaving] = useState<"save" | "none" | null>(null);
  const inputs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const router = useRouter();
  const { toast, showToast } = useToast();

  // Grow each box to fit its text so a long item stays readable.
  useLayoutEffect(() => {
    for (const el of inputs.current) {
      if (!el) continue;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [items]);

  const hasAny = items.some((s) => s.trim() !== "");

  function update(i: number, v: string) {
    setItems((prev) => prev.map((s, j) => (j === i ? v : s)));
  }

  function add() {
    setItems((prev) => [...prev, ""]);
    requestAnimationFrame(() => inputs.current[items.length]?.focus());
  }

  function remove(i: number) {
    setItems((prev) =>
      prev.length === 1 ? [""] : prev.filter((_, j) => j !== i),
    );
  }

  async function save(value: string, kind: "save" | "none") {
    setSaving(kind);
    try {
      await saveCared(date, value);
      router.push(doneHref);
      router.refresh();
    } catch {
      showToast("保存に失敗しました", "error");
      setSaving(null);
    }
  }

  return (
    <div className="space-y-5">
      <Toast toast={toast} />

      <div className="space-y-3">
        <h2 className="text-lg font-bold leading-relaxed">{CARED_QUESTION}</h2>
        <p
          className="whitespace-nowrap text-[13px] tracking-wide text-text-muted"
          aria-label="思い出すきっかけ"
        >
          {CARED_HINTS.join("・")}
        </p>
        <p className="rounded-xl bg-surface p-3 text-[13px] leading-relaxed text-text-muted">
          {CARED_WHY}
        </p>
      </div>

      <div className="space-y-2">
        {items.map((v, i) => (
          <div key={i} className="flex items-start gap-2">
            <textarea
              ref={(el) => {
                inputs.current[i] = el;
              }}
              value={v}
              onChange={(e) => update(i, e.target.value)}
              rows={1}
              placeholder={CARED_EXAMPLES[i % CARED_EXAMPLES.length]}
              className="min-w-0 flex-1 resize-none overflow-hidden rounded-xl border border-border bg-surface px-4 py-3 text-base leading-relaxed text-text outline-none placeholder:text-text-muted/60 focus:border-primary"
            />
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => remove(i)}
                aria-label="この行を消す"
                className="mt-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg text-text-muted hover:bg-surface-hover"
              >
                ×
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={add}
          className="w-full rounded-xl border border-dashed border-border py-2.5 text-sm text-text-muted hover:bg-surface-hover"
        >
          ＋ もう1つ
        </button>
      </div>

      <div className="flex gap-3">
        {!quick && (
          <button
            type="button"
            onClick={() => save("", "none")}
            disabled={saving != null}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface py-3 text-sm font-medium text-text-muted hover:bg-surface-hover disabled:opacity-60"
          >
            {saving === "none" && <Spinner />}
            今日はなし
          </button>
        )}
        <button
          type="button"
          onClick={() => save(joinCared(items), "save")}
          disabled={saving != null || !hasAny}
          className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-primary py-3 font-medium text-white hover:bg-primary-hover disabled:opacity-40"
        >
          {saving === "save" && <Spinner className="text-white" />}
          保存する
        </button>
      </div>
    </div>
  );
}
