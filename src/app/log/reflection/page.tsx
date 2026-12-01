import { getEffectiveToday } from "@/lib/date-utils";
import { getDailyLogByDate } from "@/lib/db/queries";
import { nightStepHref } from "@/lib/checkin";
import { CheckinHeader } from "@/components/checkin/checkin-header";
import { REFLECTION_LABEL } from "@/lib/reflection";
import { ReflectionForm } from "./reflection-form";

export default async function ReflectionPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: dateParam } = await searchParams;
  const date =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : getEffectiveToday();

  const log = await getDailyLogByDate(date);

  return (
    <div className="space-y-4">
      <CheckinHeader
        backHref={nightStepHref("diary", date)}
        total={4}
        current={4}
        right={REFLECTION_LABEL}
      />
      <ReflectionForm key={date} date={date} initial={log?.reflection ?? null} />
    </div>
  );
}
