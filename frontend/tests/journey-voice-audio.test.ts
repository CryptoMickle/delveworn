import assert from "node:assert/strict";
import test from "node:test";
import { TillyPcmProcessor, VOICE_PITCH_RATE, VOICE_SYNTHESIS_SPEED } from "../app/living-dungeon/journey/voice-audio";
import { spokenPlan, spokenOutcome, voiceReviewNote } from "../app/living-dungeon/journey/voice-copy";
import { initialWorld } from "../app/living-dungeon/journey/engine";
import { proposal, effect } from "./fixtures/journey";
const bytes = (samples: number[]) => { const buffer = new Uint8Array(samples.length * 2); const view = new DataView(buffer.buffer); samples.forEach((sample, i) => view.setInt16(i * 2, sample, true)); return buffer; };
function process(input: Uint8Array, step: number) { const processor = new TillyPcmProcessor(), output: number[] = []; for (let i = 0; i < input.length; i += step) output.push(...processor.push(input.subarray(i, i + step))); output.push(...processor.finish()); return output; }

test("pitch and synthesis rate together match the selected nominal tempo", () => { assert.equal(VOICE_PITCH_RATE, 2 ** (1 / 12)); assert.ok(Math.abs(VOICE_PITCH_RATE * VOICE_SYNTHESIS_SPEED - 1.08) < .000001); });
test("PCM handles arbitrary byte boundaries without changing voiced samples", () => {
 const samples = Array.from({ length: 10001 }, (_, i) => Math.round(9000 * Math.sin(i / 20))); const input = bytes(samples);
 assert.deepEqual(process(input, 1), samples.map(x => x === 0 ? 0 : x / 32768)); assert.deepEqual(process(input, 787), process(input, input.length));
 const partial = new TillyPcmProcessor(); partial.push(new Uint8Array([1])); assert.throws(() => partial.finish(), /Incomplete/);
});
test("long pauses shorten to 180ms and short pauses to 80ms, regardless of network chunking", () => {
 const word = new Array(2400).fill(8000);
 const samples = [...word, ...new Array(12000).fill(0), ...word, ...new Array(4800).fill(0), ...word];
 const input = bytes(samples); const output = process(input, 97);
 assert.equal(output.length, word.length * 3 + 4320 + 1920);
 assert.equal(output.filter(x => x !== 0).length, word.length * 3);
 assert.deepEqual(output, process(input, input.length));
 const p = new TillyPcmProcessor(); assert.ok(p.push(bytes(word)).length > 0, "speech is available before end of stream");
});
test("spoken plans remain conditional and outcomes only describe supplied engine changes", () => {
 const p = proposal([effect({ kind: "sound", target: "bell" })], { understanding: "Ring the bell to distract Gary.", risk: "uncertain" });
 const plan = spokenPlan(initialWorld("voice-test"), p);
 assert.match(plan, /Here’s the idea/); assert.match(plan, /Shall we try/); assert.ok(!plan.includes("It worked"));
 assert.equal(spokenOutcome(["It worked.", "Milo is free."]), "It worked. Milo is free.");
 const clarification = spokenPlan(initialWorld("voice-test"), { ...p, status: "clarify", effects: [], reason: "Which object do you want to use?" });
 assert.match(clarification, /Which object/); assert.ok(!clarification.includes("Shall we try"));
});


test("outcomes are spoken naturally and never conceal a lost journey", () => {
 assert.equal(spokenOutcome(["It worked.", "Brass bell → your satchel."]), "It worked. Brass bell is now in your satchel.");
 assert.match(spokenOutcome(["It worked.", "You hit Gary for 5 damage. Health: 12 → 7/12."]), /Health is now 7 out of 12/);
 assert.equal(spokenOutcome(["It worked.", "You hit Gary.", "You fall. This journey is over."]), "You fall. This journey is over.");
 assert.match(spokenOutcome(["It worked.", "The cloak covers the torch. " + "The flame goes out. ".repeat(20)]), /cloak covers/);
});


test("a non-combat voice idea cannot hide retaliation from an existing fight", () => {
 const world = initialWorld("voice-fight");
 world.combat = { health: {}, engaged: ["gary"], disarmed: [], surrendered: [], openingTurn: null };
 const pick = proposal([effect({ kind: "move", target: "bell", place: "player" })], { understanding: "Pick up the bell." });
 assert.match(voiceReviewNote(world, pick), /health changes/);
 assert.match(spokenPlan(world, pick), /check the consequences/);
 assert.equal(voiceReviewNote(initialWorld("calm"), pick), "");
});
