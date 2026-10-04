import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve,type World} from '../app/living-dungeon/journey/engine';
import {rampDecision} from '../app/living-dungeon/journey/ramp-decision';
import {campaignJourney} from './fixtures/campaign';
import {effect as e,proposal as p} from './fixtures/journey';

const repair=p([e({kind:'assist-repair',target:'stores-door',materials:['stores-boards','hammer']})]);
let cached:World|undefined;
function beforeRepair(){
 if(cached)return structuredClone(cached);
 const run=campaignJourney('stores-before-repair');
 run.step(p([e({kind:'promise',target:'kevin',name:'return-item',materials:['hammer']}),e({kind:'move',target:'hammer',place:'player'})],{risk:'uncertain'}));
 cached=structuredClone(run.world());return structuredClone(cached);
}
const enabled={enabled:true,seen:[]};

test('optional ramp choice derives only from a committed repair and actual outstanding loan',()=>{
 const before=beforeRepair(),out=resolve(before,repair,0),raw=JSON.stringify({before,out}),card=rampDecision(before,repair,out,enabled)!;
 assert.ok(card);assert.match(card.lines.join(' '),/return.*keep.*carry it onward/);assert.equal(card.statedGoal,undefined);
 assert.doesNotMatch(card.lines.join(' '),/Thud|Heart|forgiv|gifted|must|cannot leave/);
 assert.equal(JSON.stringify({before,out}),raw);assert.equal(rampDecision(before,repair,out,{...enabled,enabled:false}),null);
 assert.equal(rampDecision(before,repair,out,{enabled:true,seen:[card.id]}),null);
 assert.equal(rampDecision(out.world,repair,out,enabled),null,'hydrated current state is never another transition');
});

test('the exact saved goal is optional context, never inferred rescue knowledge or a new promise',()=>{
 let before=beforeRepair();before=resolve(before,p([e({kind:'remember',text:'My goal: Reach the surface without hurting anyone.'})]),0).world;
 const out=resolve(before,repair,0),card=rampDecision(before,repair,out,enabled)!;
 assert.equal(card.statedGoal,'Reach the surface without hurting anyone.');
 assert.equal(out.world.campaign!.knowledge.some(k=>k.fact==='thud-record'),false);
 const leftBehind=structuredClone(out);leftBehind.world.miloHome={from:3,turn:0};
 assert.equal(rampDecision(before,repair,leftBehind,enabled)?.statedGoal,undefined);
});

test('failed repair, ordinary turns, absent loan, gift, return and historical journeys produce no prompt',()=>{
 const before=beforeRepair(),failed=resolve(before,{...repair,risk:'uncertain'},99);assert.equal(rampDecision(before,repair,failed,enabled),null);
 const out=resolve(before,repair,0);
 for(const change of [
  (w:World)=>{delete w.campaign;},
  (w:World)=>{w.living!.debts[0].status='released';},
  (w:World)=>{w.things.find(t=>t.id==='hammer')!.place='kevin';},
  (w:World)=>{w.room=2;},
  (w:World)=>{w.things.find(t=>t.id==='stores-door')!.tags.push('broken');},
  (w:World)=>{w.living!.gifts={hammer:{from:'kevin',turn:w.turn,previousLoans:[]}};},
 ]){const altered=structuredClone(out);change(altered.world);assert.equal(rampDecision(before,repair,altered,enabled),null);}
 const afterReturn=resolve(out.world,p([e({kind:'move',target:'hammer',place:'kevin'})]),0);
 assert.equal(rampDecision(out.world,p([e({kind:'move',target:'hammer',place:'kevin'})]),afterReturn,enabled),null);
});
