import { isoDay } from "@/lib/format";
import type { AuthUser, DashboardSummary, Transaction } from "@/types";
import { STORAGE_KEYS } from "@/services/config";

/**
 * DEMO DATASET – used only when the backend / AI engine is unreachable.
 * Every value here is sample data and is never shown when the app runs in
 * live mode (live mode pulls everything from the backend).
 */

export interface DemoState {
  user: AuthUser;
  monthlyBudget: number;
  transactions: Transaction[];
}

function at(daysAgo: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

type SeedRow = [
  daysAgo: number,
  hour: number,
  minute: number,
  category: string,
  description: string,
  type: "expense" | "income",
  amount: number,
];

const SEED: SeedRow[] = [
  [0, 9, 30, "Food & Dining", "Morning chai and samosa", "expense", 80],
  [0, 13, 15, "Food & Dining", "Office lunch thali", "expense", 180],
  [1, 18, 45, "Groceries", "Weekly sabzi from kirana store", "expense", 640],
  [1, 20, 10, "Transport", "Auto ride back home", "expense", 90],
  [2, 11, 0, "Bills & Utilities", "Electricity bill payment", "expense", 1450],
  [3, 19, 30, "Food & Dining", "Dinner with family at Rajdhani", "expense", 1240],
  [4, 8, 20, "Transport", "Metro card recharge", "expense", 500],
  [5, 15, 0, "Shopping", "Kurta set for Diwali", "expense", 1899],
  [6, 12, 30, "Food & Dining", "Swiggy order – biryani", "expense", 420],
  [7, 10, 0, "Health", "Pharmacy – vitamin tablets", "expense", 360],
  [8, 17, 40, "Entertainment", "Movie tickets PVR", "expense", 660],
  [9, 9, 0, "Rent & Housing", "Flat rent for the month", "expense", 9500],
  [10, 14, 20, "Groceries", "BigBasket monthly stock", "expense", 2180],
  [11, 21, 0, "Entertainment", "Netflix subscription", "expense", 499],
  [12, 16, 0, "Personal Care", "Salon haircut", "expense", 350],
  [13, 12, 0, "Food & Dining", "Cafe meeting with client", "expense", 540],
  [14, 8, 45, "Transport", "Petrol for the bike", "expense", 800],
  [16, 13, 0, "Education", "Udemy React course", "expense", 649],
  [18, 19, 0, "Food & Dining", "Weekend street food", "expense", 230],
  [20, 11, 0, "Bills & Utilities", "Broadband recharge", "expense", 799],
  [22, 10, 0, "Shopping", "Running shoes", "expense", 2299],
  [24, 18, 0, "Transport", "Ola airport drop", "expense", 560],
  [26, 9, 0, "Groceries", "Milk, fruits and eggs", "expense", 460],
  [28, 9, 0, "Food & Dining", "Team lunch", "expense", 380],
  [1, 10, 0, "Freelance", "Website project milestone", "income", 12000],
  [3, 9, 0, "Salary", "Monthly salary credit", "income", 68000],
  [34, 9, 0, "Salary", "Monthly salary credit", "income", 68000],
  [36, 20, 0, "Bills & Utilities", "Electricity bill", "expense", 1310],
  [40, 12, 0, "Groceries", "Groceries for the week", "expense", 1720],
  [44, 19, 0, "Entertainment", "Concert tickets", "expense", 1500],
  [52, 9, 0, "Salary", "Monthly salary credit", "income", 68000],
  [55, 13, 0, "Shopping", "Festival shopping", "expense", 3100],
  [60, 11, 0, "Transport", "Train ticket to Pune", "expense", 940],
];

function id(prefix: string, index: number): string {
  return `${prefix}-${index.toString().padStart(3, "0")}`;
}

export function seedDemoState(): DemoState {
  const transactions: Transaction[] = SEED.map((row, i) => {
    const [daysAgo, hour, minute, category, description, type, amount] = row;
    const date = new Date(at(daysAgo, hour, minute));
    return {
      id: id(type === "income" ? "inc" : "txn", i + 1),
      amount,
      category,
      description,
      type,
      date: isoDay(date),
      created_at: date.toISOString(),
      source: type === "income" ? ("manual" as const) : i % 3 === 0 ? ("voice" as const) : ("manual" as const),
    };
  }).sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

  return {
    user: { id: "demo-user", name: "Aarav Sharma", email: "aarav@paisabol.app" },
    monthlyBudget: 22000,
    transactions,
  };
}

export function loadDemoState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.demoSeed);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed?.transactions?.length && parsed.user) return parsed;
    }
  } catch {
    /* fall through to seed */
  }
  const fresh = seedDemoState();
  saveDemoState(fresh);
  return fresh;
}

export function saveDemoState(state: DemoState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.demoSeed, JSON.stringify(state));
  } catch {
    /* storage disabled */
  }
}

export function resetDemoState(): DemoState {
  const fresh = seedDemoState();
  saveDemoState(fresh);
  return fresh;
}

/* ------------------------------------------------------------------ *
 * Aggregation (mirrors what the backend summary endpoint should return)
 * ------------------------------------------------------------------ */

export function monthKey(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function computeSummary(
  transactions: Transaction[],
  monthlyBudget: number,
): DashboardSummary {
  const now = new Date();
  const current = monthKey(now);

  let totalExpense = 0;
  let totalIncome = 0;
  let monthExpense = 0;
  let monthIncome = 0;

  const categoryMap = new Map<string, { amount: number; count: number }>();
  const trendMap = new Map<string, { expense: number; income: number }>();

  for (let i = 0; i < 6; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    trendMap.set(monthKey(d), { expense: 0, income: 0 });
  }

  for (const t of transactions) {
    if (t.type === "expense") totalExpense += t.amount;
    else totalIncome += t.amount;

    const bucket = trendMap.get(monthKey(t.date));
    if (bucket) {
      if (t.type === "expense") bucket.expense += t.amount;
      else bucket.income += t.amount;
    }
    if (monthKey(t.date) === current) {
      if (t.type === "expense") monthExpense += t.amount;
      else monthIncome += t.amount;
    }
    if (t.type === "expense") {
      const entry = categoryMap.get(t.category) ?? { amount: 0, count: 0 };
      entry.amount += t.amount;
      entry.count += 1;
      categoryMap.set(t.category, entry);
    }
  }

  const categoryBreakdown = [...categoryMap.entries()]
    .map(([category, value]) => ({
      category,
      amount: value.amount,
      count: value.count,
      percentage: totalExpense ? (value.amount / totalExpense) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const top = categoryBreakdown[0];
  const remaining = monthlyBudget - monthExpense;
  const usedPercent = monthlyBudget > 0 ? (monthExpense / monthlyBudget) * 100 : 0;
  const dailyPace = now.getDate() > 0 ? monthExpense / now.getDate() : 0;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const projected = dailyPace * daysInMonth;

  const insights: DashboardSummary["insights"] = [];
  if (top) {
    insights.push({
      id: "top-category",
      text: `${top.category} is your biggest spend this month at ₹${Math.round(
        top.amount,
      ).toLocaleString("en-IN")} (${top.percentage.toFixed(0)}% of total).`,
      tone: "neutral",
    });
  }
  if (monthlyBudget > 0) {
    if (remaining < 0) {
      insights.push({
        id: "over-budget",
        text: `You are ₹${Math.abs(Math.round(remaining)).toLocaleString(
          "en-IN",
        )} over your monthly budget. Consider pausing discretionary spends.`,
        tone: "warning",
      });
    } else if (usedPercent > 75) {
      insights.push({
        id: "near-budget",
        text: `${usedPercent.toFixed(
          0,
        )}% of your budget is used with ${daysInMonth - now.getDate()} days left in the month.`,
        tone: "warning",
      });
    } else {
      insights.push({
        id: "on-track",
        text: `You still have ₹${Math.round(remaining).toLocaleString(
          "en-IN",
        )} left in this month's budget.`,
        tone: "positive",
      });
    }
    if (projected > monthlyBudget && remaining > 0) {
      insights.push({
        id: "projection",
        text: `At this pace you may end the month around ₹${Math.round(
          projected,
        ).toLocaleString("en-IN")} – above your ₹${monthlyBudget.toLocaleString("en-IN")} budget.`,
        tone: "warning",
      });
    }
  }
  const savings = totalIncome - totalExpense;
  if (savings > 0) {
    insights.push({
      id: "savings",
      text: `Overall savings so far: ₹${Math.round(savings).toLocaleString("en-IN")}.`,
      tone: "positive",
    });
  }

  return {
    total_expense: totalExpense,
    total_income: totalIncome,
    balance: totalIncome - totalExpense,
    month_expense: monthExpense,
    month_income: monthIncome,
    monthly_budget: monthlyBudget,
    remaining_budget: remaining,
    budget_used_percent: usedPercent,
    transaction_count: transactions.length,
    category_breakdown: categoryBreakdown,
    monthly_trend: [...trendMap.entries()]
      .map(([month, value]) => ({ month, ...value }))
      .sort((a, b) => (a.month < b.month ? -1 : 1)),
    recent_transactions: transactions.slice(0, 8),
    insights,
  };
}
