import { useEffect, useState } from "react";
import { useApp } from "@/hooks/useAppStore";
import { CategoryBars } from "@/components/charts";
import { Badge, Button, Card, Field, ProgressBar, TextInput } from "@/components/ui";
import { formatINR, percent } from "@/lib/format";
import { cn } from "@/utils/cn";

export function BudgetPage() {
  const { monthlyBudget, summary, updateBudget, financeLoading } = useApp();
  const [value, setValue] = useState(String(monthlyBudget || ""));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setValue(String(monthlyBudget || ""));
  }, [monthlyBudget]);

  const spent = summary?.month_expense ?? 0;
  const budget = monthlyBudget || summary?.monthly_budget || 0;
  const remaining = budget - spent;
  const used = budget > 0 ? (spent / budget) * 100 : 0;
  const income = summary?.month_income ?? 0;
  const savings = income - spent;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - new Date().getDate());
  const dailyAllowance = remaining > 0 ? remaining / daysLeft : 0;

  const submit = async () => {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount < 0) {
      setError("Enter a valid monthly budget.");
      return;
    }
    setSaving(true);
    setError(null);
    await updateBudget(Math.round(amount));
    setSaving(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-5 lg:px-8">
      <div>
        <h1 className="text-base font-semibold text-slate-900">Monthly budget</h1>
        <p className="text-xs text-slate-400">
          Saved through the backend — the AI assistant reads this value when you ask about budget.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <Field label="Monthly budget (₹)" error={error} hint="Applies to the current month">
            <TextInput
              type="number"
              min={0}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="22000"
            />
          </Field>
          <div className="mt-3 flex items-center gap-2">
            <Button loading={saving} onClick={() => void submit()} disabled={financeLoading}>
              Save budget
            </Button>
            <Button
              variant="ghost"
              onClick={() => setValue(String(20000))}
              type="button"
            >
              Use ₹20,000
            </Button>
          </div>

          <div className="mt-5 space-y-3 rounded-xl bg-slate-50 p-3">
            <Row label="Spent this month" value={formatINR(spent)} tone="expense" />
            <Row
              label={remaining < 0 ? "Over budget" : "Remaining"}
              value={formatINR(remaining)}
              tone={remaining < 0 ? "warning" : "income"}
            />
            <Row label="Saved this month" value={formatINR(savings)} tone={savings >= 0 ? "income" : "warning"} />
            <Row label="Savings rate" value={percent(savingsRate)} tone="neutral" />
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Budget health</h2>
            <Badge tone={remaining < 0 ? "danger" : used > 75 ? "warning" : "success"}>
              {budget > 0 ? `${percent(used)} used` : "set a budget"}
            </Badge>
          </div>
          <ProgressBar
            value={used}
            className="mt-4 h-2.5"
            barClassName={cn(
              "bg-gradient-to-r",
              remaining < 0
                ? "from-rose-500 to-rose-400"
                : used > 75
                  ? "from-amber-500 to-orange-400"
                  : "from-indigo-500 to-violet-500",
            )}
          />

          <div className="mt-4 rounded-xl bg-indigo-50 p-3">
            <p className="text-xs font-semibold text-indigo-800">
              Safe to spend per day
            </p>
            <p className="mt-0.5 text-2xl font-semibold tracking-tight text-indigo-700 tabular-nums">
              {formatINR(dailyAllowance)}
            </p>
            <p className="mt-1 text-[11px] text-indigo-600">
              {daysLeft} days left in this month
              {remaining < 0 ? " · budget already exceeded" : ""}
            </p>
          </div>

          <div className="mt-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Category share of spending
            </p>
            <CategoryBars data={summary?.category_breakdown ?? []} limit={6} showCount />
          </div>
        </Card>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "expense" | "income" | "warning" | "neutral";
}) {
  const tones: Record<string, string> = {
    expense: "text-rose-600",
    income: "text-emerald-600",
    warning: "text-amber-600",
    neutral: "text-slate-800",
  };
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-slate-500">{label}</span>
      <span className={cn("font-semibold tabular-nums", tones[tone])}>{value}</span>
    </div>
  );
}
