import { swordPassageConsent } from "./sword-custody";
import { openingItemPermission } from './opening-rules';
import { unsupportedOperatorClaim } from "./npc-operation";
import { checkProposal, resolve, type Proposal, type World } from "./engine";
import { roomDefinition } from "./rooms";
import { contactRules } from "./physical-contact";
import { itemOwner, agreementRules, isGiftAgreement } from "./item-agreements";

/** Facts for new AI replies only. Never reinterpret a historical saved line as
 * permission, or silently turn prose into an action. */
export function passageFacts(world: World) {
  const room = roomDefinition(world.room), guard = world.things.find(t => t.id === room.watcher);
  return { door: room.door, open: world.things.find(t => t.id === room.door)?.tags.includes("open") ?? false,
    watcher: room.watcher, willing: !guard || swordPassageConsent(world,guard.id) || (world.opening && guard.id === "gary" ? world.garyPermission : guard.tags.includes("friendly") || guard.id === "gary" && world.garyPermission) };
}

/** Catch explicit claims of permission/open gates that contradict the checked
 * success branch. This is deliberately narrow, not a natural-language rules engine. */
export function hasUnsupportedPassageClaim(world: World, proposal: Proposal): boolean {
  if (proposal.status !== "ready" || !checkProposal(world, proposal).ok) return false;
  const result=resolve(world,proposal,0);
  const facts = passageFacts(result.segments?.find(s=>s.proposal.effects.some(e=>e.kind==="travel"))?.before ?? result.world);
  return proposal.effects.some(e => {
    if (e.kind !== "say" || e.target !== facts.watcher) return false;
    return (e.text.match(/[^.!?;]+[.!?;]?/g) ?? []).some(line => {
      // A question or conditional offer is not an assertion of current consent.
      if (line.trim().endsWith("?") || /\b(?:if|whether|unless|until)\b/i.test(line)) return false;
      const permission = /\b(?:i|we)\s+(?:(?:will|can|shall)\s+)?(?:let|allow|permit)\s+you\b[^.!?]*\b(?:pass|through|leave)\b/i.test(line)
        || /\byou(?:\s+and\s+milo)?\s+(?:may|can|are free to|have (?:my )?permission to)\s+(?:pass|go through|leave|use the gate)\b/i.test(line);
      const opened = /\b(?:gate|door|way|path)\s+(?:is|stands|remains)\s+(?:(?:now|already|still|currently)\s+)?(?:open|clear)\b/i.test(line);
      return permission && !facts.willing || opened && !facts.open;
    });
  });
}

export const isConversation = (proposal: Proposal) => proposal.effects.length > 0
  && proposal.agreements.length === 0 && proposal.effects.every(effect => effect.kind === "say");

/** This obligation is explicitly the player's promise to Gary. A Gary line
 * promising to return "your key" reverses the known roles. Check new replies
 * only; quoted instructions and historical dialogue remain untouched. */
export function hasReversedKeyPromise(proposal: Proposal): boolean {
  if (proposal.garyDecision !== "accepts-deal" || !proposal.agreements.includes("return-key")) return false;
  return proposal.effects.some(e => e.kind === "say" && e.target === "gary" &&
    (e.text.match(/[^.!?]+[.!?]?/g) ?? []).some(line => /^I(?:['’]ll|\s+(?:will|promise(?:\s+to)?))\b[^.!?]*\b(?:return|bring|give|hand)\b[^.!?]*\byour key\b/i.test(line.trim().replace(/^["“]+/, ""))));
}

// Catch obvious writing directions, not ordinary imperatives spoken to the player.
// Keep this at the new-response boundary: historical saves must still replay exactly.
export function hasDialogueDirection(proposal: Proposal): boolean {
  return proposal.effects.some(effect => effect.kind === "say" && effect.target !== "player" && [
    /^(?:state|explain|describe|outline|list|give|offer|summari[sz]e|reveal)\s+(?:his|her|their|the (?:npc|character|speaker|guard)(?:['’]s)?)\s+(?:terms|conditions|answer|response|reply|motives?|demands?|requirements?|reason|offer)\b/i,
    /^(?:respond|reply|answer)(?:\s+to\s+(?:the\s+)?player)?\s+(?:with|by)\b/i,
    /^(?:the npc|the character|the speaker)\s+(?:should|must|will|would)\s+(?:say|reply|respond|explain|state|answer)\b/i,
  ].some(pattern => pattern.test(effect.text.trim().replace(/^["“]+/, ""))));
}

// A repair may rewrite NPC speech only. It cannot change the player's words,
// create a deal, transfer possessions or quietly change the chance of success.
export function repairDialogue(original: Proposal, rewritten: Proposal): Proposal | null {
  const mechanics = (p: Proposal) => JSON.stringify({ status: p.status, risk: p.risk,
    garyDecision: p.garyDecision, agreements: p.agreements,
    effects: p.effects.map(e => e.kind === "say" && e.target !== "player" ? { ...e, text: "" } : e),
  });
  if (mechanics(original) !== mechanics(rewritten) || hasDialogueDirection(rewritten) || hasReversedKeyPromise(rewritten)) return null;
  return { ...original, effects: original.effects.map((effect, i) => effect.kind === "say" && effect.target !== "player"
    ? { ...effect, text: rewritten.effects[i].text } : effect) };
}

/** A narrow extra guard for explicit completed gifts and rescues. Ambiguous
 * offers remain language, never inferred ownership changes. */
export function hasUnsupportedOutcomeClaim(world: World, proposal: Proposal): boolean {
  if(!world.living || proposal.status!=="ready" || !checkProposal(world,proposal).ok)return false;
  if(unsupportedOperatorClaim(world,proposal))return true;
  const after=resolve(world,proposal,0).world;
  return proposal.effects.some(e=>e.kind==="say" && e.target!=="player" && (e.text.match(/[^.!?;]+[.!?;]?/g)??[]).some(line=>{
    if(line.trim().endsWith("?")||/\b(?:if|whether|unless|until|would|could)\b/i.test(line))return false;
    if(agreementRules(world)) {
      const gift = /\b(?:you (?:can|may) keep|(?:it(?:['’]s| is)|the .+ is) yours(?: to keep)?|(?:my|the) .+ is a gift)\b/i.test(line);
      const released = /\b(?:you (?:no longer|do not|don['’]t) (?:owe|have to return|need to return)|no need to return|I (?:release you|waive|forgive your))\b/i.test(line);
      const items=world.things.filter(t=>t.kind==="object" && (itemOwner(world,t.id)===e.target || itemOwner(world,t.id)==="player"));
      const named=items.filter(t=>[t.id,t.name,t.name.split(/\s+/).at(-1)!].some(n=>line.toLowerCase().includes(n.toLowerCase())));
      const referenced=named.length?named:items.filter(t=>proposal.effects.some(x=>(isGiftAgreement(x)&&x.materials[0]===t.id || x.kind==="agreement"&&x.name==="trade"&&x.materials[1]===t.id))||world.living?.gifts?.[t.id]?.from===e.target||world.living?.debts.some(d=>d.item===t.id&&d.person===e.target&&d.status==="active"));
      if(gift && (!referenced.length || referenced.some(t=>itemOwner(after,t.id)!=="player"))) return true;
      // Item-specific permission must agree with the checked world. Speech
      // alone cannot authorize taking a neutral owner's belongings later.
      const permission = /\byou (?:can|may|have (?:my )?permission to) (?:take|borrow|use)\b/i.test(line);
      if (permission && named.some(t => {
        const now = after.things.find(item => item.id === t.id), owner = after.things.find(person => person.id === e.target);
        return !!now && (openingItemPermission(after,now) === false || openingItemPermission(after,now) === undefined && now.place === e.target && !owner?.tags.includes("friendly") && !(e.target === "gary" && t.id === "key" && after.garyPermission));
      })) return true;
      const specifiedRelease=proposal.effects.find(x=>x.kind==="agreement"&&x.target===e.target&&x.name==="release");
      const specificSucceeded=specifiedRelease && (after.living?.debts.some(d=>d.id===specifiedRelease.text&&d.status==="released") || after.agreements.some(d=>d.id===specifiedRelease.text&&d.status==="released"));
      if(released && !(specificSucceeded && !named.length && !/\b(?:all|anything|every)\b/i.test(line)) && (after.living?.debts.some(d=>d.person===e.target&&d.status==="active"&&(!named.length||named.some(t=>t.id===d.item))) || e.target==="gary"&&after.agreements.some(d=>d.status==="active"&&(!named.length||named.some(t=>t.id==="key")&&d.condition==="return-key")))) return true;
    }
    if(contactRules(world) && /\b(?:I(?: am|'m|’m)? (?:holding|hold|take|taking|shake|shaking) your hand|we are holding hands|I(?: am|'m|’m)? (?:hugging|hug|embracing|embrace) you)\b/i.test(line) && !proposal.effects.some(x=>x.kind==="contact" && x.target===e.target))return true;
    if(/\bMilo (?:is|stands) (?:now )?(?:free|unbound)\b/i.test(line) && after.things.find(t=>t.id==="milo")?.tags.includes("bound"))return true;
    if(!/\b(?:I (?:have )?(?:gave|give|handed|hand|passed|pass) you|you (?:now )?have my)\b/i.test(line))return false;
    return world.things.some(t=>t.kind==="object" && t.place===e.target && [t.name,t.id].some(name=>name.length>3&&line.toLowerCase().includes(name.toLowerCase())) && !["player","milo"].includes(after.things.find(a=>a.id===t.id)?.place??""));
  }));
}

/** A newly granted passage needs an answer that acknowledges that decision.
 * Mere wariness or a condition on keeping permission is compatible with it.
 * Historical dialogue is intentionally never passed through this check. */
export function hasUnresolvedPassageReply(world:World,proposal:Proposal):boolean {
 if(proposal.status!=='ready'||!checkProposal(world,proposal).ok)return false;
 const initial=passageFacts(world),outcome=resolve(world,proposal,0);
 const after=passageFacts(outcome.segments?.find(s=>s.proposal.effects.some(e=>e.kind==='travel'))?.before??outcome.world);
 if(!after.open||!after.willing||initial.open&&initial.willing)return false;
 const acknowledges=/\b(?:you (?:can|may)|let you|allow you|permit you|(?:gate|door) is open|I(?:['’]ll| will) open|I accept|I agree|go (?:on|ahead|through)|pass (?:through|for now))\b/i;
 // A future decision conditional on still believing/convinced is not the
 // same as permission that applies now while the player keeps their word.
 const undecided=/\b(?:if|once|when|until) (?:I|we) (?:can |come to )?(?:believe|trust|know|decide|am convinced|are convinced|am satisfied|are satisfied)\b/i;
 return proposal.effects.some(e=>{
  if(e.kind!=='say'||e.target!==after.watcher)return false;
  const sentences=e.text.split(/[.!?](?:\s+|$)/).filter(Boolean);
  const conditionalOffer=sentences.some(line=>acknowledges.test(line)&&undecided.test(line));
  const granted=sentences.some(line=>acknowledges.test(line)&&!undecided.test(line));
  if(conditionalOffer&&!granted)return true;
  return /\b(?:I|we) (?:still )?need (?:to believe|to know|proof|assurance|a reason)\b/i.test(e.text)&&!acknowledges.test(e.text);
 });
}
