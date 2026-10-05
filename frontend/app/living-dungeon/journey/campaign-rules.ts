/** Opt-in campaign facts. Only journalled exposure establishes player knowledge. */
import type { Effect, Proposal, Resolution, World } from './engine';
import { characterCapabilities } from './world-rules';
import { journeyLost, opponents } from './combat';
import { miloIsPresent } from './milo-wait';
import { liftReady, worksPowered } from './deep-rules';
import { escapeRoutesOpen, sealAuthority } from './heart-rules';
import { campaignEventText } from './campaign-story';

export type CampaignFact = 'milo-promise' | 'thud-record' | 'thud-clasp' | 'lift-plan';
export type CampaignKnowledge = { fact: CampaignFact; source: string; turn: number; room: number; text: string };
export type CampaignEvent = { id: string; turn: number; room: number; speaker?: string; text: string };
export type CampaignState = { version: 1; knowledge: CampaignKnowledge[]; events: CampaignEvent[] };
export const CAMPAIGN_RECORD = 'archive-thud-record';
export const CAMPAIGN_PLAN = 'lift-route-plan';
const documents = {
  [CAMPAIGN_RECORD]: { fact: 'thud-record' as const, label: 'Read record', text: 'Archive custody record, dated shift 18, entered by the pen clerk: Thud was held in the Beast Pens when this entry was made. This is a dated record, not a report of his condition now.' },
  [CAMPAIGN_PLAN]: { fact: 'lift-plan' as const, label: 'Read plan', text: 'The maintenance plan shows the Heart escape manifold connected to emergency exits from the Flooded Works, Beast Pens, Broken Foundry and Overseer’s Office. Opening it provides routes; it does not release restraints or move anyone. The governor is a separate control.' },
};
// Explicitly version this exposure in the saved effect. Historical empty-name
// reads keep their exact original knowledge and journal when replayed.
export const CAMPAIGN_CUSTODY_NOTE = 'custody-note';
const custodyNote = 'A maintenance note on the same record, dated shift 18: Thud’s pen restraint was a lever clasp, not a key lock. The pen clerk wrote that a sturdy metal tool or working lever could release it. That gives you something to prepare; it is not a report of his condition now.';
const source = (id: string) => documents[id as keyof typeof documents];
const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === 'party'));
const known = (w: World, fact: CampaignFact) => !!w.campaign?.knowledge.some(k => k.fact === fact);
const speaks = (w: World, id: string) => !!local(w, id) && characterCapabilities(w, id).canSpeak && (id !== 'milo' || !w.miloHome && miloIsPresent(w));

export function seedCampaign(w: World): World {
  w.campaign = { version: 1, knowledge: [], events: [] };
  w.things.push(
    { id: CAMPAIGN_RECORD, name: 'Dated custody record', kind: 'object', room: 2, place: 'table', tags: ['cloth', 'flexible', 'portable'], description: 'An old cloth-backed archive sheet with a clerk’s date and entry. Read the intact record to learn what was written; it cannot report present events elsewhere.' },
    { id: CAMPAIGN_PLAN, name: 'Emergency route plan', kind: 'object', room: 8, place: 'table', tags: ['metal'], description: 'A fixed metal maintenance plate showing the emergency controls. Read the intact plan to learn which routes it describes.' },
  );
  return w;
}

/** Inspection remains free. A source must really be here, legible and intact. */
export function campaignReadable(w: World, id: string): boolean {
  const item = local(w, id);
  return w.campaign?.version === 1 && !!source(id) && !!item && !w.won && !journeyLost(w)
    && !item.tags.some(t => t === 'broken' || t === 'burning')
    && !w.attachments.some(a => a.material === id)
    && !w.living?.links.some(link => link.material === id)
    && w.things.some(t => (t.room === w.room || t.room === 'party') && t.tags.includes('burning'));
}

export function campaignReadProposal(w: World, target: string): Proposal | null {
  const doc = source(target);
  const noteUnread = target === CAMPAIGN_RECORD && !known(w, 'thud-clasp');
  if (!doc || !campaignReadable(w, target) || known(w, doc.fact) && !noteUnread) return null;
  return { status: 'ready', garyDecision: 'none', agreements: [], risk: 'safe', understanding: known(w, doc.fact) ? 'Read the maintenance note.' : doc.label + '.', assumption: 'Read the actual source here without advancing time.', reason: 'Only the source’s recorded information becomes known.', effects: [{ kind: 'read', target, tag: 'quiet', enabled: false, place: 'player', materials: [], name: target === CAMPAIGN_RECORD ? CAMPAIGN_CUSTODY_NOTE : '', traits: [], text: '' }] };
}

export function applyCampaignRead(w: World, e: Effect, p: Proposal, changes: string[]): boolean {
  if (e.kind !== 'read') return false;
  const readsNote = e.target === CAMPAIGN_RECORD && e.name === CAMPAIGN_CUSTODY_NOTE;
  if (p.risk !== 'safe' || p.garyDecision !== 'none' || p.agreements.length || p.effects.length !== 1 || e.materials.length || e.traits.length || e.name && !readsNote || e.text || e.enabled || e.tag !== 'quiet' || e.place !== 'player') throw new Error('Read one actual campaign source as a separate, safe inspection. Reading makes no agreement and spends no turn.');
  if (!campaignReadable(w, e.target)) throw new Error('That campaign source is not here, readable and intact. Reading cannot reveal a remote or destroyed record.');
  const doc = source(e.target)!;
  if (!known(w, doc.fact)) {
    w.campaign!.knowledge.push({ fact: doc.fact, source: e.target, turn: w.turn, room: w.room, text: doc.text });
    w.campaign!.events.push({ id: doc.fact === 'thud-record' ? 'thud-record-read' : 'lift-plan-read', turn: w.turn, room: w.room, text: doc.text });
  }
  if (readsNote && !known(w, 'thud-clasp')) {
    w.campaign!.knowledge.push({ fact: 'thud-clasp', source: e.target, turn: w.turn, room: w.room, text: custodyNote });
    w.campaign!.events.push({ id: 'thud-clasp-read', turn: w.turn, room: w.room, text: custodyNote });
  }
  changes.push(doc.text + (readsNote ? ' ' + custodyNote : ''));
  return true;
}

/** One completed request can expose authored facts; previews operate on copies. */
export function finishCampaignRequest(before: World, proposal: Proposal, result: Resolution): Resolution {
  if (!before.campaign || !result.world.campaign || result.world.turn <= before.turn || journeyLost(result.world)) return result;
  const after = structuredClone(result.world), state = after.campaign!, changes = [...result.changes];
  const old = (id: string) => before.things.find(t => t.id === id);
  const now = (id: string) => after.things.find(t => t.id === id);
  const add = (id: string) => {
    if (state.events.some(event => event.id === id)) return;
    const copy = campaignEventText(id, before, after, proposal);
    if (!copy || copy.speaker && !speaks(after, copy.speaker)) return;
    state.events.push({ id, turn: after.turn, room: after.room, ...copy });
    changes.push(copy.text);
  };
  if (old('milo')?.tags.includes('bound') && !now('milo')?.tags.includes('bound')) add('milo-freed');
  if (!after.won && !journeyLost(after) && after.room === 1 && speaks(after, 'milo') && characterCapabilities(after, 'milo').canMove && !opponents(after).length && !known(after, 'milo-promise')) {
    add('milo-promise');
    const event = state.events.find(event => event.id === 'milo-promise');
    if (event?.speaker === 'milo') state.knowledge.push({ fact: 'milo-promise', source: 'milo', turn: event.turn, room: event.room, text: event.text });
  }
  if (old('stores-door')?.tags.includes('broken') && !now('stores-door')?.tags.includes('broken')) add('kevin-repaired');
  if (after.room === 7 && before.room !== 7) add('thud-met');
  if (old('thud')?.tags.includes('bound') && !now('thud')?.tags.includes('bound')) add('thud-freed');
  if (after.room === 8 && liftReady(after) && (before.room !== 8 || !liftReady(before))) add('lift-ready');
  if (!worksPowered(before) && worksPowered(after)) add('water-power');
  if (after.things.some(t => !before.things.some(prior => prior.id === t.id) && after.living?.functions[t.id]?.some(f => f === 'heat-guard' || f === 'heavy-pry'))) add('forged-tool');
  if (!sealAuthority(before) && sealAuthority(after)) add('seal-authority');
  if (!before.reports.some(r => r.status === 'sent') && after.reports.some(r => r.status === 'sent')) add('report-delivered');
  if (!before.living?.gifts?.hammer && after.living?.gifts?.hammer?.reason === 'ramp-and-return') add('hammer-gift');
  if (!before.miloHome && after.miloHome) add('milo-home');
  if (!before.thudHome && after.thudHome) add('thud-home');
  if (!escapeRoutesOpen(before) && escapeRoutesOpen(after)) add('manifold-opened');
  if (!before.won && after.won) add('surface-reached');
  if (changes.length > result.changes.length && after.memories.length) after.memories[after.memories.length - 1] += ' ' + changes.slice(result.changes.length).join(' ');
  return { ...result, world: after, changes };
}

export function campaignContext(w: World) {
  if (!w.campaign) return undefined;
  return {
    version: 1,
    known: w.campaign.knowledge,
    sources: Object.keys(documents).filter(id => !!local(w, id)).map(id => ({ id, readable: campaignReadable(w, id), alreadyRead: known(w, source(id)!.fact) && (id !== CAMPAIGN_RECORD || known(w, 'thud-clasp')), readName: id === CAMPAIGN_RECORD ? CAMPAIGN_CUSTODY_NOTE : '' })),
    conversations: campaignConversationContext(w),
    boundary: 'Campaign knowledge comes only from these recorded exposures. A source title, room visit, claim or wish does not prove its contents. To read an available source, use risk:safe, garyDecision:none, agreements:[] and exactly one effect with kind:read, target:the exact available source id, tag:quiet, enabled:false, place:player, materials:[], name:the source readName, traits:[], text:"". Reading spends no time and cannot accompany any other effect. Dated records are not remote live observations. Unknown sources and absent people provide no speech or knowledge.' + (known(w, 'milo-promise') ? ' Milo’s own promise creates no player debt.' : ''),
  };
}

/** Authored local motives, not new requirements or knowledge of remote deeds. */
export function campaignConversationContext(w: World) {
  if (!w.campaign) return undefined;
  const present = (id: string) => speaks(w, id);
  return {
    ...(present('gary') ? { gary: {
      motive: 'Gary wants his key accounted for and a quiet post. Keeping Milo imprisoned is not a personal cause: a negotiated release lets him treat the departure as something he allowed, rather than a prisoner slipping away.',
      authority: 'He can choose to negotiate release and passage. A return-key deal applies only to a proposed key loan: he still needs the key for his post. If Gary retains the key, there is nothing for the player to promise to return. Other offers or approaches remain possible.',
      inspector: 'The inspector role is an unverified bluff. Respond to the claimed inspection itself: Gary may question it, resist it or be persuaded. Never invent credentials, an inspection rule or a required password. A request for Gary to keep the key and open the chain is not a request to borrow it.',
      releaseCapability: 'Gary can personally unlock Milo with the Iron key he actually holds: operate(target=milo,name=gary,tag=bound,enabled=false,materials=[key]). He approaches Milo and retains the key. Before genuine permission, this service is uncertain/bold and can be refused. It gives no key loan or wider permission. Player unshackle remains a separate method. A conditional offer is not a completed release; preserve the requested actor.',
      permission: w.garyPermission ? 'Gary has already granted release and passage under the actual agreement. Do not demand it again.' : 'Gary has not yet granted release or passage. Explain his specific concern in this exchange; do not imply that returning the key prevents departure.',
    } } : {}),
    ...(present('witness') ? { witness: {
      motive: 'Miss Morgue keeps an accurate record and decides whether she is willing to let strangers pass her post. She can negotiate that choice here; she does not need an invented permit or remote authorisation.',
      evidence: 'She can record a claim as a claim, but cannot certify repairs or kindness elsewhere as something she witnessed. A gift to Milo is evidence of that gift, not proof of every claim or an automatic pass.',
      reportCapability: 'Arbitrary testimony and goodwill promises remain local dialogue. They cannot create or transmit a report to Echo. Only actual observed events supported by the report rules can queue reports; read their real statuses. Do not promise that a spoken claim will be sent, received or known by Echo.',
      passageCapability: 'An operate action opens the door once; it does not make her cooperative. Ongoing passage requires the actual friendly effect, alongside opening the door when needed. Without cooperation, support or another real exception she can close an open gate as time passes. Judge spoken passage claims after all steps and automatic reactions, not from the gate at the start.',
      judgment: 'Her concern is what she can stand behind if she chooses to let this party through. Connect her answer to the actual offer, observed conduct, uncertainty or a promise the player really offered. No particular item, exact wording or compulsory task is the price of passage.',
      permission: local(w, 'witness')!.tags.includes('friendly') ? 'She is already cooperating. Do not revoke that cooperation merely to restart bargaining.' : 'She has not agreed to cooperate. If she refuses, name what she doubts or will not endorse; duty alone does not explain the refusal.',
    } } : {}),
  };
}

export const CAMPAIGN_CONVERSATION_INSTRUCTIONS = `
For this campaign, world.campaignRules.conversations gives the present characters' local motives and discretion. Make an NPC's acceptance or refusal intelligible in their own short reply. A refusal should identify the relevant concern, uncertainty or boundary in this offer, so a different idea is possible. Do not merely repeat duty, still guarding, no, or the closed gate. Do not turn the explanation into a new mechanical requirement, fixed price, mandatory task or exact phrase. An ordinary refusal is allowed; not every gift or claim deserves passage.
Gary must explicitly react when the player adopts Milo's inspector bluff: that claim is neither established authority nor a request to borrow the key. Preserve the requested actor and goal. If the requested service cannot happen, say what Gary is refusing or questioning; do not silently replace it with a key loan or invent him physically unlocking the chain. A return-key agreement is relevant only to a proposed loan. When the player explicitly tells Gary to retain his key, there is no loan and no key-return promise to demand. Gary can unlock Milo while retaining his actual Iron key through operate(target=milo,name=gary,tag=bound,enabled=false,materials=[key]). Use uncertain/bold risk before actual garyPermission, since the request can be refused. An honest conditional offer is possible but is not permission or a completed release. Include the real operation when attempting the requested service, or explain his specific refusal; never silently substitute the player or a loan. For a real requested loan, explain why his recoverable key matters and that release/passage are part of the bargain; do not first claim the bargain prevents all escape. Never add a promise the player did not offer or accept.
Miss Morgue distinguishes witnessed actions from claimed history. She can acknowledge a claim without certifying it. If she rejects a request to pass, give her specific reservation about this party or offer, not a demand to prove every off-room event. Willingness can change after a credible new approach, evidence or agreement; food given to Milo alone need not change it. If persuaded, include the real cooperation and gate effects permitted by the current rules; if she refuses, leave them unchanged. Successful delivery of food does not establish that persuasion succeeded. An operate action alone opens a gate once and does not grant ongoing cooperation; if persuaded to keep letting the party pass, include the actual friendly effect and any needed opening. If not persuaded, do not imply ongoing permission. Check the gate after preceding effects and automatic reactions: a food transfer can use up an earlier opening. Arbitrary testimony cannot create or transmit a report to Echo. Acknowledge it only as local dialogue; never promise that Echo or the Chairman Below will receive it. An actual queued report supports only pending or in-transit wording; it can still be interrupted. Only a sent report supports saying Echo received it or knows its contents. Never guarantee future delivery.
`;
