import test from 'node:test';
import assert from 'node:assert/strict';
import {checkProposal,restoreSave,resolve,travelProposal,initialWorld,type World} from '../app/living-dungeon/journey/engine';
import {worksPowered,worksPassable,liftReady} from '../app/living-dungeon/journey/deep-rules';
import {chapterDescription} from '../app/living-dungeon/journey/chapter-description';
import {tiedOpenMaterial,tiedOpenSupports} from '../app/living-dungeon/journey/tied-support';
import {roomTurn} from '../app/living-dungeon/journey/room-events';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {openGateSave,worksLineSave,tie,untie} from './fixtures/tied-support';
import {expandedStep} from './fixtures/expanded-journey';
import {effect as e,proposal as p,open,wait} from './fixtures/journey';
const item=(w:World,id:string)=>w.things.find(t=>t.id===id)!;

test('tie an open gate, leave it unattended, then reuse that same line as a remote bell cord',()=>{
 const source=openGateSave();let save=source;const original=JSON.stringify(source),before=restoreSave(save)!;
 const result=resolve(before,tie('door'),0);
 assert.equal(result.success,true);assert.equal(result.world.turn,before.turn+1);
 assert.ok(roomTurn(before,tie('door'),result).beats.some(b=>b.target==='door'&&b.text.includes(item(before,'rope').name)));
 save=expandedStep(save,tie('door'));save=expandedStep(save,wait);
 let w=restoreSave(save)!;assert.ok(item(w,'door').tags.includes('open'));assert.equal(tiedOpenMaterial(w,'door')?.id,'rope');
 assert.equal(item(w,'rope').room,0);assert.equal(item(w,'rope').place,'gate');
 assert.equal(checkProposal(w,p([e({kind:'tag',target:'door',tag:'open',enabled:false})])).ok,false);
 assert.equal(checkProposal(w,p([e({kind:'connect',target:'bell',materials:['rope']})])).ok,false);
 save=expandedStep(save,untie());w=restoreSave(save)!;
 assert.equal(item(w,'door').tags.includes('open'),false);assert.equal(item(w,'rope').place,'player');
 assert.equal(tiedOpenSupports(w).length,0);
 save=expandedStep(save,p([e({kind:'connect',target:'bell',materials:['rope']})]));
 w=restoreSave(save)!;assert.ok(w.living!.links.some(a=>a.material==='rope'&&a.target==='bell'));
 assert.equal(w.things.filter(t=>t.id==='rope').length,1);
 assert.deepEqual(restoreSave(compactSave(save)),w);assert.equal(JSON.stringify(source),original);
});

test('tying the sluice preserves spare wood and powers the lift; untie and use the same line for a flooded crossing',()=>{
 let save=worksLineSave();const original=JSON.stringify(save.origin);
 save=expandedStep(save,tie('works-sluice','spare-cord'));let w=restoreSave(save)!;
 assert.equal(item(w,'works-spar').place,'table');assert.ok(worksPowered(w));
 assert.match(chapterDescription(w,item(w,'works-sluice'))!,/tied in place/);
 assert.equal(checkProposal(w,tie('works-sluice','works-spar')).ok,false);
 save=expandedStep(save,open('works-exit'));save=expandedStep(save,travelProposal(restoreSave(save)!,8));w=restoreSave(save)!;
 assert.ok(liftReady(w));assert.equal(item(w,'spare-cord').room,6);
 assert.equal(checkProposal(w,untie('spare-cord')).ok,false,'cannot untie from a distant room');
 save=expandedStep(save,travelProposal(w,6));save=expandedStep(save,untie('spare-cord'));w=restoreSave(save)!;
 assert.equal(worksPowered(w),false);assert.equal(worksPassable(w),false);assert.equal(liftReady(w),false);
 assert.equal(item(w,'spare-cord').place,'player');
 save=expandedStep(save,p([e({kind:'climb',target:'works-exit',materials:['spare-cord']})],{risk:'bold'}));
 assert.equal(tiedOpenMaterial(restoreSave(save)!,'works-exit'),undefined,'a safety crossing is not a tied-open door');
 save=expandedStep(save,travelProposal(restoreSave(save)!,8));w=restoreSave(save)!;
 assert.equal(worksPowered(w),false);assert.equal(liftReady(w),false);assert.equal(w.room,8);
 save=expandedStep(save,p([e({kind:'repair',target:'lift-winch',materials:['lift-salvage']})]));
 save=expandedStep(save,open('lift-exit'));save=expandedStep(save,travelProposal(restoreSave(save)!,4));
 assert.ok(restoreSave(save)!.won);assert.equal(JSON.stringify(save.origin),original);
 assert.deepEqual(restoreSave(compactSave(save)),restoreSave(save));
});

test('damaged, occupied, absent and unsuitable lines cannot become imaginary supports',()=>{
 const base=restoreSave(openGateSave())!;
 for(const mutate of [
  (w:World)=>item(w,'door').tags.splice(0,99,'wooden'),
  (w:World)=>item(w,'rope').tags.push('broken'),
  (w:World)=>item(w,'rope').tags.push('burning'),
  (w:World)=>{item(w,'rope').room=1;},
  (w:World)=>{item(w,'rope').place='gary';},
  (w:World)=>{w.living!.links.push({material:'rope',target:'bell',kind:'tether'});},
  (w:World)=>item(w,'door').tags.push('burning'),
 ]){const w=structuredClone(base);mutate(w);assert.equal(checkProposal(w,tie('door')).ok,false);}
 assert.equal(checkProposal(base,tie('door','cheese')).ok,false);
 const old=initialWorld('tie-old-rules');item(old,'door').tags.push('open');
 assert.equal(checkProposal(old,tie('door')).ok,false,'legacy rules are unchanged');
});

test('burning or breaking a tied line ends its support without restoring the line',()=>{
 let base=restoreSave(openGateSave())!;
 base=resolve(base,p([e({kind:'craft',name:'Cloth-wrapped cord',materials:['rope','cloth'],traits:['flexible','cloth','portable'],text:'A flexible cord wrapped in dry cloth.',place:'player'})]),0).world;
 const cord=base.things.find(t=>t.name==='Cloth-wrapped cord')!;
 base=resolve(base,open('door'),0).world;
 const tied=resolve(base,tie('door',cord.id),0).world;
 const burned=resolve(tied,p([e({kind:'tag',target:cord.id,tag:'burning',enabled:true})]),0).world;
 assert.equal(tiedOpenMaterial(burned,'door'),undefined);assert.equal(item(burned,'door').tags.includes('open'),false);
 assert.ok(item(burned,cord.id).tags.includes('burning'));
 const w=restoreSave(expandedStep(worksLineSave(),tie('works-sluice','spare-cord')))!;
 const broken=resolve(w,p([e({kind:'tag',target:'spare-cord',tag:'broken',enabled:true})]),0).world;
 assert.equal(worksPowered(broken),false);assert.equal(worksPassable(broken),false);
 assert.ok(item(broken,'spare-cord').tags.includes('broken'));assert.equal(broken.things.filter(t=>t.id==='spare-cord').length,1);
});
