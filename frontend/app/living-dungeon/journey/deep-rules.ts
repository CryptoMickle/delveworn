/** Physical chapter-two rules. These run only in the versioned deeper scenario. */
import type {Effect, Proposal, Thing, World} from './engine';
import {deeperJourney} from './side-trip';
import {LIFT_ROOM, WORKS_ROOM} from './rooms';
import {activeHold} from './milo-help';
import {looseMaterial} from './world-rules';
import {tyingMaterial,tiedOpenMaterial} from './tied-support';

const thing=(w:World,id:string)=>w.things.find(t=>t.id===id);
const local=(w:World,id:string)=>w.things.find(t=>t.id===id&&(t.room===w.room||t.room==='party'));
const intact=(t:Thing)=>!t.tags.some(tag=>tag==='broken'||tag==='burning');
const available=(w:World,t:Thing)=>t.kind==='object'&&t.tags.includes('portable')&&intact(t)&&looseMaterial(w,t);
const tool=(w:World)=>w.things.some(t=>t.kind==='object'&&['player','milo'].includes(t.place)&&t.room==='party'&&intact(t)&&looseMaterial(w,t)&&(t.tags.includes('tool')&&t.tags.includes('metal')||w.living?.functions[t.id]?.includes('lever')));
const attached=(w:World,target:string)=>w.attachments.some(a=>a.target===target&&a.mode==='brace');
export const sluiceHeld=(w:World)=>activeHold(w)&&w.helper!.target==='works-sluice'&&w.helper!.phase==='holding'&&w.helper!.status==='working';
export const worksPassable=(w:World)=>!!thing(w,'works-sluice')?.tags.some(t=>t==='open'||t==='broken');
export const worksCrossing=(w:World)=>attached(w,'works-exit');
export const worksPowered=(w:World)=>!!thing(w,'works-pump')&&!thing(w,'works-pump')!.tags.includes('broken')&&!!thing(w,'works-sluice')?.tags.includes('open');
export const liftReady=(w:World)=>worksPowered(w)||!!thing(w,'lift-winch')&&!thing(w,'lift-winch')!.tags.includes('broken');
export function deepContext(w:World){
 if(!deeperJourney(w))return undefined;
 return {chapter: w.room>=9?3:w.room<=3||w.room===5?1:2,works:{passable:worksPassable(w)||worksCrossing(w),waterDrained:worksPassable(w),crossingAnchored:worksCrossing(w),pumpRepaired:!thing(w,'works-pump')?.tags.includes('broken'),sluiceHeld:sluiceHeld(w),sluiceBraced:attached(w,'works-sluice'),powerReachesLift:worksPowered(w)},lift:{ready:liftReady(w),winchRepaired:!thing(w,'lift-winch')?.tags.includes('broken')}};
}
export function validateDeepEffect(w:World,e:Effect,p:Proposal){
 if(!deeperJourney(w))return;
 const thud=thing(w,'thud');
 if(w.room===7&&e.kind==='tag'&&e.target==='thud'&&e.tag==='bound'&&!e.enabled&&!tool(w))throw new Error('Thud’s iron clasp needs a carried metal tool or working lever. The loose pry bar can be picked up first.');
 if(w.room===7&&e.kind==='tag'&&e.target==='thud'&&e.tag==='friendly'&&e.enabled){
  const offered=w.things.some(t=>t.place==='thud'&&t.tags.includes('edible'));
  if(!thud||thud.tags.includes('bound')&&!offered)throw new Error('Thud needs a real reason to trust you: release his clasp or bring him food. A friendly line alone is not enough.');
  if(w.combat?.engaged.includes('thud')&&!w.combat.surrendered.includes('thud'))throw new Error('Thud is fighting. Break off the fight before asking for trust.');
 }
 if(w.room===7&&e.kind==='move'&&e.target==='pens-harness'&&['player','milo'].includes(e.place)&&!thud?.tags.includes('friendly')&&!w.combat?.surrendered.includes('thud')&&p.risk!=='bold')throw new Error('Thud does not offer his harness yet. Gain his trust, negotiate a handover, or risk taking it against his will.');
 if(e.kind==='tag'&&e.tag==='open'&&e.enabled&&e.target==='works-exit'&&!worksPassable(w)&&!worksCrossing(w))throw new Error('Floodwater blocks the works exit. Redirect the sluice, secure a safety line, or take the pens route.');
 if(e.kind==='tag'&&e.tag==='open'&&e.enabled&&e.target==='lift-exit'&&!liftReady(w))throw new Error('The old lift cannot rise until it has water power or a repaired manual winch.');
 if(e.kind==='tag'&&e.tag==='open'&&['works-pump','lift-winch'].includes(e.target))throw new Error('Operate the route or repair the machine; opening a machine does not make it work.');
 if(e.kind==='tag'&&e.tag==='broken'&&e.enabled&&e.target==='works-exit')throw new Error('Breaking this doorway does not make flooded steps safe. Redirect the water or secure a line.');
 if(e.kind==='tag'&&e.target==='works-sluice'&&e.tag==='open'&&e.enabled&&thing(w,'works-sluice')?.tags.includes('broken'))throw new Error('The damaged sluice already drains the passage. It cannot be turned for lift power.');
 if(e.kind==='repair'&&['works-pump','lift-winch'].includes(e.target)&&p.risk==='bold')throw new Error('Use a real part and a controlled repair, not a hazardous guess.');
}
export function afterDeepEffect(before:World,after:World,e:Effect,changes:string[]){
 if(deeperJourney(after)&&e.kind==='detach'){
  const old=before.attachments.find(a=>a.material===e.target&&['works-pump','lift-winch'].includes(a.target));
  if(old){
   const machine=thing(after,old.target)!;
   if(!machine.tags.includes('broken'))machine.tags.push('broken');
   machine.name=old.target==='works-pump'?'Broken water pump':'Broken lift winch';
   changes.push(`${machine.name} stops working when its fitted part is removed.`);
  }
 }
 if(!deeperJourney(after)||before.room!==7||e.kind!=='move'||e.target!=='pens-harness'||!['player','milo'].includes(e.place))return;
 const thud=thing(after,'thud');
 if(thud&&!thud.tags.includes('friendly')&&!after.combat?.surrendered.includes('thud')){
  after.combat??={health:{},engaged:[],disarmed:[],surrendered:[],openingTurn:null};
  if(!after.combat.engaged.includes('thud'))after.combat.engaged.push('thud');
  changes.push('Thud sees you take his harness. He resists; the harness is physically yours, but this is no agreement or gift.');
 }
}
export function afterDeepFailure(w:World,p:Proposal,changes:string[]){
 if(!deeperJourney(w)||w.room!==7||!p.effects.some(e=>e.kind==='move'&&e.target==='pens-harness'&&['player','milo'].includes(e.place)))return;
 const thud=thing(w,'thud');
 if(!thud||thud.tags.includes('friendly')||w.combat?.surrendered.includes('thud'))return;
 w.combat??={health:{},engaged:[],disarmed:[],surrendered:[],openingTurn:null};
 if(!w.combat.engaged.includes('thud'))w.combat.engaged.push('thud');
 changes.push(thud.tags.includes('bound')?'Thud catches you reaching for his harness. The clasp holds him, but he will resist if freed.':'Thud catches you reaching for his harness and moves to stop you.');
}
/** Returns true only for a fully modelled physical effect; generic engine rules handle everything else. */
export function applyDeepEffect(w:World,e:Effect,p:Proposal,changes:string[]):boolean {
 if(!deeperJourney(w))return false;
 if(e.kind==='repair'&&['works-pump','lift-winch'].includes(e.target)){
  const target=local(w,e.target),material=e.materials.length===1?local(w,e.materials[0]):null;
  if(!target?.tags.includes('broken'))throw new Error('That machine is already functional.');
  if(!material||!available(w,material))throw new Error('Choose one intact loose repair part you can reach.');
  if(e.target==='works-pump'&&(!material.tags.includes('wooden')||!tool(w)))throw new Error('The pump needs one sturdy wooden part and a carried metal tool or working lever.');
  if(e.target==='lift-winch'&&!material.tags.includes('flexible')&&!(material.tags.includes('metal')&&tool(w)))throw new Error('The winch needs a strong flexible harness, or metal salvage fitted with a carried tool.');
  target.tags=target.tags.filter(t=>t!=='broken');
  target.name=e.target==='works-pump'?'Working water pump':'Working lift winch';
  material.place=target.place;material.room=target.room;
  w.attachments.push({material:material.id,target:target.id,mode:'brace'});
  changes.push(`${material.name} is fitted to ${target.name}. It stays here and cannot be used somewhere else.`);
  changes.push(e.target==='works-pump'?(thing(w,'works-sluice')?.tags.includes('open')?'Water power now reaches the old lift.':'The pump works. Redirecting the sluice will send power to the old lift.'):'The manual winch can raise the lift without water power.');
  return true;
 }
 if(w.room===WORKS_ROOM&&e.kind==='brace'&&e.target==='works-sluice'){
  const sluice=local(w,'works-sluice'),material=e.materials.length===1?local(w,e.materials[0]):null;
  const tied=!!material&&tyingMaterial(w,material);
  if(!sluice?.tags.includes('open')||!material||!available(w,material)||!(tied||material.tags.some(t=>t==='wooden'||t==='barrier')))throw new Error('Turn the sluice first, then hold it with one loose wooden support, barrier or flexible line.');
  if((tied||tiedOpenMaterial(w,sluice.id))&&attached(w,sluice.id))throw new Error('The sluice already has a support. Remove it before fitting another.');
  if(tied&&sluice.tags.includes('burning'))throw new Error('Extinguish the sluice before tying a line to it.');
  material.place=sluice.place;material.room=sluice.room;w.attachments.push({material:material.id,target:sluice.id,mode:'brace'});
  changes.push(tied ? `${material.name} ties the sluice wheel in place. The passage stays drained after you leave; the line stays fastened here.` : `${material.name} holds the sluice against the water. The passage stays shallow after you leave.`);
  if(worksPowered(w))changes.push('The repaired pump now powers the old lift.');
  return true;
 }
 if(w.room===WORKS_ROOM&&e.kind==='climb'&&e.target==='works-exit'){
  const route=local(w,'works-exit'),material=e.materials.length===1?local(w,e.materials[0]):null;
  if(!route||!material||!available(w,material)||!material.tags.includes('flexible')||p.risk!=='bold')throw new Error('Crossing the flooded works needs one loose flexible safety line and a bold attempt.');
  material.place=route.place;material.room=route.room;w.attachments.push({material:material.id,target:route.id,mode:'brace'});
  if(!route.tags.includes('open'))route.tags.push('open');
  changes.push(`${material.name} secures a crossing above the flood. It stays anchored here; the lift still needs its own power or repair.`);
  return true;
 }
 return false;
}
export function maintainDeepState(before:World,after:World,changes:string[]){
 if(!deeperJourney(after))return;
 const sluice=thing(after,'works-sluice');
 if(sluice?.tags.includes('open')&&after.turn>(sluice.operatedAt??-1)&&!attached(after,'works-sluice')&&!sluiceHeld(after)){
  sluice.tags=sluice.tags.filter(t=>t!=='open');
  changes.push('The unwedged sluice springs back. Water rises across the works and lift power stops.');
 }
 if(before.room===WORKS_ROOM&&after.room===LIFT_ROOM&&worksPowered(after))changes.push('The braced waterworks send power to the old lift.');
}
