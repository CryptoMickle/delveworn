import { isForging } from "./construction";
import type {Effect,Proposal,Thing,World} from './engine';
import {heartJourney,FOUNDRY_ROOM,OFFICE_ROOM,HEART_ROOM} from './heart-rooms';
import {worksPowered} from './deep-rules';
import {looseMaterial} from './world-rules';
import type {FunctionKind} from './living-world';

const thing=(w:World,id:string)=>w.things.find(t=>t.id===id);
const local=(w:World,id:string)=>w.things.find(t=>t.id===id&&(t.room===w.room||t.room==='party'));
const intact=(t:Thing)=>!t.tags.some(tag=>tag==='broken'||tag==='burning');
const carried=(w:World,t:Thing)=>t.room==='party'&&['player','milo'].includes(t.place)&&intact(t)&&looseMaterial(w,t);
const tool=(w:World,excluded:string[]=[])=>w.things.some(t=>!excluded.includes(t.id)&&carried(w,t)&&(t.tags.includes('metal')&&t.tags.includes('tool')||w.living?.functions[t.id]?.includes('lever')));
export const foundryCooled=(w:World)=>worksPowered(w)||!!thing(w,'foundry-basin')?.tags.includes('wet');
export const forgeReady=(w:World)=>!!thing(w,'foundry-forge')&&!thing(w,'foundry-forge')!.tags.includes('broken')&&foundryCooled(w);
export const sealAuthority=(w:World)=>{
 const seal=thing(w,'control-seal');
 return !!seal&&intact(seal)&&(carried(w,seal)||w.attachments.some(a=>a.material===seal.id&&a.target==='office-register'&&a.mode==='brace')&&!!thing(w,'office-register')&&!thing(w,'office-register')!.tags.includes('broken'));
};
export const heatGuard=(w:World)=>w.things.some(t=>carried(w,t)&&w.living?.functions[t.id]?.includes('heat-guard'));
export const heavyPry=(w:World)=>w.things.some(t=>carried(w,t)&&w.living?.functions[t.id]?.includes('heavy-pry'));
export const heartStopped=(w:World)=>!!thing(w,'heart-governor')&&!thing(w,'heart-governor')!.tags.includes('open');
export const escapeRoutesOpen=(w:World)=>!!thing(w,'heart-manifold')?.tags.includes('open');
export function heartContext(w:World){
 if(!heartJourney(w))return undefined;
 return {chapter:w.room>=9?3:w.room>=6?2:1,foundry:{cooled:foundryCooled(w),ready:forgeReady(w)},controls:{authority:sealAuthority(w),heatGuardCarried:heatGuard(w),heavyPryCarried:heavyPry(w),waterCooling:worksPowered(w)},heart:{escapeRoutesOpen:escapeRoutesOpen(w),machineryStopped:heartStopped(w),permanentDamage:!!thing(w,'heart-governor')?.tags.includes('broken')},overseerKnowledge:'Local events and directly delivered words or objects only. Reports sent to Echo have no delivery path to this office.'};
}
const ability=(e:Effect):FunctionKind|undefined=>e.kind==='forge-guard'?'heat-guard':e.kind==='forge-pry'?'heavy-pry':e.kind==='craft'?(e.name.trim().toLowerCase()==='heat guard'?'heat-guard':e.name.trim().toLowerCase()==='heavy pry bar'?'heavy-pry':undefined):undefined;
export function validateHeartEffect(w:World,e:Effect,p:Proposal){
 if(isForging(e)&&(!heartJourney(w)||e.target!=='foundry-forge'))throw new Error('Shape forged equipment at the actual Foundry forge. Its name alone gives it no function.');
 if(!heartJourney(w))return;
 if(ability(e)){
  if(w.room!==FOUNDRY_ROOM||!forgeReady(w)||!tool(w,isForging(e)?e.materials:[]))throw new Error('Shape this equipment at the repaired, cooled forge with a carried metal tool. Other ordinary constructions still work elsewhere.');
  const inputs=e.materials.map(id=>local(w,id));
  if(inputs.some(t=>!t||!intact(t)||t.kind!=='object'||!t.tags.includes('portable')||!looseMaterial(w,t)))throw new Error('Use actual intact loose materials, not an occupied part or borrowed tool as an invented component.');
  const guard=ability(e)==='heat-guard';
  if(guard?(inputs.length!==2||!inputs.some(t=>t!.tags.includes('metal'))||!inputs.some(t=>t!.tags.includes('cloth'))):(inputs.length!==1||!inputs[0]!.tags.includes('metal')))throw new Error(guard?'A heat guard needs one metal component and one insulating cloth.':'A heavy pry bar needs one real metal blank.');
  if(!e.traits.includes('portable')||!e.traits.includes('tool'))throw new Error('For this forged equipment, craft traits must include portable and tool. Put the result at player to carry it; the hammer is a tool, not a consumed material.');
 }
 if(e.kind==='tag'&&['foundry-forge','office-register','heart-manifold','heart-governor'].includes(e.target)){
  if(e.target==='foundry-forge'&&e.tag==='open')throw new Error('Repair the cracked forge and cool its fittings; opening it does not make it work.');
  if(e.target==='office-register'&&e.tag==='open')throw new Error('Fit the real control seal into the wired register. Opening a register alone grants no authority.');
  if(e.target==='heart-manifold'&&e.tag==='open'&&!(sealAuthority(w)||heatGuard(w)||worksPowered(w)))throw new Error('The escape manifold is too hot to handle. Use a carried heat guard, real seal authority, or water cooling from the working works.');
  if(e.target==='heart-manifold'&&e.tag==='broken')throw new Error('Breaking the hot manifold would not safely release escape routes. Operate it with protection, cooling or authority.');
  if(e.target==='heart-governor'){
   if(e.tag==='open'&&thing(w,e.target)?.tags.includes('broken'))throw new Error('The broken governor cannot run again. Its damage is permanent.');
   if(e.tag==='open'&&!sealAuthority(w)&&!heatGuard(w))throw new Error('The governor needs actual seal authority or a carried heat guard to operate its manual latch. A cooled room alone grants no control.');
   if(e.tag==='broken'&&(!e.enabled||!heavyPry(w)||p.risk!=='bold'))throw new Error('Permanent shutdown needs a carried heavy pry bar and a bold attempt. Ordinary tools cannot break the heavy governor.');
  }
 }
}
export function applyHeartEffect(w:World,e:Effect,p:Proposal,changes:string[]):boolean{
 if(!heartJourney(w))return false;
 if(e.kind==='repair'&&e.target==='foundry-forge'){
  const forge=local(w,e.target),part=e.materials.length===1?local(w,e.materials[0]):null;
  if(!forge?.tags.includes('broken')||!part?.tags.includes('metal')||!part.tags.includes('portable')||!intact(part)||!looseMaterial(w,part)||!tool(w)||!foundryCooled(w))throw new Error('Cool the forge, then repair it with one loose metal patch and a carried metal tool. The patch stays fitted; the tool is not consumed.');
  if(p.risk==='bold')throw new Error('Use a controlled repair with actual cooled fittings.');
  forge.tags=forge.tags.filter(t=>t!=='broken');forge.name='Working forge';part.place=forge.place;part.room=forge.room;
  w.attachments.push({material:part.id,target:forge.id,mode:'brace'});
  changes.push(`${part.name} patches the forge. It remains fitted here; your tool remains available. The cooled forge can now shape a heat guard or a heavy pry bar.`);return true;
 }
 if(e.kind==='brace'&&e.target==='office-register'){
  const register=local(w,e.target),seal=e.materials.length===1?local(w,e.materials[0]):null;
  if(!register||!intact(register)||seal?.id!=='control-seal'||!carried(w,seal)||w.attachments.some(a=>a.target===register.id))throw new Error('Fit the one intact control seal you or Milo carry into an intact, empty register.');
  seal.place=register.place;seal.room=w.room;w.attachments.push({material:seal.id,target:register.id,mode:'brace'});
  changes.push('The actual seal is fitted to the wired register. Its order authorises the Heart’s controls. The seal stays in the office; no Witness report has been transmitted.');return true;
 }
 if(w.room===HEART_ROOM&&e.kind==='tag'&&['heart-manifold','heart-governor'].includes(e.target)&&['open','broken'].includes(e.tag)){
  const control=local(w,e.target)!;
  if(e.enabled&&!control.tags.includes(e.tag))control.tags.push(e.tag);
  if(!e.enabled)control.tags=control.tags.filter(t=>t!==e.tag);
  if(e.target==='heart-governor'&&e.tag==='broken')control.tags=control.tags.filter(t=>t!=='open');
  changes.push(e.target==='heart-manifold'?(e.enabled?'The escape manifold turns. Emergency routes throughout the dungeon open; this does not free a still-bound person by magic.':'The emergency escape routes close again.'):(e.tag==='broken'?'The heavy pry bar breaks the governor. The machinery stops permanently.':e.enabled?'The governor opens. The machinery runs again.':'The governor closes. The machinery stops; it can be restarted while its controls remain intact.'));return true;
 }
 return false;
}
export function afterHeartEffect(before:World,after:World,e:Effect,changes:string[]){
 if(!heartJourney(after))return;
 if(ability(e)){
  const made=after.things.find(t=>!before.things.some(b=>b.id===t.id));
  if(made){
   const forged=ability(e)!;
   after.living!.functions[made.id]=[forged];
   const generic=changes.findIndex(line=>line.startsWith(`${made.name} can `));if(generic>=0)changes.splice(generic,1);
   changes.push(isForging(e)?`${made.name} can ${forged==='heat-guard'?'protect your hands at the Heart’s hot controls':'break the Heart’s heavy governor in a bold attempt'}. Carry it to use it.`:forged==='heat-guard'?'This fitted heat guard protects your hands at the Heart’s hot controls. Carry it to use it.':'This forged pry bar can break the Heart’s heavy governor in a bold attempt. Carry it to use it.');
  }
 }
 if(e.kind==='detach'&&before.attachments.some(a=>a.material===e.target&&a.target==='foundry-forge')){
  const forge=thing(after,'foundry-forge')!;if(!forge.tags.includes('broken'))forge.tags.push('broken');forge.name='Cracked forge';changes.push('Removing its patch leaves the forge cracked again. Any already made equipment still exists.');
 }
 if(e.kind==='tag'&&e.target==='foundry-forge'&&e.tag==='broken'&&e.enabled){const basin=thing(after,'foundry-basin')!;basin.tags=basin.tags.filter(t=>t!=='wet');changes.push('The damaged fittings lose the stored cooling. Running waterworks can still supply cooling.');}
 if(e.kind==='move'&&e.target==='control-seal'&&['player','milo'].includes(e.place)&&before.things.find(t=>t.id==='control-seal')?.place==='overseer'&&!thing(after,'overseer')?.tags.includes('friendly')&&!after.combat?.surrendered.includes('overseer'))resist(after,changes);
}
function resist(w:World,changes:string[]){
 w.combat??={health:{},engaged:[],disarmed:[],surrendered:[],openingTurn:null};
 if(!w.combat.engaged.includes('overseer'))w.combat.engaged.push('overseer');
 changes.push('The Overseer sees the attempt on his seal and resists. Taking it is not a gift or permission.');
}
export function afterHeartFailure(w:World,p:Proposal,changes:string[]){
 if(heartJourney(w)&&w.room===OFFICE_ROOM&&p.effects.some(e=>e.kind==='move'&&e.target==='control-seal'&&['player','milo'].includes(e.place))&&!thing(w,'overseer')?.tags.includes('friendly')&&!w.combat?.surrendered.includes('overseer'))resist(w,changes);
}
export const HEART_INSTRUCTIONS = `
This scenario continues beyond the Old Lift: routes lead to room 9 Broken Foundry or room 10 Overseer's Office, independently leading to room 11 Dungeon Heart. Destination 4 still means the surface. The lift must be actually ready, not just described as repaired. The two new branches are alternatives; never require both. world.connections.routes and world.heartRules are authoritative.
Foundry: repaired pump plus open sluice in the works provides cooling. Alternatively pour(target:foundry-basin,materials:[actual water flask id]) spends one measure and leaves the basin wet. repair(foundry-forge,materials:[one loose metal patch]) requires cooling and a carried intact metal tool. The patch stays attached and the tool is NOT consumed. Take local foundry-tongs as a tool if needed. At the working cooled forge, use forge-guard(target:foundry-forge) to shape hand protection from one metal component and one cloth; use forge-pry(target:foundry-forge) to shape a heavy levering tool from one metal blank. Keep the player's own requested name and physical design in name/text (for example Ember mitt or Crooked crow). Function comes from the checked forging action and real materials, never a password-like object name. Do not rename their invention to a canonical recipe. Choose the forging action only when its function matches the player's intent; a metal ornament remains an ordinary craft, not protective equipment. Set actual traits, not just the description: Heat guard traits:[metal,cloth,portable,tool], Heavy pry bar traits:[metal,portable,tool]. forge-guard and forge-pry count as constructions for $craft:1 references in later steps. Ordinary craft target remains empty. place:player carries the result. materials contains ONLY the actual consumed components; do not add the hammer or tongs, which are working tools and remain intact. These actual constructions gain a checked function. Other constructions still follow ordinary material rules. A clever name elsewhere does not grant heat protection. Do not consume borrowed equipment as a component when it is only needed as a tool.
Office: The Overseer initially owns control-seal. Current item ownership and location override this starting situation; gifts and transfers persist. A successful gift/trade agreement changes ownership and hands it over; a negotiated handover agreement gives physical custody while he keeps ownership, without granting friendship or gate permission. Direct taking without trust is bold theft, and detected attempts cause resistance. Speech alone does neither. Persuasion, distraction, restraint, combat or retreat use existing rules. The seal works when carried, or fit it to office-register with brace(materials:[control-seal]); this actually sends an order through the wired register and leaves the seal occupied in the office. Detaching it revokes that registered authority. The Overseer does not know reports delivered to Echo: there is no delivery route to him. He knows local observations and actual words/items delivered here.
Heart: the route home starts open and needs no combat or compulsory mechanism. tag(heart-manifold,open,true) opens emergency escape routes, requiring carried Heat guard OR actual seal authority OR cooling from the working waterworks. This does not release restraints or teleport captives. tag(heart-governor,open,false) stops machinery reversibly with carried Heat guard OR real seal authority; open,true restarts it if intact. tag(heart-governor,broken,true) permanently shuts it down and requires a carried forged Heavy pry bar and bold risk. Water cooling alone is insufficient to operate the governor. Opening the manifold adds actual surface routes from Flooded Works, Beast Pens, Foundry and Office. Closing it removes those routes again. Opening routes and stopping machinery are independent choices, both physically visible and preserved on return/reload. Leaving without changing either is valid. Never narrate a dungeon-wide rescue or machinery shutdown from dialogue alone.
`;
