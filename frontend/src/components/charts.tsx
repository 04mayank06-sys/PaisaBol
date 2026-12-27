import { useMemo } from "react";
import { cn } from "@/utils/cn";
import { categoryMeta, formatCompactINR } from "@/lib/format";

/* ------------------------------------------------------------------ *
 * Donut – category-wise spending
 * ------------------------------------------------------------------ */

export interface DonutSlice {
  label: string;
  value: number;
}

export function DonutChart({
  data,
  total,
  centerLabel,
  centerValue,
  size = 176,
  className,
}: {
  data: DonutSlice[];
  total?: number;
  centerLabel?: string;
  centerValue?: string;
  size?: number;
  className?: string;
}) {
  const sum = total ?? data.reduce((acc, slice) => acc + slice.value, 0);
  const radius = size / 2 - 14;
  const circumference = 2 * Math.PI * radius;
  const gradient = useMemo(
    () => ["#6366f1", "#8b5cf6", "#f59e0b", "#10b981", "#f43f5e", "#0ea5e9", "#14b8a6", "#a855f7"],
    [],
  );

  let offset = 0;
  const arcs = data.slice(0, 8).map((slice, index) => {
    const fraction = sum > 0 ? slice.value / sum : 0;
    const length = fraction * circumference;
    const arc = {
      label: slice.label,
      value: slice.value,
      dash: `${Math.max(0, length - 2)} ${circumference - Math.max(0, length - 2)}`,
      offset: -offset,
      color: gradient[index % gradient.length],
    };
    offset += length;
    return arc;
  });

  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth={16}
        />
        {arcs.map((arc) => (
          <circle
            key={arc.label}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={arc.color}
            strokeWidth={16}
            strokeDasharray={arc.dash}
            strokeDashoffset={arc.offset}
            strokeLinecap="round"
            className="transition-all duration-700"
          />
        ))}
        {!arcs.length ? (
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e2e8f0" strokeWidth={16} />
        ) : null}
      </svg>
      <div className="pointer-events-none absolute flex flex-col items-center text-center">
        {centerValue ? (
          <span className="text-xl font-semibold tracking-tight text-slate-900">{centerValue}</span>
        ) : null}
        {centerLabel ? (
          <span className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">
            {centerLabel}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Bars – income vs expense trend
 * ------------------------------------------------------------------ */

export function TrendBars({
  data,
  className,
  height = 168,
}: {
  data: Array<{ month: string; expense: number; income: number }>;
  className?: string;
  height?: number;
}) {
  const max = Math.max(1, ...data.flatMap((point) => [point.expense, point.income]));
  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-end justify-between gap-2" style={{ height }}>
        {data.map((point) => {
          const expenseHeight = Math.max(3, (point.expense / max) * (height - 26));
          const incomeHeight = Math.max(3, (point.income / max) * (height - 26));
          return (
            <div key={point.month} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <div className="flex h-full w-full items-end justify-center gap-1">
                <div
                  className="group relative w-full max-w-[18px] rounded-t-md bg-gradient-to-t from-indigo-500 to-violet-400 transition-all duration-500"
                  style={{ height: expenseHeight }}
                  title={`Spent ${formatCompactINR(point.expense)}`}
                >
                  <span className="pointer-events-none absolute -top-5 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-white group-hover:block">
                    {formatCompactINR(point.expense)}
                  </span>
                </div>
                <div
                  className="group relative w-full max-w-[18px] rounded-t-md bg-gradient-to-t from-emerald-500 to-teal-400 transition-all duration-500"
                  style={{ height: incomeHeight }}
                  title={`Income ${formatCompactINR(point.income)}`}
                >
                  <span className="pointer-events-none absolute -top-5 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-white group-hover:block">
                    {formatCompactINR(point.income)}
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                {point.month}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Category list with progress bars
 * ------------------------------------------------------------------ */

export function CategoryBars({
  data,
  limit = 6,
  showCount = true,
}: {
  data: Array<{ category: string; amount: number; count?: number; percentage?: number }>;
  limit?: number;
  showCount?: boolean;
}) {
  const rows = data.slice(0, limit);
  const max = Math.max(1, ...rows.map((row) => row.amount));
  if (!rows.length) {
    return <p className="px-1 py-4 text-xs text-slate-400">No category data yet.</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((row) => {
        const meta = categoryMeta(row.category);
        return (
          <li key={row.category} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex min-w-0 items-center gap-2">
                <span className={cn("flex h-6 w-6 items-center justify-center rounded-lg text-xs", meta.chip)}>
                  {meta.icon}
                </span>
                <span className="truncate font-medium text-slate-700">{meta.label}</span>
                {showCount && row.count ? (
                  <span className="shrink-0 text-[10px] text-slate-400">×{row.count}</span>
                ) : null}
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-slate-800">
                {formatCompactINR(row.amount)}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={cn("h-full rounded-full transition-all duration-500", meta.bar)}
                style={{ width: `${Math.max(2, (row.amount / max) * 100)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
