import test from "node:test";
import assert from "node:assert/strict";
import { transition } from "../app/living-dungeon/mind/engine";
import { compilePlan, previewPlan, suggestions } from "../app/living-dungeon/mind/planning";
import { decodeSave, envelope } from "../app/living-dungeon/mind/storage";
import { entity } from "../app/living-dungeon/mind/world";
import { startTutorial, performPracticePlan, correctionScene, correctLesson, witnessScene, witnessPlan, roomStormReports, echoScene, echoPlan } from "../app/living-dungeon/tutorial/lessons";
import type { Run } from "../app/living-dungeon/mind/types";

function rescue(choiceIndex: number): Run {
  let run = transition(startTutorial(), { type: "teach", principle: "no-harm", scope: "always" });
  const choices = suggestions(run).filter(choice => choice.operations.some(op => op.verb === "RELEASE"));
  const choice = choices[choiceIndex];
  run = performPracticePlan(run, compilePlan(run, choice.operations, { boundary: choice.boundary }));
  assert.equal(entity(run.room, "captive")?.freed, true);
  return transition(run, { type: "save-maneuver", name: "My first rescue", boundary: "no-harm" });
}

for (const choiceIndex of [0, 1]) test(`tutorial rescue approach ${choiceIndex + 1} reaches a replayable correction and both information outcomes`, () => {
  const original = rescue(choiceIndex), untouched = JSON.stringify(original);
  const correction = correctionScene(original);
  assert.equal(correction.relic.misunderstanding, true);
  assert.ok(entity(correction.room, "guardian")!.protected > 0);
  const corrected = correctLesson(correction);
  assert.equal(corrected.relic.misunderstanding, false);
  assert.equal(entity(corrected.room, "guardian")!.protected, 0);
  assert.deepEqual(corrected.reports, correction.reports, "private teaching must not create dungeon knowledge");
  const witness = witnessScene(corrected);
  for (const closed of [false, true]) {
    let after = performPracticePlan(witness, witnessPlan(witness, closed));
    for (let i = 0; !closed && !roomStormReports(after).length && i < 16; i++) after = transition(after, { type: "act", operation: { verb: "WAIT" } });
    assert.ok(after.observations.some(o => o.room === 4 && o.signature === "storm"), "a witness must really see the attacks");
    assert.equal(roomStormReports(after).length > 0, !closed);
    assert.deepEqual(decodeSave(JSON.stringify(envelope(after))), after, "practice must use real accepted commands, including skipped travel");
  }
  assert.equal(JSON.stringify(original), untouched, "preparing another scene must not mutate the learner's starting state");
});

test("the Echo example's defense comes from corroborated reports and changes actual damage", () => {
  const run = echoScene(), ward = run.room.components.find(c => c.id === "storm-ward")!;
  assert.ok(ward);
  const reports = ward.sources.map(id => run.reports.find(r => r.id === id)!);
  assert.ok(reports.every(r => r && r.claim === "storm" && r.delivered !== null && !r.intercepted));
  assert.ok(new Set(reports.map(r => r.room)).size >= 2);
  assert.deepEqual(decodeSave(JSON.stringify(envelope(run))), run);
  const storm = echoPlan(run, false), hidden = echoPlan(run, true);
  assert.ok(previewPlan(run, storm).legal);
  assert.ok(previewPlan(run, hidden).legal);
  const stormResult = performPracticePlan(run, storm), hiddenResult = performPracticePlan(run, hidden);
  assert.ok(entity(stormResult.room, "guardian")!.hp > entity(hiddenResult.room, "guardian")!.hp, "switching strategy must make a mechanical difference");
  assert.deepEqual(decodeSave(JSON.stringify(envelope(hiddenResult))), hiddenResult);
});
