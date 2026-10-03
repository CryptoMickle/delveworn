import test from 'node:test';
import assert from 'node:assert/strict';
import {checkProposal,restoreSave,travelProposal,type World} from '../app/living-dungeon/journey/engine';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {vitality} from '../app/living-dungeon/journey/combat';
import {openingAtStores,openingApply,openingTake} from './fixtures/opening-playthrough';
import {effect as e,proposal as p,wait} from './fixtures/journey';
const item=(world:World,id:string)=>world.things.find(t=>t.id===id)!;
const repair=(material='stores-boards')=>p([e({kind:'repair',target:'stores-door',materials:[material]})]);
const screen=p([e({kind:'craft',materials:['stores-boards','cloth'],name:'Travelling privacy screen',text:'The finite ramp boards support the old cloak.',traits:['wooden','cloth','portable','barrier'],place:'player'})]);
for(const method of ['loan','improvised-tool','combat'] as const)test(`${method} rescues Milo and reaches Kevin through its own recorded consequences`,()=>{
 const save=openingAtStores(method),world=restoreSave(save)!;
 assert.equal(save.version,16);assert.equal(world.room,1);assert.equal(item(world,'milo').tags.includes('bound'),false);
 assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),world);
 const memory=readJourney(save)!.memory;assert.ok(memory.events.some(event=>event.kind==='travel'));
 if(method==='loan') {assert.equal(vitality(world,'gary').health,12);assert.equal(item(world,'key').place,'gary');assert.ok(world.agreements.some(a=>a.condition==='return-key'&&a.status==='kept'));}
 if(method==='improvised-tool') {assert.equal(item(world,'key').place,'gary');assert.equal(vitality(world,'gary').health,12);assert.ok(world.living!.links.some(link=>link.target==='gary'&&link.material==='rope'));assert.ok(world.things.some(t=>t.name==='Bell-backed pry handle'));assert.equal(world.agreements.length,0);}
 if(method==='combat') {assert.ok(vitality(world,'gary').health<12);assert.ok(vitality(world,'player').health<24);assert.ok(world.combat!.surrendered.includes('gary'));assert.equal(world.agreements.length,0);}
});
test('one finite board set cannot support the ramp and a screen at the same time; changing plans preserves its cost',()=>{
 let save=openingApply(openingAtStores(),openingTake('hammer'));save=openingApply(save,repair());
 let world=restoreSave(save)!;assert.ok(world.attachments.some(a=>a.material==='stores-boards'&&a.target==='stores-door'));
 assert.equal(checkProposal(world,screen).ok,false);
 save=openingApply(save,p([e({kind:'detach',target:'stores-boards'})]));world=restoreSave(save)!;
 assert.ok(item(world,'stores-door').tags.includes('broken'));assert.equal(item(world,'stores-boards').place,'player');
 save=openingApply(save,screen);world=restoreSave(save)!;
 assert.equal(world.things.some(t=>t.id==='stores-boards'),false);assert.ok(world.things.some(t=>t.name==='Travelling privacy screen'));
 assert.equal(checkProposal(world,repair()).ok,false);
 // A spare deliberately carried from the previous room allows the player's own workaround.
 save=openingApply(save,repair('planks'));world=restoreSave(save)!;
 assert.ok(world.attachments.some(a=>a.material==='planks'&&a.target==='stores-door'));assert.ok(item(world,'stores-door').tags.includes('open'));
 save=openingApply(save,travelProposal(world,2));save=openingApply(save,travelProposal(restoreSave(save)!,1));world=restoreSave(save)!;
 assert.equal(world.things.some(t=>t.id==='stores-boards'),false);assert.equal(world.things.filter(t=>t.name==='Travelling privacy screen').length,1);
 assert.ok(world.attachments.some(a=>a.material==='planks'&&a.target==='stores-door'));
});
test('the new opening, consequences and material choices replay after journal packing',()=>{
 let save=openingApply(openingAtStores(),openingTake('hammer'));save=openingApply(save,repair());
 for(let i=0;i<60;i++)save.entries.push({proposal:wait,roll:0});
 const before=restoreSave(save),memory=readJourney(save)!.memory,packed=compactSave(save);assert.ok(packed.archive);
 assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(packed))),before);assert.deepEqual(readJourney(packed)!.memory,memory);
});
