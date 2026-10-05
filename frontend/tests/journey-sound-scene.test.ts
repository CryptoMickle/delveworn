import assert from "node:assert/strict";
import test from "node:test";
import { initialWorld, resolve, type Thing, type World } from "../app/living-dungeon/journey/engine";
import { combatProposal } from "../app/living-dungeon/journey/combat";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { type RoomBeat } from "../app/living-dungeon/journey/room-events";
import { roomAmbience, soundForBeat } from "../app/living-dungeon/journey/sound-scene";
import { effect, proposal, loan } from "./fixtures/journey";

const beat = (kind: RoomBeat["kind"], fields: Partial<RoomBeat> = {}): RoomBeat => ({ kind, target: "player", name: "Player", text: "", point: { left: 50, top: 75 }, ...fields });
const cues = (beats: RoomBeat[]) => beats.flatMap(soundForBeat);
const staged = (world: World, plan: ReturnType<typeof proposal>, roll = 0) => stageRoomTurn(world, plan, resolve(world, plan, roll));

test("a committed bell rings once at its sound beat; walking and a failed ringing add no bell", () => {
  const world = initialWorld("audio-bell-receipt"), raw = JSON.stringify(world);
  const plan = proposal([effect({ kind: "sound", target: "bell" })], { risk: "uncertain" });
  const success = staged(world, plan), failure = staged(world, plan, 99);
  assert.equal(cues(success.beats).filter(cue => cue === "bell").length, 1);
  assert.ok(success.beats.some(b => b.route), "the scene contains movement that has its own footfall clock");
  for (const movement of success.beats.filter(b => b.route)) assert.deepEqual(soundForBeat(movement), []);
  assert.equal(cues(failure.beats).includes("bell"), false);
  assert.equal(JSON.stringify(world), raw, "presentation sound does not mutate the world");
});

test("a failed bargain stays silent while a real key transfer gets handling foley", () => {
  const world = initialWorld("audio-bargain");
  const success = staged(world, loan), failure = staged(world, loan, 99);
  const transfer = success.beats.find(b => b.kind === "transfer" && b.target === "key");
  assert.ok(transfer); assert.deepEqual(soundForBeat(transfer), ["handover"]);
  assert.deepEqual(cues(failure.beats), [], "a proposed gift and failure text cannot claim a handover");
  for (const b of success.beats.filter(b => b.kind === "speech" || b.kind === "friendly")) assert.deepEqual(soundForBeat(b), []);
});

test("a sword attempt can miss; only confirmed melee damage gets the matching contact sound", () => {
  const world = initialWorld("audio-combat"), plan = combatProposal("strike", "gary");
  const success = staged(world, plan), failure = staged(world, plan, 99);
  assert.ok(cues(success.beats).includes("sword-swing"));
  assert.ok(cues(failure.beats).includes("sword-swing"), "a miss still has the actual attempt");
  assert.ok(success.beats.some(b => b.target === "gary" && b.kind === "damage" && soundForBeat(b).includes("sword-impact")));
  assert.equal(failure.beats.some(b => b.target === "gary" && b.kind === "damage"), false);
  assert.ok(failure.beats.some(b => b.target === "player" && b.kind === "damage" && soundForBeat(b).length > 0), "real retaliation is still heard");
  assert.deepEqual(soundForBeat(beat("damage", { cause: "fire", text: "Burn injury", weapon: "equipped-sword" })), []);
  assert.deepEqual(soundForBeat(beat("damage", { cause: "other", text: "Injury" })), []);
});

test("generic thrown and improvised wooden objects never acquire a sword sound", () => {
  const wood: Thing = { id: "club", name: "Wooden club", kind: "object", place: "player", room: "party", tags: ["wooden", "portable"], description: "A rough wooden stick." };
  assert.deepEqual(soundForBeat(beat("throw", { item: wood })), ["material-throw"]);
  assert.deepEqual(soundForBeat(beat("strike", { item: wood, weapon: wood.id, cause: "melee" })), ["material-throw"]);
  assert.deepEqual(soundForBeat(beat("damage", { item: wood, weapon: wood.id, cause: "melee" })), ["body-impact"]);
  assert.deepEqual(soundForBeat(beat("damage", { cause: "throw" })), ["body-impact"]);
});

test("a key release has lock and chain; force-open has no invented key turn", () => {
  assert.deepEqual(soundForBeat(beat("free", { target: "milo", text: "Gary unlocks Milo’s chain · Iron key" })), ["key-lock", "chain-fall"]);
  assert.deepEqual(soundForBeat(beat("free", { target: "milo", text: "Chain forced open · Hammer" })), ["chain-fall"]);
  assert.deepEqual(soundForBeat(beat("free", { target: "thud", text: "Clasp forced open · Wooden lever" })), ["chain-fall"]);
  assert.deepEqual(soundForBeat(beat("miss", { target: "milo", text: "The locked chain stays shut" })), []);
});

test("real water changes create splash/extinguishing and remove fire ambience; a failed pour does neither", () => {
  const world = initialWorld("audio-fire"), plan = proposal([effect({ kind: "pour", target: "torch", materials: ["water-jug"] })], { risk: "bold" });
  assert.equal(roomAmbience(world), "fire");
  const success = resolve(world, plan, 0), failure = resolve(world, plan, 99);
  const actual = cues(stageRoomTurn(world, plan, success).beats), failed = cues(stageRoomTurn(world, plan, failure).beats);
  assert.ok(actual.includes("splash")); assert.ok(actual.includes("fire-extinguish"));
  assert.equal(roomAmbience(success.world), "room");
  assert.equal(failed.includes("splash"), false); assert.equal(failed.includes("fire-extinguish"), false);
  assert.equal(roomAmbience(failure.world), "fire");
});

test("voluntary silence is silent; wrapping an object and breaking wood use material cues", () => {
  const world = initialWorld("audio-materials"), npc = world.things.find(t => t.id === "gary")!, bell = world.things.find(t => t.id === "bell")!;
  assert.deepEqual(soundForBeat(beat("quiet", { target: "gary", item: npc, text: "Keeping quiet" })), []);
  assert.deepEqual(soundForBeat(beat("quiet", { target: "bell", item: bell, text: "Muffled" })), ["handover"]);
  const hammer = world.things.find(t => t.id === "hammer")!; hammer.room = "party"; hammer.place = "player";
  const broken = staged(world, proposal([effect({ kind: "tag", target: "planks", tag: "broken", enabled: true })], { risk: "bold" }));
  assert.ok(broken.beats.some(b => b.kind === "broken" && soundForBeat(b).includes("wood-break")));
});

test("ambient machinery follows its actual local state and a finished journey has no loop", () => {
  const world = initialWorld("audio-world"); world.room = 11;
  const governor: Thing = { id: "heart-governor", name: "Governor", kind: "object", room: 11, place: "table", tags: ["metal", "open"], description: "Machinery." };
  world.things.push(governor);
  assert.equal(roomAmbience(world), "machine");
  governor.tags.push("broken"); assert.equal(roomAmbience(world), "room");
  governor.tags = ["metal"]; assert.equal(roomAmbience(world), "room");
  governor.tags.push("open"); world.room = 6; assert.equal(roomAmbience(world), "water");
  world.room = 1; assert.notEqual(roomAmbience(world), "machine", "remote machinery cannot follow the player");
  world.won = true; assert.equal(roomAmbience(world), null);
});

test("the waterworks switch from floodwater to powered machinery or a drained quiet passage", () => {
  const world = initialWorld("audio-waterworks"); world.room = 6;
  const pump: Thing = { id: "works-pump", name: "Water pump", kind: "object", room: 6, place: "table", tags: ["metal", "broken"], description: "Water drive." };
  const sluice: Thing = { id: "works-sluice", name: "Sluice", kind: "object", room: 6, place: "gate", tags: ["metal"], description: "Water channel control." };
  world.things.push(pump, sluice);
  assert.equal(roomAmbience(world), "water");
  pump.tags = ["metal"];
  assert.equal(roomAmbience(world), "water", "repair alone does not supply water power");
  sluice.tags.push("open");
  assert.equal(roomAmbience(world), "machine", "the repaired pump now has an open source of power");
  pump.tags.push("broken");
  assert.equal(roomAmbience(world), "room", "drained passage with broken pump has no continuing flood or machine loop");
  sluice.tags = ["metal"];
  assert.equal(roomAmbience(world), "water", "closing the sluice restores floodwater");
  sluice.tags.push("broken");
  assert.equal(roomAmbience(world), "room", "permanent drainage also removes the flood loop");
  world.things.push({ id: "test-torch", name: "Torch", kind: "object", room: 6, place: "table", tags: ["wooden", "burning"], description: "A surviving flame." });
  assert.equal(roomAmbience(world), "fire", "an actual local flame remains audible after drainage");
});
