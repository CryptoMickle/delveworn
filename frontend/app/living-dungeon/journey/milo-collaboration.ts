/** New explicit actions only: historic repairs and following orders remain unchanged. */
import type { Effect, Proposal, World } from "./engine";
import type { RoomBeat } from "./room-events";
import { canFollow, following } from "./milo-company";
import { rejoinMilo } from "./milo-wait";
import { cancelHelper } from "./milo-help";
import { approachForEffect, clearContact, type ContactMotion } from "./physical-contact";
import { chosenRepairInputs, repairName } from "./chosen-repair";
import { roomLayout } from "./scene-layout";
import { floorDistance, walkRoute, type Point } from "./navigation";

export const collaborationRules = (w: World) => !!w.opening;
export const repairEffect = (e: Effect): Effect => e.kind === "assist-repair" ? {...e,kind:"fit-repair"} : e;

export function beginCollaboration(w: World, e: Effect, changes: string[]) {
  if (e.kind !== "assist-repair") return;
  if (!collaborationRules(w) || !canFollow(w)) throw new Error("Milo must be here, free and able to move safely before he can help you repair this.");
  rejoinMilo(w);
  cancelHelper(w,"Milo stops his previous task to help with your repair.",changes);
  if (w.company && w.company.status !== "ended") {
    w.company.status="ended";w.company.message="Milo stops following or waiting to help with your repair.";changes.push(w.company.message);
  }
  chosenRepairInputs(w,repairEffect(e));
}

/** The painted loading ramp extends onto the floor below its exit gate. New
 * collaborative work uses that actual surface; old solo-repair anchors stay frozen. */
export const collaborationPoint = (w: World,e: Effect): Point => e.target === "stores-door" ? {left:88,top:50} : roomLayout(w).pointFor(e.target);
function readableWorkApproach(w:World,actor:string,focus:Point,preferred:Point,motions:ContactMotion[]) {
  const from=roomLayout(w).pointFor(actor),route=walkRoute(w,preferred,from,actor);
  if(route && floorDistance(preferred,focus)<=11.1 && clearContact(w,actor,focus,preferred,"object")) {
    motions.push({actor,route,focus});w.actors={...w.actors,[actor]:preferred};
    if(actor === "player" && w.navigation)w.navigation.point=preferred;
    return;
  }
  approachForEffect(w,actor,focus,"object",motions);
}
/** Called after the player's checked material collection and approach. */
export function prepareCollaboration(w: World, e: Effect, motions: ContactMotion[], changes: string[]): RoomBeat | undefined {
  if (e.kind !== "assist-repair") return;
  if(e.target === "stores-door") {
    const focus=collaborationPoint(w,e);
    readableWorkApproach(w,"player",focus,{left:90,top:64},motions);
    readableWorkApproach(w,"milo",focus,{left:77.2,top:50},motions);
  } else approachForEffect(w,"milo",e.target,"object",motions);
  const part=w.things.find(t=>t.id===e.materials[0])!;
  const text=`Milo steadies ${part.name} at ${repairName(w,e.target)} while you work.`;
  changes.push(text);
  return {kind:"notice",target:"milo",name:"Milo helps",text,point:roomLayout(w).pointFor("milo"),frame:structuredClone(w)};
}

/** This mode exists only after a new alongside order. It cannot change old follow replays. */
export function prepareAlongside(w: World, e: Effect, motions: ContactMotion[]) {
  if (!w.company?.beforeInteraction || !following(w) || !canFollow(w)
    || ["help","assist-repair","reflect","remember","forget","promise","wait","travel"].includes(e.kind)) return;
  approachForEffect(w,"milo","player","contact",motions);
}

export function authorizesCollaboration(text: string) {
  if(/\?|\b(?:if|would|could|can Milo|did|yesterday|earlier|previously|said|told|don't|do not|not to|never|instead of|without Milo|think about|thinking about|consider)\b/i.test(text))return false;
  return /\bMilo\b/i.test(text) && /\b(?:help(?:ing)?|hold|steady|steadies|support|lend me a hand|with Milo)\b/i.test(text) && /\b(?:repair(?:ing)?|fix(?:ing)?|mend(?:ing)?|while I|as I|together|help me|lend me a hand)\b/i.test(text);
}
// Deliberately narrow fresh-request coverage. Questions, quotations about past
// instructions and hypothetical/negated instructions remain with the model.
export function requestedCollaboration(text: string): "repair" | "alongside" | undefined {
  if (/\?|\b(?:if|would|could|can Milo|did|yesterday|earlier|previously|said|told|don't|do not|not to|never|instead of|without Milo|think about|thinking about|consider)\b/i.test(text)) return;
  if (/\bMilo[, :]\s*(?:please\s+)?(?:hold|steady|support)\b[^.!?]{0,100}\b(?:boards?|part|patch|timber|steady)\b/i.test(text)
    && /\b(?:repair|fix)\b/i.test(text)) return "repair";
  if (/\b(?:ask|have|get) Milo to (?:help|hold|steady|support)\b/i.test(text) && /\b(?:repair|fix)\b/i.test(text)) return "repair";
  if (/\b(?:keeping|keep) Milo (?:right )?(?:beside|with|close to) me\b/i.test(text)
    || /^\s*(?:Milo[, :]\s*)?(?:please\s+)?(?:stay|walk|come) (?:right )?(?:beside|with|close to) me\b/i.test(text)) return "alongside";
}
export function collaborationIssue(w: World, p: Proposal, text: string): string {
  if (!collaborationRules(w) || p.status !== "ready") return "";
  const request=requestedCollaboration(text);
  if(request === "repair" && !p.effects.some(e=>e.kind==="assist-repair")) return "You explicitly asked Milo to steady the repair part. Use assist-repair with the same chosen part and tool so he actually approaches and helps; prose alone cannot perform his contribution.";
  if(request === "alongside" && !(w.company?.beforeInteraction && following(w)) && !p.effects.some(e=>e.kind==="help"&&e.target==="milo"&&e.name==="alongside")) return "You explicitly asked Milo to stay beside you. Use help with target milo and name alongside before the requested interaction; he must approach before it happens.";
  if(p.effects.some(e=>e.kind==="assist-repair") && !authorizesCollaboration(text)) return "The repair does not require Milo. Keep it a solo fit-repair unless you explicitly ask for his help.";
  return "";
}
export const COLLABORATION_INSTRUCTIONS = `
In this opening, repair help is optional and physical. If the player explicitly asks Milo to hold or steady the chosen part while they repair, use assist-repair with target: the damaged ramp or machine and materials:[chosen part id,chosen tool id], preserving the exact roles from fit-repair. A flexible winch harness may omit the tool. It takes one repair turn, with actual player collection, both approaches, Milo supporting, then completion. It grants no bonus, extra material or permission. Milo must be here, alive, free and able to reach the repair; a fight prevents this cooperative work. This explicitly replaces his previous fetch/hold/follow task without teleporting a held item. Do not add a separate generic hold job or claim incidental help with a solo fit-repair. All existing part/tool/ownership/cooling/risk rules still apply. Solo repairs stay available.
For a new explicit request to keep Milo beside the player during another action, use help(target:milo,name:alongside,materials:[],place:player), safe, BEFORE the action. It establishes voluntary following with a checked Milo approach before the dependent physical interaction. A new order takes one turn; each later action keeps its normal turn cost. If world.company.beforeInteraction is true and status is following/blocked, do not repeat the order. An already-following Milo can upgrade an older following mode alongside the dependent interaction without another order turn. If a path is blocked, the dependent effect does not happen. Never replace the room interaction with company alone, claim he is nearby without a checked route, or start a task from a question, negation or historical reference. Existing cancellation, waiting, other jobs and combat can end company.
`;
