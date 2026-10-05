import test from 'node:test';
import assert from 'node:assert/strict';
import { initialWorld, resolve, restoreSave, newLivingSave, type World, type Proposal, type Save } from '../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../app/living-dungeon/journey/side-trip';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { roomLayout } from '../app/living-dungeon/journey/scene-layout';
import { floorDistance } from '../app/living-dungeon/journey/navigation';
import { effect as e, proposal as p, fixture, loan, rescue, wait } from './fixtures/journey';
import { operatorSave, garyOpensGate } from './fixtures/npc-operation';
import { chosenRepairSave, fitRepair } from './fixtures/chosen-repair';
import { interruptedGatePlan } from './fixtures/interrupted-plan';
import captured from './fixtures/opening-gate-sequence-live.json';
import collaborative from './fixtures/milo-collaboration-live.json';
import { helperProposal } from '../app/living-dungeon/journey/milo-help';
import { collaborationPoint } from '../app/living-dungeon/journey/milo-collaboration';
const staged = (world: World, proposal: Proposal, roll = 0) => stageRoomTurn(world, proposal, resolve(world, proposal, roll));
const item = (world: World, id: string) => world.things.find(t => t.id === id)!;

test('the gate receipt belongs to Gary after his checked approach, while the player remains still', () => {
  const world = restoreSave(operatorSave())!, raw = JSON.stringify(world), turn = staged(world, garyOpensGate);
  const gate = turn.beats.find(b => b.kind === 'open')!, gesture = gate.interaction!;
  assert.equal(gesture.kind, 'gate'); assert.equal(gesture.actor, 'gary'); assert.equal(gesture.target, 'door');
  assert.deepEqual(gesture.from, roomLayout(gate.frame!).pointFor('gary'));
  assert.deepEqual(gesture.to, roomLayout(gate.frame!).pointFor('door'));
  assert.ok(floorDistance(gesture.from!, gesture.to!) <= 11.1);
  assert.notDeepEqual(gesture.from, roomLayout(world).pointFor('gary'), 'Use the contact position, not the earlier location.');
  assert.deepEqual(roomLayout(gate.frame!).pointFor('player'), roomLayout(world).pointFor('player'));
  assert.equal(JSON.stringify(world), raw);
});

test('Gary unlocking Milo uses Gary and his actual key without showing a player handover', () => {
  const world = restoreSave(newCampaignSave())!;
  const action = p([e({kind:'operate',name:'gary',target:'milo',tag:'bound',enabled:false,materials:['key']})], {risk:'uncertain'});
  const turn = staged(world, action), free = turn.beats.find(b => b.kind === 'free')!;
  assert.equal(free.interaction?.actor, 'gary'); assert.equal(free.interaction?.kind, 'tool');
  assert.deepEqual(free.interaction?.materials?.map(t => t.id), ['key']);
  assert.equal(free.interaction?.materials?.[0].place, 'gary');
  assert.ok(floorDistance(free.interaction!.from!, free.interaction!.to!) <= 12.1);
  assert.equal(turn.beats.some(b => b.kind === 'transfer' && b.target === 'key'), false);
});

test('a gift shows its true giver and receiver at contact distance, then uses their accepted speaker roles', () => {
  const world = restoreSave(fixture(1))!; item(world, 'hammer').place = 'kevin';
  const turn = staged(world, p([e({target:'player',text:'May I have it?'}),e({target:'kevin',text:'Here, take the hammer.'}),e({kind:'move',target:'hammer',place:'player'})]));
  const gift = turn.beats.find(b => b.kind === 'transfer' && b.target === 'hammer')!.interaction!;
  assert.equal(gift.kind, 'handover'); assert.equal(gift.actor, 'kevin'); assert.equal(gift.partner, 'player');
  assert.deepEqual(gift.materials?.map(t => t.id), ['hammer']);
  assert.ok(floorDistance(gift.from!, gift.to!) <= 14.1);
  const speech = turn.beats.filter(b => b.kind === 'speech').map(b => [b.interaction?.actor,b.interaction?.partner]);
  assert.deepEqual(speech, [['player','kevin'],['kevin','player']]);
});

test('pickup and actual consumption use different gestures and retain the used-up object snapshot', () => {
  const world = restoreSave(newLivingSave())!; item(world,'cheese').place = 'table';
  const pickup = p([e({kind:'move',target:'cheese',place:'player'})]);
  const picked = resolve(world,pickup,0), collecting = stageRoomTurn(world,pickup,picked).beats.find(b => b.kind === 'transfer' && b.target === 'cheese')!;
  assert.equal(collecting.interaction?.gesture,'pickup'); assert.equal(collecting.interaction?.actor,'player');
  assert.equal(collecting.interaction?.partner,undefined);
  const consume = p([e({kind:'consume',target:'cheese'})]), eaten = resolve(picked.world,consume,0);
  assert.ok(!eaten.world.things.some(t => t.id === 'cheese'));
  const use = stageRoomTurn(picked.world,consume,eaten).beats.find(b => b.target === 'cheese' && b.interaction?.kind === 'consume')!;
  assert.equal(use.interaction?.gesture,'consume'); assert.equal(use.interaction?.materials?.[0].name,'Wrapped cheese');
});

test('pouring water names its actual jug and the close source/target positions, with no success use on a failed roll', () => {
  const world = restoreSave(newLivingSave())!, action = p([e({kind:'pour',target:'torch',materials:['water-jug']})],{risk:'uncertain'});
  const turn = staged(world,action), poured = turn.beats.find(b => b.kind === 'wet' && b.target === 'torch')!;
  assert.equal(poured.interaction?.kind,'pour');assert.equal(turn.beats.filter(b=>b.interaction?.kind === 'pour').length,1,'Extinguishing is a consequence of one pour, not a second use.'); assert.deepEqual(poured.interaction?.materials?.map(t => t.id),['water-jug']);
  assert.deepEqual(poured.interaction?.from, roomLayout(poured.frame!).pointFor('player'));
  assert.deepEqual(poured.interaction?.to, roomLayout(poured.frame!).pointFor('torch'));
  assert.ok(!staged(world,action,99).beats.some(b => b.interaction?.kind === 'pour'));
});

test('crafting keeps independently cloned ingredient art after the world consumes the ingredients', () => {
  const world = initialWorld('animation-craft'), action = p([e({kind:'craft',materials:['planks','cloth'],name:'Cloaked screen',text:'A wooden screen.',traits:['wooden','cloth','barrier','portable'],place:'player'})]);
  const result = resolve(world,action,0), raw = JSON.stringify({world,result}), craft = stageRoomTurn(world,action,result).beats.find(b => b.kind === 'craft')!;
  assert.deepEqual(craft.interaction?.materials?.map(t => t.id),['planks','cloth']);
  assert.ok(result.world.things.every(t => !['planks','cloth'].includes(t.id)));
  craft.interaction!.materials![0].name = 'Changed only in this animation';
  craft.interaction!.materials![1].tags.push('wet');
  assert.equal(JSON.stringify({world,result}),raw);
});

test('chosen repair identifies the actual fitted part and tool; refusal gathers items without showing repaired work', () => {
  const world = restoreSave(chosenRepairSave())!, tool = world.things.find(t => t.name === 'Crooked lever')!.id;
  const action = fitRepair('stores-door','stores-boards',tool), completed = staged(world,action);
  const repair = completed.beats.find(b => b.interaction?.kind === 'repair')!;
  assert.deepEqual(repair.interaction?.materials?.map(t => t.id),['stores-boards',tool]);
  assert.equal(repair.interaction?.actor,'player');
  assert.ok(completed.beats.indexOf(repair) < completed.beats.findIndex(b=>b.kind === 'open' && b.target === 'stores-door'), 'The work completes before its opened route is shown.');
  assert.ok(floorDistance(repair.interaction!.from!,repair.interaction!.to!) <= 11.1);
  const failed = staged(world,{...action,risk:'uncertain'},99);
  assert.ok(failed.beats.some(b => b.preparation && b.interaction?.gesture === 'pickup'));
  assert.ok(!failed.beats.some(b => b.interaction?.kind === 'repair'));
});

test('explicit physical contact has a contact gesture; a Tilly reflection does not animate the player as speaker', () => {
  const world = restoreSave(newLivingSave())!; item(world,'gary').tags.push('friendly');
  const touch = staged(world,p([e({kind:'contact',target:'gary',name:'handshake'})])).beats.find(b => b.interaction?.kind === 'contact')!;
  assert.equal(touch.interaction?.gesture,'handshake'); assert.equal(touch.interaction?.actor,'player'); assert.equal(touch.interaction?.partner,'gary');
  assert.ok(floorDistance(touch.interaction!.from!,touch.interaction!.to!) <= 12.1);
  const reflection = staged(world,p([e({kind:'reflect',target:'player',text:'Gary has heard your idea.'})])).beats.find(b => b.name === 'Tilly')!;
  assert.ok(reflection); assert.equal(reflection.interaction,undefined);
});

test('a refused NPC operation has no completed gate gesture, reply or remote player action', () => {
  const world = restoreSave(operatorSave())!; item(world,'gary').tags=[];world.combat!.engaged=[];
  const turn = staged(world,{...garyOpensGate,risk:'uncertain'},99);
  assert.ok(turn.beats.some(b => b.kind === 'miss'));
  assert.ok(!turn.beats.some(b => b.interaction?.kind === 'gate' || b.interaction?.kind === 'conversation'));
});

test('interrupted sequences animate only committed work and retain actual actor order', () => {
  const before = restoreSave(newLivingSave())!, turn = staged(before,interruptedGatePlan);
  assert.equal(turn.beats.at(-1)?.kind,'interrupted');
  assert.ok(!turn.beats.some(b => b.interaction?.gesture === 'brace'));
  const world = restoreSave(captured.save as Save)!, original = captured.reply.proposal as Proposal;
  const action = p([...original.effects,e({kind:'operate',name:'gary',target:'door',tag:'open',enabled:true})]);
  const complete = staged(world,action), release = complete.beats.findIndex(b => b.kind === 'free'), gate = complete.beats.findIndex(b => b.kind === 'open');
  assert.ok(release >= 0 && gate > release);
  assert.equal(complete.beats[release].interaction?.actor,'player');assert.equal(complete.beats[gate].interaction?.actor,'gary');
  assert.deepEqual(complete.beats[release].interaction?.materials?.map(t => t.id),['key']);
});


test('adding a real brace animates material use even though the gate was already open', () => {
  const before = resolve(restoreSave(operatorSave())!,garyOpensGate,0).world;
  const turn = staged(before,p([e({kind:'brace',target:'door',materials:['planks']})]));
  const work = turn.beats.find(b=>b.interaction?.gesture === 'brace')!;
  assert.ok(work);assert.equal(work.interaction?.kind,'tool');assert.equal(work.interaction?.actor,'player');
  assert.deepEqual(work.interaction?.materials?.map(t=>t.id),['planks']);
  assert.ok(item(work.frame!,'door').tags.includes('open'));
  assert.ok(work.frame!.attachments.some(a=>a.material === 'planks' && a.target === 'door'));
});

test('Milo fetches and hands over the same material, attributing each committed phase to him', () => {
  let world = resolve(resolve(restoreSave(newLivingSave())!,loan,0).world,rescue,0).world;
  const gestures = [];
  for (let n=0;n<16;n++) {
    const action = n===0 ? helperProposal('bring','water-jug') : wait, result = resolve(world,action,0);
    for (const beat of stageRoomTurn(world,action,result).beats) if (beat.kind === 'transfer' && beat.target === 'water-jug') gestures.push(beat.interaction!);
    world = result.world;if (world.helper?.status === 'done') break;
  }
  assert.deepEqual(gestures.map(g=>[g.actor,g.partner,g.gesture]),[['milo',undefined,'pickup'],['milo','player','give']]);
  assert.ok(floorDistance(gestures[1].from!,gestures[1].to!)<=12.1);
});

test('joint repair animates Milo steadying the actual ramp surface before completion', () => {
  const row = collaborative[0] as unknown as {request:{save:Save};proposal:Proposal;roll:number};
  const world = restoreSave(row.request.save)!, action = structuredClone(row.proposal);
  const repair = action.effects.find(e=>e.kind === 'fit-repair')!;repair.kind = 'assist-repair';
  const turn = staged(world,action,row.roll), support = turn.beats.findIndex(b=>b.interaction?.gesture === 'steady'), complete = turn.beats.findIndex(b=>b.interaction?.kind === 'repair');
  assert.ok(support>=0 && complete>support);
  assert.equal(turn.beats[support].interaction?.actor,'milo');
  assert.equal(turn.beats[complete].interaction?.partner,'milo');
  for (const index of [support,complete]) {
    const gesture = turn.beats[index].interaction!;
    assert.deepEqual(gesture.to,collaborationPoint(turn.beats[index].frame!,repair));
    assert.ok(floorDistance(gesture.from!,gesture.to!)<=11.1);
  }
});


test('removing a restraint targets its actual person anchor, before collecting the freed material', () => {
  const before = restoreSave(newLivingSave())!, tied = resolve(before,p([e({kind:'tag',target:'gary',tag:'bound',enabled:true,materials:['rope']})],{risk:'uncertain'}),0).world;
  const turn = staged(tied,p([e({kind:'detach',target:'rope'})])), work = turn.beats.find(b=>b.interaction?.gesture === 'detach')!;
  assert.ok(work);assert.equal(work.interaction?.target,'gary');
  assert.deepEqual(work.interaction?.materials?.map(t=>t.id),['rope']);
  assert.deepEqual(work.interaction?.to,roomLayout(work.frame!).pointFor('gary'));
  assert.ok(floorDistance(work.interaction!.from!,work.interaction!.to!) <= 12.1);
});
