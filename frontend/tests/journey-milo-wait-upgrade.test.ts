import test from 'node:test';
import live from './fixtures/milo-wait-upgrade-live.json';
import type {Save,Proposal} from '../app/living-dungeon/journey/engine';
import assert from 'node:assert/strict';
import {restoreSave,upgradeLivingSave,departureProposal,walkingSave,continueDeeperSave,checkProposal} from '../app/living-dungeon/journey/engine';
import {companyProposal} from '../app/living-dungeon/journey/milo-company';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {actionBinding} from '../app/living-dungeon/journey/conversation';
import {newSideSave} from '../app/living-dungeon/journey/side-trip';
import {legacyMiloWaitSave,miloWaitSave} from './fixtures/milo-wait';
import {miloHomeSave} from './fixtures/milo-home';
import {placementSave,placementStep} from './fixtures/object-placement';
import {effect as e,proposal as p} from './fixtures/journey';

test('loading an old waiting order adopts it without rewriting history, moving Milo or spending a turn',()=>{
 const old=legacyMiloWaitSave(),raw=JSON.stringify(old),before=restoreSave(old)!,spot=roomLayout(before).pointFor('milo');assert.equal(checkProposal(before,departureProposal(before,2)).ok,false);
 const up=upgradeLivingSave(old),after=restoreSave(up)!;assert.equal(JSON.stringify(old),raw);assert.equal(up.miloWaitEntries,old.entries.length);assert.deepEqual(up.entries,old.entries);assert.equal(after.turn,before.turn);assert.equal(after.runId,before.runId);assert.equal(after.room,before.room);assert.deepEqual(after.combat,before.combat);assert.deepEqual(after.agreements,before.agreements);assert.deepEqual(after.reports,before.reports);assert.deepEqual(after.miloWaiting,{room:1,point:spot});assert.deepEqual(after.actors,before.actors);assert.equal(checkProposal(after,departureProposal(after,2)).ok,true);assert.deepEqual(readJourney(up)!.memory,readJourney(old)!.memory);assert.equal(upgradeLivingSave(up),up);assert.notEqual(actionBinding(old),actionBinding(up));assert.deepEqual(restoreSave(JSON.parse(raw)),before);
});
test('one ordinary travel leaves waiting Milo behind and reload returns him to his saved place',()=>{
 const old=legacyMiloWaitSave(),before=restoreSave(old)!,spot=roomLayout(before).pointFor('milo');let save=upgradeLivingSave(old);save=placementStep(save,departureProposal(restoreSave(save)!,2));let w=restoreSave(save)!;assert.equal(w.room,2);assert.equal(w.turn,before.turn+1);assert.equal(w.things.find(t=>t.id==='milo')!.room,1);assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),w);
 save=placementStep(save,departureProposal(w,1));w=restoreSave(save)!;assert.deepEqual(roomLayout(w).pointFor('milo'),spot);save=placementStep(save,companyProposal('follow'));save=placementStep(save,departureProposal(restoreSave(save)!,2));w=restoreSave(save)!;assert.ok(!w.miloWaiting);assert.equal(w.things.find(t=>t.id==='milo')!.room,'party');assert.equal(upgradeLivingSave(save),save);
});
test('archived actions and a final free walk remain before the adoption boundary when walking again',()=>{
 const old=legacyMiloWaitSave();for(let n=0;n<50;n++)old.entries.push({proposal:p([e({kind:'reflect',target:'player',text:'Milo is waiting here.'})]),roll:0});const walked=walkingSave(compactSave(old),{left:16,top:85}),raw=JSON.stringify(walked),up=upgradeLivingSave(walked),w=restoreSave(up)!;assert.ok(up.archive);assert.equal(up.miloWaitEntries,walked.entries.length+walked.archive!.events.length);
 const next=walkingSave(up,{left:22,top:82}),again=walkingSave(next,{left:25,top:82});assert.equal(next.entries.length,up.entries.length+1);assert.equal(again.entries.length,next.entries.length);assert.deepEqual(again.entries.slice(0,-1),up.entries);assert.equal(restoreSave(again)!.turn,w.turn);assert.deepEqual(restoreSave(compactSave(again)),restoreSave(again));assert.deepEqual(roomLayout(restoreSave(again)!).pointFor('milo'),w.miloWaiting!.point);assert.equal(JSON.stringify(walked),raw);
});
test('current ordinary, practice and continued journeys can adopt old waiting; unrelated journeys are unchanged',()=>{
 const ordinary=placementStep(placementSave(),companyProposal('stay')),side=placementStep(newSideSave(),companyProposal('stay')),origin=placementStep(miloHomeSave(),companyProposal('stay')),continued=continueDeeperSave(origin),originRaw=JSON.stringify(origin);
 for(const save of [ordinary,side,continued]){const up=upgradeLivingSave(save),w=restoreSave(up)!;assert.ok(w.miloWaiting);assert.equal(w.turn,restoreSave(save)!.turn);assert.deepEqual(up.entries,save.entries);}
 assert.equal(JSON.stringify(continued.origin),originRaw);const active=miloWaitSave();assert.equal(upgradeLivingSave(active),active);
});
test('malformed or misplaced adoption boundaries cannot reinterpret unrelated records',()=>{
 const old=legacyMiloWaitSave(),up=upgradeLivingSave(old);for(const bad of [-1,0,0.5,up.entries.length+1,null,undefined,'1'])assert.equal(restoreSave({...up,miloWaitEntries:bad}),null,String(bad));
 assert.equal(restoreSave({...miloWaitSave(),miloWaitEntries:miloWaitSave().entries.length}),null);assert.ok(restoreSave(up));assert.deepEqual(upgradeLivingSave(up),up);
});
test('Milos carried materials remain in the stores on the first travel after adoption',()=>{
 let old=miloWaitSave();old=placementStep(old,p([e({kind:'move',target:'hammer',place:'milo'})]));old=placementStep(old,companyProposal('stay'));let save=upgradeLivingSave(old);assert.equal(restoreSave(save)!.things.find(t=>t.id==='hammer')!.room,1);save=placementStep(save,departureProposal(restoreSave(save)!,2));const w=restoreSave(save)!;assert.equal(w.things.find(t=>t.id==='hammer')!.room,1);assert.equal(w.things.find(t=>t.id==='hammer')!.place,'milo');assert.equal(checkProposal(w,p([e({kind:'move',target:'hammer',place:'player'})])).ok,false);
});
test('the actual AI answer leaves alone after an old wait with no duplicate instruction',()=>{
 const save=live.save as unknown as Save,plan=live.proposal as Proposal,before=restoreSave(save)!;assert.ok(before.miloWaiting);assert.equal(plan.effects.length,1);assert.equal(plan.effects[0].kind,'travel');const next=placementStep(save,plan),after=restoreSave(next)!;assert.equal(after.turn,before.turn+1);assert.equal(after.room,2);assert.equal(after.miloWaiting?.room,1);assert.equal(after.things.find(t=>t.id==='milo')!.room,1);assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))),after);
});
