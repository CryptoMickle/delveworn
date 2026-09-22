/** Explicit isolated voice probe. Never reads browser saves or microphone data. */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve as path } from "node:path";
import { TillyPcmProcessor, VOICE_PITCH_RATE } from "../app/living-dungeon/journey/voice-audio";
import { spokenPlan, spokenOutcome } from "../app/living-dungeon/journey/voice-copy";
import { newSave, restoreSave, checkProposal, resolve, type Proposal } from "../app/living-dungeon/journey/engine";
async function main() {
const target = new URL(process.argv[2] ?? "https://delveworn.app");
if (!["https:", "http:"].includes(target.protocol) || target.username || target.password) throw new Error("Use a site URL without credentials.");
const out = path("../audit/living-dungeon-2026-09-23/tilly-streaming"); await mkdir(out, { recursive: true });
const started = performance.now();
const mark = () => Math.round(performance.now() - started);
async function post(endpoint: string, body: string | Uint8Array, type = "application/json") {
  const response = await fetch(new URL(endpoint, target), { method: "POST", headers: { origin: target.origin, "content-type": type }, body: body as BodyInit, signal: AbortSignal.timeout(30000) });
  if (!response.ok) { let code = "unknown"; try { code = (await response.json()).code ?? code; } catch {} throw new Error(`${endpoint}: HTTP ${response.status} (${code})`); }
  return response;
}
async function speech(text: string, name: string) {
  const began = mark();
  const response = await post("/api/living-dungeon/speak", JSON.stringify({ text, voice: "marin", format: "pcm" }));
  if (response.headers.get("content-type") !== "audio/pcm") throw new Error("Expected PCM");
  const processor = new TillyPcmProcessor(), reader = response.body!.getReader();
  let firstByte: number | null = null, firstSamples: number | null = null, bytes = 0, chunks = 0;
  const buffers: Float32Array[] = [];
  try {
    while (true) {
      const next = await reader.read(); if (next.done) break;
      firstByte ??= mark(); chunks++; bytes += next.value.length;
      if (bytes > 1000000) throw new Error("Audio exceeded limit");
      const pcm = processor.push(next.value); if (pcm.length) { firstSamples ??= mark(); buffers.push(pcm); }
    }
    buffers.push(processor.finish());
  } finally { await reader.cancel(); }
  const pcm = new Float32Array(buffers.reduce((length, b) => length + b.length, 0)); let offset = 0;
  for (const b of buffers) { pcm.set(b, offset); offset += b.length; }
  if (!pcm.length) throw new Error("Empty speech");
  // A file reference for review: same pause processing, native pitch resampling in playback.
  const samples = new Uint8Array(pcm.length * 2), view = new DataView(samples.buffer);
  pcm.forEach((sample, i) => view.setInt16(i * 2, Math.round(sample * 32768), true));
  await writeFile(path(out, `${name}.pcm`), samples);
  return { text, bytes, chunks, firstByteMs: firstByte! - began, firstPlayableSamplesMs: firstSamples! - began, completeMs: mark() - began, sourceSeconds: bytes / 48000, adjustedSeconds: pcm.length / 24000 / VOICE_PITCH_RATE };
}
const input = process.argv[3];
if (!input) {
  const evidence = await speech("Gary is watching the door. We could ring the bell, then slip past while he looks away. Shall we try?", "public-sample");
  await writeFile(path(out, "public-stream.json"), JSON.stringify({ origin: target.origin, ...evidence, playerDataSent: false }, null, 2)); console.log(JSON.stringify(evidence));
} else {
  const audio = new Uint8Array(await readFile(input));
  const transcriptionStart = mark(); const response = await post("/api/living-dungeon/transcribe", audio, "audio/wav");
  const { text } = await response.json() as { text: string }; const transcriptionMs = mark() - transcriptionStart;
  if (!text.toLowerCase().includes("bell")) throw new Error("Probe audio was not understood");
  const save = newSave(), world = restoreSave(save)!, requestId = crypto.randomUUID(); const ideaStart = mark();
  const reply = await (await post("/api/living-dungeon/journey", JSON.stringify({ text, save, requestId }))).json() as { source: string; proposal: Proposal; requestId: string; runId: string; revision: number };
  const interpretationMs = mark() - ideaStart;
  if (reply.source !== "ai" || reply.requestId !== requestId || reply.runId !== save.runId || reply.revision !== world.turn || !checkProposal(world, reply.proposal).ok) throw new Error("No valid isolated plan");
  const plan = await speech(spokenPlan(world, reply.proposal), "public-plan");
  const endToEndFirstPlayableMs = transcriptionMs + interpretationMs + plan.firstPlayableSamplesMs;
  const outcome = resolve(world, reply.proposal, 0); // Isolated deterministic attempt, never a browser save.
  const result = await speech(spokenOutcome([outcome.success ? "It worked." : "It did not work this time.", ...outcome.changes]), "public-outcome");
  const evidence = { origin: target.origin, syntheticInput: true, browserSavesReadOrWritten: false, text, transcriptionMs, interpretationMs, endToEndFirstPlayableMs, plan, result, changes: outcome.changes };
  await writeFile(path(out, "public-conversation.json"), JSON.stringify(evidence, null, 2)); console.log(JSON.stringify(evidence));
}

}
main().catch(error => { console.error(error instanceof Error ? error.message : "Voice probe failed"); process.exitCode = 1; });
