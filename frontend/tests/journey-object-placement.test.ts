import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import historical from './fixtures/journey-v9-agreements.json';
import {restoreSave,resolve,checkProposal,newSave,walkingSave,travelProposal,type World} from '../app/living-dungeon/journey/engine';
import {placementSave,placementStep,placePlan} from './fixtures/object-placement';
import {effect as e,proposal as p,wait} from './fixtures/journey';
import {roomLayout,sceneLocation} from '../app/living-dungeon/journey/scene-layout';
import {floorDistance,walkRoute} from '../app/living-dungeon/journey/navigation';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {screened} from '../app/living-dungeon/journey/living-world';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {helperProposal} from '../app/living-dungeon/journey/milo-help';
const thing=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
const screen=(w:World)=>w.things.find(t=>t.tags.includes('barrier'))!;
const point=(w:World,id:string)=>roomLayout(w).pointFor(id);
for(const f of historical)test(`historical v9 world unchanged by placement: ${f.name}`,()=>assert.equal(createHash('sha256').update(JSON.stringify(restoreSave(f.save))).digest('hex'),f.worldHash));

test('a screen goes between actual feet and protects the player; moving away does not move the screen',()=>{
 const save=placementSave(),before=restoreSave(save)!,id=screen(before).id,plan=placePlan(id,['player','gary'],'between');
 assert.equal(checkProposal(before,plan).ok,true);const next=placementStep(save,plan),after=restoreSave(next)!;
 assert.ok(screened(after));assert.equal(after.turn,before.turn+1);assert.equal(screen(after).room,0);assert.deepEqual(point(after,id),screen(after).position);assert.match(sceneLocation(after,screen(after)),/On the floor/);
 assert.equal(walkRoute(after,screen(after).position!),null,'cannot walk through its base');
 const moved=restoreSave(walkingSave(next,{left:88,top:82}))!;assert.deepEqual(point(moved,id),point(after,id));assert.equal(screened(moved),false);assert.equal(moved.turn,after.turn);
 assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))),after);
});

test('a loose item is collected, carried and visibly dropped even within the same zone',()=>{
 let save=placementStep(placementSave(),placePlan('bell',['door']));
 const before=restoreSave(save)!,plan=placePlan('bell',['milo']),result=resolve(before,plan,0),after=result.world;
 const beats=stageRoomTurn(before,plan,result).beats;
 const pick=beats.findIndex(b=>b.kind==='transfer'&&b.target==='bell'&&b.item?.place==='player');
 const drop=beats.findIndex(b=>b.kind==='transfer'&&b.target==='bell'&&b.item?.position);
 assert.ok(pick>=0);assert.ok(drop>pick);assert.ok(beats.slice(pick+1,drop).some(b=>b.kind==='approach'));
 for(const beat of beats.slice(pick,drop))assert.equal(thing(beat.frame!,'bell').position,undefined);
 assert.deepEqual(point(beats[drop].frame!,'bell'),point(after,'bell'));
 save=placementStep(save,plan);assert.ok(JSON.stringify(readJourney(save)).includes('placed Brass bell beside Milo'));
});

test('same-zone placements generate a receipt and clearing carries cannot resurrect old coordinates',()=>{
 const save=placementStep(placementSave(),placePlan('bell',['door'])),before=restoreSave(save)!;
 // Gary and the door are both on the gate side, but are different physical anchors.
 const plan=placePlan('bell',['gary']),out=resolve(before,plan,0);
 assert.equal(thing(before,'bell').place,thing(out.world,'bell').place);
 assert.ok(stageRoomTurn(before,plan,out).beats.some(b=>b.kind==='transfer'&&b.item?.position));
 const picked=placementStep(placementStep(save,plan),p([e({kind:'move',target:'bell',place:'player'})]));assert.equal(thing(restoreSave(picked)!,'bell').position,undefined);
 const oldZone=restoreSave(placementStep(picked,p([e({kind:'move',target:'bell',place:'gate'})])))!;assert.equal(thing(oldZone,'bell').position,undefined);
});

test('screens and sounds keep their exact positions across two consecutive rooms and backtracking',()=>{
 let save=placementSave(1),w=restoreSave(save)!;const id=screen(w).id;
 save=placementStep(save,placePlan(id,['player','kevin'],'between'));
 const first=screen(restoreSave(save)!).position;assert.ok(first);
 save=placementStep(save,p([e({kind:'move',target:id,place:'player'}),e({kind:'move',target:'hammer',place:'player'}),e({kind:'repair',target:'stores-door',materials:['stores-boards']})]));
 save=placementStep(save,travelProposal(restoreSave(save)!,2));save=walkingSave(save,{left:18,top:80});
 save=placementStep(save,placePlan(id,['player','witness'],'between'));w=restoreSave(save)!;assert.ok(screened(w));
 const second=screen(w).position;assert.notDeepEqual(second,first);
 save=placementStep(save,placePlan('bell',['archive-door']));const bellPoint=thing(restoreSave(save)!,'bell').position!;
 save=placementStep(save,p([e({kind:'sound',target:'bell'})],{risk:'uncertain'}));w=restoreSave(save)!;
 assert.deepEqual(w.lastSound!.point,bellPoint);assert.ok(floorDistance(point(w,'witness'),bellPoint)<=11.1);
 const returned=placementStep(save,travelProposal(w,1));assert.deepEqual(screen(restoreSave(returned)!).position,second);
 const back=restoreSave(placementStep(returned,travelProposal(restoreSave(returned)!,2)))!;assert.deepEqual(point(back,id),second);assert.deepEqual(point(back,'bell'),bellPoint);
});

test('placement cannot conjure, teleport fixtures, steal directly, duplicate attached material or invent anchors',()=>{
 const w=restoreSave(placementSave())!;
 for(const plan of [placePlan('door',['milo']),placePlan('gary',['milo']),placePlan('key',['milo']),placePlan('bell',['kevin']),placePlan('bell',['bell']),placePlan('bell',['player','player'],'between'),placePlan('bell',['player'],'between')])assert.equal(checkProposal(w,plan).ok,false,JSON.stringify(plan));
 const tied=resolve(w,p([e({kind:'connect',target:'bell',materials:['rope']})]),0).world;
 assert.equal(checkProposal(tied,placePlan('bell',['milo'])).ok,false);assert.equal(checkProposal(tied,placePlan('rope',['milo'])).ok,false);
 assert.equal(checkProposal(restoreSave(newSave())!,placePlan('bell',['milo'])).ok,false);
 const blocked=structuredClone(w);thing(blocked,'player').tags.push('bound');
 assert.equal(checkProposal(blocked,placePlan('bell',['door'])).ok,false);
});

test('water, ownership and helper cancellation remain explicit; anchor does not steal a reserved material',()=>{
 const base=placementSave(),before=restoreSave(base)!,water=thing(before,'water-jug').water;
 const dropped=placementStep(base,placePlan('water-jug',['door'])),w=restoreSave(dropped)!;
 assert.equal(thing(w,'water-jug').water,water);assert.deepEqual(w.agreements,before.agreements);assert.deepEqual(w.living!.gifts,before.living!.gifts);
 const job=placementStep(dropped,helperProposal('bring','water-jug'));
 const taken=restoreSave(placementStep(job,placePlan('water-jug',['milo'])))!;assert.equal(taken.helper!.status,'cancelled');assert.ok(thing(taken,'water-jug').position);
 const merelyAnchor=restoreSave(placementStep(job,placePlan('bell',['water-jug'])))!;assert.notEqual(merelyAnchor.helper!.status,'cancelled');
});

test('failed risky placement leaves the item in hand, never at an unearned destination',()=>{
 let w=restoreSave(placementSave())!;const id=screen(w).id;
 w=resolve(w,p([e({kind:'tag',target:id,tag:'burning',enabled:true})],{risk:'bold'}),0).world;
 const safe=placePlan(id,['door']);assert.equal(checkProposal(w,safe).ok,false);
 const risky={...safe,risk:'bold' as const};assert.equal(checkProposal(w,risky).ok,true);
 const out=resolve(w,risky,99);assert.equal(out.success,false);assert.equal(thing(out.world,id).position,undefined);assert.equal(thing(out.world,id).place,'player');
});

test('packed histories replay positions rather than accepting arbitrary snapshots',()=>{
 let save=placementStep(placementSave(),placePlan('bell',['door']));save={...save,entries:[...save.entries,...Array.from({length:50},()=>({proposal:wait,roll:0}))]};
 const packed=compactSave(save);assert.ok(packed.archive);assert.deepEqual(restoreSave(packed),restoreSave(save));
 const plan=placePlan('bell',['door']);(plan.effects[0] as unknown as Record<string,unknown>).position={left:44,top:50};
 assert.equal(checkProposal(restoreSave(save)!,plan).ok,false);
});


test('failed collection shows one pickup and no successful drop, and a bound watcher cannot follow a placed sound',()=>{
 let save=placementStep(placementSave(),placePlan('bell',['door']));const before=restoreSave(save)!;
 const risky={...placePlan('bell',['milo']),risk:'uncertain' as const},result=resolve(before,risky,99);
 assert.equal(result.success,false);const beats=stageRoomTurn(before,risky,result).beats.filter(b=>b.kind==='transfer'&&b.target==='bell');
 assert.equal(beats.length,1);assert.equal(beats[0].item!.place,'player');assert.equal(thing(result.world,'bell').position,undefined);
 save=placementStep(save,p([e({kind:'tag',target:'gary',tag:'bound',enabled:true,materials:['rope']})],{risk:'bold'}));
 const w=restoreSave(save)!,feet=point(w,'gary'),out=resolve(w,p([e({kind:'sound',target:'bell'})],{risk:'uncertain'}),0);
 assert.deepEqual(point(out.world,'gary'),feet);assert.deepEqual(out.world.lastSound!.point,thing(w,'bell').position);
});


test('a cord anchor resolves to the attached sound source, not the cords old zone',()=>{
 let save=placementStep(placementSave(),placePlan('bell',['door']));
 save=placementStep(save,p([e({kind:'connect',target:'bell',materials:['rope']})]));
 const w=restoreSave(save)!,out=resolve(w,placePlan('water-jug',['rope']),0);
 assert.ok(floorDistance(point(out.world,'water-jug'),point(w,'bell'))<=19.1);
 assert.deepEqual(out.world.living!.links,w.living!.links);assert.equal(thing(out.world,'water-jug').water,2);
});
