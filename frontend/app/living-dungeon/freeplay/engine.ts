/** Independent, local-only ruleset. Never imports or migrates an expedition save. */
export const SAVE_KEY = "delveworn:freeplay:v1";
export const TAGS = ["wooden", "metal", "cloth", "flexible", "portable", "edible", "burning", "wet", "broken", "open", "bound", "distracted", "friendly", "disguised", "quiet", "tool", "barrier"] as const;
export type Tag = typeof TAGS[number];
export const PLACES = ["entry", "table", "gate", "player", "gary", "milo"] as const;
export type Place = typeof PLACES[number];
export type Thing = { id: string; name: string; kind: "person" | "object"; place: Place; tags: Tag[]; description: string };
export type Effect = { kind: "tag" | "move" | "craft" | "consume" | "say"; target: string; tag: Tag; enabled: boolean; place: Place; materials: string[]; name: string; traits: Tag[]; text: string };
export type Proposal = { status: "ready" | "clarify"; understanding: string; assumption: string; reason: string; risk: "safe" | "uncertain" | "bold"; effects: Effect[] };
export type Entry = { proposal: Proposal; roll: number };
export type Save = { version: 1; runId: string; entries: Entry[] };
export type World = { runId: string; turn: number; alert: number; things: Thing[]; memories: string[]; won: boolean };
export const MAX_TURNS = 60;
export const INITIAL: Thing[] = [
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
export const initialWorld = (runId: string): World => ({ runId, turn: 0, alert: 0, things: clone(INITIAL), memories: [], won: false });
const keys = (v: object, names: string[]) => Object.keys(v).sort().join() === names.sort().join();
const text = (v: unknown, n: number): v is string => typeof v === "string" && v.length <= n && !/[<>\u0000-\u001f]/.test(v);
const member = <T,>(v: unknown, values: readonly T[]): v is T => values.includes(v as T);
export function validProposal(v: unknown): v is Proposal {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const p = v as Proposal;
  return keys(p, ["status", "understanding", "assumption", "reason", "risk", "effects"]) && member(p.status, ["ready", "clarify"]) && member(p.risk, ["safe", "uncertain", "bold"])
    && text(p.understanding, 240) && p.understanding.trim().length > 0 && text(p.assumption, 240) && text(p.reason, 240)
    && Array.isArray(p.effects) && p.effects.length <= 6 && (p.status === "clarify" ? p.effects.length === 0 : p.effects.length > 0)
    && p.effects.every(e => e && keys(e, ["kind", "target", "tag", "enabled", "place", "materials", "name", "traits", "text"])
      && member(e.kind, ["tag", "move", "craft", "consume", "say"]) && text(e.target, 48) && member(e.tag, TAGS) && typeof e.enabled === "boolean" && member(e.place, PLACES)
      && Array.isArray(e.materials) && e.materials.length <= 4 && e.materials.every(id => text(id, 48))
      && text(e.name, 60) && Array.isArray(e.traits) && e.traits.length <= 6 && e.traits.every(t => member(t, TAGS)) && text(e.text, 240));
}
function applyEffects(world: World, proposal: Proposal): { world: World; changes: string[] } {
  const next = clone(world), changes: string[] = [];
  const get = (id: string) => { const t = next.things.find(t => t.id === id); if (!t) throw new Error("That person or object is no longer here. Ask Tilly again."); return t; };
  const gary = get("gary");
  let foodOffered = false;
  const consent = () => gary.tags.includes("friendly") || gary.tags.includes("distracted") || gary.tags.includes("bound");
  for (const [i, e] of proposal.effects.entries()) {
    if (e.kind === "craft") {
      if (!e.name.trim() || !e.text.trim() || !e.materials.length || new Set(e.materials).size !== e.materials.length || next.things.length >= 28) throw new Error("A construction needs available, distinct materials and a description.");
      const inputs = e.materials.map(get);
      if (inputs.some(t => t.tags.includes("burning"))) throw new Error("Put out burning materials before building with them.");
      if (inputs.some(t => t.kind !== "object" || !t.tags.includes("portable") || t.place === "gary" || t.place === "milo")) throw new Error("You need to obtain those materials before building with them.");
      const allowed: Tag[] = ["tool", "barrier", "portable", "quiet", ...inputs.flatMap(t => t.tags).filter(t => !["burning", "broken", "edible"].includes(t))];
      if (e.traits.some(t => !allowed.includes(t))) throw new Error("The materials cannot give your construction that property.");
      next.things = next.things.filter(t => !e.materials.includes(t.id));
      next.things.push({ id: `made-${world.turn + 1}-${i}`, name: e.name.trim(), kind: "object", place: e.place, tags: [...new Set(e.traits)], description: e.text });
      if (!["entry", "table", "gate", "player"].includes(e.place)) throw new Error("Build in the room or carry the result yourself first.");
      changes.push(`${inputs.map(t => t.name).join(" + ")} → ${e.name}. ${e.place === "player" ? "Carried by you." : `Placed at the ${e.place}.`}`);
      continue;
    }
    const t = get(e.target);
    if (e.kind === "say") {
      if (t.kind !== "person" || !e.text.trim()) throw new Error("Dialogue needs a person and something to say.");
      changes.push(`${t.name}: “${e.text}”`);
    } else if (e.kind === "move") {
      if (t.kind === "person" && !["entry", "table", "gate"].includes(e.place)) throw new Error("A person cannot go into someone's inventory.");
      if (t.place === e.place) continue;
      if (t.tags.includes("bound")) throw new Error(`${t.name} must be freed before moving.`);
      if (t.kind === "object" && !t.tags.includes("portable")) throw new Error(`${t.name} is fixed in place.`);
      if (t.place === "gary" && e.place !== "gary" && !consent() && !(foodOffered && proposal.risk === "uncertain") && proposal.risk !== "bold") throw new Error("Taking an item from an unwilling, attentive Gary is a bold attempt.");
      if (t.id === "gary" && !consent() && proposal.risk === "safe") throw new Error("An unwilling Gary will not move on command without a chance to refuse.");
      if (t.kind === "object" && t.tags.includes("edible") && e.place === "gary") foodOffered = true;
      t.place = e.place;
      changes.push(`${t.name} → ${e.place === "player" ? "your satchel" : e.place}.`);
    } else if (e.kind === "consume") {
      if (t.kind !== "object" || !t.tags.includes("portable") || ["gary", "milo"].includes(t.place)) throw new Error("You cannot use up an item you do not have access to.");
      next.things = next.things.filter(other => other.id !== t.id);
      changes.push(`${t.name} is used up.`);
    } else {
      const physical: Tag[] = ["open", "burning", "wet", "broken", "quiet"];
      const personal: Tag[] = ["bound", "distracted", "friendly", "disguised", "wet", "quiet"];
      if (!(t.kind === "person" ? personal : physical).includes(e.tag)) throw new Error("That change does not fit this person or object.");
      if (t.tags.includes(e.tag) === e.enabled) continue;
      if (t.id === "milo" && e.tag === "bound" && !e.enabled && !next.things.some(o => (o.id === "key" && !o.tags.includes("broken") && ["player", "milo"].includes(o.place)) || (proposal.risk === "bold" && !o.tags.includes("broken") && o.tags.includes("metal") && o.tags.includes("tool") && !["gary", "milo"].includes(o.place)))) throw new Error("Milo's iron chain needs the key, or a bold attempt with a suitable metal tool.");
      if (t.id === "door" && e.tag === "open" && e.enabled && !consent() && proposal.risk !== "bold") throw new Error("Opening the gate under Gary's watch is a bold attempt; earn his help or divert him first.");
      if (e.tag === "burning" && e.enabled && (!t.tags.some(tag => ["wooden", "cloth"].includes(tag)) || t.tags.includes("wet") || !next.things.some(o => o.tags.includes("burning")))) throw new Error("Fire needs a dry combustible object and a flame.");
      if (t.id === "gary" && ["friendly", "distracted", "bound"].includes(e.tag) && e.enabled && proposal.risk === "safe") throw new Error("Changing Gary's mind or restraining him is uncertain, not guaranteed.");
      if (e.tag === "bound" && e.enabled) {
        const restraint = next.things.find(o => o.kind === "object" && o.tags.includes("flexible") && !["gary", "milo"].includes(o.place));
        if (!restraint) throw new Error("Restraints need accessible rope or another flexible material.");
        next.things = next.things.filter(o => o.id !== restraint.id);
        changes.push(`${restraint.name} is used as restraints; it is no longer available for other uses.`);
      }
      if (e.tag === "wet" && e.enabled && !next.things.some(o => o.kind === "object" && o.tags.includes("wet"))) throw new Error("There is no available water source here yet.");
      if (e.tag === "disguised" && e.enabled && !next.things.some(o => o.tags.includes("cloth") && o.place === "player")) throw new Error("A disguise needs suitable clothing in your satchel.");
      t.tags = e.enabled ? [...t.tags, e.tag] : t.tags.filter(tag => tag !== e.tag);
      changes.push(`${t.name}: ${e.enabled ? "now " : "no longer "}${e.tag}.`);
    }
  }
  return { world: next, changes };
}
export function preparation(world: World, p: Proposal): { bonus: number; reason: string } {
  const reachesPastGary = p.effects.some(e => e.kind === "move" && world.things.find(t => t.id === e.target)?.place === "gary" || e.kind === "tag" && e.target === "door" && e.tag === "open" && e.enabled);
  const addressesGary = reachesPastGary || p.effects.some(e => e.target === "gary");
  if (reachesPastGary && world.things.some(t => t.tags.includes("barrier") && t.place === "player")) return { bonus: 15, reason: "Your carried screen or barrier gives you cover: +15 percentage points." };
  if (addressesGary && world.things.find(t => t.id === "player")?.tags.includes("disguised")) return { bonus: 10, reason: "Your disguise helps this attempt with Gary: +10 percentage points." };
  return { bonus: 0, reason: "" };
}
export function chance(world: World, p: Proposal): number {
  return p.risk === "safe" ? 100 : Math.min(95, Math.max(25, (p.risk === "uncertain" ? 80 : 55) - world.alert * 5 + preparation(world, p).bonus));
}
export function checkProposal(world: World, p: Proposal): { ok: boolean; reason: string; changes: string[]; chance: number } {
  try {
    if (!validProposal(p) || p.status !== "ready") throw new Error("Tilly needs a clearer attempt first.");
    if (world.won) throw new Error("Milo is already out. Start another separate attempt to try a different approach.");
    if (world.turn >= MAX_TURNS) throw new Error("This practice has reached 60 attempts. Start a new practice to continue.");
    const { changes } = applyEffects(world, p);
    if (!changes.length) throw new Error("That is already true. Describe what you want to change or ask someone a question.");
    return { ok: true, reason: "", changes, chance: chance(world, p) };
  } catch (error) { return { ok: false, reason: error instanceof Error ? error.message : "That attempt is unavailable.", changes: [], chance: 0 }; }
}
export function resolve(world: World, p: Proposal, roll: number): { world: World; changes: string[]; success: boolean } {
  const checked = checkProposal(world, p);
  if (!checked.ok || !Number.isInteger(roll) || roll < 0 || roll > 99) throw new Error(checked.reason || "Invalid roll.");
  const success = roll < checked.chance;
  const result = success ? applyEffects(world, p) : { world: clone(world), changes: ["The attempt fails. Gary becomes more suspicious. No proposed change takes effect."] };
  result.world.turn++;
  if (!success) result.world.alert = Math.min(5, result.world.alert + 1);
  // Distractions buy one subsequent action, rather than erasing the guard forever.
  if (!p.effects.some(e => e.target === "gary" && e.kind === "tag" && e.tag === "distracted" && e.enabled) || !success) {
    const g = result.world.things.find(t => t.id === "gary")!;
    if (g.tags.includes("distracted")) { g.tags = g.tags.filter(t => t !== "distracted"); result.changes.push("Gary turns his attention back to the room."); }
  }
  const find = (id: string) => result.world.things.find(t => t.id === id)!;
  result.world.won = !find("milo").tags.includes("bound") && find("milo").place === "entry" && find("player").place === "entry" && find("door").tags.includes("open");
  if (result.world.won) result.changes.push("You and Milo escape together. Your way worked.");
  result.world.memories = [...world.memories, `Turn ${result.world.turn}. ${p.understanding} ${success ? "Succeeded" : "Failed"}. ${result.changes.join(" ")}`].slice(-20);
  return { ...result, success };
}
export function restoreSave(value: unknown): World | null {
  try {
    if (!value || typeof value !== "object") return null;
    const s = value as Save;
    if (!keys(s, ["version", "runId", "entries"]) || s.version !== 1 || !text(s.runId, 80) || !/^[\w-]{8,80}$/.test(s.runId) || !Array.isArray(s.entries) || s.entries.length > MAX_TURNS) return null;
    let w = initialWorld(s.runId);
    for (const e of s.entries) { if (!e || !keys(e, ["proposal", "roll"]) || !validProposal(e.proposal)) return null; w = resolve(w, e.proposal, e.roll).world; }
    return w;
  } catch { return null; }
}
export const binding = (s: Save) => JSON.stringify(s); // Exact local snapshot, not an authentication claim.
export function newSave(): Save { return { version: 1, runId: crypto.randomUUID(), entries: [] }; }
