import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Playback for AI-generated speech (Sarvam Bulbul v4 Pro output served by the
 * backend, or a local demo blob). Handles play / pause / replay / seek, loading
 * and error states, and pauses any other clip that is already playing.
 */

const registry = new Map<number, () => void>();
let nextId = 1;

export interface AudioPlayerState {
  ready: boolean;
  playing: boolean;
  loading: boolean;
  duration: number;
  currentTime: number;
  error: string | null;
  hasAudio: boolean;
}

export function useAudioPlayer(src: string | null | undefined, estimatedDuration?: number) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const idRef = useRef<number>(0);
  const [state, setState] = useState<AudioPlayerState>({
    ready: false,
    playing: false,
    loading: false,
    duration: estimatedDuration ?? 0,
    currentTime: 0,
    error: null,
    hasAudio: Boolean(src),
  });

  const ensureElement = useCallback(() => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio();
    audio.preload = "metadata";
    audio.crossOrigin = "anonymous";
    idRef.current = nextId++;
    registry.set(idRef.current, () => {
      audio.pause();
    });

    audio.addEventListener("loadedmetadata", () => {
      setState((prev) => ({
        ...prev,
        ready: true,
        loading: false,
        duration: Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : prev.duration,
      }));
    });
    audio.addEventListener("timeupdate", () => {
      setState((prev) => ({ ...prev, currentTime: audio.currentTime }));
    });
    audio.addEventListener("playing", () => {
      setState((prev) => ({ ...prev, playing: true, loading: false }));
    });
    audio.addEventListener("pause", () => {
      setState((prev) => ({ ...prev, playing: false }));
    });
    audio.addEventListener("waiting", () => {
      setState((prev) => ({ ...prev, loading: true }));
    });
    audio.addEventListener("canplay", () => {
      setState((prev) => ({ ...prev, loading: false }));
    });
    audio.addEventListener("ended", () => {
      setState((prev) => ({ ...prev, playing: false, currentTime: 0 }));
      audio.currentTime = 0;
    });
    audio.addEventListener("error", () => {
      setState((prev) => ({
        ...prev,
        playing: false,
        loading: false,
        error: "Couldn't play the audio response. Try replaying, or read the text above.",
      }));
    });
    audioRef.current = audio;
    return audio;
  }, []);

  useEffect(() => {
    const audio = ensureElement();
    setState((prev) => ({
      ...prev,
      hasAudio: Boolean(src),
      error: null,
      ready: false,
      playing: false,
      currentTime: 0,
      duration: estimatedDuration ?? prev.duration,
    }));
    if (src) audio.src = src;
    else audio.removeAttribute("src");
    return () => {
      audio.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  useEffect(
    () => () => {
      registry.delete(idRef.current);
      audioRef.current?.pause();
    },
    [],
  );

  const pauseOthers = useCallback(() => {
    registry.forEach((pause, id) => {
      if (id !== idRef.current) pause();
    });
  }, []);

  const play = useCallback(async () => {
    if (!src) return;
    const audio = ensureElement();
    if (!audio.src) audio.src = src;
    pauseOthers();
    try {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      await audio.play();
    } catch {
      setState((prev) => ({
        ...prev,
        playing: false,
        loading: false,
        error: "Playback was blocked by the browser. Tap play again.",
      }));
    }
  }, [ensureElement, pauseOthers, src]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const toggle = useCallback(() => {
    if (audioRef.current?.paused) void play();
    else pause();
  }, [pause, play]);

  const replay = useCallback(async () => {
    const audio = ensureElement();
    audio.currentTime = 0;
    await play();
  }, [ensureElement, play]);

  const seek = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration)) return;
      audio.currentTime = Math.max(0, Math.min(audio.duration, seconds));
      setState((prev) => ({ ...prev, currentTime: audio.currentTime }));
    },
    [],
  );

  const dismissError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    play,
    pause,
    toggle,
    replay,
    seek,
    dismissError,
    progress: state.duration > 0 ? Math.min(1, state.currentTime / state.duration) : 0,
  };
}
