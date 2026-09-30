import test from 'node:test';
import assert from 'node:assert/strict';
import captured from './fixtures/journey-heart-live.json';
import {restoreSave,resolve,checkProposal,travelProposal,type Proposal} from '../app/living-dungeon/journey/engine';
import {heatGuard,sealAuthority,escapeRoutesOpen,heartStopped} from '../app/living-dungeon/journey/heart-rules';
import {heartSave} from './fixtures/heart-journey';
import {expandedStep} from './fixtures/expanded-journey';
import {effect as e,proposal as p,open} from './fixtures/journey';

const craft=captured[0].proposal as Proposal,gift=captured[1].proposal as Proposal,controls=captured[2].proposal as Proposal;
function readyForge(){
 let save=heartSave(9);
 for(const action of [p([e({kind:'move',target:'foundry-tongs',place:'player'})]),p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]),p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})])])save=expandedStep(save,action);
 return save;
}
test('captured live Foundry interpretation creates physical protection without consuming its working tools',()=>{
 const before=restoreSave(readyForge())!,hammer=structuredClone(before.things.find(t=>t.id==='hammer'));
 assert.ok(checkProposal(before,craft).ok);
 const after=resolve(before,craft,0).world;assert.ok(heatGuard(after));
 assert.deepEqual(after.things.find(t=>t.id==='hammer'),hammer);
 assert.equal(after.things.find(t=>t.id==='foundry-tongs')?.place,'player');
 assert.ok(!after.things.some(t=>t.id==='foundry-metal'));assert.ok(!after.things.some(t=>t.id==='foundry-cloth'));
});
test('captured live Office interpretation delivers a gift on success, with no ownership or permission on failure',()=>{
 const before=restoreSave(heartSave(10))!;assert.ok(checkProposal(before,gift).ok);
 const success=resolve(before,gift,0);assert.ok(success.success);assert.ok(sealAuthority(success.world));
 assert.equal(success.world.things.find(t=>t.id==='control-seal')?.place,'player');
 assert.equal(success.world.living?.gifts?.['control-seal']?.from,'overseer');
 assert.deepEqual(success.world.living?.debts,before.living?.debts);
 const failed=resolve(before,gift,99);assert.equal(failed.success,false);assert.equal(sealAuthority(failed.world),false);assert.equal(failed.world.things.find(t=>t.id==='control-seal')?.place,'overseer');
 assert.ok(!failed.changes.some(line=>line.includes('Very well. Take the seal')));
});
test('captured live Heart interpretation changes both real controls and can be reversed independently',()=>{
 let save=expandedStep(readyForge(),craft);save=expandedStep(save,open('foundry-exit'));save=expandedStep(save,travelProposal(restoreSave(save)!,11));
 const before=restoreSave(save)!;assert.ok(checkProposal(before,controls).ok);
 const after=restoreSave(expandedStep(save,controls))!;assert.ok(escapeRoutesOpen(after));assert.ok(heartStopped(after));assert.ok(!after.things.find(t=>t.id==='heart-governor')?.tags.includes('broken'));
 const restart=captured[3].proposal as Proposal;assert.ok(checkProposal(after,restart).ok);
 const restarted=resolve(after,restart,0).world;
 assert.equal(heartStopped(restarted),false);assert.ok(escapeRoutesOpen(restarted));
 assert.ok(restarted.things.find(t=>t.id==='heart-exit')?.tags.includes('open'));
});
