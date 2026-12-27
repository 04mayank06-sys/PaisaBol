import type { Lang } from "@/types";

/**
 * DEMO-MODE ONLY.
 *
 * In live mode the backend streams the audio produced by Sarvam Bulbul v4 Pro.
 * When the backend / AI engine is unreachable we still need real, playable
 * audio so the playback UI can be developed and demonstrated, so we synthesise
 * a short "speech like" waveform locally (never a fake financial response).
 */

const SAMPLE_RATE = 16_000;
const MAX_SECONDS = 14;

function encodeWav(samples: Float32Array, sampleRate = SAMPLE_RATE): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i));
  };
  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: "audio/wav" });
}

function countSyllables(word: string): number {
  const clean = word.replace(/[^\p{L}\p{N}]/gu, "");
  if (!clean) return 1;
  const devanagari = clean.match(/[\u0900-\u097F]/g);
  if (devanagari && devanagari.length > 0) return Math.max(1, Math.min(6, devanagari.length));
  const vowels = clean.toLowerCase().match(/[aeiouy]+/g);
  return Math.max(1, Math.min(5, vowels ? vowels.length : 1));
}

export function synthesizeSpeech(
  text: string,
  lang: Lang = "hinglish",
): { url: string; duration: number } {
  const words = text
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 120);

  const basePitch = lang === "hi" ? 132 : lang === "hinglish" ? 122 : 112;
  const syllableLength = lang === "en" ? 0.15 : 0.17;

  type Cue = { start: number; length: number; pitch: number; emphasis: boolean };
  const cues: Cue[] = [];
  let cursor = 0.05;

  for (let w = 0; w < words.length; w += 1) {
    const word = words[w];
    const trailing = word.slice(-1);
    const syllables = countSyllables(word);
    for (let s = 0; s < syllables; s += 1) {
      const drift = 1 + (0.06 * Math.sin(cursor * 6.2)) + (s === 0 ? 0.05 : 0);
      const emphasis = /[0-9₹]|hazaar|hajar|thousand|lakh|रुपये|रुपए/.test(word) && s === 0;
      cues.push({
        start: cursor,
        length: syllableLength * (emphasis ? 1.25 : 1),
        pitch: basePitch * drift * (emphasis ? 1.1 : 1),
        emphasis,
      });
      cursor += cues[cues.length - 1].length;
    }
    cursor += 0.055;
    if (/[,.!?;:।]/.test(trailing)) cursor += 0.19;
    if (cursor > MAX_SECONDS - 0.4) break;
  }

  const total = Math.min(MAX_SECONDS, cursor + 0.25);
  const data = new Float32Array(Math.ceil(total * SAMPLE_RATE));
  let rng = 0.7;
  const noise = () => {
    // deterministic pseudo-noise keeps renders reproducible
    rng = (rng * 9301 + 0.49297) % 1;
    return rng * 2 - 1;
  };

  for (const cue of cues) {
    const start = Math.floor(cue.start * SAMPLE_RATE);
    const len = Math.floor(cue.length * SAMPLE_RATE);
    const release = Math.floor(len * 0.28);
    for (let i = 0; i < len; i += 1) {
      const idx = start + i;
      if (idx >= data.length) break;
      const t = i / SAMPLE_RATE;
      const p = cue.pitch * (1 + 0.03 * Math.sin(t * 31));
      let sample =
        Math.sin(2 * Math.PI * p * t) * 0.55 +
        Math.sin(2 * Math.PI * p * 2.02 * t) * 0.24 +
        Math.sin(2 * Math.PI * p * 3.01 * t) * 0.12 +
        Math.sin(2 * Math.PI * p * 4.5 * t) * 0.05;
      sample += noise() * (cue.emphasis ? 0.035 : 0.018);
      let env = 1;
      const attack = Math.min(len * 0.18, Math.floor(SAMPLE_RATE * 0.018));
      if (i < attack) env = i / attack;
      else if (i > len - release) env = Math.max(0, (len - i) / release);
      data[idx] += sample * env * 0.5;
    }
  }

  let peak = 0;
  for (let i = 0; i < data.length; i += 1) peak = Math.max(peak, Math.abs(data[i]));
  if (peak > 0) {
    const gain = 0.86 / peak;
    for (let i = 0; i < data.length; i += 1) data[i] *= gain;
  }

  const blob = encodeWav(data);
  return { url: URL.createObjectURL(blob), duration: total };
}
