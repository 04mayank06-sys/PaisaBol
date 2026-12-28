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
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 lg:px-8">
      <div>
  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
    Monthly Budget
  </h1>
  <p className="mt-1 text-sm text-slate-500">
    Plan your spending, monitor your savings and stay in control of your money.
  </p>
</div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border border-slate-200/70 p-6 shadow-sm">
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

          <div className="mt-6 space-y-4 rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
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

        <Card className="border border-slate-200/70 p-6 shadow-sm">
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
  "bg-gradient-to-r transition-all duration-700",
  remaining < 0
    ? "from-rose-600 to-rose-400"
    : used > 75
      ? "from-orange-500 to-amber-400"
      : "from-indigo-600 to-cyan-400",
)}
          />

          <div className="mt-5 overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-5">
            <p className="text-sm font-semibold text-indigo-800">
              Safe to spend per day
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-indigo-700 tabular-nums">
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
