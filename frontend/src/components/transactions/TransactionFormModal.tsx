import { useState } from "react";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, isoDay } from "@/lib/format";
import { Button, Field, Modal, TextInput } from "@/components/ui";
import { cn } from "@/utils/cn";
import type { NewTransactionInput, TransactionType } from "@/types";

export function TransactionFormModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: NewTransactionInput) => Promise<boolean>;
}) {
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(isoDay());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categories = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const reset = () => {
    setType("expense");
    setAmount("");
    setCategory(EXPENSE_CATEGORIES[0]);
    setDescription("");
    setDate(isoDay());
    setError(null);
  };

  const submit = async () => {
    const value = Number(amount);
    if (!value || value <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    setSaving(true);
    setError(null);
    const ok = await onSubmit({
      amount: value,
      category,
      description: description.trim() || category,
      type,
      date,
    });
    setSaving(false);
    if (ok) {
      reset();
      onClose();
    } else {
      setError("The backend did not confirm the save. Please retry.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add transaction"
      description="Manual entry — or just tell PaisaBol by voice."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} loading={saving}>
            Save transaction
          </Button>
        </div>
      }
    >
      <div className="space-y-3.5">
        <div className="inline-flex w-full overflow-hidden rounded-xl border border-slate-200">
          {(["expense", "income"] as TransactionType[]).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setType(option);
                setCategory(
                  option === "expense" ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0],
                );
              }}
              className={cn(
                "flex-1 py-2 text-sm font-medium capitalize transition",
                type === option
                  ? option === "expense"
                    ? "bg-rose-50 text-rose-600"
                    : "bg-emerald-50 text-emerald-600"
                  : "text-slate-500 hover:bg-slate-50",
              )}
            >
              {option}
            </button>
          ))}
        </div>

        <Field label="Amount (₹)" error={error}>
          <TextInput
            type="number"
            inputMode="decimal"
            min={0}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="500"
          />
        </Field>

        <Field label="Category">
          <select
            value={categories.includes(category) ? category : categories[0]}
            onChange={(event) => setCategory(event.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none"
          >
            {categories.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Description" hint="Shown in your transaction history">
          <TextInput
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Weekly groceries"
          />
        </Field>

        <Field label="Date">
          <TextInput
            type="date"
            value={date}
            max={isoDay()}
            onChange={(event) => setDate(event.target.value)}
          />
        </Field>
      </div>
    </Modal>
  );
}
