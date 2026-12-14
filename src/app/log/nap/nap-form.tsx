"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/ui/spinner";
import { Toast, useToast } from "@/components/ui/toast";
import { parseDigits, toDigits } from "@/lib/digit-entry";
import { saveNap } from "@/actions/nap-actions";
import { clock, napLength, napMinutes } from "@/lib/naps";

const STEPS = [
  { key: "start", title: "寝はじめた時刻", example: "14時30分 → 1430" },
  { key: "end", title: "起きた時刻", example: "14時55分 → 1455" },
] as const;

function nowJST() {
  const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

export function NapForm({
  date,
  nap,
  backHref,
}: {
  date: string;
  nap: { id: number; start: number; end: number } | null;
  backHref: string;
}) {
  const router = useRouter();
  // A new nap is usually logged right after waking: end now, start 30 minutes ago.
  const [values, setValues] = useState(() => {
    if (nap) return { start: nap.start, end: nap.end };
    const end = nowJST();
    return { start: (end - 30 + 1440) % 1440, end };
  });
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const { toast, showToast } = useToast();
  // Stays mounted across steps so iOS keeps the keyboard up.
  const inputRef = useRef<HTMLInputElement>(null);

  const current = STEPS[step];
  const draftValue = parseDigits("clock", draft, 0, 1439);
  const invalid = draft !== "" && draftValue === null;
  const shown = { ...values, [current.key]: draftValue ?? values[current.key] };
  const length = napMinutes(shown.start, shown.end);

  function commit() {
    if (invalid) return null;
    const next = draftValue === null ? values : { ...values, [current.key]: draftValue };
    setValues(next);
    setDraft("");
    return next;
  }

  function goTo(i: number) {
    if (commit() === null) return;
    setStep(i);
    inputRef.current?.focus();
  }

  async function handleSave() {
    const v = commit();
    if (!v) return;
    if (napMinutes(v.start, v.end) === 0) {
      showToast("寝はじめと起きた時刻が同じです", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await saveNap({ id: nap?.id, date, start: v.start, end: v.end });
      if (res.ok) {
        router.push(backHref);
        router.refresh();
      } else {
        showToast("保存に失敗しました", "error");
      }
    } catch {
      showToast("保存に失敗しました", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Toast toast={toast} />

      <div className="grid grid-cols-2 gap-2">
        {STEPS.map((s, i) => (
          <button
            key={s.key}
            type="button"
            onClick={() => goTo(i)}
            className={`rounded-xl px-3 py-2 text-center ${
              i === step ? "border-2 border-primary bg-primary-soft" : "border border-border bg-surface"
            }`}
          >
            <span className="block text-[11px] text-text-muted">{i === 0 ? "寝はじめ" : "起きた"}</span>
            <span className="block text-lg font-bold tabular-nums">{clock(shown[s.key])}</span>
          </button>
        ))}
      </div>

      <div className="wizard-slide text-center" key={step}>
        <h2 className="text-lg font-bold">{current.title}</h2>
        <p className="text-sm text-text-muted">{current.example}</p>
      </div>

      <div className="space-y-2">
        <input
          ref={inputRef}
          autoFocus
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          enterKeyHint={step === 0 ? "next" : "done"}
          autoComplete="off"
          aria-label={current.title}
          maxLength={4}
          value={draft}
          placeholder={toDigits("clock", values[current.key])}
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 4))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (step === 0) goTo(1);
              else handleSave();
            }
          }}
          className={`w-full rounded-2xl border-2 bg-surface py-4 text-center text-4xl font-bold tracking-[0.3em] tabular-nums text-text outline-none placeholder:text-text-muted/30 ${
            invalid ? "border-accent-red" : "border-primary/40 focus:border-primary"
          }`}
        />
        <p className={`text-center text-sm ${invalid ? "text-accent-red" : "text-text-muted"}`}>
          {invalid ? "この時刻は入力できません" : length > 0 ? `仮眠 ${napLength(length)}` : "寝はじめと起きた時刻が同じです"}
        </p>
      </div>

      <div className="flex gap-3">
        {step === 1 && (
          <button
            type="button"
            onClick={() => goTo(0)}
            className="flex-1 rounded-xl border border-border bg-surface py-3 font-medium text-text hover:bg-surface-hover"
          >
            戻る
          </button>
        )}
        {step === 0 ? (
          <button
            type="button"
            onClick={() => goTo(1)}
            disabled={invalid}
            className="flex-1 rounded-xl bg-primary py-3 font-medium text-white hover:bg-primary-hover disabled:opacity-40"
          >
            {draft === "" ? "そのまま次へ" : "次へ"}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || invalid}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3 font-medium text-white hover:bg-primary-hover disabled:opacity-70"
          >
            {saving && <Spinner className="text-white" />}
            {saving ? "保存中..." : "保存する"}
          </button>
        )}
      </div>
    </div>
  );
}
