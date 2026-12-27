import { ENDPOINTS, LIVE_BACKEND_CONFIGURED } from "@/services/config";
import { ApiError, httpDelete, httpGet, httpPost, httpPut, httpRequest } from "@/services/http";
import {
  computeSummary,
  loadDemoState,
  resetDemoState,
  saveDemoState,
  type DemoState,
} from "@/services/mock/mockData";
import { mockProcessAudio, mockProcessText } from "@/services/mock/mockEngine";
import { normalizeCategory } from "@/lib/format";
import { monthKey } from "@/services/mock/mockData";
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
 * Every component talks to this module only. Live endpoints are tried first;
 * when the backend / AI-engine bridge is not reachable we transparently fall
 * back to the demo layer in `services/mock/` so the UI stays demonstrable.
 *
 * PENDING BACKEND CONFIRMATION (see INTEGRATION.md at repo root):
 *  1. POST /api/v1/assistant/voice   – multipart field name for the recording
 *  2. accepted audio container/codec  (webm-opus is what MediaRecorder gives us)
 *  3. response envelope field names   (we accept both snake_case variants)
 *  4. audio delivery: relative URL vs base64 payload
 *  5. POST /api/v1/transactions/bulk  – persistence of AI-extracted transactions
 *  6. GET  /api/v1/dashboard/summary  – aggregated numbers for the dashboard
 * ---------------------------------------------------------------------------
 */

/* ------------------------------------------------------------------ *
 * Data source awareness (drives the "Demo mode" badge in the UI)
 * ------------------------------------------------------------------ */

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
  // network / timeout, not-implemented endpoints and gateway failures fall back;
  // genuine validation or auth problems must surface to the user.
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

/** Quick reachability probe used once on app boot. */
export async function probeBackend(): Promise<DataSource> {
  if (!LIVE_BACKEND_CONFIGURED) {
    setDataSource("demo");
    return "demo";
  }
  try {
    await httpRequest<unknown>("/api/v1/health", { timeoutMs: 4000 });
    setDataSource("live");
    return "live";
  } catch (error) {
    if (error instanceof ApiError && error.status >= 400 && error.status !== 404) {
      // Server answered – it exists even if /health is missing.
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
 * Response normalisation (accepts the field variants the backend may use)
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

/** Relative audio paths returned by the backend are resolved against its origin. */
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
      date: pickString(item, ["date", "transaction_date", "occurred_at"]) ?? undefined,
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

  const intentRaw = (pickString(record, ["intent", "detected_intent"]) ?? "unclear").toLowerCase();
  const intent = (
    ["expense_recording", "financial_question", "general_conversation", "unclear"].includes(intentRaw)
      ? intentRaw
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

  return {
    success: record.success !== false,
    intent,
    transcription: pickString(record, ["transcription", "transcript", "user_text", "text"]) ?? "",
    response:
      pickString(record, ["response", "reply", "message", "assistant_response", "answer"]) ??
      "I processed your request.",
    language: (pickString(record, ["language", "detected_language"]) as Lang | undefined) ?? undefined,
    transactions: normalizeTransactions(record.transactions ?? record.extracted_transactions),
    financial_data:
      (pickRecord(record, ["financial_data", "financials", "data"]) as never) ?? null,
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
 * Assistant – voice + text (bridge to the Python AI engine)
 * ------------------------------------------------------------------ */

export interface AssistantRequestMeta {
  language: Lang;
  contextMessageId?: string;
  pendingDraft?: Partial<ExtractedTransaction> | null;
  /** Transcript obtained locally (Web Speech API) – demo mode / fallback hint. */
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
        formData.append("audio", blob, `recording.${extension}`);
        formData.append("language", meta.language);
        if (meta.contextMessageId) formData.append("context_message_id", meta.contextMessageId);
        if (meta.localTranscript) formData.append("client_transcript", meta.localTranscript);
        if (meta.pendingDraft)
          formData.append("pending_draft", JSON.stringify(meta.pendingDraft));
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
        const payload = await httpPost<unknown>(ENDPOINTS.assistantText, {
          text,
          language: meta.language,
          context_message_id: meta.contextMessageId,
          pending_draft: meta.pendingDraft ?? undefined,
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
    date: (pickString(item, ["date", "transaction_date"]) ?? new Date().toISOString()).slice(0, 10),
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
        if (filter.limit) params.set("limit", String(filter.limit));
        if (filter.month) params.set("month", filter.month);
        if (filter.type && filter.type !== "all") params.set("type", filter.type);
        if (filter.search) params.set("search", filter.search);
        const query = params.toString();
        const payload = await httpGet<unknown>(
          `${ENDPOINTS.transactions}${query ? `?${query}` : ""}`,
        );
        const rows = Array.isArray(payload)
          ? payload
          : (asRecord(payload)?.transactions as unknown[] | undefined) ?? [];
        return rows
          .map(transactionFromRaw)
          .filter((t): t is Transaction => t !== null);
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
        date: input.date ?? new Date().toISOString().slice(0, 10),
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
          category: input.category,
          description: input.description,
          type: input.type,
          date: input.date,
        });
        return transactionFromRaw(payload) ?? (await runDemo());
      },
      runDemo,
    );
  },

  /** Persistence for AI-extracted transactions after user confirmation. */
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
        date: input.date ?? new Date().toISOString().slice(0, 10),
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
        const payload = await httpPost<unknown>(ENDPOINTS.transactionsBulk, {
          transactions: inputs.map((input) => ({ ...input })),
        });
        const rows = Array.isArray(payload)
          ? payload
          : (asRecord(payload)?.transactions as unknown[] | undefined) ?? inputs;
        const mapped = rows
          .map(transactionFromRaw)
          .filter((t): t is Transaction => t !== null);
        return mapped.length ? mapped : await runDemo();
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
        const payload = await httpGet<unknown>(ENDPOINTS.budget);
        return pickNumber(asRecord(payload) ?? {}, ["monthly_budget", "budget", "amount"]) ?? 0;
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
        const payload = await httpPut<unknown>(ENDPOINTS.budget, { monthly_budget: amount });
        return pickNumber(asRecord(payload) ?? {}, ["monthly_budget", "budget", "amount"]) ?? amount;
      },
      runDemo,
    );
  },
};

export const dashboardApi = {
  async summary(): Promise<DashboardSummary> {
    const runDemo = async () => computeSummary(demo().transactions, demo().monthlyBudget);
    return withFallback(
      async () => {
        const payload = asRecord(await httpGet<unknown>(ENDPOINTS.summary));
        if (!payload) throw new ApiError("Empty summary payload", 500, "http_500");
        const trend = Array.isArray(payload.monthly_trend) ? payload.monthly_trend : [];
        return {
          total_expense: pickNumber(payload, ["total_expense", "total_spent"]) ?? 0,
          total_income: pickNumber(payload, ["total_income", "income"]) ?? 0,
          balance: pickNumber(payload, ["balance", "net"]) ?? 0,
          month_expense: pickNumber(payload, ["month_expense", "this_month_expense"]) ?? 0,
          month_income: pickNumber(payload, ["month_income"]) ?? 0,
          monthly_budget: pickNumber(payload, ["monthly_budget", "budget"]) ?? 0,
          remaining_budget: pickNumber(payload, ["remaining_budget", "budget_left"]) ?? 0,
          budget_used_percent: pickNumber(payload, ["budget_used_percent", "used_percent"]) ?? 0,
          transaction_count: pickNumber(payload, ["transaction_count", "count"]) ?? 0,
          category_breakdown: (Array.isArray(payload.category_breakdown)
            ? payload.category_breakdown
            : []
          ).map((row) => {
            const item = asRecord(row) ?? {};
            return {
              category: normalizeCategory(pickString(item, ["category", "name"])),
              amount: pickNumber(item, ["amount", "total"]) ?? 0,
              count: pickNumber(item, ["count", "transactions"]) ?? 0,
              percentage: pickNumber(item, ["percentage", "share"]),
            };
          }),
          monthly_trend: trend.map((row) => {
            const item = asRecord(row) ?? {};
            return {
              month: pickString(item, ["month", "label"]) ?? "",
              expense: pickNumber(item, ["expense", "total_expense"]) ?? 0,
              income: pickNumber(item, ["income", "total_income"]) ?? 0,
            };
          }),
          recent_transactions:
            (Array.isArray(payload.recent_transactions) ? payload.recent_transactions : [])
              .map(transactionFromRaw)
              .filter((t): t is Transaction => t !== null) ?? [],
          insights: (Array.isArray(payload.insights) ? payload.insights : []).map((row, index) => {
            if (typeof row === "string") return { id: `insight-${index}`, text: row };
            const item = asRecord(row) ?? {};
            return {
              id: pickString(item, ["id"]) ?? `insight-${index}`,
              text: pickString(item, ["text", "message", "insight"]) ?? "",
              tone: (pickString(item, ["tone", "type"]) as "positive" | "warning" | "neutral") ?? "neutral",
            };
          }),
        };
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
