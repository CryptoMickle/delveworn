import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { readCompoundPlan, compoundPlanSourceIssue, compoundProposalIssue } from "../app/living-dungeon/journey/compound-plan";
import { restoreSave, resolve, validProposal, type Proposal, type Save } from "../app/living-dungeon/journey/engine";
import { newOpeningSave, newExpandedSave } from "../app/living-dungeon/journey/side-trip";
import { effect as e, proposal as p } from "./fixtures/journey";

const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-only" };
const composite = "Take Gary’s key, free Milo and exit with Milo.";
const first = p([e({ kind: "move", target: "key", place: "player" })], { risk: "bold", understanding: "Take Gary’s key." });
const planned = (proposal: Proposal = first, firstAction = "Take Gary’s key", queuedActions = ["Free Milo with Gary’s key", "Exit with Milo"]) => ({ ...proposal, firstAction, queuedActions });
const request = (save: Save, text = composite, sequenceContinuation: unknown = false, planningCapable = true) => new Request("https://delveworn.app/api/living-dungeon/journey", {
  method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" },
  body: JSON.stringify({ save, text, requestId: "compound-planning-test", ...(planningCapable && sequenceContinuation !== undefined ? { sequenceContinuation } : {}) }),
});
const provider = (value: unknown) => Response.json({ status: "completed", output_text: JSON.stringify(value) });

test("planning returns the exact ordered future intents without executing or saving them, including on cache hits", async () => {
  journeyAiInternals.clearCache();
  const save = newOpeningSave(), before = JSON.stringify(save), world = restoreSave(save)!;
  let calls = 0;
  const options = { env, authorize: async () => "allowed" as const, fetchImpl: (async (_url, init) => {
    calls++;
    const body = JSON.parse(String(init?.body)), input = JSON.parse(providerInputText(body));
    assert.equal(body.text.format.strict, true);
    assert.equal(body.text.format.schema.properties.queuedActions.maxItems, 4);
    assert.ok(body.text.format.schema.required.includes("firstAction"));
    assert.match(providerInstructionsText(body), /Only firstAction is interpreted/);
    assert.match(providerInstructionsText(body), /Punctuation and 'and' alone do not define/);
    assert.equal(input.world.things.find((thing: { id: string }) => thing.id === "key").place, "gary");
    assert.ok(input.world.things.find((thing: { id: string }) => thing.id === "milo").tags.includes("bound"));
    return provider(planned());
  }) as typeof fetch };
  for (let n = 0; n < 2; n++) {
    const reply = await (await handleJourney(request(save), options)).json();
    assert.equal(reply.source, "ai", JSON.stringify(reply));
    assert.deepEqual(reply.proposal, first);
    assert.deepEqual(reply.queuedActions, ["Free Milo with Gary’s key", "Exit with Milo"]);
    assert.equal(reply.firstAction, "Take Gary’s key");
    assert.equal(validProposal(reply.proposal), true);
    assert.equal("queuedActions" in reply.proposal, false);
    const result = resolve(world, reply.proposal, 0);
    assert.equal(result.success, true);
    assert.ok(result.world.things.find(thing => thing.id === "milo")!.tags.includes("bound"));
    assert.equal(result.world.room, 0);
    assert.equal(JSON.stringify(save), before);
  }
  assert.equal(calls, 1);
});

test("a future explicit gate operation or sword stance is not required on the first key action", async () => {
  for (const later of ["ask Gary to open the gate", "sheathe my sword"]) {
    journeyAiInternals.clearCache(); let calls = 0;
    const reply = await (await handleJourney(request(newOpeningSave(), `Take Gary’s key. Then ${later}.`), {
      env, authorize: async () => "allowed", fetchImpl: async () => { calls++; return provider(planned(first, "Take Gary’s key", [later])); },
    })).json();
    assert.equal(reply.source, "ai", JSON.stringify(reply));
    assert.deepEqual(reply.proposal, first);
    assert.deepEqual(reply.queuedActions, [later]);
    assert.equal(calls, 1);
  }
});

test("clarification keeps future intents dormant without effects or state changes", async () => {
  journeyAiInternals.clearCache();
  const save = newOpeningSave(), before = JSON.stringify(save);
  const clarify = p([], { status: "clarify", understanding: "Choose how to obtain Gary’s key.", reason: "Do you want to ask Gary or try to steal it?" });
  const reply = await (await handleJourney(request(save), { env, authorize: async () => "allowed", fetchImpl: async () => provider(planned(clarify)) })).json();
  assert.equal(reply.proposal.status, "clarify");
  assert.deepEqual(reply.proposal.effects, []);
  assert.deepEqual(reply.queuedActions, ["Free Milo with Gary’s key", "Exit with Milo"]);
  assert.equal(JSON.stringify(save), before);
});

test("legacy provider output remains byte-compatible and never fabricates a queue", async () => {
  journeyAiInternals.clearCache();
  const reply = await (await handleJourney(request(newOpeningSave()), { env, authorize: async () => "allowed", fetchImpl: async () => provider(first) })).json();
  assert.deepEqual(reply.proposal, first);
  assert.equal("queuedActions" in reply, false);
});

test("early queued release and travel effects must be repaired before the first result can execute", async () => {
  const early = { ...first, effects: [...first.effects, e({ kind: "unshackle", target: "milo", materials: ["key"] }), e({ kind: "travel", target: "1" })] };
  for (const repaired of [true, false]) {
    journeyAiInternals.clearCache(); let calls = 0;
    const save = newOpeningSave(), before = JSON.stringify(save);
    const reply = await (await handleJourney(request(save), { env, authorize: async () => "allowed", fetchImpl: async (_url, init) => {
      calls++;
      if (calls === 2) assert.match(providerInstructionsText(JSON.parse(String(init?.body))), /executes a dormant queued action/);
      return provider(planned(calls === 2 && repaired ? first : early));
    } })).json();
    assert.equal(calls, 2);
    if (repaired) { assert.deepEqual(reply.proposal, first); assert.deepEqual(reply.queuedActions, planned().queuedActions); }
    else { assert.equal(reply.proposal, null); assert.deepEqual(reply.validationIssues, ["compound-plan:queued-effect"]); }
    assert.equal(JSON.stringify(save), before);
  }
});

test("a repair cannot silently reorder or discard the already interpreted future plan", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const early = { ...first, effects: [...first.effects, e({ kind: "unshackle", target: "milo", materials: ["key"] })] };
  const reply = await (await handleJourney(request(newOpeningSave()), { env, authorize: async () => "allowed", fetchImpl: async () => provider(++calls === 1 ? planned(early) : planned(first, "Take Gary’s key", ["Exit with Milo", "Free Milo with Gary’s key"])) })).json();
  assert.equal(reply.proposal, null);
  assert.deepEqual(reply.validationIssues, ["compound-plan:repair-changed-plan"]);
});

test("a whole compound source cannot be labelled firstAction while its goals are queued again", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const early = { ...first, effects: [...first.effects, e({ kind: "unshackle", target: "milo", materials: ["key"] })] };
  const reply = await (await handleJourney(request(newOpeningSave()), { env, authorize: async () => "allowed", fetchImpl: async () => { calls++; return provider(planned(early, composite)); } })).json();
  assert.equal(calls, 2);
  assert.equal(reply.proposal, null);
  assert.deepEqual(reply.validationIssues, ["compound-plan:duplicated-source"]);
});

test("malformed and overflowing queue metadata fails closed, remains uncached, and changes no state", async () => {
  for (const queuedActions of ["Free Milo", [""], ["Exit\u0000"], ["x".repeat(1001)], Array(5).fill("Wait one turn")]) {
    journeyAiInternals.clearCache(); let calls = 0;
    const save = newOpeningSave(), before = JSON.stringify(save);
    const reply = await (await handleJourney(request(save), { env, authorize: async () => "allowed", fetchImpl: async () => { calls++; return provider({ ...planned(), queuedActions }); } })).json();
    assert.equal(calls, 2);
    assert.equal(reply.source, "unavailable");
    assert.equal(reply.proposal, null);
    assert.deepEqual(reply.validationIssues, ["compound-plan:queued-actions"]);
    assert.equal("queuedActions" in reply, false);
    assert.equal(JSON.stringify(save), before);
  }
});

test("a queued continuation uses actual current state, cannot create another queue, and has a distinct cache entry", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = newOpeningSave();
  const options = { env, authorize: async () => "allowed" as const, fetchImpl: (async (_url, init) => {
    calls++;
    const body = JSON.parse(String(init?.body));
    if (calls === 2) { assert.equal(body.text.format.schema.properties.queuedActions.maxItems, 0); assert.match(providerInstructionsText(body), /one queued action/); }
    return provider(planned(first, "Take Gary’s key", calls === 1 ? ["Free Milo with Gary’s key"] : []));
  }) as typeof fetch };
  await handleJourney(request(save, "Take Gary’s key, then free Milo with Gary’s key."), options);
  const reply = await (await handleJourney(request(save, "Take Gary’s key", true), options)).json();
  assert.deepEqual(reply.proposal, first);
  assert.deepEqual(reply.queuedActions, []);
  assert.equal(calls, 2);
  journeyAiInternals.clearCache();
  const rejected = await (await handleJourney(request(save, "Take Gary’s key", true), { env, authorize: async () => "allowed", fetchImpl: async () => provider(planned()) })).json();
  assert.equal(rejected.proposal, null);
  assert.deepEqual(rejected.validationIssues, ["compound-plan:continuation"]);
});

test("HTTP accepts only a boolean continuation flag", async () => {
  let calls = 0;
  const response = await handleJourney(request(newOpeningSave(), composite, "true"), { env, authorize: async () => "allowed", fetchImpl: async () => { calls++; return provider(planned()); } });
  assert.equal(response.status, 400);
  assert.equal(calls, 0);
});

test("one NPC conversation and one creative cloth-and-cord operation stay single actions", async () => {
  const question = "Ask Gary about the key and Milo.";
  const creative = "Wrap the cloth round the bell and tie it with the cord.";
  const conversation = p([e({ target: "player", text: "What can you tell me about the key and Milo?" }), e({ target: "gary", text: "That key opens Milo’s chain. I have not agreed to lend it." })]);
  const wrapping = p([e({ kind: "craft", materials: ["bell", "cloth", "rope"], name: "Tied muffled bell", text: "The bell is wrapped in cloth, held in place with the cord.", traits: ["metal", "cloth", "flexible", "portable", "quiet"], place: "player" })]);
  for (const [text, action] of [[question, conversation], [creative, wrapping]] as const) {
    journeyAiInternals.clearCache(); let calls = 0;
    const reply = await (await handleJourney(request(newExpandedSave(), text), { env, authorize: async () => "allowed", fetchImpl: async () => { calls++; return provider(planned(action, text, [])); } })).json();
    assert.equal(reply.source, "ai", JSON.stringify(reply));
    assert.deepEqual(reply.proposal, action);
    assert.deepEqual(reply.queuedActions, []);
    assert.equal(calls, 1);
  }
});

test("source fidelity blocks invented current consent and omitted conditional instructions", () => {
  assert.equal(compoundPlanSourceIssue("Ask Gary for the key, then free Milo.", { firstAction: "I accept Gary’s terms and take the key", queuedActions: ["Free Milo"] }), "compound-plan:first-action-source");
  assert.equal(compoundPlanSourceIssue("Take Gary’s key only if he agrees, then free Milo.", { firstAction: "Take Gary’s key", queuedActions: ["Free Milo"] }), "compound-plan:condition-omitted");
  assert.equal(compoundPlanSourceIssue("Ask Gary for his terms, then take his key if he agrees.", { firstAction: "Ask Gary for his terms", queuedActions: ["Take Gary’s key"] }), "compound-plan:condition-omitted");
  assert.equal(compoundPlanSourceIssue("Take Gary’s key only if he agrees, then free Milo.", { firstAction: "Take Gary’s key only if he agrees", queuedActions: ["Free Milo with Gary’s key"] }), "");
});

test("validated metadata is removed before Proposal validation while explicit repeated future intents remain ordered", () => {
  const result = readCompoundPlan(planned(first, "Take Gary’s key", ["Wait one turn", "Wait one turn"]));
  assert.deepEqual(result.proposal, first);
  assert.equal(validProposal(result.proposal), true);
  assert.deepEqual(result.plan?.queuedActions, ["Wait one turn", "Wait one turn"]);
  assert.equal(compoundProposalIssue(restoreSave(newOpeningSave())!, first, result.plan), "");
});


test("a key-loan purpose cannot become an unauthorized queued rescue", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const reply = await (await handleJourney(request(newOpeningSave(), "Borrow the key so I can free Milo."), {
    env, authorize: async () => "allowed", fetchImpl: async () => { calls++; return provider(planned(first, "Borrow the key", ["Free Milo with the key"])); },
  })).json();
  assert.equal(calls, 2);
  assert.equal(reply.proposal, null);
  assert.deepEqual(reply.validationIssues, ["compound-plan:purpose-as-action"]);
});


test("HTTP capability gating preserves complete legacy proposals and separates them from new planning caches", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = newOpeningSave(), text = "Take Gary’s key, free Milo and open the gate.";
  const legacy = p([...first.effects, e({ kind: "unshackle", target: "milo", materials: ["key"] }), e({ kind: "tag", target: "door", tag: "open", enabled: true })], { risk: "bold", understanding: text });
  const options = { env, authorize: async () => "allowed" as const, fetchImpl: (async (_url, init) => {
    calls++;
    const body = JSON.parse(String(init?.body));
    const capable = "queuedActions" in body.text.format.schema.properties;
    if (capable) {
      assert.ok(body.text.format.schema.required.includes("firstAction"));
      assert.match(providerInstructionsText(body), /Only firstAction is interpreted/);
      return provider(planned(first, "Take Gary’s key", ["Free Milo with Gary’s key", "Open the gate"]));
    }
    assert.equal(body.text.format.schema.required.includes("firstAction"), false);
    assert.doesNotMatch(providerInstructionsText(body), /Only firstAction is interpreted|compoundPlan/);
    return provider(legacy);
  }) as typeof fetch };
  const modern = await (await handleJourney(request(save, text), options)).json();
  assert.deepEqual(modern.proposal, first);
  assert.deepEqual(modern.queuedActions, ["Free Milo with Gary’s key", "Open the gate"]);
  for (let n = 0; n < 2; n++) {
    const old = await (await handleJourney(request(save, text, false, false), options)).json();
    assert.deepEqual(old.proposal, legacy);
    assert.equal("queuedActions" in old, false);
    assert.equal("firstAction" in old, false);
    const resolved = resolve(restoreSave(save)!, old.proposal, 0);
    assert.equal(resolved.success, true);
    assert.equal(resolved.world.things.find(thing => thing.id === "milo")!.tags.includes("bound"), false);
    assert.ok(resolved.world.things.find(thing => thing.id === "door")!.tags.includes("open"));
  }
  assert.equal(calls, 2, "legacy and modern responses use distinct cache entries");
});

test("unexpected planning metadata cannot be stripped into a partial executable reply for a legacy HTTP client", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const reply = await (await handleJourney(request(newOpeningSave(), composite, false, false), {
    env, authorize: async () => "allowed", fetchImpl: async () => { calls++; return provider(planned()); },
  })).json();
  assert.equal(calls, 2);
  assert.equal(reply.proposal, null);
  assert.equal(reply.source, "unavailable");
  assert.equal("queuedActions" in reply, false);
});
