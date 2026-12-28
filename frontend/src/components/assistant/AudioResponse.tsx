import { audioSrcFor } from "@/lib/audio";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import { formatDuration } from "@/lib/format";
import { cn } from "@/utils/cn";
import type { AssistantResponse } from "@/types";

/**
 * Play / pause / replay controls for the AI's spoken response
 * (Sarvam Bulbul v4 Pro audio produced by the AI engine).
 */
export function AudioResponse({ data }: { data: AssistantResponse | null | undefined }) {
  const src = audioSrcFor(data);
  const player = useAudioPlayer(src);

  if (!src) return null;

  return (
    <div className="mt-2.5">
      <div
        className={cn(
          "flex items-center gap-3 rounded-2xl border px-3 py-3 shadow-sm transition-all",
          player.error
  ? "border-rose-200 bg-rose-50"
  : "border-indigo-100 bg-gradient-to-r from-indigo-50/70 to-white",
        )}
      >
        <button
          type="button"
          onClick={() => {
            player.dismissError();
            if (player.playing) player.pause();
            else void player.play();
          }}
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-md shadow-indigo-500/20 transition-all hover:scale-105",
            player.playing
              ? "bg-slate-900"
              : "bg-gradient-to-br from-indigo-600 to-blue-500 hover:from-indigo-500 hover:to-cyan-500",
          )}
          aria-label={player.playing ? "Pause voice response" : "Play voice response"}
        >
          {player.loading ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : player.playing ? (
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <rect x="7" y="5" width="3.5" height="14" rx="1" />
              <rect x="13.5" y="5" width="3.5" height="14" rx="1" />
            </svg>
          ) : (
            <svg className="ml-0.5 h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5.5v13l11-6.5z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={() => void player.replay()}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white hover:text-slate-700"
          aria-label="Replay"
          title="Replay"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M3 12a9 9 0 1 0 3-6.7" />
            <path d="M3 4v5h5" />
          </svg>
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            className="block h-1.5 w-full overflow-hidden rounded-full bg-slate-200"
            aria-label="Seek"
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const ratio = (event.clientX - rect.left) / rect.width;
              player.seek(ratio * (player.duration || 0));
            }}
          >
            <span
              className="block h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-400 transition-all duration-150"
              style={{ width: `${Math.max(2, player.progress * 100)}%` }}
            />
          </button>
          <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
            <span>{formatDuration(player.currentTime)}</span>
            <span>Bulbul v4 Pro</span>
            <span>
              {player.duration > 0 ? formatDuration(player.duration) : player.loading ? "…" : "--:--"}
            </span>
          </div>
        </div>
      </div>
      {player.error ? (
        <p className="mt-1.5 flex items-start gap-1 text-[11px] text-rose-600">
          <span aria-hidden>⚠</span>
          <span>{player.error}</span>
        </p>
      ) : null}
    </div>
  );
}
