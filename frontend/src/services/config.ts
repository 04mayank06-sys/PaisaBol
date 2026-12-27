/**
 * Runtime configuration.
 * Everything the backend developer can change without touching components.
 */

type EnvBag = Record<string, string | undefined>;

const env: EnvBag =
  ((import.meta as unknown as { env?: EnvBag }).env as EnvBag | undefined) ?? {};

/** e.g. http://127.0.0.1:8000 — set via VITE_API_BASE_URL */
export const API_BASE_URL = (env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

/** Backend reachable? When false the app boots straight into demo mode. */
export const LIVE_BACKEND_CONFIGURED = API_BASE_URL.length > 0;

export const API_TIMEOUT_MS = Number(env.VITE_API_TIMEOUT_MS ?? 30_000);

/** Audio MIME types the backend accepts (confirm with backend developer). */
export const SUPPORTED_AUDIO_MIME = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/wav",
];

export const APP_NAME = "PaisaBol";
export const APP_TAGLINE = "AI-Powered Voice Finance Assistant";
export const APP_VERSION = "1.0.0-hackathon";

export const STORAGE_KEYS = {
  token: "paisabol.auth_token",
  user: "paisabol.auth_user",
  lang: "paisabol.language",
  demoSeed: "paisabol.demo_state_v1",
  chat: "paisabol.chat_history_v1",
};

export const ENDPOINTS = {
  // --- auth (not present in current backend OpenAPI) ---
  login: "/api/v1/auth/login",
  register: "/api/v1/auth/register",
  me: "/api/v1/auth/me",
  logout: "/api/v1/auth/logout",
  // --- assistant (AI engine bridge) ---
  assistantVoice: "/api/ai/voice-expense",
  assistantText: "/api/ai/chat",
  assistantExtractExpense: "/api/ai/extract-expense",
  assistantSpeak: "/api/ai/speak",
  assistantAudio: (id: string) => `/api/ai/speak/${id}`,
  assistantHistory: "/api/ai/chat",
  // --- transactions ---
  transactions: "/api/transactions",
  transaction: (id: string | number) => `/api/transactions/${id}`,
  transactionsBulk: "/api/transactions",
  // --- finance ---
  summary: "/api/analytics/summary",
  categories: "/api/analytics/categories",
  budget: "/api/budgets",
} as const;
