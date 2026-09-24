/** One explicit, interruptible job. Progress is driven by committed room turns,
 * never by playback, rendering, elapsed wall time or an AI reply alone. */
import type { Effect, Proposal, Thing, World } from "./engine";
import type { RoomBeat } from "./room-events";
import { contactRoute } from "./physical-contact";
import { characterCapabilities } from "./world-rules";
import { roomLayout, type Point } from "./scene-layout";
import { floorDistance, floorPlace } from "./navigation";

export type MiloTask = { item: string; room: number; phase: "collecting" | "returning"; status: "working" | "blocked" | "done" | "cancelled"; message: string; started: number };
export const helperRules = (w: World) => (w.living?.rules ?? 0) >= 8;
export const activeHelper = (w: World) => !!w.helper && ["working", "blocked"].includes(w.helper.status);
const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === "party"));
const point = (w: World, id: string) => roomLayout(w).pointFor(id);
const copy = <T,>(v: T): T => structuredClone(v);
const freeItem = (w: World, t: Thing) => t.kind === "object" && t.tags.includes("portable") && !t.tags.some(tag => ["burning", "broken"].includes(tag))
  && !w.attachments.some(a => a.material === t.id || a.target === t.id) && !w.living?.links.some(a => a.material === t.id || a.target === t.id);
function permission(w: World, item: Thing) {
  if (["entry", "table", "gate", "milo"].includes(item.place)) return true;
  const owner = local(w, item.place);
  return !!owner && characterCapabilities(w, owner.id).canSpeak && (owner.tags.includes("friendly") || owner.id === "gary" && item.id === "key" && w.garyPermission);
}
export function canMiloFetch(w: World, item: Thing) {
  return helperRules(w) && characterCapabilities(w,"milo").canMove && freeItem(w,item) && permission(w,item)
    && item.place !== "player" && !(activeHelper(w) && w.helper!.item === item.id);
}
export function cancelHelper(w: World, reason: string, changes: string[]) {
  if (!activeHelper(w)) return;
  const item = local(w, w.helper!.item);
  w.helper!.status = "cancelled";
  w.helper!.message = `${reason}${item?.place === "milo" ? ` Milo keeps ${item.name} with him.` : ""}`;
  changes.push(w.helper!.message);
}
/** A new explicit use takes precedence. Implicit tool selection excludes the
 * reserved material instead, so it cannot silently take Milo's current job. */
export function interruptHelper(w: World, e: Effect, changes: string[]) {
  if (!activeHelper(w) || ["help", "say", "reflect", "remember", "forget", "promise"].includes(e.kind)) return;
  if (e.target === w.helper!.item || e.materials.includes(w.helper!.item)) cancelHelper(w, "Milo stops fetching it because you take over.", changes);
}
export function applyHelper(w: World, e: Effect, p: Proposal, changes: string[]): boolean {
  if (e.kind !== "help") return false;
  if (!helperRules(w)) throw new Error("Milo's errands need a current journey.");
  if (e.target !== "milo" || p.risk !== "safe" || p.agreements.length || !["bring", "cancel"].includes(e.name)) throw new Error("Ask Milo to bring one thing, or stop his current errand, as a safe request.");
  if (e.name === "cancel") {
    if (e.materials.length || !activeHelper(w)) throw new Error("Milo has no active errand to stop.");
    cancelHelper(w, "Milo stops his errand where he is.", changes); return true;
  }
  if (!characterCapabilities(w, "milo").canMove) throw new Error("Free Milo before asking him to fetch something.");
  if (e.materials.length !== 1 || e.place !== "player") throw new Error("Choose one real item for Milo to bring to you.");
  const item = local(w, e.materials[0]);
  if (item?.place === "player") throw new Error("You already carry that item.");
  if (!item || !freeItem(w, item) || !permission(w, item)) throw new Error("Milo can fetch a loose, intact item here, or one its owner has agreed to share. Release attached materials first.");
  if (activeHelper(w) && w.helper!.item === item.id) throw new Error("Milo is already fetching that. Keep acting, wait, or ask him to stop.");
  cancelHelper(w, "Milo leaves his previous errand for the new one.", changes);
  w.helper = { item: item.id, room: w.room, phase: item.place === "milo" ? "returning" : "collecting", status: "working", started: w.turn + 1, message: `Milo agrees to bring you ${item.name}. He moves after each action until he delivers it or you stop him.` };
  changes.push(w.helper.message); return true;
}

/** No more than this much floor per committed action. A handover is always a
 * separate phase from pickup, leaving room to change the instruction. */
function shortRoute(route: Point[], allowance = 18) {
  const out = [route[0]]; let left = allowance;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i], gap = floorDistance(a, b);
    if (gap <= left) { out.push(b); left -= gap; }
    else { out.push({ left: a.left + (b.left - a.left) * left / gap, top: a.top + (b.top - a.top) * left / gap }); break; }
  }
  return out;
}
export function advanceHelper(w: World, changes: string[]): RoomBeat[] {
  if (!activeHelper(w)) return [];
  const task = w.helper!, beats: RoomBeat[] = [], item = local(w, task.item);
  const notice = (text: string) => beats.push({ kind: "notice", target: "milo", name: "Milo", text, point: point(w, "milo"), frame: copy(w) });
  const cancel = (text: string) => { cancelHelper(w, text, changes); notice(task.message); return beats; };
  if (w.room !== task.room || w.won) return cancel("Milo stops the errand as you leave together.");
  if (!characterCapabilities(w, "milo").canMove || !characterCapabilities(w, "player").canSpeak) return cancel("Milo can no longer continue the errand.");
  if (!item || !freeItem(w, item)) return cancel("Milo stops: that item is no longer available.");
  if (item.place === "player") return cancel("Milo stops: you already have the item.");
  if (task.phase === "returning" && item.place !== "milo") return cancel("Milo stops: he no longer carries the item.");
  if (task.phase === "collecting" && !permission(w, item)) return cancel("Milo stops: the owner is no longer willing to share it.");
  const returning = task.phase === "returning", holder = local(w, item.place);
  const target = returning ? "player" : holder?.kind === "person" ? holder.id : item.id;
  const route = contactRoute(w, "milo", target, returning || holder?.kind === "person" ? "contact" : "object");
  if (route === null || returning && local(w, "player")!.tags.includes("bound")) {
    const message = returning && local(w, "player")!.tags.includes("bound") ? "Milo is waiting for you to free your hands." : `Milo cannot reach ${returning ? "you" : item.name}. Clear a path; he will try again after your next action.`;
    if (task.status !== "blocked" || task.message !== message) { task.status = "blocked"; task.message = message; changes.push(message); notice(message); }
    return beats;
  }
  task.status = "working"; task.message = returning ? `Milo is bringing ${item.name} to you.` : `Milo is going to fetch ${item.name}.`;
  if (route.length) {
    const portion = shortRoute(route), end = portion.at(-1)!;
    beats.push({ kind: "approach", target: "milo", name: "Milo", text: task.message, from: portion[0], point: end, route: portion, face: { milo: point(w, target) }, frame: copy(w) });
    w.actors = { ...w.actors, milo: end }; local(w, "milo")!.place = floorPlace(end);
    if (floorDistance(end, route.at(-1)!) > .01) { changes.push(task.message); return beats; }
  }
  const from = point(w, item.id);
  item.place = returning ? "player" : "milo"; item.room = "party";
  task.phase = "returning"; task.status = returning ? "done" : "working";
  task.message = returning ? `Milo hands you ${item.name}. His errand is complete.` : `Milo picks up ${item.name}. He will bring it to you next.`;
  changes.push(task.message);
  beats.push({ kind: "transfer", target: item.id, name: item.name, text: task.message, from, point: point(w, item.place), item: copy(item), frame: copy(w) });
  return beats;
}
export function helperProposal(name: "bring" | "cancel" | "wait", item = ""): Proposal {
  return { status: "ready", garyDecision: "none", agreements: [], understanding: name === "wait" ? "Wait while Milo works." : name === "cancel" ? "Ask Milo to stop his errand." : "Ask Milo to bring me this item.", assumption: "Milo can stop or change errands. Anything he has already picked up stays with him.", reason: "", risk: "safe", effects: [{ kind: name === "wait" ? "wait" : "help", target: name === "wait" ? "" : "milo", name: name === "wait" ? "" : name, materials: item ? [item] : [], place: "player", tag: "quiet", enabled: false, traits: [], text: "" }] };
}
