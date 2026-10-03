/** Fresh interpretation only. Never import this into saved-action replay. */
import type { Effect, Proposal, World } from './engine';
import { itemOwner } from './item-agreements';
import { openingItemPermission } from './opening-rules';
import { characterCapabilities } from './world-rules';
import { opponents, subdued } from './combat';

export const AGREEMENT_INTERPRETATION_INSTRUCTIONS = `
In opening journeys, accepting Kevin's actual standing offer of hammer or stores-boards uses move(item,player), not a new uncertain handover negotiation. Check openingRules: withdrawn offers, other stock and ownership gifts still need real agreement. If the player explicitly promises to return a borrowed item, put that promise before its permitted move. They are separate steps; do not describe a promise plus negotiated handover as atomic.
Acquiring tools for a purpose does not perform that purpose. "Can we borrow your hammer to repair the ramp? We will return it" requests the loan and offered promise only. Do not add fit-repair, construction or travel. "Borrow the hammer, then repair the ramp" requests both.
In opening journeys, a trade may exchange the player's carried payment for the present owner's intact loose table stock. The owner approaches that item before the exchange; do not first move their stock into their inventory as a workaround. One item each is the limit for ONE trade effect, not the whole request. "Trade my cheese for your boards, borrow the hammer with my return promise, then let Milo carry the boards to the ramp" is a trade followed by the separately promised hammer loan and the requested carrying. It does not purchase both items for one price or gift the hammer. Use ordered effects and actual consent; if one step fails, later steps stop. A hypothetical question about whether a trade would be possible is speech only.
Gary's old spare-gary condition means only do not bind Gary. Never use it for leave you unharmed, do not hurt you, or do not attack you. Those explicit player pledges use promise(target:gary,name:spare,materials:[]) and are recorded honestly as Do not attack Gary. Add spare-gary only if the player separately promises not to bind him. An NPC's quoted terms or a hypothetical/negated promise are not the player's acceptance. Do not claim a promise to prevent every possible injury or third-party attack is supported.
`;

const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === 'party'));
const effect = (fields: Partial<Effect>): Effect => ({ kind:'say',target:'',tag:'quiet',enabled:false,place:'table',materials:[],name:'',traits:[],text:'',...fields });

/** The offer is narrow physical consent, not merely a friendly attitude. */
function offeredStock(w: World, id: string): boolean {
  const kevin = local(w,'kevin'), item = local(w,id);
  return !!w.opening && w.room === 1 && ['hammer','stores-boards'].includes(id)
    && !!kevin && characterCapabilities(w,'kevin').canSpeak && !subdued(w,'kevin') && !kevin.tags.includes('bound') && !opponents(w).length
    && !!item && itemOwner(w,id) === 'kevin'
    && (item.place === 'kevin' && openingItemPermission(w,item) === true
      || item.id === 'stores-boards' && item.place === 'table' && item.room === w.room && !(w.opening.kevin.state === 'settled' && w.opening.kevin.resolution === 'acted'))
    && item.tags.includes('portable') && !item.tags.some(t => t === 'broken' || t === 'burning')
    && !w.attachments.some(a => a.material === id || a.target === id) && !w.living?.links.some(a => a.material === id || a.target === id)
    && !(w.helper?.item === id && ['working','blocked'].includes(w.helper.status));
}

/** Bounded permission/loan wording: explicit follow-up actions stay intact. */
export function requestsKevinLoanOnly(text: string): boolean {
  const clauses = text.trim().replace(/^Kevin[,!:]\s*/i,'').split(/[.!?;]/).map(s => s.trim()).filter(Boolean);
  // Normalize only the loan question and, optionally, its return pledge.
  // Any other follow-up clause remains the interpreter's full action plan.
  if (clauses.length > 2 || clauses[1] && !/^(?:I|we)(?:['’]ll| will) return (?:the hammer|it)(?: when (?:I(?:['’]m| am)|we(?:['’]re| are)) done)?$/i.test(clauses[1])) return false;
  const request = clauses[0] ?? '';
  return /^(?:can|could|may)\s+(?:I|we|Milo and I)\s+(?:use|borrow)\b/i.test(request)
    && /\bborrow (?:your|the|his|Kevin['’]s) (?:spare )?hammer\s+(?:to|so (?:that )?(?:I|we) can)\s+(?:repair|fix)\b/i.test(request)
    && !/\b(?:then|and (?:I |we |Milo and I )?(?:repair|fix|build|open|travel)|repair it now|fix it now)\b/i.test(request)
    && !/\b(?:steal|force|threaten|attack|trade|give|exchange)\b/i.test(request);
}

function playerOffersNoHarm(text: string): boolean {
  // A quoted third-party statement, question about a promise, or refusal is
  // not acceptance. Keep these with the interpreter instead of guessing.
  if (/\b(?:says?|said|asks?|asked|quotes?|quoted|if|would|should|could)\b/i.test(text)
    || /\b(?:won['’]t|will not|don['’]t|do not|refuse|decline)\s+(?:to\s+)?(?:promise|agree|accept)\b/i.test(text)) return false;
  return /\b(?:I|we)(?:['’]ll| will| won['’]t| promise| agree)\b/i.test(text)
    && /\b(?:(?:leave|keep) (?:you|Gary|him) (?:unharmed|unhurt)|(?:not|never|won['’]t|will not)\s+(?:to )?(?:hurt|harm|attack) (?:you|Gary|him))\b/i.test(text);
}
const promisesNoBinding = (text: string) => /\b(?:not|never|won['’]t|will not)\s+(?:bind|tie(?: up)?|restrain)\s+(?:you|Gary|him)\b/i.test(text);

export function groundedAgreements(world: World, proposal: Proposal, request: string): Proposal {
  if (!world.opening || proposal.status !== 'ready') return proposal;
  let p = proposal;
  if (world.room === 0 && proposal.garyDecision === 'accepts-deal' && proposal.agreements.includes('spare-gary') && playerOffersNoHarm(request)) {
    const active = world.living?.debts.some(d => d.person === 'gary' && d.condition === 'spare' && d.status === 'active');
    const agreements = promisesNoBinding(request) ? p.agreements : p.agreements.filter(a => a !== 'spare-gary');
    const effects = p.effects.filter(e => !(e.kind === 'promise' && e.target === 'gary' && e.name === 'spare'));
    if (!active) effects.unshift(effect({kind:'promise',target:'gary',name:'spare'}));
    p = {...p,agreements,garyDecision:agreements.length ? 'accepts-deal' : 'none',effects};
  }
  let changed = false;
  const effects = p.effects.map(e => {
    if (e.kind !== 'agreement' || e.target !== 'kevin' || e.name !== 'handover' || e.materials.length !== 1 || e.text || !offeredStock(world,e.materials[0])) return e;
    changed = true;
    return effect({kind:'move',target:e.materials[0],place:'player'});
  });
  if (changed) p = {...p,effects};
  if (world.room === 1 && requestsKevinLoanOnly(request) && p.effects.some(e => e.kind === 'fit-repair' && e.target === 'stores-door')
    && p.effects.every(e => e.kind === 'say' || e.kind === 'promise' && e.target === 'kevin' && e.name === 'return-item' && e.materials.length === 1 && e.materials[0] === 'hammer'
      || e.kind === 'move' && ['hammer','stores-boards'].includes(e.target) && e.place === 'player'
      || e.kind === 'agreement' && e.target === 'kevin' && e.name === 'handover' && e.materials.length === 1 && e.materials[0] === 'hammer'
      || e.kind === 'fit-repair' && e.target === 'stores-door' && e.materials.length === 2 && e.materials.includes('hammer') && e.materials.includes('stores-boards'))) {
    const promisedReturn = p.effects.some(e => e.kind === 'promise');
    p = {...p,effects:p.effects.filter(e => e.kind !== 'fit-repair'),understanding:`Borrow Kevin’s hammer for a later ramp repair${promisedReturn ? ', with your promise to return it' : ''}.`,assumption:'The boards remain available where they are. The ramp has not been repaired.',reason:'This request obtains the tool; repairing the ramp is a later action.'};
  }
  return p;
}
