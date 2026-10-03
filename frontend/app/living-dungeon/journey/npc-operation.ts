import { openingGateConsent } from './opening-rules';
/** Explicit authorship for delegated gate actions. Historical tag effects
 * remain player actions; dialogue never chooses who moves. */
import type { Effect, Proposal, World } from "./engine";
import { materialRules } from "./material-reach";
import { characterCapabilities } from "./world-rules";
import { roomDefinition } from "./rooms";
import { subdued } from "./combat";
import { approachForEffect, type ContactMotion } from "./physical-contact";
import { cancelHelper } from "./milo-help";
import { interruptCompany } from "./milo-company";

export const operationTag = (e: Effect): Effect => ({...e,kind:"tag",name:""});
const local = (w:World,id:string) => w.things.find(t=>t.id===id&&(t.room===w.room||t.room==="party"));
export function validateOperation(w:World,e:Effect,p:Proposal) {
  if(!materialRules(w))throw new Error("Asking someone to operate a gate needs a current free journey.");
  if(p.effects.filter(x=>x.kind==="operate").length!==1 || p.effects.some(x=>!["operate","say"].includes(x.kind)) || p.agreements.length || p.garyDecision!=="none")throw new Error("Ask for one gate action, optionally with dialogue. Make deals or prepare the gate separately.");
  const actor=local(w,e.name),gate=local(w,e.target);
  if(!actor||actor.kind!=="person"||actor.id==="player"||!characterCapabilities(w,actor.id).canMove)throw new Error("Choose a person here who is alive and has free hands to operate the gate.");
  if(!gate||gate.kind!=="object"||gate.id!==roomDefinition(w.room).door||e.tag!=="open"||e.materials.length||e.traits.length)throw new Error("Choose this room's exit gate, the person to operate it, and whether to open or close it.");
  if(gate.tags.some(t=>t==="broken"||t==="burning"))throw new Error("The gate needs to be intact and safe to handle. Repair or extinguish it first.");
  if(gate.tags.includes("open")===e.enabled)throw new Error(`${gate.name} is already ${e.enabled?"open":"closed"}.`);
  if(!e.enabled && w.attachments.some(a=>a.target===gate.id&&a.mode==="brace"))throw new Error("Remove the gate's support before asking someone to close it.");
  const willing=actor.id==="milo"||(!(w.opening && ["gary","kevin"].includes(actor.id)) && actor.tags.includes("friendly"))||actor.id==="gary"&&w.garyPermission;
  if(!willing&&p.risk==="safe")throw new Error(`${actor.name} may refuse. Ask with uncertain or bold risk, or gain their cooperation first.`);
  const guard=local(w,roomDefinition(w.room).watcher??"");
  if(e.enabled&&guard&&guard.id!==actor.id&&!subdued(w,guard.id)&&!(openingGateConsent(w,guard) ?? guard.tags.some(t=>["friendly","distracted","bound"].includes(t)))&&!(guard.id==="gary"&&w.garyPermission)&&p.risk!=="bold")throw new Error("The watcher still opposes this gate opening. A helper does not bypass them; allow bold risk or win their help.");
  return {actor,gate};
}
export function applyOperation(w:World,e:Effect,p:Proposal,changes:string[],motions:ContactMotion[]) {
  const {actor,gate}=validateOperation(w,e,p);
  if(actor.id==="milo") {
    interruptCompany(w,{...e,kind:"move",target:"milo"},changes);
    cancelHelper(w,"Milo stops his earlier task to operate the gate.",changes);
  }
  approachForEffect(w,actor.id,gate.id,"object",motions);
  gate.tags=e.enabled?[...gate.tags,"open"]:gate.tags.filter(t=>t!=="open");
  changes.push(`${actor.name} ${e.enabled?"opens":"closes"} ${gate.name}.`);
}
export function operationContext(w:World) {
  return materialRules(w)?{gate:roomDefinition(w.room).door,rule:"operate names the actual NPC in name and the gate in target. The NPC approaches before opening or closing it; the player stays put. A request is not friendship or permission for other actions."}:undefined;
}
/** Guard only explicit, single gate requests. Ambiguous pronouns and compound
 * creative instructions remain with the interpreter, never a keyword executor. */
export function requestedOperatorIssue(w:World,p:Proposal,text:string) {
  if(!materialRules(w)||p.status!=="ready")return "";
  const match=text.trim().match(/^(?:please\s+)?(?:ask\s+)?(?:the\s+)?(gary|milo|kevin|witness|echo|thud|overseer|miss\s+morgue(?:\s*\(witness\))?|chairman(?:\s+below)?(?:\s*\(echo\))?)(?:[,:]\s*|\s+)(?:(?:to|please|can you|could you|would you)\s+)*(open|close)\s+(?:(?:the|this|exit|onward|final)\s+)*(?:gate|door)[.!?]?$/i);
  if(!match)return "";
  const addressed=match[1].toLowerCase(),actor=addressed.startsWith("miss")?"witness":addressed.startsWith("chairman")?"echo":addressed,enabled=match[2].toLowerCase()==="open",gate=roomDefinition(w.room).door;
  if(p.effects.some(e=>e.kind==="tag"&&e.target===gate&&e.tag==="open") || p.effects.some(e=>e.kind==="operate"&&(e.name!==actor||e.target!==gate||e.enabled!==enabled)))return `The player asked ${actor} to ${enabled?"open":"close"} the gate. Use operate with that NPC as name; do not substitute the player or another NPC. If they cannot act, explain that without changing the gate.`;
  return "";
}
export function unsupportedOperatorClaim(w:World,p:Proposal) {
  const gate=roomDefinition(w.room).door;
  return materialRules(w)&&p.effects.some(e=>e.kind==="say"&&e.target!=="player"&&
    /\bI(?:(?:['’](?:ll|ve)|\s+(?:will|have))?\s+)(?:open(?:ed)?|close(?:d)?)\s+(?:(?:the|this|exit|onward|final)\s+)*(?:gate|door)\b/i.test(e.text)&&
    !/\b(?:if|unless|until|would|could)\b/i.test(e.text)&&!e.text.trim().endsWith("?")&&
    p.effects.some(action=>action.target===gate&&(action.kind==="tag"&&action.tag==="open"||action.kind==="operate")&&(action.kind!=="operate"||action.name!==e.target)));
}
export const OPERATION_INSTRUCTIONS = `
NPC gate actions: use operate(target=currentRoom.door,name=actual NPC id,tag=open,enabled=true to open or false to close,materials=[],traits=[],text=''). The named NPC physically approaches and operates the gate; the player stays put. A request such as "Ask Gary to open the exit gate" or "Gary, open the gate" must use operate with name=gary, NEVER a player tag(open) plus a claim that Gary did it, or a separate move of Gary. The NPC must be present, alive, unbound and have a clear path. Friendly people, Milo and Gary with permission cooperate safely; otherwise uncertain/bold, since they can refuse. Another unwilling watcher can still oppose a helper opening the gate: bold or gain that watcher's help first. Broken/hazardous gates and route requirements still apply. This action neither grants friendship, stops a fight, frees Milo, nor takes the party through the exit. Closing requires releasing supports first. One operate and optional say effects share ONE turn; no other preparation effects/agreements. A requested final travel may follow this exchange as its own step in the same request. Replies describing completion are heard after the door changes. Materials and custom machinery are not operated through this action. A gate already in the requested state needs only an honest spoken answer. Ordinary "open the gate" by the player remains tag(open); do not make an NPC do it unless the request names or clearly addresses them. Never claim someone operated a gate without their corresponding operate effect.
`;
