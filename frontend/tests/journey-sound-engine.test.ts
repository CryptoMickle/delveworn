import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { JourneySoundController, JOURNEY_SOUND_STORAGE_KEY, type JourneySoundEnvironment } from "../app/living-dungeon/journey/sound-engine";
import { JOURNEY_SOUND_CUES, renderJourneyCue } from "../app/living-dungeon/journey/sound-palette";

class Parameter {
  value = 0;
  events: Array<[string, number, number]> = [];
  setValueAtTime(value: number, time: number) { this.value = value; this.events.push(["set", value, time]); return this; }
  linearRampToValueAtTime(value: number, time: number) { this.value = value; this.events.push(["ramp", value, time]); return this; }
  cancelScheduledValues() { return this; }
}
class Node {
  gain = new Parameter(); pan = new Parameter(); threshold = new Parameter(); knee = new Parameter();
  ratio = new Parameter(); attack = new Parameter(); release = new Parameter();
  connections: Node[] = [];
  disconnected = false;
  connect(node: Node) { this.connections.push(node); return node; }
  disconnect() { this.disconnected = true; this.connections = []; }
}
class Source extends Node {
  buffer: { duration: number } | null = null;
  loop = false;
  starts: number[] = [];
  offsets: number[] = [];
  stops: number[] = [];
  onended: (() => void) | null = null;
  start(when = 0, offset = 0) { this.starts.push(when); this.offsets.push(offset); }
  stop(when = 0) { this.stops.push(when); }
  finish() { this.onended?.(); }
}
class Context {
  sampleRate = 8000; currentTime = 3; state = "suspended";
  destination = new Node(); sources: Source[] = []; gains: Node[] = []; panners: Node[] = [];
  onstatechange: (() => void) | null = null;
  failResume = false; failSource = false; deferResume = false;
  resumePending: (() => void) | null = null;
  closes = 0;
  createGain() { const node = new Node(); this.gains.push(node); return node; }
  createDynamicsCompressor() { return new Node(); }
  createStereoPanner() { const node = new Node(); this.panners.push(node); return node; }
  createBuffer(_channels: number, frames: number, sampleRate: number) {
    const data = new Float32Array(frames);
    return { duration: frames / sampleRate, getChannelData: () => data };
  }
  createBufferSource() { if (this.failSource) throw Error("Device removed"); const source = new Source(); this.sources.push(source); return source; }
  resume() {
    if (this.failResume) return Promise.reject(Error("Gesture required"));
    if (this.deferResume) return new Promise<void>(resolve => { this.resumePending = () => { this.state = "running"; this.onstatechange?.(); resolve(); }; });
    this.state = "running"; this.onstatechange?.(); return Promise.resolve();
  }
  suspend() { this.state = "suspended"; this.onstatechange?.(); return Promise.resolve(); }
  close() { this.closes++; this.state = "closed"; return Promise.resolve(); }
  interrupt() { this.state = "interrupted"; this.onstatechange?.(); }
}
function fixture(overrides: Partial<JourneySoundEnvironment> = {}) {
  const context = new Context(), preferences: string[] = [];
  let foreground = true, creations = 0, removed = 0;
  let visibility: (() => void) | null = null;
  const controller = new JourneySoundController({
    loadScore: async () => ({ duration: 36 } as AudioBuffer),
    createContext: () => { creations++; return context as unknown as AudioContext; },
    isForeground: () => foreground,
    readPreference: () => null,
    writePreference: value => { preferences.push(value); },
    subscribeVisibility: callback => { visibility = callback; return () => { visibility = null; removed++; }; },
    ...overrides,
  });
  return { controller, context, preferences, creations: () => creations, removed: () => removed,
    visibility: (visible: boolean) => { foreground = visible; visibility?.(); },
  };
}
const hash = (data: Float32Array) => createHash("sha256").update(Buffer.from(data.buffer)).digest("hex");
const rms = (data: Float32Array) => Math.sqrt(data.reduce((sum, value) => sum + value * value, 0) / data.length);

test("audio needs an explicit gesture; locked and suppressed events are never replayed", async () => {
  const f = fixture();
  assert.equal(f.controller.play("bell", 0, "before-gesture"), false);
  f.controller.setScore("lantern");
  assert.equal(f.creations(), 0);
  assert.equal(await f.controller.activate(), true);
  assert.equal(f.context.sources.length, 1, "only current music begins at unlock");
  assert.equal(f.controller.play("bell", 0, "before-gesture"), false);
  assert.equal(f.controller.play("stone-step", 0, "fresh"), true);
  assert.equal(f.context.sources[1].starts[0], f.context.currentTime);
  assert.equal(f.context.sources[1].stops[0], f.context.currentTime + .28);
  assert.equal(f.controller.play("stone-step", 0, "fresh"), false);
  f.controller.destroy();
});

test("mute and independent effects/music preferences persist outside journey saves", async () => {
  const f = fixture({ readPreference: () => JSON.stringify({ muted: true, effectsLevel: .3, ambienceLevel: .12 }) });
  assert.equal(f.controller.getSnapshot().effectsLevel, .3);
  assert.equal(f.controller.getSnapshot().musicLevel, .12, "existing volume preference applies to music");
  await f.controller.activate();
  f.controller.setScore("hearth");
  assert.equal(f.controller.play("bell", 0, "muted"), false);
  f.controller.setMuted(false); await Promise.resolve();
  assert.equal(f.context.sources.length, 1);
  assert.equal(f.controller.play("bell", 0, "muted"), false);
  f.controller.setEffectsLevel(.9); f.controller.setMusicLevel(.07);
  assert.deepEqual(JSON.parse(f.preferences.at(-1)!), { muted: false, effectsLevel: .9, musicLevel: .07 });
  assert.equal(JOURNEY_SOUND_STORAGE_KEY, "delveworn_journey_sound_v1");
  f.controller.setMuted(true);
  assert.ok(f.context.sources.every(source => source.disconnected));
  assert.equal(f.context.gains[0].gain.value, 0);
  assert.equal(f.context.gains[1].gain.value, 0);
  f.controller.destroy();
});

test("repeated gesture activation preserves current sources, fades and microphone suppression", async () => {
  const f = fixture(); await f.controller.activate(); f.controller.setScore("hearth"); await Promise.resolve();
  f.controller.play("bell", 0, "gesture-bell");
  f.controller.setMix({ voiceActive: true, microphoneBusy: false });
  const count = f.context.sources.length, events = f.context.gains.slice(0, 2).map(bus => bus.gain.events.length);
  for (let i = 0; i < 5; i++) assert.equal(await f.controller.activate(), true);
  assert.equal(f.context.sources.length, count);
  assert.deepEqual(f.context.gains.slice(0, 2).map(bus => bus.gain.events.length), events, "ordinary gestures do not cancel active ducking ramps");
  assert.equal(f.controller.play("bell", 0, "gesture-bell"), false);
  f.controller.setMix({ voiceActive: false, microphoneBusy: true });
  await f.controller.activate();
  assert.equal(f.controller.play("stone-step"), false);
  assert.equal(f.context.sources.length, count);
  assert.ok(f.context.gains.slice(0, 2).every(bus => bus.gain.value === 0));
  f.controller.setMuted(true); await f.controller.activate();
  assert.equal(f.controller.getSnapshot().muted, true);
  f.controller.destroy();
});

test("invalid preferences and denied storage do not prevent playback", async () => {
  for (const value of ["{", "null", JSON.stringify({ muted: "yes", effectsLevel: -3, ambienceLevel: 4 })]) {
    const f = fixture({ readPreference: () => value, writePreference: () => { throw Error("Storage blocked"); } });
    assert.equal(f.controller.getSnapshot().muted, false);
    f.controller.setEffectsLevel(.6); f.controller.setEffectsLevel(Number.NaN);
    f.controller.setMusicLevel(.2);
    assert.equal(f.controller.getSnapshot().effectsLevel, .6);
    assert.equal(await f.controller.activate(), true);
    assert.equal(f.controller.play("handover"), true);
    f.controller.destroy();
  }
});

test("voice ducks output; actual microphone input kills current effects and music", async () => {
  const f = fixture(); await f.controller.activate(); f.controller.setScore("hearth"); await Promise.resolve();
  f.controller.play("bell", 0, "first");
  const normal = f.context.gains.map(bus => bus.gain.value);
  f.controller.setMix({ voiceActive: true, microphoneBusy: false });
  assert.ok(f.context.gains[0].gain.value < normal[0]);
  assert.ok(f.context.gains[1].gain.value < normal[1]);
  assert.equal(f.controller.play("key-lock"), true, "voice playback does not disable effects");
  f.controller.setMix({ voiceActive: true, microphoneBusy: true });
  assert.ok(f.context.sources.every(source => source.disconnected));
  assert.ok(f.context.gains.slice(0, 2).every(bus => bus.gain.value === 0));
  assert.equal(f.controller.play("chain-fall", 0, "during-input"), false);
  const before = f.context.sources.length;
  f.controller.setMix({ voiceActive: false, microphoneBusy: false });
  assert.equal(f.context.sources.length, before + 1, "only current music returns");
  assert.equal(f.controller.play("chain-fall", 0, "during-input"), false);
  assert.equal(f.context.gains[0].gain.value, normal[0]);
  f.controller.destroy();
});

test("open handsfree suppresses music while short effects remain available with a synchronous input guard", async () => {
  const f = fixture(); await f.controller.activate(); f.controller.setScore("river"); await Promise.resolve();
  assert.equal(f.controller.isOutputActive(), false, "room texture is not a short effect hold");
  f.controller.setMix({ voiceActive: false, microphoneBusy: false, voiceListening: true });
  assert.equal(f.context.sources[0].disconnected, true);
  assert.equal(f.context.gains[1].gain.value, 0);
  assert.equal(f.controller.play("stone-step", 0, "voice-walk-step"), false, "walking must remain immediately interruptible by speech");
  assert.equal(f.controller.play("key-lock"), true);
  assert.equal(f.controller.isOutputActive(), true);
  f.context.currentTime += .46; f.context.sources.at(-1)!.finish();
  assert.equal(f.controller.isOutputActive(), true, "retain a short output/reverb tail");
  f.context.currentTime += .151;
  assert.equal(f.controller.isOutputActive(), false);
  f.controller.setMix({ voiceActive: false, microphoneBusy: false, voiceListening: false });
  assert.equal(f.context.sources.at(-1)!.loop, true);
  assert.equal(f.controller.play("stone-step", 0, "voice-walk-step"), false, "suppressed walking never catches up when voice ends");
  assert.equal(f.controller.play("stone-step", 0, "new-step"), true);
  f.controller.destroy();
});

test("stop, pause and hide cancel scheduled ends and loops without catching up on return", async () => {
  const f = fixture(); await f.controller.activate(); f.controller.setScore("lantern"); await Promise.resolve();
  f.controller.play("bell", 0, "bell");
  const bell = f.context.sources.at(-1)!;
  f.controller.stopEffects();
  assert.equal(bell.stops.at(-1), 0, "stop overrides the scheduled end immediately");
  assert.equal(bell.disconnected, true);
  assert.equal(f.context.sources[0].disconnected, false, "Next may stop effects without discarding current music");
  f.controller.play("door-open", 0, "door");
  f.visibility(false);
  assert.ok(f.context.sources.every(source => source.disconnected));
  assert.equal(f.controller.getSnapshot().paused, true);
  assert.equal(f.controller.isOutputActive(), false);
  assert.equal(f.controller.play("splash", 0, "hidden"), false);
  f.visibility(true);
  assert.equal(f.controller.play("bell"), false, "visibility return is not a gesture");
  const count = f.context.sources.length;
  await f.controller.activate();
  assert.equal(f.context.sources.length, count + 1);
  assert.equal(f.controller.play("bell", 0, "bell"), false);
  assert.equal(f.controller.play("splash", 0, "hidden"), false);
  f.controller.destroy();
});

test("operating-system interruption clears sources and requires explicit reactivation", async () => {
  const f = fixture(); await f.controller.activate();
  f.controller.play("chain-fall"); f.controller.setScore("iron"); await Promise.resolve();
  f.context.interrupt();
  assert.ok(f.context.sources.every(source => source.disconnected));
  assert.equal(f.controller.getSnapshot().paused, true);
  assert.equal(f.controller.play("bell"), false);
  const count = f.context.sources.length;
  f.context.state = "running"; f.context.onstatechange?.();
  assert.equal(f.context.state, "suspended", "the OS cannot resume stale presentation audio");
  await f.controller.activate();
  assert.equal(f.context.sources.length, count + 1, "only the current score restarts");
  f.controller.destroy();
});

test("a pending resume cannot resurrect audio after pause or destroy", async () => {
  for (const destroy of [false, true]) {
    const f = fixture(); f.context.deferResume = true; f.controller.setScore("hearth");
    const pending = f.controller.activate();
    if (destroy) f.controller.destroy(); else f.controller.pause();
    f.context.resumePending!();
    assert.equal(await pending, false);
    assert.equal(f.context.sources.length, 0);
    assert.notEqual(f.context.state, "running");
    f.controller.destroy();
  }
});

test("unsupported audio, blocked resume and disappearing device fail without breaking input", async () => {
  const unsupported = fixture({ createContext: () => null });
  assert.equal(await unsupported.controller.activate(), false);
  assert.equal(unsupported.controller.getSnapshot().available, false);
  assert.equal(unsupported.controller.play("bell"), false);
  unsupported.controller.destroy();
  const f = fixture(); f.context.failResume = true;
  assert.equal(await f.controller.activate(), false);
  assert.equal(f.controller.getSnapshot().paused, true);
  f.context.failResume = false; assert.equal(await f.controller.activate(), true);
  f.context.failSource = true;
  assert.equal(f.controller.play("bell"), false);
  assert.equal(f.controller.getSnapshot().available, false);
  f.controller.destroy();
});

test("rooms sharing a score continue playing; a new score crossfades and zero volume stops both", async () => {
  const f = fixture(); await f.controller.activate();
  f.controller.setScore("lantern"); f.controller.setScore("lantern"); await Promise.resolve();
  assert.equal(f.context.sources.length, 1);
  f.context.currentTime += 2;
  f.controller.setScore("river"); await Promise.resolve();
  assert.equal(f.context.sources.length, 2);
  assert.equal(f.context.sources[0].stops.at(-1), f.context.currentTime + .45);
  assert.equal(f.context.sources[1].starts[0], f.context.currentTime);
  assert.equal(f.context.sources[1].loop, true);
  f.context.currentTime += 3;
  f.controller.setMusicLevel(0);
  assert.ok(f.context.sources.every(source => source.disconnected));
  f.controller.setMusicLevel(.2);
  assert.equal(f.context.sources.length, 3, "decoded score can resume from cache");
  assert.equal(f.context.sources[2].offsets[0], 3, "restores the phrase where it was muted");
  f.controller.setScore(null);
  assert.ok(f.context.sources.every(source => source.disconnected));
  f.controller.destroy();
});

test("a delayed or failed track load never starts in a different room or after leaving the page", async () => {
  const requests: Array<{ signal: AbortSignal; resolve: (buffer: AudioBuffer) => void; reject: (error: Error) => void }> = [];
  const f = fixture({ loadScore: (_context, _score, signal) => new Promise((resolve, reject) => requests.push({ signal, resolve, reject })) });
  f.controller.setScore("lantern"); await f.controller.activate();
  f.controller.setScore("river");
  assert.equal(requests[0].signal.aborted, true);
  requests[0].resolve({duration: 36} as AudioBuffer); await Promise.resolve();
  assert.equal(f.context.sources.length, 0);
  requests[1].reject(Error("Offline")); await Promise.resolve(); await Promise.resolve();
  assert.equal(f.controller.getSnapshot().available, true);
  assert.ok(f.controller.play("bell"));
  f.controller.setScore("iron");
  f.controller.pause();
  assert.equal(requests[2].signal.aborted, true);
  requests[2].resolve({duration: 36} as AudioBuffer); await Promise.resolve();
  assert.equal(f.context.sources.filter(source => source.loop).length, 0);
  await f.controller.activate(); f.controller.destroy();
  assert.equal(requests[3].signal.aborted, true);
  requests[3].resolve({duration: 36} as AudioBuffer); await Promise.resolve();
  assert.equal(f.context.sources.filter(source => source.loop).length, 0);
});

test("opening a conversation ducks only the music, without restarting its phrase", async () => {
  const f = fixture();
  f.controller.setScore("hearth"); await f.controller.activate();
  const [effects, music] = f.context.gains;
  const effectsLevel = effects.gain.value, normal = music.gain.value;
  f.controller.setMix({ voiceActive: false, microphoneBusy: false, conversationActive: true });
  assert.equal(effects.gain.value, effectsLevel);
  assert.ok(music.gain.value > 0 && music.gain.value < normal);
  f.controller.setMix({ voiceActive: false, microphoneBusy: false });
  assert.equal(music.gain.value, normal);
  assert.equal(f.context.sources.length, 1);
  f.controller.destroy();
});

test("overlapping effects have bounded voices, optional panning and complete destroy cleanup", async () => {
  const f = fixture(); await f.controller.activate();
  for (let i = 0; i < 9; i++) f.controller.play("stone-step", i % 2 ? 10 : Number.NaN, `step:${i}`);
  assert.equal(f.context.sources.filter(source => !source.disconnected).length, 6);
  assert.ok(f.context.panners.every(panner => panner.pan.value >= -.8 && panner.pan.value <= .8));
  f.controller.destroy(); f.controller.destroy();
  assert.ok(f.context.sources.every(source => source.disconnected));
  assert.ok(f.context.panners.every(panner => panner.disconnected));
  assert.equal(f.context.closes, 1); assert.equal(f.removed(), 1);
  assert.equal(await f.controller.activate(), false);
  assert.equal(f.controller.play("bell"), false);
  const mono = fixture();
  Object.assign(mono.context, { createStereoPanner: undefined });
  await mono.controller.activate();
  assert.equal(mono.controller.play("handover"), true);
  mono.controller.destroy();
});

test("foley is finite, bounded, distinct and deterministic without gameplay randomness", () => {
  const original = Math.random;
  try {
    Math.random = () => { throw Error("Presentation used shared randomness"); };
    const hashes = new Set<string>();
    for (const cue of JOURNEY_SOUND_CUES) {
      const data = renderJourneyCue(cue, 24000);
      assert.ok(data.length <= 24000 * 2);
      assert.ok(data.every(value => Number.isFinite(value) && Math.abs(value) <= .701));
      assert.ok(rms(data) > .005, `${cue} must contain audible material energy`);
      assert.equal(Math.abs(data[0]), 0); assert.equal(Math.abs(data.at(-1)!), 0);
      assert.equal(hash(data), hash(renderJourneyCue(cue, 24000)));
      hashes.add(hash(data));
    }
    assert.equal(hashes.size, JOURNEY_SOUND_CUES.length);
    assert.notEqual(hash(renderJourneyCue("stone-step", 24000, 0)), hash(renderJourneyCue("stone-step", 24000, 1)));
    const bell = renderJourneyCue("bell", 24000);
    assert.ok(bell.length / 24000 + .15 < 1, "bell plus known-output tail holds handsfree for under one second");
    assert.ok(rms(bell.slice(2400, 6000)) > rms(bell.slice(-6000)) * 4, "bell resonance decays instead of sustaining a note");
    assert.throws(() => renderJourneyCue("bell", 0), RangeError);
  } finally { Math.random = original; }
});
