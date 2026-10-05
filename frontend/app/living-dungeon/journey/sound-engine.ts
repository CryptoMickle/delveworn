import { renderJourneyAmbience, renderJourneyCue, type JourneyAmbience, type JourneySoundCue } from "./sound-palette";
export type { JourneyAmbience, JourneySoundCue } from "./sound-palette";

/** Separate from journey saves and Tilly's voice preferences. */
export const JOURNEY_SOUND_STORAGE_KEY = "delveworn_journey_sound_v1";
export type JourneySoundSnapshot = Readonly<{
  muted: boolean;
  effectsLevel: number;
  ambienceLevel: number;
  available: boolean;
  unlocked: boolean;
  paused: boolean;
}>;
export const INITIAL_JOURNEY_SOUND_SNAPSHOT: JourneySoundSnapshot = Object.freeze({
  muted: false, effectsLevel: .65, ambienceLevel: .24, available: true, unlocked: false, paused: true,
});
export type JourneySoundEnvironment = {
  createContext: () => AudioContext | null;
  isForeground: () => boolean;
  readPreference?: () => string | null;
  writePreference?: (value: string) => void;
  subscribeVisibility?: (listener: () => void) => () => void;
};
export type JourneySoundMix = {
  voiceActive: boolean;
  microphoneBusy: boolean;
  /** An open handsfree session suppresses ambience, not individual effects. */
  voiceListening?: boolean;
};
type TrackedSource = { source: AudioBufferSourceNode; nodes: AudioNode[] };

export function createJourneySoundEnvironment(): JourneySoundEnvironment {
  return {
    createContext: () => {
      if (typeof window === "undefined") return null;
      const Context = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      return Context ? new Context() : null;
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
  private ambienceBus: GainNode | null = null;
  private output: DynamicsCompressorNode | null = null;
  private ambience: TrackedSource | null = null;
  private ambienceKind: JourneyAmbience | null = null;
  private playingAmbience: JourneyAmbience | null = null;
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
          ambienceLevel: level(values.ambienceLevel, this.snapshot.ambienceLevel),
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
    const { muted, effectsLevel, ambienceLevel } = this.snapshot;
    try { this.environment.writePreference?.(JSON.stringify({ muted, effectsLevel, ambienceLevel })); } catch { /* Audio remains usable without storage. */ }
  }
  private ensureContext(): AudioContext | null {
    if (this.context) return this.context;
    let context: AudioContext | null = null;
    try {
      context = this.environment.createContext();
      if (!context) { this.update({ available: false }); return null; }
      this.context = context;
      this.effectsBus = context.createGain(); this.ambienceBus = context.createGain();
      this.output = context.createDynamicsCompressor();
      this.output.threshold.value = -8; this.output.knee.value = 6; this.output.ratio.value = 8;
      this.output.attack.value = .003; this.output.release.value = .12;
      this.effectsBus.connect(this.output); this.ambienceBus.connect(this.output); this.output.connect(context.destination);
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
    // controller must not cancel fades, restart ambience or replay old cues.
    if (this.context?.state === "running" && this.snapshot.unlocked && !this.snapshot.paused) return true;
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
      this.applyMix(true); this.syncAmbience();
      return true;
    } catch { if (token === this.activation) { this.stopAll(); this.update({ paused: true }); } return false; }
  }

  setMuted(muted: boolean) {
    if (this.destroyed || muted === this.snapshot.muted) return;
    this.update({ muted }); this.persist();
    if (muted) this.stopAll();
    this.applyMix(muted); this.syncAmbience();
  }
  setEffectsLevel(value: number) {
    if (this.destroyed) return;
    this.update({ effectsLevel: level(value, this.snapshot.effectsLevel) }); this.persist();
    if (!this.snapshot.effectsLevel) this.stopEffects();
    this.applyMix(!this.snapshot.effectsLevel);
  }
  setAmbienceLevel(value: number) {
    if (this.destroyed) return;
    this.update({ ambienceLevel: level(value, this.snapshot.ambienceLevel) }); this.persist();
    this.applyMix(!this.snapshot.ambienceLevel); this.syncAmbience();
  }
  setMix(mix: JourneySoundMix) {
    if (this.destroyed) return;
    this.mix = { ...mix, voiceListening: mix.voiceListening ?? false };
    if (mix.microphoneBusy) this.stopAll();
    this.applyMix(mix.microphoneBusy); this.syncAmbience();
  }
  private applyMix(immediate = false) {
    const context = this.context;
    if (!context || !this.effectsBus || !this.ambienceBus) return;
    const silent = this.snapshot.muted || this.mix.microphoneBusy || this.snapshot.paused;
    const effects = silent ? 0 : this.snapshot.effectsLevel * .5 * (this.mix.voiceActive ? .24 : 1);
    const ambience = silent || this.mix.voiceListening ? 0 : this.snapshot.ambienceLevel * (this.mix.voiceActive ? .18 : 1);
    for (const [bus, value] of [[this.effectsBus, effects], [this.ambienceBus, ambience]] as const) {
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

  /** Synchronous guard for the PCM detector. Ambience is deliberately excluded.
   * While true, handsfree may briefly hold input to avoid hearing its own cue. */
  isOutputActive = (): boolean => !!this.context && this.context.state === "running"
    && (this.effects.size > 0 || this.context.currentTime < this.outputTailUntil);

  setAmbience(kind: JourneyAmbience | null, active = true) {
    if (this.destroyed) return;
    this.ambienceKind = active ? kind : null; this.syncAmbience();
  }
  private syncAmbience() {
    const kind = this.ambienceKind;
    const shouldPlay = kind !== null && this.canPlay() && !this.mix.voiceListening && this.snapshot.ambienceLevel > 0;
    if (!shouldPlay || this.playingAmbience !== kind) this.stopAmbience();
    if (!shouldPlay || this.ambience || !this.context || !this.ambienceBus || !kind) return;
    const context = this.context;
    try {
      const buffer = this.buffer(`ambience:${kind}`, () => renderJourneyAmbience(kind, context.sampleRate));
      const source = context.createBufferSource(), fade = context.createGain();
      this.ambience = { source, nodes: [fade] };
      fade.gain.setValueAtTime(0, context.currentTime);
      fade.gain.linearRampToValueAtTime(1, context.currentTime + .15);
      source.buffer = buffer; source.loop = true; source.connect(fade); fade.connect(this.ambienceBus);
      source.start(context.currentTime); this.playingAmbience = kind;
    } catch { this.stopAmbience(); this.pause(); this.update({ available: false }); }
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
  private stopAmbience() {
    if (this.ambience) this.release(this.ambience);
    this.ambience = null; this.playingAmbience = null;
  }
  private stopAll() { this.stopEffects(); this.stopAmbience(); }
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
    this.effectsBus?.disconnect(); this.ambienceBus?.disconnect(); this.output?.disconnect();
    this.context = null; this.buffers.clear(); this.seen.clear(); this.listeners.clear();
  }
}

function level(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
}
