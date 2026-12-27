/**
 * PaisaBol – shared domain types.
 *
 * The shapes below intentionally mirror the return contract of the existing
 * Python AI engine entry point:  process_user_voice(audio_path, transactions, monthly_budget)
 * (success / intent / transcription / transactions / response / financial_data /
 *  clarification / audio path).
 *
 * NOTE: field names are snake_case on the wire because the AI engine is written
 * in Python. `INTEGRATION.md` lists every field that still needs backend confirmation.
 */

/** UI + assistant language. Sarvam Saaras v4 supports hi / en / hinglish. */
export type Lang = "en" | "hi" | "hinglish";

/** Four intents handled by Sarvam 105B through the AI engine. */
export type Intent =
  | "expense_recording"
  | "financial_question"
  | "general_conversation"
  | "unclear";

export type TransactionType = "expense" | "income";

export type DataSource = "live" | "demo" | "unknown";

/** A persisted transaction (backend is the source of truth). */
export interface Transaction {
  id: string;
  amount: number;
  category: string;
  description: string;
  type: TransactionType;
  /** ISO date (yyyy-mm-dd). */
  date: string;
  created_at: string;
  source?: "voice" | "manual" | "ai";
}

/** Transaction extracted by the AI engine – NOT yet saved. */
export interface ExtractedTransaction {
  amount: number;
  category: string;
  description: string;
  type: TransactionType;
  date?: string;
  confidence?: number;
  /** Present only after the backend confirms persistence. */
  id?: string;
  saved?: boolean;
}

export interface CategorySpending {
  category: string;
  amount: number;
  count: number;
  percentage?: number;
}

export interface MonthlyPoint {
  month: string;
  expense: number;
  income: number;
}

export interface Insight {
  id: string;
  text: string;
  tone?: "positive" | "warning" | "neutral";
}

/** financial_data block returned by the AI engine / backend. */
export interface FinancialData {
  total_expense?: number;
  total_income?: number;
  monthly_budget?: number;
  remaining_budget?: number;
  budget_used_percent?: number;
  period?: string;
  transaction_count?: number;
  top_category?: string;
  category_breakdown?: CategorySpending[];
  insights?: Array<string | Insight>;
}

export interface Clarification {
  required: boolean;
  question?: string;
  missing_fields?: string[];
  /** Partial draft the user is being asked to complete. */
  draft?: Partial<ExtractedTransaction>;
}

/** Unified assistant response (voice or text request). */
export interface AssistantResponse {
  success: boolean;
  intent: Intent;
  /** Sarvam Saaras v4 transcription of the user audio. */
  transcription: string;
  /** Sarvam 105B generated textual reply. */
  response: string;
  language?: Lang;
  transactions?: ExtractedTransaction[];
  financial_data?: FinancialData | null;
  clarification?: Clarification | null;
  /** Backend delivered audio (Bulbul v4 Pro output). */
  audio_url?: string | null;
  audio_base64?: string | null;
  audio_mime?: string;
  message_id?: string;
  latency_ms?: number;
}

export interface DashboardSummary {
  total_expense: number;
  total_income: number;
  balance: number;
  month_expense: number;
  month_income: number;
  monthly_budget: number;
  remaining_budget: number;
  budget_used_percent: number;
  transaction_count: number;
  category_breakdown: CategorySpending[];
  monthly_trend: MonthlyPoint[];
  recent_transactions: Transaction[];
  insights: Insight[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface ChatAttachment {
  kind: "voice" | "text";
  /** Local object URL so the user can replay what they said. */
  audioUrl?: string;
  duration?: number;
  mime?: string;
}

export type MessageStatus = "sending" | "processing" | "done" | "error" | "cancelled";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: number;
  intent?: Intent;
  language?: Lang;
  status: MessageStatus;
  /** Voice metadata for user messages. */
  attachment?: ChatAttachment;
  /** Only for assistant messages. */
  data?: AssistantResponse | null;
  error?: string | null;
  /** True when this message answered a clarification prompt. */
  resolvesClarification?: boolean;
}

export interface ConversationContext {
  /** Backend message id we are replying to (clarification flows). */
  contextMessageId?: string;
  /** Draft carried through a clarification exchange. */
  pendingDraft?: Partial<ExtractedTransaction> | null;
}

export interface NewTransactionInput {
  amount: number;
  category: string;
  description: string;
  type: TransactionType;
  date?: string;
}

export interface TrendPoint {
  level: number;
}
