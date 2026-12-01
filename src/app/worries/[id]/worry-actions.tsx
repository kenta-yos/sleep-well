"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteWorry } from "@/actions/worry-actions";
import { isCompared } from "@/lib/worries";
import { Spinner } from "@/components/ui/spinner";
import { Toast, useToast } from "@/components/ui/toast";
import { OutcomeForm } from "./outcome-form";

/** The recorded outcome's footer: when it was checked, and a way to rewrite it. */
export function CheckedFooter({
  id,
  checkedLabel,
  happened,
  compared,
  actual,
}: {
  id: number;
  checkedLabel: string;
  happened: boolean;
  compared: string | null;
  actual: string;
}) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <OutcomeForm
        id={id}
        initial={{ happened, compared: isCompared(compared) ? compared : "same", actual }}
        onDone={() => setEditing(false)}
      />
    );
  }
  return (
    <div className="flex items-center justify-center gap-3 text-[11px] text-text-muted">
      <span>{checkedLabel}</span>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="min-h-[36px] rounded-full border border-border px-3 text-xs"
      >
        結果を直す
      </button>
    </div>
  );
}

/** Before the check day: when it comes, or record the outcome now if it is already known. */
export function NotDueYet({ id, checkOnLabel }: { id: number; checkOnLabel: string }) {
  const [open, setOpen] = useState(false);
  if (open) return <OutcomeForm id={id} early onDone={() => setOpen(false)} />;
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 text-center">
      <p className="text-sm text-text-muted">{checkOnLabel} になったら、ここで結果を記録します</p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-[40px] rounded-full border border-primary px-4 text-sm font-medium text-primary"
      >
        もう結果が出た
      </button>
    </div>
  );
}

/** Deleting asks once more in place, then goes back to the list. */
export function DeleteWorry({ id }: { id: number }) {
  const [asking, setAsking] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { toast, showToast } = useToast();
  const router = useRouter();

  function remove() {
    startTransition(async () => {
      try {
        await deleteWorry(id);
      } catch {
        showToast("削除に失敗しました", "error");
        return;
      }
      router.push("/worries");
      router.refresh();
    });
  }

  return (
    <div className="pt-4">
      <Toast toast={toast} />
      {asking ? (
        <div className="space-y-2 rounded-2xl border border-border p-4">
          <p className="text-center text-sm">この心配ごとを削除しますか？元に戻せません。</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAsking(false)}
              disabled={isPending}
              className="min-h-[44px] rounded-xl border border-border text-sm text-text-muted"
            >
              やめる
            </button>
            <button
              type="button"
              onClick={remove}
              disabled={isPending}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent-red text-sm font-bold text-white disabled:opacity-60"
            >
              {isPending && <Spinner className="text-white" />}
              削除する
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAsking(true)}
          className="min-h-[44px] w-full text-sm text-accent-red"
        >
          この心配ごとを削除する
        </button>
      )}
    </div>
  );
}
