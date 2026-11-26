import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import { newLivingSave, restoreSave, type Save } from "../app/living-dungeon/journey/engine";
import { effect, proposal } from "./fixtures/journey";
import { recentConversation } from "../app/living-dungeon/journey/conversation";
import { compactSave } from "../app/living-dungeon/journey/save-archive";
import { prepareSave, MAX_JOURNAL_EVENTS, JOURNAL_FULL } from "../app/living-dungeon/journey/save-commit";
import { readJourney } from "../app/living-dungeon/journey/journal-memory";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { transcribe } from "../app/living-dungeon/journey/transcription.server";

const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-only" };
const advice = proposal([effect({ kind: "reflect", target: "player", text: "Tie the rope to the bell, then pull from the entrance." })], { understanding: "Suggest a distraction without carrying it out." });
const request = (save = newLivingSave(), signal?: AbortSignal) => new Request("https://delveworn.app/api/living-dungeon/journey", { method: "POST", signal, headers: { origin: "https://delveworn.app", "content-type": "application/json" }, body: JSON.stringify({ save, text: "Yes, do that.", requestId: "continuity-test" }) });
const audioRequest = (signal?: AbortSignal) => {
  const bytes = new Uint8Array(96); bytes.set(new TextEncoder().encode("RIFF0000WAVE"));
  return new Request("https://delveworn.app/api/living-dungeon/transcribe", { method: "POST", signal, headers: { origin: "https://delveworn.app", "content-type": "audio/wav" }, body: bytes });
};

test("saved advice survives walking, note edits, compaction and reload without changing outcomes", async () => {
  let save = newLivingSave(); save.entries.push({ proposal: advice, roll: 0 });
  for (let i = 0; i < 50; i++) save.entries.push({ walk: { left: 20, top: 82 } });
  const original = restoreSave(save); save = compactSave(save);
  assert.deepEqual(restoreSave(save), original);
  assert.equal(restoreSave(save)!.turn, 0);
  assert.deepEqual(recentConversation(save), [{ kind: "advice", understoodIntent: advice.understanding, reply: advice.effects[0].text }]);
  save.entries.push({ proposal: proposal([effect({ kind: "remember", text: "Avoid fire." })]), roll: 0 });
  assert.equal(recentConversation(save).length, 1);
  journeyAiInternals.clearCache();
  const response = await handleJourney(request(save), { env, authorize: async () => "allowed", fetchImpl: async (_url, init) => {
    const payload = JSON.parse(String(init!.body)), input = JSON.parse(providerInputText(payload));
    assert.equal(input.conversation.recent[0].reply, advice.effects[0].text);
    assert.equal(input.world.turn, 0); assert.equal(input.world.things.find((t: { id: string }) => t.id === "rope").place, "table");
    assert.match(providerInstructionsText(payload), /advice entries/);
    return Response.json({ status: "completed", output_text: JSON.stringify(proposal([effect({ kind: "connect", target: "bell", materials: ["rope"] })])) });
  } });
  assert.equal((await response.json()).source, "ai");
});

test("an intervening attempt is not represented as a successful outcome or more advice", () => {
  const save = newLivingSave(); save.entries.push({ proposal: advice, roll: 0 }, { proposal: proposal([effect({ kind: "tag", target: "gary", tag: "friendly", enabled: true })], { risk: "uncertain" }), roll: 99 });
  assert.equal(recentConversation(save)[1].kind, "attempt"); assert.equal(recentConversation(save)[1].reply, "");
  assert.ok(!restoreSave(save)!.things.find(t => t.id === "gary")!.tags.includes("friendly"));
});

test("recent conversation still fills from archived actions and retains chronological order", () => {
  const save = newLivingSave();
  for (let step = 0; step < 9; step++) {
    save.entries.push({ proposal: { ...advice, understanding: `Advice ${step}` }, roll: 0 });
    for (let walk = 0; walk < 8; walk++) save.entries.push({ walk: { left: 20, top: 82 } });
  }
  const compacted = compactSave(save);
  assert.ok(compacted.archive);
  assert.deepEqual(recentConversation(compacted).map(entry => entry.understoodIntent), [3, 4, 5, 6, 7, 8].map(step => `Advice ${step}`));
});

test("validating a commit can return its journal view from one replay", () => {
  const save = newLivingSave();
  save.entries.push({ proposal: advice, roll: 0 });
  let replayCount = 0;
  const prepared = prepareSave(save, candidate => {
    replayCount++;
    return readJourney(candidate);
  });
  assert.equal(replayCount, 1);
  assert.ok(prepared.ok);
  assert.deepEqual(prepared.replay, readJourney(JSON.parse(prepared.raw)));
});

test("save commit accepts the exact journal boundary and rejects overflow without mutating it", () => {
  let save = newLivingSave(); save.entries = Array.from({ length: MAX_JOURNAL_EVENTS }, () => ({ proposal: advice, roll: 0 }));
  save = compactSave(save); const before = JSON.stringify(save);
  const valid = prepareSave(save); assert.equal(valid.ok, true);
  for (const entry of [{ proposal: advice, roll: 0 }, { walk: { left: 20, top: 82 } }]) {
    const rejected = prepareSave({ ...save, entries: [...save.entries, entry] });
    assert.deepEqual(rejected, { ok: false, message: JOURNAL_FULL });
  }
  assert.equal(JSON.stringify(save), before); assert.ok(restoreSave(save));
});

test("save commit rejects invalid and oversized representations before persistence", () => {
  const bad = { ...newLivingSave(), entries: [{ proposal: advice, roll: -1 }] };
  assert.equal(prepareSave(bad).ok, false);
  const large: Save = { ...newLivingSave(), archive: { strings: Array.from({ length: 4000 }, () => "æ".repeat(240)), events: [] } };
  assert.deepEqual(prepareSave(large), { ok: false, message: JOURNAL_FULL });
});

for (const channel of ["idea", "transcription"] as const) {
  test(`${channel}: a late provider response is discarded and its stream closed`, async () => {
    journeyAiInternals.clearCache(); let cancelled = false, release!: (value: Response) => void;
    const options = { env, timeoutMs: 40, authorize: async () => "allowed" as const, fetchImpl: () => new Promise<Response>(resolve => { release = resolve; }) };
    if (channel === "idea") await handleJourney(request(), options); else await transcribe(audioRequest(), options);
    assert.ok(release);
    release(new Response(new ReadableStream<Uint8Array>({ cancel() { cancelled = true; } })));
    await new Promise(resolve => setTimeout(resolve, 10)); assert.equal(cancelled, true);
  });
  test(`${channel}: deadline cancels a stalled provider body`, async () => {
    journeyAiInternals.clearCache(); let cancelled = false;
    const options = { env, timeoutMs: 40, authorize: async () => "allowed" as const, fetchImpl: async () => new Response(new ReadableStream<Uint8Array>({ cancel() { cancelled = true; } }), { headers: { "content-type": "application/json" } }) };
    const response = channel === "idea" ? await handleJourney(request(), options) : await transcribe(audioRequest(), options);
    assert.ok(channel === "idea" ? (await response.json()).source === "unavailable" : response.status >= 400);
    assert.equal(cancelled, true);
  });
  test(`${channel}: authorization belongs to the timeout and late permission cannot start a provider`, async () => {
    journeyAiInternals.clearCache(); let release!: (result: "allowed") => void, calls = 0;
    const authorize = () => new Promise<"allowed">(resolve => { release = resolve; });
    const options = { env, timeoutMs: 25, authorize, fetchImpl: async () => { calls++; throw new Error("must not start"); } };
    const pending = channel === "idea" ? handleJourney(request(), options) : transcribe(audioRequest(), options);
    const response = await pending; assert.ok(channel === "idea" ? (await response.json()).source === "unavailable" : response.status >= 400);
    release?.("allowed"); await new Promise(resolve => setTimeout(resolve, 10)); assert.equal(calls, 0);
  });
  test(`${channel}: cancellation during authorization returns immediately and prevents later work`, async () => {
    journeyAiInternals.clearCache(); const controller = new AbortController(); let release!: (result: "allowed") => void, calls = 0;
    let started!: () => void; const authorizedStarted = new Promise<void>(resolve => { started = resolve; });
    const options = { env, timeoutMs: 1000, authorize: () => new Promise<"allowed">(resolve => { release = resolve; started(); }), fetchImpl: async () => { calls++; throw new Error("must not start"); } };
    const pending = channel === "idea" ? handleJourney(request(newLivingSave(), controller.signal), options) : transcribe(audioRequest(controller.signal), options);
    await authorizedStarted; controller.abort(); await pending; release("allowed");
    await new Promise(resolve => setTimeout(resolve, 10)); assert.equal(calls, 0);
  });
  test(`${channel}: an already cancelled request never starts authorization`, async () => {
    journeyAiInternals.clearCache(); const controller = new AbortController(); controller.abort(); let calls = 0;
    const options = { env, authorize: async () => { calls++; return "allowed" as const; }, fetchImpl: async () => { throw new Error("must not start"); } };
    if (channel === "idea") await handleJourney(request(newLivingSave(), controller.signal), options); else await transcribe(audioRequest(controller.signal), options);
    assert.equal(calls, 0);
  });
}
