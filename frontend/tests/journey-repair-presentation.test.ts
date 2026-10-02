import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,aiContext,newLivingSave,travelProposal} from '../app/living-dungeon/journey/engine';
import {repairDescription,repairSupplies,loadingRampState} from '../app/living-dungeon/journey/repair-description';
import {chapterStartingIdeas} from '../app/living-dungeon/journey/chapter-ideas';
import {chosenRepairSave,fitRepair} from './fixtures/chosen-repair';
import {expandedStep} from './fixtures/expanded-journey';
import {effect as e,proposal as p,loan} from './fixtures/journey';

test('ramp inspection, art and AI facts follow the fitted part, removal and rope crossing',()=>{
  let save=chosenRepairSave();
  const initial=restoreSave(save)!,before=JSON.stringify(initial),ramp=initial.things.find(t=>t.id==='stores-door')!;
  assert.equal(loadingRampState(initial),'broken');
  assert.match(repairDescription(initial,ramp)!,/separate intact metal tool/);
  assert.match(chapterStartingIdeas(initial)![0],/collapsed ramp/);
  assert.equal(JSON.stringify(initial),before);
  save=expandedStep(save,fitRepair('stores-door','stores-boards','hammer'));
  let w=restoreSave(save)!;
  assert.equal(loadingRampState(w),'repaired');
  assert.match(repairDescription(w,w.things.find(t=>t.id==='stores-door')!)!,/Fitted part: Spare ramp boards/);
  assert.match(chapterStartingIdeas(w)![0],/repaired ramp/);
  assert.match(aiContext(w).things.find(t=>t.id==='stores-door')!.description,/loading ramp is repaired/);
  save=expandedStep(save,p([e({kind:'detach',target:'stores-boards'})]));
  w=restoreSave(save)!;assert.equal(loadingRampState(w),'broken');
  // A real bold climbing attempt retains a broken platform with a secured line.
  save=expandedStep(newLivingSave(),loan);
  save=expandedStep(save,p([e({kind:'move',target:'rope',place:'player'}),e({kind:'unshackle',target:'milo',materials:['key']})]));
  save=expandedStep(save,p([e({kind:'move',target:'key',place:'gary'}),e({kind:'tag',target:'door',tag:'open',enabled:true})]));
  save=expandedStep(save,travelProposal(restoreSave(save)!,1));
  save=expandedStep(save,p([e({kind:'climb',target:'stores-door',materials:['rope']})],{risk:'bold'}));
  w=restoreSave(save)!;
  assert.equal(loadingRampState(w),'rope');
  assert.match(repairDescription(w,w.things.find(t=>t.id==='stores-door')!)!,/still collapsed/);
  assert.match(chapterStartingIdeas(w)![0],/climbing line/);
});
test('repair suggestions exclude occupied and broken parts and distinguish part from tool',()=>{
  const w=restoreSave(chosenRepairSave())!;
  const supplies=repairSupplies(w,'stores-door');
  assert.ok(supplies.parts.some(t=>t.id==='stores-boards'));
  assert.ok(supplies.tools.some(t=>t.id==='hammer'));
  assert.ok(!supplies.tools.some(t=>t.id==='stores-boards'));
  w.things.find(t=>t.id==='hammer')!.tags.push('broken');
  w.attachments.push({material:'stores-boards',target:'stores-door',mode:'brace'});
  const unavailable=repairSupplies(w,'stores-door');
  assert.ok(!unavailable.tools.some(t=>t.id==='hammer'));
  assert.ok(!unavailable.parts.some(t=>t.id==='stores-boards'));
});
