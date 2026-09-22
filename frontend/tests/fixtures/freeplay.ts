import type { Effect, Proposal, Save } from "../../app/living-dungeon/freeplay/engine";
export const emptyEffect: Effect = { kind: "say", target: "gary", tag: "quiet", enabled: false, place: "table", materials: [], name: "", traits: [], text: "" };
export const effect = (fields: Partial<Effect>): Effect => ({ ...emptyEffect, ...fields });
export const proposal = (effects: Effect[], fields: Partial<Proposal> = {}): Proposal => ({ status: "ready", understanding: "Try an idea in the room.", assumption: "Use only what is here.", reason: "The room can react to this attempt.", risk: "safe", effects, ...fields });
export const fresh = (suffix = "base"): Save => ({ version: 1, runId: `freeplay-test-${suffix}`, entries: [] });
export const conversation = proposal([effect({ text: "I've missed lunch. A guard cannot work on an empty stomach." })], { understanding: "Ask Gary what is bothering him." });
export const bargain = proposal([
  effect({ kind: "consume", target: "cheese" }),
  effect({ kind: "tag", target: "gary", tag: "friendly", enabled: true }),
  effect({ kind: "move", target: "key", place: "player" }),
  effect({ text: "Lunch for a key? All right. I never saw you." }),
], { understanding: "Offer Gary your cheese in exchange for the key.", risk: "uncertain" });
export const screen = proposal([effect({ kind: "craft", target: "", materials: ["planks", "cloth"], name: "Cloaked screen", traits: ["wooden", "cloth", "portable", "barrier"], text: "A wooden frame draped with cloth; it can conceal a person or something small.", place: "table" })], { understanding: "Build a screen from the planks and cloak." });
export const escape = proposal([
  effect({ kind: "tag", target: "milo", tag: "bound", enabled: false }),
  effect({ kind: "tag", target: "door", tag: "open", enabled: true }),
  effect({ kind: "move", target: "milo", place: "entry" }),
], { understanding: "Unlock Milo, open the gate and bring him to the entrance." });
