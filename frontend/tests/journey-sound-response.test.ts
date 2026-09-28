import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import historical from './fixtures/journey-v9-sound.json';
import {restoreSave,resolve,upgradeLivingSave,travelProposal,walkingSave,type Save} from '../app/living-dungeon/journey/engine';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {floorDistance} from '../app/living-dungeon/journey/navigation';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {actionBinding} from '../app/living-dungeon/journey/conversation';
import {effect as e,proposal as p,wait} from './fixtures/journey';
import {placementStep} from './fixtures/object-placement';
const old=(name='corrected-lure')=>structuredClone(historical.find(f=>f.name===name)!.save) as unknown as Save;
const fresh=()=>upgradeLivingSave(old());
for(const f of historical)test(`v9 sound history stays exact: ${f.name}`,()=>{
 const w=restoreSave(f.save)!;assert.ok(w);assert.equal(createHash('sha256').update(JSON.stringify(w)).digest('hex'),f.worldHash);
 assert.deepEqual(restoreSave(compactSave(f.save as Save)),w);
});
test('current continuation preserves all old boundaries, including a packed journal and first post-upgrade walk',()=>{
 const original=old('packed-walks'),raw=JSON.stringify(original),before=restoreSave(original)!,up=upgradeLivingSave(original);
 assert.equal(up.version,11);assert.equal(up.soundEntries,original.entries.length+original.archive!.events.length);assert.equal(up.reportEntries,original.reportEntries);assert.equal(JSON.stringify(original),raw);
 assert.deepEqual(restoreSave(up),{...before,living:{...before.living!,rules:11}});assert.deepEqual(restoreSave(compactSave(up)),restoreSave(up));assert.equal(upgradeLivingSave(up),up);
 const walked=walkingSave(up,{left:16,top:80});assert.equal(walked.entries.length,up.entries.length+1);assert.deepEqual(walked.entries.slice(0,up.entries.length),up.entries);assert.ok(restoreSave(walked));
 assert.notEqual(actionBinding(up),actionBinding({...up,soundEntries:0}));
 for(const soundEntries of [undefined,-1,.5,10000])assert.equal(restoreSave({...up,soundEntries}),null);
 const beyondReport={...up,reportEntries:up.soundEntries!,soundEntries:0};assert.equal(restoreSave(beyondReport),null);
});
for(const kind of ['trigger','sound'] as const)test(`a standalone ${kind} uses one bounded Witness route and keeps its final feet`,()=>{
 const save=fresh(),w=restoreSave(save)!,id=w.things.find(t=>t.name==='Bell lure')!.id,plan=p([e({kind,target:id})],{risk:'uncertain'}),r=resolve(w,plan,0),out=r.world;
 const from=roomLayout(w).pointFor('witness'),to=roomLayout(out).pointFor('witness'),source=out.lastSound!.point!;
 assert.ok(floorDistance(from,to)>1);assert.ok(floorDistance(from,to)<=18.1);assert.ok(floorDistance(to,source)<floorDistance(from,source));assert.deepEqual(to,out.courier!.point);
 const step=r.segments![0].result;assert.equal(step.responses!.filter(m=>m.actor==='witness').length,0);
 const staged=stageRoomTurn(w,plan,r),moves=staged.beats.filter(b=>b.kind==='approach'&&b.target==='witness');assert.equal(moves.length,1);assert.deepEqual(moves[0].from,from);assert.deepEqual(moves[0].point,to);assert.deepEqual(staged.positions!.witness,to);
 assert.equal(out.reports[0].status,'pending');assert.equal(out.courier!.phase,'distracted');assert.doesNotMatch(r.changes.join(' '),/investigates there/);
 const saved=placementStep(save,plan);assert.deepEqual(roomLayout(restoreSave(JSON.parse(JSON.stringify(saved)))!).pointFor('witness'),to);
 const pause=resolve(out,wait,0).world;assert.deepEqual(pause.courier!.point,to);assert.equal(pause.reports[0].status,'pending');
 const resumed=resolve(pause,wait,0).world;assert.ok(floorDistance(to,resumed.courier!.point)<=18.1);assert.equal(resumed.reports[0].status,'pending');
});
test('failed ringing cannot move a ready courier toward a fictional sound',()=>{
 const w=restoreSave(fresh())!,id=w.things.find(t=>t.name==='Bell lure')!.id,plan=p([e({kind:'trigger',target:id})],{risk:'uncertain'}),r=resolve(w,plan,99);
 assert.equal(r.success,false);assert.equal(r.world.lastSound,null);assert.equal(r.world.reports[0].status,'sent');
 assert.equal(stageRoomTurn(w,plan,r).beats.some(b=>/follows the sound/.test(b.text)),false);
});
test('a blocked sound route leaves actual feet in place and says it is blocked',()=>{
 const w=restoreSave(fresh())!,id=w.things.find(t=>t.name==='Bell lure')!.id,point=roomLayout(w).pointFor('witness');
 for(let x=6;x<=94;x+=8) w.things.push({id:`test-screen-${x}`,name:'Screen',kind:'object',room:2,place:'table',position:{left:x,top:52},tags:['wooden','barrier','portable'],description:'A continuous test barrier across the floor.'});
 const plan=p([e({kind:'trigger',target:id})],{risk:'uncertain'}),r=resolve(w,plan,0);
 assert.deepEqual(r.world.courier!.point,point);assert.equal(r.world.reports[0].status,'pending');assert.match(r.changes.join(' '),/cannot reach.*blocked/);
 assert.equal(stageRoomTurn(w,plan,r).beats.some(b=>b.kind==='approach'&&b.target==='witness'),false);
});
test('after leaving, the distracted courier resumes from the same physical point',()=>{
 let save=fresh();const id=restoreSave(save)!.things.find(t=>t.name==='Bell lure')!.id;save=placementStep(save,p([e({kind:'trigger',target:id})],{risk:'uncertain'}));
 const before=restoreSave(save)!;save=placementStep(save,travelProposal(before,1));const away=restoreSave(save)!;
 assert.deepEqual(away.courier!.point,before.courier!.point);assert.equal(away.reports[0].status,'pending');
 const next=resolve(away,wait,0).world;assert.ok(floorDistance(away.courier!.point,next.courier!.point)<=18.1);assert.deepEqual(restoreSave(compactSave(save)),away);
});
