import { useMemo, useState } from "react";
import { useApp } from "@/hooks/useAppStore";
import { TransactionList } from "@/components/transactions/TransactionList";
import { TransactionFormModal } from "@/components/transactions/TransactionFormModal";
import { Badge, Button, Card, EmptyState, TextInput } from "@/components/ui";
import { formatINR } from "@/lib/format";
import { cn } from "@/utils/cn";
import type { TransactionType } from "@/types";

type Filter = TransactionType | "all";

export function TransactionsPage() {
  const { transactions, deleteTransaction, addManualTransaction } = useApp();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return transactions.filter((transaction) => {
      if (filter !== "all" && transaction.type !== filter) return false;
      if (!needle) return true;
      return (
        transaction.description.toLowerCase().includes(needle) ||
        transaction.category.toLowerCase().includes(needle) ||
        String(transaction.amount).includes(needle)
      );
    });
  }, [filter, search, transactions]);

  const totals = useMemo(() => {
    let expense = 0;
    let income = 0;
    for (const transaction of filtered) {
      if (transaction.type === "expense") expense += transaction.amount;
      else income += transaction.amount;
    }
    return { expense, income };
  }, [filtered]);

  const filters: Array<{ id: Filter; label: string }> = [
    { id: "all", label: "All" },
    { id: "expense", label: "Expenses" },
    { id: "income", label: "Income" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
  Transactions
</h1>
<p className="mt-1 text-sm text-slate-500">
  Track, manage and review all your income and expenses.
</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>+ Add manually</Button>
      </div>

      <Card className="border border-slate-200/70 p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="inline-flex overflow-hidden rounded-xl border border-slate-200">
            {filters.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                className={cn(
                  "rounded-lg px-4 py-2.5 text-xs font-semibold transition-all",
filter === option.id
  ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/20"
  : "text-slate-500 hover:bg-indigo-50 hover:text-indigo-700",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <TextInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search description, category or amount…"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
          <Badge tone="neutral">{filtered.length} entries</Badge>
          <Badge tone="danger">Expenses {formatINR(totals.expense)}</Badge>
          <Badge tone="success">Income {formatINR(totals.income)}</Badge>
          <Badge tone="indigo">Net {formatINR(totals.income - totals.expense)}</Badge>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length ? (
          <TransactionList
            transactions={filtered}
            onDelete={(id) => void deleteTransaction(id)}
          />
        ) : (
          <EmptyState
            icon="🔍"
            title="Nothing matches that filter"
            description="Try a different search term, or ask the AI assistant to record an expense."
            action={
              <Button variant="outline" size="sm" onClick={() => setModalOpen(true)}>
                Add manually
              </Button>
            }
          />
        )}
      </Card>

      <TransactionFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={addManualTransaction}
      />
    </div>
  );
}
