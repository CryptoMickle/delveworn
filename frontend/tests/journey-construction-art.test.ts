import test from 'node:test';import assert from 'node:assert/strict';
import {restoreSave,resolve,type Thing} from '../app/living-dungeon/journey/engine';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {displayPropShape,displayPropSize,propShape,loosePropSize} from '../app/living-dungeon/journey/prop-shape';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {craftSave,buildScreen,buildLure} from './fixtures/craft-sequence';
import {placementStep} from './fixtures/object-placement';
import {effect as e,proposal as p} from './fixtures/journey';
const lever=()=>p([e({kind:'craft',materials:['planks','bell'],name:'Improvised lever',traits:['wooden','metal','tool','portable'],text:'Metal fixed to a wooden shaft.',place:'player'}),e({kind:'place',target:'$craft:1',name:'near',materials:['milo']})]);
for(const room of [0,2]) for(const shape of ['screen','lure','lever'] as const)test(`${shape} uses real recipe in room ${room+1}, including creation, placement and reload`,()=>{
 const save=craftSave(room),w=restoreSave(save)!,plan=shape==='screen'?buildScreen(room?'witness':'gary'):shape==='lure'?buildLure(room?'archive-door':'door'):lever();
 const result=resolve(w,plan,0),out=result.world,item=out.things.find(t=>t.id.startsWith('made-'))!,before=JSON.stringify(out),layout=roomLayout(out);
 assert.ok(result.success);assert.ok(item);assert.equal(displayPropShape(item,out.living!.functions[item.id]),shape);
 const beats=stageRoomTurn(w,plan,result).beats.filter(b=>['craft','transfer'].includes(b.kind)&&b.item?.id===item.id);assert.ok(beats.some(b=>b.kind==='craft'));assert.ok(beats.some(b=>b.kind==='transfer'));
 for(const beat of beats) assert.equal(displayPropShape(beat.item!,beat.frame?.living?.functions[item.id]),shape);
 const loaded=restoreSave(JSON.parse(JSON.stringify(placementStep(save,plan))))!;assert.equal(displayPropShape(loaded.things.find(t=>t.id===item.id)!,loaded.living!.functions[item.id]),shape);
 assert.equal(displayPropShape({...item,name:'A completely different name'},out.living!.functions[item.id]),shape);
 assert.equal(JSON.stringify(out),before);assert.deepEqual(roomLayout(out).points,layout.points);assert.deepEqual(roomLayout(out).navigationFloor,layout.navigationFloor);
 const broken={...item,tags:[...item.tags,'broken'] as Thing['tags']};assert.equal(displayPropShape(broken,out.living!.functions[item.id]),shape);
 const consumed=resolve(out,p([e({kind:'consume',target:item.id})]),0).world;assert.equal(consumed.things.some(t=>t.id===item.id),false);
});
test('names cannot invent functions, and artwork sizing does not alter the historic navigation silhouette',()=>{
 const rope:Thing={id:'made-example',name:'Golden bell lure',description:'A name is not a capability.',kind:'object',room:0,place:'entry',tags:['metal','flexible','portable']};
 assert.equal(displayPropShape(rope),'rope');assert.equal(propShape(rope),'rope');assert.deepEqual(loosePropSize(rope),{height:42,aspect:1.1});
 assert.equal(displayPropShape(rope,['lure']),'lure');assert.deepEqual(displayPropSize(rope,['lure']),{height:80,aspect:1.2});assert.deepEqual(loosePropSize(rope),{height:42,aspect:1.1});
 assert.equal(displayPropShape({...rope,tags:['wooden','portable']},['brace']),'brace');
 assert.equal(displayPropShape({...rope,tags:['wooden','barrier','portable']},['brace']),'screen');
});
