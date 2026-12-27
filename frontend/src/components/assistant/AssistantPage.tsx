import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/hooks/useAppStore";
import { useAssistant } from "@/hooks/useAssistant";
import { useVoiceRecorder, type RecorderError } from "@/hooks/useVoiceRecorder";
import { MessageBubble } from "@/components/assistant/MessageBubble";
import { Badge, Button } from "@/components/ui";
import { IconMic, IconSend } from "@/components/layout/AppShell";
import { formatDuration } from "@/lib/format";
import { cn } from "@/utils/cn";

/**
 * The voice-first PaisaBol assistant.
 * Flow: record → upload → AI engine (Saaras v4 → 105B → Bulbul v4 Pro) →
 * text + audio response → intent-specific UI.
 */
export function AssistantPage() {
  const { language, dataSource, notify } = useApp();
  const {
    messages,
    isProcessing,
    confirmingIds,
    sendText,
    sendVoice,
    confirmTransactions,
    discardTransactions,
    clearConversation,
    suggestions,
  } = useAssistant(language);

  const recorder = useVoiceRecorder(language);
  const [draft, setDraft] = useState("");
  const [transcriptPreview, setTranscriptPreview] = useState("");
  const [dismissedError, setDismissedError] = useState<RecorderError | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const activeError = recorder.error ?? dismissedError;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isProcessing]);

  // live transcript preview while recording (local speech recognition)
  useEffect(() => {
    if (!recorder.isRecording) return;
    const timer = window.setInterval(() => {
      setTranscriptPreview(`${recorder.transcript.final}${recorder.transcript.interim}`.trim());
    }, 320);
    return () => window.clearInterval(timer);
  }, [recorder.isRecording, recorder.transcript]);

  const submitText = useCallback(
    async (text?: string) => {
      const value = (text ?? draft).trim();
      if (!value || isProcessing) return;
      if (!text) setDraft("");
      await sendText(value);
    },
    [draft, isProcessing, sendText],
  );

  const stopAndSend = useCallback(async () => {
    const result = await recorder.stop();
    setTranscriptPreview("");
    if (!result) return;
    if (!result.transcript && dataSource === "demo") {
      notify({
        tone: "info",
        title: "No transcript captured",
        message: "Demo mode needs browser speech recognition (Chrome/Edge). Try typing instead.",
      });
    }
    await sendVoice({
      blob: result.blob,
      mime: result.mime,
      duration: result.duration,
      transcript: result.transcript,
    });
  }, [dataSource, notify, recorder, sendVoice]);

  const handleMic = useCallback(() => {
    setDismissedError(null);
    if (recorder.isRecording) {
      void stopAndSend();
      return;
    }
    void recorder.start();
  }, [recorder, stopAndSend]);

  const recording = recorder.isRecording || recorder.isRequesting;

  return (
    <div className="mx-auto flex h-[calc(100dvh-7rem)] max-w-4xl flex-col px-3 sm:px-6 lg:h-[calc(100dvh-4rem)] lg:pb-6">
      {/* header */}
      <div className="flex items-center gap-2 border-b border-slate-200 py-3">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold text-slate-900">PaisaBol AI Assistant</h1>
          <p className="truncate text-[11px] text-slate-400">
            Speak in Hindi, English or Hinglish — PaisaBol records expenses and answers money questions.
          </p>
        </div>
        <div className="hidden items-center gap-1.5 sm:flex">
          <Badge tone="indigo">Saaras v4 STT</Badge>
          <Badge tone="info">105B</Badge>
          <Badge tone="success">Bulbul v4 Pro TTS</Badge>
        </div>
        <Button variant="ghost" size="sm" onClick={clearConversation} disabled={!messages.length}>
          Clear
        </Button>
      </div>

      {/* messages */}
      <div className="flex-1 space-y-4 overflow-y-auto py-4">
        {messages.length === 0 ? (
          <EmptyChat suggestions={suggestions} onPick={(text) => void submitText(text)} onMic={handleMic} />
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              confirming={confirmingIds.includes(message.id)}
              onConfirm={(id, drafts) => void confirmTransactions(id, drafts)}
              onDiscard={(id) => discardTransactions(id)}
              onSend={(text) => void submitText(text)}
            />
          ))
        )}
        {activeError && !recording ? (
          <RecorderErrorCard error={activeError} onRetry={recorder.clearError} onDismiss={() => setDismissedError(null)} />
        ) : null}
        <div ref={bottomRef} />
      </div>

      {/* composer */}
      <div className="sticky bottom-0 border-t border-slate-200 bg-white/90 py-3 backdrop-blur">
        {recording ? (
          <RecordingPanel
            elapsed={recorder.elapsed}
            levels={recorder.levels}
            level={recorder.level}
            requesting={recorder.isRequesting}
            transcriptPreview={transcriptPreview}
            onCancel={() => {
              recorder.cancel();
              setTranscriptPreview("");
            }}
            onSend={() => void stopAndSend()}
            sending={recorder.isProcessing}
          />
        ) : (
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={handleMic}
              disabled={isProcessing || !recorder.supportsRecording}
              title={
                recorder.supportsRecording
                  ? "Record a voice message"
                  : "Voice recording isn't available in this browser"
              }
              className={cn(
                "flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-all",
                recorder.supportsRecording
                  ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/30 hover:from-indigo-500 hover:to-violet-500"
                  : "cursor-not-allowed bg-slate-100 text-slate-400",
              )}
            >
              <IconMic className="h-5 w-5" />
              <span className="hidden sm:inline">{isProcessing ? "Working…" : "Speak"}</span>
            </button>

            <div className="relative min-w-0 flex-1">
              <textarea
                ref={inputRef}
                rows={1}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void submitText();
                  }
                }}
                placeholder={
                  language === "hi"
                    ? "अपना खर्च लिखें या पूछें…"
                    : language === "hinglish"
                      ? "Kharcha likhiye ya poochhiye…"
                      : "Type an expense or ask about your money…"
                }
                className="max-h-32 w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 pl-3 pr-3 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
              />
            </div>

            <Button
              onClick={() => void submitText()}
              disabled={!draft.trim() || isProcessing}
              loading={isProcessing}
              className="h-11 px-4"
              aria-label="Send message"
            >
              {!isProcessing ? <IconSend /> : null}
            </Button>
          </div>
        )}
        <p className="mt-2 text-center text-[10px] text-slate-400">
          {dataSource === "live"
            ? "Audio is processed by the PaisaBol AI engine — no API keys in the frontend."
            : "Demo mode: sample data + browser transcription. Connect the backend for Sarvam Saaras v4 / 105B / Bulbul v4 Pro."}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Recording panel
 * ------------------------------------------------------------------ */

function RecordingPanel({
  elapsed,
  levels,
  level,
  requesting,
  transcriptPreview,
  onCancel,
  onSend,
  sending,
}: {
  elapsed: number;
  levels: number[];
  level: number;
  requesting: boolean;
  transcriptPreview: string;
  onCancel: () => void;
  onSend: () => void;
  sending: boolean;
}) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className={cn("relative flex h-3 w-3")}>
            <span
              className={cn(
                "absolute inline-flex h-full w-full rounded-full bg-rose-500",
                recording_pulse_style,
              )}
            />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-600" />
          </span>
          <span className="text-sm font-semibold tabular-nums text-rose-700">
            {requesting ? "Requesting mic…" : formatDuration(elapsed)}
          </span>
        </div>

        <div className="flex h-10 min-w-0 flex-1 items-center justify-end gap-[3px] overflow-hidden">
          {Array.from({ length: 28 }).map((_, index) => {
            const sample = levels[levels.length - 1 - index] ?? level ?? 0;
            const height = Math.max(4, Math.min(38, sample * 40 + 4));
            return (
              <span
                key={index}
                className="w-[3px] rounded-full bg-gradient-to-t from-rose-500 to-rose-400 transition-all duration-100"
                style={{ height, opacity: 1 - index * 0.03 }}
              />
            );
          })}
        </div>

        <Button variant="ghost" size="sm" onClick={onCancel} disabled={sending}>
          Cancel
        </Button>
        <Button size="sm" onClick={onSend} loading={sending}>
          {sending ? "Processing" : "Stop & send"}
        </Button>
      </div>

      <div className="mt-2 min-h-[1rem]">
        {transcriptPreview ? (
          <p className="truncate text-xs text-slate-500">
            <span className="text-slate-400">Hearing: </span>
            {transcriptPreview}
          </p>
        ) : (
          <p className="text-xs text-slate-400">
            Speak naturally — e.g. “I spent 250 on lunch and 60 on auto”.
          </p>
        )}
      </div>
    </div>
  );
}

const recording_pulse_style = "animate-ping opacity-75";

/* ------------------------------------------------------------------ *
 * Recorder error card
 * ------------------------------------------------------------------ */

function RecorderErrorCard({
  error,
  onRetry,
  onDismiss,
}: {
  error: RecorderError;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
          !
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-amber-900">{error.title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-amber-800">{error.message}</p>
          {error.hint ? <p className="mt-1 text-[11px] text-amber-700/90">{error.hint}</p> : null}
        </div>
        <div className="flex shrink-0 gap-1.5">
          <Button variant="ghost" size="sm" onClick={onDismiss}>
            Dismiss
          </Button>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Empty state
 * ------------------------------------------------------------------ */

function EmptyChat({
  suggestions,
  onPick,
  onMic,
}: {
  suggestions: string[];
  onPick: (text: string) => void;
  onMic: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl space-y-5 py-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 text-2xl text-white shadow-sm shadow-indigo-500/30">
          ₹
        </div>
        <h2 className="mt-3 text-lg font-semibold tracking-tight text-slate-900">
          Boliye, kya kharcha hua?
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-slate-500">
          Tap the mic and talk like you talk to a friend. PaisaBol transcribes your voice,
          understands the intent, extracts every transaction and answers back out loud.
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {[
            { step: "1", label: "Speak or type", hint: "Hindi · English · Hinglish" },
            { step: "2", label: "AI understands", hint: "Saaras v4 → 105B" },
            { step: "3", label: "Confirm & hear", hint: "Bulbul v4 Pro voice" },
          ].map((item) => (
            <div key={item.step} className="rounded-xl bg-slate-50 px-3 py-2.5 text-left">
              <p className="text-[11px] font-bold text-indigo-600">Step {item.step}</p>
              <p className="mt-0.5 text-xs font-semibold text-slate-800">{item.label}</p>
              <p className="text-[10px] text-slate-400">{item.hint}</p>
            </div>
          ))}
        </div>

        <Button size="lg" className="mt-4 w-full sm:w-auto" onClick={onMic}>
          <IconMic className="h-5 w-5" />
          Start speaking
        </Button>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Try one of these
        </p>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => onPick(suggestion)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
