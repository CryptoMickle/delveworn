import { renderJourneyCue, type JourneySoundCue } from "./sound-palette";
import { scoreUrl, type RoomScore } from "./room-score";
export type { JourneySoundCue } from "./sound-palette";

/** Separate from journey saves and Tilly's voice preferences. */
export const JOURNEY_SOUND_STORAGE_KEY = "delveworn_journey_sound_v1";
export type JourneySoundSnapshot = Readonly<{
  muted: boolean;
  effectsLevel: number;
  musicLevel: number;
  available: boolean;
  unlocked: boolean;
  paused: boolean;
}>;
export const INITIAL_JOURNEY_SOUND_SNAPSHOT: JourneySoundSnapshot = Object.freeze({
  muted: false, effectsLevel: .65, musicLevel: .35, available: true, unlocked: false, paused: true,
});
export type JourneySoundEnvironment = {
  createContext: () => AudioContext | null;
  loadScore: (context: AudioContext, score: RoomScore, signal: AbortSignal) => Promise<AudioBuffer>;
  isForeground: () => boolean;
  readPreference?: () => string | null;
  writePreference?: (value: string) => void;
  subscribeVisibility?: (listener: () => void) => () => void;
};
export type JourneySoundMix = {
  voiceActive: boolean;
  microphoneBusy: boolean;
  /** An open handsfree session suppresses music so the microphone can hear the player. */
  voiceListening?: boolean;
  conversationActive?: boolean;
};
const CROSSFADE_SECONDS = .45;
type MusicSource = { source: AudioBufferSourceNode; fade: GainNode; score: RoomScore; started: number; offset: number };
type TrackedSource = { source: AudioBufferSourceNode; nodes: AudioNode[] };

export function createJourneySoundEnvironment(): JourneySoundEnvironment {
  return {
    createContext: () => {
      if (typeof window === "undefined") return null;
      const Context = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      return Context ? new Context() : null;
    },
    loadScore: async (context, score, signal) => {
      const response = await fetch(scoreUrl(score), { signal });
      if (!response.ok) throw new Error("Music could not load");
      return context.decodeAudioData(await response.arrayBuffer());
    },
    isForeground: () => typeof document !== "undefined" && document.visibilityState !== "hidden",
    readPreference: () => typeof window === "undefined" ? null : window.localStorage.getItem(JOURNEY_SOUND_STORAGE_KEY),
    writePreference: value => { if (typeof window !== "undefined") window.localStorage.setItem(JOURNEY_SOUND_STORAGE_KEY, value); },
    subscribeVisibility: listener => {
      if (typeof document === "undefined") return () => {};
      document.addEventListener("visibilitychange", listener);
      window.addEventListener("pagehide", listener);
      return () => { document.removeEventListener("visibilitychange", listener); window.removeEventListener("pagehide", listener); };
    },
  };
}

/** Presentation only. Cues are consumed immediately, never queued for unlock or
 * resume. Root owns the event-to-cue decision; this class never reads game state. */
export class JourneySoundController {
  private snapshot: JourneySoundSnapshot = INITIAL_JOURNEY_SOUND_SNAPSHOT;
  private readonly listeners = new Set<() => void>();
  private readonly seen = new Set<string>();
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly effects = new Set<TrackedSource>();
  private context: AudioContext | null = null;
  private effectsBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private output: DynamicsCompressorNode | null = null;
  private desiredScore: RoomScore | null = null;
  private music: MusicSource | null = null;
  private fadingMusic: MusicSource | null = null;
  private pendingScore: { score: RoomScore; request: AbortController } | null = null;
  private readonly scores = new Map<RoomScore, AudioBuffer>();
  private retryMusicAfter = 0;
  private resumeMusicAt = 0;
  private mix: JourneySoundMix = { voiceActive: false, microphoneBusy: false, voiceListening: false };
  private activation = 0;
  private sequence = 0;
  private outputTailUntil = 0;
  private destroyed = false;
  private unsubscribeVisibility: (() => void) | undefined;

  constructor(private readonly environment: JourneySoundEnvironment = createJourneySoundEnvironment()) {
    try {
      const stored: unknown = JSON.parse(environment.readPreference?.() ?? "null");
      if (stored && typeof stored === "object") {
        const values = stored as Record<string, unknown>;
        this.snapshot = {
          ...this.snapshot,
          muted: typeof values.muted === "boolean" ? values.muted : this.snapshot.muted,
          effectsLevel: level(values.effectsLevel, this.snapshot.effectsLevel),
          musicLevel: level(values.musicLevel ?? values.ambienceLevel, this.snapshot.musicLevel),
        };
      }
    } catch { /* Private browsing and damaged preferences must not break play. */ }
    this.unsubscribeVisibility = environment.subscribeVisibility?.(() => this.pause());
  }

  getSnapshot = (): JourneySoundSnapshot => this.snapshot;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private update(next: Partial<JourneySoundSnapshot>) {
    if (Object.entries(next).every(([key, value]) => this.snapshot[key as keyof JourneySoundSnapshot] === value)) return;
    this.snapshot = { ...this.snapshot, ...next };
    this.listeners.forEach(listener => listener());
  }
  private persist() {
    const { muted, effectsLevel, musicLevel } = this.snapshot;
    try { this.environment.writePreference?.(JSON.stringify({ muted, effectsLevel, musicLevel })); } catch { /* Audio remains usable without storage. */ }
  }
  private ensureContext(): AudioContext | null {
    if (this.context) return this.context;
    let context: AudioContext | null = null;
    try {
      context = this.environment.createContext();
      if (!context) { this.update({ available: false }); return null; }
      this.context = context;
      this.effectsBus = context.createGain(); this.musicBus = context.createGain();
      this.output = context.createDynamicsCompressor();
      this.output.threshold.value = -8; this.output.knee.value = 6; this.output.ratio.value = 8;
      this.output.attack.value = .003; this.output.release.value = .12;
      this.effectsBus.connect(this.output); this.musicBus.connect(this.output); this.output.connect(context.destination);
      context.onstatechange = () => {
        if (!this.context || this.destroyed) return;
        if (this.context.state !== "running") {
          this.activation++; this.stopAll(); this.update({ paused: true });
          if (this.context.state === "closed") this.update({ available: false });
        } else if (this.snapshot.paused || !this.environment.isForeground()) this.pause();
      };
      this.applyMix(true);
      return context;
    } catch {
      this.update({ available: false, paused: true });
      if (context) { try { void context.close().catch(() => {}); } catch {} }
      this.context = null;
      return null;
    }
  }

  /** Call directly inside a user gesture. No playback method unlocks audio. */
  async activate(): Promise<boolean> {
    if (this.destroyed || !this.environment.isForeground()) return false;
    // Pointer/key capture may call this for every gesture. An already running
    // controller must not cancel fades, restart music or replay old cues.
    if (this.context?.state === "running" && this.snapshot.unlocked && !this.snapshot.paused) {
      if (this.retryMusicAfter && Date.now() >= this.retryMusicAfter) this.syncMusic();
      return true;
    }
    const context = this.ensureContext();
    if (!context || context.state === "closed") return false;
    const token = ++this.activation;
    this.update({ paused: false });
    try {
      if (context.state !== "running") await context.resume();
      if (this.destroyed || token !== this.activation || !this.environment.isForeground()) {
        if (this.snapshot.paused && context.state === "running") { try { await context.suspend(); } catch {} }
        return false;
      }
      if (context.state !== "running") { this.update({ paused: true }); return false; }
      this.update({ unlocked: true, paused: false });
      this.applyMix(true); this.syncMusic();
      return true;
    } catch { if (token === this.activation) { this.stopAll(); this.update({ paused: true }); } return false; }
  }

  setMuted(muted: boolean) {
    if (this.destroyed || muted === this.snapshot.muted) return;
    this.update({ muted }); this.persist();
    if (muted) this.stopAll();
    this.applyMix(muted); this.syncMusic();
  }
  setEffectsLevel(value: number) {
    if (this.destroyed) return;
    this.update({ effectsLevel: level(value, this.snapshot.effectsLevel) }); this.persist();
    if (!this.snapshot.effectsLevel) this.stopEffects();
    this.applyMix(!this.snapshot.effectsLevel);
  }
  setMusicLevel(value: number) {
    if (this.destroyed) return;
    this.update({ musicLevel: level(value, this.snapshot.musicLevel) }); this.persist();
    this.applyMix(!this.snapshot.musicLevel); this.syncMusic();
  }
  setMix(mix: JourneySoundMix) {
    if (this.destroyed) return;
    this.mix = { ...mix, voiceListening: mix.voiceListening ?? false };
    if (mix.microphoneBusy) this.stopAll();
    this.applyMix(mix.microphoneBusy); this.syncMusic();
  }
  private applyMix(immediate = false) {
    const context = this.context;
    if (!context || !this.effectsBus || !this.musicBus) return;
    const silent = this.snapshot.muted || this.mix.microphoneBusy || this.snapshot.paused;
    const effects = silent ? 0 : this.snapshot.effectsLevel * .5 * (this.mix.voiceActive ? .24 : 1);
    const musicMultiplier = this.mix.voiceActive ? .18 : this.mix.conversationActive ? .58 : 1;
    const music = silent || this.mix.voiceListening ? 0 : this.snapshot.musicLevel * musicMultiplier;
    for (const [bus, value] of [[this.effectsBus, effects], [this.musicBus, music]] as const) {
      bus.gain.cancelScheduledValues(context.currentTime);
      if (immediate) bus.gain.setValueAtTime(value, context.currentTime);
      else { bus.gain.setValueAtTime(bus.gain.value, context.currentTime); bus.gain.linearRampToValueAtTime(value, context.currentTime + .035); }
    }
  }
  private canPlay() {
    return !this.destroyed && this.snapshot.available && this.snapshot.unlocked && !this.snapshot.paused
      && !this.snapshot.muted && !this.mix.microphoneBusy && this.environment.isForeground() && this.context?.state === "running";
  }
  private buffer(key: string, render: () => Float32Array) {
    const cached = this.buffers.get(key);
    if (cached) return cached;
    const context = this.context!;
    const pcm = render();
    const buffer = context.createBuffer(1, pcm.length, context.sampleRate);
    buffer.getChannelData(0).set(pcm); this.buffers.set(key, buffer);
    return buffer;
  }

  /** id is consumed even when muted or listening; suppressed events never catch up. */
  play(cue: JourneySoundCue, pan = 0, id?: string): boolean {
    if (this.destroyed) return false;
    if (id) {
      if (this.seen.has(id)) return false;
      this.seen.add(id);
      if (this.seen.size > 512) this.seen.delete(this.seen.values().next().value!);
    }
    // Repeated footfalls plus their output tail can otherwise hold the detector
    // for the whole walk, preventing a spoken Stop. Other action cues remain.
    if (cue === "stone-step" && this.mix.voiceListening) return false;
    if (!this.canPlay() || !this.snapshot.effectsLevel || !this.context || !this.effectsBus) return false;
    const context = this.context;
    let tracked: TrackedSource | null = null;
    try {
      while (this.effects.size >= 6) this.release(this.effects.values().next().value!);
      const variant = this.sequence++ % 4;
      const buffer = this.buffer(`${cue}:${variant}`, () => renderJourneyCue(cue, context.sampleRate, variant));
      const source = context.createBufferSource();
      tracked = { source, nodes: [] }; this.effects.add(tracked);
      source.buffer = buffer;
      if (typeof context.createStereoPanner === "function") {
        const panner = context.createStereoPanner(); panner.pan.value = Math.max(-.8, Math.min(.8, Number.isFinite(pan) ? pan : 0));
        tracked.nodes.push(panner); source.connect(panner); panner.connect(this.effectsBus);
      } else source.connect(this.effectsBus);
      const current = tracked;
      source.onended = () => { this.outputTailUntil = context.currentTime + .15; this.release(current, false); };
      source.start(context.currentTime); source.stop(context.currentTime + buffer.duration);
      return true;
    } catch {
      if (tracked) this.release(tracked);
      this.pause(); this.update({ available: false });
      return false;
    }
  }

  /** Synchronous guard for the PCM detector. Music is deliberately excluded.
   * While true, handsfree may briefly hold input to avoid hearing its own cue. */
  isOutputActive = (): boolean => !!this.context && this.context.state === "running"
    && (this.effects.size > 0 || this.context.currentTime < this.outputTailUntil);

  setScore(score: RoomScore | null) {
    if (this.destroyed || this.desiredScore === score) return;
    this.desiredScore = score;
    this.resumeMusicAt = 0;
    this.retryMusicAfter = 0;
    this.syncMusic();
  }

  private syncMusic() {
    const score = this.desiredScore, context = this.context;
    if (!score || !context || !this.canPlay() || this.mix.voiceListening || this.snapshot.musicLevel === 0) {
      this.stopMusic();
      return;
    }
    if (this.pendingScore && this.pendingScore.score !== score) {
      this.pendingScore.request.abort();
      this.pendingScore = null;
    }
    if (this.music?.score === score || this.pendingScore || Date.now() < this.retryMusicAfter) return;
    this.retryMusicAfter = 0;
    const cached = this.scores.get(score);
    if (cached) {
      this.startMusic(context, score, cached);
      return;
    }
    const request = new AbortController();
    this.pendingScore = { score, request };
    void this.environment.loadScore(context, score, request.signal).then(buffer => {
      if (this.pendingScore?.request !== request) return;
      this.pendingScore = null;
      // Keep only the two latest tracks decoded, including on long mobile runs.
      if (this.scores.size >= 2) this.scores.delete(this.scores.keys().next().value!);
      this.scores.set(score, buffer);
      this.startMusic(context, score, buffer);
    }).catch(() => {
      if (this.pendingScore?.request !== request) return;
      this.pendingScore = null;
      this.retryMusicAfter = Date.now() + 3000;
    });
  }

  private startMusic(context: AudioContext, score: RoomScore, buffer: AudioBuffer) {
    const now = context.currentTime;
    let incoming: MusicSource | null = null;
    try {
      const source = context.createBufferSource(), fade = context.createGain();
      const offset = this.resumeMusicAt % buffer.duration;
      incoming = { source, fade, score, started: now, offset };
      source.buffer = buffer;
      source.loop = true;
      fade.gain.setValueAtTime(0, now);
      fade.gain.linearRampToValueAtTime(1, now + CROSSFADE_SECONDS);
      source.connect(fade); fade.connect(this.musicBus!);
      source.start(now, offset);
    } catch {
      this.releaseMusic(incoming);
      this.retryMusicAfter = Date.now() + 3000;
      return;
    }
    this.releaseMusic(this.fadingMusic);
    const outgoing = this.music;
    this.music = incoming;
    this.fadingMusic = outgoing;
    if (!outgoing) return;
    outgoing.fade.gain.cancelScheduledValues(now);
    const audible = Math.min(1, Math.max(0, (now - outgoing.started) / CROSSFADE_SECONDS));
    outgoing.fade.gain.setValueAtTime(audible, now);
    outgoing.fade.gain.linearRampToValueAtTime(0, now + CROSSFADE_SECONDS);
    outgoing.source.onended = () => {
      this.releaseMusic(outgoing, false);
      if (this.fadingMusic === outgoing) this.fadingMusic = null;
    };
    outgoing.source.stop(now + CROSSFADE_SECONDS);
  }
  private release(tracked: TrackedSource, stop = true) {
    tracked.source.onended = null;
    if (stop) { try { tracked.source.stop(); } catch { /* Already ended or disconnected. */ } }
    try { tracked.source.disconnect(); } catch {}
    for (const node of tracked.nodes) { try { node.disconnect(); } catch {} }
    this.effects.delete(tracked);
  }
  stopEffects() {
    if (this.effects.size && this.context) this.outputTailUntil = this.context.currentTime + .15;
    for (const tracked of this.effects) this.release(tracked);
  }
  private releaseMusic(track: MusicSource | null, stop = true) {
    if (!track) return;
    track.source.onended = null;
    if (stop) { try { track.source.stop(); } catch {} }
    track.source.disconnect(); track.fade.disconnect();
  }
  private stopMusic() {
    this.pendingScore?.request.abort();
    this.pendingScore = null;
    if (this.music && this.context && this.music.score === this.desiredScore) {
      this.resumeMusicAt = this.music.offset + Math.max(0, this.context.currentTime - this.music.started);
    }
    this.releaseMusic(this.music);
    this.releaseMusic(this.fadingMusic);
    this.music = null; this.fadingMusic = null;
  }
  private stopAll() { this.stopEffects(); this.stopMusic(); }
  pause() {
    if (this.destroyed) return;
    this.activation++; this.update({ paused: true }); this.stopAll(); this.applyMix(true);
    if (this.context?.state === "running") { try { void this.context.suspend().catch(() => {}); } catch {} }
  }
  destroy() {
    if (this.destroyed) return;
    this.pause(); this.destroyed = true; this.unsubscribeVisibility?.(); this.unsubscribeVisibility = undefined;
    if (this.context) {
      this.context.onstatechange = null;
      try { void this.context.close().catch(() => {}); } catch {}
    }
    this.effectsBus?.disconnect(); this.musicBus?.disconnect(); this.output?.disconnect();
    this.context = null; this.buffers.clear(); this.scores.clear(); this.seen.clear(); this.listeners.clear();
  }
}

function level(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
}
