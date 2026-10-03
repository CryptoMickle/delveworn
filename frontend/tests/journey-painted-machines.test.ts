import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,resolve,travelProposal,type World} from '../app/living-dungeon/journey/engine';
import {machineArtState} from '../app/living-dungeon/journey/machine-art-state';
import {paintedMaterial} from '../app/living-dungeon/journey/painted-material';
import {worksPowered} from '../app/living-dungeon/journey/deep-rules';
import {heartSave} from './fixtures/heart-journey';
import {expandedStep} from './fixtures/expanded-journey';
import {effect as e,proposal as p} from './fixtures/journey';
import {craftSave,buildScreen,buildLure} from './fixtures/craft-sequence';
import {newHeartSave} from '../app/living-dungeon/journey/side-trip';
const art=(w:World,id:string)=>machineArtState(w.things.find(t=>t.id===id)!,w)!;
const step=(w:World,...effects:Parameters<typeof e>[0][])=>resolve(w,p(effects.map(e)),0).world;

test('repaired waterworks lose power when a real support is reclaimed; display never mutates replay',()=>{
 let save=heartSave(8);save=expandedStep(save,travelProposal(restoreSave(save)!,6));
 let w=restoreSave(save)!;
 assert.equal(art(w,'works-pump').state,'broken');
 w=step(w,{kind:'repair',target:'works-pump',materials:['works-timber']});
 assert.equal(art(w,'works-pump').state,'idle');assert.equal(worksPowered(w),false);
 w=step(w,{kind:'tag',target:'works-sluice',tag:'open',enabled:true},{kind:'brace',target:'works-sluice',materials:['works-spar']});
 assert.equal(art(w,'works-pump').state,'powered');assert.equal(art(w,'works-sluice').state,'open');
 w=step(w,{kind:'detach',target:'works-spar'});
 assert.equal(worksPowered(w),false);assert.equal(art(w,'works-pump').state,'idle');assert.equal(art(w,'works-sluice').state,'closed');
 w=step(w,{kind:'detach',target:'works-timber'});assert.equal(art(w,'works-pump').state,'broken');
 const before=JSON.stringify(w);for(const t of w.things){machineArtState(t,w);paintedMaterial(t,w.living?.functions[t.id]);}assert.equal(JSON.stringify(w),before);
});

test('registered authority is not confused with a carried seal; removing it changes the picture',()=>{
 let w=restoreSave(heartSave(10))!;
 w=resolve(w,p([e({kind:'agreement',name:'handover',target:'overseer',materials:['control-seal']})],{risk:'uncertain'}),0).world;
 assert.equal(w.things.find(t=>t.id==='control-seal')!.place,'player');assert.equal(art(w,'office-register').state,'empty');
 w=step(w,{kind:'brace',target:'office-register',materials:['control-seal']});assert.equal(art(w,'office-register').state,'registered');
 w=step(w,{kind:'detach',target:'control-seal'});assert.equal(art(w,'office-register').state,'empty');
 w=step(w,{kind:'brace',target:'office-register',materials:['control-seal']});
 // A damaged fitted seal cannot display an active order even on imported worlds.
 w.things.find(t=>t.id==='control-seal')!.tags.push('broken');assert.equal(art(w,'office-register').state,'empty');
});

test('forge, water and repair parts describe independent physical states',()=>{
 let w=restoreSave(heartSave(9))!;
 assert.equal(art(w,'foundry-basin').state,'dry');assert.equal(art(w,'foundry-forge').state,'broken');
 w=step(w,{kind:'move',target:'foundry-tongs',place:'player'},{kind:'pour',target:'foundry-basin',materials:['foundry-water']});
 assert.equal(art(w,'foundry-basin').state,'filled');assert.equal(art(w,'foundry-forge').state,'broken');
 w=step(w,{kind:'repair',target:'foundry-forge',materials:['foundry-patch']});assert.equal(art(w,'foundry-forge').state,'ready');
 w=step(w,{kind:'detach',target:'foundry-patch'});assert.equal(art(w,'foundry-forge').state,'broken');assert.equal(art(w,'foundry-basin').state,'filled');
});

test('escape routes and reversible or permanent shutdown never share the same artwork state',()=>{
 let w=restoreSave(newHeartSave())!;w.room=11;
 const seal=w.things.find(t=>t.id==='control-seal')!;seal.place='player';seal.room='party';
 assert.equal(art(w,'heart-manifold').state,'closed');assert.equal(art(w,'heart-governor').state,'running');
 w=step(w,{kind:'tag',target:'heart-manifold',tag:'open',enabled:true});
 assert.equal(art(w,'heart-manifold').state,'open');assert.equal(art(w,'heart-governor').state,'running');
 w=step(w,{kind:'tag',target:'heart-governor',tag:'open',enabled:false});assert.equal(art(w,'heart-governor').state,'stopped');
 w=step(w,{kind:'tag',target:'heart-governor',tag:'open',enabled:true});assert.equal(art(w,'heart-governor').state,'running');
 w.things.find(t=>t.id==='heart-governor')!.tags=['metal','broken'];assert.equal(art(w,'heart-governor').state,'broken');assert.equal(art(w,'heart-manifold').state,'open');
});

test('painted constructions follow real materials, keep player names and distinguish solid barriers',()=>{
 for(const plan of [buildScreen(),buildLure()]){
  const w=resolve(restoreSave(craftSave())!,plan,0).world,t=w.things.find(t=>t.id.startsWith('made-'))!;
  const functions=w.living!.functions[t.id],before=JSON.stringify(t),asset=paintedMaterial(t,functions);
  assert.equal(asset,functions.includes('lure')?'bell-lure':'improvised-screen');
  assert.equal(paintedMaterial({...t,name:'My peculiar invention'},functions),asset);assert.equal(JSON.stringify(t),before);
  if(functions.includes('screen'))assert.equal(paintedMaterial({...t,tags:t.tags.filter(tag=>tag!=='cloth')},functions),'timber-barrier');
 }
});

test('damage on a basin remains explicit without inventing a loss of stored cooling',()=>{
 const w=restoreSave(newHeartSave())!,t=w.things.find(t=>t.id==='foundry-basin')!;
 t.tags.push('broken','wet');const before=JSON.stringify(w);
 assert.match(machineArtState(t,w)!.label,/Damaged/);assert.equal(machineArtState(t,w)!.state,'filled');assert.equal(JSON.stringify(w),before);
});
