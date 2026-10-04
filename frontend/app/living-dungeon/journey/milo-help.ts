import { openingItemPermission, openingGateConsent } from './opening-rules';
/** One explicit, interruptible job. Progress is driven by committed room turns,
 * never by playback, rendering, elapsed wall time or an AI reply alone. */
import type { Effect, Proposal, Thing, World } from "./engine";
import type { RoomBeat } from "./room-events";
import { contactRoute, clearContact } from "./physical-contact";
import { opponents } from "./combat";
import { roomDefinition } from "./rooms";
import {deeperJourney} from './side-trip';
import { courierCanCloseGate } from "./report-delivery";
import { characterCapabilities } from "./world-rules";
import { roomLayout, type Point } from "./scene-layout";
import { floorDistance, floorPlace, validPoint, walkRoute } from "./navigation";

export type MiloTask = { kind?: "hold"; target?: string; item: string; room: number; phase: "collecting" | "returning" | "positioning" | "holding"; status: "working" | "blocked" | "done" | "cancelled"; message: string; started: number };
export const helperRules = (w: World) => (w.living?.rules ?? 0) >= 8;
export const activeHelper = (w: World) => !!w.helper && ["working", "blocked"].includes(w.helper.status);
const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === "party"));
const point = (w: World, id: string) => roomLayout(w).pointFor(id);
const copy = <T,>(v: T): T => structuredClone(v);
const freeItem = (w: World, t: Thing) => t.kind === "object" && t.tags.includes("portable") && !t.tags.some(tag => ["burning", "broken"].includes(tag))
  && !w.attachments.some(a => a.material === t.id || a.target === t.id) && !w.living?.links.some(a => a.material === t.id || a.target === t.id);
function permission(w: World, item: Thing) {
  const scoped = openingItemPermission(w,item); if (scoped !== undefined) return scoped;
  if (["entry", "table", "gate", "milo"].includes(item.place)) return true;
  const owner = local(w, item.place);
  return !!owner && characterCapabilities(w, owner.id).canSpeak && (owner.tags.includes("friendly") || owner.id === "gary" && item.id === "key" && w.garyPermission);
}
export function canMiloFetch(w: World, item: Thing) {
  return helperRules(w) && !!local(w,"milo") && characterCapabilities(w,"milo").canMove && freeItem(w,item) && permission(w,item)
    && item.place !== "player" && !(activeHelper(w) && w.helper!.kind !== "hold" && w.helper!.item === item.id);
}
export const activeHold = (w: World) => activeHelper(w) && w.helper!.kind === "hold";
export function canMiloHold(w: World, item: Thing, target: string = roomDefinition(w.room).door) {
  const gate = local(w, target);
  const mechanism=deeperJourney(w)&&w.room===6&&target==='works-sluice';
  return helperRules(w) && !!local(w,"milo") && characterCapabilities(w,"milo").canMove && !opponents(w).length
    && !!gate && (gate.id === roomDefinition(w.room).door || mechanism) && !gate.tags.some(t => t === "broken" || t === "burning")
    && !w.attachments.some(a => a.target === target && a.mode === "brace")
    && freeItem(w,item) && (item.place === "player" || permission(w,item)) && item.tags.some(t => t === "flexible" || t === "wooden")
    && !(activeHold(w) && w.helper!.item === item.id && w.helper!.target === target);
}
/** Context buttons recommend obvious supports, rather than treating every
 * flexible object (including an archive sheet) as a rope. This is deliberately
 * narrower than engine legality: players may still propose unusual uses, and
 * existing saved holding tasks retain their original rules. */
export function suggestMiloHold(w: World, item: Thing, target: string = roomDefinition(w.room).door): boolean {
  if (!canMiloHold(w, item, target)) return false;
  return item.tags.includes("wooden")
    || item.tags.includes("flexible") && !item.tags.includes("cloth")
    || item.id === "pens-harness"
    || !!w.living?.functions[item.id]?.includes("brace");
}
/** Holding is an ongoing physical relationship, not an open tag or a permanent
 * brace. Asking while the door is closed readies Milo without opening it. */
function invalidHold(w: World): string | null {
  if (!activeHold(w)) return null;
  const task=w.helper!, item=local(w,task.item), gate=local(w,task.target!);
  if (task.room !== w.room || w.won) return "Milo releases the support as you leave together.";
  if (!characterCapabilities(w,"milo").canMove || !characterCapabilities(w,"player").canSpeak) return "Milo can no longer hold the support.";
  if (opponents(w).length) return "Milo lets go and takes cover as the fight starts.";
  if (!gate || gate.tags.some(t => t === "broken" || t === "burning") || !item || !freeItem(w,item)) return "Milo stops: the support or gate is no longer usable.";
  if (w.attachments.some(a => a.target === gate.id && a.mode === "brace")) return "Milo lets go: a fixed brace now supports the gate.";
  if (task.phase !== "collecting" && item.place !== "milo") return "Milo lets go: he no longer has the support.";
  if (task.phase === "holding" && (floorDistance(point(w,"milo"),point(w,gate.id)) > 11.1 || !clearContact(w,"milo",gate.id,point(w,"milo"),"object",true))) return "Milo lets go because he can no longer reach the gate.";
  return null;
}
export function holdingGate(w: World) {
  return activeHold(w) && w.helper!.target===roomDefinition(w.room).door && w.helper!.phase === "holding" && !invalidHold(w) && !!local(w,w.helper!.target!)?.tags.includes("open");
}
export function maintainHold(w: World, changes: string[]) {
  const reason=invalidHold(w); if (reason) cancelHelper(w,reason,changes);
}
export function helperStatus(w: World): string {
  const task=w.helper!, item=local(w,task.item)?.name ?? "your item";
  if(task.status === "blocked") return task.message;
  if(task.kind === "hold" && task.target === "works-sluice") return task.phase === "holding" ? local(w,"works-sluice")?.tags.includes("open") ? `Holding the sluice open with ${item}. Leaving releases the water.` : `Ready at the sluice with ${item}. Turn the wheel when you are ready.` : task.phase === "collecting" ? `Fetching ${item} for the sluice.` : `Taking ${item} to the sluice.`;
  if(task.kind === "hold") return task.phase === "holding" ? holdingGate(w) ? `Holding the gate open with ${item}.` : "Ready at the gate. Open it and Milo will hold it." : task.phase === "collecting" ? `Fetching ${item} for the gate.` : `Taking ${item} to the gate.`;
  return `${task.phase === "collecting" ? "Fetching" : "Bringing you"} ${item}.`;
}
export function cancelHelper(w: World, reason: string, changes: string[]) {
  if (!activeHelper(w)) return;
  const item = local(w, w.helper!.item);
  w.helper!.status = "cancelled";
  w.helper!.message = `${reason}${item?.place === "milo" ? ` Milo keeps ${item.name} with him.` : ""}`;
  changes.push(w.helper!.message);
  // The old room still reacts when the party leaves. A permanent brace or real
  // permission can keep the gate open independently of Milo's released grip.
  if(w.helper!.kind === "hold" && (w.helper!.room !== w.room || w.won)) {
    const room=roomDefinition(w.helper!.room), gate=w.things.find(t=>t.id===w.helper!.target), guard=w.things.find(t=>t.id===room.watcher);
    if(gate?.tags.includes("open") && guard && characterCapabilities(w,guard.id).canWatch && guard.place === "gate"
      && !(openingGateConsent(w,guard) ?? guard.tags.some(t=>["friendly","bound","distracted"].includes(t))) && !(guard.id==="gary" && w.garyPermission)
      && (guard.id!=="witness" || courierCanCloseGate(w)) && !w.attachments.some(a=>a.target===gate.id && a.mode==="brace")) {
      gate.tags=gate.tags.filter(t=>t!=="open");changes.push(`${guard.name} closes the gate after Milo releases it.`);
    }
  }
}
/** A new explicit use takes precedence. Implicit tool selection excludes the
 * reserved material instead, so it cannot silently take Milo's current job. */
export function interruptHelper(w: World, e: Effect, changes: string[]) {
  if (!activeHelper(w) || ["help", "say", "reflect", "remember", "forget", "promise"].includes(e.kind)) return;
  if(activeHold(w) && (e.kind === "move" && e.target === "milo" || e.kind === "contact" && e.target === "milo" && e.name !== "touch" || e.kind === "tag" && e.target === w.helper!.target && e.tag === "open" && !e.enabled)) { cancelHelper(w,"Milo releases his support for your new request.",changes); return; }
  if (e.target === w.helper!.item || e.kind !== "place" && e.materials.includes(w.helper!.item)) cancelHelper(w, activeHold(w) ? "Milo lets go because you take over the material." : "Milo stops fetching it because you take over.", changes);
}
export function applyHelper(w: World, e: Effect, p: Proposal, changes: string[]): boolean {
  if (e.kind !== "help") return false;
  if (!local(w,"milo")) throw new Error("Milo is not here. Return to him before asking for help.");
  if (!helperRules(w)) throw new Error("Milo's errands need a current journey.");
  if (e.target !== "milo" || p.risk !== "safe" || p.agreements.length || !["bring", "hold", "cancel"].includes(e.name)) throw new Error("Ask Milo to fetch an item, hold a gate, or stop his task, as a safe request.");
  if (e.name === "cancel") {
    if (e.materials.length || !activeHelper(w)) throw new Error("Milo has no active errand to stop.");
    cancelHelper(w, activeHold(w) ? "Milo lets go and stops his holding task." : "Milo stops his errand where he is.", changes); return true;
  }
  if (e.name === "hold") {
    const item=local(w,e.materials[0]), gate=local(w,e.materials[1]);
    if(e.materials.length !== 2 || e.place !== "gate" || !item || !gate || !canMiloHold(w,item,gate.id)) throw new Error("A free Milo can hold this room's intact gate, or the works sluice, with one available rope or wooden support. Choose the support and mechanism; end any fight first.");
    cancelHelper(w,`Milo leaves his previous task to support ${gate.id==='works-sluice'?'the sluice':'the gate'}.`,changes);
    w.helper={kind:"hold",target:gate.id,item:item.id,room:w.room,phase:item.place==="milo"?"positioning":"collecting",status:"working",started:w.turn+1,message:`Milo agrees to hold ${gate.name} with ${item.name}. He must collect it and reach the ${gate.id==='works-sluice'?'sluice':'gate'} first.`};
    changes.push(w.helper.message);return true;
  }
  if (!characterCapabilities(w, "milo").canMove) throw new Error("Free Milo before asking him to fetch something.");
  if (e.materials.length !== 1 || e.place !== "player") throw new Error("Choose one real item for Milo to bring to you.");
  const item = local(w, e.materials[0]);
  if (item?.place === "player") throw new Error("You already carry that item.");
  if (!item || !freeItem(w, item) || !permission(w, item)) throw new Error("Milo can fetch a loose, intact item here, or one its owner has agreed to share. Release attached materials first.");
  if (activeHelper(w) && w.helper!.kind !== "hold" && w.helper!.item === item.id) throw new Error("Milo is already fetching that. Keep acting, wait, or ask him to stop.");
  cancelHelper(w, activeHold(w) ? `Milo releases the ${w.helper!.target==='works-sluice'?'sluice':'gate'} for his new errand.` : "Milo leaves his previous errand for the new one.", changes);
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
/** Stand beside the entrance instead of behind the guard and the approaching
 * player. Only the new holding task uses this preference; historical errands
 * keep their routes. A clear reachable fallback still permits cramped rooms. */
function holdRoute(w: World, target: string): Point[] | null {
  const gate=point(w,target), start=point(w,"milo");
  for(const angle of [Math.PI/2, Math.PI*3/8, Math.PI*5/8, Math.PI/4, Math.PI*3/4]) {
    const spot={left:gate.left+Math.cos(angle)*11,top:gate.top+Math.sin(angle)*11/.667};
    if(!validPoint(spot) || !clearContact(w,"milo",target,spot,"object")) continue;
    if(floorDistance(start,spot)<.1) return [];
    const route=walkRoute(w,spot,start,"milo");if(route)return route;
  }
  return contactRoute(w,"milo",target,"object");
}
export function advanceHelper(w: World, changes: string[]): RoomBeat[] {
  if (!activeHelper(w)) return [];
  const task = w.helper!, beats: RoomBeat[] = [], item = local(w, task.item);
  const notice = (text: string) => beats.push({ kind: "notice", target: "milo", name: "Milo", text, point: point(w, "milo"), frame: copy(w) });
  const cancel = (text: string) => { cancelHelper(w, text, changes); notice(task.message); return beats; };
  if(task.kind === "hold") {
    const reason=invalidHold(w);if(reason)return cancel(reason);
    if(task.phase === "holding") {
      const message=holdingGate(w) ? `Milo holds ${local(w,task.target!)!.name} open with ${item!.name}. Letting go removes his support.` : "Milo is ready at the closed gate. Open it and he will hold it.";
    if(task.target==='works-sluice') {
      const sluiceMessage=local(w,'works-sluice')?.tags.includes('open')?'Milo holds the sluice against the water. He will release it when the party leaves.':'Milo is ready at the sluice. Turn it, and he will hold it.';
      if(task.message!==sluiceMessage){task.message=sluiceMessage;changes.push(sluiceMessage);notice(sluiceMessage);}return beats;
    }
    if(task.message !== message){task.message=message;changes.push(message);notice(message);}return beats;
    }
  }
  if (w.room !== task.room || w.won) return cancel("Milo stops the errand as you leave together.");
  if (!characterCapabilities(w, "milo").canMove || !characterCapabilities(w, "player").canSpeak) return cancel("Milo can no longer continue the errand.");
  if (!item || !freeItem(w, item)) return cancel("Milo stops: that item is no longer available.");
  if (item.place === "player" && task.kind !== "hold") return cancel("Milo stops: you already have the item.");
  if (task.phase === "returning" && item.place !== "milo") return cancel("Milo stops: he no longer carries the item.");
  if (task.phase === "collecting" && !(task.kind === "hold" && item.place === "player") && !permission(w, item)) return cancel("Milo stops: the owner is no longer willing to share it.");
  const returning = task.phase === "returning", positioning = task.phase === "positioning", holder = local(w, item.place);
  const target = positioning ? task.target! : returning ? "player" : holder?.kind === "person" ? holder.id : item.id;
  const route = positioning ? holdRoute(w,target) : contactRoute(w, "milo", target, returning || holder?.kind === "person" ? "contact" : "object");
  if (route === null || returning && local(w, "player")!.tags.includes("bound")) {
    const message = returning && local(w, "player")!.tags.includes("bound") ? "Milo is waiting for you to free your hands." : `Milo cannot reach ${positioning ? task.target==='works-sluice'?'the sluice':'the gate' : returning ? "you" : item.name}. Clear a path; he will try again after your next action.`;
    if (task.status !== "blocked" || task.message !== message) { task.status = "blocked"; task.message = message; changes.push(message); notice(message); }
    return beats;
  }
  task.status = "working"; task.message = positioning ? `Milo carries ${item.name} to the ${task.target==='works-sluice'?'sluice':'gate'}.` : returning ? `Milo is bringing ${item.name} to you.` : `Milo is going to fetch ${item.name}.`;
  if (route.length) {
    const portion = shortRoute(route), end = portion.at(-1)!;
    beats.push({ kind: "approach", target: "milo", name: "Milo", text: task.message, from: portion[0], point: end, route: portion, face: { milo: point(w, target) }, frame: copy(w) });
    w.actors = { ...w.actors, milo: end }; local(w, "milo")!.place = floorPlace(end);
    if (floorDistance(end, route.at(-1)!) > .01) { changes.push(task.message); return beats; }
  }
  if(positioning) {
    task.phase="holding";task.message=task.target==='works-sluice'?(local(w,task.target)?.tags.includes('open')?'Milo holds the sluice against the water.':'Milo is ready at the sluice. Turn it, and he will hold it.'):holdingGate(w) ? `Milo holds ${local(w,task.target!)!.name} open with ${item.name}. Letting go removes his support.` : "Milo is ready at the closed gate. Open it and he will hold it.";
    changes.push(task.message);notice(task.message);return beats;
  }
  const from = point(w, item.id);
  item.place = returning ? "player" : "milo"; item.room = "party";
  task.phase = task.kind === "hold" ? "positioning" : "returning"; task.status = returning ? "done" : "working";
  task.message = returning ? `Milo hands you ${item.name}. His errand is complete.` : task.kind === "hold" ? `Milo picks up ${item.name} to support the ${task.target==='works-sluice'?'sluice':'gate'}.` : `Milo picks up ${item.name}. He will bring it to you next.`;
  changes.push(task.message);
  beats.push({ kind: "transfer", target: item.id, name: item.name, text: task.message, from, point: point(w, item.place), item: copy(item), frame: copy(w) });
  return beats;
}
export function holdProposal(item: string, gate: string): Proposal {
  return {...helperProposal("bring",item),understanding:gate==='works-sluice'?"Ask Milo to hold the sluice with this material.":"Ask Milo to hold the gate open with this material.",assumption:gate==='works-sluice'?"He must reach the wheel first. Turn it normally; his grip releases when you leave.":"He must reach the gate first. Open it normally; Milo does not grant passage or fix broken routes.",effects:[{kind:"help",target:"milo",name:"hold",materials:[item,gate],place:"gate",tag:"quiet",enabled:false,traits:[],text:""}]};
}
export function helperProposal(name: "bring" | "cancel" | "wait", item = ""): Proposal {
  return { status: "ready", garyDecision: "none", agreements: [], understanding: name === "wait" ? "Wait while Milo works." : name === "cancel" ? "Ask Milo to stop his errand." : "Ask Milo to bring me this item.", assumption: "Milo can stop or change errands. Anything he has already picked up stays with him.", reason: "", risk: "safe", effects: [{ kind: name === "wait" ? "wait" : "help", target: name === "wait" ? "" : "milo", name: name === "wait" ? "" : name, materials: item ? [item] : [], place: "player", tag: "quiet", enabled: false, traits: [], text: "" }] };
}
