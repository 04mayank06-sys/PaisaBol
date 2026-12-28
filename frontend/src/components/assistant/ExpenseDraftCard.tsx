import { useMemo, useState } from "react";
import { ALL_CATEGORIES, categoryMeta, formatINR } from "@/lib/format";
import { Badge, Button, ProgressBar } from "@/components/ui";
import { cn } from "@/utils/cn";
import type { ExtractedTransaction, TransactionType } from "@/types";

/**
 * Review-and-confirm UI for transactions extracted by the AI engine.
 * Nothing here is treated as saved until the backend confirms persistence.
 */
export function ExpenseDraftCard({
  drafts,
  confirming,
  onConfirm,
  onDiscard,
}: {
  drafts: ExtractedTransaction[];
  confirming: boolean;
  onConfirm: (drafts: ExtractedTransaction[]) => void;
  onDiscard: () => void;
}) {
  const [rows, setRows] = useState<ExtractedTransaction[]>(() =>
    drafts.map((draft) => ({ ...draft, saved: draft.saved ?? false })),
  );

  const alreadySaved = rows.every((row) => row.saved);
  const total = useMemo(
    () => rows.reduce((sum, row) => sum + (row.type === "expense" ? row.amount : 0), 0),
    [rows],
  );
  const incomeTotal = useMemo(
    () => rows.reduce((sum, row) => sum + (row.type === "income" ? row.amount : 0), 0),
    [rows],
  );

  const update = (index: number, patch: Partial<ExtractedTransaction>) => {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  if (alreadySaved) {
    return (
      <div className="mt-3 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs text-white">
            ✓
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-emerald-900">
              {rows.length > 1 ? `${rows.length} transactions saved` : "Transaction saved"}
            </p>
            <p className="text-[11px] text-emerald-700">
              Stored in your ledger — dashboard and totals are updated.
            </p>
          </div>
        </div>
        <ul className="mt-2.5 space-y-1.5">
          {rows.map((row, index) => {
            const meta = categoryMeta(row.category);
            return (
              <li
                key={index}
                className="flex items-center justify-between gap-2 rounded-lg bg-white/70 px-2.5 py-1.5 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className={cn("h-2 w-2 rounded-full", meta.dot)} />
                  <span className="truncate text-slate-700">
                    {row.description || meta.label}
                  </span>
                  <Badge tone="neutral" className="shrink-0">{meta.label}</Badge>
                </span>
                <span
                  className={cn(
                    "shrink-0 font-semibold tabular-nums",
                    row.type === "income" ? "text-emerald-600" : "text-slate-800",
                  )}
                >
                  {row.type === "income" ? "+" : "−"}
                  {formatINR(row.amount)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-white to-white p-4 shadow-sm sm:p-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
          Review before saving
        </p>
        <Badge tone="indigo">Extracted by Sarvam 105B</Badge>
      </div>

      <div className="space-y-2.5">
        {rows.map((row, index) => {
          const meta = categoryMeta(row.category);
          return (
            <div key={index} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md">
              <div className="flex items-start gap-2.5">
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base",
                    meta.chip,
                  )}
                >
                  {meta.icon}
                </span>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-400">₹</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="1"
                      value={row.amount || ""}
                      onChange={(event) =>
                        update(index, { amount: Number(event.target.value) || 0 })
                      }
                      className="h-9 w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold tabular-nums text-slate-900 transition focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      aria-label="Amount"
                    />
                    <div className="ml-auto inline-flex overflow-hidden rounded-lg border border-slate-200">
                      {(["expense", "income"] as TransactionType[]).map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => update(index, { type })}
                          className={cn(
                            "px-2 py-1 text-[11px] font-medium capitalize transition",
                            row.type === type
                              ? type === "expense"
                                ? "bg-rose-50 text-rose-600"
                                : "bg-emerald-50 text-emerald-600"
                              : "text-slate-400 hover:text-slate-600",
                          )}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <select
                      value={ALL_CATEGORIES.includes(row.category) ? row.category : "Others"}
                      onChange={(event) => update(index, { category: event.target.value })}
                      className="h-8 rounded-lg border border-slate-200 px-2 text-xs text-slate-700 focus:border-indigo-400 focus:outline-none"
                      aria-label="Category"
                    >
                      {ALL_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                    <input
                      value={row.description}
                      onChange={(event) => update(index, { description: event.target.value })}
                      placeholder="Description"
                      className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-700 transition focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      aria-label="Description"
                    />
                  </div>

                  {row.confidence !== undefined ? (
                    <div className="flex items-center gap-2">
                      <ProgressBar
                        value={Math.round(row.confidence * 100)}
                        className="h-1 max-w-[80px]"
                        barClassName="bg-indigo-400"
                      />
                      <span className="text-[10px] text-slate-400">
                        {Math.round(row.confidence * 100)}% confidence
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-indigo-100 pt-4">
        <div className="mr-auto text-xs">
          {incomeTotal > 0 ? (
            <p className="text-emerald-600">
              Income <span className="font-semibold tabular-nums">{formatINR(incomeTotal)}</span>
            </p>
          ) : null}
          {total > 0 ? (
            <p className="text-slate-500">
              Expenses <span className="font-semibold tabular-nums text-slate-800">{formatINR(total)}</span>
            </p>
          ) : null}
        </div>
        <Button size="sm" variant="ghost" onClick={onDiscard} disabled={confirming}>
          Discard
        </Button>
        <Button size="sm" loading={confirming} onClick={() => onConfirm(rows)}>
          Confirm &amp; save
        </Button>
      </div>
    </div>
  );
}
