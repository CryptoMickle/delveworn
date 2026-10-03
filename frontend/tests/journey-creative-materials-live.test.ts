import test from 'node:test';import assert from 'node:assert/strict';
import captured from './fixtures/creative-materials-live.json';
import {restoreSave,checkProposal,type Save,type Proposal} from '../app/living-dungeon/journey/engine';
import {placementStep} from './fixtures/object-placement';
import {worksPowered} from '../app/living-dungeon/journey/deep-rules';
import {forgeReady,heatGuard,heartStopped,escapeRoutesOpen} from '../app/living-dungeon/journey/heart-rules';
import {vitality} from '../app/living-dungeon/journey/combat';
const get=(name:string)=>restoreSave(captured.checkpoints.find(c=>c.name===name)!.save as unknown as Save)!;
test('six real creative requests replay without paid calls, invented stock or renamed equipment',()=>{
 assert.equal(captured.records.length,6);assert.equal(captured.providers,7);
 for(const record of captured.records){
  const save=record.save as unknown as Save,p=record.reply.proposal as Proposal,w=restoreSave(save)!;
  assert.equal(record.reply.source,'ai');const checked=checkProposal(w,p);assert.ok(checked.ok,checked.reason);
  const next=placementStep(save,p),after=restoreSave(next)!;
  assert.ok(after.turn>w.turn);assert.deepEqual(next.entries.slice(0,save.entries.length),save.entries);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))),after);
 }
 const works=get('works-reused');assert.equal(worksPowered(works),true);assert.equal(works.things.find(t=>t.id==='spare-cord')!.place,'player');
 assert.equal(works.attachments.some(a=>a.material==='works-spar'&&a.target==='works-sluice'),true);
 const forge=get('foundry-reclaimed');assert.equal(forgeReady(forge),false);assert.equal(heatGuard(forge),true);
 assert.equal(forge.things.filter(t=>t.name==='Cinder paw').length,1);assert.ok(forge.things.some(t=>t.id==='foundry-tongs'));assert.ok(!forge.things.some(t=>t.id==='foundry-metal'));
 assert.equal(heartStopped(get('heart-stopped')),true);assert.equal(heartStopped(get('heart-restarted')),false);assert.equal(escapeRoutesOpen(get('heart-restarted')),true);
 const ending=get('ending');assert.equal(ending.won,true);assert.equal(ending.visited.includes(5),true);assert.equal(ending.visited.includes(6),true);assert.equal(ending.visited.includes(9),true);assert.equal(ending.visited.includes(11),true);
 assert.equal(vitality(ending,'player').health,vitality(ending,'player').max);assert.equal(ending.agreements.some(a=>a.status==='broken'),false);
});
