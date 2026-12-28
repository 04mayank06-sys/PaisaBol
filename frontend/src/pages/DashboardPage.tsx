import { useMemo, useState } from "react";
import { useApp } from "@/hooks/useAppStore";
import { CategoryBars, DonutChart, TrendBars } from "@/components/charts";
import { TransactionList } from "@/components/transactions/TransactionList";
import { Badge, Button, Card, ProgressBar, Skeleton } from "@/components/ui";
import { formatCompactINR, formatINR, monthLabel, percent } from "@/lib/format";
import { cn } from "@/utils/cn";
import type { RouteKey } from "@/components/layout/AppShell";

function resolveInsightText(insight: unknown, fallback: string): string {
  if (typeof insight === "string" && insight.trim()) return insight.trim();
  if (insight && typeof insight === "object") {
    const record = insight as Record<string, unknown>;
    for (const key of ["text", "body", "summary", "message", "description"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
  }
  return fallback;
}

export function DashboardPage({ onNavigate }: { onNavigate: (route: RouteKey) => void }) {
  const { summary, monthlyBudget, financeLoading, financeError, refreshFinance } = useApp();
  const [retrying, setRetrying] = useState(false);

  const monthLabelNow = useMemo(
    () => new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
    [],
  );

  if (financeLoading && !summary) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-5 lg:px-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (financeError && !summary) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 lg:px-8">
        <Card className="mx-auto max-w-md p-6 text-center">
          <p className="text-3xl">📡</p>
          <h2 className="mt-2 text-base font-semibold text-slate-900">Couldn't load your finances</h2>
          <p className="mt-1 text-sm text-slate-500">{financeError}</p>
          <Button
            className="mt-4"
            loading={retrying}
            onClick={async () => {
              setRetrying(true);
              await refreshFinance();
              setRetrying(false);
            }}
          >
            Try again
          </Button>
        </Card>
      </div>
    );
  }

  if (!summary) return null;

  const spent = summary.month_expense || summary.total_expense;
  const income = summary.month_income || summary.total_income;
  const budget = monthlyBudget || summary.monthly_budget;
  const remaining = budget - spent;
  const usedPercent = budget > 0 ? (spent / budget) * 100 : 0;

  const topCategory = summary.category_breakdown?.[0]?.category;
  const fallbackInsight =
    spent > 0
      ? budget > 0
        ? `You've used ${percent(usedPercent)} of your ${formatINR(budget)} budget (${formatINR(Math.max(0, remaining))} left)${topCategory ? `, led by ${topCategory}` : ""}.`
        : `You've spent ${formatINR(spent)} this month${topCategory ? `, led by ${topCategory}` : ""}.`
      : "Insights will appear once you log expenses.";

  const insightItems =
    summary.insights && summary.insights.length > 0
      ? summary.insights.slice(0, 4).map((insight, idx) => ({
          id:
            insight && typeof insight === "object" && "id" in insight && insight.id
              ? String(insight.id)
              : `insight-${idx}`,
          tone:
            insight && typeof insight === "object" && "tone" in insight
              ? String(insight.tone)
              : "info",
          text: resolveInsightText(insight, fallbackInsight),
        }))
      : spent > 0
        ? [{ id: "snapshot", tone: "info", text: fallbackInsight }]
        : [];

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 lg:px-8">
      {/* stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={`Spent · ${monthLabelNow}`}
          value={formatINR(spent)}
          tone="expense"
          hint={`${summary.transaction_count} transactions`}
        />
        <StatCard label="Income" value={formatINR(income)} tone="income" hint="This month" />
        <StatCard
          label="Budget left"
          value={formatINR(remaining)}
          tone={remaining < 0 ? "warning" : "neutral"}
          hint={budget > 0 ? `${percent(usedPercent)} of ${formatCompactINR(budget)} used` : "Set a budget"}
        />
        <StatCard
          label="Net savings"
          value={formatINR(income - spent)}
          tone={income - spent >= 0 ? "income" : "warning"}
          hint="Income minus expenses"
        />
      </div>

      {/* budget */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Monthly budget</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {budget > 0
                ? `${formatINR(spent)} spent of ${formatINR(budget)}`
                : "No budget set yet — add one in the Budget tab."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={remaining < 0 ? "danger" : usedPercent > 75 ? "warning" : "success"}>
              {budget > 0 ? `${percent(usedPercent)} used` : "no budget"}
            </Badge>
            <Button size="sm" variant="outline" onClick={() => onNavigate("budget")}>
              Manage
            </Button>
          </div>
        </div>
        <ProgressBar
          value={usedPercent}
          className="mt-4 h-2.5"
          barClassName={cn(
            "bg-gradient-to-r",
            remaining < 0
              ? "from-rose-500 to-rose-400"
              : usedPercent > 75
                ? "from-amber-500 to-orange-400"
                : "from-indigo-600 to-cyan-400",
          )}
        />
        <div className="mt-2 flex justify-between text-[11px] text-slate-400">
          <span>{formatINR(0)}</span>
          <span>{budget > 0 ? formatINR(budget) : "—"}</span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* categories */}
        <Card className="border border-slate-200/70 p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Where your money goes</h2>
            <Badge tone="neutral">{monthLabelNow}</Badge>
          </div>
          <div className="mt-6 flex flex-col items-center gap-8 sm:flex-row sm:gap-10">
            <div className="relative shrink-0">
              <DonutChart
                data={(summary.category_breakdown ?? []).map((row) => ({
                  label: row.category,
                  value: row.amount,
                }))}
                centerValue={formatCompactINR(spent)}
                centerLabel="total spent"
                size={168}
              />
            </div>
            <div className="min-w-0 flex-1">
              <CategoryBars data={summary.category_breakdown ?? []} limit={6} />
            </div>
          </div>
        </Card>

        {/* AI Insights */}
<Card className="relative flex min-w-0 flex-col overflow-hidden border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/40 p-5 shadow-sm">
  <div className="flex items-center gap-3">
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-lg text-white shadow-sm">
      ✨
    </div>
    <div>
      <h2 className="text-sm font-bold text-slate-900">PaisaBol AI Insights</h2>
      <p className="text-[11px] text-slate-400">Your financial snapshot</p>
    </div>
  </div>

  <ul className="mt-5 flex-1 space-y-3">
    {insightItems.map((insight) => (
      <li key={insight.id} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600">
        <span
          className={cn(
            "mt-1.5 h-2 w-2 shrink-0 rounded-full",
            insight.tone === "warning"
              ? "bg-orange-500"
              : insight.tone === "positive"
                ? "bg-emerald-500"
                : "bg-indigo-500",
          )}
        />
        <span className="min-w-0 flex-1 break-words">{insight.text}</span>
      </li>
    ))}

    {!insightItems.length && (
      <li className="text-xs text-slate-400">
        Insights will appear once you log expenses.
      </li>
    )}
  </ul>

  <Button
    className="mt-5 w-full"
    onClick={() => onNavigate("assistant")}
  >
    🎤 Ask PaisaBol
  </Button>
</Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* trend */}
        <Card className="border border-slate-200/70 p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">1-month trend</h2>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-indigo-500" /> Expense
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Income
              </span>
            </div>
          </div>
          <TrendBars
            className="mt-4"
            data={(summary.monthly_trend ?? []).map((point) => ({
              month: monthLabel(point.month),
              expense: point.expense,
              income: point.income,
            }))}
          />
        </Card>

        {/* recent */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent transactions</h2>
            <button
              type="button"
              onClick={() => onNavigate("transactions")}
              className="text-[11px] font-medium text-indigo-600 hover:text-indigo-500 hover:underline"            >
              View all
            </button>
          </div>
          <div className="mt-3">
            <TransactionList
              transactions={(summary.recent_transactions ?? []).slice(0, 6)}
              emptyTitle="No transactions yet"
              emptyDescription="Tell PaisaBol “I spent 200 on lunch” and it will appear here."
            />
          </div>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone: "expense" | "income" | "warning" | "neutral";
}) {
  const tones: Record<string, string> = {
  expense: "text-rose-600",
  income: "text-emerald-600",
  warning: "text-orange-600",
  neutral: "text-indigo-700",
};
  return (
  <Card className="group relative overflow-hidden border border-slate-200/70 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
    <div className="flex items-center justify-between">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          tone === "expense" ? "bg-rose-500" :
          tone === "income" ? "bg-emerald-500" :
          tone === "warning" ? "bg-orange-500" :
          "bg-indigo-500"
        )}
      />
    </div>

    <p className={cn("mt-3 text-2xl font-bold tracking-tight tabular-nums", tones[tone])}>
      {value}
    </p>

    {hint ? (
      <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
    ) : null}
  </Card>
);
}