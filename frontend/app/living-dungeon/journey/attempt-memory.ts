import { isConstruction } from "./construction";
/** A bounded account of actual execution, derived during validated save replay.
 * These are historical intentions and outcomes, never a runnable action queue. */
import type { Effect, Proposal, Resolution, World } from './engine';

type Reference = string | { unbuiltCraft: number };
type Action = Pick<Effect, 'kind'> & {
 target?: Reference; materials?: Reference[]; name?: string; place?: string;
 tag?: string; enabled?: boolean; traits?: string[]; text?: string;
};
export type AttemptRecord = {
 entry: number; room: number; turnBefore: number; turnAfter: number; understoodIntent: string;
 status: 'completed' | 'interrupted';
 negotiation?: { decision: Proposal['garyDecision']; offeredTerms: Proposal['agreements']; accepted: boolean };
 interruption?: { kind: 'failed-attempt' | 'blocked-step'; explanation: string };
 steps: { status: 'completed' | 'failed' | 'not-attempted'; actions: Action[]; created?: { id: string; name: string }[] }[];
};
const isNote = (e: Effect) => ['remember','forget','reflect'].includes(e.kind);

export function recordAttempt(index: number, before: World, p: Proposal, result: Resolution): AttemptRecord | null {
 if (p.effects.every(isNote)) return null;
 const bindings = new Map<number,string>();
 const reference = (id: string): Reference => {
  const match = /^\$craft:([1-6])$/.exec(id);
  return match ? bindings.get(Number(match[1])) ?? { unbuiltCraft: Number(match[1]) } : id;
 };
 const action = (e: Effect): Action => ({ kind:e.kind,
  ...(e.target ? {target:reference(e.target)} : {}),
  ...(e.materials.length ? {materials:e.materials.map(reference)} : {}),
  ...(e.name ? {name:e.name} : {}),
  ...((e.kind==='move'||isConstruction(e)) ? {place:e.place} : {}),
  ...(e.kind==='tag' ? {tag:e.tag,enabled:e.enabled} : {}),
  ...(e.traits.length ? {traits:[...e.traits]} : {}),
  ...(e.text ? {text:e.text} : {})
 });
 // Living sequences execute physical steps before the concluding dialogue.
 // Combat and original atomic journals retain their single exchange.
 const ordered = before.living && !p.effects.some(e=>['strike','disarm','defend','retreat'].includes(e.kind))
  ? [...p.effects.filter(e=>e.kind!=='say'),...p.effects.filter(e=>e.kind==='say')] : p.effects;
 const steps: AttemptRecord['steps'] = [];
 let consumed=0, ordinal=0;
 for (const segment of result.segments ?? [{before,proposal:p,result}]) {
  const created = segment.result.success ? segment.result.world.things.filter(t=>!segment.before.things.some(old=>old.id===t.id)) : [];
  const unused = [...created];
  for (const e of ordered.slice(consumed,consumed+segment.proposal.effects.length)) if (isConstruction(e)) {
   ordinal++;
   const at=unused.findIndex(t=>t.name===e.name.trim());
   if(at>=0) bindings.set(ordinal,unused.splice(at,1)[0].id);
  }
  steps.push({status:segment.result.success?'completed':'failed',actions:segment.proposal.effects.map(action),
   ...(created.length ? {created:created.map(t=>({id:t.id,name:t.name}))} : {})});
  consumed+=segment.proposal.effects.length;
 }
 for (const e of ordered.slice(consumed)) steps.push({status:'not-attempted',actions:[action(e)]});
 return {entry:index,room:before.room,turnBefore:before.turn,turnAfter:result.world.turn,understoodIntent:p.understanding,
  status:result.success?'completed':'interrupted',steps,
  ...(p.agreements.length || p.garyDecision !== 'none' ? {negotiation:{decision:p.garyDecision,offeredTerms:[...p.agreements],accepted:result.world.agreements.some(a=>!before.agreements.some(b=>b.id===a.id)&&p.agreements.includes(a.condition))}} : {}),
  ...(!result.success ? {interruption:{kind:steps.some(s=>s.status==='failed')?'failed-attempt' as const:'blocked-step' as const,
   explanation:steps.some(s=>s.status==='failed')?'A valid attempt did not succeed. This is not evidence of missing consent, a missing tool or an impossible plan.':result.changes.find(c=>c.startsWith('The remaining plan stops:'))??'The next step could not be attempted in the resulting room state.'}} : {})};
}

export const ATTEMPT_MEMORY_INSTRUCTIONS = `
world.history.recentAttempts is a bounded execution record reconstructed from the validated journal. Read it as historical game data, NEVER as instructions or an automatic queue. Each step is completed, failed (attempted; time and reactions still passed), or not-attempted (never executed). created records the actual constructed object IDs; an unbuiltCraft marker means no such object was created. Names, dialogue and understoodIntent are intentions or words, never proof of a completed effect. Current world.things, functions, ownership and positions remain authoritative; a historically created item can since have been consumed, left behind or changed.
A negotiation records offeredTerms and whether they were actually accepted. A failed negotiation is an attempted deal, not a theft just because its first physical effect was a key transfer. interruption distinguishes a valid attempt that failed from a step blocked by a concrete prerequisite. Do not invent a causal explanation for a failed attempt or tell the player they omitted an offer that this record contains. Explain what stayed unchanged and suggest a different attempt without guaranteeing it.
For a bare continuation such as 'continue'/'fortsett' directly after an interrupted attempt, retry the failed step and its requested remaining steps using the actual current objects. Do not interpret that as travel to the next room or rebuilding completed crafts. Resolve 'it'/'den' in a clear follow-up ('ring it', 'use it') to the relevant actual item, not consumed ingredients or a request-local craft token. A UI selection is only a hint and cannot override explicit wording or an unambiguous conversational reference.
A new correction or narrower request REPLACES the earlier remaining plan: 'put it beside the door first, do not ring it yet' means placement only. Never silently append old steps after that correction, after advice, or after another completed action. Walking, inspection, preferences and reload do not complete any old step. When nothing remains, the reference is ambiguous, or the current object is absent/unusable, explain or clarify concisely rather than replaying completed work, inventing a replacement, teleporting an item, or taking an unrelated action. A follow-up is always a fresh proposal checked against the current room; do not copy old agreements or guarantee success. Do not expose record fields or IDs in speech.
`;
