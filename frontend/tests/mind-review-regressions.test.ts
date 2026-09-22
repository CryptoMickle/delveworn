import test from "node:test";
import assert from "node:assert/strict";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { compilePlan, previewPlan, suggestions, canSaveManeuver } from "../app/living-dungeon/mind/planning";
import { entity, buildRoom } from "../app/living-dungeon/mind/world";
import { traceSources } from "../app/living-dungeon/mind/knowledge";
import { inspectEntity } from "../app/living-dungeon/mind/inspection";
import { decodeSave, envelope } from "../app/living-dungeon/mind/storage";
import { createRun as createV4, transition as transitionV4 } from "../app/living-dungeon/mind/legacy-v4/engine";
import { bind as bindV4 } from "../app/living-dungeon/mind/legacy-v4/protocol";
import { envelope as envelopeV4 } from "../app/living-dungeon/mind/legacy-v4/storage";
import type { Command, Operation, Run } from "../app/living-dungeon/mind/types";

function command(run: Run, command: Command): Run {
  const next = transition(run, command);
  assert.notEqual(next, run, `Rejected ${JSON.stringify(command)}`);
  return next;
}
function execute(run: Run, operations: Operation[]): Run {
  const plan = compilePlan(run, operations);
  const preview = previewPlan(run, plan);
  assert.equal(preview.legal, true, preview.reason ?? "Invalid plan");
  run = command(run, { type: "commit", plan });
  for (let i = 0; run.activePlan && i < 49; i++) {
    run = command(run, { type: "step" });
    assert.ok(!run.activePlan?.interrupted, run.activePlan?.interrupted ?? "");
  }
  assert.equal(run.activePlan, null);
  return run;
}
const taught = () => command(createRun(812, "review"), { type: "teach", principle: "no-harm", scope: "always" });

test("walking to the stairs preserves the rescue Tilly can remember, including after reload", () => {
  let run = execute(taught(), suggestions(taught())[0].operations);
  const rescue = structuredClone(run.lastSequence);
  assert.equal(canSaveManeuver(run), true);
  run = execute(run, [{ verb: "MOVE", at: { x: 8, y: 7 } }]);
  assert.deepEqual(run.lastSequence, rescue);
  run = command(run, { type: "act", operation: { verb: "OBSERVE", target: "exit" } });
  run = command(run, { type: "act", operation: { verb: "WAIT" } });
  run = execute(run, [{ verb: "HIDE" }]);
  assert.deepEqual(run.lastSequence, rescue);
  run = decodeSave(JSON.stringify(envelope(run)))!;
  assert.equal(canSaveManeuver(run), true);
  assert.deepEqual(run.lastSequence, rescue);
});

test("free inspection preserves an approved plan and its cursor, before and after reload", () => {
  let run = taught();
  run = command(run, { type: "commit", plan: compilePlan(run, suggestions(run)[0].operations) });
  run = command(run, { type: "step" });
  const before = structuredClone(run.activePlan), turn = run.room.turn;
  run = command(run, { type: "act", operation: { verb: "OBSERVE", target: "guardian" } });
  assert.deepEqual(run.activePlan, before);
  assert.equal(run.room.turn, turn);
  assert.deepEqual(decodeSave(JSON.stringify(envelope(run))), run);
  run = command(run, { type: "step" });
  assert.equal(run.activePlan?.cursor, before!.cursor + 1);
});

test("old version 4 actions replay unchanged while future inspection adopts the repaired rules", () => {
  let old = transitionV4(createV4(812, "review-v4"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  old = transitionV4(old, { type: "commit", plan: { id: "old", name: "Already approved", binding: bindV4(old), boundary: "none", steps: [{ verb: "MOVE", at: { x: 2, y: 5 } }, { verb: "MOVE", at: { x: 2, y: 4 } }] } });
  old = transitionV4(old, { type: "step" });
  let migrated = decodeSave(JSON.stringify(envelopeV4(old)))!;
  assert.deepEqual(migrated, { ...old, version: 6, rules: "mind-beneath-5", balancedAt: old.revision, balanceFromRoom: old.room.index + 1, refinedAt: old.revision });
  migrated = command(migrated, { type: "act", operation: { verb: "OBSERVE", target: "guardian" } });
  assert.deepEqual(migrated.activePlan, old.activePlan);
  migrated = command(migrated, { type: "step" });
  assert.equal(migrated.activePlan, null);
  assert.deepEqual(decodeSave(JSON.stringify(envelope(migrated))), migrated);
});

test("Tilly does not invent a merciful rescue after the player killed both guards", () => {
  let run = command(createRun(812, "review-violent"), { type: "teach", principle: "survive", scope: "no-one-else-hurt" });
  for (let room = 0; room < 2; room++) {
    run = execute(run, [{ verb: "STORM", target: "guardian" }, { verb: "STORM", target: "guardian" }]);
    assert.equal(entity(run.room, "guardian")!.active, false);
    run = execute(run, [{ verb: "RELEASE", target: "captive" }, { verb: "MOVE", at: { x: 8, y: 7 } }]);
    run = command(run, { type: "descend" });
  }
  assert.equal(run.relic.misunderstanding, false);
  assert.equal(run.relic.principles[0].scope, "no-one-else-hurt");
  assert.equal(entity(run.room, "guardian")!.protected, 0);
  assert.doesNotMatch(run.relic.line, /without attacking|no one died/i);
});

test("room trace turn numbers agree with the room display after descending", () => {
  let run = execute(taught(), [{ verb: "RETREAT" }]);
  run = command(run, { type: "descend" });
  assert.ok(run.tick > 0);
  const entry = run.facts.findLast(f => f.kind === "room")!;
  assert.match(traceSources(run, [entry.id])[0], /^Chamber 2, turn 0:/);
});

test("retreating does not teach a rescue, and correcting another principle leaves the actual mistake visible", () => {
  let retreat = taught();
  for (let room = 0; room < 2; room++) {
    retreat = execute(retreat, [{ verb: "RETREAT" }]);
    retreat = command(retreat, { type: "descend" });
  }
  assert.equal(retreat.relic.misunderstanding, false);
  assert.match(retreat.relic.line, /left someone behind/);
  let peaceful = taught();
  peaceful = command(peaceful, { type: "teach", principle: "survive", scope: "no-one-else-hurt" });
  for (let room = 0; room < 2; room++) {
    peaceful = execute(peaceful, suggestions(peaceful)[0].operations);
    peaceful = execute(peaceful, [{ verb: "MOVE", at: { x: 8, y: 7 } }]);
    peaceful = command(peaceful, { type: "descend" });
  }
  assert.equal(peaceful.relic.misunderstanding, true);
  assert.equal(peaceful.relic.mistakenPrinciple, "no-harm");
  const shield = entity(peaceful.room, "guardian")!.protected;
  peaceful = command(peaceful, { type: "correct", principle: "survive", scope: "always" });
  assert.equal(peaceful.relic.misunderstanding, true);
  assert.equal(entity(peaceful.room, "guardian")!.protected, shield);
  peaceful = command(peaceful, { type: "correct", principle: "no-harm", scope: "always" });
  assert.equal(peaceful.relic.misunderstanding, false);
  assert.equal(entity(peaceful.room, "guardian")!.protected, 0);
});

test("plans exceeding either action or walking limits are rejected before any execution", () => {
  const run = taught();
  for (const desired of [
    Array.from({ length: 17 }, (): Operation => ({ verb: "WAIT" })),
    [{ verb: "MOVE", at: { x: 8, y: 7 } }, { verb: "MOVE", at: { x: 2, y: 1 } }, { verb: "MOVE", at: { x: 8, y: 7 } }, { verb: "MOVE", at: { x: 2, y: 1 } }, { verb: "RELEASE", target: "captive" }] as Operation[],
  ]) {
    const plan = compilePlan(run, desired);
    assert.deepEqual(plan.intentions, desired);
    assert.match(plan.problem!, /Split/);
    assert.equal(previewPlan(run, plan).legal, false);
    assert.equal(transition(run, { type: "commit", plan }), run);
  }
});

test("a walking forecast names Tilly's autonomous energy use instead of charging walking", () => {
  let run = command(createRun(812, "review-choice"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  for (let i = 0; i < 8; i++) {
    run = execute(run, [{ verb: "RETREAT" }]);
    run = command(run, { type: "descend" });
  }
  const preview = previewPlan(run, compilePlan(run, [{ verb: "MOVE", at: { x: 2, y: 5 } }]));
  const charges = preview.steps.flatMap(step => step.energyChanges ?? []);
  assert.ok(charges.some(c => c.description === "Tilly protects the captive" && c.amount === -3));
  assert.ok(!charges.some(c => c.description.startsWith("Move")));
  assert.equal(-charges.reduce((sum, c) => sum + c.amount, 0), preview.energyCost);
  const free = previewPlan(run, compilePlan(run, [{ verb: "OBSERVE", target: "exit" }]));
  assert.ok(!free.complications.some(c => c.includes("moves towards")));
});

test("inspection and consequences describe the actual selected actor and current state", () => {
  const run = taught();
  run.room = buildRoom(812, 11, [], []);
  const boss = entity(run.room, "guardian")!;
  assert.match(inspectEntity(run, boss), /boss.*health/);
  assert.doesNotMatch(inspectEntity(run, boss), /The guard can/);
  boss.active = false; boss.hp = 0;
  assert.match(inspectEntity(run, boss), /defeated/);
  const rescue = taught();
  const preview = previewPlan(rescue, compilePlan(rescue, suggestions(rescue)[0].operations));
  assert.ok(preview.targets?.some(t => t.id === "captive" && t.freed));
  rescue.room.light = false;
  assert.doesNotMatch(suggestions(rescue)[0].detail, /Extinguish/);
  entity(rescue.room, "captive")!.freed = true;
  assert.match(inspectEntity(rescue, entity(rescue.room, "captive")!), /free/i);
});


test("named captives retain live health, protection and deadline information", () => {
  for (const family of ["bell", "kiln", "archive"] as const) {
    const run = taught();
    run.room.family = family;
    run.room.captiveDeadline = 10;
    run.room.turn = 8;
    const captive = entity(run.room, "captive")!;
    captive.hp = 3;
    assert.match(inspectEntity(run, captive), /3\/8 health.*Still bound.*In 2 turns/);
    run.room.turn = 10;
    captive.protected = 3;
    assert.match(inspectEntity(run, captive), /1 damage each turn while they are unprotected.*Protected for 3 turns/);
    captive.freed = true;
    assert.doesNotMatch(inspectEntity(run, captive), /Still bound|damage each turn/);
    captive.active = false; captive.hp = 0;
    assert.match(inspectEntity(run, captive), /did not survive/);
  }
});
