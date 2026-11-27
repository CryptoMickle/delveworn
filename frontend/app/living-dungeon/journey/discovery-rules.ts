import type { Effect, Proposal, Save, Thing, World } from './engine';
import { checkProposal, restoreSave, saveEventCount } from './engine';
import { UNDERCROFT_ROOM, SAFARI_ROOM, FACE_PASSAGE_ROOM, HIDDEN_COURT_ROOM } from './discovery-rooms';
import { characterCapabilities, looseMaterial } from './world-rules';
import { approachForEffect, type ContactMotion } from './physical-contact';
import { roomLayout } from './scene-layout';
import { walkRoute, type Point } from './navigation';
import { syncWaitingMilo, travelsAlone } from './milo-wait';
import { subdued, vitality } from './combat';

const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === 'party'));
const intact = (t: Thing) => !t.tags.some(tag => tag === 'broken' || tag === 'burning');
const carried = (w: World, t: Thing) => t.room === 'party' && (t.place === 'player' || t.place === 'milo' && !!local(w, 'milo')) && intact(t) && looseMaterial(w, t);
const tool = (w: World, ids: string[] = []) => w.things.find(t => (!ids.length || ids.includes(t.id)) && carried(w, t) && (t.tags.includes('metal') && t.tags.includes('tool') || w.living?.functions[t.id]?.includes('lever')));
const known = (w: World, id: string) => !!w.discovery?.known.includes(id);
const sources: Record<string, string> = {
  'password-plaque': 'The plaque reads: “I arrive after night, before the full day. Speak my name.” Beneath the riddle, the keeper’s old hand has written: “First light: DAWN.” The speaking lock accepts DAWN.',
  'discovery-face': 'Under the carved lip is a hinge and a release socket. An intact metal tool or real working lever can lift it. A flexible safety line can instead secure a climb into the low opening. A real passage lies behind the mouth.',
  'discovery-wall': 'The weak masonry overlooks a low landing ledge above crocodile water. Break the weak section with a carried hammer or metal lever. Secure a real safety line for descent, or risk the short drop. This is not a safe jump from a high tower.',
  'face-inscription': 'The inscription reads: “Press the seam beneath the crescent.” You find the concealed court doorway and its release in this passage. It leads to an actual court, and the mouth still leads back upstairs.',
  'court-charter': 'The charter welcomes a guest king or queen only with the court’s actual consent. Leadership means protecting the guests and welcoming travellers; a ruler may accept a real offer or another credible local negotiation. Reading this is not consent, and the crown grants no magical ownership of people.',
};
export function discoveryKnowledge(w: World, source?: string): string[] {
  if (source !== undefined) return known(w,source) && sources[source] ? [sources[source]] : [];
  return Object.entries(sources).filter(([id])=>known(w,id)).map(([,text])=>text);
}
const baseEffect = (target: string): Effect => ({ kind: 'operate', target, tag: 'open', enabled: true, place: 'player', materials: [], name: '', traits: [], text: '' });

/** Adoption is an explicit future boundary, never a rewrite or automatic save upgrade. */
export function adoptDiscoverySave(save: Save): Save {
  if (save.discoveryVersion === 1) return save;
  if (save.version < 12) throw new Error('These paths need a current connected journey. Your historical save is kept unchanged.');
  const before = restoreSave(save);
  if (!before || before.won || vitality(before, 'player').health === 0 || vitality(before, 'milo').health === 0) throw new Error('Return to a living journey before exploring new paths.');
  const next: Save = { ...save, discoveryVersion: 1, discoveryEntries: saveEventCount(save) - (save.origin ? saveEventCount(save.origin) : 0) };
  if (!restoreSave(next)) throw new Error('The new paths could not be added safely. The original journey is unchanged.');
  return next;
}
export const discoveryReadable = (w: World, id: string) => !!w.discovery && !!sources[id] && !!local(w, id) && intact(local(w, id)!) && !w.won && w.things.some(t => (t.room === w.room || t.room === 'party') && t.tags.includes('burning'));
export function discoveryReadProposal(w: World, target: string): Proposal | null {
  if (!discoveryReadable(w, target)) return null;
  return { status: 'ready', garyDecision: 'none', agreements: [], risk: 'safe', understanding: `Inspect ${local(w, target)!.name}.`, assumption: 'Only this actual local source reveals its contents.', reason: 'Inspection costs no turn.', effects: [{ ...baseEffect(target), kind: 'read', tag: 'quiet', enabled: false }] };
}
export function applyDiscoveryRead(w: World, e: Effect, p: Proposal, changes: string[]): boolean {
  if (!w.discovery || e.kind !== 'read' || !sources[e.target]) return false;
  if (p.risk !== 'safe' || p.effects.length !== 1 || p.garyDecision !== 'none' || p.agreements.length || e.tag !== 'quiet' || e.enabled || e.place !== 'player' || e.name || e.text || e.materials.length || e.traits.length || !discoveryReadable(w, e.target)) throw new Error('Read one actual intact local clue as a separate safe inspection.');
  if (!known(w, e.target)) w.discovery.known.push(e.target);
  changes.push(sources[e.target]);
  return true;
}
export function discoveryActionProposal(w: World, target: string, action: string, text = '', materials: string[] = []): Proposal {
  const securedCrossing = target === 'safari-river' && !!riverSupport(w);
  const riskyReturn = action === 'return' && target === 'safari-river' && !securedCrossing && !crocodilesSafe(w);
  const reuseCrossing = action === 'cross' && !materials.length && securedCrossing;
  const risk = reuseCrossing ? 'safe' : ['break', 'force', 'descend', 'drop', 'climb'].includes(action) || target === 'court-crown' && action === 'take' || action === 'cross' && materials.some(id => local(w,id)?.tags.includes('flexible')) ? 'bold' : ['pledge', 'distract', 'settle', 'cross', 'lay'].includes(action) || riskyReturn || target === 'discovery-face' && action === 'open' ? 'uncertain' : 'safe';
  const understanding = action === 'lay' && target === 'safari-river'
    ? `Lay ${local(w, materials[0])?.name ?? 'the support'} across the river.`
    : `${action[0]?.toUpperCase()}${action.slice(1)} ${local(w, target)?.name ?? target}${text ? `: ${text}` : ''}.`;
  return markNewDiscoverySceneProposal(w, { status: 'ready', garyDecision: 'none', agreements: [], risk, understanding, assumption: 'Use the actual local route, consent and materials.', reason: 'This is a real action; it can change the room only when its prerequisites hold.', effects: [{ ...baseEffect(target), name: action, text, materials }] });
}
/** This discriminator marks only new explicit Journey return compositions.
 * It uses an existing validated effect string; old proposals keep their risk. */
const JOURNEY_RETURN = 'journey-return-upstairs:v1';
const JOURNEY_RETURN_SCENE = 'journey-return-upstairs:v2';
const ANIMAL_POSITION = 'discovery-animal-position:v1';
/** Mark freshly interpreted actions only. Replaying a saved proposal never
 * calls this helper, so earlier animal resets and step risks remain exact. */
export function markNewDiscoverySceneProposal(w: World, p: Proposal): Proposal {
  if (!w.discovery || w.room !== SAFARI_ROOM) return p;
  let changed = false;
  const effects = p.effects.map(e => {
    if (e.kind !== 'operate' || !(e.target === 'safari-wildebeest' && ['ride', 'dismount'].includes(e.name) || e.target === 'safari-river' && e.name === 'return')) return e;
    const text = e.text === JOURNEY_RETURN || e.text === JOURNEY_RETURN_SCENE ? JOURNEY_RETURN_SCENE : ANIMAL_POSITION;
    if (e.text === text) return e;
    changed = true; return { ...e, text };
  });
  return changed ? { ...p, effects } : p;
}
function rememberAnimalPoint(w: World, e: Effect) {
  if (!w.discovery || ![ANIMAL_POSITION, JOURNEY_RETURN_SCENE].includes(e.text) || !local(w, 'safari-wildebeest')) return;
  w.discovery.wildebeestPoint = { ...roomLayout(w).pointFor('safari-wildebeest') };
}
/** A return may first cross from the actual bank, then reopen a lost wall line.
 * These are preparations only: the caller appends a distinct final travel. */
export function discoveryReturnProposal(w: World): Proposal | null {
  if (!w.discovery || w.room !== SAFARI_ROOM) return null;
  const bank = w.discovery.riverSide === 'bank', climb = w.discovery.wallNeedsLine && !wallSupported(w);
  if (!bank && !climb) return null;
  const crossing = bank ? discoveryActionProposal(w, 'safari-river', 'return') : null;
  if (crossing) crossing.effects[0].text = JOURNEY_RETURN_SCENE;
  const scramble = climb ? discoveryActionProposal(w, 'safari-return', 'climb') : null;
  const risk = scramble ? 'bold' : crossing!.risk;
  const label = !bank ? 'Risk the climb and return upstairs'
    : climb ? crossing!.risk === 'safe' ? 'Cross back, risk the climb and return upstairs' : 'Risk the crossing and climb upstairs'
    : crossing!.risk === 'safe' ? 'Cross back and return upstairs' : 'Risk the crossing and return upstairs';
  return { ...(crossing ?? scramble!), risk, understanding: label + '.',
    assumption: 'Use the actual river side, secured supports and exposed short ledge; carried materials are not secured supports.',
    reason: 'Every crossing and climb takes a real turn. Failed steps stop the plan before travelling upstairs.',
    effects: [...(crossing?.effects ?? []), ...(scramble?.effects ?? [])] };
}
/** Normalize only the newly marked return workflow beyond its future boundary.
 * Existing marked saves without this exact workflow discriminator replay as before. */
export function discoveryJourneyReturnStepRisk(w: World, p: Proposal, e: Effect): Proposal['risk'] | undefined {
  if (w.repairSupportRules !== 1 || !w.discovery || w.room !== SAFARI_ROOM) return undefined;
  const steps = p.effects.filter(step => step.kind !== 'travel');
  const first = steps[0], last = steps[1];
  if (steps.length < 1 || steps.length > 2 || first.kind !== 'operate' || first.target !== 'safari-river' || first.name !== 'return' || ![JOURNEY_RETURN, JOURNEY_RETURN_SCENE].includes(first.text) || first.materials.length
    || last && (last.kind !== 'operate' || last.target !== 'safari-return' || last.name !== 'climb' || last.materials.length)) return undefined;
  if (e.kind === 'operate' && e.target === 'safari-river' && e.name === 'return') return riverSupport(w) || crocodilesSafe(w) ? 'safe' : 'uncertain';
  if (e.kind === 'operate' && e.target === 'safari-return' && e.name === 'climb') return 'bold';
  return undefined;
}
const operations: Record<string, readonly string[]> = {
  'password-chest': ['password', 'force'], 'discovery-wall': ['break', 'descend', 'drop'], 'discovery-face': ['open', 'climb'], 'hidden-court-door': ['open'], 'safari-return':['climb'], 'face-return':['climb'], 'safari-river': ['cross', 'return', 'lay'], 'safari-crocodile': ['distract'], 'safari-wildebeest': ['settle', 'ride', 'dismount'], 'court-charter': ['pledge'], 'court-crown': ['claim', 'take'],
};
export const isDiscoveryOperation = (w: World, e: Effect) => !!w.discovery && e.kind === 'operate' && !!operations[e.target]?.includes(e.name);
const minRisk = (p: Proposal, risk: 'uncertain' | 'bold') => { if (p.risk === 'safe' || risk === 'bold' && p.risk !== 'bold') throw new Error(`This method needs ${risk} risk; it can fail.`); };
const inputs = (w: World, e: Effect) => e.materials.map(id => {
  const material = local(w, id);
  if (!material || material.kind !== 'object' || !material.tags.includes('portable') || !intact(material) || !looseMaterial(w, material)) throw new Error('Use actual intact loose materials here, not an absent, occupied or imagined object.');
  return material;
});
const animalAble = (w: World, id: string) => { const t = local(w, id); if (!t || !characterCapabilities(w, id).canMove) throw new Error('This animal is absent, defeated or restrained and cannot cooperate.'); return t; };
const securedRouteLine = (w:World,targets:string[]) => w.attachments.some(a=>targets.includes(a.target) && a.mode==='brace' && w.things.some(t=>t.id===a.material && t.room===w.things.find(anchor=>anchor.id===a.target)?.room && intact(t) && t.tags.includes('flexible')));
const wallSupported = (w:World) => !w.discovery?.wallNeedsLine || securedRouteLine(w,['discovery-wall','safari-return']);
const mouthSupported = (w:World) => !w.discovery?.mouthNeedsLine || securedRouteLine(w,['discovery-face','face-return']);
export const isBridgeMaterial = (thing: Thing) => thing.tags.includes('wooden') || thing.tags.includes('barrier');

export function riverSupports(w: World): Thing[] {
  return w.attachments.filter(a => a.target === 'safari-river' && a.mode === 'brace')
    .map(a => w.things.find(t => t.id === a.material))
    .filter((t): t is Thing => !!t && t.room === SAFARI_ROOM && intact(t) && (t.tags.includes('flexible') || isBridgeMaterial(t)));
}
// Historical crossing receipts use the first secured support in attachment order.
const riverSupport = (w: World) => riverSupports(w)[0];

export function canLayRiverSupport(w: World, materialId: string): boolean {
  if (!w.discovery || w.room !== SAFARI_ROOM) return false;
  const material = local(w, materialId);
  if (!material || !isBridgeMaterial(material) || !material.tags.includes('portable') || !looseMaterial(w, material)) return false;
  return checkProposal(w, discoveryActionProposal(w, 'safari-river', 'lay', '', [materialId])).ok;
}
const crocodilesSafe = (w: World) => !!w.discovery?.crocodilesDistracted || subdued(w, 'safari-crocodile') || !!local(w, 'safari-crocodile')?.tags.some(t => t === 'bound' || t === 'distracted' || t === 'friendly');
const reach = (w: World, e: Effect, motions: ContactMotion[], materials: Thing[] = []) => {
  const focus = e.target === 'safari-river' ? {left:w.discovery?.riverSide === 'bank' ? 73 : 36,top:74} : e.target === 'safari-crocodile' ? {left:36,top:61} : e.target;
  for (const material of materials) {
    if (material.place === 'milo') approachForEffect(w, 'player', 'milo', 'contact', motions);
    else if (material.place !== 'player') approachForEffect(w, 'player', material.id, 'object', motions);
  }
  approachForEffect(w, 'player', focus, e.target === 'safari-wildebeest' ? 'contact' : 'object', motions);
};
const attach = (w: World, material: Thing, target: Thing) => { delete material.position; material.room = w.room; material.place = target.place; w.attachments.push({ material: material.id, target: target.id, mode: 'brace' }); };
const setOpen = (t: Thing) => { if (!t.tags.includes('open')) t.tags.push('open'); };

/** Refuse shortcut effects even when a provider uses generic tag/move vocabulary. */
export function validateDiscoveryEffect(w: World, e: Effect) {
  if (!w.discovery) return;
  const fixed = ['password-chest', 'discovery-wall', 'discovery-face', 'hidden-court-door', 'safari-river', 'safari-bank', 'court-charter', 'court-crown', 'safari-return', 'face-return'];
  if (fixed.includes(e.target) && e.kind === 'tag' && ['open', 'broken', 'friendly'].includes(e.tag)) throw new Error('Use the discovery object’s actual checked operation; a tag alone cannot bypass its lock, route or consent.');
  if (e.target === 'court-crown' && ['move', 'consume', 'craft', 'place', 'throw'].includes(e.kind) && !local(w,'court-crown')?.tags.includes('portable')) throw new Error('The crown is held by the court until a checked claim or a bold physical taking attempt.');
  if (e.target === 'safari-wildebeest' && e.kind === 'tag' && e.tag === 'friendly' && e.enabled) throw new Error('Reach the dry bank and settle the wildebeest with real food; a friendly tag alone is not that act.');
  if (w.room === SAFARI_ROOM && w.discovery.riverSide !== 'bank' && e.target === 'safari-wildebeest' && !['read', 'say', 'operate'].includes(e.kind)) throw new Error('The wildebeest is on the dry bank. Cross the river before approaching it.');
  if (w.room === SAFARI_ROOM && ['safari-crocodile', 'safari-wildebeest'].includes(e.target) && e.kind === 'say' && e.target !== 'player') throw new Error('These animals do not answer in spoken dialogue. Describe a real approach instead.');
}
export function applyDiscoveryEffect(w: World, e: Effect, p: Proposal, changes: string[], motions: ContactMotion[]): boolean {
  if (!isDiscoveryOperation(w, e)) return false;
  const state = w.discovery!, target = local(w, e.target);
  if (!target || local(w, 'player')?.tags.includes('bound')) throw new Error('Reach this actual discovery object with your hands free.');
  if (e.tag !== 'open' || !e.enabled || e.place !== 'player' || e.traits.length || p.garyDecision !== 'none' || p.agreements.length) throw new Error('Use one checked discovery operation with its actual action, words and materials.');
  const materials = inputs(w, e);
  if (e.target === 'password-chest') {
    if (!intact(target) && !target.tags.includes('broken')) throw new Error('The burning chest cannot be handled safely.');
    if (target.tags.includes('open')) throw new Error('The chest is already open; its finite contents do not respawn.');
    if (e.name === 'password') {
      if (!e.text.trim() || materials.length) throw new Error('Speak the actual password you want to try; do not invent an answer or material.');
      reach(w, e, motions);
      if (e.text.trim().replace(/^["'“”‘’]|["'“”‘’.!]$/g, '').trim().toLowerCase() !== 'dawn') { changes.push('The speaking lock clicks once. That password is wrong; the chest stays closed.'); return true; }
      changes.push('The lock accepts DAWN. The chest opens.');
    } else {
      minRisk(p, 'bold'); if (!tool(w, e.materials)) throw new Error('Force the chest with an intact metal tool or working lever you carry.');
      reach(w, e, motions); target.tags.push('broken'); changes.push('The tool breaks the chest’s lock. The chest opens; that damage remains.');
    }
    setOpen(target);
    if (!state.chestLootReleased) {
      state.chestLootReleased = true;
      w.things.push(
        { id: 'undercroft-hammer', name: 'Keeper’s travel hammer', kind: 'object', room: UNDERCROFT_ROOM, place: 'rune-keeper', tags: ['metal', 'tool', 'portable'], description: 'The Rune Keeper holds this travel hammer. Ask to borrow it or negotiate a gift; borrowing keeps it his.' },
        { id: 'undercroft-line', name: 'Chest climbing line', kind: 'object', room: UNDERCROFT_ROOM, place: 'entry', tags: ['flexible', 'portable'], description: 'One finite strong line from the opened chest. Secure it at an actual route, or use it in your own construction.' },
        { id: 'dawn-medallion', name: 'Dawn medallion', kind: 'object', room: UNDERCROFT_ROOM, place: 'entry', tags: ['metal', 'portable'], description: 'A finite keepsake from the chest. It proves possession of this token, not authority over guards or rulers.' },
      ); changes.push('The keeper lifts his travel hammer from the chest. A climbing line and a Dawn medallion remain inside for you to take.');
    }
    return true;
  }
  if (e.target === 'discovery-wall') {
    minRisk(p, 'bold');
    if (e.name === 'break') {
      if (target.tags.includes('broken') || !tool(w, e.materials)) throw new Error('Break the intact weak masonry with an actual carried metal tool or working lever.');
      reach(w, e, motions); target.tags.push('broken'); changes.push('The hammer or lever breaks the weak masonry. A short descent to the river ledge is exposed; the route still needs a chosen descent.'); return true;
    }
    if (!target.tags.includes('broken') || target.tags.includes('open')) throw new Error('Break the weak wall before securing its descent. An already open route needs only travel.');
    if (e.name === 'descend' && (materials.length !== 1 || !materials[0].tags.includes('flexible'))) throw new Error('Secure one actual loose flexible line for the descent, or explicitly risk the short drop.');
    if (e.name === 'drop' && materials.length) throw new Error('The short drop uses no invented safety line. Choose descent with an actual line instead.');
    reach(w, e, motions, materials); if (materials[0]) attach(w, materials[0], target); state.wallNeedsLine=e.name==='descend'; setOpen(target); setOpen(w.things.find(t=>t.id==='safari-return')!);
    changes.push(e.name === 'drop' ? 'You find a foothold for the short risky drop onto the ledge. This does not make a fall from a high floor harmless. The route to the river is open.' : 'You secure the line at the broken wall. It stays attached here; the route down to the river ledge is open.'); return true;
  }
  if (e.target === 'discovery-face') {
    if (!known(w, e.target) || target.tags.includes('open')) throw new Error('Inspect the real hinge first. An already opened mouth needs only travel.');
    if (e.name === 'climb') {
      minRisk(p, 'bold'); if (materials.length !== 1 || !materials[0].tags.includes('flexible')) throw new Error('A climb into the mouth needs one real loose safety line.');
    } else { minRisk(p, 'uncertain'); if (!tool(w, e.materials)) throw new Error('Lift the lip with an intact carried metal tool or real working lever.'); }
    reach(w, e, motions, e.name === 'climb' ? materials : []); if (e.name === 'climb') attach(w, materials[0], target); state.mouthNeedsLine=e.name==='climb'; setOpen(target); setOpen(w.things.find(t=>t.id==='face-return')!);
    changes.push(e.name === 'climb' ? 'The line secures your climb. The hinged lip opens onto the Face Passage; the line stays here.' : 'The tool lifts the hinged lip. The stone mouth opens onto the Face Passage.'); return true;
  }
  if (e.target === 'safari-return' || e.target === 'face-return') {
    minRisk(p,'bold');
    const wall=e.target==='safari-return', route=w.things.find(t=>t.id===(wall?'discovery-wall':'discovery-face'))!;
    if (wall && state.riverSide!=='ledge') throw new Error('Return across the river to the landing ledge before securing the climb.');
    if (wall ? !state.wallNeedsLine || wallSupported(w) : !state.mouthNeedsLine || mouthSupported(w)) throw new Error('This route is already supported. Use its existing passage.');
    if (wall && materials.length === 0) {
      reach(w,e,motions); state.wallNeedsLine=false; setOpen(route); setOpen(target);
      changes.push('You use the exposed footholds to scramble up the actual short ledge. The unsupported climb succeeds and reopens the way back through the broken wall. You have not travelled yet. This does not make a high fall harmless.');
      return true;
    }
    if(materials.length!==1 || !materials[0].tags.includes('flexible') || !carried(w,materials[0])) throw new Error('Carry one intact loose flexible line to secure this climb.');
    reach(w,e,motions,materials);attach(w,materials[0],target);setOpen(route);setOpen(target);
    changes.push(wall?'You secure the new line from the landing ledge. The climb back through the wall is ready.':'You secure the new line inside the mouth. The climb back to the Watch Room is ready.');return true;
  }
  if (e.target === 'hidden-court-door') {
    if (!known(w, 'face-inscription') || materials.length || target.tags.includes('open')) throw new Error('Read the local inscription, then release the concealed door. It cannot be discovered remotely.');
    reach(w, e, motions); setOpen(target); changes.push('You press the seam beneath the crescent. The concealed stone doorway opens into the Hidden Court.'); return true;
  }
  if (e.target === 'safari-crocodile') {
    animalAble(w, e.target); minRisk(p, 'uncertain');
    if (state.riverSide !== 'ledge' || materials.length !== 1 || !materials[0].tags.includes('edible')) throw new Error('From the ledge, offer one actual edible food bundle to distract the crocodiles.');
    reach(w, e, motions, materials); w.things = w.things.filter(t => t.id !== materials[0].id); state.crocodilesDistracted = true; state.distractionUntil = w.turn + 2;
    changes.push('You throw the actual food away from the crossing. It is used up. The crocodiles follow it through your next river action, then return.'); return true;
  }
  if (e.target === 'safari-river') {
    if (e.name === 'lay') {
      if (state.riding) throw new Error('Dismount before laying a crossing from this bank.');
      const [support] = materials;
      if (materials.length !== 1 || !isBridgeMaterial(support)) throw new Error('Choose one loose wooden support or constructed barrier to lay across the river.');
      minRisk(p, 'uncertain');
      reach(w, e, motions, materials);
      attach(w, support, target);
      changes.push(`${support.name} now spans the river, secured between the banks. You stay on this side.`);
      return true;
    }
    if (e.name === 'return') {
      if (state.riverSide !== 'bank' || materials.length) throw new Error('You are not on the dry bank, or named an unnecessary material.');
      if (!riverSupport(w) && !crocodilesSafe(w)) minRisk(p, 'uncertain');
      rememberAnimalPoint(w, e); state.riding = false; moveRiverParty(w, 'ledge', motions); changes.push('You return across the same crossing to the landing ledge. The wildebeest stays on its bank.'); return true;
    }
    if (state.riverSide !== 'ledge' || materials.length > 1) throw new Error('Choose one real crossing support from the ledge; you are already on the bank if it has been reached.');
    const support = materials[0], secured = !support ? riverSupport(w) : undefined;
    if (support && !support.tags.some(t => t === 'flexible' || t === 'wooden' || t === 'barrier')) throw new Error('The crossing needs a real line, wooden support or suitable built barrier.');
    if (!support && !secured && !crocodilesSafe(w)) throw new Error('Crocodiles still patrol the water. Use a real support, an actual distraction, or a physically subdued obstacle before crossing.');
    if (!secured) minRisk(p, support?.tags.includes('flexible') ? 'bold' : 'uncertain');
    reach(w, e, motions, materials); if (support) attach(w, support, target);
    moveRiverParty(w, 'bank', motions); setOpen(local(w, 'safari-bank')!);
    changes.push(support ? `${support.name} supports the actual crossing and stays secured here. You reach the dry bank.` : secured ? `You use the still-intact secured ${secured.name} to cross again. You reach the dry bank.` : 'While the crocodile obstacle is actually cleared, you cross the shallow channel and reach the dry bank.'); return true;
  }
  if (e.target === 'safari-wildebeest') {
    const animal = animalAble(w, e.target);
    if (state.riverSide !== 'bank') throw new Error('Cross to the dry bank before feeding, riding or dismounting the wildebeest.');
    if (e.name === 'settle') {
      minRisk(p, 'uncertain'); if (materials.length !== 1 || !materials[0].tags.includes('edible') || state.wildebeestSettled) throw new Error('Offer one actual edible food bundle to the unsettled wildebeest. Food spent elsewhere cannot be used again.');
      reach(w, e, motions, materials); w.things = w.things.filter(t => t.id !== materials[0].id); state.wildebeestSettled = true; if (!animal.tags.includes('friendly')) animal.tags.push('friendly');
      changes.push('You offer the actual food and give the wildebeest space. It settles beside you; the food is used up.'); return true;
    }
    if (materials.length || !state.wildebeestSettled || !animal.tags.includes('friendly')) throw new Error('Only the actually settled, willing animal can be ridden.');
    if (state.riding === (e.name === 'ride')) throw new Error(e.name === 'ride' ? 'You are already riding the wildebeest.' : 'You are not riding the wildebeest.');
    if (e.name === 'ride') {
      reach(w,e,motions); state.riding=true;
      const start=roomLayout(w).pointFor(animal.id), end={left:82,top:start.top>=60?35:72};
      // The mounted rider shares the animal's feet, so their old standing spot
      // does not become an imaginary obstacle during this actual ride.
      w.actors={...w.actors,player:start};
      const route=walkRoute(w,end,start,animal.id);
      if (!route || route.some(point=>point.left<69)) throw new Error('There is no clear short ride along this dry bank. Clear the actual path first.');
      for (const actor of [animal.id,'player']) motions.push({actor,route:route.map(point=>({...point})),focus:end});
      w.actors={...w.actors,[animal.id]:end,player:end};
      if(w.navigation)w.navigation.point=end;
      rememberAnimalPoint(w, e);
      changes.push('The settled wildebeest lets you mount and carries you along the dry bank. You remain on its back beside the river.');
    } else {
      rememberAnimalPoint(w, e); state.riding=false;
      const start=roomLayout(w).pointFor('player'), options:Point[]=[{left:72,top:start.top},{left:92,top:start.top},{left:73,top:Math.min(89,start.top+8)}];
      const route=options.map(point=>walkRoute(w,point,start)).find(route=>route && route.every(point=>point.left>=69));
      if(!route)throw new Error('There is no clear dry spot to dismount. Clear the actual bank first.');
      const end=route.at(-1)!;motions.push({actor:'player',route,focus:end});w.actors={...w.actors,player:end};if(w.navigation)w.navigation.point=end;
      changes.push('You step down onto a clear spot on the dry bank. The wildebeest stays where the ride ended.');
    }
    return true;
  }
  if (e.target === 'court-charter') {
    minRisk(p, 'uncertain');
    const rulers = ['court-king', 'court-queen'].map(id => local(w, id)).filter((t): t is Thing => !!t && characterCapabilities(w, t.id).canSpeak && !subdued(w, t.id));
    if (!known(w, e.target) || !rulers.length || materials.length || e.text.trim().length < 12 || state.royalConsent) throw new Error('Read the charter and make a substantive local offer to a ruler who can genuinely respond. A title alone is not an offer.');
    const ruler = rulers.find(t => t.id === 'court-queen') ?? rulers[0]; approachForEffect(w, 'player', ruler.id, 'conversation', motions); state.royalConsent = true;
    changes.push(`${ruler.name} accepts your offer: “${e.text.trim()}” The court now consents to your claim to a guest crown. You have not gained ownership of anyone.`); return true;
  }
  if (e.target === 'court-crown') {
    if (e.name === 'take') {
      minRisk(p,'bold');
      if (materials.length || e.text || target.place === 'player') throw new Error('A bold taking attempts the actual crown here, without an invented material or royal title.');
      reach(w,e,motions); if (!target.tags.includes('portable')) target.tags.push('portable'); target.place='player'; target.room='party'; delete target.position;
      changes.push('You take the actual crown into your satchel. Possession does not make you a recognised king or queen.');
      resistCourt(w,changes); return true;
    }
    const role = e.text.trim().toLowerCase();
    const presentRuler = ['court-king', 'court-queen'].some(id => local(w,id) && characterCapabilities(w,id).canSpeak && !subdued(w,id));
    const consenting = ['court-king', 'court-queen'].some(id => local(w, id)?.tags.includes('friendly') && characterCapabilities(w, id).canSpeak && !subdued(w, id));
    if (!(target.room===HIDDEN_COURT_ROOM && ['entry','table','gate'].includes(target.place) || target.room==='party' && target.place==='player') || !presentRuler || !known(w, 'court-charter') || !(state.royalConsent || consenting) || state.crown || !['king', 'queen'].includes(role) || materials.length || !intact(target)) throw new Error('Read the charter, earn an actual ruler’s cooperation, then choose king or queen for the one intact crown. A wish alone gives no consent.');
    reach(w, e, motions); state.crown = role as 'king' | 'queen'; if (!target.tags.includes('portable')) target.tags.push('portable'); target.place = 'player'; target.room = 'party'; delete target.position;
    changes.push(`The court recognises you as guest ${role}. You carry the actual crown. The dungeon, Milo and the original escape still have their own needs.`); return true;
  }
  return false;
}
function resistCourt(w: World, changes: string[]) {
  const rulers=['court-king','court-queen'].filter(id=>!!local(w,id) && characterCapabilities(w,id).canMove && !subdued(w,id));
  if (!rulers.length) return;
  w.combat ??= {health:{},engaged:[],disarmed:[],surrendered:[],openingTurn:null};
  for (const id of rulers) { const ruler=local(w,id)!; ruler.tags=ruler.tags.filter(tag=>tag!=='friendly'); if (!w.combat.engaged.includes(id)) w.combat.engaged.push(id); }
  w.discovery!.royalConsent=false;
  changes.push('The rulers see the attempt on their crown and resist. Taking it is not a gift, agreement or accepted title.');
}
export function afterDiscoveryFailure(w: World, p: Proposal, changes: string[]) {
  if (w.discovery && w.room===HIDDEN_COURT_ROOM && p.effects.some(e=>isDiscoveryOperation(w,e) && e.target==='court-crown' && e.name==='take')) resistCourt(w,changes);
}
function moveRiverParty(w: World, side: 'ledge' | 'bank', motions: ContactMotion[]) {
  const end = side === 'bank' ? { left: 73, top: 76 } : { left: 28, top: 76 };
  for (const id of travelsAlone(w) ? ['player'] : ['player', 'milo']) {
    if (!local(w, id)) continue;
    const start = roomLayout(w).pointFor(id), final = id === 'milo' ? side === 'bank' ? { left: 87, top: 85 } : { left: 35, top: 85 } : end;
    motions.push({ actor: id, route: [start, { left: 50, top: 72 }, final], focus: final }); w.actors = { ...w.actors, [id]: final };
  }
  if (w.navigation) w.navigation.point = end;
  w.discovery!.riverSide = side;
}
export function finishDiscoveryTurn(w: World, changes: string[]) {
  if (!w.discovery) return;
  for(const route of [{supported:wallSupported(w),ids:['discovery-wall','safari-return'],name:'wall descent'},{supported:mouthSupported(w),ids:['discovery-face','face-return'],name:'mouth climb'}]) {
    if(route.supported)continue;
    let closed=false;
    for(const id of route.ids){const door=w.things.find(t=>t.id===id);if(door?.tags.includes('open')){door.tags=door.tags.filter(tag=>tag!=='open');closed=true;}}
    if(closed)changes.push(`The safety line no longer supports the ${route.name}. Secure another line before using this route again.`);
  }
  if (w.discovery.crocodilesDistracted && w.discovery.distractionUntil !== null && w.turn > w.discovery.distractionUntil) { w.discovery.crocodilesDistracted = false; w.discovery.distractionUntil = null; if (w.room === SAFARI_ROOM) changes.push('The crocodiles finish the food and return to the water. Any secured crossing still exists.'); }
  if (w.discovery.wildebeestSettled && (!w.things.find(t => t.id === 'safari-wildebeest')?.tags.includes('friendly') || !characterCapabilities(w, 'safari-wildebeest').canMove)) { w.discovery.wildebeestSettled = false; w.discovery.riding = false; }
  if (w.room !== SAFARI_ROOM) w.discovery.riding = false;
  if (w.discovery.royalConsent && w.combat?.engaged.some(id => ['court-king','court-queen'].includes(id) && !w.combat?.surrendered.includes(id))) { w.discovery.royalConsent = false; changes.push('Fighting the rulers withdraws the court’s consent to a new crown claim.'); }
}
export function prepareDiscoveryTravel(w: World, destination: number, changes: string[]) {
  if (!w.discovery) return;
  if ([w.room,destination].every(room=>[0,SAFARI_ROOM].includes(room)) && w.room!==destination && !wallSupported(w)) throw new Error('The wall descent has lost its safety line. Secure a new descent or climb before travelling through it.');
  if ([w.room,destination].every(room=>[0,FACE_PASSAGE_ROOM].includes(room)) && w.room!==destination && !mouthSupported(w)) throw new Error('The mouth climb has lost its safety line. Secure a new climb or open the lip with a tool before travelling through it.');
  if (w.room === SAFARI_ROOM && destination === 0 && w.discovery.riverSide !== 'ledge') throw new Error('Return across the river to the landing ledge before climbing back into the Watch Room.');
  if (w.room === 0 && [UNDERCROFT_ROOM, SAFARI_ROOM, FACE_PASSAGE_ROOM].includes(destination) && !w.miloWaiting && !w.miloHome && local(w, 'milo')?.tags.includes('bound')) {
    w.miloWaiting = { room: 0, point: { ...roomLayout(w).pointFor('milo') } }; syncWaitingMilo(w);
    changes.push('Milo is still chained in the Watch Room. You take this optional side route alone; he and his belongings remain here. Return to free him.');
  }
}
export function discoveryConnections(w: World): { destination: number; door: string | null; optional?: boolean }[] | null {
  if (!w.discovery) return null;
  if (w.room === UNDERCROFT_ROOM) return [{ destination: 0, door: 'undercroft-return', optional: true }];
  if (w.room === SAFARI_ROOM) return [{ destination: 0, door: 'safari-return', optional: true }];
  if (w.room === FACE_PASSAGE_ROOM) return [{ destination: HIDDEN_COURT_ROOM, door: 'hidden-court-door', optional: true }, { destination: 0, door: 'face-return', optional: true }];
  if (w.room === HIDDEN_COURT_ROOM) return [{ destination: FACE_PASSAGE_ROOM, door: 'court-return', optional: true }];
  return null;
}
export function discoveryContext(w: World) {
  if (!w.discovery) return undefined;
  return { ...w.discovery,
    ...(w.room === SAFARI_ROOM ? {
      bridgeBuilding: "To build a bridge across the river without crossing, use uncertain operate(safari-river,name:lay,materials:[one accessible loose wooden support or barrier]) from either bank. A craft alone produces a loose item; for a requested installed bridge, craft then lay using materials:[$craft:1]. The party stays on this side until it chooses to cross."
    } : {}),
    knowledge: Object.entries(sources).filter(([id])=>known(w,id)).map(([source,text])=>({source,text})), sources: Object.keys(sources).filter(id => !!local(w, id)).map(id => ({ id, readable: discoveryReadable(w, id), read: known(w, id) })), password: known(w, 'password-plaque') ? 'dawn' : undefined, operations: Object.fromEntries(Object.entries(operations).filter(([id]) => !!local(w, id))), boundary: DISCOVERY_INSTRUCTIONS };
}
export const DISCOVERY_INSTRUCTIONS = `
These optional paths exist only when world.discoveryRules is present. The original rescue and escape remain connected. Rooms 12–15 are discoveries in this journey, not replacement journeys or an automatic win. Trust world.connections.routes. The stairs from room 0 reach room 12 and can be explored alone while still-chained Milo stays physically in room 0. Return for him; follow rejoins him only when he can actually move. Never transport him through Gary's closed gate or summon him remotely.
The following operate effects are checked PLAYER discovery actions, an explicit exception to NPC gate operate. target is the exact discovery object; name is its listed action; tag:open, enabled:true, place:player, traits:[], materials:actual IDs, text:only the actual password, offer or role. Read clues with one safe read effect, tag:quiet, enabled:false, place:player, materials:[], name:'', traits:[], text:''. Inspection costs no turn and cannot accompany other effects. A source must be here, intact and lit. Knowledge comes only from recorded reading. Do not reveal an unread password or hidden-door clue.
Chest: read password-plaque for its clue, or try the player's own actual guess with operate(password-chest,name:password,text:actual password). A correct guess works even before reading; never invent or reveal an unread answer for the player. Wrong words leave it closed, and dialogue or a belief alone never opens it. Alternatively force it boldly with a carried intact metal tool or working lever in materials. Contents appear only once: undercroft-hammer remains physically held and owned by rune-keeper; ask the present keeper for an uncertain agreement(handover) to borrow it, or agreement(gift) for ownership. Taking it by force is a bold move and is not a gift. The line and medallion remain in the chest area until collected. Opening the chest does not claim the keeper's hammer.
Wall: operate(discovery-wall,name:break,materials:[carried metal tool or lever]) boldly exposes the actual short ledge. Then descend boldly with one real loose flexible safety line, left anchored here, or choose name:drop boldly without a line for the SHORT drop. Neither makes a high-floor fall harmless. Travel to room 13 only after this checked route is open; return requires reaching the landing ledge. A route opened with a safety line needs an actual intact flexible brace at discovery-wall or safari-return for travel in BOTH directions. Detaching, burning or breaking the last supporting line closes this route. From room0, descend with a new loose line or explicitly choose the bold short drop. From the room13 landing ledge, bold operate(safari-return,name:climb,materials:[one carried loose intact flexible line]) secures the same route from below. If the final safety line is gone, the already authored SHORT landing ledge also allows an explicit bold operate(safari-return,name:climb,materials:[]) to scramble along its real exposed footholds. This risky attempt can fail, uses no invented line, and only reopens the route on actual success; travel to room0 is a separate final step. It is never a safe high-floor climb or an automatic substitute. No remote material.
Mouth: first read discovery-face. Open with one carried metal tool or working lever and uncertain risk, or climb boldly with one loose flexible safety line. Travel to room 14 through the actually opened mouth. Read face-inscription there, then safe operate(hidden-court-door,name:open), then travel to room 15. The court return remains usable. A mouth opened by climbing needs an actual intact flexible brace at discovery-face or face-return for travel in BOTH directions; if its last line is detached, broken or burning, that route closes. From room0, climb with a new line or open with a carried tool. From room14, bold operate(face-return,name:climb,materials:[one carried loose intact flexible line]) secures the same mouth from inside. The line stays attached to that real fixture.
River: initially the party is on the ledge; the dry bank has not been reached. Crocodiles and the wildebeest are animals, not English-speaking NPCs. Cross with one actual flexible line (bold) or wooden or built support (uncertain). The support stays secured and cannot serve another use until detached. A later crossing can reuse that actual intact secured support safely with materials:[]; do not invent a new line or consume the secured one again. A missing, broken or burning attachment no longer supports either direction. Or distract crocodiles uncertainly with one actual edible material, which is consumed; that distraction lasts through the next river action. A physically subdued or displaced crocodile obstacle also permits an uncertain unsupported crossing. operate(safari-river,name:cross) really moves the present party to the bank. Looking and free walking on the ledge do not cross water. name:return crosses back to the ledge before travel to room 0; it can be uncertain without an actual support or cleared obstacle. At the bank, settle the wildebeest uncertainly with actual edible food, consumed, then ride safely only while it actually cooperates; this checked ride really carries player and animal together along a short clear bank route, and records their actual new feet. Dismount safely onto a clear dry spot. An additional short ride is possible after dismounting and remounting; free floor walking requires dismounting. Riding remains on the bank, never teleportation or escape. Offer the player's own real construction or material approach rather than impose one recipe. Any actual suitable food works; there is no requirement to use the named local fruit.
Court: the local king and queen can talk, negotiate, refuse and fight under ordinary person rules. They can receive actual local item transfers using their holder IDs, court-king and court-queen. Read court-charter, then uncertain operate(court-charter,name:pledge,text:substantive local offer) asks a present able ruler for actual consent; a failed roll grants none. Other credible persuasion can earn an actual friendly ruler under ordinary rules. A separate bold operate(court-crown,name:take,text:'',materials:[]) can physically take the real crown without consent; detected attempts cause the rulers to resist, and possession grants no royal role. Ordinary handling after that preserves its actual custody. Only with the actual crown still in this court or carried by the player and earned cooperation, safe operate(court-crown,name:claim,text:'king'|'queen') awards the one intact crown and records a guest role. Reading, a title or a wish alone is not consent, victory, remote knowledge or ownership of people. Keep the player's creativity central: support materially plausible approaches and honest local consequences, without inventing objects, routes, solved passwords or prior cooperation.
`;
