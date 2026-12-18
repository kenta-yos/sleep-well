"use client";

import { useRouter } from "next/navigation";

/** Jump to any month that has entries. */
export function MonthPicker({ months, value }: { months: { key: string; count: number }[]; value: string }) {
  const router = useRouter();
  return (
    <div className="relative w-fit">
      <select
        value={value}
        onChange={(e) => router.push(`/cared?month=${e.target.value}`)}
        aria-label="表示する月"
        className="appearance-none rounded-full border border-border bg-surface py-2 pl-4 pr-9 text-base font-bold text-text outline-none focus:border-primary"
      >
        {months.map((m) => (
          <option key={m.key} value={m.key}>
            {Number(m.key.slice(0, 4))}年{Number(m.key.slice(5, 7))}月（{m.count}件）
          </option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-text-muted">
        ▼
      </span>
    </div>
  );
}
