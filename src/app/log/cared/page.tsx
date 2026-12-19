import Link from "next/link";
import { formatDateJP, getEffectiveToday } from "@/lib/date-utils";
import { getDailyLogByDate } from "@/lib/db/queries";
import { nightStepHref } from "@/lib/checkin";
import { CARED_LABEL } from "@/lib/cared";
import { CheckinHeader } from "@/components/checkin/checkin-header";
import { CaredForm } from "./cared-form";

export default async function CaredPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; from?: string }>;
}) {
  const { date: dateParam, from } = await searchParams;
  const date =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : getEffectiveToday();
  const log = await getDailyLogByDate(date);
  // From the day page it is a fix-up, so it goes back there.
  const doneHref = from === "day" ? `/log?date=${date}` : "/";

  // From home it is a quick note during the day, outside the night check-in.
  if (from === "home") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            aria-label="閉じる"
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-xl text-text-muted hover:bg-surface"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </Link>
          <span aria-hidden className="text-coral">♥</span>
          <h1 className="text-sm font-bold">{CARED_LABEL}</h1>
          <span className="ml-auto text-xs text-text-muted">{formatDateJP(date)}</span>
        </div>
        <CaredForm key={date} date={date} initial={log?.cared ?? ""} doneHref="/" quick />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <CheckinHeader
        backHref={from === "day" ? doneHref : nightStepHref("diary", date)}
        total={4}
        current={4}
        right={CARED_LABEL}
      />
      <CaredForm key={date} date={date} initial={log?.cared ?? ""} doneHref={doneHref} startBlank={from !== "day"} />
    </div>
  );
}
