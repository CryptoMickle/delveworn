import test from 'node:test';
import assert from 'node:assert/strict';
import {checkProposal,departureProposal,resolve,restoreSave,echoKnowledge,type Save,type Proposal} from '../app/living-dungeon/journey/engine';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {newCampaignSave} from '../app/living-dungeon/journey/side-trip';
import {combatProposal,opponents,journeyLost} from '../app/living-dungeon/journey/combat';
import {companyProposal} from '../app/living-dungeon/journey/milo-company';
import {waitHereProposal} from '../app/living-dungeon/journey/milo-wait';
import {itemOwner} from '../app/living-dungeon/journey/item-agreements';
import {travelFeedback} from '../app/living-dungeon/journey/travel-feedback';
import {travelSelection} from '../app/living-dungeon/journey/travel-selection';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {campaignSceneSave} from './fixtures/campaign';
import {effect as e,proposal as p,loan,wait} from './fixtures/journey';

const move=(target:string,place:'player'|'milo'|'gary'|'kevin'|'table')=>p([e({kind:'move',target,place})]);
const friendly=(target:string,enabled=true)=>p([e({kind:'tag',target,tag:'friendly',enabled})],{risk:'uncertain'});
const gift=(person:string,item:string)=>p([e({kind:'agreement',target:person,name:'gift',materials:[item]})],{risk:'uncertain'});
const toll=(person:string,item:string,door:string)=>p([e({kind:'agreement',target:person,name:'gate-toll',materials:[item,door]})],{risk:'uncertain'});
const service=(person:string,door:string)=>p([e({kind:'operate',target:door,name:person,tag:'open',enabled:true})],{risk:'uncertain'});
const rearm=(target:string,risk:Proposal['risk']='safe')=>p([e({kind:'rearm',target})],{risk});
const promise=(person:string,condition:string,item?:string)=>p([e({kind:'promise',target:person,name:condition,materials:item?[item]:[]})],{risk:'uncertain'});

/** Actual checked engine play and staged journals only. Draws are controlled;
 * no provider, browser store, real user save or invented World state is used. */
function play(seed:Save){
 let save=structuredClone(seed),current=restoreSave(save)!;assert.ok(current);
 const thing=(id:string)=>current.things.find(t=>t.id===id)!;
 const step=(action:Proposal,draw=0,expected=true)=>{
  const before=current,raw=JSON.stringify(before),checked=checkProposal(before,action);
  assert.ok(checked.ok,action.understanding+': '+checked.reason);
  assert.equal(JSON.stringify(before),raw,'Preflight cannot change actual play.');
  const result=resolve(before,action,draw);
  assert.equal(result.success,expected,JSON.stringify({room:before.room,turn:before.turn,action,changes:result.changes}));
  const scene=stageRoomTurn(before,action,result).positions;
  save={...save,entries:[...save.entries,{proposal:action,roll:draw,scene}]};
  current={...result.world,actors:structuredClone(scene)};
  assert.equal(journeyLost(current),false,'This story must remain alive while testing an escape.');
  return result;
 };
 const blocked=(action:Proposal,pattern?:RegExp)=>{
  const raw=JSON.stringify(save),world=JSON.stringify(current),check=checkProposal(current,action);
  assert.equal(check.ok,false,'The proposal needs a real obstacle.');if(pattern)assert.match(check.reason,pattern);
  assert.equal(JSON.stringify(save),raw);assert.equal(JSON.stringify(current),world);
  return check.reason;
 };
 const replay=()=>{
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),current);
  assert.deepEqual(restoreSave(compactSave(save)),current);
  assert.deepEqual(readJourney(save)!.world,current);
 };
 return {step,blocked,replay,thing,world:()=>current,go:(room:number)=>step(departureProposal(current,room)),save:()=>structuredClone(save)};
}
function hammerLoan(){
 const run=play(campaignSceneSave('stores'));
 run.step(p([...promise('kevin','return-item','hammer').effects,...move('hammer','player').effects],{risk:'uncertain'}));
 run.step(p([e({kind:'fit-repair',target:'stores-door',materials:['stores-boards','hammer']})]));
 return run;
}


test('a late Gary key return after visiting Stores cannot erase the broken departure promise or block a new actual gate service',()=>{
 const run=play(newCampaignSave());run.step(loan);
 run.step(p([e({kind:'unshackle',target:'milo',materials:['key']})]));
 run.step(p([e({kind:'tag',target:'door',tag:'open',enabled:true})]));run.go(1);
 const broken=structuredClone(run.world().agreements.find(a=>a.condition==='return-key')!);
 assert.equal(broken.status,'broken');assert.equal(run.world().garyPermission,false);
 run.go(0);run.step(move('key','gary'));
 assert.deepEqual(run.world().agreements.find(a=>a.condition==='return-key'),broken);
 run.step(service('gary','door'));run.go(1);run.replay();
});

test('a real gift releases Gary’s active key loan before repeated handovers and room changes, without inventing a new return debt',()=>{
 const run=play(newCampaignSave());run.step(loan);run.step(gift('gary','key'));
 assert.equal(run.world().agreements.find(a=>a.condition==='return-key')!.status,'released');
 run.step(p([e({kind:'unshackle',target:'milo',materials:['key']})]));
 run.step(move('key','milo'));run.step(p([e({kind:'tag',target:'door',tag:'open',enabled:true})]));run.go(1);
 assert.equal(itemOwner(run.world(),'key'),'player');run.go(0);run.step(move('key','gary'));run.step(move('key','player'));
 assert.equal(run.world().agreements.find(a=>a.condition==='return-key')!.status,'released');
 assert.equal(itemOwner(run.world(),'key'),'player');run.go(1);run.replay();
});

test('Kevin’s borrowed hammer can travel to the Archive, return intact and be reborrowed without creating duplicate loans',()=>{
 const run=hammerLoan(),debt=run.world().living!.debts.find(d=>d.item==='hammer')!;
 run.go(2);assert.equal(itemOwner(run.world(),'hammer'),'kevin');assert.equal(debt.status,'active');
 run.blocked(move('hammer','kevin'),/room|here/i);run.go(1);run.step(move('hammer','kevin'));
 assert.equal(run.world().living!.debts.find(d=>d.id===debt.id)!.status,'kept');
 run.step(move('hammer','player'));assert.equal(run.world().living!.debts.find(d=>d.id===debt.id)!.status,'active');
 assert.equal(run.world().living!.debts.filter(d=>d.item==='hammer').length,1);
 run.go(2);run.go(1);run.step(move('hammer','kevin'));run.replay();
});

test('a waiting Milo retains Kevin’s hammer in Stores while the player leaves alone, and the real return is possible after reunion',()=>{
 const run=hammerLoan();run.step(move('hammer','milo'));run.step(waitHereProposal());
 const waiting=structuredClone(run.world().miloWaiting);run.go(2);
 assert.equal(run.thing('hammer').room,1);assert.equal(run.thing('hammer').place,'milo');
 run.blocked(move('hammer','kevin'),/room|here/i);run.blocked(companyProposal('follow'),/room|here|Milo/i);
 run.go(1);assert.deepEqual(run.world().miloWaiting,waiting);run.step(companyProposal('follow'));
 run.step(move('hammer','kevin'));assert.equal(run.world().living!.debts.find(d=>d.item==='hammer')!.status,'kept');
 assert.equal(run.thing('hammer').room,1);assert.equal(run.thing('hammer').place,'kevin');run.go(2);run.replay();
});

test('releasing a hammer return promise does not make borrowed property usable as the Witness’s toll, but a real later gift does',()=>{
 const run=hammerLoan();run.go(2);run.blocked(toll('witness','hammer','archive-door'),/own|promis/i);run.go(1);
 const debt=run.world().living!.debts.find(d=>d.item==='hammer')!;
 run.step(p([e({kind:'agreement',target:'kevin',name:'release',text:debt.id})],{risk:'uncertain'}));
 run.go(2);run.blocked(toll('witness','hammer','archive-door'),/own/i);
 assert.equal(itemOwner(run.world(),'hammer'),'kevin');run.go(1);run.step(gift('kevin','hammer'));run.go(2);
 run.step(toll('witness','hammer','archive-door'));run.go(3);
 assert.equal(run.thing('hammer').room,2);assert.equal(run.thing('hammer').place,'witness');
 assert.equal(itemOwner(run.world(),'hammer'),'witness');assert.equal(run.world().living!.debts.find(d=>d.id===debt.id)!.status,'released');run.replay();
});

test('a refused gift in a compound departure preserves the completed hammer pickup; changing the plan can return it before leaving',()=>{
 const run=hammerLoan();run.step(move('hammer','kevin'));
 const before=run.world(),plan=p([...move('hammer','player').effects,...gift('kevin','hammer').effects,...departureProposal(before,2).effects],{risk:'uncertain',understanding:'Take the returned hammer, ask to keep it, then enter the Archive.'});
 const result=run.step(plan,99,false);
 assert.equal(run.world().room,1);assert.equal(run.thing('hammer').place,'player');assert.equal(itemOwner(run.world(),'hammer'),'kevin');
 assert.equal(result.segments?.[0].result.success,true);assert.equal(result.segments?.[1].result.success,false);
 assert.equal(result.segments?.length,2);assert.equal(run.world().living!.debts.find(d=>d.item==='hammer')!.status,'active');
 run.step(move('hammer','kevin'));run.go(2);assert.equal(run.thing('hammer').room,1);run.replay();
});

test('a failed attack still breaks the promise to spare Gary, while retreat and a new service keep the rescued party mobile',()=>{
 const run=play(newCampaignSave());run.step(loan);run.step(promise('gary','spare'));
 run.step(p([e({kind:'unshackle',target:'milo',materials:['key']})]));run.step(move('key','gary'));
 run.step(combatProposal('strike','gary'),99,false);
 assert.equal(run.world().living!.debts.find(d=>d.person==='gary'&&d.condition==='spare')!.status,'broken');
 assert.equal(run.world().agreements.find(a=>a.condition==='return-key')!.status,'kept');
 assert.ok(opponents(run.world()).some(t=>t.id==='gary'));
 run.blocked(departureProposal(run.world(),1),/watched gate/i);
 const fighting='An enemy is fighting you. Retreat, distract, persuade or subdue them before travelling.';
 const beforeGuidance=JSON.stringify(run.world());
 assert.equal(travelFeedback(run.world(),1).blocked,fighting);
 assert.deepEqual(travelSelection(run.world(),1),{ok:false,reason:fighting});
 assert.equal(JSON.stringify(run.world()),beforeGuidance,'Displayed travel guidance cannot spend a turn or change the fight.');
 run.step(combatProposal('retreat'));
 assert.equal(opponents(run.world()).length,0);
 const remainingGate=run.blocked(departureProposal(run.world(),1),/watched gate/i);
 assert.equal(travelFeedback(run.world(),1).blocked,remainingGate);
 assert.deepEqual(travelSelection(run.world(),1),{ok:false,reason:remainingGate});
 run.step(service('gary','door'));run.go(1);run.go(0);assert.equal(run.world().living!.debts.find(d=>d.person==='gary'&&d.condition==='spare')!.status,'broken');run.replay();
});

test('Gary can be disarmed, reconciled and rearmed before guarding the real gate again without healing or changing the key history',()=>{
 const run=play(newCampaignSave());run.step(loan);run.step(p([e({kind:'unshackle',target:'milo',materials:['key']})]));run.step(move('key','gary'));
 run.step(combatProposal('disarm','gary'));run.step(friendly('gary'));
 const health=structuredClone(run.world().combat!.health),kept=structuredClone(run.world().agreements.find(a=>a.condition==='return-key'));
 run.step(rearm('gary'));assert.deepEqual(run.world().combat!.health,health);assert.deepEqual(run.world().agreements.find(a=>a.condition==='return-key'),kept);
 assert.equal(run.world().combat!.disarmed.includes('gary'),false);assert.equal(opponents(run.world()).length,0);
 run.blocked(departureProposal(run.world(),1),/bold|watch|permission/i);assert.match(travelFeedback(run.world(),1).blocked,/bold|watch|permission/i);
 run.step(service('gary','door'));run.go(1);run.go(0);assert.equal(run.thing('gary').tags.includes('friendly'),true);run.blocked(service('gary','door'),/already open/i);run.go(1);run.replay();
});

test('a failed Witness disarm while Milo waits is still witnessed, and the real report can arrive after the player retreats to Stores',()=>{
 const run=play(campaignSceneSave('archive'));run.step(waitHereProposal());run.step(combatProposal('disarm','witness'),99,false);
 const report=run.world().reports.find(r=>r.kind==='violence')!;assert.ok(report);assert.equal(report.status,'pending');assert.deepEqual(echoKnowledge(run.world()),[]);
 run.step(combatProposal('retreat'));run.go(1);assert.equal(run.world().miloWaiting!.room,2);
 for(let i=0;i<16&&run.world().reports.find(r=>r.id===report.id)!.status==='pending';i++)run.step(wait);
 assert.equal(run.world().reports.find(r=>r.id===report.id)!.status,'sent');assert.deepEqual(echoKnowledge(run.world()),['violence']);
 run.go(2);run.step(companyProposal('follow'));run.step(toll('witness','cheese','archive-door'));run.go(3);
 assert.deepEqual(echoKnowledge(run.world()),['violence']);assert.equal(run.world().miloWaiting,undefined);run.replay();
});

test('rearming a reconciled Witness preserves the stopped report and permits a real cooperative departure, without restoring old reporting',()=>{
 const run=play(campaignSceneSave('archive'));run.step(combatProposal('disarm','witness'));
 const report=run.world().reports.find(r=>r.kind==='violence')!;assert.ok(report);
 run.step(friendly('witness'));assert.equal(run.world().reports.find(r=>r.id===report.id)!.status,'stopped');
 run.step(rearm('witness'));assert.equal(run.world().combat!.disarmed.includes('witness'),false);run.go(3);run.go(2);
 run.step(friendly('witness',false));for(let i=0;i<6;i++)run.step(wait);
 assert.equal(run.world().reports.find(r=>r.id===report.id)!.status,'stopped');assert.deepEqual(echoKnowledge(run.world()),[]);
 assert.ok(opponents(run.world()).some(t=>t.id==='witness'));
 run.blocked(departureProposal(run.world(),1),/fight/i);run.step(combatProposal('retreat'));run.go(1);run.replay();
});

test('a refused rearm after retreat leaves the Witness disarmed and the gate guarded, but returning by the unguarded route still works',()=>{
 const run=play(campaignSceneSave('archive'));run.step(combatProposal('disarm','witness'));run.step(combatProposal('retreat'));
 run.step(rearm('witness','uncertain'),99,false);assert.equal(run.world().combat!.disarmed.includes('witness'),true);
 run.blocked(departureProposal(run.world(),3),/gate|watch|open/i);run.go(1);run.go(2);
 run.step(service('witness','archive-door'));run.go(3);run.replay();
});

test('a missed strike breaks the Witness spare promise and survives an independent surface ending with Milo waiting behind',()=>{
 const run=play(campaignSceneSave('archive'));run.step(promise('witness','spare'));run.step(waitHereProposal());
 const debt=run.world().living!.debts.find(d=>d.person==='witness'&&d.condition==='spare')!;
 run.step(combatProposal('strike','witness'),99,false);
 assert.equal(run.world().living!.debts.find(d=>d.id===debt.id)!.status,'broken');run.step(combatProposal('retreat'));
 run.step(toll('witness','cheese','archive-door'));run.go(3);run.step(toll('echo','hammer','echo-door'));run.go(4);
 assert.equal(run.world().won,true);assert.equal(run.world().miloWaiting!.room,2);
 assert.equal(run.world().living!.debts.find(d=>d.id===debt.id)!.status,'broken');run.replay();
});

test('a fire in a later room breaks Kevin’s no-fire promise; closing the conduit stops only the actual undelivered report',()=>{
 const run=hammerLoan();run.step(promise('kevin','no-fire'));run.go(2);
 run.step(p([e({kind:'tag',target:'archive-boards',tag:'burning',enabled:true})],{risk:'uncertain'}));
 const debt=run.world().living!.debts.find(d=>d.person==='kevin'&&d.condition==='no-fire')!;
 assert.equal(debt.status,'broken');assert.equal(run.thing('kevin').tags.includes('friendly'),false);
 const report=run.world().reports.find(r=>r.kind==='fire')!;assert.ok(report);assert.equal(report.status,'pending');
 run.step(p([e({kind:'tag',target:'conduit',tag:'open',enabled:false})]));run.go(1);
 assert.equal(run.world().reports.find(r=>r.id===report.id)!.status,'stopped');assert.deepEqual(echoKnowledge(run.world()),[]);
 run.step(move('hammer','kevin'));assert.equal(run.world().living!.debts.find(d=>d.item==='hammer')!.status,'kept');
 run.step(friendly('kevin'));assert.equal(run.world().living!.debts.find(d=>d.id===debt.id)!.status,'broken');run.go(2);run.replay();
});
