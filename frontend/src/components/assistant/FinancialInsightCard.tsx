import { formatINR, percent } from "@/lib/format";
import { CategoryBars } from "@/components/charts";
import { Badge, ProgressBar } from "@/components/ui";
import { cn } from "@/utils/cn";
import type { FinancialData } from "@/types";

/** Renders only the numbers the backend / AI engine actually returned. */
export function FinancialInsightCard({ data }: { data: FinancialData | null | undefined }) {
  if (!data) return null;

  const breakdown = data.category_breakdown ?? [];
  const hasNumbers =
    data.total_expense !== undefined ||
    data.remaining_budget !== undefined ||
    data.total_income !== undefined;

  if (!hasNumbers && !breakdown.length && !data.insights?.length) return null;

  const used = data.budget_used_percent ?? 0;
  const overBudget =
    data.remaining_budget !== undefined && data.monthly_budget !== undefined
      ? data.remaining_budget < 0
      : false;

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
      {hasNumbers ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {data.total_expense !== undefined ? (
            <Metric
              label="Spent"
              value={formatINR(data.total_expense)}
              tone="expense"
              sub={data.period ? data.period : undefined}
            />
          ) : null}
          {data.total_income !== undefined ? (
            <Metric label="Income" value={formatINR(data.total_income)} tone="income" />
          ) : null}
          {data.remaining_budget !== undefined ? (
            <Metric
              label="Budget left"
              value={formatINR(data.remaining_budget)}
              tone={overBudget ? "warning" : "neutral"}
            />
          ) : null}
        </div>
      ) : null}

      {data.monthly_budget !== undefined && data.monthly_budget > 0 ? (
        <div className="space-y-1.5 rounded-lg bg-white p-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-600">
              Monthly budget {formatINR(data.monthly_budget)}
            </span>
            <Badge tone={overBudget ? "danger" : used > 75 ? "warning" : "success"}>
              {percent(used)} used
            </Badge>
          </div>
          <ProgressBar
            value={used}
            barClassName={cn("bg-gradient-to-r", overBudget ? "from-rose-500 to-rose-400" : "from-indigo-500 to-violet-500")}
          />
        </div>
      ) : null}

      {breakdown.length ? (
        <div className="rounded-lg bg-white p-2.5">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Category-wise spending
          </p>
          <CategoryBars data={breakdown} limit={6} />
        </div>
      ) : null}

      {data.insights?.length ? (
        <ul className="space-y-1.5">
          {data.insights.slice(0, 4).map((insight, index) => {
            const text = typeof insight === "string" ? insight : insight.text;
            const tone = typeof insight === "string" ? "neutral" : (insight.tone ?? "neutral");
            return (
              <li key={index} className="flex items-start gap-2 text-xs text-slate-600">
                <span
                  className={cn(
                    "mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full",
                    tone === "warning" ? "bg-amber-500" : tone === "positive" ? "bg-emerald-500" : "bg-indigo-400",
                  )}
                />
                <span>{text}</span>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function Metric({
  label,
  value,
  tone,
  sub,
}: {
  label: string;
  value: string;
  tone: "expense" | "income" | "warning" | "neutral";
  sub?: string;
}) {
  const tones: Record<string, string> = {
    expense: "text-rose-600",
    income: "text-emerald-600",
    warning: "text-amber-600",
    neutral: "text-slate-800",
  };
  return (
    <div className="rounded-lg bg-white px-2.5 py-2">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className={cn("mt-0.5 text-sm font-semibold tabular-nums", tones[tone])}>{value}</p>
      {sub ? <p className="text-[10px] text-slate-400">{sub}</p> : null}
    </div>
  );
}
