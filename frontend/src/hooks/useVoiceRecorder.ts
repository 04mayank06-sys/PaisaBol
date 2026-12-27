import { useCallback, useEffect, useRef, useState } from "react";
import { SUPPORTED_AUDIO_MIME } from "@/services/config";
import type { Lang } from "@/types";

/**
 * Microphone capture for the PaisaBol assistant.
 * - MediaRecorder for the audio blob that is uploaded to the backend (Sarvam Saaras v4).
 * - AnalyserNode level metering for the live waveform.
 * - Optional local Web Speech transcript so demo mode still works end-to-end.
 */

export type RecorderStatus = "idle" | "requesting" | "recording" | "processing" | "error";

export type RecorderErrorCode =
  | "unsupported"
  | "insecure"
  | "permission-denied"
  | "no-microphone"
  | "not-readable"
  | "busy"
  | "aborted"
  | "empty"
  | "unknown";

export interface RecorderError {
  code: RecorderErrorCode;
  title: string;
  message: string;
  hint?: string;
}

export interface RecordingResult {
  blob: Blob;
  mime: string;
  duration: number;
  transcript: string;
}

interface RecorderLevel {
  level: number;
  levels: number[];
}

const MAX_BARS = 40;

function describeError(error: unknown): RecorderError {
  const name = (error as DOMException)?.name ?? "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return {
        code: name === "SecurityError" ? "insecure" : "permission-denied",
        title: "Microphone blocked",
        message: "PaisaBol needs microphone access to hear you.",
        hint: "Click the mic/lock icon in the address bar and allow microphone for this site, then try again.",
      };
    case "NotFoundError":
    case "DevicesNotFoundError":
      return {
        code: "no-microphone",
        title: "No microphone found",
        message: "We couldn't detect a microphone on this device.",
        hint: "Connect a mic (or use your phone) and type your message in the meantime.",
      };
    case "NotReadableError":
    case "TrackStartError":
      return {
        code: "not-readable",
        title: "Microphone is busy",
        message: "Another app seems to be using your microphone.",
        hint: "Close other apps using the mic (calls, meetings) and retry.",
      };
    case "OverconstrainedError":
      return {
        code: "unsupported",
        title: "Microphone settings unsupported",
        message: "This device doesn't support the requested audio settings.",
      };
    case "AbortError":
      return {
        code: "aborted",
        title: "Recording interrupted",
        message: "The recording stopped unexpectedly.",
        hint: "Please try recording again.",
      };
    default:
      return {
        code: "unknown",
        title: "Recording failed",
        message:
          (error as Error)?.message || "Something went wrong while accessing the microphone.",
        hint: "You can still type your message.",
      };
  }
}

function pickMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  for (const candidate of SUPPORTED_AUDIO_MIME) {
    try {
      if (MediaRecorder.isTypeSupported(candidate)) return candidate;
    } catch {
      /* keep probing */
    }
  }
  return null;
}

/* Minimal local typing – SpeechRecognition is not in the DOM lib we compile against. */
interface LocalRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

function recognitionLang(lang: Lang): string {
  if (lang === "hi") return "hi-IN";
  if (lang === "hinglish") return "en-IN";
  return "en-IN";
}

export function useVoiceRecorder(language: Lang = "hinglish") {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [meter, setMeter] = useState<RecorderLevel>({ level: 0, levels: [] });
  const [error, setError] = useState<RecorderError | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const recognitionRef = useRef<LocalRecognition | null>(null);
  const transcriptRef = useRef<{ final: string; interim: string }>({ final: "", interim: "" });
  const resolveRef = useRef<((result: RecordingResult | null) => void) | null>(null);
  const cancelledRef = useRef(false);
  const levelRef = useRef(0);

  const supportsRecording =
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  const supportsLocalTranscription = (() => {
    if (typeof window === "undefined") return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  })();

  const cleanupStream = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      void audioContextRef.current.close().catch(() => undefined);
    }
    audioContextRef.current = null;
    recognitionRef.current = null;
    recorderRef.current = null;
  }, []);

  useEffect(() => () => cleanupStream(), [cleanupStream]);

  const startMeter = useCallback((stream: MediaStream) => {
    try {
      const Ctor =
        (window as unknown as Record<string, unknown>).AudioContext as
          | (typeof AudioContext)
          | undefined;
      if (!Ctor) return;
      const context = new Ctor();
      audioContextRef.current = context;
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const buffer = new Uint8Array(analyser.frequencyBinCount);
      const lastPush = { at: 0 };

      const tick = () => {
        analyser.getByteTimeDomainData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i += 1) {
          const value = (buffer[i] - 128) / 128;
          sum += value * value;
        }
        const rms = Math.sqrt(sum / buffer.length);
        const level = Math.min(1, rms * 3.4);
        levelRef.current = level;
        const now = performance.now();
        if (now - lastPush.at > 90) {
          lastPush.at = now;
          setMeter((prev) => ({
            level,
            levels: [...prev.levels, level].slice(-MAX_BARS),
          }));
        } else {
          setMeter((prev) => ({ ...prev, level }));
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      /* metering is cosmetic – ignore failures */
    }
  }, []);

  const startTranscription = useCallback(() => {
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
      | (new () => LocalRecognition)
      | undefined;
    if (!Ctor) return;
    try {
      const recognition = new Ctor();
      recognition.lang = recognitionLang(language);
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        let interim = "";
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? "";
          if (result.isFinal) transcriptRef.current.final += `${text} `;
          else interim += text;
        }
        transcriptRef.current.interim = interim;
      };
      recognition.onerror = () => undefined;
      recognition.start();
      recognitionRef.current = recognition;
    } catch {
      /* transcription is optional */
    }
  }, [language]);

  const finish = useCallback(
    (result: RecordingResult | null) => {
      const resolve = resolveRef.current;
      resolveRef.current = null;
      cleanupStream();
      setMeter({ level: 0, levels: [] });
      setElapsed(0);
      setStatus("idle");
      resolve?.(result);
    },
    [cleanupStream],
  );

  const start = useCallback(async (): Promise<boolean> => {
    if (status === "recording" || status === "requesting") return false;
    if (!supportsRecording) {
      setError({
        code: "unsupported",
        title: "Recording unavailable",
        message: "This browser can't record audio (MediaRecorder is unavailable).",
        hint: "Use Chrome, Edge or Safari — or type your message instead.",
      });
      setStatus("error");
      return false;
    }
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setError({
        code: "insecure",
        title: "Secure connection required",
        message: "Microphone access needs HTTPS (or localhost).",
        hint: "Open PaisaBol over HTTPS to use voice input.",
      });
      setStatus("error");
      return false;
    }

    setError(null);
    setStatus("requesting");
    chunksRef.current = [];
    cancelledRef.current = false;
    transcriptRef.current = { final: "", interim: "" };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;
      const type = pickMimeType();
      setMimeType(type);
      const recorder = type ? new MediaRecorder(stream, { mimeType: type }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const duration = (Date.now() - startedAtRef.current) / 1000;
        if (cancelledRef.current) {
          finish(null);
          return;
        }
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 1200) {
          setError({
            code: "empty",
            title: "Recording too short",
            message: "We barely captured any audio. Please hold the mic a little longer.",
          });
          setStatus("error");
          resolveRef.current?.(null);
          resolveRef.current = null;
          cleanupStream();
          setMeter({ level: 0, levels: [] });
          setElapsed(0);
          return;
        }
        finish({
          blob,
          mime: recorder.mimeType || "audio/webm",
          duration,
          transcript: `${transcriptRef.current.final}${transcriptRef.current.interim}`.trim(),
        });
      };
      recorder.start(250);
      startedAtRef.current = Date.now();
      startMeter(stream);
      startTranscription();
      setStatus("recording");
      timerRef.current = window.setInterval(() => {
        setElapsed((Date.now() - startedAtRef.current) / 1000);
      }, 100);
      return true;
    } catch (caught) {
      const described = describeError(caught);
      setError(described);
      setStatus("error");
      cleanupStream();
      return false;
    }
  }, [cleanupStream, finish, startMeter, startTranscription, status, supportsRecording]);

  const stop = useCallback((): Promise<RecordingResult | null> => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return Promise.resolve(null);
    setStatus("processing");
    recognitionRef.current?.stop();
    return new Promise<RecordingResult | null>((resolve) => {
      resolveRef.current = resolve;
      try {
        recorder.stop();
      } catch {
        resolve(null);
      }
    });
  }, []);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    try {
      recognitionRef.current?.abort();
      recorderRef.current?.stop();
    } catch {
      cleanupStream();
      setStatus("idle");
    }
    transcriptRef.current = { final: "", interim: "" };
  }, [cleanupStream]);

  const clearError = useCallback(() => {
    setError(null);
    setStatus("idle");
  }, []);

  return {
    status,
    isRecording: status === "recording",
    isRequesting: status === "requesting",
    isProcessing: status === "processing",
    elapsed,
    level: meter.level,
    levels: meter.levels,
    error,
    mimeType,
    transcript: transcriptRef.current,
    supportsRecording,
    supportsLocalTranscription,
    start,
    stop,
    cancel,
    clearError,
  };
}
