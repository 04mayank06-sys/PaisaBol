/**
 * Runtime configuration.
 * Everything the backend developer can change without touching components.
 */

type EnvBag = Record<string, string | undefined>;

const env: EnvBag =
  ((import.meta as unknown as { env?: EnvBag }).env as EnvBag | undefined) ?? {};

/** e.g. http://localhost:8000  — set via VITE_API_BASE_URL */
export const API_BASE_URL = (env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

/** Backend reachable? When false the app boots straight into demo mode. */
export const LIVE_BACKEND_CONFIGURED = API_BASE_URL.length > 0;

export const API_TIMEOUT_MS = Number(env.VITE_API_TIMEOUT_MS ?? 30_000);

/**audio mime types the backend accepts (confirm with backend developer). */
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
  // --- auth ---
  login: "/api/v1/auth/login",
  register: "/api/v1/auth/register",
  me: "/api/v1/auth/me",
  logout: "/api/v1/auth/logout",
  // --- assistant (AI engine bridge) ---
  assistantVoice: "/api/v1/assistant/voice",
  assistantText: "/api/v1/assistant/text",
  assistantAudio: (id: string) => `/api/v1/assistant/audio/${id}`,
  assistantHistory: "/api/v1/assistant/history",
  // --- transactions ---
  transactions: "/api/v1/transactions",
  transaction: (id: string) => `/api/v1/transactions/${id}`,
  transactionsBulk: "/api/v1/transactions/bulk",
  // --- finance ---
  summary: "/api/v1/dashboard/summary",
  budget: "/api/v1/budget",
} as const;
