"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveCared } from "@/actions/log-actions";
import { CARED_EXAMPLES, CARED_HINTS, CARED_QUESTION, CARED_WHY } from "@/lib/cared";
import { Spinner } from "@/components/ui/spinner";
import { Toast, useToast } from "@/components/ui/toast";

/** Night check-in step 4: one line, or "nothing today". */
export function CaredForm({
  date,
  initial,
  doneHref,
}: {
  date: string;
  initial: string;
  doneHref: string;
}) {
  const [text, setText] = useState(initial);
  const [saving, setSaving] = useState<"save" | "none" | null>(null);
  const router = useRouter();
  const { toast, showToast } = useToast();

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
        <div className="flex flex-wrap gap-1.5" aria-label="思い出すきっかけ">
          {CARED_HINTS.map((h) => (
            <span key={h} className="rounded-full border border-border px-2.5 py-1 text-xs text-text-muted">
              {h}
            </span>
          ))}
        </div>
        <p className="rounded-xl bg-surface p-3 text-[13px] leading-relaxed text-text-muted">{CARED_WHY}</p>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder={CARED_EXAMPLES}
        className="w-full resize-none rounded-2xl border border-border bg-surface p-4 text-base leading-relaxed text-text outline-none placeholder:text-text-muted/60 focus:border-primary"
      />

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => save("", "none")}
          disabled={saving != null}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface py-3 text-sm font-medium text-text-muted hover:bg-surface-hover disabled:opacity-60"
        >
          {saving === "none" && <Spinner />}
          今日はなし
        </button>
        <button
          type="button"
          onClick={() => save(text, "save")}
          disabled={saving != null || text.trim() === ""}
          className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-primary py-3 font-medium text-white hover:bg-primary-hover disabled:opacity-40"
        >
          {saving === "save" && <Spinner className="text-white" />}
          保存する
        </button>
      </div>
    </div>
  );
}
