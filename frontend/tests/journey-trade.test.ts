import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import historical from './fixtures/journey-v13-failed-barter.json';
import {newExpandedSave} from '../app/living-dungeon/journey/side-trip';
import {restoreSave,resolve,checkProposal,type World} from '../app/living-dungeon/journey/engine';
import {itemOwner,agreementDescription} from '../app/living-dungeon/journey/item-agreements';
import {readJourney,groundedContext} from '../app/living-dungeon/journey/journal-memory';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {floorDistance} from '../app/living-dungeon/journey/navigation';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {effect as e,proposal as p,loan} from './fixtures/journey';
import {placementStep} from './fixtures/object-placement';
import {hasUnsupportedOutcomeClaim} from '../app/living-dungeon/journey/dialogue';
export const trade=p([e({kind:'agreement',target:'gary',name:'trade',materials:['cheese','key']})],{risk:'uncertain',understanding:'Trade my cheese for Gary’s key.'});
const fresh=()=>restoreSave(newExpandedSave())!;
const item=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
test('the recorded split barter retains its exact historical result',()=>{
 const w=restoreSave(historical.save)!;assert.ok(w);assert.equal(createHash('sha256').update(JSON.stringify(w)).digest('hex'),historical.worldHash);
 assert.equal(item(w,'cheese').place,'gary');assert.equal(item(w,'key').place,'gary');
});
test('a trade transfers both possessions and ownership in one uncertain turn, without passage',()=>{
 const w=fresh(),json=JSON.stringify(w),r=resolve(w,trade,0);assert.equal(r.success,true);assert.equal(r.world.turn,w.turn+1);assert.equal(JSON.stringify(w),json);
 assert.equal(item(r.world,'cheese').place,'gary');assert.equal(itemOwner(r.world,'cheese'),'gary');assert.equal(item(r.world,'key').place,'player');assert.equal(itemOwner(r.world,'key'),'player');
 assert.equal(r.world.garyPermission,false);assert.equal(item(r.world,'door').tags.includes('open'),false);assert.equal(item(r.world,'milo').tags.includes('bound'),true);assert.deepEqual(r.world.agreements,[]);
 assert.match(agreementDescription(r.world,'key'),/Traded with Gary.*Yours to keep/);assert.match(agreementDescription(r.world,'cheese'),/Belongs to Gary/);
 const claim=p([e({target:'gary',text:'The key is yours to keep.'})]);assert.equal(hasUnsupportedOutcomeClaim(r.world,claim),false);
 const stages=stageRoomTurn(w,trade,r);assert.equal(stages.beats.filter(b=>b.kind==='transfer').length,2);assert.ok(stages.beats.some(b=>b.kind==='approach'));
 assert.ok(floorDistance(roomLayout(r.world).pointFor('player'),roomLayout(r.world).pointFor('gary'))<=14.1);
});
test('a refused trade still approaches and passes time, but transfers neither item',()=>{
 const w=fresh(),r=resolve(w,trade,99);assert.equal(r.success,false);assert.equal(r.world.turn,w.turn+1);
 for(const id of ['cheese','key']){assert.equal(item(r.world,id).place,item(w,id).place);assert.equal(itemOwner(r.world,id),itemOwner(w,id));}
 assert.equal(r.world.living!.gifts,undefined);assert.equal(stageRoomTurn(w,trade,r).beats.filter(b=>b.kind==='transfer').length,0);
});
test('trade facts survive walking, compaction and reload without becoming a gift or a promise',()=>{
 let s=placementStep(newExpandedSave(),trade);for(let i=0;i<50;i++)s.entries.push({walk:{left:18,top:80}});s=JSON.parse(JSON.stringify(compactSave(s)));
 const r=readJourney(s)!;assert.equal(itemOwner(r.world,'key'),'player');assert.equal(itemOwner(r.world,'cheese'),'gary');assert.deepEqual(r.world.agreements,[]);
 const events=r.memory.events.filter(e=>e.key.startsWith('trade:'));assert.equal(events.length,1);assert.match(events[0].text,/You traded Wrapped cheese.*Iron key/);assert.ok(!r.memory.events.some(e=>e.key.startsWith('gift:')));
 const ctx=groundedContext(r.world,r.memory,'Who owns the cheese and key?');assert.equal(ctx.livingRules!.itemOwners.cheese,'gary');assert.equal(ctx.livingRules!.itemOwners.key,'player');
 assert.equal(checkProposal(r.world,trade).ok,false,'spent cheese cannot buy another key');
});
test('trading back and later gifting the same item uses the current owner',()=>{
 let w=resolve(fresh(),trade,0).world;w=resolve(w,p([e({kind:'agreement',target:'gary',name:'trade',materials:['key','cheese']})],{risk:'uncertain'}),0).world;
 assert.equal(itemOwner(w,'key'),'gary');assert.equal(itemOwner(w,'cheese'),'player');
 w=resolve(w,p([e({kind:'agreement',target:'gary',name:'gift',materials:['key']})],{risk:'uncertain'}),0).world;
 assert.equal(itemOwner(w,'key'),'player');assert.match(agreementDescription(w,'key'),/Gift from Gary/);
});
test('unsafe, duplicate, borrowed, occupied or missing items cannot be traded',()=>{
 assert.equal(checkProposal(fresh(),{...trade,risk:'safe'}).ok,false);
 for(const materials of [['key','key'],['cheese','missing'],['cheese','rope'],['gary','key']])assert.equal(checkProposal(fresh(),p([{...trade.effects[0],materials}],{risk:'uncertain'})).ok,false);
 const missing=fresh();item(missing,'cheese').place='table';assert.equal(checkProposal(missing,trade).ok,false);
 const burning=fresh();item(burning,'cheese').tags.push('burning');assert.equal(checkProposal(burning,trade).ok,false);
 const occupied=fresh();occupied.living!.links.push({material:'cheese',target:'bell',kind:'tether'});assert.equal(checkProposal(occupied,trade).ok,false);
 const borrowed=resolve(fresh(),loan,0).world;assert.equal(checkProposal(borrowed,p([e({kind:'agreement',target:'gary',name:'trade',materials:['key','cheese']})],{risk:'uncertain'})).ok,false);
});
test('a trade honours physical reach and cannot transfer items across a blocked room',()=>{
 const w=fresh();item(w,'player').tags.push('bound');const start=roomLayout(w);assert.ok(floorDistance(start.pointFor('player'),start.pointFor('gary'))>14);
 assert.equal(checkProposal(w,trade).ok,false);assert.equal(item(w,'cheese').place,'player');assert.equal(item(w,'key').place,'gary');
});
test('a failed formal negotiation remains an offered deal in Tilly’s memory',()=>{
 const s=placementStep(newExpandedSave(),loan,99);const r=readJourney(s)!,a=r.memory.recentAttempts!.at(-1)!;
 assert.deepEqual(a.negotiation,{decision:'accepts-deal',offeredTerms:['return-key','no-fire'],accepted:false});assert.equal(a.interruption!.kind,'failed-attempt');assert.deepEqual(r.world.agreements,[]);
 const accepted=readJourney(placementStep(newExpandedSave(),loan,0))!.memory.recentAttempts!.at(-1)!;assert.equal(accepted.negotiation!.accepted,true);assert.equal(accepted.interruption,undefined);
 const old=readJourney(historical.save)!.memory.recentAttempts!.at(-1)!;assert.equal(old.interruption!.kind,'blocked-step');assert.match(old.interruption!.explanation,/Taking from an unwilling/);
});

 test('buying a previously returned loan keeps that history and its unrelated promises',()=>{
  let w=resolve(fresh(),loan,0).world;w=resolve(w,p([e({kind:'move',target:'key',place:'gary'})]),0).world;
  const returned=w.agreements.find(a=>a.condition==='return-key')!;assert.equal(returned.status,'kept');
  w=resolve(w,trade,0).world;w=resolve(w,p([e({kind:'tag',target:'milo',tag:'bound',enabled:false})]),0).world;
  assert.equal(w.agreements.find(a=>a.id===returned.id)!.status,'kept');assert.equal(w.agreements.find(a=>a.condition==='no-fire')!.status,'active');assert.equal(itemOwner(w,'key'),'player');
 });
