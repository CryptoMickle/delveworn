import { checkProposal, resolve, type Proposal, type World } from "./engine";
import { ROOMS } from "./rooms";
import { contactRules } from "./physical-contact";

/** Facts for new AI replies only. Never reinterpret a historical saved line as
 * permission, or silently turn prose into an action. */
export function passageFacts(world: World) {
  const room = ROOMS[world.room], guard = world.things.find(t => t.id === room.watcher);
  return { door: room.door, open: world.things.find(t => t.id === room.door)?.tags.includes("open") ?? false,
    watcher: room.watcher, willing: !guard || guard.tags.includes("friendly") || guard.id === "gary" && world.garyPermission };
}

/** Catch explicit claims of permission/open gates that contradict the checked
 * success branch. This is deliberately narrow, not a natural-language rules engine. */
export function hasUnsupportedPassageClaim(world: World, proposal: Proposal): boolean {
  if (proposal.status !== "ready" || !checkProposal(world, proposal).ok) return false;
  const facts = passageFacts(resolve(world, proposal, 0).world);
  return proposal.effects.some(e => {
    if (e.kind !== "say" || e.target !== facts.watcher) return false;
    return (e.text.match(/[^.!?;]+[.!?;]?/g) ?? []).some(line => {
      // A question or conditional offer is not an assertion of current consent.
      if (line.trim().endsWith("?") || /\b(?:if|whether|unless|until)\b/i.test(line)) return false;
      const permission = /\b(?:i|we)\s+(?:(?:will|can|shall)\s+)?(?:let|allow|permit)\s+you\b[^.!?]*\b(?:pass|through|leave)\b/i.test(line)
        || /\byou(?:\s+and\s+milo)?\s+(?:may|can|are free to|have (?:my )?permission to)\s+(?:pass|go through|leave|use the gate)\b/i.test(line);
      const opened = /\b(?:gate|door|way|path)\s+(?:is|stands|remains)\s+(?:now\s+)?(?:open|clear)\b/i.test(line);
      return permission && !facts.willing || opened && !facts.open;
    });
  });
}

export const isConversation = (proposal: Proposal) => proposal.effects.length > 0
  && proposal.agreements.length === 0 && proposal.effects.every(effect => effect.kind === "say");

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
  if (mechanics(original) !== mechanics(rewritten) || hasDialogueDirection(rewritten)) return null;
  return { ...original, effects: original.effects.map((effect, i) => effect.kind === "say" && effect.target !== "player"
    ? { ...effect, text: rewritten.effects[i].text } : effect) };
}

/** A narrow extra guard for explicit completed gifts and rescues. Ambiguous
 * offers remain language, never inferred ownership changes. */
export function hasUnsupportedOutcomeClaim(world: World, proposal: Proposal): boolean {
  if(!world.living || proposal.status!=="ready" || !checkProposal(world,proposal).ok)return false;
  const after=resolve(world,proposal,0).world;
  return proposal.effects.some(e=>e.kind==="say" && e.target!=="player" && (e.text.match(/[^.!?;]+[.!?;]?/g)??[]).some(line=>{
    if(line.trim().endsWith("?")||/\b(?:if|whether|unless|until|would|could)\b/i.test(line))return false;
    if(contactRules(world) && /\b(?:I(?: am|'m|’m)? (?:holding|hold|take|taking|shake|shaking) your hand|we are holding hands|I(?: am|'m|’m)? (?:hugging|hug|embracing|embrace) you)\b/i.test(line) && !proposal.effects.some(x=>x.kind==="contact" && x.target===e.target))return true;
    if(/\bMilo (?:is|stands) (?:now )?(?:free|unbound)\b/i.test(line) && after.things.find(t=>t.id==="milo")?.tags.includes("bound"))return true;
    if(!/\b(?:I (?:have )?(?:gave|give|handed|hand|passed|pass) you|you (?:now )?have my)\b/i.test(line))return false;
    return world.things.some(t=>t.kind==="object" && t.place===e.target && [t.name,t.id].some(name=>name.length>3&&line.toLowerCase().includes(name.toLowerCase())) && !["player","milo"].includes(after.things.find(a=>a.id===t.id)?.place??""));
  }));
}
