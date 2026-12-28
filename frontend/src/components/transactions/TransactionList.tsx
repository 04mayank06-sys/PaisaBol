import { categoryMeta, formatINR, relativeDayLabel } from "@/lib/format";
import { EmptyState } from "@/components/ui";
import { cn } from "@/utils/cn";
import type { Transaction } from "@/types";

export function TransactionRow({
  transaction,
  onDelete,
  showDate = true,
}: {
  transaction: Transaction;
  onDelete?: (id: string) => void;
  showDate?: boolean;
}) {
  const meta = categoryMeta(transaction.category);
  const income = transaction.type === "income";
  return (
    <li className="group flex items-center gap-3 rounded-2xl px-3 py-3.5 transition-all duration-200 hover:bg-indigo-50/50">
      <span
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg shadow-sm",
          meta.chip,
        )}
        aria-hidden
      >
        {meta.icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">
  {transaction.description}
</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
          <span className="truncate">{meta.label}</span>
          <span aria-hidden>·</span>
          {showDate ? <span>{relativeDayLabel(transaction.date)}</span> : null}
          {transaction.source === "voice" ? (
            <span className="rounded-md border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600">
  AI voice
</span>
          ) : null}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <span
          className={cn(
            "text-sm font-bold tracking-tight tabular-nums",
income ? "text-emerald-600" : "text-rose-600",
          )}
        >
          {income ? "+" : "−"}
          {formatINR(transaction.amount)}
        </span>
        {onDelete ? (
          <button
            type="button"
            onClick={() => onDelete(transaction.id)}
            className="rounded-lg px-1.5 py-1 text-xs text-slate-300 transition hover:bg-rose-50 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
            aria-label="Delete transaction"
          >
            ✕
          </button>
        ) : null}
      </div>
    </li>
  );
}

export function TransactionList({
  transactions,
  onDelete,
  emptyTitle = "No transactions yet",
  emptyDescription,
}: {
  transactions: Transaction[];
  onDelete?: (id: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (!transactions.length) {
    return (
      <EmptyState
        icon="🧾"
        title={emptyTitle}
        description={
          emptyDescription ?? "Speak to the AI assistant or add one manually to get started."
        }
      />
    );
  }
  return (
    <ul className="divide-y divide-slate-100/80 p-2 sm:p-3">
      {transactions.map((transaction) => (
        <TransactionRow key={transaction.id} transaction={transaction} onDelete={onDelete} />
      ))}
    </ul>
  );
}
