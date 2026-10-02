import test from 'node:test';
import assert from 'node:assert/strict';
import captured from './fixtures/seal-handover-live.json';
import {restoreSave,checkProposal,type Save,type Proposal} from '../app/living-dungeon/journey/engine';
import {placementStep} from './fixtures/object-placement';
import {sealAuthority} from '../app/living-dungeon/journey/heart-rules';
import {itemOwner} from '../app/living-dungeon/journey/item-agreements';
test('captured live AI handover resolves and reloads without inventing a gift or universal permission',()=>{
 const save=structuredClone(captured.save)as unknown as Save,before=restoreSave(save)!,p=captured.reply.proposal as Proposal;
 assert.equal(captured.text,'take seal from overseer');assert.equal(captured.conversation.selected,'office-register');assert.equal(checkProposal(before,p).ok,true);
 const next=placementStep(save,p),after=restoreSave(JSON.parse(JSON.stringify(next)))!;
 assert.equal(after.things.find(t=>t.id==='control-seal')!.place,'player');assert.equal(itemOwner(after,'control-seal'),'overseer');assert.equal(sealAuthority(after),true);
 assert.equal(after.turn,before.turn+1);assert.deepEqual(after.combat,before.combat);assert.deepEqual(after.living!.debts,before.living!.debts);assert.deepEqual(after.things.find(t=>t.id==='overseer')!.tags,before.things.find(t=>t.id==='overseer')!.tags);assert.deepEqual(next.entries.slice(0,save.entries.length),save.entries);
});
