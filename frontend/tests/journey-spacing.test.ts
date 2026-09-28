import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import history from './fixtures/journey-v10-spacing.json';
import {restoreSave,upgradeLivingSave,walkingSave,newLivingSave,resolve,type Save,type World} from '../app/living-dungeon/journey/engine';
import {compactSave,expandArchive} from '../app/living-dungeon/journey/save-archive';
import {actionBinding} from '../app/living-dungeon/journey/conversation';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {floorDistance,validPoint} from '../app/living-dungeon/journey/navigation';
import {crowdingAt,boundedApproach} from '../app/living-dungeon/journey/approach-spacing';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {contactRoute,clearContact} from '../app/living-dungeon/journey/physical-contact';
import {companyProposal} from '../app/living-dungeon/journey/milo-company';
import {placementStep} from './fixtures/object-placement';
import {loan,rescue,wait} from './fixtures/journey';
const point=(w:World,id:string)=>roomLayout(w).pointFor(id);
for(const h of history)test(`v10 exact world, positions and compact replay: ${h.name}`,()=>{
 const w=restoreSave(h.save);assert.ok(w);assert.equal(createHash('sha256').update(JSON.stringify(w)).digest('hex'),h.worldHash);
 assert.deepEqual(restoreSave(compactSave(h.save as Save)),w);
});
test('v11 upgrade changes only future rules, preserves archived boundaries and rejects malformed boundaries',()=>{
 for(const h of history){const old=h.save as Save,raw=JSON.stringify(old),before=restoreSave(old)!,up=upgradeLivingSave(old);
  assert.equal(up.version,11);assert.equal(up.spacingEntries,old.entries.length+(old.archive?expandArchive(old.archive).length:0));
  assert.equal(up.soundEntries,old.soundEntries);assert.equal(JSON.stringify(old),raw);
  assert.deepEqual(restoreSave(up),{...before,living:{...before.living!,rules:11}});
  assert.deepEqual(restoreSave(compactSave(up)),restoreSave(up));assert.notEqual(actionBinding(up),actionBinding({...up,spacingEntries:0}));
  for(const boundary of [-1,.5,99999,undefined])assert.equal(restoreSave({...up,spacingEntries:boundary}),null);
 }
 const saved=history.find(h=>h.name==='packed-walks')!.save as Save;
 const old=compactSave(walkingSave({...saved,entries:[...saved.entries,...Array.from({length:20},()=>({proposal:wait,roll:0}))]},{left:84,top:82}));
 assert.ok(old.archive?.events.length);const before=restoreSave(old)!;const up=upgradeLivingSave(old),walked=walkingSave(up,{left:12,top:85});
 assert.deepEqual(restoreSave(up),{...before,living:{...before.living!,rules:11}});
 assert.equal(walked.entries.length,up.entries.length+1);assert.equal(walked.spacingEntries,up.spacingEntries);
 assert.equal(restoreSave(walked)!.turn,restoreSave(up)!.turn);
 assert.deepEqual(restoreSave(compactSave(walked)),restoreSave(walked));
 assert.equal(restoreSave({...newLivingSave(),soundEntries:1,spacingEntries:0}),null);
});
for(const name of ['gary-lure','witness-lure'])test(`${name} leaves both characters readable at their real stopping points`,()=>{
 const h=history.find(f=>f.name===name)!,old=restoreSave(h.save)!,save=h.save as Save,last=save.entries.at(-1)!;assert.ok('proposal' in last);
 const base=upgradeLivingSave({...save,entries:save.entries.slice(0,-1)}),before=restoreSave(base)!,next=placementStep(base,last.proposal,last.roll),w=restoreSave(next)!;
 const actor=name.startsWith('gary')?'gary':'witness';
 assert.ok(crowdingAt(old,actor,point(old,actor))>.25);assert.ok(crowdingAt(w,actor,point(w,actor))<.08);
 assert.ok(validPoint(point(w,actor)));assert.equal(w.turn,old.turn);assert.equal(w.turn-before.turn,3);
 assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))),w);
 if(actor==='witness'){const beats=stageRoomTurn(before,last.proposal,resolve(before,last.proposal,last.roll)).beats.filter(b=>b.kind==='approach'&&b.target==='witness');assert.ok(beats.length);const lengths=beats.map(b=>b.route!.slice(1).reduce((n,p,i)=>n+floorDistance(b.route![i],p),0));assert.ok(lengths.every(n=>n<=18.1));assert.ok(lengths.at(-1)!>=9);assert.equal(w.courier!.phase,'distracted');}
});
test('Milo follows beside the player and stays within reach without consuming walking turns',()=>{
 let save=placementStep(placementStep(newLivingSave(),loan),rescue);save=placementStep(save,companyProposal('follow'));
 const turn=restoreSave(save)!.turn;
 for(const destination of [{left:12,top:85},{left:84,top:82},{left:18,top:38}]){
  save=walkingSave(save,destination);const w=restoreSave(save)!;
  assert.equal(w.turn,turn);assert.ok(floorDistance(point(w,'milo'),destination)<=12.1);
  assert.ok(crowdingAt(w,'milo',point(w,'milo'))<.08);assert.ok(clearContact(w,'milo','player',point(w,'milo')));
 }
});
test('a bound figure never moves to improve visibility; a free figure can step aside within the same action',()=>{
 const w=restoreSave(newLivingSave())!;w.actors={player:{left:84,top:72},milo:{left:84,top:64}};
 const overlap=crowdingAt(w,'milo',point(w,'milo'));assert.ok(overlap>.5);
 assert.deepEqual(contactRoute(w,'milo','player'),[]);
 w.things.find(t=>t.id==='milo')!.tags=[];const route=contactRoute(w,'milo','player')!;
 assert.ok(route.length>1);assert.ok(crowdingAt(w,'milo',route.at(-1)!)<.08);
 const initial=restoreSave(newLivingSave())!,out=resolve(initial,loan,0);
 assert.equal(out.world.turn,resolve({...initial,living:{...initial.living!,rules:10}},loan,0).world.turn);assert.ok(crowdingAt(out.world,'player',point(out.world,'player'))<.08);
});
test('bounded courier movement cannot stall, exceed its budget or alter old movement',()=>{
 const w=restoreSave(newLivingSave())!;w.actors={player:{left:70,top:58},gary:{left:10,top:25}};
 const route=[{left:54,top:38},{left:90,top:38}];
 const shortened=boundedApproach(w,'witness',route,18),distance=floorDistance(route[0],shortened.at(-1)!);
 assert.ok(distance>=9&&distance<=18);assert.ok(validPoint(shortened.at(-1)!));
 assert.deepEqual(boundedApproach({...w,living:{...w.living!,rules:10}},'witness',route,18),[route[0],{left:72,top:38}]);
});
