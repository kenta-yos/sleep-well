"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  WORRY_FIELDS,
  WORST_CHANCE_QUESTION,
  CHECK_ON_QUESTION,
  CHANCES,
  type WorryText,
} from "@/lib/worries";
import { createWorry, updateWorry } from "@/actions/worry-actions";
import { Spinner } from "@/components/ui/spinner";
import { Toast, useToast } from "@/components/ui/toast";
import { AutoTextarea } from "@/components/ui/auto-textarea";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-base text-text placeholder:text-text-muted focus:border-primary focus:outline-none";

export type WorryDraft = WorryText & { worstChance: number; checkOn: string };

/**
 * Writes a new worry, or edits one that has not been checked yet (pass `id`
 * and `initial`). An edit may keep its check day even once it has come.
 */
export function WorryForm({
  minCheckOn,
  id,
  initial,
}: {
  minCheckOn: string;
  id?: number;
  initial?: WorryDraft;
}) {
  const [text, setText] = useState<WorryText>({
    concern: initial?.concern ?? "",
    reason: initial?.reason ?? "",
    worst: initial?.worst ?? "",
    best: initial?.best ?? "",
    likely: initial?.likely ?? "",
    action: initial?.action ?? "",
  });
  const [chance, setChance] = useState<number | null>(initial?.worstChance ?? null);
  const [checkOn, setCheckOn] = useState(initial?.checkOn ?? "");
  const [isPending, startTransition] = useTransition();
  const { toast, showToast } = useToast();
  const router = useRouter();

  const written = WORRY_FIELDS.some((f) => text[f.key].trim());
  const missing = [
    !written && "内容",
    chance == null && "確率",
    !(checkOn && (checkOn >= minCheckOn || checkOn === initial?.checkOn)) && "検証する日",
  ].filter(Boolean) as string[];

  function save() {
    if (missing.length || chance == null) return;
    startTransition(async () => {
      try {
        const data = { ...text, worstChance: chance, checkOn };
        if (id != null) await updateWorry(id, data);
        else await createWorry(data);
      } catch {
        showToast("保存に失敗しました", "error");
        return;
      }
      router.push(id != null ? `/worries/${id}` : "/worries");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <Toast toast={toast} />

      {WORRY_FIELDS.map((f) => (
        <label key={f.key} className="block space-y-1.5">
          <span className="block text-sm">{f.question}</span>
          {/* The concern is the worry's title, so it stays one line. */}
          {f.key === "concern" ? (
            <input
              type="text"
              value={text[f.key]}
              onChange={(e) => setText((t) => ({ ...t, [f.key]: e.target.value }))}
              className={inputClass}
            />
          ) : (
            <AutoTextarea
              value={text[f.key]}
              onChange={(e) => setText((t) => ({ ...t, [f.key]: e.target.value }))}
              className={inputClass}
            />
          )}
        </label>
      ))}

      <div className="space-y-1.5">
        <p className="text-sm">{WORST_CHANCE_QUESTION}</p>
        <div className="grid grid-cols-6 gap-1">
          {CHANCES.map((c) => {
            const selected = chance === c;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={selected}
                onClick={() => setChance(c)}
                className={`h-10 rounded-[10px] text-sm tabular-nums transition-colors ${
                  selected
                    ? "border-2 border-primary bg-primary-soft font-bold text-text"
                    : "border border-border bg-surface text-text-muted"
                }`}
              >
                {c}%
              </button>
            );
          })}
        </div>
      </div>

      <label className="block space-y-1.5">
        <span className="block text-sm">{CHECK_ON_QUESTION}</span>
        <input
          type="date"
          value={checkOn}
          min={minCheckOn}
          onChange={(e) => setCheckOn(e.target.value)}
          className={`${inputClass} min-h-[44px]`}
        />
      </label>

      <button
        type="button"
        onClick={save}
        disabled={isPending || missing.length > 0}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-primary text-base font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-40"
      >
        {isPending && <Spinner className="text-white" />}
        {missing.length ? `あと：${missing.join("・")}` : id != null ? "保存する" : "記録する"}
      </button>
    </div>
  );
}
