import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getWorry } from "@/lib/db/queries";
import { getEffectiveToday } from "@/lib/date-utils";
import { addDays } from "@/lib/worries";
import { WorryForm } from "../../new/worry-form";

export const dynamic = "force-dynamic";

export default async function EditWorryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const worry = /^\d+$/.test(id) ? await getWorry(Number(id)) : null;
  if (!worry) notFound();
  // What was expected is fixed once the outcome is in.
  if (worry.happened != null) redirect(`/worries/${worry.id}`);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link
          href={`/worries/${worry.id}`}
          aria-label="閉じる"
          className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-muted hover:bg-surface"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </Link>
        <h1 className="text-base font-bold">心配ごとを直す</h1>
      </div>
      <WorryForm
        minCheckOn={addDays(getEffectiveToday(), 1)}
        id={worry.id}
        initial={{
          concern: worry.concern,
          reason: worry.reason,
          worst: worry.worst,
          best: worry.best,
          likely: worry.likely,
          action: worry.action,
          worstChance: worry.worstChance,
          checkOn: worry.checkOn,
        }}
      />
    </div>
  );
}
