import { API_BASE_URL, API_TIMEOUT_MS, STORAGE_KEYS } from "@/services/config";

/**
 * Thin fetch wrapper shared by every service call.
 * Centralises base URL, auth header, timeouts and error normalisation so the
 * backend contract only has to change in one file.
 */

export class ApiError extends Error {
  status: number;
  code: string;
  detail?: unknown;

  constructor(message: string, status = 0, code = "network_error", detail?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }
}

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEYS.token);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(STORAGE_KEYS.token, token);
    } catch {
      /* storage disabled – session only */
    }
  },
  clear() {
    try {
      localStorage.removeItem(STORAGE_KEYS.token);
      localStorage.removeItem(STORAGE_KEYS.user);
    } catch {
      /* noop */
    }
  },
};

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  formData?: FormData;
  timeoutMs?: number;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  /** Skip response JSON parsing (audio/blob downloads). */
  blob?: boolean;
}

function messageForStatus(status: number, fallback: string): string {
  switch (status) {
    case 400:
      return "The request was rejected by the server. Please check the details and try again.";
    case 401:
    case 403:
      return "Your session has expired. Please sign in again.";
    case 404:
      return "That resource was not found on the server.";
    case 413:
      return "The recording is too large to upload. Try a shorter voice note.";
    case 415:
      return "The audio format is not supported by the backend yet.";
    case 422:
      return "The AI engine could not process this input. Try rephrasing.";
    case 429:
      return "Too many requests right now. Please wait a moment and retry.";
    case 500:
    case 502:
    case 503:
      return "The PaisaBol service is temporarily unavailable. Please try again.";
    default:
      return fallback;
  }
}

export async function httpRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, formData, timeoutMs = API_TIMEOUT_MS, signal, headers, blob } =
    options;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);

  try {
    const token = tokenStore.get();
    const finalHeaders: Record<string, string> = { Accept: "application/json", ...headers };
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
    if (body !== undefined) finalHeaders["Content-Type"] = "application/json";

    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: finalHeaders,
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal: controller.signal,
      credentials: "omit",
    });

    if (!response.ok) {
      let detail: unknown;
      let serverMessage = "";
      try {
        const parsed = await response.json();
        detail = parsed;
        serverMessage =
          (parsed && typeof parsed === "object" && "detail" in parsed
            ? String((parsed as Record<string, unknown>).detail)
            : "") || "";
      } catch {
        /* non JSON error body */
      }
      throw new ApiError(
        serverMessage || messageForStatus(response.status, response.statusText || "Request failed"),
        response.status,
        `http_${response.status}`,
        detail,
      );
    }

    if (blob) return (await response.blob()) as unknown as T;
    if (response.status === 204) return undefined as unknown as T;
    const text = await response.text();
    if (!text) return undefined as unknown as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new ApiError(
        "The server returned an unexpected response format.",
        response.status,
        "invalid_json",
      );
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if ((error as DOMException)?.name === "AbortError") {
      throw new ApiError(
        "The request timed out. The AI engine may still be processing – please retry.",
        0,
        "timeout",
      );
    }
    throw new ApiError(
      "Could not reach the PaisaBol server. Check your internet connection.",
      0,
      "network_error",
    );
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

/** GET helper */
export const httpGet = <T,>(path: string, opts?: RequestOptions) =>
  httpRequest<T>(path, { ...opts, method: "GET" });

/** POST helper */
export const httpPost = <T,>(path: string, body?: unknown, opts?: RequestOptions) =>
  httpRequest<T>(path, { ...opts, method: "POST", body });

/** PUT helper */
export const httpPut = <T,>(path: string, body?: unknown, opts?: RequestOptions) =>
  httpRequest<T>(path, { ...opts, method: "PUT", body });

/** DELETE helper */
export const httpDelete = <T,>(path: string, opts?: RequestOptions) =>
  httpRequest<T>(path, { ...opts, method: "DELETE" });
