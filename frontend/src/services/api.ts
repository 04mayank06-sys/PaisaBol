import { ENDPOINTS, LIVE_BACKEND_CONFIGURED } from "@/services/config";
import { ApiError, httpDelete, httpGet, httpPost, httpRequest } from "@/services/http";
import {
  computeSummary,
  loadDemoState,
  resetDemoState,
  saveDemoState,
  monthKey,
  type DemoState,
} from "@/services/mock/mockData";
import { mockProcessAudio, mockProcessText } from "@/services/mock/mockEngine";
import { normalizeCategory } from "@/lib/format";
import type {
  AssistantResponse,
  AuthUser,
  DashboardSummary,
  DataSource,
  ExtractedTransaction,
  Lang,
  NewTransactionInput,
  Transaction,
  TransactionType,
} from "@/types";

/**
 * ---------------------------------------------------------------------------
 * SINGLE INTEGRATION SURFACE FOR THE PAISABOL BACKEND
 * ---------------------------------------------------------------------------
 */

let dataSource: DataSource = LIVE_BACKEND_CONFIGURED ? "unknown" : "demo";
const listeners = new Set<(mode: DataSource) => void>();

export function getDataSource(): DataSource {
  return dataSource;
}

export function onDataSourceChange(listener: (mode: DataSource) => void): () => void {
  listeners.add(listener);
  listener(dataSource);
  return () => listeners.delete(listener);
}

function setDataSource(mode: DataSource) {
  if (dataSource === mode) return;
  dataSource = mode;
  listeners.forEach((fn) => fn(mode));
}

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function todayLocalISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function currentLocalMonth(): string {
  return todayLocalISO().slice(0, 7);
}

function formatShortDay(isoDate: string): string {
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const d = new Date(year, monthIdx, day);
  return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

/* ------------------------------------------------------------------ *
 * Demo state handle
 * ------------------------------------------------------------------ */

let demoState: DemoState | null = null;

function demo(): DemoState {
  if (!demoState) demoState = loadDemoState();
  return demoState;
}

function mutateDemo(mutator: (state: DemoState) => void): DemoState {
  const state = demo();
  mutator(state);
  saveDemoState(state);
  return state;
}

/* ------------------------------------------------------------------ *
 * Fallback plumbing
 * ------------------------------------------------------------------ */

function fallbackWorthy(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true;
  return error.status === 0 || error.status === 404 || error.status === 501 || error.status === 503;
}

async function withFallback<T>(live: () => Promise<T>, demoRun: () => Promise<T>): Promise<T> {
  if (!LIVE_BACKEND_CONFIGURED) return demoRun();
  try {
    const result = await live();
    setDataSource("live");
    return result;
  } catch (error) {
    if (!fallbackWorthy(error)) throw error;
    setDataSource("demo");
    return demoRun();
  }
}

export async function probeBackend(): Promise<DataSource> {
  if (!LIVE_BACKEND_CONFIGURED) {
    setDataSource("demo");
    return "demo";
  }
  try {
    await httpRequest<unknown>("/health", { timeoutMs: 4000 });
    setDataSource("live");
    return "live";
  } catch (error) {
    if (error instanceof ApiError && error.status >= 400 && error.status !== 404) {
      setDataSource("live");
      return "live";
    }
    setDataSource("demo");
    return "demo";
  }
}

export function resetDemoData(): DemoState {
  demoState = resetDemoState();
  return demoState;
}

/* ------------------------------------------------------------------ *
 * Response normalisation
 * ------------------------------------------------------------------ */

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function pickString(source: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.length) return value;
    if (typeof value === "number") return String(value);
  }
  return undefined;
}

function pickNumber(source: Record<string, unknown>, keys: string[]): number | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return undefined;
}

function pickRecord(source: Record<string, unknown>, keys: string[]): Record<string, unknown> | null {
  for (const key of keys) {
    const found = asRecord(source[key]);
    if (found) return found;
  }
  return null;
}

function resolveAudioUrl(value: string | undefined): string | null {
  if (!value) return null;
  if (/^(https?:|blob:|data:)/.test(value)) return value;
  const origin = LIVE_BACKEND_CONFIGURED ? window.location.origin : "";
  return `${origin}${value.startsWith("/") ? "" : "/"}${value}`;
}

function normalizeTransactions(value: unknown): ExtractedTransaction[] {
  const list = Array.isArray(value) ? value : [];
  const output: ExtractedTransaction[] = [];
  for (const raw of list) {
    const item = asRecord(raw);
    if (!item) continue;
    const type = (pickString(item, ["type", "transaction_type"]) ?? "expense").toLowerCase();
    const category = normalizeCategory(pickString(item, ["category", "category_name"]));
    output.push({
      amount: pickNumber(item, ["amount", "value"]) ?? 0,
      category,
      description:
        pickString(item, ["description", "note", "merchant", "text"]) ?? category ?? "Expense",
      type: (type.includes("income") || type.includes("credit") || type.includes("earning")
        ? "income"
        : "expense") as TransactionType,
      date: pickString(item, ["date", "transaction_date", "occurred_at"]) ?? todayLocalISO(),
      confidence: pickNumber(item, ["confidence", "confidence_score"]) ?? undefined,
      id: pickString(item, ["id", "transaction_id"]) ?? undefined,
      saved: item.saved === true,
    });
  }
  return output;
}

export function normalizeAssistantResponse(raw: unknown): AssistantResponse {
  const record = asRecord(raw);
  if (!record) {
    return {
      success: false,
      intent: "unclear",
      transcription: "",
      response: "The AI engine returned an unexpected response.",
      transactions: [],
      financial_data: null,
      clarification: null,
    };
  }

  const extractedRecord = pickRecord(record, ["extracted_data"]);
  const rawTransactions =
    record.transactions ??
    record.extracted_transactions ??
    (extractedRecord ? [extractedRecord] : []);

  const transactions = normalizeTransactions(rawTransactions).filter((t) => t.amount > 0);
  const firstTx = transactions[0];

  const explicitResponse = pickString(record, [
    "response",
    "ai_response",
    "reply",
    "message",
    "assistant_response",
    "answer",
  ]);

  const intentRaw = (pickString(record, ["intent", "detected_intent"]) ?? "").toLowerCase();
  const intent = (
    ["expense_recording", "financial_question", "general_conversation", "unclear"].includes(intentRaw)
      ? intentRaw
      : firstTx
        ? "expense_recording"
        : explicitResponse
          ? "financial_question"
          : "unclear"
  ) as AssistantResponse["intent"];

  const clarificationRecord = pickRecord(record, ["clarification", "clarification_request"]);
  const clarification = clarificationRecord
    ? {
        required:
          clarificationRecord.required === true ||
          pickString(clarificationRecord, ["missing_fields", "missing_field"]) !== undefined ||
          pickString(clarificationRecord, ["question", "message"]) !== undefined,
        question: pickString(clarificationRecord, ["question", "message", "prompt"]),
        missing_fields:
          (Array.isArray(clarificationRecord.missing_fields)
            ? (clarificationRecord.missing_fields as unknown[]).filter(
                (f): f is string => typeof f === "string",
              )
            : undefined) ??
          (pickString(clarificationRecord, ["missing_field"])
            ? [pickString(clarificationRecord, ["missing_field"]) as string]
            : undefined),
        draft: normalizeTransactions([clarificationRecord.draft])[0] ?? undefined,
      }
    : null;

  const audioUrl = resolveAudioUrl(
    pickString(record, ["audio_url", "audio_path", "audio", "speech_url"]),
  );
  const audioBase64 = pickString(record, ["audio_base64", "audio_content", "speech_base64"]);

  const fallbackDescription = asRecord(extractedRecord)?.description;
  const fallbackResponse = firstTx
    ? `Found ₹${firstTx.amount} for ${firstTx.description || firstTx.category}.`
    : typeof fallbackDescription === "string" && fallbackDescription.trim()
      ? fallbackDescription
      : "I processed your request.";

  return {
    success: record.success !== false,
    intent,
    transcription:
      pickString(record, ["transcription", "transcript", "user_message", "user_text", "text"]) ?? "",
    response: explicitResponse ?? fallbackResponse,
    language: (pickString(record, ["language", "detected_language"]) as Lang | undefined) ?? undefined,
    transactions,
    financial_data:
      (pickRecord(record, ["financial_data", "financials", "context_used", "data"]) as never) ?? null,
    clarification,
    audio_url: audioUrl,
    audio_base64: audioBase64,
    audio_mime: pickString(record, ["audio_mime", "audio_format", "mime_type"]) ?? "audio/mpeg",
    message_id: pickString(record, ["message_id", "id"]),
    latency_ms: pickNumber(record, ["latency_ms", "processing_time_ms"]),
  };
}

/* ------------------------------------------------------------------ *
 * Auth
 * ------------------------------------------------------------------ */

interface LoginPayload {
  access_token?: string;
  token?: string;
  user?: Record<string, unknown>;
  data?: Record<string, unknown>;
}

function normalizeUser(raw: unknown): AuthUser {
  const record = asRecord(raw) ?? {};
  const nested = asRecord(record.user) ?? record;
  return {
    id: pickString(nested, ["id", "user_id", "_id"]) ?? "user",
    name: pickString(nested, ["name", "full_name", "username"]) ?? "PaisaBol user",
    email: pickString(nested, ["email", "email_id"]) ?? "",
  };
}

export const authApi = {
  async login(email: string, password: string): Promise<{ user: AuthUser; token?: string }> {
    const runDemo = async () => {
      await sleep(600);
      const user = { ...demo().user, email: email || demo().user.email };
      mutateDemo((state) => {
        state.user = user;
      });
      return { user, token: "demo-token" };
    };
    return withFallback(
      async () => {
        const payload = await httpPost<LoginPayload>(ENDPOINTS.login, { email, password });
        const token = payload.access_token ?? payload.token;
        const user = normalizeUser(payload.user ?? payload.data?.user ?? payload);
        return { user, token };
      },
      runDemo,
    );
  },

  async register(name: string, email: string, password: string): Promise<{ user: AuthUser }> {
    const runDemo = async () => {
      await sleep(700);
      const user: AuthUser = { id: "demo-user", name: name || "PaisaBol user", email };
      mutateDemo((state) => {
        state.user = user;
      });
      return { user };
    };
    return withFallback(
      async () => {
        const payload = await httpPost<LoginPayload>(ENDPOINTS.register, { name, email, password });
        return { user: normalizeUser(payload.user ?? payload.data?.user ?? payload) };
      },
      runDemo,
    );
  },

  async me(): Promise<AuthUser> {
    const runDemo = async () => demo().user;
    return withFallback(async () => normalizeUser(await httpGet<unknown>(ENDPOINTS.me)), runDemo);
  },

  async logout(): Promise<void> {
    const runDemo = async () => undefined;
    return withFallback(
      async () => {
        await httpPost<unknown>(ENDPOINTS.logout, {});
        return undefined;
      },
      runDemo,
    );
  },
};

/* ------------------------------------------------------------------ *
 * Assistant – voice + text
 * ------------------------------------------------------------------ */

export interface AssistantRequestMeta {
  language: Lang;
  contextMessageId?: string;
  pendingDraft?: Partial<ExtractedTransaction> | null;
  localTranscript?: string;
  recordingDuration?: number;
}

export const assistantApi = {
  async sendVoice(
    blob: Blob,
    meta: AssistantRequestMeta,
  ): Promise<AssistantResponse> {
    const runDemo = async () => {
      await sleep(900 + Math.random() * 700);
      return mockProcessAudio(
        { mime: blob.type, size: blob.size, duration: meta.recordingDuration },
        meta.localTranscript,
        meta.language,
        {
          transactions: demo().transactions,
          monthlyBudget: demo().monthlyBudget,
          userName: demo().user.name.split(" ")[0],
        },
        meta.pendingDraft,
      );
    };

    return withFallback(
      async () => {
        const formData = new FormData();
        const extension = blob.type.includes("mp4")
          ? "mp4"
          : blob.type.includes("ogg")
            ? "ogg"
            : blob.type.includes("wav")
              ? "wav"
              : "webm";
        formData.append("file", blob, `recording.${extension}`);
        const payload = await httpRequest<unknown>(ENDPOINTS.assistantVoice, {
          method: "POST",
          formData,
          timeoutMs: 60_000,
        });
        return normalizeAssistantResponse(payload);
      },
      runDemo,
    );
  },

  async sendText(text: string, meta: AssistantRequestMeta): Promise<AssistantResponse> {
    const runDemo = async () => {
      await sleep(600 + Math.random() * 500);
      return mockProcessText(
        text,
        meta.language,
        {
          transactions: demo().transactions,
          monthlyBudget: demo().monthlyBudget,
          userName: demo().user.name.split(" ")[0],
        },
        meta.pendingDraft,
      );
    };

    return withFallback(
      async () => {
        const month = currentLocalMonth();
        const payload = await httpPost<unknown>(ENDPOINTS.assistantText, {
          message: text,
          month,
        });
        return normalizeAssistantResponse(payload);
      },
      runDemo,
    );
  },
};

/* ------------------------------------------------------------------ *
 * Transactions
 * ------------------------------------------------------------------ */

export interface TransactionFilter {
  limit?: number;
  month?: string;
  type?: TransactionType | "all";
  search?: string;
}

function transactionFromRaw(raw: unknown): Transaction | null {
  const item = asRecord(raw);
  if (!item) return null;
  const type = (pickString(item, ["type", "transaction_type"]) ?? "expense").toLowerCase();
  return {
    id: pickString(item, ["id", "_id", "transaction_id"]) ?? crypto.randomUUID(),
    amount: pickNumber(item, ["amount", "value"]) ?? 0,
    category: normalizeCategory(pickString(item, ["category", "category_name"])),
    description: pickString(item, ["description", "note", "merchant"]) ?? "Transaction",
    type: type.includes("income") || type.includes("credit") ? "income" : "expense",
    date: (pickString(item, ["date", "transaction_date"]) ?? todayLocalISO()).slice(0, 10),
    created_at: pickString(item, ["created_at", "timestamp"]) ?? new Date().toISOString(),
    source: "manual",
  };
}

export const transactionsApi = {
  async list(filter: TransactionFilter = {}): Promise<Transaction[]> {
    const runDemo = async () => {
      const { limit = 100, month, type = "all", search = "" } = filter;
      let rows = [...demo().transactions];
      if (month) rows = rows.filter((t) => monthKey(t.date) === month);
      if (type !== "all") rows = rows.filter((t) => t.type === type);
      if (search.trim()) {
        const needle = search.toLowerCase();
        rows = rows.filter(
          (t) =>
            t.description.toLowerCase().includes(needle) ||
            t.category.toLowerCase().includes(needle) ||
            String(t.amount).includes(needle),
        );
      }
      return rows.slice(0, limit);
    };

    return withFallback(
      async () => {
        const params = new URLSearchParams();
        if (filter.month) params.set("month", filter.month);
        if (filter.type && filter.type !== "all") params.set("transaction_type", filter.type);
        const query = params.toString();
        const payload = await httpGet<unknown>(
          `${ENDPOINTS.transactions}${query ? `?${query}` : ""}`,
        );
        const rows = Array.isArray(payload)
          ? payload
          : (asRecord(payload)?.transactions as unknown[] | undefined) ?? [];
        let mapped = rows
          .map(transactionFromRaw)
          .filter((t): t is Transaction => t !== null);
        if (filter.search?.trim()) {
          const needle = filter.search.toLowerCase();
          mapped = mapped.filter(
            (t) =>
              t.description.toLowerCase().includes(needle) ||
              t.category.toLowerCase().includes(needle) ||
              String(t.amount).includes(needle),
          );
        }
        return filter.limit ? mapped.slice(0, filter.limit) : mapped;
      },
      runDemo,
    );
  },

  async create(input: NewTransactionInput): Promise<Transaction> {
    const runDemo = async () => {
      const tx: Transaction = {
        id: `txn-${Date.now()}`,
        amount: input.amount,
        category: normalizeCategory(input.category),
        description: input.description || input.category,
        type: input.type,
        date: input.date ?? todayLocalISO(),
        created_at: new Date().toISOString(),
        source: "manual",
      };
      mutateDemo((state) => {
        state.transactions.unshift(tx);
      });
      return tx;
    };

    return withFallback(
      async () => {
        const payload = await httpPost<unknown>(ENDPOINTS.transactions, {
          amount: input.amount,
          currency: "INR",
          category: input.category,
          description: input.description,
          transaction_type: input.type,
          date: input.date ?? todayLocalISO(),
        });
        return transactionFromRaw(payload) ?? (await runDemo());
      },
      runDemo,
    );
  },

  async createMany(inputs: NewTransactionInput[]): Promise<Transaction[]> {
    if (inputs.length === 0) return [];

    const runDemo = async () => {
      await sleep(650);
      const created = inputs.map((input, index) => ({
        id: `txn-${Date.now()}-${index}`,
        amount: input.amount,
        category: normalizeCategory(input.category),
        description: input.description || input.category,
        type: input.type,
        date: input.date ?? todayLocalISO(),
        created_at: new Date().toISOString(),
        source: "voice" as const,
      }));
      mutateDemo((state) => {
        state.transactions.unshift(...created);
      });
      return created;
    };

    return withFallback(
      async () => {
        const created: Transaction[] = [];
        for (const input of inputs) {
          const tx = await transactionsApi.create(input);
          created.push(tx);
        }
        return created;
      },
      runDemo,
    );
  },

  async remove(id: string): Promise<void> {
    const runDemo = async () => {
      mutateDemo((state) => {
        state.transactions = state.transactions.filter((t) => t.id !== id);
      });
      return undefined;
    };
    return withFallback(
      async () => {
        await httpDelete<unknown>(ENDPOINTS.transaction(id));
        return undefined;
      },
      runDemo,
    );
  },
};

/* ------------------------------------------------------------------ *
 * Budget + dashboard
 * ------------------------------------------------------------------ */

export const budgetApi = {
  async get(): Promise<number> {
    const runDemo = async () => demo().monthlyBudget;
    return withFallback(
      async () => {
        const month = currentLocalMonth();
        const payload = await httpGet<unknown>(`${ENDPOINTS.budget}?month=${month}`);
        if (Array.isArray(payload)) {
          const overall = payload.find(
            (item) =>
              pickString(asRecord(item) ?? {}, ["category"])?.toLowerCase() === "overall",
          );
          if (overall) {
            return pickNumber(asRecord(overall) ?? {}, ["monthly_limit", "monthly_budget", "budget"]) ?? 0;
          }
          return payload.reduce(
            (sum, item) =>
              sum + (pickNumber(asRecord(item) ?? {}, ["monthly_limit", "monthly_budget", "budget"]) ?? 0),
            0,
          );
        }
        return (
          pickNumber(asRecord(payload) ?? {}, ["monthly_limit", "monthly_budget", "budget", "amount"]) ??
          0
        );
      },
      runDemo,
    );
  },

  async update(amount: number): Promise<number> {
    const runDemo = async () => {
      mutateDemo((state) => {
        state.monthlyBudget = amount;
      });
      return amount;
    };
    return withFallback(
      async () => {
        const month = currentLocalMonth();
        const payload = await httpPost<unknown>(ENDPOINTS.budget, {
          category: "overall",
          monthly_limit: amount,
          month,
        });
        return (
          pickNumber(asRecord(payload) ?? {}, ["monthly_limit", "monthly_budget", "budget", "amount"]) ??
          amount
        );
      },
      runDemo,
    );
  },
};

async function fetchCachedAiInsight(
  month: string,
  totalExpense: number,
  totalBudget: number,
  topCategory: string,
): Promise<string | null> {
  if (totalExpense <= 0) return null;
  const cacheKey = `paisabol.ai_insight.${month}.${totalExpense}.${totalBudget}.${topCategory}`;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) return cached;
  } catch {
    /* ignore */
  }

  try {
    const res = await httpPost<Record<string, unknown>>(ENDPOINTS.assistantText, {
      message: `Give one short, practical 1-sentence financial insight in English for ${month}. Total spent: ₹${totalExpense}, monthly budget: ₹${totalBudget}, top category: ${topCategory}.`,
      month,
    });
    const reply = pickString(res, ["ai_response", "response", "reply", "message"]);
    if (reply && reply.trim()) {
      const cleaned = reply.trim();
      try {
        sessionStorage.setItem(cacheKey, cleaned);
      } catch {
        /* ignore */
      }
      return cleaned;
    }
  } catch {
    /* deterministic fallback used below */
  }
  return null;
}

export const dashboardApi = {
  async summary(): Promise<DashboardSummary> {
    const runDemo = async (): Promise<DashboardSummary> =>
      computeSummary(demo().transactions, demo().monthlyBudget);

    return withFallback<DashboardSummary>(
      async (): Promise<DashboardSummary> => {
        const month = currentLocalMonth();
        const [payloadRaw, allTxns] = await Promise.all([
          httpGet<unknown>(`${ENDPOINTS.summary}?month=${month}`),
          transactionsApi.list({ limit: 200, month }),
        ]);

        const payload = asRecord(payloadRaw);
        if (!payload) throw new ApiError("Empty summary payload", 500, "http_500");

        const totalExpense = pickNumber(payload, ["total_expense", "total_spent"]) ?? 0;
        const totalIncome = pickNumber(payload, ["total_income", "income"]) ?? 0;
        const totalBudget = pickNumber(payload, ["total_budget", "monthly_budget", "budget"]) ?? 0;
        const netSavings = pickNumber(payload, ["net_savings", "balance", "net"]) ?? 0;
        const usedPercent =
          pickNumber(payload, ["budget_spent_percentage", "budget_used_percent", "used_percent"]) ?? 0;

        // Category breakdown from real expense transactions
        const categoryTotals = new Map<string, number>();
        for (const tx of allTxns) {
          if (tx.type === "expense") {
            const cat = tx.category || "other";
            categoryTotals.set(cat, (categoryTotals.get(cat) ?? 0) + tx.amount);
          }
        }
        const categoryBreakdown = Array.from(categoryTotals.entries())
          .map(([category, amount]) => ({
            category,
            amount,
            percentage: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
          }))
          .sort((a, b) => b.amount - a.amount);

        const topCategory = categoryBreakdown[0]?.category ?? "other";

        // Recent transactions (newest first, top 5)
        const recentTransactions = [...allTxns]
          .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
          .slice(0, 5);

        // 1-month trend (keep ISO date in `month` so charts.tsx parses it cleanly)
        const byDay = new Map<string, { expense: number; income: number }>();
        for (const tx of allTxns) {
          const day = (tx.date || todayLocalISO()).slice(0, 10);
          const entry = byDay.get(day) ?? { expense: 0, income: 0 };
          if (tx.type === "income") entry.income += tx.amount;
          else entry.expense += tx.amount;
          byDay.set(day, entry);
        }
        const monthlyTrend = Array.from(byDay.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([dateStr, totals]) => ({
            month: dateStr,
            label: formatShortDay(dateStr),
            expense: totals.expense,
            income: totals.income,
          }));

        // AI insights (cached live call + guaranteed fallback)
        const aiText = await fetchCachedAiInsight(month, totalExpense, totalBudget, topCategory);
        const remaining = Math.max(0, totalBudget - totalExpense);
        const fallbackInsight =
          totalExpense > 0
            ? totalBudget > 0
              ? `You have used ${usedPercent.toFixed(1)}% of your ₹${totalBudget.toLocaleString("en-IN")} budget (₹${remaining.toLocaleString("en-IN")} left), led by ${topCategory}.`
              : `You spent ₹${totalExpense.toLocaleString("en-IN")} so far this month, led by ${topCategory}.`
            : "Log an expense by voice or text to generate AI insights.";

        const insights = [
          {
            id: "ai-summary",
            title: aiText ? "Sarvam AI Coach" : "Spending snapshot",
            body: aiText ?? fallbackInsight,
            summary: aiText ?? fallbackInsight,
            tone: "info",
          },
        ];

        return {
          total_expense: totalExpense,
          total_income: totalIncome,
          balance: netSavings,
          month_expense: totalExpense,
          month_income: totalIncome,
          monthly_budget: totalBudget,
          remaining_budget: remaining,
          budget_used_percent: usedPercent,
          transaction_count: pickNumber(payload, ["transaction_count", "count"]) ?? allTxns.length,
          category_breakdown: categoryBreakdown,
          monthly_trend: monthlyTrend,
          recent_transactions: recentTransactions,
          insights,
        } as unknown as DashboardSummary;
      },
      runDemo,
    );
  },
};

export const api = {
  auth: authApi,
  assistant: assistantApi,
  transactions: transactionsApi,
  budget: budgetApi,
  dashboard: dashboardApi,
  probeBackend,
  resetDemoData,
  getDataSource,
  onDataSourceChange,
};