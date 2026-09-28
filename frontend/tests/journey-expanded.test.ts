import test from 'node:test';
import {createHash} from 'node:crypto';
import historical from './fixtures/journey-before-expansion.json';
import assert from 'node:assert/strict';
import {restoreSave,newLivingSave,upgradeLivingSave,travelProposal,checkProposal,aiContext,echoKnowledge} from '../app/living-dungeon/journey/engine';
import {newExpandedSave,newSideSave,EXPEDITION_SCENARIO,SIDE_SCENARIO,roomConnections,sideTripInstructions} from '../app/living-dungeon/journey/side-trip';
import {alcoveSupplies} from '../app/living-dungeon/journey/alcove-supplies';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {expandedSave,expandedStep,take,screen} from './fixtures/expanded-journey';
import {wait} from './fixtures/journey';
test('expanded journey starts at Gary with a bound Milo; old journey and alcove practice stay distinct',()=>{
 const s=newExpandedSave(),w=restoreSave(s)!;assert.equal(s.version,13);assert.equal(w.scenario,EXPEDITION_SCENARIO);assert.equal(w.room,0);assert.deepEqual(w.visited,[0]);assert.ok(w.things.find(t=>t.id==='milo')!.tags.includes('bound'));assert.equal(w.turn,0);assert.equal(w.agreements.length,0);
 assert.equal(restoreSave(newSideSave())!.room,1);assert.equal(restoreSave(newSideSave())!.scenario,SIDE_SCENARIO);assert.equal(restoreSave(newLivingSave())!.things.some(t=>t.id==='supply-hatch'),false);assert.deepEqual(upgradeLivingSave(s),s);
 for(const bad of [{...s,version:12},{...s,scenario:SIDE_SCENARIO},{...s,scenario:undefined},{...s,spacingEntries:1,entries:[{proposal:wait,roll:0}]}])assert.equal(restoreSave(bad),null);
 assert.equal(checkProposal(w,travelProposal(w,5)).ok,false);assert.equal(checkProposal(w,take('supply-key')).ok,false);assert.match(sideTripInstructions(w),/Milo bound and Gary/);assert.doesNotMatch(sideTripInstructions(w),/STARTS with you and a free Milo/);assert.equal(aiContext(w).currentRoom.index,0);
});
test('whole expedition joins rescue, voluntary loan, detour, actual construction and Echo delivery',()=>{
 const save=expandedSave('echo'),w=restoreSave(save)!;assert.equal(w.room,3);assert.deepEqual(w.visited,[0,1,5,2,3]);assert.ok(w.agreements.some(a=>a.condition==='return-key'&&a.status==='kept'));assert.ok(w.living!.debts.some(d=>d.item==='supply-key'&&d.status==='kept'));
 assert.ok(w.things.find(t=>t.id==='supply-key')!.place==='kevin');assert.ok(w.reports.some(r=>r.status==='sent'));assert.ok(echoKnowledge(w).includes('construction'));assert.ok(w.things.some(t=>t.name==='Alcove screen'));assert.equal(w.things.some(t=>t.id==='spare-slats'),false);
 const memory=readJourney(save)!;assert.ok(memory.memory.events.some(e=>e.kind==='report'&&e.text.includes('reached Echo')));assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),w);
 const long={...save,entries:[...save.entries,...Array.from({length:50},()=>({proposal:wait,roll:0}))]};assert.ok(compactSave(long).archive);assert.deepEqual(restoreSave(compactSave(long)),restoreSave(long));
});
test('both the detour and uninterrupted main path reach the surface without changing room IDs',()=>{
 for(const detour of [false,true]){const w=restoreSave(expandedSave('won',detour))!;assert.equal(w.won,true);assert.equal(w.visited.includes(5),detour);assert.equal(w.things.find(t=>t.id==='milo')!.tags.includes('bound'),false);}
 const stores=restoreSave(expandedSave('stores'))!;assert.deepEqual(roomConnections(stores).map(c=>c.destination),[2,0,5]);
});
test('detour summary reports actual material whereabouts and consumption without mutating saves',()=>{
 assert.deepEqual(alcoveSupplies(restoreSave(newExpandedSave())!),[]);let save=expandedSave('alcove');let w=restoreSave(save)!;assert.ok(alcoveSupplies(w).every(t=>t.status==='In The Supply Alcove'));
 save=expandedStep(save,take('spare-cord'));w=restoreSave(save)!;assert.equal(alcoveSupplies(w)[0].status,'In your satchel');save=expandedStep(save,screen);w=restoreSave(save)!;const before=JSON.stringify(w);assert.deepEqual(alcoveSupplies(w).slice(1).map(t=>t.status),['Used or transformed','Used or transformed']);assert.equal(JSON.stringify(w),before);
});

for(const f of historical)test(`pre-expansion save stays exact: ${f.name}`,()=>{const w=restoreSave(f.save);assert.ok(w);assert.equal(createHash('sha256').update(JSON.stringify(w)).digest('hex'),f.worldHash);});
