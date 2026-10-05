import { NPC_RELEASE_INSTRUCTIONS } from "./npc-unshackle-instructions";
import { isNpcUnshackle, validateNpcUnshackle, garyReleaseAvailable } from "./npc-unshackle";
import { swordPassageConsent } from "./sword-custody";
import { prepareAlongside } from "./milo-collaboration";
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
/** These compound requests were previously invalid. Keep every formerly valid
 * single-operation exchange on its original one-turn/replay path. */
export function operationSequence(w:World,p:Proposal) {
  return !!w.opening && p.effects.filter(e=>e.kind==="operate").length===1
    && p.effects.some(e=>!["operate","say"].includes(e.kind))
    && !p.effects.some(e=>["strike","disarm","defend","retreat","throw","rearm"].includes(e.kind));
}
export function validateOperation(w:World,e:Effect,p:Proposal) {
  if(isNpcUnshackle(e)) return validateNpcUnshackle(w,e,p);
  if(!materialRules(w))throw new Error("Asking someone to operate a gate needs a current free journey.");
  if(p.effects.filter(x=>x.kind==="operate").length!==1 || p.effects.some(x=>!["operate","say"].includes(x.kind)) || p.agreements.length || p.garyDecision!=="none")throw new Error("Ask for one gate action, optionally with dialogue. Make deals or prepare the gate separately.");
  const actor=local(w,e.name),gate=local(w,e.target);
  if(!actor||actor.kind!=="person"||actor.id==="player"||!characterCapabilities(w,actor.id).canMove)throw new Error("Choose a person here who is alive and has free hands to operate the gate.");
  if(!gate||gate.kind!=="object"||gate.id!==roomDefinition(w.room).door||e.tag!=="open"||e.materials.length||e.traits.length)throw new Error("Choose this room's exit gate, the person to operate it, and whether to open or close it.");
  if(gate.tags.some(t=>t==="broken"||t==="burning"))throw new Error("The gate needs to be intact and safe to handle. Repair or extinguish it first.");
  if(gate.tags.includes("open")===e.enabled)throw new Error(`${gate.name} is already ${e.enabled?"open":"closed"}.`);
  if(!e.enabled && w.attachments.some(a=>a.target===gate.id&&a.mode==="brace"))throw new Error("Remove the gate's support before asking someone to close it.");
  const willing=e.enabled&&swordPassageConsent(w,actor.id)||actor.id==="milo"||(!(w.opening && ["gary","kevin"].includes(actor.id)) && actor.tags.includes("friendly"))||actor.id==="gary"&&w.garyPermission;
  if(!willing&&p.risk==="safe")throw new Error(`${actor.name} may refuse. Ask with uncertain or bold risk, or gain their cooperation first.`);
  const guard=local(w,roomDefinition(w.room).watcher??"");
  if(e.enabled&&guard&&guard.id!==actor.id&&!swordPassageConsent(w,guard.id)&&!subdued(w,guard.id)&&!(openingGateConsent(w,guard) ?? guard.tags.some(t=>["friendly","distracted","bound"].includes(t)))&&!(guard.id==="gary"&&w.garyPermission)&&p.risk!=="bold")throw new Error("The watcher still opposes this gate opening. A helper does not bypass them; allow bold risk or win their help.");
  return {actor,gate};
}
export function applyOperation(w:World,e:Effect,p:Proposal,changes:string[],motions:ContactMotion[],beforeGateChanges?:()=>void) {
  const {actor,gate}=validateOperation(w,e,p);
  if(actor.id==="milo") {
    interruptCompany(w,{...e,kind:"move",target:"milo"},changes);
    cancelHelper(w,"Milo stops his earlier task to operate the gate.",changes);
  }
  approachForEffect(w,actor.id,gate.id,"object",motions);
  if(beforeGateChanges)beforeGateChanges();else prepareAlongside(w,e,motions);
  gate.tags=e.enabled?[...gate.tags,"open"]:gate.tags.filter(t=>t!=="open");
  changes.push(`${actor.name} ${e.enabled?"opens":"closes"} ${gate.name}.`);
}
export function operationContext(w:World) {
  return materialRules(w)?{gate:roomDefinition(w.room).door,release: w.room===0 ? {actor:"gary",target:"milo",material:"key",available:garyReleaseAvailable(w),permission:w.garyPermission,rule:NPC_RELEASE_INSTRUCTIONS.trim()} : undefined,rule:"operate names the actual NPC in name and the gate in target. The NPC approaches before opening or closing it; the player stays put. A request is not friendship or permission for other actions."}:undefined;
}
/** Guard explicit actor identity and the opening's narrow final gate clause.
 * Other compound/ambiguous instructions remain with the interpreter; this
 * validator never executes player text or synthesizes an action. */
export function requestedOperatorIssue(w:World,p:Proposal,text:string) {
  if(!materialRules(w)||p.status!=="ready")return "";
  // Match the requested actor and release in the same explicit clause. Finding
  // these words independently wrongly captures "I unlock Milo, then ask Gary
  // to open the gate" and can also turn a hypothetical into a new actor order.
  const asksGaryRelease=w.room===0 && /(?:^|[.!?][”"']?\s+)(?:please\s+)?(?:(?:I\s+)?ask\s+Gary\s+to\s+|Gary(?:[, :]\s*|\s+)(?:(?:please|can you|could you|would you)\s+)*(?:(?:you\s+)?(?:keep|retain)\s+(?:your|the)\s+key\s+and\s+)?)(?:please\s+)?(?:unlock|unshackle|free|release)\s+(?:Milo(?:[’']s)?(?:\s+(?:chain|shackle))?|his\s+(?:chain|shackle))\b/i.test(text);
  if(asksGaryRelease && p.effects.some(e=>e.kind==="unshackle"&&e.target==="milo" || e.kind==="tag"&&e.target==="milo"&&e.tag==="bound"&&!e.enabled || e.kind==="move"&&e.target==="key"&&e.place==="player"))
    return "The player asked Gary to unlock Milo while Gary keeps his key. Use operate(target=milo,name=gary,tag=bound,enabled=false,materials=[key]) for that requested service, or let Gary explain an actual refusal. Do not substitute a player release or key loan.";
  // A narrow final-clause coverage check for the opening rescue request. It
  // repairs an omitted goal through the interpreter; it never adds an effect.
  const finalGaryGate=w.opening && w.room===0 && /\b(?:gate|door)\b/i.test(text)
    && /(?:^|[.!?][”"']?\s+)(?:I\s+(?:walk|go|move)\s+(?:with\s+Milo\s+)?to\s+the\s+(?:gate|door)\s+and\s+|(?:then\s+)?(?:I\s+)?)ask\s+Gary\s+to\s+open\s+(?:it|(?:(?:the|exit)\s+)*(?:gate|door))(?:\s+under\s+our\s+agreement)?[.!]?\s*$/i.test(text);
  if(finalGaryGate && !local(w,"door")?.tags.includes("open")
    && !p.effects.some(e=>e.kind==="operate"&&e.name==="gary"&&e.target==="door"&&e.enabled))
    return "The player explicitly asks Gary to open the gate after the earlier actions. Preserve that final requested step with operate(name=gary,target=door,tag=open,enabled=true), in the requested order. Opening v16 supports preparation and NPC operation in one request. Do not substitute the player, silently omit the gate, or require a separate request. If a real obstacle prevents Gary acting, explain it without claiming the gate opened.";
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
export const OPERATION_INSTRUCTIONS = NPC_RELEASE_INSTRUCTIONS + `
NPC gate actions: use operate(target=currentRoom.door,name=actual NPC id,tag=open,enabled=true to open or false to close,materials=[],traits=[],text=''). The named NPC physically approaches and operates the gate; the player stays put. A request such as "Ask Gary to open the exit gate" or "Gary, open the gate" must use operate with name=gary, NEVER a player tag(open) plus a claim that Gary did it, or a separate move of Gary. The NPC must be present, alive, unbound and have a clear path. Friendly people, Milo and Gary with permission cooperate safely; otherwise uncertain/bold, since they can refuse. Another unwilling watcher can still oppose a helper opening the gate: bold or gain that watcher's help first. Broken/hazardous gates and route requirements still apply. This action neither grants friendship, stops a fight, frees Milo, nor takes the party through the exit. Closing requires releasing supports first. One operate and optional following say effects share ONE turn. In opening v16 (world.opening is present), explicitly requested noncombat preparation can precede or follow that exchange in the same request, in its stated order: for example move(key,player), unshackle(milo,[key]), move(key,gary), then operate(door,gary). Keep every requested step; do not require a separate gate request. Each preparation keeps its own turn, risk and permission checks; failure stops later steps. Do not invent preparation, consent or movement. In older journeys operation remains a standalone exchange without other preparation effects/agreements. A requested final travel may follow this exchange as its own step in the same request. Replies describing completion are heard after the door changes. Materials and custom machinery are not operated through this action. A gate already in the requested state needs only an honest spoken answer. Ordinary "open the gate" by the player remains tag(open); do not make an NPC do it unless the request names or clearly addresses them. Never claim someone operated a gate without their corresponding operate effect.
`;
