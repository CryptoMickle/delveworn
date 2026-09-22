/** Version 3: material interactions and visible room consequences. Earlier journals retain their own rules. */
import { restoreSave as restoreLegacy, type Save as LegacySave, type World as LegacyWorld } from "../v2/engine";
import { SAVE_KEY as V2_KEY, upgradeLegacy as upgradeV1 } from "../v2/engine";
import { SAVE_KEY as V1_KEY } from "../engine";
export const LEGACY_SAVE_KEYS = [V2_KEY, V1_KEY] as const;
export const SAVE_KEY = "delveworn:freeplay:v3";
export const TAGS = ["wooden", "metal", "cloth", "flexible", "portable", "edible", "burning", "wet", "broken", "open", "bound", "distracted", "friendly", "disguised", "quiet", "tool", "barrier"] as const;
export type Tag = typeof TAGS[number];
export const PLACES = ["entry", "table", "gate", "player", "gary", "milo"] as const;
export type Place = typeof PLACES[number];
export type Thing = { id: string; name: string; kind: "person" | "object"; place: Place; tags: Tag[]; description: string; water?: number; litAt?: number };
export type Effect = { kind: "tag" | "move" | "craft" | "consume" | "say" | "pour" | "smother" | "muffle" | "brace" | "detach" | "sound" | "wait"; target: string; tag: Tag; enabled: boolean; place: Place; materials: string[]; name: string; traits: Tag[]; text: string };
export const CONDITIONS = ["return-key", "no-fire", "spare-gary"] as const;
export type Condition = typeof CONDITIONS[number];
export const PROMISES: Record<Condition, string> = {
  "return-key": "Return Gary’s key intact before leaving together.",
  "no-fire": "Start no new fires before leaving together.",
  "spare-gary": "Do not tie Gary up before leaving together.",
};
export type Agreement = { id: string; condition: Condition; status: "active" | "kept" | "broken"; madeAt: number; resolvedAt: number | null; borrowed: boolean };
export type Proposal = { garyDecision: "none" | "accepts-deal" | "counteroffer"; status: "ready" | "clarify"; understanding: string; assumption: string; reason: string; risk: "safe" | "uncertain" | "bold"; effects: Effect[]; agreements: Condition[] };
export type Entry = { proposal: Proposal; roll: number };
export type Save = { version: 3; runId: string; base: LegacySave | null; entries: Entry[] };
export type Attachment = { material: string; target: string; mode: "smother" | "muffle" | "brace" };
export type World = { runId: string; turn: number; alert: number; things: Thing[]; memories: string[]; won: boolean; agreements: Agreement[]; garyTrust: number; garyPermission: boolean; attachments: Attachment[]; lastSound: { source: string; place: Place; turn: number } | null };
export const MAX_TURNS = 60;
export const WATER_JUG: Thing = { id: "water-jug", name: "Water jug", kind: "object", place: "table", tags: ["metal", "portable"], water: 2, description: "A dented jug with two useful measures of water. One pour can soak one object or put out one fire. There is no refill here." };
export const INITIAL: Thing[] = [
  WATER_JUG,
  { id: "player", name: "You", kind: "person", place: "entry", tags: [], description: "An adventurer with a satchel. No teleportation or creation magic." },
  { id: "gary", name: "Gary", kind: "person", place: "gate", tags: [], description: "A hungry goblin guard. Proud of his job, afraid of his supervisor. He can be persuaded, fooled or distracted; he does not obey wishes." },
  { id: "milo", name: "Milo Wrongturn", kind: "person", place: "gate", tags: ["bound"], description: "A gnome cartographer with a remarkable talent for wrong turns. He wants to escape with you." },
  { id: "key", name: "Iron key", kind: "object", place: "gary", tags: ["metal", "portable", "tool"], description: "Fits Milo's iron chain. Taking it from someone without consent is risky." },
  { id: "door", name: "Exit gate", kind: "object", place: "gate", tags: ["wooden"], description: "An unlocked wooden gate. An open gate and a freed Milo let you leave together through the entrance." },
  { id: "rope", name: "Coil of rope", kind: "object", place: "table", tags: ["flexible", "portable"], description: "Strong rope. Can tie, pull or form part of a construction." },
  { id: "cloth", name: "Old cloak", kind: "object", place: "table", tags: ["cloth", "flexible", "portable"], description: "A guard's discarded cloak; useful for a disguise, muffling or wrapping." },
  { id: "planks", name: "Loose planks", kind: "object", place: "table", tags: ["wooden", "portable"], description: "Several rough boards. Can become a ramp, screen, lever or other small construction." },
  { id: "bell", name: "Brass bell", kind: "object", place: "table", tags: ["metal", "portable"], description: "A small handbell with a loud clapper." },
  { id: "cheese", name: "Wrapped cheese", kind: "object", place: "player", tags: ["edible", "portable"], description: "Your lunch. Gary has missed his." },
  { id: "chalk", name: "Chalk", kind: "object", place: "player", tags: ["portable", "tool"], description: "Enough chalk to write a message or draw a convincing mark." },
  { id: "torch", name: "Wall torch", kind: "object", place: "table", tags: ["wooden", "burning"], description: "An accessible flame. Fire is dangerous, not a source of free magic." },
];
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
export const initialWorld = (runId: string): World => ({ runId, turn: 0, alert: 0, things: clone(INITIAL), memories: [], won: false, agreements: [], garyTrust: 0, garyPermission: false, attachments: [], lastSound: null });
const keys = (v: object, names: string[]) => Object.keys(v).sort().join() === names.sort().join();
const text = (v: unknown, n: number): v is string => typeof v === "string" && v.length <= n && !/[<>\u0000-\u001f]/.test(v);
const member = <T,>(v: unknown, values: readonly T[]): v is T => values.includes(v as T);
export function validProposal(v: unknown): v is Proposal {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const p = v as Proposal;
  return keys(p, ["status", "understanding", "assumption", "reason", "risk", "effects", "agreements", "garyDecision"]) && member(p.status, ["ready", "clarify"]) && member(p.risk, ["safe", "uncertain", "bold"])
    && text(p.understanding, 240) && p.understanding.trim().length > 0 && text(p.assumption, 240) && text(p.reason, 240)
    && member(p.garyDecision, ["none", "accepts-deal", "counteroffer"])
    && Array.isArray(p.agreements) && p.agreements.length <= 3 && new Set(p.agreements).size === p.agreements.length && p.agreements.every(c => member(c, CONDITIONS))
    && (p.garyDecision === "accepts-deal" ? p.agreements.length > 0 : p.agreements.length === 0)
    && (p.status !== "clarify" || (p.agreements.length === 0 && p.garyDecision === "none"))
    && Array.isArray(p.effects) && p.effects.length <= 6 && (p.status === "clarify" ? p.effects.length === 0 : p.effects.length > 0)
    && (p.garyDecision !== "counteroffer" || p.effects.every(e => e?.kind === "say"))
    && p.effects.every(e => e && keys(e, ["kind", "target", "tag", "enabled", "place", "materials", "name", "traits", "text"])
      && member(e.kind, ["tag", "move", "craft", "consume", "say", "pour", "smother", "muffle", "brace", "detach", "sound", "wait"]) && text(e.target, 48) && member(e.tag, TAGS) && typeof e.enabled === "boolean" && member(e.place, PLACES)
      && Array.isArray(e.materials) && e.materials.length <= 4 && e.materials.every(id => text(id, 48))
      && text(e.name, 60) && Array.isArray(e.traits) && e.traits.length <= 6 && e.traits.every(t => member(t, TAGS)) && text(e.text, 240));
}
export function relationship(world: World): string {
  if (world.agreements.some(a => a.status === "broken")) return "Gary remembers the promises you broke, even if you made things right later.";
  return world.garyTrust < 0 ? "Gary remembers a broken promise." : world.garyTrust > 0 ? "Gary remembers you keeping your word." : "Gary is still deciding whether to trust you.";
}
const escaped = (world: World) => {
  const find = (id: string) => world.things.find(t => t.id === id)!;
  return !find("milo").tags.includes("bound") && find("milo").place === "entry" && find("player").place === "entry" && find("door").tags.includes("open");
};
function settle(world: World, agreement: Agreement, status: "kept" | "broken", changes: string[]) {
  if (agreement.status !== "active") return;
  agreement.status = status; agreement.resolvedAt = world.turn + 1;
  world.garyTrust = Math.max(-3, Math.min(3, world.garyTrust + (status === "kept" ? 1 : -1)));
  changes.push(`Promise ${status}: ${PROMISES[agreement.condition]}`);
  if (status === "broken") {
    world.garyPermission = false;
    const gary = world.things.find(t => t.id === "gary")!;
    gary.tags = gary.tags.filter(t => t !== "friendly");
    world.alert = Math.min(5, world.alert + 1);
    changes.push("Gary withdraws his help. His suspicion rises by 1 (up to 5).");
  } else changes.push("Gary remembers that you kept your word.");
}
function followPromises(world: World, effect: Effect, changes: string[]) {
  const keyNow = world.things.find(t => t.id === "key");
  const oldLoan = [...world.agreements].reverse().find(a => a.condition === "return-key");
  if (oldLoan?.status === "kept" && (!keyNow || keyNow.place !== "gary" || keyNow.tags.includes("broken"))) {
    oldLoan.status = "active"; oldLoan.borrowed = true; oldLoan.resolvedAt = null;
    changes.push("You have taken the key again. Your promise to return it still applies.");
  }
  for (const a of world.agreements.filter(a => a.status === "active")) {
    if (a.condition === "no-fire" && effect.kind === "tag" && effect.tag === "burning" && effect.enabled) settle(world, a, "broken", changes);
    if (a.condition === "spare-gary" && effect.kind === "tag" && effect.target === "gary" && effect.tag === "bound" && effect.enabled) settle(world, a, "broken", changes);
    if (a.condition === "return-key") {
      const key = world.things.find(t => t.id === "key");
      if (!key || key.tags.includes("broken")) settle(world, a, "broken", changes);
      else if (key.place !== "gary") a.borrowed = true;
      else if (a.borrowed) settle(world, a, "kept", changes);
    }
  }
}
function finishPromises(world: World, changes: string[]) {
  if (!escaped(world)) return;
  for (const a of world.agreements.filter(a => a.status === "active")) {
    const key = world.things.find(t => t.id === "key");
    settle(world, a, a.condition === "return-key" && (!key || key.place !== "gary" || key.tags.includes("broken")) ? "broken" : "kept", changes);
  }
}
export function roomConditions(world: World) {
  const flames = world.things.filter(t => t.tags.includes("burning"));
  return { dark: flames.length === 0, smoke: flames.some(t => t.id !== "torch"), fires: flames.filter(t => t.id !== "torch").map(t => t.id), braced: world.attachments.some(a => a.target === "door" && a.mode === "brace"), water: world.things.reduce((sum, t) => sum + (t.water ?? 0), 0) };
}
export function itemCondition(world: World, thing: Thing): string {
  const attached = world.attachments.find(a => a.material === thing.id);
  const support = world.attachments.filter(a => a.target === thing.id);
  return [thing.water !== undefined ? `${thing.water} water ${thing.water === 1 ? "measure" : "measures"} left` : "", attached ? `Attached to ${world.things.find(t => t.id === attached.target)?.name ?? "an object"}` : "", ...support.map(a => `${a.mode === "brace" ? "Held open" : a.mode === "muffle" ? "Muffled" : "Covered"} by ${world.things.find(t => t.id === a.material)?.name}`)].filter(Boolean).join(" · ");
}
function releaseAttachment(world: World, attachment: Attachment, changes: string[]) {
  world.attachments = world.attachments.filter(a => a !== attachment);
  const target = world.things.find(t => t.id === attachment.target);
  if (target && attachment.mode === "muffle") target.tags = target.tags.filter(t => t !== "quiet");
  changes.push(`${world.things.find(t => t.id === attachment.material)?.name ?? "The material"} is no longer attached to ${target?.name ?? "the object"}.`);
}
function materialEffect(world: World, e: Effect, risk: Proposal["risk"], changes: string[]): boolean {
  if (!["pour", "smother", "muffle", "brace", "detach", "sound", "wait"].includes(e.kind)) return false;
  if (e.kind === "wait") { changes.push("You wait and watch the room for one turn."); return true; }
  const get = (id: string) => { const t = world.things.find(t => t.id === id); if (!t) throw new Error("That material or target is no longer here."); return t; };
  const target = get(e.target);
  const accessible = (t: Thing) => {
    if (["gary", "milo"].includes(t.place)) throw new Error(`Obtain ${t.name} before using it.`);
    if (t.tags.includes("broken") || t.tags.includes("burning")) throw new Error(`${t.name} is damaged or burning and cannot be used as a tool.`);
    if (world.attachments.some(a => a.material === t.id)) throw new Error(`Detach ${t.name} before using it elsewhere.`);
  };
  if (e.kind === "detach") {
    const attachment = world.attachments.find(a => a.material === target.id);
    if (!attachment) throw new Error("That material is not attached to anything.");
    const holder = get(attachment.target);
    if (["gary", "milo"].includes(holder.place)) throw new Error("Obtain the wrapped object before taking its wrapping.");
    releaseAttachment(world, attachment, changes); return true;
  }
  if (e.kind === "sound") {
    accessible(target);
    if (target.kind !== "object" || !target.tags.includes("metal") || target.tags.includes("quiet")) throw new Error("An audible distraction needs an intact, unmuffled metal object to ring or strike.");
    const gary = get("gary");
    if (risk === "safe") throw new Error("Drawing Gary's attention with a sound is uncertain; he may ignore it.");
    const place = ["player", "gary", "milo"].includes(target.place) ? get(target.place).place : target.place;
    world.lastSound = { source: target.id, place, turn: world.turn + 1 };
    if (!gary.tags.includes("bound")) { gary.place = place; gary.tags = [...new Set([...gary.tags, "distracted" as const])]; }
    changes.push(`${target.name} rings at the ${place}. ${gary.tags.includes("bound") ? "Gary hears it but cannot follow." : "Gary investigates there; his distraction lasts through your next attempt."}`);
    return true;
  }
  if (e.materials.length !== 1 || e.materials[0] === e.target) throw new Error("Choose one available source material, separate from the target.");
  const material = get(e.materials[0]); accessible(material);
  if (material.kind !== "object") throw new Error("Use an object as the material, not a person.");
  if (["gary", "milo"].includes(target.place)) throw new Error("Obtain that object before altering it.");
  if (e.kind === "pour") {
    if (target.id === "gary" && risk === "safe") throw new Error("Pouring water over an unwilling Gary is uncertain, not guaranteed.");
    if (!material.water || target.tags.includes("wet") && !target.tags.includes("burning")) throw new Error("You need water remaining and something that is not already soaked.");
    material.water--; target.tags = [...new Set([...target.tags.filter(t => t !== "burning"), "wet" as const])]; delete target.litAt;
    changes.push(`One measure from ${material.name} soaks ${target.name} and extinguishes any flame on it. ${material.water} measures remain.`);
    return true;
  }
  if (target.kind !== "object" || target.tags.includes("broken")) throw new Error("Choose an intact object to cover or support.");
  if (!material.tags.includes("portable") || world.attachments.some(a => a.target === material.id)) throw new Error("Use a loose portable material; detach its own attachments first.");
  if (world.attachments.some(a => a.target === target.id && a.mode === e.kind)) throw new Error("That object already has this kind of support.");
  if (e.kind === "smother") {
    if (!material.tags.includes("cloth") || !material.tags.includes("wet") || !target.tags.includes("burning")) throw new Error("A burning object can be smothered with available wet cloth. Soak the cloth first, or pour water directly.");
    target.tags = target.tags.filter(t => t !== "burning"); delete target.litAt;
    changes.push(`${material.name} covers and extinguishes ${target.name}. The cloth stays attached until you remove it.`);
  } else if (e.kind === "muffle") {
    if (!material.tags.includes("cloth") || !target.tags.includes("metal") || target.tags.includes("burning") || target.tags.includes("quiet")) throw new Error("Muffle an unmuffled metal object with available cloth.");
    target.tags.push("quiet"); changes.push(`${material.name} muffles ${target.name}. It can be moved quietly but will not create a ringing distraction.`);
  } else if (e.kind === "brace") {
    if (target.id !== "door" || !target.tags.includes("open") || !material.tags.some(t => t === "wooden" || t === "barrier")) throw new Error("Open the gate first, then support it with available wood or a constructed barrier.");
    changes.push(`${material.name} holds the gate open. Gary cannot shut it while this support remains intact.`);
  }
  material.place = target.place;
  world.attachments.push({ material: material.id, target: target.id, mode: e.kind as Attachment["mode"] });
  return true;
}
function passageOfTime(before: World, next: World, changes: string[], distractedThisTurn: boolean) {
  for (const t of next.things.filter(t => t.id !== "torch" && t.tags.includes("burning"))) {
    if (next.turn >= (t.litAt ?? next.turn) + 2) {
      t.tags = [...new Set([...t.tags.filter(tag => tag !== "burning"), "broken" as const])]; delete t.litAt;
      changes.push(`${t.name} burns out, damaged beyond use. Its smoke clears.`);
    }
  }
  for (const a of [...next.attachments]) {
    const material = next.things.find(t => t.id === a.material), target = next.things.find(t => t.id === a.target);
    if (!material || !target || material.tags.includes("broken") || material.tags.includes("burning")) releaseAttachment(next, a, changes);
    else material.place = target.place;
  }
  const gary = next.things.find(t => t.id === "gary")!;
  if (gary.tags.includes("distracted") && !distractedThisTurn) {
    gary.tags = gary.tags.filter(t => t !== "distracted");
    if (!gary.tags.includes("bound")) gary.place = "gate";
    changes.push("Gary turns his attention back to the room and his gate.");
  }
  if (next.lastSound && next.lastSound.turn < next.turn) next.lastSound = null;
  const door = next.things.find(t => t.id === "door")!;
  if (!escaped(next) && before.things.find(t => t.id === "door")!.tags.includes("open") && door.tags.includes("open") && !next.garyPermission && !gary.tags.some(t => ["friendly", "bound", "distracted"].includes(t)) && gary.place === "gate" && !roomConditions(next).braced) {
    door.tags = door.tags.filter(t => t !== "open"); changes.push("Gary shuts the unbraced gate. His permission, a distraction or a sturdy support would keep it open.");
  }
  const prior = roomConditions(before), now = roomConditions(next);
  if (!prior.dark && now.dark) changes.push("The last flame is out. Darkness now helps you get past Gary.");
  if (prior.dark && !now.dark) changes.push("The room is lit again. Darkness no longer covers your movements.");
  if (!prior.smoke && now.smoke) changes.push("Smoke fills the room, obscuring Gary's view while the loose material burns.");
}
function applyEffects(world: World, proposal: Proposal): { world: World; changes: string[] } {
  const next = clone(world), changes: string[] = [];
  const get = (id: string) => { const t = next.things.find(t => t.id === id); if (!t) throw new Error("That person or object is no longer here. Ask Tilly again."); return t; };
  const gary = get("gary");
  if (proposal.agreements.length) {
    if (proposal.risk === "safe") throw new Error("Gary can refuse a deal. Propose an uncertain or bold negotiation.");
    if (gary.tags.includes("bound")) throw new Error("Untie Gary before negotiating his willing cooperation.");
    for (const condition of proposal.agreements) {
      if (next.agreements.some(a => a.condition === condition && a.status === "active")) throw new Error("That promise is already active; keep it instead of making it again.");
      const key = next.things.find(t => t.id === "key");
      if (condition === "return-key" && (!key || key.tags.includes("broken"))) throw new Error("Gary’s broken key cannot be promised back intact.");
      next.agreements.push({ id: `promise-${world.turn + 1}-${condition}`, condition, status: "active", madeAt: world.turn + 1, resolvedAt: null, borrowed: condition === "return-key" && key?.place !== "gary" });
      changes.push(`You promise Gary: ${PROMISES[condition]}`);
    }
    next.garyPermission = true;
    changes.push("In return, Gary lets you borrow his key, free Milo and use the gate. His other belongings are not included. Breaking a promise ends this help.");
  }
  let foodOffered = false;
  const consent = () => gary.tags.includes("friendly") || gary.tags.includes("distracted") || gary.tags.includes("bound");
  for (const [i, e] of proposal.effects.entries()) {
    if (materialEffect(next, e, proposal.risk, changes)) { followPromises(next, e, changes); continue; }
    if (e.kind === "craft") {
      if (!e.name.trim() || !e.text.trim() || !e.materials.length || new Set(e.materials).size !== e.materials.length || next.things.length >= 28) throw new Error("A construction needs available, distinct materials and a description.");
      const inputs = e.materials.map(get);
      if (inputs.some(t => t.tags.includes("broken") || (t.water ?? 0) > 0 || next.attachments.some(a => a.material === t.id || a.target === t.id))) throw new Error("Craft with intact, loose materials. Empty water containers and detach attached materials first.");
      if (inputs.some(t => t.tags.includes("burning"))) throw new Error("Put out burning materials before building with them.");
      if (inputs.some(t => t.kind !== "object" || !t.tags.includes("portable") || t.place === "gary" || t.place === "milo")) throw new Error("You need to obtain those materials before building with them.");
      const allowed: Tag[] = ["tool", "barrier", "portable", "quiet", ...inputs.flatMap(t => t.tags).filter(t => !["burning", "broken", "edible"].includes(t))];
      if (e.traits.some(t => !allowed.includes(t))) throw new Error("The materials cannot give your construction that property.");
      next.things = next.things.filter(t => !e.materials.includes(t.id));
      next.things.push({ id: `made-${world.turn + 1}-${i}`, name: e.name.trim(), kind: "object", place: e.place, tags: [...new Set(e.traits)], description: e.text });
      if (!["entry", "table", "gate", "player"].includes(e.place)) throw new Error("Build in the room or carry the result yourself first.");
      changes.push(`${inputs.map(t => t.name).join(" + ")} → ${e.name}. ${e.place === "player" ? "Carried by you." : `Placed at the ${e.place}.`}`);
      followPromises(next, e, changes);
      continue;
    }
    const t = get(e.target);
    if (e.kind === "say") {
      if (t.kind !== "person" || !e.text.trim()) throw new Error("Dialogue needs a person and something to say.");
      changes.push(`${t.name}: “${e.text}”`);
    } else if (e.kind === "move") {
      if (next.attachments.some(a => a.material === t.id)) throw new Error(`Detach ${t.name} before moving it separately.`);
      if (t.kind === "person" && !["entry", "table", "gate"].includes(e.place)) throw new Error("A person cannot go into someone's inventory.");
      if (t.place === e.place) continue;
      if (t.tags.includes("bound")) throw new Error(`${t.name} must be freed before moving.`);
      if (t.kind === "object" && t.tags.includes("burning") && proposal.risk === "safe") throw new Error("Moving a burning object is a risky attempt. Put it out or account for the risk.");
      if (t.kind === "object" && !t.tags.includes("portable")) throw new Error(`${t.name} is fixed in place.`);
      if (t.place === "gary" && e.place !== "gary" && !consent() && !(next.garyPermission && t.id === "key") && !(foodOffered && proposal.risk === "uncertain") && proposal.risk !== "bold") throw new Error("Taking an item from an unwilling, attentive Gary is a bold attempt.");
      if (t.id === "gary" && !consent() && proposal.risk === "safe") throw new Error("An unwilling Gary will not move on command without a chance to refuse.");
      if (t.kind === "object" && t.tags.includes("edible") && e.place === "gary") foodOffered = true;
      t.place = e.place;
      changes.push(`${t.name} → ${e.place === "player" ? "your satchel" : e.place}.`);
    } else if (e.kind === "consume") {
      if (next.attachments.some(a => a.material === t.id || a.target === t.id)) throw new Error("Detach attached materials before using an object up.");
      if (t.kind !== "object" || !t.tags.includes("portable") || ["gary", "milo"].includes(t.place)) throw new Error("You cannot use up an item you do not have access to.");
      next.things = next.things.filter(other => other.id !== t.id);
      changes.push(`${t.name} is used up.`);
    } else {
      const physical: Tag[] = ["open", "burning", "wet", "broken", "quiet"];
      const personal: Tag[] = ["bound", "distracted", "friendly", "disguised", "wet", "quiet"];
      if (!(t.kind === "person" ? personal : physical).includes(e.tag)) throw new Error("That change does not fit this person or object.");
      if (t.tags.includes(e.tag) === e.enabled) continue;
      if (e.tag === "wet" && e.enabled) throw new Error("Use a pour effect with water from an available container to soak something.");
      if (e.tag === "burning" && !e.enabled) throw new Error("Pour water on the flame or smother it with wet cloth; name the material you use.");
      if (e.tag === "quiet" && t.kind === "object" && e.enabled) throw new Error("Muffle the object with cloth instead of silencing it without a material.");
      if (e.tag === "quiet" && !e.enabled && next.attachments.some(a => a.target === t.id && a.mode === "muffle")) throw new Error("Detach the wrapping to make this object audible again.");
      if (e.tag === "broken" && !e.enabled) throw new Error("Broken objects need a real repair, which this room does not yet support.");
      if (e.tag === "burning" && e.enabled && (t.tags.includes("broken") || next.attachments.some(a => a.target === t.id && a.mode === "smother"))) throw new Error("Remove the wet covering first; charred material cannot be lit again.");
      if (t.id === "milo" && e.tag === "bound" && !e.enabled && !next.things.some(o => (o.id === "key" && !o.tags.includes("broken") && ["player", "milo"].includes(o.place)) || (proposal.risk === "bold" && !o.tags.includes("broken") && o.tags.includes("metal") && o.tags.includes("tool") && !["gary", "milo"].includes(o.place)))) throw new Error("Milo's iron chain needs the key, or a bold attempt with a suitable metal tool.");
      if (t.id === "door" && e.tag === "open" && e.enabled && !consent() && !next.garyPermission && proposal.risk !== "bold") throw new Error("Opening the gate under Gary's watch is a bold attempt; earn his help or divert him first.");
      if (e.tag === "burning" && e.enabled && (!t.tags.some(tag => ["wooden", "cloth"].includes(tag)) || t.tags.includes("wet") || !next.things.some(o => o.tags.includes("burning")))) throw new Error("Fire needs a dry combustible object and a flame.");
      if (t.id === "gary" && ["friendly", "distracted", "bound"].includes(e.tag) && e.enabled && proposal.risk === "safe") throw new Error("Changing Gary's mind or restraining him is uncertain, not guaranteed.");
      if (e.tag === "bound" && e.enabled) {
        const restraint = next.things.find(o => o.kind === "object" && o.tags.includes("flexible") && !o.tags.some(tag => tag === "broken" || tag === "burning") && !["gary", "milo"].includes(o.place) && !next.attachments.some(a => a.material === o.id || a.target === o.id));
        if (!restraint) throw new Error("Restraints need intact, loose rope or another available flexible material.");
        next.things = next.things.filter(o => o.id !== restraint.id);
        changes.push(`${restraint.name} is used as restraints; it is no longer available for other uses.`);
      }
      if (e.tag === "wet" && e.enabled && !next.things.some(o => o.kind === "object" && o.tags.includes("wet"))) throw new Error("There is no available water source here yet.");
      if (e.tag === "disguised" && e.enabled && !next.things.some(o => o.tags.includes("cloth") && !o.tags.some(tag => tag === "broken" || tag === "burning") && o.place === "player" && !next.attachments.some(a => a.material === o.id || a.target === o.id))) throw new Error("A disguise needs intact, loose clothing in your satchel.");
      if (e.tag === "burning" && e.enabled && t.id !== "torch") {
        t.litAt = world.turn + 1;
        changes.push(`${t.name} will burn out after two more attempts. It will be damaged beyond use.`);
      }
      t.tags = e.enabled ? [...t.tags, e.tag] : t.tags.filter(tag => tag !== e.tag);
      changes.push(`${t.name}: ${e.enabled ? "now " : "no longer "}${e.tag}.`);
    }
    followPromises(next, e, changes);
  }
  finishPromises(next, changes);
  return { world: next, changes };
}
export function preparation(world: World, p: Proposal): { bonus: number; reason: string } {
  const reachesPastGary = p.effects.some(e => e.kind === "move" && world.things.find(t => t.id === e.target)?.place === "gary" || e.kind === "tag" && e.target === "door" && e.tag === "open" && e.enabled);
  const addressesGary = reachesPastGary || p.effects.some(e => e.target === "gary");
  const conditions = roomConditions(world);
  if (reachesPastGary && conditions.smoke) return { bonus: 20, reason: "Smoke obscures Gary’s view: +20 percentage points on this attempt." };
  if (reachesPastGary && conditions.dark) return { bonus: 15, reason: "Darkness conceals your movements: +15 percentage points on this attempt." };
  if (reachesPastGary && world.things.some(t => t.tags.includes("barrier") && !t.tags.some(tag => ["broken", "burning"].includes(tag)) && t.place === "player" && !world.attachments.some(a => a.material === t.id))) return { bonus: 15, reason: "Your carried screen or barrier gives you cover: +15 percentage points." };
  if (addressesGary && world.things.find(t => t.id === "player")?.tags.includes("disguised")) return { bonus: 10, reason: "Your disguise helps this attempt with Gary: +10 percentage points." };
  return { bonus: 0, reason: "" };
}
export function chance(world: World, p: Proposal): number {
  return p.risk === "safe" ? 100 : Math.min(95, Math.max(25, (p.risk === "uncertain" ? 80 : 55) - world.alert * 5 + preparation(world, p).bonus));
}
function outcome(world: World, p: Proposal, success: boolean) {
  const result = success ? applyEffects(world, p) : { world: clone(world), changes: ["The attempt fails. Gary becomes more suspicious. None of your proposed changes happen; time still passes."] };
  result.world.turn++;
  if (!success) result.world.alert = Math.min(5, result.world.alert + 1);
  const distracted = success && p.effects.some(e => e.kind === "sound" || e.target === "gary" && e.kind === "tag" && e.tag === "distracted" && e.enabled);
  passageOfTime(world, result.world, result.changes, distracted);
  result.world.won = escaped(result.world);
  if (result.world.won) result.changes.push("You and Milo escape together. Your way worked.");
  return result;
}
export function checkProposal(world: World, p: Proposal): { ok: boolean; reason: string; changes: string[]; failureChanges: string[]; chance: number } {
  try {
    if (!validProposal(p) || p.status !== "ready") throw new Error("Tilly needs a clearer attempt first.");
    if (world.won) throw new Error("Milo is already out. Start another separate attempt to try a different approach.");
    if (world.turn >= MAX_TURNS) throw new Error("This practice has reached 60 attempts. Start a new practice to continue.");
    if (!applyEffects(world, p).changes.length) throw new Error("That is already true. Describe what you want to change or ask someone a question.");
    return { ok: true, reason: "", changes: outcome(world, p, true).changes, failureChanges: outcome(world, p, false).changes, chance: chance(world, p) };
  } catch (error) { return { ok: false, reason: error instanceof Error ? error.message : "That attempt is unavailable.", changes: [], failureChanges: [], chance: 0 }; }
}
export function resolve(world: World, p: Proposal, roll: number): { world: World; changes: string[]; success: boolean } {
  const checked = checkProposal(world, p);
  if (!checked.ok || !Number.isInteger(roll) || roll < 0 || roll > 99) throw new Error(checked.reason || "Invalid roll.");
  const success = roll < checked.chance, result = outcome(world, p, success);
  result.world.memories = [...world.memories, `Turn ${result.world.turn}. ${p.understanding} ${success ? "Succeeded" : "Failed"}. ${result.changes.join(" ")}`].slice(-20);
  return { ...result, success };
}
export function restoreSave(value: unknown): World | null {
  try {
    if (!value || typeof value !== "object") return null;
    const s = value as Save;
    if (!keys(s, ["version", "runId", "base", "entries"]) || s.version !== 3 || !text(s.runId, 80) || !/^[\w-]{8,80}$/.test(s.runId) || !Array.isArray(s.entries) || s.entries.length > MAX_TURNS) return null;
    const legacy = s.base === null ? null : restoreLegacy(s.base);
    if (s.base !== null && (!legacy || legacy.runId !== s.runId)) return null;
    let w = legacy ? liftLegacy(legacy) : initialWorld(s.runId);
    if (w.turn + s.entries.length > MAX_TURNS) return null;
    for (const e of s.entries) { if (!e || !keys(e, ["proposal", "roll"]) || !validProposal(e.proposal)) return null; w = resolve(w, e.proposal, e.roll).world; }
    return w;
  } catch { return null; }
}
export const binding = (s: Save) => JSON.stringify(s); // Exact local snapshot, not an authentication claim.
const liftLegacy = (world: LegacyWorld): World => ({ ...clone(world), things: clone(world.things).map(t => t.id !== "torch" && t.tags.includes("burning") ? { ...t, litAt: world.turn } : t), attachments: [], lastSound: null });
export function upgradeLegacy(value: unknown): Save | null {
  const direct = restoreLegacy(value);
  const base = direct ? value as LegacySave : upgradeV1(value);
  const legacy = base ? restoreLegacy(base) : null;
  return legacy && base ? { version: 3, runId: legacy.runId, base: clone(base), entries: [] } : null;
}
export function newSave(): Save { return { version: 3, runId: crypto.randomUUID(), base: null, entries: [] }; }
