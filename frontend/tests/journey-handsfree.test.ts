import test from "node:test";
import assert from "node:assert/strict";
import { parseVoiceCommand } from "../app/living-dungeon/journey/voice-commands";
import { VoiceActivity, voiceWav, resemblesVoiceEcho } from "../app/living-dungeon/journey/voice-activity";
import { HandsFreeSession, type HandsFreeSnapshot, type VoiceCapture, type VoiceCaptureFactory, type HandsFreeEndReason } from "../app/living-dungeon/journey/handsfree-session";
import { MicrophoneStartupError } from "../app/living-dungeon/journey/microphone-error";
const frames = (ms: number, volume = 0) => Array.from({ length: ms / 20 }, () => Float32Array.from({ length: 20 }, (_, i) => (i % 2 ? volume : -volume)));
const push = (activity: VoiceActivity, ms: number, volume = 0, output = false) => frames(ms, volume).flatMap(frame => activity.push(frame, output));
const settle = () => new Promise<void>(resolve => setTimeout(resolve, 0));

test("ordinary voice navigation is local; creative, compound and hypothetical requests keep the AI path", () => {
  for (const [text, kind] of [["Pause queue", "pause-queue"], ["Tilly, resume my queue", "resume-queue"], ["Clear queued actions", "clear-queue"], ["Show my queue", "show-queue"], ["Hey Tilly, stop there!", "stop"], ["Wait a second.", "stop"], ["Please show my satchel.", "inventory"], ["What am I carrying?", "inventory"], ["Show my promises", "journal"], ["Back to the room", "room"], ["Read the rest", "details"], ["Say that again", "repeat"], ["Try that again", "retry"], ["Zoom in", "zoom-in"], ["Zoom out", "zoom-out"], ["Show the whole room", "fit"], ["How do I play?", "intro"], ["Skip the introduction", "skip-intro"], ["Next page", "next"], ["Previous page", "back"], ["Pause the game", "end"]]) assert.equal(parseVoiceCommand(text)?.kind, kind, text);
  assert.deepEqual(parseVoiceCommand("Pan camera left"), { kind: "pan", direction: "left" });
  assert.deepEqual(parseVoiceCommand("Look at the lock"), { kind: "inspect", target: "lock" });
  assert.deepEqual(parseVoiceCommand("Walk over to Gary"), { kind: "walk", target: "gary" });
  assert.deepEqual(parseVoiceCommand("A little to the left"), { kind: "step", direction: "left", amount: 0.06 });
  for (const text of ["Could I take the key?", "What would happen if I attack?", "Go back to Kevin", "Walk to Gary and give him the bell", "Open the gate and go through", "Inspect the lock then pick it", "Offer Gary the bell if he lets Milo go", "No, give it to Milo", "Yes, do that", "Show Gary my sword", "I tell Gary to stop", "Pause queue and take the key", "Resume the queue if Gary agrees", "Clear the queue then give Milo the key"]) assert.equal(parseVoiceCommand(text), null, text);
});

test("silence/noise stays local; onset retains first sound; two-second thinking pause is not sent", () => {
  const activity = new VoiceActivity(1000); assert.deepEqual(push(activity, 60_000, 0.001), []);
  assert.deepEqual(push(activity, 400, 0.08), [{ kind: "start" }]); assert.deepEqual(push(activity, 2000), []); assert.deepEqual(push(activity, 500, 0.09), []);
  const finished = push(activity, 2400); assert.equal(finished.length, 1); assert.equal(finished[0].kind, "utterance");
  if (finished[0].kind !== "utterance") return;
  assert.ok(finished[0].samples.length < 4000); assert.ok(finished[0].samples.some(sample => sample > 0.075 && sample < 0.085)); assert.ok(finished[0].samples.some(sample => sample > 0.085));
  assert.deepEqual(push(activity, 60_000), []);
});

test("clicks are ignored; sustained barge-in is detected within 300ms; overlong speech is never partially executed", () => {
  const click = new VoiceActivity(1000); assert.deepEqual(push(click, 20, 0.9), []); assert.deepEqual(push(click, 3000), []);
  const output = new VoiceActivity(1000); assert.deepEqual(push(output, 140, 0.06, true), []); assert.deepEqual(push(output, 20, 0.06, true), [{ kind: "start" }]);
  const continuous = new VoiceActivity(1000), results = push(continuous, 55_000, 0.06); assert.equal(results.filter(e => e.kind === "too-long").length, 1); assert.equal(results.filter(e => e.kind === "utterance").length, 0);
});

test("WAV has the accepted route signature and stays within the existing upload cap", async () => {
  const wav = voiceWav(new Float32Array(48_000 * 55).fill(0.5), 48_000), bytes = await wav.arrayBuffer(), view = new DataView(bytes);
  assert.equal(wav.type, "audio/wav"); assert.equal(new TextDecoder().decode(bytes.slice(0, 4)), "RIFF"); assert.equal(new TextDecoder().decode(bytes.slice(8, 12)), "WAVE");
  assert.equal(view.getUint32(24, true), 16_000); assert.equal(view.getUint32(40, true), 55 * 16_000 * 2); assert.ok(bytes.byteLength < 2_000_000);
});

test("additional echo matching rejects partial/reordered playback leaks without swallowing a different correction", () => {
  const output = "You offered Gary the brass bell. Gary accepted the bargain and opened the gate.";
  assert.equal(resemblesVoiceEcho("Gary accepted the bargain and opened the gate", output), true);
  assert.equal(resemblesVoiceEcho("Gary opened the gate and accepted the bargain", output), true);
  assert.equal(resemblesVoiceEcho("No, give it to Milo instead", output), false); assert.equal(resemblesVoiceEcho("Stop there", output), false);
});

function harness(options: { echo?: boolean; fetcher?: typeof fetch; capture?: VoiceCaptureFactory } = {}) {
  const state = { receive: (_pcm: Float32Array) => { void _pcm; }, lost: () => {}, closed: 0, starts: 0, texts: [] as string[], ended: [] as HandsFreeEndReason[], snapshots: [] as HandsFreeSnapshot[], requests: [] as RequestInit[], output: { active: false, text: "" } as { active: boolean; text: string; hold?: boolean } };
  const capture: VoiceCaptureFactory = options.capture ?? (async (receive, lost) => { state.receive = receive; state.lost = lost; return { sampleRate: 1000, echoCancellation: options.echo !== false, close() { state.closed++; } }; });
  const fetcher = options.fetcher ?? (async (_url, init) => { state.requests.push(init!); return Response.json({ text: "Look at Gary" }); });
  const session = new HandsFreeSession({ onText(text) { state.texts.push(text); }, onSpeechStart() { state.starts++; }, onEnd(reason) { state.ended.push(reason); }, onChange(snapshot) { state.snapshots.push(snapshot); }, output: () => state.output }, capture, fetcher);
  const feed = (ms: number, volume = 0) => frames(ms, volume).forEach(state.receive);
  const phrase = () => { feed(400, 0.08); feed(2400); };
  return { state, session, feed, phrase };
}

test("20 consecutive utterances keep one mic session; silence never uploads; hide closes and invalidates audio", async () => {
  const h = harness(); await h.session.start();
  try {
    assert.equal(h.state.snapshots.at(-1)?.status, "permission"); h.feed(60_000); assert.equal(h.state.requests.length, 0); assert.equal(h.state.snapshots.at(-1)?.status, "listening");
    for (let i = 0; i < 20; i++) { h.phrase(); await settle(); }
    assert.equal(h.state.requests.length, 20); assert.equal(h.state.texts.length, 20); assert.equal(h.state.closed, 0); assert.ok(h.state.requests.every(r => (r.body as Blob).type === "audio/wav"));
    h.session.stop("hidden"); h.phrase(); await settle(); assert.equal(h.state.requests.length, 20); assert.equal(h.state.closed, 1); assert.deepEqual(h.state.ended, ["hidden"]);
  } finally { h.session.stop(); }
});

test("speech onset aborts old STT before new words arrive; delayed text is rejected", async () => {
  const pending: { init: RequestInit; resolve: (response: Response) => void }[] = [];
  const h = harness({ fetcher: (_url, init) => new Promise(resolve => pending.push({ init: init!, resolve })) }); await h.session.start();
  try {
    h.phrase(); assert.equal(pending.length, 1); h.feed(200, 0.08); assert.equal(h.state.starts, 2); assert.equal(pending[0].init.signal?.aborted, true);
    pending[0].resolve(Response.json({ text: "Attack Gary" })); await settle(); assert.deepEqual(h.state.texts, []);
    h.feed(400, 0.08); h.feed(2400); pending[1].resolve(Response.json({ text: "No, give it to Milo" })); await settle(); assert.deepEqual(h.state.texts, ["No, give it to Milo"]);
  } finally { h.session.stop(); }
});

test("stop during pending permission closes late stream and never says Listening", async () => {
  let release!: (capture: VoiceCapture) => void, closed = 0;
  const h = harness({ capture: () => new Promise(resolve => { release = resolve; }) });
  const starting = h.session.start(); h.session.stop("hidden"); release({ sampleRate: 1000, echoCancellation: true, close() { closed++; } }); await starting;
  assert.equal(closed, 1); assert.equal(h.state.snapshots.some(s => s.status === "listening"), false);
});

test("without confirmed echo cancellation playback suppresses input and pauses; listening then resumes", async () => {
  const h = harness({ echo: false }); await h.session.start();
  try {
    h.state.output = { active: true, text: "Attack Gary" }; h.phrase(); await settle(); assert.equal(h.state.requests.length, 0); assert.equal(h.state.starts, 0); assert.equal(h.state.snapshots.at(-1)?.status, "paused");
    h.state.output.active = false; h.feed(500); assert.equal(h.state.snapshots.at(-1)?.status, "listening"); h.phrase(); await settle(); assert.equal(h.state.texts.length, 1);
  } finally { h.session.stop(); }
});

test("known effects hold confirmed-AEC input before VAD and discard the held PCM", async () => {
  const h = harness({ echo: true }); await h.session.start();
  try {
    h.state.output = { active: false, text: "", hold: true };
    h.feed(1200, .9); h.feed(2400); await settle();
    assert.equal(h.state.snapshots.at(-1)?.status, "paused");
    assert.equal(h.state.snapshots.at(-1)?.bargeIn, true, "AEC capability is preserved during the temporary hold");
    assert.equal(h.state.requests.length, 0); assert.equal(h.state.starts, 0); assert.equal(h.state.closed, 0);
    h.state.output.hold = false;
    h.feed(80, .08); assert.equal(h.state.starts, 0, "held frames never seed the next onset");
    h.feed(320, .08); h.feed(2400); await settle();
    assert.equal(h.state.starts, 1); assert.equal(h.state.requests.length, 1);
    assert.deepEqual(h.state.texts, ["Look at Gary"]); assert.equal(h.state.closed, 0);
    const bytes = await (h.state.requests[0].body as Blob).arrayBuffer(), view = new DataView(bytes);
    let peak = 0;
    for (let offset = 44; offset < bytes.byteLength; offset += 2) peak = Math.max(peak, Math.abs(view.getInt16(offset, true) / 32768));
    assert.ok(peak < .081, "the loud effect was never included in the uploaded utterance");
  } finally { h.session.stop(); }
});

test("known output interrupts an unfinished VAD segment without uploading a command fragment", async () => {
  const h = harness(); await h.session.start();
  try {
    h.feed(220, .08); assert.equal(h.state.starts, 1);
    h.state.output.hold = true; h.feed(400, .9);
    h.state.output.hold = false; h.feed(3000); await settle();
    assert.equal(h.state.requests.length, 0, "pre-effect speech cannot become a delayed partial command");
    assert.equal(h.state.snapshots.at(-1)?.status, "listening");
    h.phrase(); await settle();
    assert.equal(h.state.requests.length, 1); assert.equal(h.state.starts, 2); assert.equal(h.state.closed, 0);
  } finally { h.session.stop(); }
});

test("releasing the effect hold preserves Tilly's existing AEC barge-in path", async () => {
  const h = harness({ echo: true }); await h.session.start();
  try {
    h.state.output = { active: true, text: "Gary waits by the locked door", hold: true };
    h.phrase(); await settle(); assert.equal(h.state.starts, 0); assert.equal(h.state.requests.length, 0);
    h.state.output.hold = false;
    h.feed(140, .08); assert.equal(h.state.starts, 0);
    h.feed(20, .08); assert.equal(h.state.starts, 1, "voice can still be interrupted after the short effect");
    h.feed(240, .08); h.feed(2400); await settle();
    assert.equal(h.state.requests.length, 1); assert.deepEqual(h.state.texts, ["Look at Gary"]);
  } finally { h.session.stop(); }
});

test("playback leakage cannot become an action; a different interruption can", async () => {
  const replies = ["Gary accepted the bargain and opened the gate", "No, give it to Milo instead"];
  const h = harness({ fetcher: async () => Response.json({ text: replies.shift() }) }); await h.session.start();
  try {
    h.state.output = { active: true, text: "You offered Gary the bell. Gary accepted the bargain and opened the gate." };
    h.phrase(); await settle(); assert.deepEqual(h.state.texts, []); assert.equal(h.state.starts, 1);
    h.phrase(); await settle(); assert.deepEqual(h.state.texts, ["No, give it to Milo instead"]);
  } finally { h.session.stop(); }
});

test("rate limits close mic, keep one recording, never auto-retry or ignore retry delay", async () => {
  let requests = 0;
  const h = harness({ fetcher: async () => { requests++; return Response.json({ message: "Voice input needs a short pause.", retryAfterSeconds: 60 }, { status: 429 }); } }); await h.session.start();
  try {
    h.phrase(); await settle(); assert.equal(h.state.closed, 1); assert.equal(h.state.snapshots.at(-1)?.canRetry, true); assert.equal(h.state.snapshots.at(-1)?.retryIn, 60);
    h.session.retry(); h.phrase(); await settle(); assert.equal(requests, 1); assert.deepEqual(h.state.ended, ["error"]);
  } finally { h.session.stop(); }
});

test("explicit retry reuses recording once and never silently reopens microphone", async () => {
  const requests: Blob[] = []; let count = 0;
  const h = harness({ fetcher: async (_url, init) => { requests.push(init!.body as Blob); return ++count === 1 ? Response.json({ message: "Temporary failure" }, { status: 502 }) : Response.json({ text: "Repeat that" }); } }); await h.session.start();
  try {
    h.phrase(); await settle(); h.session.retry(); h.session.retry(); await settle(); assert.equal(requests.length, 2); assert.equal(requests[0], requests[1]); assert.equal(h.state.closed, 1); assert.deepEqual(h.state.texts, ["Repeat that"]); assert.equal(h.state.snapshots.at(-1)?.status, "off");
  } finally { h.session.stop(); }
});

test("lost microphone releases resources and rejects outstanding upload", async () => {
  let release!: (response: Response) => void; const h = harness({ fetcher: () => new Promise(resolve => { release = resolve; }) }); await h.session.start();
  h.phrase(); h.state.lost(); release(Response.json({ text: "Attack Gary" })); await settle(); assert.equal(h.state.closed, 1); assert.deepEqual(h.state.texts, []); assert.equal(h.state.snapshots.at(-1)?.status, "error"); h.session.stop();
});


test("interrupt discards pending transcription and partial speech while the same mic remains ready", async () => {
  const pending: { init: RequestInit; resolve: (response: Response) => void }[] = [];
  const h = harness({ fetcher: (_url, init) => new Promise(resolve => pending.push({ init: init!, resolve })) });
  await h.session.start();
  try {
    h.session.interrupt(); assert.equal(h.state.snapshots.at(-1)?.status, "permission");
    h.phrase(); h.session.interrupt();
    assert.equal(pending[0].init.signal?.aborted, true);
    pending[0].resolve(Response.json({ text: "Attack Gary" })); await settle();
    assert.deepEqual(h.state.texts, []); assert.equal(h.state.closed, 0);
    assert.equal(h.state.snapshots.at(-1)?.status, "listening");
    h.feed(400,.08); h.session.interrupt(); h.feed(2400); await settle();
    assert.equal(pending.length, 1);
    h.phrase(); pending[1].resolve(Response.json({ text: "Look at Gary" })); await settle();
    assert.deepEqual(h.state.texts, ["Look at Gary"]); assert.deepEqual(h.state.ended, []);
    h.session.stop(); h.session.interrupt(); h.phrase(); await settle();
    assert.equal(h.state.closed, 1); assert.equal(pending.length, 2);
    assert.equal(h.state.snapshots.at(-1)?.status, "off");
  } finally { h.session.stop(); }
});


test("interrupt rejects a delayed kept-recording retry without reopening the mic", async () => {
  let release!: (response: Response) => void, retrySignal: AbortSignal | null | undefined;
  let requests = 0;
  const h = harness({ fetcher: async (_url, init) => {
    if (++requests === 1) return Response.json({ message: "Temporary failure" }, { status: 502 });
    retrySignal = init?.signal;
    return new Promise<Response>(resolve => { release = resolve; });
  } });
  await h.session.start();
  try {
    h.phrase(); await settle(); assert.equal(h.state.closed, 1);
    h.session.retry(); assert.equal(h.session.interrupt(), false);
    assert.equal(retrySignal?.aborted, true);
    release(Response.json({ text: "Attack Gary" })); await settle();
    assert.deepEqual(h.state.texts, []); assert.equal(h.state.closed, 1);
    assert.equal(h.state.snapshots.at(-1)?.status, "off");
    assert.deepEqual(h.state.ended, ["error", "user"]);
    h.phrase(); h.session.retry(); await settle(); assert.equal(requests, 2);
  } finally { h.session.stop(); }
});


test("no_speech keeps the same capture ready and sends nothing until the next utterance", async () => {
  let requests = 0;
  const h = harness({ fetcher: async () => ++requests === 1
    ? Response.json({code:"no_speech",message:"No words were recognised."},{status:422})
    : Response.json({text:"Look at Gary"}) });
  await h.session.start();
  try {
    h.phrase(); await settle();
    assert.equal(h.state.closed, 0); assert.deepEqual(h.state.texts, []);
    assert.equal(h.state.snapshots.at(-1)?.status, "listening");
    assert.equal(h.state.snapshots.at(-1)?.canRetry, false);
    h.feed(60_000); await settle(); assert.equal(requests, 1);
    h.phrase(); await settle();
    assert.equal(requests, 2); assert.deepEqual(h.state.texts, ["Look at Gary"]);
    assert.equal(h.state.snapshots.at(-1)?.error, ""); assert.equal(h.state.closed, 0);
    assert.deepEqual(h.state.ended, []);
  } finally { h.session.stop(); }
});

test("no_speech on a kept-recording retry stays off and never reopens the microphone", async () => {
  let requests = 0;
  const h = harness({fetcher:async () => ++requests === 1
    ? Response.json({message:"Temporary failure"},{status:502})
    : Response.json({code:"no_speech"},{status:422})});
  await h.session.start();
  try {
    h.phrase(); await settle(); h.session.retry(); await settle();
    assert.equal(h.state.closed, 1); assert.equal(h.state.snapshots.at(-1)?.status, "off");
    assert.deepEqual(h.state.texts, []); assert.deepEqual(h.state.ended, ["error", "user"]);
    h.phrase(); await settle(); assert.equal(requests, 2);
  } finally { h.session.stop(); }
});

test("malformed or unclassified transcription replies still end the microphone session", async () => {
  for (const response of [Response.json({text:""}), Response.json({text:null}), Response.json({message:"Invalid reply"},{status:422})]) {
    const h = harness({fetcher:async () => response});
    await h.session.start();
    try {
      h.phrase(); await settle(); assert.equal(h.state.closed, 1);
      assert.equal(h.state.snapshots.at(-1)?.status, "error");
      assert.deepEqual(h.state.ended, ["error"]); assert.deepEqual(h.state.texts, []);
    } finally { h.session.stop(); }
  }
});


test("microphone denial ends without sending anything; only explicit retry acquires another capture", async () => {
  let attempts = 0;
  const h = harness({ capture: async () => {
    attempts++;
    if (attempts === 1) throw new DOMException("Permission denied", "NotAllowedError");
    return { sampleRate: 1000, echoCancellation: true, close() { h.state.closed++; } };
  } });
  try {
    await h.session.start();
    assert.equal(h.state.snapshots.at(-1)?.status, "error");
    assert.equal(h.state.snapshots.at(-1)?.issue, "permission");
    assert.match(h.state.snapshots.at(-1)?.error ?? "", /Microphone access was not allowed/);
    assert.equal(h.state.snapshots.at(-1)?.canRetry, false, "there is no recording to resend");
    assert.deepEqual(h.state.ended, ["error"]);
    await settle(); h.session.retry(); await settle();
    assert.equal(attempts, 1); assert.equal(h.state.requests.length, 0);
    await h.session.start();
    assert.equal(attempts, 2); assert.equal(h.state.snapshots.at(-1)?.status, "permission");
    assert.equal(h.state.snapshots.at(-1)?.issue, undefined);
    assert.equal(h.state.snapshots.at(-1)?.error, "");
  } finally { h.session.stop(); }
  assert.equal(h.state.closed, 1);
});

test("capture-stage audio restriction is not reported as denied microphone permission", async () => {
  const h = harness({ capture: async () => { throw new MicrophoneStartupError("audio"); } });
  await h.session.start();
  assert.equal(h.state.snapshots.at(-1)?.issue, "audio");
  assert.match(h.state.snapshots.at(-1)?.error ?? "", /Audio could not start/);
  assert.doesNotMatch(h.state.snapshots.at(-1)?.error ?? "", /Microphone access was not allowed/);
  assert.equal(h.state.requests.length, 0); assert.equal(h.state.snapshots.at(-1)?.canRetry, false);
  h.session.stop();
  assert.equal(h.state.snapshots.at(-1)?.issue, undefined);
});
