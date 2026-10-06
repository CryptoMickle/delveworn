import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { checkProposal, resolve, restoreSave, newLivingSave, type Save, type World } from "../app/living-dungeon/journey/engine";
import { newOpeningSave, newHeartSave } from "../app/living-dungeon/journey/side-trip";
import { EQUIPPED_SWORD, equippedSwordAvailable, openingChainContext } from "../app/living-dungeon/journey/unshackle";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import { compactSave } from "../app/living-dungeon/journey/save-archive";
import { groundedContext, readJourney } from "../app/living-dungeon/journey/journal-memory";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { effect as e, proposal as p, loan, fixture } from "./fixtures/journey";
import { openingAtStores } from "./fixtures/opening-playthrough";
import { chosenReleaseSave } from "./fixtures/chosen-release";

const get = (w: World, id: string) => w.things.find(t => t.id === id)!;
const force = (id: string) => p([e({ kind: "unshackle", target: "milo", materials: [id] })], { risk: "bold" });
const nearMilo = (w: World) => {
  const layout = roomLayout(w), player = layout.pointFor("player"), milo = layout.pointFor("milo");
  assert.ok(Math.hypot(player.left - milo.left, player.top - milo.top) < 25);
};

for (const id of [EQUIPPED_SWORD, "planks"]) test(`opening ${id} is a risky physical release with no key substitution`, () => {
  const save = newOpeningSave(), before = restoreSave(save)!, action = force(id), original = JSON.stringify(before);
  const checked = checkProposal(before, action);
  assert.equal(checked.ok, true); assert.ok(checked.chance > 0 && checked.chance < 100);
  assert.equal(checkProposal(before, { ...action, risk: "safe" }).ok, false);
  assert.equal(checkProposal(before, { ...action, risk: "uncertain" }).ok, false);
  const result = resolve(before, action, 0), after = result.world;
  assert.equal(result.success, true); assert.equal(after.turn, before.turn + 1);
  assert.equal(get(after, "milo").tags.includes("bound"), false);
  assert.equal(get(after, "key").place, "gary");
  assert.equal(after.things.some(t => t.id === EQUIPPED_SWORD), false);
  assert.equal(equippedSwordAvailable(after), true);
  assert.deepEqual(after.combat, before.combat);
  const playback = stageRoomTurn(before, action, result), freed = playback.beats.find(beat => beat.kind === "free")!;
  assert.match(freed.text, id === EQUIPPED_SWORD ? /Chain forced open · your equipped sword/ : /Chain forced open · Loose planks/);
  nearMilo(freed.frame!);
  assert.equal(playback.beats.some(beat => beat.kind === "transfer" && beat.target === EQUIPPED_SWORD), false);
  assert.equal(get(after, "planks").place, id === "planks" ? "player" : "table");
  const next: Save = { ...save, entries: [{ proposal: action, roll: 0 }] };
  assert.deepEqual(restoreSave(next), after);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(next)))), after);
  const event = readJourney(next)!.memory.events.find(event => event.kind === "rescue")!;
  assert.match(event.text, id === EQUIPPED_SWORD ? /with your equipped sword/ : /with Loose planks/);
  assert.deepEqual(event.subjects, ["player", "milo", id]);
  assert.equal(JSON.stringify(before), original, "previews and execution leave input unchanged");
  const pocketed = resolve(before, loan, 0).world;
  const stillChosen = resolve(pocketed, action, 0);
  assert.equal(get(stillChosen.world, "key").place, "player");
  assert.match(stillChosen.changes.join(" "), id === EQUIPPED_SWORD ? /with your equipped sword/ : /with Loose planks/);
  assert.doesNotMatch(stillChosen.changes.join(" "), /unlock.*with Iron key/);
});

for (const id of [EQUIPPED_SWORD, "planks"]) test(`failed ${id} attempt reaches Milo and preserves its actual cost on replay`, () => {
  const save = newOpeningSave(), before = restoreSave(save)!, action = force(id);
  const result = resolve(before, action, 99), after = result.world;
  assert.equal(result.success, false); assert.equal(after.turn, 1); assert.equal(after.alert, 1);
  assert.equal(get(after, "milo").tags.includes("bound"), true);
  assert.equal(get(after, "key").place, "gary");
  assert.equal(after.things.some(t => t.id === EQUIPPED_SWORD), false);
  assert.equal(equippedSwordAvailable(after), true);
  assert.equal(get(after, "planks").tags.includes("broken"), id === "planks");
  assert.equal(get(after, "planks").place, id === "planks" ? "player" : "table");
  assert.equal(after.opening!.gary.state, "warned");
  const playback = stageRoomTurn(before, action, result), miss = playback.beats.find(beat => beat.kind === "miss")!;
  assert.match(miss.text, id === EQUIPPED_SWORD ? /sword slips/ : /planks splinter/);
  nearMilo(miss.frame!);
  assert.equal(playback.beats.some(beat => beat.kind === "free"), false);
  const next: Save = { ...save, entries: [{ proposal: action, roll: 99 }] };
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(next)))), after);
  assert.equal(readJourney(next)!.memory.events.some(event => event.kind === "rescue"), false);
  if (id === "planks") assert.equal(checkProposal(after, action).ok, false, "splintered boards cannot be reused intact");
});

for (const condition of ["disarmed", "bound", "defeated", "absent"] as const) test(`equipped sword release rejects a ${condition} player without falling back to a key`, () => {
  const w = resolve(restoreSave(newOpeningSave())!, loan, 0).world;
  if (condition === "disarmed") w.combat = { health: {}, disarmed: ["player"], engaged: [], surrendered: [], openingTurn: null };
  if (condition === "defeated") w.combat = { health: { player: 0 }, disarmed: [], engaged: [], surrendered: [], openingTurn: null };
  if (condition === "bound") get(w, "player").tags.push("bound");
  if (condition === "absent") get(w, "player").room = 1;
  assert.equal(equippedSwordAvailable(w), false);
  assert.equal(openingChainContext(w)!.equippedSword.available, false);
  assert.equal(checkProposal(w, force(EQUIPPED_SWORD)).ok, false);
});

for (const condition of ["broken", "burning", "occupied", "held by Gary", "remote"] as const) test(`the opening plank must be a real available object: ${condition}`, () => {
  const w = restoreSave(newOpeningSave())!, plank = get(w, "planks");
  if (condition === "broken" || condition === "burning") plank.tags.push(condition);
  if (condition === "occupied") w.attachments.push({ material: "planks", target: "door", mode: "brace" });
  if (condition === "held by Gary") plank.place = "gary";
  if (condition === "remote") plank.room = 1;
  assert.equal(openingChainContext(w)!.loosePlanks.available, false);
  assert.equal(checkProposal(w, force("planks")).ok, false);
});

test("equipment cannot become a crafting ingredient, a collected object or an improvised inventory weapon", () => {
  const w = restoreSave(newOpeningSave())!;
  for (const effect of [
    e({ kind: "move", target: EQUIPPED_SWORD, place: "player" }),
    e({ kind: "craft", name: "Sword lever", text: "A sword with boards.", materials: [EQUIPPED_SWORD, "planks"], traits: ["metal", "wooden", "portable", "tool"], place: "player" }),
    e({ kind: "strike", target: "gary", materials: [EQUIPPED_SWORD] }),
    e({ kind: "unshackle", target: "milo", materials: [EQUIPPED_SWORD, "key"] }),
  ]) assert.equal(checkProposal(w, p([effect], { risk: "bold" })).ok, false);
  assert.equal(checkProposal(w, p([e({ kind: "strike", target: "gary" })], { risk: "bold" })).ok, true, "normal combat still uses the real equipped sword");
  assert.equal(checkProposal(w, force("bell")).ok, false, "a brass bell is not automatically a pry tool");
});

test("older journeys do not acquire the equipment or plank exceptions", () => {
  for (const save of [newLivingSave(), newHeartSave()]) {
    const w = restoreSave(save)!;
    assert.equal(openingChainContext(w), undefined);
    assert.equal(checkProposal(w, force(EQUIPPED_SWORD)).ok, false);
    assert.equal(checkProposal(w, force("planks")).ok, false);
    assert.equal("chainRelease" in groundedContext(w, readJourney(save)!.memory, "my sword"), false);
  }
});

const actualRequests = [
  [EQUIPPED_SWORD, "Work the tip of my sword into a chain link away from Milo’s wrist and twist the blade as a lever to force the link open."],
  ["planks", "Wedge the narrow edge of a loose plank into a chain link away from Milo’s wrist and use the plank as a lever to force the link open."],
] as const;
for (const [id, text] of actualRequests) test(`the recorded ${id} request receives its executable capability and no mandatory recipe`, async () => {
  journeyAiInternals.clearCache(); const save = newOpeningSave(); let calls = 0;
  const response = await handleJourney(new Request("https://delveworn.app/api/living-dungeon/journey", { method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" }, body: JSON.stringify({ save, text, requestId: `opening-${id}` }) }), {
    env: { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test" }, authorize: async () => "allowed",
    fetchImpl: async (_url, init) => {
      calls++; const body = JSON.parse(String(init?.body)), context = JSON.parse(providerInputText(body)).world;
      assert.match(providerInstructionsText(body), /CAN be used as a lever/);
      assert.match(providerInstructionsText(body), /No mandatory bell-and-plank recipe/);
      assert.match(providerInstructionsText(body), /Preserve the requested sword or boards even if a key is available/);
      assert.equal(context.chainRelease.equippedSword.id, EQUIPPED_SWORD);
      assert.equal(context.chainRelease.equippedSword.available, true);
      assert.equal(context.chainRelease.equippedSword.inventoryObject, false);
      assert.equal(context.chainRelease.loosePlanks.available, true);
      return Response.json({ status: "completed", output_text: JSON.stringify(force(id)) });
    }
  });
  const reply = await response.json(); assert.equal(calls, 1); assert.equal(reply.proposal.status, "ready");
  assert.deepEqual(reply.proposal.effects[0].materials, [id]);
  assert.equal(checkProposal(restoreSave(save)!, reply.proposal).ok, true);
});

test("pre-change world fingerprints stay identical for historical releases and existing v16 journeys", () => {
  // These hashes describe saved v16 journeys from before the optional reserve cohort.
  const historicalOpening = (save: Save): Save => {
    assert.equal(save.version, 16);
    const historical = structuredClone(save); delete historical.echoReserveVersion;
    return historical;
  };
  const cases: Array<[Save, string]> = [
    [fixture(3), "55858e04a843541a347904dcdf50f58094e66720f2401a735a749841c2914a0a"],
    [chosenReleaseSave(), "3cbf3e595d1be3661c3cc4d644475210bb74ce124aabc3b46e9fb2a265387929"],
    [historicalOpening(openingAtStores("loan")), "c8443fe25daa531d60ac70398af94b0be4f8fce2523f8278a1d0debf1de3d353"],
    [historicalOpening(openingAtStores("improvised-tool")), "a719baf7938078fbe6a171f9b9b131149ff2a2cb14bea61a1063ce44939bd6e0"],
    [historicalOpening(openingAtStores("combat")), "3b2f02f643241137a819c3672411152d4dbc7bac132b10637b3cbf9b7f13066f"],
  ];
  for (const [save, hash] of cases) {
    const fixed = JSON.parse(JSON.stringify(save), (key, value) => key === "runId" ? "chain-tools-replay" : value);
    const world = restoreSave(fixed); assert.ok(world);
    assert.equal(world.echoReserve, undefined);
    assert.equal(createHash("sha256").update(JSON.stringify(world)).digest("hex"), hash);
  }
});
