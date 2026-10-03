import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,resolve,type Save,type Proposal} from '../app/living-dungeon/journey/engine';
import {npcMotive,npcMotives,NPC_MOTIVE_INSTRUCTIONS} from '../app/living-dungeon/journey/npc-motives';
import {groundedGateToll} from '../app/living-dungeon/journey/gate-toll-interpretation';
import {groundedContext,readJourney} from '../app/living-dungeon/journey/journal-memory';
import live from './fixtures/social-passage-live.json';
const record=live[1],save=record.request.save as unknown as Save;
const world=()=>restoreSave(save)!;
test('Echo has a local interest without adding a mandatory toll, friendship or world mutation',()=>{
 const w=world(),before=JSON.stringify(w),m=npcMotive(w,'echo')!;
 assert.match(m.wants,/authority.*threshold/);assert.match(m.evidence.join(' '),/No report reached Echo/);assert.match(m.evidence.join(' '),/none is a mandatory password/);
 assert.equal(m.offer,null);assert.equal(JSON.stringify(w),before);assert.ok(npcMotives(w).echo);
 assert.match(NPC_MOTIVE_INSTRUCTIONS,/adds no mechanical condition or new fee/);
 w.room=2;assert.equal(npcMotive(w,'echo'),null);w.room=3;delete w.opening;assert.equal(npcMotive(w,'echo'),null);
});
test('Echo motive reads delivered reports, not pending, stopped, private or remote claims',()=>{
 const w=world();w.living!.notes.push({id:'private',turn:w.turn,text:'Echo secretly knows my whole plan.'});
 w.reports=[{id:'x',kind:'fire',detail:'burning',madeAt:1,dueAt:3,status:'pending'}];
 assert.match(npcMotive(w,'echo')!.evidence.join(' '),/No report reached/);
 w.reports[0].status='stopped';assert.match(npcMotive(w,'echo')!.evidence.join(' '),/No report reached/);
 w.reports[0].status='sent';const text=npcMotive(w,'echo')!.evidence.join(' ');
 assert.match(text,/actually delivered reports about fire/);assert.doesNotMatch(text,/secretly|whole plan|promise.*broken/);
 assert.equal(groundedContext(w,readJourney(save)!.memory,'What does Echo want?').npcMotives.echo.wants,npcMotive(w,'echo')!.wants);
});
test('successful and refused payment remain distinct; paid service cannot be sold again by motive text',()=>{
 const w=world(),base=groundedGateToll(w,record.reply.proposal as Proposal,record.request.text),p={...base,effects:base.effects.filter(e=>e.kind!=='travel')};
 const yes=resolve(w,p,0),no=resolve(w,p,99);assert.ok(yes.success);assert.equal(no.success,false);
 assert.match(npcMotive(yes.world,'echo')!.evidence.join(' '),/already paid.*actual opening/);assert.match(npcMotive(yes.world,'echo')!.evidence.join(' '),/already open/);
 assert.doesNotMatch(npcMotive(no.world,'echo')!.evidence.join(' '),/already paid|already open/);
 yes.world.things.find(t=>t.id==='echo-door')!.tags=[];assert.match(npcMotive(yes.world,'echo')!.evidence.join(' '),/closing the gate later does not undo/);
});
