import Link from "next/link";
import { getEffectiveToday } from "@/lib/date-utils";
import { addDays } from "@/lib/worries";
import { WorryForm } from "./worry-form";

export const dynamic = "force-dynamic";

export default function NewWorryPage() {
  const tomorrow = addDays(getEffectiveToday(), 1);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link
          href="/worries"
          aria-label="閉じる"
          className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-muted hover:bg-surface"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </Link>
        <h1 className="text-base font-bold">心配ごとを書く</h1>
      </div>
      <WorryForm minCheckOn={tomorrow} />
    </div>
  );
}
