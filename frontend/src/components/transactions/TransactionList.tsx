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
    <li className="group flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-slate-50">
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base",
          meta.chip,
        )}
        aria-hidden
      >
        {meta.icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-800">{transaction.description}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
          <span className="truncate">{meta.label}</span>
          <span aria-hidden>·</span>
          {showDate ? <span>{relativeDayLabel(transaction.date)}</span> : null}
          {transaction.source === "voice" ? (
            <span className="rounded bg-indigo-50 px-1 text-[10px] font-medium text-indigo-600">
              voice
            </span>
          ) : null}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <span
          className={cn(
            "text-sm font-semibold tabular-nums",
            income ? "text-emerald-600" : "text-slate-800",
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
    <ul className="divide-y divide-slate-100">
      {transactions.map((transaction) => (
        <TransactionRow key={transaction.id} transaction={transaction} onDelete={onDelete} />
      ))}
    </ul>
  );
}
