import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { FIRST_CHAPTER, FIRST_EXPEDITION, EXPEDITION_SAVE_KEY } from "../app/living-dungeon/mind/campaign";
import { buildRoom, distance, playerEntity, entity } from "../app/living-dungeon/mind/world";
import { compilePlan, previewPlan } from "../app/living-dungeon/mind/planning";
import { bind, hash } from "../app/living-dungeon/mind/protocol";
import { envelope, restore, persist, SAVE_KEY } from "../app/living-dungeon/mind/storage";
import { favorAvailability } from "../app/living-dungeon/mind/identities";
import type { Operation, Run, SaveEnvelope } from "../app/living-dungeon/mind/types";

const fresh = (seed = 42) => transition(createRun(seed, `short-${seed}`, FIRST_EXPEDITION), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
function act(run: Run, operations: Operation[]) {
  const plan = compilePlan(run, operations), preview = previewPlan(run, plan);
  assert.ok(preview.legal, `room ${run.room.index}: ${preview.reason}`);
  const health = run.player.hp - preview.healthCost, energy = run.relic.energy - preview.energyCost;
  run = transition(run, { type: "commit", plan }); assert.ok(run.activePlan);
  for (let i = 0; run.activePlan && i < 49; i++) { assert.equal(run.activePlan.interrupted, null); run = transition(run, { type: "step" }); }
  assert.equal(run.activePlan, null); assert.equal(run.player.hp, health); assert.equal(run.relic.energy, energy);
  assert.deepEqual(restore(envelope(run)), run);
  return run;
}
function descend(run: Run) {
  const index = run.room.index;
  if (distance(playerEntity(run.room), entity(run.room, "exit")!) > 1) run = act(run, [{ verb: "MOVE", at: { x: 8, y: 7 } }]);
  run = transition(run, { type: "descend" });
  assert.equal(run.room.index, index + 1); assert.deepEqual(restore(envelope(run)), run); return run;
}
const darkness = (run: Run): Operation[] => run.room.light ? [{ verb: "EXTINGUISH_LIGHT", target: "light" }] : [];

function expedition(seed: number, publicStorm: boolean) {
  let run = fresh(seed);
  for (let index = 0; index < 6; index++) {
    assert.equal(run.room.family, FIRST_CHAPTER[index].family); assert.equal(run.room.goal, FIRST_CHAPTER[index].goal);
    if (index === 3) assert.equal(run.room.adaptation, publicStorm ? "storm" : null);
    if ([1, 2, 3].includes(index) && publicStorm) {
      if (run.player.hp < 25) run = act(run, [{ verb: "POTION" }]);
      run = act(run, [{ verb: "MOVE", at: { x: index === 3 ? 8 : 7, y: 3 } }, { verb: "STORM", target: "guardian" }, { verb: "STORM", target: "guardian" }]);
    }
    if (!publicStorm && index === 4) {
      run = transition(run, { type: "favor", relationshipId: "kiln", help: "silence" });
      assert.equal(entity(run.room, "relay")!.active, false, "Kevin can close the route before Tilly’s visible choice");
    }
    if (!publicStorm && [1, 2, 3].includes(index)) run = act(run, [...darkness(run), { verb: "INTERRUPT_REPORT", target: "relay" }]);
    if (run.room.goal === "evidence") {
      run = act(run, [{ verb: "REVEAL_EVIDENCE", target: "evidence" }]);
      assert.ok(run.room.solved); assert.equal(entity(run.room, "captive")!.freed, false, "Nell is an optional rescue");
    } else if (run.room.goal === "story") {
      for (let turn = 0; !run.room.solved && turn < 12; turn++) run = act(run, [{ verb: "WAIT" }]);
      assert.ok(run.room.solved);
    } else {
      run = act(run, [...(entity(run.room, "guardian")?.active ? [...darkness(run), { verb: "DISTRACT" as const, target: run.room.components.some(c => c.id === "echo-snare") ? "resonator" : "distraction" }, { verb: "HIDE" as const }] : []), { verb: "RELEASE", target: "captive" }]);
      if (index === 0) run = transition(run, { type: "save-maneuver", name: "Our first rescue", boundary: "no-harm" });
      if (run.room.goal === "escort") {
        run = act(run, [{ verb: "MOVE", at: { x: 8, y: 7 } }]);
        for (let i = 0; !run.room.solved && i < 16; i++) run = act(run, [{ verb: "WAIT" }]);
      }
      if (run.room.goal === "echo") {
        assert.ok(!run.room.components.length || run.room.components.every(c => new Set(c.sources.map(id => run.reports.find(r => r.id === id)!.room)).size >= 2));
        assert.equal(run.room.components.some(c => c.id === "storm-ward"), publicStorm);
        for (let i = 0; !run.room.solved && i < 10; i++) run = act(run, [{ verb: "HIDE" }, { verb: "ATTACK", target: "guardian" }]);
      }
      assert.ok(run.room.solved, `room ${index} goal not complete`);
    }
    assert.equal(run.status, "playing");
    if (index < 5) run = descend(run);
  }
  assert.equal(run.echoes, 1); assert.equal(run.room.index, 5);
  assert.equal(run.reports.filter(r => r.delivered !== null && r.room < 5).length > 0, publicStorm);
  run = descend(run); assert.equal(run.room.index, 6); assert.ok(!run.history.slice(-4, -1).includes(run.room.family));
  return run;
}

test("new expedition has six directed rooms, distinct goals and earlier witnesses", () => {
  assert.equal(FIRST_CHAPTER.length, 6);
  for (let index = 0; index < 6; index++) {
    const short = buildRoom(42, index, [], [], undefined, FIRST_EXPEDITION), old = buildRoom(42, index, [], []);
    assert.equal(short.family, FIRST_CHAPTER[index].family); assert.equal(short.act, index);
    assert.equal(short.reportDelay < 999, index >= 1);
    if (index < 4) assert.equal(old.reportDelay, 999);
  }
  assert.equal(buildRoom(42, 11, [], []).family, "echo");
  assert.equal(buildRoom(42, 5, [], [], undefined, FIRST_EXPEDITION).family, "echo");
});

test("quiet and deliberately public six-room routes finish, adapt honestly and replay", () => {
  for (const seed of [42, 43, 20260922]) for (const visible of [false, true]) expedition(seed, visible);
});

test("a single reporting room cannot create an Echo defence", () => {
  const hypothesis = { claim: "storm" as const, confidence: .95, support: 50, contradictions: 0, sources: ["r1", "r2", "r3"], rooms: [1], noise: 0, updated: 30 };
  const room = buildRoom(42, 5, [hypothesis], [], undefined, FIRST_EXPEDITION);
  assert.deepEqual(room.components, []); assert.equal(room.adaptation, null);
});

test("historical v6 saves match the previously published engine byte for byte", () => {
  const fixtures = JSON.parse(readFileSync(new URL("./fixtures/mind-v6-1760e8a.json", import.meta.url), "utf8")) as Record<string, { save: SaveEnvelope; stateSha256: string }>;
  for (const [name, fixture] of Object.entries(fixtures)) {
    const run = restore(fixture.save); assert.ok(run, name); assert.equal(run.campaign, undefined);
    assert.equal(createHash("sha256").update(JSON.stringify(run)).digest("hex"), fixture.stateSha256, name);
    assert.deepEqual(envelope(run), fixture.save);
    if (run.activePlan) assert.notEqual(transition(run, { type: "step" }), run);
  }
});

test("scenario identity is replayed, validated and bound to approved plans", () => {
  const run = fresh(), save = envelope(run); assert.equal(restore(save)!.campaign, FIRST_EXPEDITION);
  const { checksum: omitted, ...body } = save; void omitted;
  for (const campaign of [null, "unknown", "first-expedition-v2", false]) {
    const altered = { ...body, campaign }; assert.equal(restore({ ...altered, checksum: hash(altered) }), null);
  }
  const migrated = { ...body, balancedAt: 0 }; assert.equal(restore({ ...migrated, checksum: hash(migrated) }), null);
  const plan = compilePlan(run, [{ verb: "WAIT" }]);
  const old = { ...run }; delete old.campaign;
  assert.notEqual(bind(old).digest, bind(run).digest); assert.equal(transition(old, { type: "commit", plan }), old);
});

test("separate expedition cannot overwrite the original save or ignore a concurrent writer", () => {
  const data = new Map<string, string>(); const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } };
  const original = createRun(7, "original"), short = fresh();
  assert.equal(persist(storage, original, null), "saved"); const preserved = data.get(SAVE_KEY);
  assert.equal(persist(storage, short, null, EXPEDITION_SAVE_KEY), "saved"); assert.equal(data.get(SAVE_KEY), preserved);
  assert.equal(persist(storage, short, null, EXPEDITION_SAVE_KEY), "conflict");
  assert.equal(persist(storage, short, 0, EXPEDITION_SAVE_KEY), "conflict");
});

test("Kevin’s favour is earned and can affect the third room, not granted for arriving", () => {
  let run = fresh(); run = act(run, [...darkness(run), { verb: "RELEASE", target: "captive" }]); run = descend(run);
  run = act(run, [...darkness(run), { verb: "DISTRACT", target: "distraction" }, { verb: "RELEASE", target: "captive" }]);
  const kevin = run.relationships.find(r => r.id === "kiln")!;
  assert.match(favorAvailability(run, kevin).reason!, /chamber 3/);
  run = descend(run); assert.equal(favorAvailability(run, run.relationships.find(r => r.id === "kiln")!).silence, true);
  const helped = transition(run, { type: "favor", relationshipId: "kiln", help: "silence" });
  assert.equal(entity(helped.room, "relay")!.active, false); assert.equal(helped.relationships.find(r => r.id === "kiln")!.debt, 0);
  assert.deepEqual(restore(envelope(helped)), helped);
  let story = act(run, [{ verb: "REVEAL_EVIDENCE", target: "evidence" }]); story = descend(story);
  assert.equal(story.room.goal, "story");
  const settled = transition(story, { type: "favor", relationshipId: "kiln", help: "silence" });
  assert.equal(settled.room.solved, true); assert.equal(settled.room.turn, 0);
  assert.deepEqual(restore(envelope(settled)), settled);
  assert.equal(transition(fresh(), { type: "favor", relationshipId: "kiln", help: "silence" }).revision, 1);
});


test("an intermediate room only claims an adaptation with a physical effect", () => {
  const theory = { claim: "cunning" as const, confidence: .9, support: 12, contradictions: 0, sources: ["a", "b"], rooms: [1, 2], noise: 0, updated: 30 };
  assert.equal(buildRoom(42, 3, [theory], [], undefined, FIRST_EXPEDITION).adaptation, null);
  assert.ok(buildRoom(42, 5, [theory], [], undefined, FIRST_EXPEDITION).components.some(c => c.id === "echo-snare"));
  const storm = buildRoom(42, 3, [{ ...theory, claim: "storm" }], [], undefined, FIRST_EXPEDITION);
  assert.equal(storm.adaptation, "storm"); assert.ok(storm.hazards.length > 0);
  assert.ok(storm.hazards.every(h => !storm.walls.some(w => w.x === h.x && w.y === h.y)));
});
