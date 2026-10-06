import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import assert from "node:assert/strict";
import test from "node:test";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { hasDialogueDirection, hasUnsupportedPassageClaim, isConversation, repairDialogue } from "../app/living-dungeon/journey/dialogue";
import { newSave, restoreSave, resolve, walkingSave, type Proposal } from "../app/living-dungeon/journey/engine";
import { effect, proposal, loan, fixture } from "./fixtures/journey";

const question = effect({ target: "player", text: "What do you want in exchange for freeing Milo?" });
const bad = proposal([question, effect({ text: "State his terms for Milo's release." })]);
const good = proposal([question, effect({ text: "Promise to bring my key back before you leave. I need to keep this job." })]);
const request = (save = newSave()) => new Request("https://delveworn.app/api/living-dungeon/journey", {
  method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" },
  body: JSON.stringify({ save, text: question.text, requestId: "dialogue-regression-test" }),
});
const provider = (p: Proposal) => Response.json({ status: "completed", output_text: JSON.stringify(p) });
const options = { env: { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test" }, authorize: async () => "allowed" as const };

test("writing directions are caught without banning real dialogue or altering historical replay", () => {
  for (const text of ["State his terms for Milo's release.", "Explain her conditions.", "Reply with his demands.", "The character should explain his terms."])
    assert.equal(hasDialogueDirection(proposal([effect({ text })])), true, text);
  for (const text of ["Give me that cheese.", "Tell Milo to wait here.", "I want my key back.", "No. I cannot risk my job."])
    assert.equal(hasDialogueDirection(proposal([effect({ text })])), false, text);
  const save = newSave(); save.entries.push({ proposal: bad, roll: 0 });
  const restored = restoreSave(save)!;
  assert.equal(restored.turn, 1, "already-saved flawed dialogue must not corrupt the expedition");
  assert.equal(restored.things.find(t => t.id === "milo")!.tags.includes("bound"), true);
  assert.deepEqual(restored.agreements, []);
  assert.equal(isConversation(good), true); assert.equal(isConversation(loan), false);
});

test("dialogue repair cannot change mechanics, consent or the player's speech", () => {
  assert.deepEqual(repairDialogue(bad, good), good);
  assert.equal(repairDialogue(bad, { ...good, risk: "bold" }), null);
  assert.equal(repairDialogue(bad, loan), null);
  assert.equal(repairDialogue(bad, { ...good, effects: [...good.effects, effect({ kind: "move", target: "key", place: "player" })] }), null);
  assert.equal(repairDialogue(bad, { ...good, effects: [effect({ target: "player", text: "I promise anything." }), good.effects[1]] }), null);
});

test("one bounded AI rewrite turns the reported bug into speech before preview, with no game mutation", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = newSave(), before = JSON.stringify(save);
  const fetchImpl = (async (_url: unknown, init: RequestInit) => {
    const body = JSON.parse(String(init.body)); calls++;
    assert.equal(body.store, false);
    if (calls === 2) {
      assert.match(providerInstructionsText(body), /REWRITE ONLY/);
      assert.deepEqual(JSON.parse(providerInputText(body)).draft, bad);
    }
    return provider(calls === 1 ? bad : good);
  }) as typeof fetch;
  const reply = await (await handleJourney(request(save), { ...options, fetchImpl })).json();
  assert.equal(calls, 2); assert.deepEqual(reply.proposal, good); assert.equal(reply.source, "ai");
  assert.equal(JSON.stringify(save), before);
  const after = resolve(restoreSave(save)!, reply.proposal, 0).world;
  assert.equal(after.things.find(t => t.id === "milo")!.tags.includes("bound"), true);
  assert.equal(after.things.find(t => t.id === "key")!.place, "gary");
  assert.equal(after.garyPermission, false); assert.deepEqual(after.agreements, []);
  await handleJourney(request(save), { ...options, fetchImpl });
  assert.equal(calls, 2, "only the repaired proposal is cached");
});

test("bad or mechanically different rewrites remain unplayable and are not cached", async () => {
  for (const second of [bad, loan]) {
    journeyAiInternals.clearCache(); let calls = 0; const save = newSave();
    const fetchImpl = (async () => provider(++calls % 2 ? bad : second)) as typeof fetch;
    const reply = await (await handleJourney(request(save), { ...options, fetchImpl })).json();
    assert.equal(calls, 2); assert.equal(reply.proposal, null); assert.equal(reply.source, "unavailable");
    assert.deepEqual(reply.validationIssues, ["dialogue-direction"]);
    await handleJourney(request(save), { ...options, fetchImpl }); assert.equal(calls, 4);
  }
});


test("the AI endpoint accepts a walking journal and sees the actual floor position without advancing time", async () => {
  journeyAiInternals.clearCache();
  const save = walkingSave(newSave(), { left: 75, top: 84 }), original = JSON.stringify(save);
  const fetchImpl = (async (_url: unknown, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    const context = JSON.parse(providerInputText(body)).world;
    assert.equal(context.turn, 0);
    assert.deepEqual(context.navigation.point, { left: 75, top: 84 });
    assert.equal(context.things.find((t: { id: string }) => t.id === "player").place, "gate");
    return provider(good);
  }) as typeof fetch;
  const response = await handleJourney(request(save), { ...options, fetchImpl });
  assert.equal(response.status, 200);
  const reply = await response.json(); assert.equal(reply.source, "ai"); assert.equal(reply.revision, 0);
  assert.equal(JSON.stringify(save), original);
});


test("Witness permission in dialogue cannot contradict the actual success branch or change saved history", async () => {
  const save = fixture(2), world = restoreSave(save)!;
  const misleading = proposal([effect({target:"player",text:"Witness, why are you still guarding the door?"}), effect({target:"witness",text:"Your word is sufficient for passage; I will permit you and Milo through while you keep it."})]);
  assert.equal(hasUnsupportedPassageClaim(world, misleading), true);
  const honest = {...misleading, effects:[misleading.effects[0],effect({target:"witness",text:"The gate is still closed. Ask me to open it, and we can settle whether I let you pass."})]};
  assert.equal(hasUnsupportedPassageClaim(world, honest), false);
  const actual = proposal([effect({kind:"tag",target:"witness",tag:"friendly",enabled:true}),effect({kind:"tag",target:"archive-door",tag:"open",enabled:true}),misleading.effects[1]],{risk:"uncertain"});
  assert.equal(hasUnsupportedPassageClaim(world, actual), false);
  assert.equal(resolve(world, actual,0).world.things.find(t=>t.id==="archive-door")!.tags.includes("open"),true);
  assert.equal(hasUnsupportedPassageClaim(world,proposal([effect({target:"witness",text:"If you bring me something interesting, I will let you pass."})])), false);
  journeyAiInternals.clearCache(); let calls=0;
  const reply=await (await handleJourney(request(save),{...options,fetchImpl:(async()=>provider(++calls===1?misleading:honest)) as typeof fetch})).json();
  assert.equal(calls,2); assert.deepEqual(reply.proposal,honest);
  assert.equal(resolve(world,reply.proposal,0).world.things.find(t=>t.id==="archive-door")!.tags.includes("open"),false);
  const historical={...save,entries:[...save.entries,{proposal:misleading,roll:0}]};
  assert.equal(restoreSave(historical)!.turn,world.turn+1,"old dialogue continues to replay without gaining permission");
  journeyAiInternals.clearCache();
  const rejected=await (await handleJourney(request(save),{...options,fetchImpl:(async()=>provider(misleading)) as typeof fetch})).json();
  assert.equal(rejected.proposal,null); assert.deepEqual(rejected.validationIssues,["unsupported-passage"]);
});
