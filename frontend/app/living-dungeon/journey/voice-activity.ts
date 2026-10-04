/** Local PCM segmentation only. It cannot establish who spoke or prove acoustic echo cancellation. */
export const VOICE_END_SILENCE_MS = 2400;
export const VOICE_MAX_UTTERANCE_MS = 55_000;
export type VoiceActivityEvent = { kind: "start" } | { kind: "utterance"; samples: Float32Array } | { kind: "too-long" } | { kind: "ignored" };
export class VoiceActivity {
  private preRoll: Float32Array[] = [];
  private preSamples = 0;
  private chunks: Float32Array[] = [];
  private total = 0;
  private voiceMs = 0;
  private silenceMs = 0;
  private onsetMs = 0;
  private noise = 0.002;
  private hearing = false;
  constructor(readonly sampleRate: number) {}
  reset() { this.preRoll = []; this.preSamples = 0; this.chunks = []; this.total = 0; this.voiceMs = 0; this.silenceMs = 0; this.onsetMs = 0; this.hearing = false; }
  push(samples: Float32Array, outputActive = false): VoiceActivityEvent[] {
    if (!samples.length) return [];
    const ms = samples.length / this.sampleRate * 1000;
    let energy = 0; for (const sample of samples) energy += sample * sample;
    const rms = Math.sqrt(energy / samples.length);
    const threshold = Math.max(outputActive ? 0.035 : 0.012, this.noise * (outputActive ? 5 : 3.5));
    const voiced = rms >= threshold;
    if (!voiced && !this.hearing && !outputActive) this.noise = Math.max(0.001, Math.min(0.02, this.noise * 0.97 + rms * 0.03));
    if (!this.hearing) {
      this.preRoll.push(samples.slice()); this.preSamples += samples.length;
      while (this.preRoll.length > 1 && this.preSamples - this.preRoll[0].length >= this.sampleRate * 0.32) this.preSamples -= this.preRoll.shift()!.length;
      this.onsetMs = voiced ? this.onsetMs + ms : 0;
      if (this.onsetMs < (outputActive ? 160 : 100)) return [];
      this.hearing = true; this.chunks = this.preRoll; this.total = this.preSamples; this.preRoll = []; this.preSamples = 0; this.voiceMs = this.onsetMs; this.silenceMs = 0;
      return [{ kind: "start" }];
    }
    this.chunks.push(samples.slice()); this.total += samples.length;
    if (voiced) { this.voiceMs += ms; this.silenceMs = 0; } else this.silenceMs += ms;
    if (this.total / this.sampleRate * 1000 >= VOICE_MAX_UTTERANCE_MS) { this.reset(); return [{ kind: "too-long" }]; }
    if (this.silenceMs < VOICE_END_SILENCE_MS) return [];
    const longEnough = this.voiceMs >= 180;
    // Leave 300ms of the last pause, rather than charging for the endpoint timeout.
    const length = Math.max(0, this.total - Math.floor((this.silenceMs - 300) / 1000 * this.sampleRate));
    const audio = new Float32Array(length); let offset = 0;
    for (const part of this.chunks) { const take = Math.min(part.length, length - offset); if (take <= 0) break; audio.set(part.subarray(0, take), offset); offset += take; }
    this.reset(); return longEnough ? [{ kind: "utterance", samples: audio }] : [{ kind: "ignored" }];
  }
}

/** 16kHz mono PCM WAV remains under the existing 2MB route limit for 55s. */
export function voiceWav(samples: Float32Array, sourceRate: number): Blob {
  const rate = Math.min(16_000, sourceRate), size = Math.floor(samples.length * rate / sourceRate);
  const buffer = new ArrayBuffer(44 + size * 2), view = new DataView(buffer);
  const write = (offset: number, text: string) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0, "RIFF"); view.setUint32(4, buffer.byteLength - 8, true); write(8, "WAVE"); write(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); write(36, "data"); view.setUint32(40, size * 2, true);
  for (let i = 0; i < size; i++) {
    const begin = Math.floor(i * sourceRate / rate), end = Math.max(begin + 1, Math.floor((i + 1) * sourceRate / rate));
    let value = 0; for (let j = begin; j < end && j < samples.length; j++) value += samples[j];
    value = Math.max(-1, Math.min(1, value / (end - begin))); view.setInt16(44 + i * 2, value < 0 ? value * 32768 : value * 32767, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

/** Additional guard for playback leak. Never use this as proof of acoustic isolation. */
export function resemblesVoiceEcho(transcript: string, output: string): boolean {
  const words = (value: string) => value.toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim().split(/\s+/).filter(Boolean);
  const heard = words(transcript), spoken = words(output);
  if (!heard.length || !spoken.length) return false;
  const joined = ` ${spoken.join(" ")} `;
  if (heard.length >= 3 && joined.includes(` ${heard.join(" ")} `)) return true;
  if (heard.length < 4) return heard.join(" ") === spoken.join(" ");
  const spokenSet = new Set(spoken); let shared = 0; for (const word of heard) if (spokenSet.has(word)) shared++;
  return shared / heard.length >= 0.8;
}
