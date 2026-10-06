import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import { aiContext, checkProposal, resolve, restoreSave, travelProposal, type Save, type World } from "../app/living-dungeon/journey/engine";
import { newDeeperSave, newHeartSave, newCampaignSave } from "../app/living-dungeon/journey/side-trip";
import { hasIronClasp, restraintDescription, restraintLabel } from "../app/living-dungeon/journey/restraint-description";
import { chosenThudRelease, thudReleaseContext, unspecifiedThudRelease } from "../app/living-dungeon/journey/thud-release";
import { groundedRelease } from "../app/living-dungeon/journey/release-interpretation";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { compactSave } from "../app/living-dungeon/journey/save-archive";
import { readJourney } from "../app/living-dungeon/journey/journal-memory";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { effect as e, proposal as p, loan, rescue, open } from "./fixtures/journey";
import { expandedStep } from "./fixtures/expanded-journey";
import { campaignSceneSave } from "./fixtures/campaign";

const snapshots = new Map<string, Save>();
function pensSave(kind: "deeper" | "heart" | "campaign" = "heart"): Save {
  if (snapshots.has(kind)) return structuredClone(snapshots.get(kind)!);
  let save = kind === "deeper" ? newDeeperSave() : kind === "heart" ? newHeartSave() : newCampaignSave();
  if (kind === "campaign") save = campaignSceneSave("pens");
  else {
    const step = (action: ReturnType<typeof p>) => { save = expandedStep(save, action); };
    const go = (room: number) => step(travelProposal(restoreSave(save)!, room));
    step(loan); step(rescue); go(1);
    step(p([e({ kind: "move", target: "hammer", place: "player" })]));
    step(p([e({ kind: "repair", target: "stores-door", materials: ["stores-boards"] })]));
    go(2); step(open("archive-door")); go(3); step(open("echo-door")); go(7);
  }
  snapshots.set(kind, structuredClone(save));
  return structuredClone(save);
}
const thud = (world: World) => world.things.find(t => t.id === "thud")!;
const release = (id = "pens-bar") => p([e({ kind: "unshackle", target: "thud", materials: [id] })], { risk: "bold", understanding: "Force Thud’s iron clasp with the chosen tool." });
const generic = (id?: string) => p([e({ kind: "tag", target: "thud", tag: "bound", enabled: false, materials: id ? [id] : [] })], { risk: "bold" });

for (const kind of ["deeper", "heart", "campaign"] as const) test(`${kind}: the actual loose pry bar frees Thud and persists without extra consent or rewards`, () => {
  const save = pensSave(kind), before = restoreSave(save)!, original = JSON.stringify(save), action = release();
  assert.equal(before.things.find(t => t.id === "pens-bar")!.place, "entry");
  const checked = checkProposal(before, action);
  assert.equal(checked.ok, true, checked.reason); assert.ok(checked.chance < 100);
  const result = resolve(before, action, 0), after = result.world;
  assert.equal(result.success, true); assert.equal(after.turn, before.turn + 1);
  assert.equal(thud(after).tags.includes("bound"), false);
  assert.equal(thud(after).tags.includes("friendly"), false);
  assert.equal(thud(after).room, 7); assert.equal(after.thudHome, undefined);
  assert.equal(after.things.find(t => t.id === "pens-harness")!.place, "thud");
  assert.equal(after.things.find(t => t.id === "pens-bar")!.place, "player");
  assert.ok(result.changes.some(line => /Thud.*clasp.*Loose iron pry bar/.test(line)));
  const turn = stageRoomTurn(before, action, result);
  assert.match(turn.beats.find(beat => beat.kind === "free" && beat.target === "thud")!.text, /Clasp forced open.*Loose iron pry bar/);
  const saved = expandedStep(save, action), loaded = restoreSave(saved)!;
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(saved)))), loaded);
  assert.ok(readJourney(saved)!.memory.events.some(event => event.subjects.includes("thud") && /freed/.test(event.text)));
  assert.equal(checkProposal(loaded, action).ok, false);
  assert.equal(JSON.stringify(save), original);
});

test("a failed clasp attempt spends a turn, retains the gathered bar and leaves Thud captive", () => {
  const before = restoreSave(pensSave())!, result = resolve(before, release(), 99);
  assert.equal(result.success, false); assert.equal(result.world.turn, before.turn + 1);
  assert.equal(thud(result.world).tags.includes("bound"), true);
  assert.equal(result.world.things.find(t => t.id === "pens-bar")!.place, "player");
  assert.equal(result.world.things.find(t => t.id === "pens-bar")!.tags.includes("broken"), false);
  assert.match(result.changes.join(" "), /Thud’s clasp stays shut/);
  assert.equal(result.world.things.find(t => t.id === "pens-harness")!.place, "thud");
  assert.ok(result.world.alert > before.alert);
});

for (const condition of ["wrong key", "broken", "burning", "remote", "owned", "attached", "absent", "unsupported", "sword", "bound player", "two tools", "no tool"] as const) test(`chosen Thud release rejects ${condition} without borrowing a spare tool`, () => {
  const world = restoreSave(pensSave())!, bar = world.things.find(t => t.id === "pens-bar")!, action = release();
  if (condition === "wrong key") { const key = world.things.find(t => t.id === "key")!; key.place = "player"; key.room = "party"; action.effects[0].materials = ["key"]; }
  if (condition === "broken" || condition === "burning") bar.tags.push(condition);
  if (condition === "remote") bar.room = 6;
  if (condition === "owned") bar.place = "thud";
  if (condition === "attached") world.attachments.push({ material: "pens-bar", target: "pens-exit", mode: "brace" });
  if (condition === "absent") world.things = world.things.filter(t => t.id !== "pens-bar");
  if (condition === "unsupported") action.effects[0].materials = ["pens-harness"];
  if (condition === "sword") action.effects[0].materials = ["equipped-sword"];
  if (condition === "bound player") world.things.find(t => t.id === "player")!.tags.push("bound");
  if (condition === "two tools") action.effects[0].materials.push("hammer");
  if (condition === "no tool") action.effects[0].materials = [];
  const original = JSON.stringify(world), checked = checkProposal(world, action);
  assert.equal(checked.ok, false); assert.equal(JSON.stringify(world), original);
  if (condition === "wrong key") assert.match(checked.reason, /Milo.*not Thud/);
});

test("forcing Thud's clasp stays bold; the selected carried metal tool works without a pry bar", () => {
  const world = restoreSave(pensSave())!;
  assert.match(checkProposal(world, { ...release(), risk: "safe" }).reason, /Thud.*bold/);
  world.things = world.things.filter(t => t.id !== "pens-bar");
  const result = resolve(world, release("hammer"), 0);
  assert.equal(result.success, true); assert.equal(thud(result.world).tags.includes("bound"), false);
  assert.equal(result.world.things.find(t => t.id === "hammer")!.place, "player");
});

test("restraint context is read-only and a later real rope binding is never presented or released as a clasp", () => {
  let world = restoreSave(pensSave())!; const original = JSON.stringify(world);
  assert.equal(restraintLabel(world, thud(world)), "Iron clasp");
  assert.match(aiContext(world).things.find(t => t.id === "thud")!.description, /Iron key does not fit/);
  assert.ok(thudReleaseContext(world)!.tools.some(tool => tool.id === "pens-bar"));
  assert.equal(JSON.stringify(world), original);
  world = resolve(world, release(), 0).world;
  const rope = world.things.find(t => t.id === "rope")!; rope.room = "party"; rope.place = "player";
  world = resolve(world, p([e({ kind: "tag", target: "thud", tag: "bound", enabled: true, materials: ["rope"] })], { risk: "uncertain" }), 0).world;
  assert.equal(hasIronClasp(world, thud(world)), false); assert.equal(restraintLabel(world, thud(world)), "Bound");
  assert.equal(thudReleaseContext(world), undefined);
  assert.match(restraintDescription(world, thud(world))!, /Coil of rope/);
  assert.equal(checkProposal(world, release()).ok, false);
  const grounded = groundedRelease(world, generic(), "Untie Thud and keep the rope.");
  assert.equal(grounded.effects[0].kind, "detach"); assert.equal(grounded.effects[0].target, "rope");
  assert.equal(unspecifiedThudRelease(world, grounded), false);
  world = resolve(world, grounded, 0).world;
  assert.equal(thud(world).tags.includes("bound"), false); assert.equal(world.things.find(t => t.id === "rope")!.place, "player");
});

test("fresh generic output retains its explicit tool, while historical generic releases keep their original safe semantics", () => {
  let world = restoreSave(pensSave())!;
  const fresh = chosenThudRelease(world, generic("key"));
  assert.equal(fresh.effects[0].kind, "unshackle"); assert.deepEqual(fresh.effects[0].materials, ["key"]);
  assert.equal(checkProposal(world, fresh).ok, false);
  assert.equal(unspecifiedThudRelease(world, generic()), true);
  world = resolve(world, p([e({ kind: "move", target: "pens-bar", place: "player" })]), 0).world;
  const historical = { ...generic(), risk: "safe" as const };
  assert.equal(checkProposal(world, historical).chance, 100);
  assert.equal(thud(resolve(world, historical, 0).world).tags.includes("bound"), false);
  assert.equal(unspecifiedThudRelease(world, chosenThudRelease(world, generic("pens-bar"))), false);
});

for (const mode of ["exact action", "generic explicit tool", "missing method"] as const) test(`AI provider seam handles Thud: ${mode}`, async () => {
  journeyAiInternals.clearCache(); const save = pensSave(); let calls = 0;
  const response = await handleJourney(new Request("https://delveworn.app/api/living-dungeon/journey", {
    method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" },
    body: JSON.stringify({ save, text: "Force Thud's clasp open with the loose iron pry bar.", requestId: `thud-${mode.replaceAll(" ", "-")}` })
  }), { env: { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test" }, authorize: async () => "allowed", fetchImpl: async (_url, init) => {
    calls++; const body = JSON.parse(String(init?.body));
    assert.match(providerInstructionsText(body), /unshackle\(target:thud/);
    const input = JSON.parse(providerInputText(body));
    assert.equal(input.world.thudRelease.restraint, "iron clasp");
    assert.ok(input.world.thudRelease.tools.some((tool: { id: string }) => tool.id === "pens-bar"));
    if (calls === 2) assert.match(providerInstructionsText(body), /Thud.*exact metal tool|Thud.*specific metal tool/);
    const proposal = mode === "missing method" && calls === 1 ? generic() : mode === "generic explicit tool" ? generic("pens-bar") : release();
    return Response.json({ status: "completed", output_text: JSON.stringify(proposal) });
  } });
  const reply = await response.json();
  assert.equal(reply.source, "ai"); assert.equal(reply.proposal.status, "ready", JSON.stringify(reply));
  assert.equal(reply.proposal.effects[0].kind, "unshackle"); assert.equal(reply.proposal.effects[0].target, "thud");
  assert.deepEqual(reply.proposal.effects[0].materials, ["pens-bar"]);
  assert.equal(calls, mode === "missing method" ? 2 : 1);
  assert.equal(thud(resolve(restoreSave(save)!, reply.proposal, 0).world).tags.includes("bound"), false);
});

test("AI wrong-key repair cannot fall back to the real bar or a carried hammer", async () => {
  journeyAiInternals.clearCache(); const save = pensSave(); let calls = 0;
  const response = await handleJourney(new Request("https://delveworn.app/api/living-dungeon/journey", {
    method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" },
    body: JSON.stringify({ save, text: "Use Milo's iron key to open Thud's clasp.", requestId: "thud-wrong-key" })
  }), { env: { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test" }, authorize: async () => "allowed", fetchImpl: async () => {
    calls++; return Response.json({ status: "completed", output_text: JSON.stringify(generic("key")) });
  } });
  const reply = await response.json();
  assert.equal(calls, 2); assert.equal(reply.source, "ai");
  assert.equal(reply.proposal.status, "clarify"); assert.deepEqual(reply.proposal.effects, []);
  assert.match(reply.proposal.reason, /Milo.*not Thud/);
  assert.equal(thud(restoreSave(save)!).tags.includes("bound"), true);
});
