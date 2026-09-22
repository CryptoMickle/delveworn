import test from "node:test";
import assert from "node:assert/strict";
import { compilePlan } from "../app/living-dungeon/mind/planning";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { prepareReport, deliverReports, inferHypotheses } from "../app/living-dungeon/mind/knowledge";
import { reportingStatus } from "../app/living-dungeon/mind/report-status";
import { reportTrail } from "../app/living-dungeon/mind/decisions";
import { buildRoom, entity, composeBoss } from "../app/living-dungeon/mind/world";

const fresh = () => transition(createRun(8, "report-status"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
const seen = () => {
  let run = fresh();
  run = transition(run, { type: "commit", plan: compilePlan(run, [{ verb: "STORM", target: "guardian" }]) });
  while (run.activePlan) { assert.equal(run.activePlan.interrupted, null); run = transition(run, { type: "step" }); }
  return run;
};

test("public status distinguishes sight, queued reports, delivery and a closed route", () => {
  const run = seen();
  assert.equal(reportingStatus(run).title, "Seen, not delivered");
  assert.equal(reportingStatus(run).delivered, 0);
  assert.ok(prepareReport(run, "guardian"));
  assert.equal(reportingStatus(run).title, "Report on its way");
  assert.equal(reportingStatus(run).evidence.length, 0);
  deliverReports(run, "guardian");
  assert.equal(reportingStatus(run).title, "Report delivered");
  assert.equal(reportingStatus(run).evidence[0].rooms.length, 1);
  entity(run.room, "relay")!.active = false;
  const closed = reportingStatus(run);
  assert.equal(closed.title, "Report route closed");
  assert.equal(closed.currentDelivered, 1); assert.equal(closed.delivered, 1);
  assert.equal(closed.exitMayReport, false);
  assert.equal(reportTrail(run)[0].delivered, true);
});

test("private learning does not change public status or invent knowledge", () => {
  const run = fresh();
  const changed = transition(run, { type: "teach", principle: "no-harm", scope: "always" });
  assert.deepEqual(reportingStatus(changed), reportingStatus(run));
  const before = JSON.stringify(changed);
  reportingStatus(changed); reportTrail(changed);
  assert.equal(JSON.stringify(changed), before);
  assert.equal(reportingStatus(changed).visible, false);
});

test("a defeated witness cannot be described as carrying a pending report", () => {
  const run = seen(); prepareReport(run, "guardian");
  entity(run.room, "guardian")!.active = false;
  const status = reportingStatus(run);
  assert.equal(status.pending, 0);
  assert.equal(status.witnesses[0].status, "Witness defeated");
  assert.match(reportTrail(run)[0].status, /witness defeated/);
});

test("extra witnesses in later rooms appear in both status and causal history", () => {
  const run = seen();
  const guard = entity(run.room, "guardian")!;
  run.room.entities.push({ ...guard, id: "observer-2", role: "observer", name: "Another Witness", intent: "report" });
  run.observations.push({ ...run.observations[0], id: "extra-observation", observer: "0:observer-2" });
  assert.ok(reportingStatus(run).witnesses.some(w => w.id === "observer-2" && w.status === "Preparing a report"));
  assert.ok(reportTrail(run).some(row => row.id === "extra-observation"));
  prepareReport(run, "observer-2"); deliverReports(run, "observer-2");
  assert.ok(reportTrail(run).find(row => row.id === "extra-observation")!.delivered);
});

test("repeated reports from one room do not become independent evidence; current Echo stays fixed", () => {
  const run = seen(); prepareReport(run, "guardian"); deliverReports(run, "guardian");
  const original = run.reports[0];
  for (let i = 1; i < 5; i++) run.reports.push({ ...original, id: `repeat-${i}` });
  let status = reportingStatus(run);
  assert.equal(status.evidence[0].reports, 5);
  assert.deepEqual(status.evidence[0].rooms, [1]);
  assert.equal(status.evidence[0].possibleDefence, null);
  run.reports.push({ ...original, id: "second-room", room: 1, originator: "1:observer" });
  status = reportingStatus(run);
  assert.deepEqual(status.evidence[0].rooms, [1, 2]);
  assert.equal(status.evidence[0].possibleDefence, "storm-ward");
  run.room = buildRoom(8, 11, [], []);
  assert.deepEqual(reportingStatus(run).defences, [], "later evidence cannot invent a defence in an already-built room");
  run.room.components = composeBoss(inferHypotheses(run));
  assert.deepEqual(reportingStatus(run).defences, [{ name: "Storm Ward", rooms: [1, 2] }]);
});

test("public actions by Tilly are not attributed to the player in the causal chain", () => {
  const run = seen();
  const observed = run.observations.find(o => o.observer.endsWith(":guardian"))!;
  run.facts.find(f => f.id === observed.factId)!.actor = "relic";
  assert.equal(reportTrail(run).find(row => row.id === observed.id)!.actor, "Tilly acted");
});
