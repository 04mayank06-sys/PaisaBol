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
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-5 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold text-slate-900">Transactions</h1>
          <p className="text-xs text-slate-400">
            Every entry here comes from the backend ledger.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>+ Add manually</Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="inline-flex overflow-hidden rounded-xl border border-slate-200">
            {filters.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                className={cn(
                  "px-3 py-2 text-xs font-medium transition",
                  filter === option.id
                    ? "bg-slate-900 text-white"
                    : "text-slate-500 hover:bg-slate-50",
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

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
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
