import type { Proposal } from "./engine";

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
