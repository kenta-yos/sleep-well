import { getEffectiveToday } from "@/lib/date-utils";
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

  return (
    <div className="space-y-4">
      <CheckinHeader
        backHref={from === "day" ? doneHref : nightStepHref("diary", date)}
        total={4}
        current={4}
        right={CARED_LABEL}
      />
      <CaredForm key={date} date={date} initial={log?.cared ?? ""} doneHref={doneHref} />
    </div>
  );
}
