import type { AssistantResponse } from "@/types";

/**
 * Resolves the audio payload for an AI response.
 * The backend may deliver Bulbul v4 Pro output either as a URL (streamed file)
 * or as a base64 payload – both are supported without changing components.
 */
export function audioSrcFor(data: AssistantResponse | null | undefined): string | null {
  if (!data) return null;
  if (data.audio_url) return data.audio_url;
  if (data.audio_base64) {
    const mime = data.audio_mime ?? "audio/mpeg";
    const base64 = data.audio_base64.includes(",")
      ? data.audio_base64.slice(data.audio_base64.indexOf(",") + 1)
      : data.audio_base64;
    return `data:${mime};base64,${base64}`;
  }
  return null;
}
