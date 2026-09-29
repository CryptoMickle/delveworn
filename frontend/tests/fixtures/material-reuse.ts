import assert from 'node:assert/strict';
import {restoreSave} from '../../app/living-dungeon/journey/engine';
import {holdProposal,holdingGate} from '../../app/living-dungeon/journey/milo-help';
import {holdSave,addHoldStep} from './milo-hold';
import {open,wait} from './journey';
export function heldGateSave(){
 const save=holdSave();
 addHoldStep(save,holdProposal('rope','door'));
 for(let i=0;i<15&&restoreSave(save)!.helper?.phase!=='holding';i++)addHoldStep(save,wait);
 assert.equal(restoreSave(save)!.helper?.phase,'holding');
 addHoldStep(save,open('door'));assert.equal(holdingGate(restoreSave(save)!),true);return save;
}
