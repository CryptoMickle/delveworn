import test from "node:test";
import assert from "node:assert/strict";
import captured from "./fixtures/journey-compound-negation-live.json";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { compoundPlanInstructions, compoundPlanSourceIssue, readCompoundPlan } from "../app/living-dungeon/journey/compound-plan";
import { newCampaignSave } from "../app/living-dungeon/journey/side-trip";
import { restoreSave, resolve, validProposal, type Proposal, type Save } from "../app/living-dungeon/journey/engine";
import { providerInputText, providerInstructionsText } from "./helpers/provider-request";

const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-only" };
const current = captured.candidate.proposal as Proposal;
const dropped = { ...current, firstAction: captured.candidate.firstAction, queuedActions: captured.candidate.queuedActions };
const preserved = { ...current, firstAction: captured.baseline.firstAction, queuedActions: captured.baseline.queuedActions };
const request = (save: Save, text = captured.text, sequenceContinuation = false) => new Request("https://delveworn.app/api/living-dungeon/journey", {
  method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" },
  body: JSON.stringify({ save, text, requestId: "compound-negation-test", sequenceContinuation }),
});
const provider = (value: unknown) => Response.json({ status: "completed", output_text: JSON.stringify(value) });

test("initial planning teaches the observed global restriction without adding an action or rewriting firstAction", () => {
  const instructions = compoundPlanInstructions(false);
  assert.ok(instructions.includes(captured.text), "the actual failing request is the initial planning example");
  assert.match(instructions, /global restriction is a constraint, not another action/);
  assert.match(instructions, /Preserve it verbatim in each applicable dormant intent and obey it in the current proposal/);
  assert.match(instructions, /Only firstAction is interpreted into status, effects, agreements and risk NOW/);
  const example = /firstAction="([^"]+)"; queuedActions=(\[[^\n]+\])\./.exec(instructions);
  assert.ok(example);
  const plan = { firstAction: example[1], queuedActions: JSON.parse(example[2]) as string[] };
  assert.equal(plan.firstAction, "Take Gary's key");
  assert.ok(captured.text.includes(plan.firstAction), "the current span is verbatim, with no appended restriction");
  assert.deepEqual(plan.queuedActions, ["Unlock Milo with Gary's key. Do not attack anyone.", "Leave this room with Milo. Do not attack anyone."]);
  assert.equal(compoundPlanSourceIssue(captured.text, plan), "");
  const continuation = compoundPlanInstructions(true);
  assert.ok(!continuation.includes(captured.text), "continuations must not rebuild this initial plan");
  assert.match(continuation, /copying this entire current intent verbatim and queuedActions: \[\]/);
});

test("the observed dropped restriction is rejected while the preserved baseline metadata is accepted", () => {
  assert.equal(compoundPlanSourceIssue(captured.text, readCompoundPlan(dropped).plan), "compound-plan:negation-omitted");
  assert.equal(compoundPlanSourceIssue(captured.text, readCompoundPlan(preserved).plan), "");
  assert.equal(validProposal(current), true);
  assert.deepEqual(current.effects.map(effect => effect.kind), ["move"], "the observed current action did not attack anyone");
});

test("explicit negative markers survive case, contractions and multiple restrictions", () => {
  for (const restriction of ["Do not attack anyone", "Don't attack anyone", "Don’t attack anyone", "Never attack anyone", "Leave without attacking anyone", "DO NOT attack anyone"]) {
    const text = `Take Gary's key, then free Milo. ${restriction}.`;
    const firstAction = "Take Gary's key";
    assert.equal(compoundPlanSourceIssue(text, { firstAction, queuedActions: ["Free Milo"] }), "compound-plan:negation-omitted", restriction);
    assert.equal(compoundPlanSourceIssue(text, { firstAction, queuedActions: [`Free Milo. ${restriction}.`] }), "", restriction);
  }
  const text = "Take Gary's key, then free Milo. Do not attack anyone. Never light a fire.";
  assert.equal(compoundPlanSourceIssue(text, { firstAction: "Take Gary's key", queuedActions: ["Free Milo. Do not attack anyone."] }), "compound-plan:negation-omitted");
  assert.equal(compoundPlanSourceIssue(text, { firstAction: "Take Gary's key", queuedActions: ["Free Milo. Do not attack anyone. Never light a fire."] }), "");
});

test("an immediately attached without method cannot be moved away from the current action", () => {
  const text = "Take Gary's key without hurting him, then free Milo.";
  assert.equal(compoundPlanSourceIssue(text, { firstAction: "Take Gary's key", queuedActions: ["Free Milo without hurting him"] }), "compound-plan:first-negation-omitted");
  assert.equal(compoundPlanSourceIssue(text, { firstAction: "Take Gary's key without hurting him", queuedActions: ["Free Milo"] }), "");
  const prefix = "Without hurting Gary, take his key, then free Milo.";
  assert.equal(compoundPlanSourceIssue(prefix, { firstAction: "take his key", queuedActions: ["free Milo without hurting Gary"] }), "compound-plan:first-negation-omitted");
  assert.equal(compoundPlanSourceIssue(prefix, { firstAction: "Without hurting Gary, take his key", queuedActions: ["free Milo"] }), "");
  assert.equal(compoundPlanSourceIssue("Without hurting Gary, take his key but do not hide it, then free Milo.", {
    firstAction: "take his key but do not hide it", queuedActions: ["Free Milo without hurting Gary"],
  }), "compound-plan:first-negation-omitted");
});

test("preserved advice, quoted speech, hypothetical requests and changed minds remain single intents", () => {
  for (const text of [
    "Tilly, how could I get Gary's key without attacking anyone?",
    "Ask Gary, 'Do not attack Milo; can I borrow your key?'",
    "If I never attack Gary, would he let Milo go?",
    "Take Gary's key. Actually, don't take it; ask him for it instead.",
  ]) assert.equal(compoundPlanSourceIssue(text, { firstAction: text, queuedActions: [] }), "", text);
});

test("one bounded repair preserves the restriction and only the current key action can execute", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = newCampaignSave(), before = JSON.stringify(save);
  const options = { env, authorize: async () => "allowed" as const, fetchImpl: (async (_url, init) => {
    calls++;
    const body = JSON.parse(String(init?.body)), input = JSON.parse(providerInputText(body));
    assert.equal(input.playerAttempt, captured.text, "the repair still has the player's complete source request");
    if (calls === 2) assert.match(providerInstructionsText(body), /compound-plan:negation-omitted/);
    return provider(calls === 1 ? dropped : preserved);
  }) as typeof fetch };
  const reply = await (await handleJourney(request(save), options)).json();
  assert.equal(calls, 2);
  assert.equal(reply.source, "ai", JSON.stringify(reply));
  assert.deepEqual(reply.proposal, current);
  assert.deepEqual(reply.queuedActions, preserved.queuedActions);
  assert.equal(reply.firstAction, preserved.firstAction);
  assert.equal("firstAction" in reply.proposal, false);
  assert.equal("queuedActions" in reply.proposal, false);
  const result = resolve(restoreSave(save)!, reply.proposal, 0);
  assert.equal(result.success, true);
  assert.equal(result.world.things.find(thing => thing.id === "key")!.place, "player");
  assert.ok(result.world.things.find(thing => thing.id === "milo")!.tags.includes("bound"));
  assert.equal(result.world.room, 0);
  assert.equal(JSON.stringify(save), before);

  // The exact restricted future intent remains available when it is sent later.
  const future = preserved.queuedActions[1]; let continuationCalls = 0;
  const clarification: Proposal = { ...current, status: "clarify", understanding: "Leave with Milo without attacking anyone.", reason: "Milo is still chained here.", effects: [], agreements: [] };
  const later = await (await handleJourney(request(save, future, true), { env, authorize: async () => "allowed", fetchImpl: async (_url, init) => {
    continuationCalls++;
    const input = JSON.parse(providerInputText(JSON.parse(String(init?.body))));
    assert.equal(input.playerAttempt, future);
    assert.match(input.playerAttempt, /Do not attack anyone/);
    return provider({ ...clarification, firstAction: future, queuedActions: [] });
  } })).json();
  assert.equal(continuationCalls, 1);
  assert.equal(later.proposal.status, "clarify");
  assert.deepEqual(later.proposal.effects, []);
  assert.deepEqual(later.queuedActions, []);
  assert.equal(JSON.stringify(save), before);
});

test("repeated omission fails closed after two attempts and cannot cache an executable partial reply", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = newCampaignSave(), before = JSON.stringify(save);
  const options = { env, authorize: async () => "allowed" as const, fetchImpl: (async () => { calls++; return provider(dropped); }) as typeof fetch };
  for (let n = 0; n < 2; n++) {
    const reply = await (await handleJourney(request(save), options)).json();
    assert.equal(calls, 2 * (n + 1));
    assert.equal(reply.source, "unavailable");
    assert.equal(reply.proposal, null);
    assert.deepEqual(reply.validationIssues, ["compound-plan:negation-omitted"]);
    assert.equal("queuedActions" in reply, false);
    assert.equal("firstAction" in reply, false);
    assert.equal(JSON.stringify(save), before);
  }
});
