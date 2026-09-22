import type { Effect, Proposal, Save } from "../../app/living-dungeon/freeplay/v2/engine";
import { effect } from "./freeplay";
export { effect };
export const fresh = (suffix = "base"): Save => ({ version: 2, runId: `agreements-test-${suffix}`, base: null, entries: [] });
export const proposal = (effects: Effect[], fields: Partial<Proposal> = {}): Proposal => ({ garyDecision: fields.agreements?.length ? "accepts-deal" : "none", status: "ready", understanding: "Try an idea in the room.", assumption: "Use only what is here.", reason: "The room can react to this attempt.", risk: "safe", effects, agreements: [], ...fields });
export const loan = proposal([
  effect({ text: "Bring my key back intact. You and the mapmaker can go." }),
  effect({ kind: "move", target: "key", place: "player" }),
], { risk: "uncertain", agreements: ["return-key"], understanding: "Ask to borrow Gary’s key and promise to return it before leaving." });
export const honour = proposal([
  effect({ kind: "tag", target: "milo", tag: "bound", enabled: false }),
  effect({ kind: "move", target: "key", place: "gary" }),
  effect({ kind: "tag", target: "door", tag: "open", enabled: true }),
  effect({ kind: "move", target: "milo", place: "entry" }),
], { understanding: "Free Milo, return the key and leave together as agreed." });
export const fire = proposal([effect({ kind: "tag", target: "planks", tag: "burning", enabled: true })], { understanding: "Use the torch to set the planks on fire." });
