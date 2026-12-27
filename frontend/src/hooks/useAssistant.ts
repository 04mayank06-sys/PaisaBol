import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/services/api";
import { MOCK_SUGGESTIONS } from "@/services/mock/mockEngine";
import { STORAGE_KEYS } from "@/services/config";
import { useApp } from "@/hooks/useAppStore";
import type {
  ChatMessage,
  ConversationContext,
  ExtractedTransaction,
  Lang,
  NewTransactionInput,
} from "@/types";

/**
 * Conversation orchestration for the voice assistant.
 * Owns chat history, pending clarification context, and the confirm/discard
 * lifecycle of AI-extracted transactions.
 */

const MAX_HISTORY = 60;

function messageId(): string {
  return `msg-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
}

function serialise(messages: ChatMessage[]): string {
  // object URLs (local recordings) can't survive a reload – strip them.
  const cleaned = messages.slice(-MAX_HISTORY).map((message) => ({
    ...message,
    attachment: message.attachment
      ? { ...message.attachment, audioUrl: undefined }
      : undefined,
  }));
  return JSON.stringify(cleaned);
}

function loadHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.chat);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatMessage[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((m) => m && m.id && m.role).slice(-MAX_HISTORY);
  } catch {
    return [];
  }
}

export interface VoiceSubmit {
  blob: Blob;
  mime?: string;
  duration?: number;
  /** Local transcript (Web Speech API) – used by demo mode / sent as a hint. */
  transcript?: string;
}

export function useAssistant(language: Lang) {
  const { notify, refreshFinance, monthlyBudget } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadHistory());
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmingIds, setConfirmingIds] = useState<string[]>([]);
  const pendingRef = useRef<ConversationContext>({});
  const [pendingContext, setPendingContext] = useState<ConversationContext>({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.chat, serialise(messages));
    } catch {
      /* storage disabled */
    }
  }, [messages]);

  const engineContext = useMemo(
    () => ({
      language,
      contextMessageId: pendingContext.contextMessageId,
      pendingDraft: pendingContext.pendingDraft ?? null,
    }),
    [language, pendingContext],
  );

  const appendMessage = useCallback((message: ChatMessage) => {
    setMessages((prev) => [...prev, message]);
    return message.id;
  }, []);

  const patchMessage = useCallback((id: string, patch: Partial<ChatMessage>) => {
    setMessages((prev) =>
      prev.map((message) => (message.id === id ? { ...message, ...patch } : message)),
    );
  }, []);

  const clearPending = useCallback(() => {
    pendingRef.current = {};
    setPendingContext({});
  }, []);

  /** Shared request → message update pipeline for both voice and text. */
  const runRequest = useCallback(
    async (
      assistantId: string,
      invoke: () => Promise<Parameters<typeof patchMessage>[1] & { data?: unknown }>,
    ) => {
      setIsProcessing(true);
      try {
        const result = await invoke();
        patchMessage(assistantId, { status: "done", ...result });
        const data = result.data;
        if (data?.clarification?.required) {
          const next: ConversationContext = {
            contextMessageId: data.message_id ?? assistantId,
            pendingDraft:
              data.clarification.draft ??
              (data.transactions?.[0] as Partial<ExtractedTransaction> | undefined) ??
              pendingRef.current.pendingDraft ??
              null,
          };
          pendingRef.current = next;
          setPendingContext(next);
        } else {
          clearPending();
        }
      } catch (error) {
        const message =
          error instanceof Error && error.message
            ? error.message
            : "Something went wrong while talking to the AI engine.";
        patchMessage(assistantId, { status: "error", error: message, text: "" });
      } finally {
        setIsProcessing(false);
      }
    },
    [clearPending, patchMessage],
  );

  const sendText = useCallback(
    async (rawText: string, opts?: { resolvesClarification?: boolean }) => {
      const text = rawText.trim();
      if (!text || isProcessing) return;
      const resolves = opts?.resolvesClarification ?? Boolean(pendingContext.contextMessageId);

      const userMessage: ChatMessage = {
        id: messageId(),
        role: "user",
        text,
        createdAt: Date.now(),
        language,
        status: "done",
        attachment: { kind: "text" },
        resolvesClarification: resolves,
      };
      appendMessage(userMessage);

      const assistantId = appendMessage({
        id: messageId(),
        role: "assistant",
        text: "",
        createdAt: Date.now(),
        language,
        status: "processing",
        data: null,
      });

      await runRequest(assistantId, async () => {
        const data = await api.assistant.sendText(text, engineContext);
        return { text: data.response, data, intent: data.intent };
      });
    },
    [appendMessage, engineContext, isProcessing, pendingContext.contextMessageId, runRequest],
  );

  const sendVoice = useCallback(
    async ({ blob, mime, duration, transcript }: VoiceSubmit) => {
      if (isProcessing) return;
      const audioUrl = URL.createObjectURL(blob);
      const userMessage: ChatMessage = {
        id: messageId(),
        role: "user",
        text: transcript?.trim() || "Voice message",
        createdAt: Date.now(),
        language,
        status: "done",
        attachment: {
          kind: "voice",
          audioUrl,
          duration,
          mime: mime ?? blob.type,
        },
        resolvesClarification: Boolean(pendingContext.contextMessageId),
      };
      appendMessage(userMessage);

      const assistantId = appendMessage({
        id: messageId(),
        role: "assistant",
        text: "",
        createdAt: Date.now(),
        language,
        status: "processing",
        data: null,
      });

      await runRequest(assistantId, async () => {
        const data = await api.assistant.sendVoice(blob, {
          ...engineContext,
          localTranscript: transcript,
          recordingDuration: duration,
        });
        return { text: data.response, data, intent: data.intent };
      });
    },
    [appendMessage, engineContext, isProcessing, pendingContext.contextMessageId, runRequest],
  );

  /** Backend persistence of AI-extracted transactions. */
  const confirmTransactions = useCallback(
    async (assistantMessageId: string, drafts: ExtractedTransaction[]) => {
      const payload: NewTransactionInput[] = drafts.map((draft) => ({
        amount: Number(draft.amount) || 0,
        category: draft.category,
        description: draft.description || draft.category,
        type: draft.type,
        date: draft.date ?? new Date().toISOString().slice(0, 10),
      }));
      if (!payload.length) return false;
      if (payload.some((item) => !item.amount || item.amount <= 0)) {
        notify({
          tone: "error",
          title: "Missing amount",
          message: "Every transaction needs an amount before it can be saved.",
        });
        return false;
      }

      setConfirmingIds((prev) => [...prev, assistantMessageId]);
      const ok = await (async () => {
        const created = await api.transactions.createMany(payload);
        if (!created.length) throw new Error("The backend did not confirm the saved transactions.");
        return true;
      })()
        .then((value) => value)
        .catch((error: unknown) => {
          notify({
            tone: "error",
            title: "Could not save",
            message:
              error instanceof Error && error.message
                ? error.message
                : "The transaction was not stored. Please try again.",
          });
          return false;
        })
        .finally(() => {
          setConfirmingIds((prev) => prev.filter((id) => id !== assistantMessageId));
        });

      if (!ok) return false;

      patchMessage(assistantMessageId, {
        data: {
          success: true,
          intent: "expense_recording",
          transcription: "",
          response: "",
          transactions: drafts.map((draft, index) => ({
            ...draft,
            saved: true,
            id: `saved-${assistantMessageId}-${index}`,
          })),
          financial_data: null,
          clarification: null,
        } as ChatMessage["data"],
      });
      await refreshFinance({ silent: true });
      notify({ tone: "success", title: "Saved", message: `${payload.length} transaction(s) stored.` });
      return true;
    },
    [notify, patchMessage, refreshFinance],
  );

  /** User rejected the extracted transactions – nothing is written to the backend. */
  const discardTransactions = useCallback(
    (assistantMessageId: string) => {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === assistantMessageId
            ? {
                ...message,
                status: "done" as const,
                data: message.data
                  ? { ...message.data, transactions: [], clarification: null }
                  : message.data,
              }
            : message,
        ),
      );
      clearPending();
      notify({ tone: "info", title: "Draft discarded", message: "Nothing was saved." });
    },
    [clearPending, notify],
  );

  const clearConversation = useCallback(() => {
    setMessages([]);
    clearPending();
    try {
      localStorage.removeItem(STORAGE_KEYS.chat);
    } catch {
      /* ignore */
    }
  }, [clearPending]);

  const lastClarification = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const message = messages[i];
      if (message.role !== "assistant") continue;
      if (message.data?.clarification?.required) return message.data.clarification;
      if (message.data?.intent) return null;
    }
    return null;
  }, [messages]);

  const suggestions = useMemo(() => MOCK_SUGGESTIONS[language] ?? MOCK_SUGGESTIONS.hinglish, [language]);

  return {
    messages,
    isProcessing,
    confirmingIds,
    pendingContext,
    lastClarification,
    suggestions,
    budget: monthlyBudget,
    sendText,
    sendVoice,
    confirmTransactions,
    discardTransactions,
    clearConversation,
  };
}
