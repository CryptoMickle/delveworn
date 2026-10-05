import { isNpcUnshackle } from "./npc-unshackle";
import {finishEchoReserveRequest} from './echo-reserve';
/** The opt-in opening rules advance once per completed player request.
 * Saved journals, rather than clocks or dialogue claims, are the authority. */
import type { Effect, Proposal, Resolution, Thing, World } from './engine';
import type { RoomBeat } from './room-events';
import { itemOwner } from './item-agreements';
import { characterCapabilities } from './world-rules';
import { journeyLost, subdued } from './combat';
import { approachForEffect, type ContactMotion } from './physical-contact';
import { BENCH_POSITION, roomLayout } from './scene-layout';

export type OpeningAgenda = { state: 'idle' | 'warned' | 'settled'; warnedAt?: number; resolution?: 'acted' | 'blocked' | 'left' | 'prevented' | 'cooperated' };
export type OpeningState = { gary: OpeningAgenda; kevin: OpeningAgenda };
const people = ['gary', 'kevin'] as const;
type Person = typeof people[number];
const copy = <T,>(value: T): T => structuredClone(value);
const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === 'party'));
export function seedOpening(w: World): World { w.opening = { gary: {state:'idle'}, kevin: {state:'idle'} }; return w; }
const kevinGuarding = (w: World) => w.opening?.kevin.state === 'settled' && w.opening.kevin.resolution === 'acted';

/** Undefined leaves every older journey and every other owner on its old rules.
 * A guarded board on the table is still stock; carrying it earlier is preserved. */
export function openingItemPermission(w: World, item: Thing): boolean | undefined {
  if (!w.opening || item.kind !== 'object') return undefined;
  const holder = item.place === 'gary' || item.place === 'kevin' ? item.place : undefined;
  const guardedBoards = item.id === 'stores-boards' && kevinGuarding(w) && ['entry','table','gate'].includes(item.place) && itemOwner(w,item.id) === 'kevin';
  if (!holder && !guardedBoards) return undefined;
  if (itemOwner(w,item.id) === 'player') return true;
  if (holder === 'gary') return item.id === 'key' && w.garyPermission;
  return ['hammer','stores-boards'].includes(item.id) && !kevinGuarding(w);
}
export function openingTakeRisk(w: World, item: Thing, destination?: string): Proposal['risk'] | undefined {
  if (openingItemPermission(w,item) !== false || destination === itemOwner(w,item.id)) return undefined;
  const owner = local(w,item.place === 'gary' ? 'gary' : 'kevin');
  if (!owner || subdued(w,owner.id) || owner.tags.includes('bound')) return 'safe';
  return owner.tags.includes('distracted') ? 'uncertain' : 'bold';
}
export function openingGateConsent(w: World, person: Thing): boolean | undefined {
  if (!w.opening || person.id !== 'gary') return undefined;
  return w.garyPermission || subdued(w,person.id) || person.tags.some(t => t === 'bound' || t === 'distracted');
}
export function validateOpeningAccess(w: World, e: Effect, p: Proposal) {
  if (!w.opening) return;
  if (e.kind === 'place' || e.kind === 'throw') {
    const material = local(w,e.kind === 'throw' ? e.materials[0] : e.target);
    if (material && openingItemPermission(w,material) === false) throw new Error('Obtain that item with permission or a separate risky attempt before placing or throwing it.');
  }
  if (e.kind !== 'move') return;
  const item = local(w,e.target);
  if (!item || item.place === e.place) return;
  const risk = openingTakeRisk(w,item,e.place);
  if (risk === 'bold' && p.risk !== 'bold' || risk === 'uncertain' && p.risk === 'safe')
    throw new Error('Friendship does not grant access to that item. Arrange a handover, gift or trade, or allow for a risky attempt without permission.');
}
const warning = (id: Person) => id === 'gary'
  ? 'Gary warns: “Enough. I am checking that workbench next.” After your next attempt, he will act unless you change the situation.'
  : 'Kevin warns: “Hands off. I am putting the spares under guard.” After your next attempt, uncollected hammer and boards will need an agreement or a risky attempt.';
export function openingWarning(result: Pick<Resolution,'changes'>): string | null {
  return result.changes.find(line => line.startsWith('Gary warns:') || line.startsWith('Kevin warns:') || line.startsWith('Echo warns:')) ?? null;
}
export function openingStatus(w: World): string[] {
  if (!w.opening) return [];
  return people.flatMap(id => {
    if (!local(w,id)) return [];
    const agenda = w.opening![id];
    if (agenda.state === 'warned') return [warning(id)];
    if (agenda.resolution === 'acted') return [id === 'gary' ? 'Gary is inspecting the workbench.' + (local(w,'key')?.place === 'gary' ? ' He keeps his key.' : '') : 'Kevin guards his stock. Uncollected hammer and boards now need an agreement or a risky attempt; earlier permissions and ownership transfers remain recorded.'];
    return [];
  });
}
const leaves = (r: Resolution): {before: World; proposal: Proposal; result: Resolution}[] => (r.segments ?? []).flatMap(s => s.result.segments?.length ? leaves(s.result) : [s]);
function hostile(w: World, e: Effect, id: Person, proposal: Proposal) {
  const item = local(w,e.target);
  // A failed formal negotiation did not become theft merely because its
  // success branch would have included the agreed key or passage.
  const offeredGaryDeal = id === 'gary' && proposal.garyDecision === 'accepts-deal' && proposal.agreements.length > 0;
  const negotiatedUse = offeredGaryDeal && (e.kind === 'move' && e.target === 'key'
    || e.target === 'door' && e.kind === 'tag' && e.tag === 'open' && e.enabled
    || e.target === 'milo' && (e.kind === 'unshackle' || e.kind === 'tag' && e.tag === 'bound' && !e.enabled));
  if (negotiatedUse) return false;
  return e.kind === 'move' && item?.kind === 'object' && e.place !== item.place && e.place !== itemOwner(w,item.id) && openingItemPermission(w,item) === false && (item.place === id || id === 'kevin' && item.id === 'stores-boards' && openingItemPermission(w,item) === false)
    || e.target === id && (['strike','disarm','throw'].includes(e.kind) || e.kind === 'tag' && e.tag === 'bound' && e.enabled)
    || id === 'kevin' && e.kind === 'tag' && e.target === 'supply-hatch' && e.tag === 'open' && e.enabled
      && !w.things.some(t=>t.id === 'supply-key' && ['player','milo'].includes(t.place) && !t.tags.includes('broken'))
    || id === 'gary' && !w.garyPermission && (e.kind === 'tag' && e.target === 'door' && e.tag === 'open' && e.enabled || e.target === 'milo' && e.kind === 'unshackle' && e.materials[0] !== 'key');
}
function cooperation(before: World, after: World, segments: ReturnType<typeof leaves>, id: Person) {
  return id === 'gary' && !before.garyPermission && after.garyPermission
    || segments.some(s => s.result.success && s.proposal.effects.some(e => e.target === id && (e.kind === 'agreement' || e.kind === 'promise' || e.kind === 'tag' && e.tag === 'friendly' && e.enabled)
      || id === 'gary' && isNpcUnshackle(e) && e.name === id
      || e.kind === 'move' && e.place === id && local(s.before,e.target)?.kind === 'object'));
}
/** Called only at the outer request boundary, including pure validation previews.
 * Earlier sequence results remain intact for chronological playback. */
export function finishOpeningRequest(before: World, _p: Proposal, result: Resolution): Resolution {
  if (!before.opening || result.world.turn <= before.turn) return result;
  const after = copy(result.world), segments = leaves(result), start = result.changes.length;
  result = {...result,world:after};
  let agendaBefore: World | undefined;
  const beats: RoomBeat[] = [];
  const snapshot = () => { agendaBefore ??= copy(after); };
  const notice = (id: Person, text: string) => {
    result.changes.push(text);
    beats.push({kind:'notice',target:local(after,id) ? id : 'player',name:id === 'gary' ? 'Gary' : 'Kevin',text,point:roomLayout(after).pointFor(local(after,id) ? id : 'player'),frame:copy(after)});
  };
  for (const id of people) {
    const prior = before.opening[id], agenda = after.opening![id], person = local(after,id);
    if (prior.state === 'warned') {
      snapshot(); agenda.state = 'settled';
      if (!person || after.room !== before.room || after.won) { agenda.resolution = 'left'; notice(id,(id === 'gary' ? 'Gary' : 'Kevin') + ' does not carry out the warning after you leave.'); continue; }
      if (journeyLost(after) || !characterCapabilities(after,id).canMove || subdued(after,id) || person.tags.includes('distracted')) { agenda.resolution = 'prevented'; notice(id,(id === 'gary' ? 'Gary' : 'Kevin') + ' cannot carry out the warning now.'); continue; }
      if (cooperation(before,after,segments,id)) { agenda.resolution = 'cooperated'; notice(id,(id === 'gary' ? 'Gary' : 'Kevin') + ' sets the warning aside after your agreement.'); continue; }
      const motions: ContactMotion[] = [], from = copy(after);
      if (!approachForEffect(after,id,BENCH_POSITION,'object',motions,true)) { agenda.resolution = 'blocked'; notice(id,(id === 'gary' ? 'Gary' : 'Kevin') + ' cannot reach the workbench. The warning ends here.'); continue; }
      agenda.resolution = 'acted'; person.place = 'table';
      for (const motion of motions) beats.push({kind:'approach',target:id,name:person.name,text:person.name + ' approaches the workbench.',point:motion.route.at(-1)!,from:motion.route[0],route:motion.route,frame:from});
      notice(id,id === 'gary' ? 'Gary inspects the workbench.' + (local(after,'key')?.place === 'gary' ? ' He keeps his key.' : '') : 'Kevin guards the workbench and withdraws free access to his uncollected spare hammer and boards. You can still ask for a handover, gift or trade.');
    } else if (prior.state === 'idle' && person && !after.won && !journeyLost(after) && characterCapabilities(after,id).canMove && !subdued(after,id) && !person.tags.includes('distracted')
      && segments.some(s => !s.result.success && local(s.before,id) && s.proposal.effects.some(e => hostile(s.before,e,id,s.proposal)))) {
      snapshot(); agenda.state = 'warned'; agenda.warnedAt = after.turn; notice(id,warning(id));
    }
  }
  if (result.changes.length > start) {
    const memory = after.memories.at(-1);
    if (memory) after.memories[after.memories.length-1] = memory + ' ' + result.changes.slice(start).join(' ');
    return finishEchoReserveRequest(before,{...result,agendaBefore,agendaBeats:beats});
  }
  return finishEchoReserveRequest(before,result);
}
export function openingContext(w: World) {
  if (!w.opening) return undefined;
  return {
    agendas: w.opening, status: openingStatus(w),
    permissions: 'Friendship is attitude, not permission for all belongings, passage or services. Gary\'s actual formal deal grants his key, Milo\'s rescue and passage only. A present Gary or Kevin can be asked for a specific handover, gift, trade or service without creating friendship or wider permission. Refusal creates no agreement. Binding or distraction creates physical opportunity, never consent. Kevin explicitly offers only hammer and stores-boards for free use while his agenda has not acted; uncollected stock loses that offer after his warning resolves. Other belongings, including supply-key, need an actual handover/gift/trade; a return promise alone does not transfer them. Do not use the legacy friendly supply-key shortcut in this variant.',
    facts: 'Milo knows from his own experience that water can power the Old Lift mechanism. Kevin knows this from maintaining stores and lift routes. Water alone does not repair everything or guarantee escape. Milo values his map; it is personal history, not a new inventory item or mandatory trade. The inspector idea is an optional bluff suggested by Milo, not proof that the player is a real inspector. It has no required phrase.',
    boundary: 'A warning appears only after a completed failed theft or coercive attempt. The next whole committed player request is the response window; no inner step, free walking, preference edit, UI event or real-time clock advances the agenda. Failed conversation or rejected interpretation does not trigger it. Each person warns at most once. Do not invent another NPC action from speech.'
  };
}

export const OPENING_INSTRUCTIONS = "\nOpening v16 rules override broad friendship shortcuts for Gary and Kevin. Friendship alone grants neither their belongings, Gary's passage nor every service. A request to be let through Gary's gate can use operate(target:door,name:gary,tag:open,enabled:true) with uncertain/bold risk and optional dialogue; never substitute friendly+open as proof of passage permission. That one service opens the actual gate without granting wider permission. A later player opening uses existing garyPermission, a real physical diversion, or bold risk. Existing Gary formal deals still grant exactly key, rescue and passage. A peaceful no-debt handover/gift/trade remains possible. Kevin's only standing spare-stock offer is hammer and stores-boards while his agenda has not acted; supply-key, canvas and stores-water need actual handover/gift/trade. A return promise alone does not transfer stock. Bound/distracted is physical opportunity, never consent. Use the actual world.openingRules status; warnings and NPC inspection moves belong to the engine, never add them as effects or invent a second action. Each warning grants the NEXT WHOLE player request as response window, not an internal step. Free walking, advice/preferences and invalid interpretations do not spend it. Each NPC warns at most once.\n";
