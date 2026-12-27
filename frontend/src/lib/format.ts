import type { Lang } from "@/types";

/* ------------------------------------------------------------------ *
 * Money / numbers
 * ------------------------------------------------------------------ */

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrDecimal = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(value: number | undefined | null, decimals = false): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "₹0";
  return decimals ? inrDecimal.format(value) : inrFormatter.format(value);
}

export function formatCompactINR(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_00_00_000) return `₹${(value / 1_00_00_000).toFixed(2)}Cr`;
  if (abs >= 1_00_000) return `₹${(value / 1_00_000).toFixed(2)}L`;
  if (abs >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
  return `₹${Math.round(value)}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-IN").format(value);
}

export function percent(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "0%";
  return `${value.toFixed(digits)}%`;
}

/* ------------------------------------------------------------------ *
 * Dates & durations
 * ------------------------------------------------------------------ */

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function relativeDayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(today) - startOf(d)) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return formatDateShort(iso);
}

export function isoDay(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function monthLabel(key: string): string {
  // key: yyyy-mm
  const [y, m] = key.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, 1);
  return date.toLocaleDateString("en-IN", { month: "short" });
}

/* ------------------------------------------------------------------ *
 * Category design tokens (static class strings – required by Tailwind)
 * ------------------------------------------------------------------ */

export interface CategoryMeta {
  icon: string;
  label: string;
  /** tailwind classes */
  dot: string;
  chip: string;
  text: string;
  bar: string;
  gradient: string;
}

const CATEGORIES: Record<string, CategoryMeta> = {
  "Food & Dining": {
    icon: "🍛",
    label: "Food & Dining",
    dot: "bg-amber-500",
    chip: "bg-amber-50 text-amber-700 ring-amber-200",
    text: "text-amber-600",
    bar: "bg-amber-500",
    gradient: "from-amber-400 to-orange-500",
  },
  Groceries: {
    icon: "🧺",
    label: "Groceries",
    dot: "bg-lime-500",
    chip: "bg-lime-50 text-lime-700 ring-lime-200",
    text: "text-lime-600",
    bar: "bg-lime-500",
    gradient: "from-lime-400 to-green-500",
  },
  Transport: {
    icon: "🛺",
    label: "Transport",
    dot: "bg-sky-500",
    chip: "bg-sky-50 text-sky-700 ring-sky-200",
    text: "text-sky-600",
    bar: "bg-sky-500",
    gradient: "from-sky-400 to-blue-500",
  },
  Shopping: {
    icon: "🛍️",
    label: "Shopping",
    dot: "bg-fuchsia-500",
    chip: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200",
    text: "text-fuchsia-600",
    bar: "bg-fuchsia-500",
    gradient: "from-fuchsia-400 to-purple-500",
  },
  "Bills & Utilities": {
    icon: "🧾",
    label: "Bills & Utilities",
    dot: "bg-cyan-600",
    chip: "bg-cyan-50 text-cyan-700 ring-cyan-200",
    text: "text-cyan-600",
    bar: "bg-cyan-500",
    gradient: "from-cyan-400 to-teal-500",
  },
  "Rent & Housing": {
    icon: "🏠",
    label: "Rent & Housing",
    dot: "bg-indigo-500",
    chip: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    text: "text-indigo-600",
    bar: "bg-indigo-500",
    gradient: "from-indigo-400 to-violet-500",
  },
  Entertainment: {
    icon: "🎬",
    label: "Entertainment",
    dot: "bg-rose-500",
    chip: "bg-rose-50 text-rose-700 ring-rose-200",
    text: "text-rose-600",
    bar: "bg-rose-500",
    gradient: "from-rose-400 to-pink-500",
  },
  Health: {
    icon: "🩺",
    label: "Health",
    dot: "bg-emerald-500",
    chip: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    text: "text-emerald-600",
    bar: "bg-emerald-500",
    gradient: "from-emerald-400 to-teal-500",
  },
  Education: {
    icon: "📚",
    label: "Education",
    dot: "bg-violet-500",
    chip: "bg-violet-50 text-violet-700 ring-violet-200",
    text: "text-violet-600",
    bar: "bg-violet-500",
    gradient: "from-violet-400 to-indigo-500",
  },
  "Personal Care": {
    icon: "✂️",
    label: "Personal Care",
    dot: "bg-pink-500",
    chip: "bg-pink-50 text-pink-700 ring-pink-200",
    text: "text-pink-600",
    bar: "bg-pink-500",
    gradient: "from-pink-400 to-rose-500",
  },
  Others: {
    icon: "📦",
    label: "Others",
    dot: "bg-slate-400",
    chip: "bg-slate-100 text-slate-700 ring-slate-200",
    text: "text-slate-600",
    bar: "bg-slate-400",
    gradient: "from-slate-300 to-slate-400",
  },
  Salary: {
    icon: "💼",
    label: "Salary",
    dot: "bg-emerald-600",
    chip: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    text: "text-emerald-600",
    bar: "bg-emerald-600",
    gradient: "from-emerald-400 to-green-600",
  },
  Freelance: {
    icon: "🧑‍💻",
    label: "Freelance",
    dot: "bg-teal-500",
    chip: "bg-teal-50 text-teal-700 ring-teal-200",
    text: "text-teal-600",
    bar: "bg-teal-500",
    gradient: "from-teal-400 to-cyan-500",
  },
  Investment: {
    icon: "📈",
    label: "Investment",
    dot: "bg-blue-500",
    chip: "bg-blue-50 text-blue-700 ring-blue-200",
    text: "text-blue-600",
    bar: "bg-blue-500",
    gradient: "from-blue-400 to-indigo-500",
  },
};

export const INCOME_CATEGORIES = ["Salary", "Freelance", "Investment", "Others"];
export const EXPENSE_CATEGORIES = [
  "Food & Dining",
  "Groceries",
  "Transport",
  "Shopping",
  "Bills & Utilities",
  "Rent & Housing",
  "Entertainment",
  "Health",
  "Education",
  "Personal Care",
  "Others",
];
export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES.slice(0, 3)];

export function categoryMeta(category: string | undefined | null): CategoryMeta {
  const key = normalizeCategory(category);
  return (
    CATEGORIES[key] ?? {
      icon: "📦",
      label: key,
      dot: "bg-slate-400",
      chip: "bg-slate-100 text-slate-700 ring-slate-200",
      text: "text-slate-600",
      bar: "bg-slate-400",
      gradient: "from-slate-300 to-slate-400",
    }
  );
}

/** Maps free-form AI output categories onto the app's canonical list. */
export function normalizeCategory(raw: string | undefined | null): string {
  if (!raw) return "Others";
  const value = raw.toString().trim();
  if (!value) return "Others";
  const lower = value.toLowerCase();
  const direct = Object.keys(CATEGORIES).find((k) => k.toLowerCase() === lower);
  if (direct) return direct;

  const map: Array<[RegExp, string]> = [
    [/food|dining|restaurant|खाना|भोजन|hotel|cafe|snack|chai|coffee|zomato|swiggy|bhojan/, "Food & Dining"],
    [/grocer|kirana|vegetable|sabzi|sabji|fruit|सब्जी|अनाज|market/, "Groceries"],
    [/transport|travel|cab|auto|bus|metro|train|petrol|fuel|taxi|uber|ola|यात्रा/, "Transport"],
    [/shop|clothes|kapde|apparel|amazon|flipkart|electronic|mobile|phone|gift|खरीद/, "Shopping"],
    [/bill|utility|electricity|bijli|recharge|wifi|internet|gas|water|पानी|बिजली/, "Bills & Utilities"],
    [/rent|kiraya|kiray|housing|मकान|किराया/, "Rent & Housing"],
    [/entertain|movie|film|cinema|netflix|game|concert|party|trip|tour|मनोरंजन/, "Entertainment"],
    [/health|medical|doctor|medicine|dawai|hospital|pharmacy|gym|फिटनेस|इलाज/, "Health"],
    [/education|fee|tuition|book|course|school|college|शिक्षा|पढ़ाई/, "Education"],
    [/salon|hair|personal ?care|grooming|cosmetic/, "Personal Care"],
    [/salary|payroll|tankhwa|तनख्वाह|वेतन/, "Salary"],
    [/freelance|side hustle|client|project/, "Freelance"],
    [/invest|mutual|stock|sip|fd|निवेश/, "Investment"],
  ];
  for (const [re, cat] of map) if (re.test(lower)) return cat;
  return value.length <= 28 ? value.replace(/\b\w/g, (c) => c.toUpperCase()) : "Others";
}

/* ------------------------------------------------------------------ *
 * Language
 * ------------------------------------------------------------------ */

export const LANGUAGES: Array<{ id: Lang; label: string; native: string; sample: string }> = [
  { id: "en", label: "English", native: "English", sample: "I spent 500 rupees on groceries" },
  {
    id: "hi",
    label: "Hindi",
    native: "हिन्दी",
    sample: "मैंने सब्जी पर 500 रुपये खर्च किए",
  },
  {
    id: "hinglish",
    label: "Hinglish",
    native: "Hinglish",
    sample: "500 rupaye kharch kiye sabzi pe",
  },
];

export function isDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}
