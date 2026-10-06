import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkProposal, resolve, restoreSave, travelProposal, aiContext, upgradeLivingSave, type Proposal, type Save, type World } from '../app/living-dungeon/journey/engine';
import { newOpeningSave, newHeartSave } from '../app/living-dungeon/journey/side-trip';
import { openingItemPermission, openingStatus, openingWarning } from '../app/living-dungeon/journey/opening-rules';
import { scenarioInstructions, handleJourney } from '../app/living-dungeon/journey/ai.server';
import { passageFacts, hasUnsupportedOutcomeClaim } from '../app/living-dungeon/journey/dialogue';
import { canMiloFetch } from '../app/living-dungeon/journey/milo-help';
import { itemOwner } from '../app/living-dungeon/journey/item-agreements';
import { effect as e, proposal as p, loan, rescue, wait } from './fixtures/journey';
import { placementStep } from './fixtures/object-placement';
const fresh = () => restoreSave(newOpeningSave())!;
const get = (w:World,id:string) => w.things.find(t=>t.id===id)!;
const take = (id:string,risk:Proposal['risk']='safe') => p([e({kind:'move',target:id,place:'player'})],{risk});
const agree = (id:string,item:string,name='handover') => p([e({kind:'agreement',target:id,name,materials:[item]})],{risk:'uncertain'});
function storesSave() {
 let save=newOpeningSave(); for(const action of [loan,rescue])save=placementStep(save,action);
 save=placementStep(save,travelProposal(restoreSave(save)!,1)); return save;
}
const stores = () => restoreSave(storesSave())!;
test('historical unmarked opening is explicit v16, keeps the Heart world and cannot import or contaminate old saves',()=>{
 const save=newOpeningSave();delete save.echoReserveVersion;const original=JSON.stringify(save),w=restoreSave(save)!; assert.equal(save.version,16);
 const continued=upgradeLivingSave(save);assert.deepEqual(continued,{...save,repairSupportEntries:save.entries.length});assert.equal(JSON.stringify(save),original);assert.equal(upgradeLivingSave(continued),continued);
 assert.deepEqual(w.opening,{gary:{state:'idle'},kevin:{state:'idle'}});assert.equal(w.echoReserve,undefined);
 const old=newHeartSave();old.runId=save.runId;const oldWorld=restoreSave(old)!;const {opening,...common}=w;assert.ok(opening);assert.deepEqual(common,oldWorld);
 assert.equal(restoreSave({...save,origin:newHeartSave()}),null);assert.equal(restoreSave({...save,origin:undefined}),null);
 for(const version of [11,12,13,14,15]){const historical={...newHeartSave(),version} as Save;if(version===11)delete historical.scenario;else historical.scenario=version===12?'stores-alcove-v1':version===13?'journey-alcove-v1':version===14?'journey-deeper-v1':'journey-heart-v1';const restored=restoreSave(historical);assert.ok(restored);assert.equal(restored.opening,undefined);}
});
test('fresh opening explicitly opts into the finite Echo reserve without upgrading historical v16',()=>{
 const save=newOpeningSave(),w=restoreSave(save)!;assert.equal(save.echoReserveVersion,1);assert.equal(w.echoReserve!.phase,'stored');assert.equal(w.echoReserve!.sourceReportId,undefined);
 assert.equal(w.things.filter(t=>t.id==='echo-water').length,1);assert.equal(get(w,'echo-water').water,1);assert.equal(itemOwner(w,'echo-water'),'echo');
 const historical={...save};delete historical.echoReserveVersion;assert.equal(upgradeLivingSave(historical).echoReserveVersion,undefined);assert.equal(restoreSave(historical)!.things.some(t=>t.id==='echo-water'),false);
});
test('friendship is neither the key nor gate permission; a specific negotiation stays possible',()=>{
 let w=fresh();w=resolve(w,p([e({kind:'tag',target:'gary',tag:'friendly',enabled:true})],{risk:'uncertain'}),0).world;
 assert.equal(checkProposal(w,take('key')).ok,false);
 assert.equal(checkProposal(w,p([e({kind:'tag',target:'door',tag:'open',enabled:true})])).ok,false);
 assert.equal(checkProposal(w,p([e({kind:'operate',target:'door',name:'gary',tag:'open',enabled:true})])).ok,false);
 const forced=resolve(w,take('key','bold'),99);assert.equal(forced.success,false,'friendly theft must not normalize to guaranteed safe');assert.equal(get(forced.world,'key').place,'gary');assert.equal(forced.world.opening!.gary.state,'warned');
 const handed=resolve(w,agree('gary','key'),0);assert.equal(get(handed.world,'key').place,'player');assert.equal(itemOwner(handed.world,'key'),'gary');assert.equal(handed.world.garyPermission,false);assert.equal(handed.world.agreements.length,0);
 const gift=resolve(w,agree('gary','key','gift'),0).world;assert.equal(itemOwner(gift,'key'),'player');assert.equal(gift.garyPermission,false);
});
test('Kevin offers exact finite stock; neither Milo nor crafting can bypass other held items',()=>{
 const w=stores();assert.equal(checkProposal(w,take('hammer')).ok,true);assert.equal(checkProposal(w,take('stores-boards')).ok,true);
 for(const id of ['supply-key','canvas','stores-water']) {assert.equal(checkProposal(w,take(id)).ok,false,id);assert.equal(canMiloFetch(w,get(w,id)),false,id);}
 const craft=p([e({kind:'craft',name:'Canvas screen',text:'A wooden frame with cloth.',materials:['stores-boards','canvas'],traits:['wooden','cloth','portable','barrier'],place:'player'})]);assert.equal(checkProposal(w,craft).ok,false);
 const handed=resolve(w,agree('kevin','supply-key'),0).world;assert.equal(get(handed,'supply-key').place,'player');assert.equal(handed.living!.debts.length,0);assert.equal(itemOwner(handed,'supply-key'),'kevin');
 const rejected=resolve(w,agree('kevin','supply-key'),99).world;assert.equal(get(rejected,'supply-key').place,'kevin');assert.equal(rejected.opening!.kevin.state,'idle','a refused peaceful request is not coercion');
 assert.match(aiContext(w).openingRules!.permissions,/legacy friendly supply-key shortcut/);
});
test('Kevin warning gives a whole request before withdrawing only uncollected stock access',()=>{
 let w=stores();const failed=resolve(w,take('supply-key','bold'),99);assert.equal(failed.world.opening!.kevin.state,'warned');assert.match(openingWarning(failed)!,/After your next attempt/);assert.equal(openingItemPermission(failed.world,get(failed.world,'hammer')),true);
 const before=JSON.stringify(failed.world);const preview=checkProposal(failed.world,take('hammer'));assert.equal(preview.ok,true);assert.equal(JSON.stringify(failed.world),before);
 const next=resolve(failed.world,take('hammer'),0);w=next.world;assert.equal(w.opening!.kevin.resolution,'acted');assert.equal(get(w,'hammer').place,'player');assert.equal(openingItemPermission(w,get(w,'stores-boards')),false);assert.equal(canMiloFetch(w,get(w,'stores-boards')),false);
 assert.equal(checkProposal(w,take('stores-boards')).ok,false);assert.equal(checkProposal(w,p([e({kind:'repair',target:'stores-door',materials:['stores-boards']})])).ok,false,'auto gather cannot bypass guarded stock');
 assert.equal(checkProposal(w,p([e({kind:'place',target:'stores-boards',name:'near',materials:['player']})])).ok,false,'placement gathering cannot bypass guarded stock');
 assert.equal(checkProposal(w,p([e({kind:'throw',target:'kevin',materials:['stores-boards']})],{risk:'bold'})).ok,false,'throw gathering cannot bypass guarded stock');
 assert.match(openingStatus(w).join(' '),/need an agreement/);assert.equal(openingWarning(next),null);
 const returned=resolve(w,p([e({kind:'move',target:'stores-boards',place:'kevin'})]),0);assert.equal(get(returned.world,'stores-boards').place,'kevin');assert.ok(!returned.changes.some(line=>line.includes('without permission')));
 const negotiated=resolve(w,agree('kevin','supply-key'),0).world;assert.equal(get(negotiated,'supply-key').place,'player');
 const stolen=resolve(w,take('stores-boards','bold'),0);assert.equal(get(stolen.world,'stores-boards').place,'player');assert.match(stolen.changes.join(' '),/without permission/);assert.equal(itemOwner(stolen.world,'stores-boards'),'kevin');
 const failedAgain=resolve(w,take('supply-key','bold'),99);assert.equal(openingWarning(failedAgain),null);assert.deepEqual(failedAgain.world.opening,w.opening);
});
test('warning can be answered with real cooperation, prevention or leaving; notes and invalid requests spend no window',()=>{
 const first=resolve(fresh(),take('key','bold'),99).world;assert.equal(first.opening!.gary.state,'warned');
 const saved=JSON.stringify(first);assert.equal(checkProposal(first,take('missing')).ok,false);assert.equal(JSON.stringify(first),saved);
 const note=resolve(first,p([e({kind:'remember',text:'I prefer another solution.'})]),0).world;assert.equal(note.turn,first.turn);assert.equal(note.opening!.gary.state,'warned');
 const deal=resolve(first,loan,0).world;assert.equal(deal.opening!.gary.resolution,'cooperated');assert.equal(deal.garyPermission,true);
 const distracted=resolve(first,p([e({kind:'tag',target:'gary',tag:'distracted',enabled:true})],{risk:'uncertain'}),0).world;assert.equal(distracted.opening!.gary.resolution,'prevented');
 for(const state of ['bound','defeated','absent'] as const){const copy=structuredClone(first);if(state==='bound')get(copy,'gary').tags.push('bound');if(state==='defeated')copy.combat={health:{gary:0},engaged:[],disarmed:[],surrendered:[],openingTurn:null};if(state==='absent')get(copy,'gary').room=1;const result=resolve(copy,wait,0);assert.equal(result.world.opening!.gary.resolution,state==='absent'?'left':'prevented');assert.ok(!result.agendaBeats?.some(b=>b.kind==='approach'&&b.target==='gary'));}
});

test('a bound owner creates physical opportunity, never a gift or new permission',()=>{
 const w=fresh();get(w,'gary').tags.push('bound');
 const taken=resolve(w,take('key'),0);assert.equal(taken.success,true);assert.equal(get(taken.world,'key').place,'player');assert.equal(taken.world.garyPermission,false);assert.equal(itemOwner(taken.world,'key'),'gary');assert.match(taken.changes.join(' '),/without permission/);
});

test('AI receives the v16 passage override and accepts a specific peaceful gate request without inventing friendship',async()=>{
 const save=newOpeningSave(),w=restoreSave(save)!;let calls=0;
 const action=p([e({kind:'operate',target:'door',name:'gary',tag:'open',enabled:true})],{risk:'uncertain'});
 assert.match(scenarioInstructions(w),/Opening v16 rules override/);assert.doesNotMatch(scenarioInstructions(w),/distracted\/friendly\/bound watcher permits key-taking/);
 assert.match(scenarioInstructions(restoreSave(newHeartSave())!),/distracted\/friendly\/bound watcher permits key-taking/);
 assert.equal(passageFacts(w).willing,false);
 const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({text:'Gary, please let us through the gate.',save,requestId:'opening-specific-gate'})}),{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',fetchImpl:(async(_url,init)=>{
  calls++;const body=JSON.parse(String(init?.body));assert.doesNotMatch(providerInstructionsText(body),/When the player asks to be let through, propose the actual cooperative state/);assert.match(providerInstructionsText(body),/specific uncertain\/bold operate request/);assert.ok(JSON.parse(providerInputText(body)).world.openingRules);
  return Response.json({status:'completed',output_text:JSON.stringify(action)});
 }) as typeof fetch});
 const reply=await response.json();assert.equal(calls,1);assert.equal(reply.source,'ai');assert.equal(reply.proposal.effects[0].kind,'operate');
 assert.equal(hasUnsupportedOutcomeClaim(stores(),p([e({target:'kevin',text:'You may borrow my supply key.'})])),true,'friendly dialogue alone cannot create item permission');
});

test('failed force at the supply hatch preserves the hammer collected earlier in the request',()=>{
 const w=stores(),action=p([e({kind:'move',target:'hammer',place:'player'}),e({kind:'tag',target:'supply-hatch',tag:'open',enabled:true})],{risk:'bold'});
 const failed=resolve(w,action,99);assert.equal(failed.success,false);assert.equal(failed.world.turn,w.turn+2);assert.equal(get(failed.world,'hammer').place,'player');assert.equal(failed.world.opening!.kevin.state,'warned');assert.equal(get(failed.world,'supply-key').place,'kevin');
 const acted=resolve(failed.world,wait,0).world;assert.equal(acted.opening!.kevin.resolution,'acted');assert.equal(get(acted,'hammer').place,'player');assert.equal(openingItemPermission(acted,get(acted,'stores-boards')),false);
 assert.ok(!aiContext(acted).livingRules!.advice.some(line=>line.startsWith('Milo:')),'opening help must not fabricate a Milo quotation');
});

test('failed specific Gary negotiations are refusals, not theft or force',()=>{
 for(const first of [e({kind:'move',target:'key',place:'player'}),e({kind:'tag',target:'door',tag:'open',enabled:true})]){
  const w=fresh(),request=p([first],{risk:'uncertain',agreements:['return-key']});
  const checked=checkProposal(w,request);assert.equal(checked.ok,true);assert.ok(!checked.failureChanges.some(line=>line.startsWith('Gary warns:')));
  const rejected=resolve(w,request,99);assert.equal(rejected.success,false);assert.equal(rejected.world.opening!.gary.state,'idle');assert.equal(rejected.world.garyPermission,false);assert.equal(rejected.world.agreements.length,0);assert.equal(get(rejected.world,'key').place,'gary');
 }
 const w=stores();get(w,'stores-boards').place='kevin';get(w,'stores-boards').tags.push('burning');
 const accident=resolve(w,take('stores-boards','uncertain'),99);assert.equal(accident.success,false);assert.equal(accident.world.opening!.kevin.state,'idle','a failed permitted pickup is not theft');
});

test('a failed ordinary hatch unlock with its actual borrowed key is not coercion',()=>{
 let w=stores();w=resolve(w,agree('kevin','supply-key'),0).world;
 const r=resolve(w,p([e({kind:'tag',target:'supply-hatch',tag:'open',enabled:true})],{risk:'uncertain'}),99);
 assert.equal(r.success,false);assert.equal(r.world.opening!.kevin.state,'idle');assert.equal(get(r.world,'supply-key').place,'player');
});
