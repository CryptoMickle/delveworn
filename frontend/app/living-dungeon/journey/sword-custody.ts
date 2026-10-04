/** New explicit effects materialize custody for the ONE existing equipped sword.
 * No load-time seed and no Thing insertion: old journals keep their fingerprints. */
import type { Effect, Place, Proposal, Thing, World } from './engine';
import { EQUIPPED_SWORD, equippedSwordAvailable } from './unshackle';
import { opponents, vitality } from './combat';
import { characterCapabilities } from './world-rules';
import { approachForEffect, clearContact, contactRoute, type ContactMotion } from './physical-contact';
import { applyOperation } from './npc-operation';
import { roomLayout } from './scene-layout';
import { FLOOR_BOUNDS, floorDistance, floorPlace, validPoint, walkRoute, type Point } from './navigation';
import { chooseApproach } from './approach-spacing';
import { roomConnections } from './side-trip';
import { roomDefinition } from './rooms';
import { characterName } from '../character-identity';

export type SwordCustody = {
  version: 1; owner: string; holder: string; room: number | 'party'; position?: Point;
  pledge?: { keeper: 'echo'; room: 3; gate: 'echo-door'; requiresThud: boolean; offeredTurn: number; wentBelow?: true; status: 'held' | 'returned' | 'recovered'; returnedTurn?: number };
  escort?: { following: boolean; room: number; reachedSurface?: true };
};
const names = ['pledge', 'pledge-thud', 'reclaim', 'give', 'drop', 'collect'];
const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === 'party'));
const personName = (w: World, id: string) => id === 'player' ? 'you' : characterName(w.things.find(t => t.id === id) ?? {id,name:id});
export const swordHeldByPlayer = (w: World) => !w.swordCustody || w.swordCustody.holder === 'player';
export const isSwordCustodyEffect = (e: Effect) => e.kind === 'sword' && names.includes(e.name);
export const isSwordEscortEffect = (e: Effect) => e.kind === 'help' && e.target === 'thud' && ['accompany', 'wait'].includes(e.name);
export function swordCustodyItem(w: World): Thing | undefined {
  const c = w.swordCustody;
  if (!c) return;
  return { id: EQUIPPED_SWORD, name: c.owner === 'player' ? 'Your sword' : 'Gifted sword', kind: 'object', description: swordCustodyDescription(w), room: c.room,
    place: c.holder === 'floor' ? floorPlace(c.position ?? { left: 50, top: 65 }) : c.holder as Place,
    tags: ['portable', 'metal', 'tool'], ...(c.position ? { position: c.position } : {}) };
}
export function swordCustodyDescription(w: World): string {
  const c = w.swordCustody;
  if (!c) return w.swordSheathed ? 'Your sword is sheathed.' : 'Your sword is equipped.';
  const location = c.holder === 'player' ? 'You carry the sword.' : c.holder === 'floor' ? `The sword lies on the floor in ${roomDefinition(typeof c.room === "number" ? c.room : w.room).name}.` : `${personName(w, c.holder)} holds the sword.`;
  const ownership = c.owner === 'player' ? 'It still belongs to you.' : `It belongs to ${personName(w, c.owner)}; it was a gift, not a pledge.`;
  const p = c.pledge;
  return `${location} ${ownership}${p?.status === 'held' ? ` ${personName(w, p.keeper)} granted passage below and back. Reclaim it after going below and returning${p.requiresThud ? ' with Thud physically beside you' : ''}.` : ''}`;
}
export function swordPassageConsent(w: World, personId: string): boolean {
  const p = w.swordCustody?.pledge;
  return !!p && p.keeper === personId && w.room === p.room && !opponents(w).length;
}
function freePlayer(w: World) {
  if (!characterCapabilities(w, 'player').canMove || !characterCapabilities(w, 'player').canSpeak || vitality(w, 'player').health <= 0)
    throw new Error('You need free hands and a reachable handover before moving your sword.');
}
function emptyExtras(e: Effect) {
  if (e.text || e.traits.length || e.enabled) throw new Error('Use the explicit sword action and its terms without hidden tags, text or extra materials.');
}
function shape(w: World, e: Effect, p: Proposal) {
  emptyExtras(e); freePlayer(w);
  if (p.garyDecision !== 'none' || p.agreements.length || p.effects.filter(isSwordCustodyEffect).length !== 1 || p.effects.some(x => !isSwordCustodyEffect(x) && x.kind !== 'say'))
    throw new Error('Resolve one sword handover and its dialogue together. Other actions follow as their own steps.');
  if (e.materials[0] !== EQUIPPED_SWORD || e.materials.length !== (e.name.startsWith('pledge') ? 2 : 1))
    throw new Error('Use the one equipped-sword reference; a pledge also names echo-door. Other belongings cannot be pledged as your sword.');
}
function readyRecipient(w: World, id: string) {
  const person = local(w, id);
  if (!person || !['gary', 'kevin', 'witness', 'echo', 'thud', 'overseer'].includes(id) || !characterCapabilities(w, id).canSpeak || !characterCapabilities(w, id).canMove || opponents(w).length)
    throw new Error('Choose a present person who can speak and receive the sword. End the fight first.');
  return person;
}
function custody(w: World): SwordCustody {
  return w.swordCustody ??= { version: 1, owner: 'player', holder: 'player', room: 'party' };
}
function surrenderWeapon(w: World, target: string, point?: Point) {
  const c = custody(w); c.holder = target; c.room = target === 'player' ? 'party' : w.room;
  if (point) c.position = { ...point }; else delete c.position;
  delete w.swordSheathed;
}
/** New custody actions alone prefer the visible near side of the keeper. The
 * old contact radii and route planner stay frozen for historical replay. */
function approachSwordHandover(w: World, keeper: string, motions: ContactMotion[]) {
  const layout=roomLayout(w), focus=layout.pointFor(keeper), start=layout.pointFor('player');
  if(start.top>focus.top+.2 && floorDistance(start,focus)<=12.1 && clearContact(w,'player',keeper,start)) return;
  const candidates:Point[]=[];
  for(const radius of [12,10,8]) {
    for(let step=1;step<8;step++) {
      const angle=Math.PI*step/8;
      candidates.push({left:focus.left+Math.cos(angle)*radius,top:focus.top+Math.sin(angle)*radius/.667});
    }
    // Keep a reachable side stop even when the keeper stands by the front wall.
    const down=Math.min(1.5,FLOOR_BOUNDS.bottom-focus.top);
    if(down>.2) for(const side of [-1,1]) candidates.push({left:focus.left+side*Math.sqrt(radius*radius-(down*.667)**2),top:focus.top+down});
  }
  const routes=candidates.filter(point=>validPoint(point)&&clearContact(w,'player',keeper,point))
    .map(point=>walkRoute(w,point,start,'player')).filter((route):route is Point[]=>!!route);
  const route=chooseApproach(w,'player',routes);
  if(!route) { approachForEffect(w,'player',keeper,'contact',motions); return; }
  if(route.length) {
    motions.push({actor:'player',route,focus});w.actors={...w.actors,player:route.at(-1)!};
    if(w.navigation) w.navigation.point=route.at(-1)!;
  }
}
const hasPassageBelow=(w:World)=>w.room===3 && roomConnections(w).some(route=>[6,7].includes(route.destination));
const carriedSwordAvailable=(w:World)=>equippedSwordAvailable(w) || !w.opening && !w.swordCustody && characterCapabilities(w,'player').canMove && vitality(w,'player').health>0 && !w.combat?.disarmed.includes('player');
function pledge(w: World, e: Effect, p: Proposal, changes: string[], motions: ContactMotion[]) {
  if (e.target !== 'echo' || !hasPassageBelow(w) || e.materials[1] !== 'echo-door') throw new Error('Offer this passage pledge to Chairman at his actual threshold.');
  const person = readyRecipient(w, e.target), gate = local(w, 'echo-door');
  if (!gate || gate.tags.some(t => t === 'broken' || t === 'burning')) throw new Error('The passage must be intact and safe before negotiating it.');
  if (p.risk === 'safe') throw new Error('Chairman can refuse the sword pledge. Allow uncertainty.');
  if (!carriedSwordAvailable(w) || w.swordCustody && (w.swordCustody.owner !== 'player' || w.swordCustody.pledge?.status === 'held'))
    throw new Error('Offer the sword you actually carry and own, with no outstanding pledge.');
  const op: Effect = { ...e, kind: 'operate', target: gate.id, name: person.id, materials: [], enabled: true, tag: 'open' };
  // All movements and the physical gate run on the engine's success clone.
  // A refused roll or an unreachable exchange cannot commit either half.
  if (!gate.tags.includes('open')) applyOperation(w, op, { ...p, effects: [op] }, changes, motions, () => approachSwordHandover(w, person.id, motions));
  else { approachForEffect(w, person.id, gate.id, 'object', motions); approachSwordHandover(w, person.id, motions); }
  surrenderWeapon(w, person.id, roomLayout(w).pointFor(person.id));
  custody(w).pledge = { keeper: 'echo', room: 3, gate: 'echo-door', requiresThud: e.name === 'pledge-thud', offeredTurn: w.turn + 1, status: 'held' };
  changes.push(`You leave your sword with ${person.name} as security for passage below and back. You still own it; ${person.name} holds it until you return${e.name === 'pledge-thud' ? ' with Thud beside you' : ''}. Your other belongings stay yours.`);
}
function reclaim(w: World, e: Effect, p: Proposal, changes: string[], motions: ContactMotion[]) {
  const c = w.swordCustody, terms = c?.pledge;
  if (!c || c.owner !== 'player' || !terms || terms.status !== 'held' || e.target !== terms.keeper || c.holder !== terms.keeper || w.room !== terms.room)
    throw new Error('There is no sword pledge held by this person here to reclaim. A gift is not your pledge.');
  if (!terms.wentBelow) throw new Error('This pledge is returned when you come back from below. You have not made that journey yet.');
  if (terms.requiresThud && (!local(w, 'thud') || !characterCapabilities(w, 'thud').canMove || w.thudHome))
    throw new Error('Bring free Thud with you to this threshold. Freeing him elsewhere or sending him to the surface does not fulfil this agreed condition.');
  if (p.risk !== 'safe') throw new Error('The standing return is safe once its actual conditions are met. Do not roll a second negotiation.');
  readyRecipient(w, terms.keeper);
  approachSwordHandover(w, terms.keeper, motions);
  if (terms.requiresThud) approachForEffect(w, 'thud', terms.keeper, 'conversation', motions);
  surrenderWeapon(w, 'player'); terms.status = 'returned'; terms.returnedTurn = w.turn + 1;
  changes.push(`${personName(w, terms.keeper)} returns your sword under the standing agreement. You carry the same sword again; no new bargain or payment is needed.`);
}
export function applySwordCustody(w: World, e: Effect, p: Proposal, changes: string[], motions: ContactMotion[]): boolean {
  if (isSwordEscortEffect(e)) return applyEscort(w, e, p, changes, motions);
  if (!isSwordCustodyEffect(e)) return false;
  shape(w, e, p);
  if (e.name.startsWith('pledge')) pledge(w, e, p, changes, motions);
  else if (e.name === 'reclaim') reclaim(w, e, p, changes, motions);
  else if (e.name === 'give') {
    const recipient = readyRecipient(w, e.target);
    if (!carriedSwordAvailable(w) || w.swordCustody && w.swordCustody.owner !== 'player') throw new Error('You must carry and own the sword before giving it away.');
    if (p.risk === 'safe') throw new Error('The recipient may refuse this gift. Allow uncertainty.');
    approachSwordHandover(w, recipient.id, motions);
    surrenderWeapon(w, recipient.id, roomLayout(w).pointFor(recipient.id)); custody(w).owner = recipient.id;
    delete custody(w).pledge;
    changes.push(`You give your sword to ${recipient.name}. ${recipient.name} now owns and holds it. This is a gift, not a returnable pledge; passage was not part of it.`);
  } else if (e.name === 'drop') {
    if (e.target !== 'player' || !carriedSwordAvailable(w) || p.risk !== 'safe') throw new Error('Set down your actually carried sword as a safe action.');
    surrenderWeapon(w, 'floor', roomLayout(w).pointFor('player'));
    changes.push('You set your sword on the floor here. It is no longer equipped; pick it up before using it.');
  } else if (e.name === 'collect') {
    const c = w.swordCustody;
    if (e.target !== 'player' || !c || c.holder !== 'floor' || c.room !== w.room || !c.position) throw new Error('Your sword must actually lie on the floor in this room before you can collect it.');
    if (c.owner !== 'player') throw new Error(`That sword belongs to ${personName(w, c.owner)}. An earlier gift does not become your equipment again by collecting it.`);
    if (p.risk !== 'safe') throw new Error('Collect your loose sword safely; no new negotiation is needed.');
    approachForEffect(w, 'player', c.position, 'object', motions);
    surrenderWeapon(w, 'player');
    if (c.pledge?.status === 'held') { c.pledge.status = 'recovered'; c.pledge.returnedTurn = w.turn + 1; }
    changes.push('You pick up your sword. You carry and can use the same sword again.');
  }
  return true;
}
function applyEscort(w: World, e: Effect, p: Proposal, changes: string[], motions: ContactMotion[]) {
  const c = w.swordCustody, thud = local(w, 'thud');
  if (!c?.pledge?.requiresThud || !['held', 'returned', 'recovered'].includes(c.pledge.status)) throw new Error('This accompaniment belongs to your actual return-with-Thud agreement.');
  if (!thud || w.thudHome || !characterCapabilities(w, 'thud').canMove || w.combat?.burns?.thud || w.living?.links.some(l => l.target === 'thud' && l.kind !== 'disguise') || opponents(w).length)
    throw new Error('Ask free, present Thud to accompany you. His injuries, restraints and any active fight still matter.');
  if (p.risk !== 'safe' || e.materials.length || p.agreements.length || p.garyDecision !== 'none') throw new Error('Invite Thud to accompany you or wait as a safe request, without gifts or new promises.');
  freePlayer(w); emptyExtras(e);
  if ((e.name === 'accompany') === !!c.escort?.following) throw new Error(e.name === 'accompany' ? 'Thud is already accompanying you.' : 'Thud is already waiting here.');
  approachForEffect(w, 'player', 'thud', 'conversation', motions);
  c.escort = { following: e.name === 'accompany', room: w.room };
  thud.room = c.escort.following ? 'party' : w.room;
  for (const t of w.things.filter(t => t.kind === 'object' && t.place === 'thud' && (t.room === w.room || t.room === 'party'))) t.room = thud.room;
  changes.push(c.escort.following ? 'Thud agrees to accompany you to the threshold. He travels with you through reachable passages, carrying only his own held belongings.' : 'Thud waits in this room. Return here to invite him along again.');
  return true;
}
export function validateSwordEscortTravel(w: World, destination: number) {
  if (!w.swordCustody?.escort?.following) return;
  if (!local(w, 'thud') || !characterCapabilities(w, 'thud').canMove || w.combat?.burns?.thud || w.living?.links.some(l => l.target === 'thud' && l.kind !== 'disguise')) throw new Error('Thud cannot travel while restrained, burning or defeated. Ask him to wait only once he can respond.');
  const route = roomConnections(w).find(c => c.destination === destination);
  if (!route || contactRoute(w, 'thud', route.door ?? { left: 15, top: 86 }, 'object') === null) throw new Error('Thud cannot reach this passage. Clear a way before leaving together.');
}
/** Called only on resolved turns. No state is added to old saves or on loading. */
export function finishSwordCustodyTurn(before: World, next: World, changes: string[]) {
  const c = next.swordCustody;
  if (!c) return;
  if (c.pledge?.status === 'held' && before.room !== next.room && next.room >= 6) c.pledge.wentBelow = true;
  if (c.escort?.following) {
    const thud = next.things.find(t => t.id === 'thud');
    if (thud && (!characterCapabilities(next,'thud').canMove || next.combat?.burns?.thud || next.living?.links.some(link=>link.target==='thud'&&link.kind!=='disguise'))) {
      c.escort.following=false; c.escort.room=next.room; thud.room=next.room;
      for(const item of next.things.filter(t=>t.kind==='object'&&t.place==='thud'&&t.room==='party'))item.room=next.room;
      changes.push('Thud cannot keep following. He and his carried belongings remain here; his actual injuries and restraints remain.');
    }

    if (thud && c.escort.following && before.room !== next.room) { thud.place = 'entry'; c.escort.room = next.room; changes.push('Thud comes through the passage with you.'); }
    if (thud && c.escort.following && next.won) { thud.room = 4; c.escort.following = false; c.escort.room = 4; c.escort.reachedSurface = true; for (const item of next.things.filter(t=>t.kind === 'object' && t.place === 'thud' && t.room === 'party')) item.room = 4; changes.push('Thud reaches the surface with you.'); }
  }
  if (c.holder === 'player' || c.holder === 'floor') return;
  const holder = next.things.find(t => t.id === c.holder);
  if (holder && vitality(next, holder.id).health > 0 && !holder.tags.includes('bound')) return;
  const holderName = personName(next, c.holder);
  if (holder && holder.room === next.room) c.position = roomLayout(next).pointFor(holder.id);
  c.holder = 'floor';
  c.position ??= { left: 78, top: 68 };
  // Lay it beside their feet, not underneath the fallen person's collision box.
  // A surrounding real barrier still blocks collection normally.
  const feet = c.position;
  c.position = [{left:feet.left,top:feet.top+8},{left:feet.left-8,top:feet.top+8},{left:feet.left+8,top:feet.top+8}]
    .find(point=>validPoint(point) && (c.room !== next.room || contactRoute(next,'player',point,'object') !== null)) ?? feet;
  changes.push(`${holderName} can no longer hold your sword. It lies on the floor where they stood; ownership and the recorded agreement remain.`);
}
export function swordCustodyContext(w: World) {
  const actions=names.filter(name=>name.startsWith('pledge') ? hasPassageBelow(w) : name==='reclaim' ? !!w.swordCustody?.pledge : true);
  return { id: EQUIPPED_SWORD, inventoryObject: false, heldByPlayer: swordHeldByPlayer(w), available: carriedSwordAvailable(w), state: w.swordCustody ?? null, description: swordCustodyDescription(w), actions,
    rule: 'Use explicit sword effects. No generic move, craft or duplicate sword. The current owner and holder are separate facts. A return-with-Thud pledge needs an actual accompaniment and return to the threshold.' };
}
export const SWORD_CUSTODY_INSTRUCTIONS = `
Sword custody: the single equipped-sword can now change holder through explicit sword effects, never by move/craft/consume or inventing a Thing. Missing world.swordCustody means the original equipped sword; world.swordRules explains actual holder, owner and actions supported here. Pledge passage only at an actual route below Chairman; do not invent a deeper route in a short journey. Preserve every other belonging, including a borrowed or gifted hammer.
For the player's explicit offer to leave THEIR sword as security for passage below and back, use sword(target:echo,name:pledge,materials:[equipped-sword,echo-door],text:'',traits:[],enabled:false), uncertain/bold. Use name:pledge-thud ONLY if the player explicitly offers to return with Thud. Chairman may accept or refuse. This is one atomic exchange: on success the gate opens and Chairman holds the sword, player still owns it, and passage below and back is recorded. Failure transfers nothing and grants nothing. No extra gate/friendly/gift/promise effect, no hidden confiscation or deadline. A question about such a bargain is dialogue only. Optional speech shares the exchange; optional final travel is a separate step. Existing obligations stay unchanged.
Once the player actually went below and returned to Chairman, sword(target:echo,name:reclaim,materials:[equipped-sword]) is SAFE under the standing agreement: do not reroll consent. pledge-thud additionally requires free Thud physically accompanying the player at the threshold. A remote freed flag, a statement, or sending Thud home does not fulfil it. For that actual pledge, invite present free Thud with help(target:thud,name:accompany,materials:[],text:'',traits:[],enabled:false), safe; help name:wait leaves him in the current room. Invite him locally again before return. Travel follows existing reachable routes and keeps injuries/obstacles; no teleportation. Do not invent the Thud condition for an ordinary pledge.
sword(target:person,name:give,materials:[equipped-sword]) is an uncertain/bold permanent gift of the player's carried and owned sword. It grants no passage and cannot be reclaimed as a pledge. sword(target:player,name:drop,materials:[equipped-sword]), safe, leaves the actual sword at the player's feet. sword(target:player,name:collect,materials:[equipped-sword]), safe, collects their own reachable sword from the floor here. A defeated or bound holder drops it where they stand; ownership remains. No remote collection. A sword elsewhere is unavailable for sword attacks, disarms, guard, draw/sheathing and forcing chains. An actual intact improvised weapon or retreat remains possible. Do not describe a sword still in the player's hands after a handover. The scabbard alone is not a second sword.
`;

/** Read-only story facts from the new escort state. Old narratives stay exact. */
export function thudEscortDescription(w: World): string | undefined {
  const escort=w.swordCustody?.escort;
  if (!escort) return;
  const thud=w.things.find(t=>t.id==='thud');
  if (escort.reachedSurface) return 'Thud reached the surface with you. He is safely outside the dungeon.';
  if (!thud) return 'Thud is no longer present here.';
  if (vitality(w,'thud').health===0) return 'Thud was defeated before reaching the surface.';
  if (thud.tags.includes('bound')) return `Thud is restrained in ${roomDefinition(escort.room).name}; he cannot travel until freed.`;
  return escort.following ? 'Thud is accompanying you. He has not reached the surface yet.' : `Thud is waiting in ${roomDefinition(escort.room).name}. Return there to invite him along again.`;
}
