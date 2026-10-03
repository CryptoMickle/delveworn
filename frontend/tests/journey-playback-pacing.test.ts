import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import baseline from '../../audit/living-dungeon-playback-2026-10-03/baseline.json';
import captured from './fixtures/creative-materials-live.json';
import {restoreSave,resolve,type Save,type Proposal} from '../app/living-dungeon/journey/engine';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {beatDuration,preparationGroup,type RoomBeat} from '../app/living-dungeon/journey/room-events';
import {walkDuration} from '../app/living-dungeon/journey/navigation';
import {placementStep} from './fixtures/object-placement';
import {newLivingSave} from '../app/living-dungeon/journey/engine';
import {loan,effect,proposal} from './fixtures/journey';

for(let i=0;i<captured.records.length;i++)test(`captured playback ${i+1} preserves world and journal while routine waits shrink`,()=>{
 const record=captured.records[i],save=record.save as unknown as Save,raw=JSON.stringify(save),p=record.reply.proposal as Proposal,w=restoreSave(save)!;
 const outcome=resolve(w,p,0),moment=stageRoomTurn(w,p,outcome),total=moment.beats.reduce((sum,beat)=>sum+beatDuration(beat),0);
 const after=restoreSave(placementStep(save,p))!;
 assert.equal(createHash('sha256').update(JSON.stringify(after)).digest('hex'),baseline.measurements[i].worldHash);
 assert.equal(JSON.stringify(save),raw);
 if(i<3)assert.ok(total<=baseline.measurements[i].calculatedPlaybackMs*.7,`${total} exceeds the 30% reduction goal`);
 for(const beat of moment.beats){
  if(beat.route)assert.equal(beatDuration(beat),walkDuration(beat.route)+40);
  if(beat.kind==='craft')assert.equal(beatDuration(beat),1800);
  if(beat.preparation){assert.equal(beat.kind,'transfer');assert.ok(beat.item);assert.equal(beatDuration(beat),500);}
 }
});
test('dialogue, injury, failure, report and interruption keep their reading time',()=>{
 const base={target:'gary',name:'Gary',point:{left:50,top:50},text:'An important change.'};
 for(const kind of ['damage','miss','report','craft'] as const)assert.equal(beatDuration({...base,kind}),1800);
 for(const kind of ['speech','interrupted'] as const){assert.equal(beatDuration({...base,kind}),3500);assert.equal(beatDuration({...base,kind,text:'A'.repeat(200)}),7600);}
});
test('a real handover still follows the actor and is never treated as ingredient gathering',()=>{
 const w=restoreSave(newLivingSave())!,outcome=resolve(w,loan,0),moment=stageRoomTurn(w,loan,outcome);
 const handover=moment.beats.findIndex(beat=>beat.kind==='transfer'&&beat.target==='key');
 assert.ok(handover>0);assert.ok(moment.beats.slice(0,handover).some(beat=>beat.route));
 assert.equal(moment.beats[handover].preparation,undefined);assert.equal(preparationGroup(moment.beats,handover),false);
 assert.deepEqual(moment.beats.filter(beat=>beat.kind==='speech').map(beat=>beat.text),loan.effects.filter(e=>e.kind==='say').map(e=>e.text));
});
test('preparation groups stop at consequential changes and never relabel another actor',()=>{
 const base={name:'Thing',point:{left:50,top:50},text:'Visible receipt.'};
 const beats:RoomBeat[]=[{...base,kind:'approach',target:'player'},{...base,kind:'transfer',target:'wood',preparation:true},{...base,kind:'approach',target:'player'},{...base,kind:'craft',target:'made-1'},{...base,kind:'approach',target:'gary'},{...base,kind:'transfer',target:'cloth',preparation:true}];
 assert.deepEqual(beats.map((_,i)=>preparationGroup(beats,i)),[true,true,true,false,false,true]);
 const w=restoreSave(newLivingSave())!,p=proposal([effect({kind:'say',target:'gary',text:'I see you.'})]);
 assert.ok(stageRoomTurn(w,p,resolve(w,p,0)).beats.every(beat=>!beat.preparation));
});
