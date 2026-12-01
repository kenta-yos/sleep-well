import { getEffectiveToday } from "@/lib/date-utils";
import { getDailyLogByDate } from "@/lib/db/queries";
import { nightStepHref } from "@/lib/checkin";
import { CheckinHeader } from "@/components/checkin/checkin-header";
import { REFLECTION_LABEL } from "@/lib/reflection";
import { ReflectionForm } from "./reflection-form";

export default async function ReflectionPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; from?: string }>;
}) {
  const { date: dateParam, from } = await searchParams;
  const date =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : getEffectiveToday();

  const log = await getDailyLogByDate(date);
  // Opened from a day's page (直す・書く) it goes back there, not on to home.
  const fromDay = from === "day";
  const dayHref = `/log?date=${date}`;

  return (
    <div className="space-y-4">
      <CheckinHeader
        backHref={fromDay ? dayHref : nightStepHref("diary", date)}
        total={4}
        current={4}
        right={REFLECTION_LABEL}
      />
      <ReflectionForm
        key={date}
        date={date}
        initial={log?.reflection ?? null}
        doneHref={fromDay ? dayHref : "/"}
      />
    </div>
  );
}
