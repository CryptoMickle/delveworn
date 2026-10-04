/** Opt-in campaign facts. Only journalled exposure establishes player knowledge. */
import type { Effect, Proposal, Resolution, World } from './engine';
import { characterCapabilities } from './world-rules';
import { journeyLost, opponents } from './combat';
import { miloIsPresent } from './milo-wait';
import { liftReady, worksPowered } from './deep-rules';
import { escapeRoutesOpen, sealAuthority } from './heart-rules';
import { campaignEventText } from './campaign-story';

export type CampaignFact = 'milo-promise' | 'thud-record' | 'lift-plan';
export type CampaignKnowledge = { fact: CampaignFact; source: string; turn: number; room: number; text: string };
export type CampaignEvent = { id: string; turn: number; room: number; speaker?: string; text: string };
export type CampaignState = { version: 1; knowledge: CampaignKnowledge[]; events: CampaignEvent[] };
export const CAMPAIGN_RECORD = 'archive-thud-record';
export const CAMPAIGN_PLAN = 'lift-route-plan';
const documents = {
  [CAMPAIGN_RECORD]: { fact: 'thud-record' as const, label: 'Read record', text: 'Archive custody record, dated shift 18, entered by the pen clerk: Thud was held in the Beast Pens when this entry was made. This is a dated record, not a report of his condition now.' },
  [CAMPAIGN_PLAN]: { fact: 'lift-plan' as const, label: 'Read plan', text: 'The maintenance plan shows the Heart escape manifold connected to emergency exits from the Flooded Works, Beast Pens, Broken Foundry and Overseer’s Office. Opening it provides routes; it does not release restraints or move anyone. The governor is a separate control.' },
};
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
  if (!doc || !campaignReadable(w, target) || known(w, doc.fact)) return null;
  return { status: 'ready', garyDecision: 'none', agreements: [], risk: 'safe', understanding: doc.label + '.', assumption: 'Read the actual source here without advancing time.', reason: 'Only the source’s recorded information becomes known.', effects: [{ kind: 'read', target, tag: 'quiet', enabled: false, place: 'player', materials: [], name: '', traits: [], text: '' }] };
}

export function applyCampaignRead(w: World, e: Effect, p: Proposal, changes: string[]): boolean {
  if (e.kind !== 'read') return false;
  if (p.risk !== 'safe' || p.garyDecision !== 'none' || p.agreements.length || p.effects.length !== 1 || e.materials.length || e.traits.length || e.name || e.text || e.enabled || e.tag !== 'quiet' || e.place !== 'player') throw new Error('Read one actual campaign source as a separate, safe inspection. Reading makes no agreement and spends no turn.');
  if (!campaignReadable(w, e.target)) throw new Error('That campaign source is not here, readable and intact. Reading cannot reveal a remote or destroyed record.');
  const doc = source(e.target)!;
  if (!known(w, doc.fact)) {
    w.campaign!.knowledge.push({ fact: doc.fact, source: e.target, turn: w.turn, room: w.room, text: doc.text });
    w.campaign!.events.push({ id: doc.fact === 'thud-record' ? 'thud-record-read' : 'lift-plan-read', turn: w.turn, room: w.room, text: doc.text });
  }
  changes.push(doc.text);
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
    sources: Object.keys(documents).filter(id => !!local(w, id)).map(id => ({ id, readable: campaignReadable(w, id), alreadyRead: known(w, source(id)!.fact) })),
    boundary: 'Campaign knowledge comes only from these recorded exposures. A source title, room visit, claim or wish does not prove its contents. To read an available source, use risk:safe, garyDecision:none, agreements:[] and exactly one effect with kind:read, target:the exact available source id, tag:quiet, enabled:false, place:player, materials:[], name:"", traits:[], text:"". Reading spends no time and cannot accompany any other effect. Dated records are not remote live observations. Unknown sources and absent people provide no speech or knowledge.' + (known(w, 'milo-promise') ? ' Milo’s own promise creates no player debt.' : ''),
  };
}
