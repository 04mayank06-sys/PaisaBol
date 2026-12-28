import { useEffect, useState } from "react";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import { AudioResponse } from "@/components/assistant/AudioResponse";
import { ExpenseDraftCard } from "@/components/assistant/ExpenseDraftCard";
import { FinancialInsightCard } from "@/components/assistant/FinancialInsightCard";
import { Badge, Spinner } from "@/components/ui";
import { formatDuration, formatTime } from "@/lib/format";
import type { ChatMessage, ExtractedTransaction, Intent } from "@/types";

const INTENT_META: Record<Intent, { label: string; tone: "indigo" | "info" | "neutral" | "warning" }> = {
  expense_recording: { label: "Expense recording", tone: "indigo" },
  financial_question: { label: "Financial question", tone: "info" },
  general_conversation: { label: "Conversation", tone: "neutral" },
  unclear: { label: "Needs clarity", tone: "warning" },
};

const PIPELINE_STEPS = [
  "Transcribing audio · Saaras v4",
  "Detecting intent · Sarvam 105B",
  "Extracting details · Sarvam 105B",
  "Composing response · Sarvam 105B",
  "Generating speech · Bulbul v4 Pro",
];

const CATEGORY_REPLIES = [
  "Food & Dining",
  "Groceries",
  "Transport",
  "Shopping",
  "Bills & Utilities",
  "Entertainment",
  "Others",
];
const AMOUNT_REPLIES = ["₹100", "₹250", "₹500", "₹1000", "₹2000"];
const INTENT_REPLIES = [
  "I spent 500 rupees on groceries",
  "How much did I spend this month?",
  "How much budget is left?",
];

export function MessageBubble({
  message,
  confirming,
  onConfirm,
  onDiscard,
  onSend,
}: {
  message: ChatMessage;
  confirming: boolean;
  onConfirm: (messageId: string, drafts: ExtractedTransaction[]) => void;
  onDiscard: (messageId: string) => void;
  onSend: (text: string) => void;
}) {
  if (message.role === "user") return <UserBubble message={message} />;
  return (
    <AssistantBubble
      message={message}
      confirming={confirming}
      onConfirm={onConfirm}
      onDiscard={onDiscard}
      onSend={onSend}
    />
  );
}

/* ------------------------------------------------------------------ *
 * User
 * ------------------------------------------------------------------ */

function UserBubble({ message }: { message: ChatMessage }) {
  const player = useAudioPlayer(message.attachment?.audioUrl);
  const isVoice = message.attachment?.kind === "voice";

  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] sm:max-w-[75%]">
        {isVoice ? (
          <div className="mb-1 flex items-center justify-end gap-2 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <rect x="9" y="2" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0" />
              </svg>
              Voice note
            </span>
            {message.attachment?.duration ? (
              <span>{formatDuration(message.attachment.duration)}</span>
            ) : null}
            <span>· {formatTime(message.createdAt)}</span>
          </div>
        ) : null}

        <div className="rounded-2xl rounded-tr-sm bg-gradient-to-br from-indigo-700 via-indigo-600 to-blue-500 px-4 py-3 text-sm leading-relaxed text-white shadow-md shadow-indigo-500/15">
          <p className="whitespace-pre-wrap break-words">{message.text}</p>
          {isVoice && player.hasAudio ? (
            <button
              type="button"
              onClick={() => {
                player.dismissError();
                if (player.playing) player.pause();
                else void player.play();
              }}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2 py-1 text-[11px] font-medium text-white/90 transition hover:bg-white/25"
              aria-label="Replay your recording"
            >
              {player.loading ? (
                <Spinner size={11} />
              ) : player.playing ? (
                <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="7" y="5" width="3.5" height="14" rx="1" />
                  <rect x="13.5" y="5" width="3.5" height="14" rx="1" />
                </svg>
              ) : (
                <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5z" />
                </svg>
              )}
              {player.playing ? "Playing you" : "Replay your recording"}
            </button>
          ) : null}
        </div>

        <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] text-slate-400">
          {message.resolvesClarification ? <span>↩ replied to PaisaBol</span> : null}
          {!isVoice ? <span>{formatTime(message.createdAt)}</span> : null}
          {isVoice && message.language ? (
            <span className="uppercase">{message.language}</span>
          ) : null}
        </div>
        {player.error ? <p className="mt-1 text-[10px] text-rose-500">{player.error}</p> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Assistant
 * ------------------------------------------------------------------ */

function AssistantBubble({
  message,
  confirming,
  onConfirm,
  onDiscard,
  onSend,
}: {
  message: ChatMessage;
  confirming: boolean;
  onConfirm: (messageId: string, drafts: ExtractedTransaction[]) => void;
  onDiscard: (messageId: string) => void;
  onSend: (text: string) => void;
}) {
  const data = message.data;

  if (message.status === "processing") return <ProcessingBubble />;

  if (message.status === "error") {
    return (
      <div className="flex gap-2.5">
        <Avatar />
        <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-rose-200 bg-rose-50 px-3.5 py-2.5 sm:max-w-[85%]">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-rose-700">
            <span aria-hidden>⚠</span> AI processing failed
          </p>
          <p className="mt-1 text-xs leading-relaxed text-rose-700/90">{message.error}</p>
          <p className="mt-1.5 text-[11px] text-rose-600/80">
            Your message wasn't lost — try again, or type it instead.
          </p>
        </div>
      </div>
    );
  }

  const meta = message.intent ? INTENT_META[message.intent] : null;
  const clarification = data?.clarification;
  const needsClarification = Boolean(clarification?.required);
  const drafts = (data?.transactions ?? []) as ExtractedTransaction[];

  const quickReplies = (() => {
    const fields = clarification?.missing_fields ?? [];
    if (fields.includes("category")) return CATEGORY_REPLIES;
    if (fields.includes("amount")) return AMOUNT_REPLIES;
    if (fields.includes("intent")) return INTENT_REPLIES;
    if (message.intent === "unclear") return INTENT_REPLIES;
    return null;
  })();

  return (
    <div className="flex gap-2.5">
      <Avatar />
      <div className="min-w-0 max-w-[92%] flex-1 sm:max-w-[85%]">
        <div className="rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-4 py-3.5 shadow-sm transition-shadow hover:shadow-md">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            {meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : null}
            <span className="text-[10px] text-slate-400">{formatTime(message.createdAt)}</span>
          </div>

          {message.text ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
              {message.text}
            </p>
          ) : null}

          <AudioResponse data={data} />

          {needsClarification && clarification?.question ? (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                PaisaBol needs one more detail
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-900">
                {clarification.question}
              </p>
              {clarification.missing_fields?.length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {clarification.missing_fields.map((field) => (
                    <span
                      key={field}
                      className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200"
                    >
                      missing: {field.replace(/_/g, " ")}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {message.intent === "expense_recording" && drafts.length && !data?.financial_data ? (
            <ExpenseDraftCard
              key={drafts.some((draft) => draft.saved) ? "saved" : "draft"}
              drafts={drafts}
              confirming={confirming}
              onConfirm={(rows) => onConfirm(message.id, rows)}
              onDiscard={() => onDiscard(message.id)}
            />
          ) : null}

          {message.intent === "financial_question" ? (
            <FinancialInsightCard data={data?.financial_data} />
          ) : null}
        </div>

        {quickReplies ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {quickReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => onSend(reply)}
                className="rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 transition-all hover:border-indigo-300 hover:bg-indigo-50 hover:shadow-sm"
              >
                {reply}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Avatar() {
  return (
    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-sm font-bold text-white shadow-md shadow-indigo-500/20">
      ₹
    </div>
  );
}

function ProcessingBubble() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setStep((prev) => (prev + 1) % PIPELINE_STEPS.length), 1100);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="flex gap-2.5">
      <Avatar />
      <div className="w-full max-w-[92%] rounded-2xl rounded-tl-sm border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/50 px-4 py-4 shadow-sm sm:max-w-[85%]">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Spinner size={15} className="text-indigo-600" />
          <span className="animate-pulse">{PIPELINE_STEPS[step]}…</span>
        </div>
        <div className="mt-2.5 space-y-2">
          <div className="h-2.5 w-3/4 animate-pulse rounded-full bg-slate-100" />
          <div className="h-2.5 w-1/2 animate-pulse rounded-full bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
