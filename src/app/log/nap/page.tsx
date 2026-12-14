import Link from "next/link";
import { getEffectiveToday, formatDateJP } from "@/lib/date-utils";
import { getNap } from "@/lib/db/queries";
import { NapForm } from "./nap-form";
import { NapIcon } from "@/components/log/nap-icon";

export const dynamic = "force-dynamic";

export default async function NapPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; id?: string; from?: string }>;
}) {
  const { date: dateParam, id, from } = await searchParams;
  const nap = id && /^\d+$/.test(id) ? await getNap(Number(id)) : null;
  const date =
    nap?.date ??
    (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : getEffectiveToday());
  const backHref = from === "home" ? "/" : `/log?date=${date}`;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href={backHref}
          aria-label="閉じる"
          className="-ml-2 flex h-11 w-11 items-center justify-center rounded-xl text-text-muted hover:bg-surface"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </Link>
        <NapIcon className="h-5 w-5 text-accent-yellow" />
        <h1 className="text-sm font-bold">{nap ? "仮眠を直す" : "仮眠を記録"}</h1>
        <span className="ml-auto text-xs text-text-muted">{formatDateJP(date)}</span>
      </div>

      <NapForm
        key={nap?.id ?? date}
        date={date}
        nap={nap ? { id: nap.id, start: nap.startMinute, end: nap.endMinute } : null}
        backHref={backHref}
      />
    </div>
  );
}
