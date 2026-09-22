import { resolve, initialWorld, travelProposal, type Save, type Proposal, type Effect } from "../../app/living-dungeon/journey/engine";
export const effect = (fields: Partial<Effect>): Effect => ({ kind: "say", target: "gary", tag: "quiet", enabled: false, place: "table", materials: [], name: "", traits: [], text: "", ...fields });
export const proposal = (effects: Effect[], fields: Partial<Proposal> = {}): Proposal => ({ garyDecision: fields.agreements?.length ? "accepts-deal" : "none", status: "ready", understanding: "Try our own approach.", assumption: "Use what we actually have.", reason: "A plausible attempt with consequences.", risk: "safe", effects, agreements: [], ...fields });
export const loan = proposal([effect({ text: "Return my key before leaving here. No fires on your journey, either." }), effect({ kind: "move", target: "key", place: "player" })], { agreements: ["return-key", "no-fire"], risk: "uncertain" });
export const rescue = proposal([effect({ kind: "tag", target: "milo", tag: "bound", enabled: false }), effect({ kind: "move", target: "key", place: "gary" }), effect({ kind: "tag", target: "door", tag: "open", enabled: true })]);
export const pack = proposal([effect({ kind: "move", target: "water-jug", place: "player" }), effect({ kind: "move", target: "bell", place: "player" }), effect({ kind: "move", target: "rope", place: "player" }), effect({ kind: "craft", materials: ["planks", "cloth"], name: "Cloaked screen", text: "A portable wooden screen with a cloth cover.", traits: ["wooden", "cloth", "portable", "barrier"], place: "player" })]);
export const supplies = proposal([effect({ kind: "move", target: "hammer", place: "player" }), effect({ kind: "move", target: "canvas", place: "player" }), effect({ kind: "move", target: "stores-water", place: "player" }), effect({ target: "kevin", text: "Take the spares. Try to return with the same number of limbs." })]);
export const wait = proposal([effect({ kind: "wait", target: "" })]);
export const open = (id: string) => proposal([effect({ kind: "tag", target: id, tag: "open", enabled: true })], { risk: "bold" });
export function fixture(destination = 0): Save {
 const save: Save = { version: 1, runId: "journey-test-base", entries: [] };
 let w = initialWorld(save.runId);
 const apply = (p: Proposal) => { w = resolve(w, p, 0).world; save.entries.push({ proposal: p, roll: 0 }); };
 apply(loan); apply(rescue); apply(pack);
 for (let i = 1; i <= destination; i++) { if (i === 3) apply(open("archive-door")); apply(travelProposal(w, i)); if (i === 1) apply(supplies); }
 return save;
}
