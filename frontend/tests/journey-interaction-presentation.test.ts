import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, restoreSave, newLivingSave, type World, type Proposal, type Save } from '../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../app/living-dungeon/journey/side-trip';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { interactionAnchors, interactionLandingSize, characterInteraction, interactionReaction } from '../app/living-dungeon/journey/interaction-presentation';
import { roomLayout } from '../app/living-dungeon/journey/scene-layout';
import { effect as e, proposal as p, fixture } from './fixtures/journey';
import collaborative from './fixtures/milo-collaboration-live.json';
const staged = (world: World, action: Proposal) => stageRoomTurn(world,action,resolve(world,action,0));

test('Kevin hands the hammer from his body to the actual receiver, rather than from one floor icon to another', () => {
  const world = restoreSave(fixture(1))!;
  world.things.find(t=>t.id === 'hammer')!.place = 'kevin';
  const turn = staged(world,p([e({kind:'move',target:'hammer',place:'player'})])), gift = turn.beats.find(b=>b.kind === 'transfer' && b.target === 'hammer')!;
  const feet = roomLayout(gift.frame!), giver = feet.pointFor('kevin'), receiver = feet.pointFor('player'), anchors = interactionAnchors(gift,gift.frame!);
  assert.ok(anchors.from.top < giver.top - 6,'The hammer starts at Kevin’s hands above his feet.');
  assert.ok(anchors.to.top < receiver.top - 6,'The hammer reaches the player’s hands rather than the carried-item floor position.');
  assert.ok(Math.abs(anchors.from.left-giver.left) < 6);
  assert.ok(Math.abs(anchors.to.left-receiver.left) < 6);
  assert.notDeepEqual(receiver,roomLayout(world).pointFor('player'),'The receiving hands follow the checked approach, not the old player position.');
  assert.equal(characterInteraction(gift,'kevin'),'offering');
  assert.equal(characterInteraction(gift,'player'),'receiving');
  assert.equal(characterInteraction(gift,'milo'),undefined);
});

test('Gary unlocking Milo with his retained key poses Gary and the captive, without posing the distant player', () => {
  const world = restoreSave(newCampaignSave())!, originalPlayer = roomLayout(world).pointFor('player');
  const action = p([e({kind:'operate',name:'gary',target:'milo',tag:'bound',enabled:false,materials:['key']})],{risk:'uncertain'});
  const turn = staged(world,action), unlocking = turn.beats.find(b=>b.kind === 'free')!;
  assert.equal(characterInteraction(unlocking,'gary'),'reaching');
  assert.equal(characterInteraction(unlocking,'player'),undefined);
  assert.equal(interactionReaction(unlocking,'player'),undefined);
  assert.equal(interactionReaction(unlocking,'milo'),'free');
  assert.deepEqual(roomLayout(unlocking.frame!).pointFor('player'),originalPlayer);
  assert.ok(unlocking.frame!.things.find(t=>t.id === 'key')!.place === 'gary');
});

test('consuming a carried item stays at the player’s hand and face after that item disappears from the world', () => {
  const world = restoreSave(newLivingSave())!, action = p([e({kind:'consume',target:'cheese'})]);
  const turn = staged(world,action), use = turn.beats.find(b=>b.interaction?.kind === 'consume')!;
  assert.ok(!use.frame!.things.some(t=>t.id === 'cheese'));
  const feet = roomLayout(use.frame!).pointFor('player'), anchors = interactionAnchors(use,use.frame!);
  assert.ok(anchors.from.top < feet.top - 6,'The item begins in the hand, not on the floor.');
  assert.ok(anchors.to.top < anchors.from.top,'The item moves toward the face.');
  assert.ok(Math.abs(anchors.to.left-feet.left) < 6);
  assert.equal(characterInteraction(use,'kevin'),undefined);
});

test('Milo keeps working through the confirmed joint repair rather than falling back to his idle animation', () => {
  const row = collaborative[0] as unknown as {request:{save:Save};proposal:Proposal}, world = restoreSave(row.request.save)!;
  const action = structuredClone(row.proposal);action.effects.find(e=>e.kind === 'fit-repair')!.kind = 'assist-repair';
  const turn = staged(world,action), support = turn.beats.find(b=>b.interaction?.gesture === 'steady')!, repair = turn.beats.find(b=>b.interaction?.kind === 'repair')!;
  assert.equal(characterInteraction(support,'milo'),'reaching');
  assert.equal(characterInteraction(repair,'milo'),'working');
  assert.equal(characterInteraction(repair,'player'),'working');
  assert.equal(characterInteraction(repair,'kevin'),undefined);
  assert.ok(turn.beats.indexOf(support) < turn.beats.indexOf(repair));
});


test('collecting the actual loose bell reaches the receiving hand while its snapshot retains the table source', () => {
  const world = restoreSave(newLivingSave())!, original = world.things.find(t=>t.id === 'bell')!;
  const turn = staged(world,p([e({kind:'move',target:'bell',place:'player'})])), pickup = turn.beats.find(b=>b.kind === 'transfer' && b.target === 'bell')!;
  const feet = roomLayout(pickup.frame!).pointFor('player'), source = roomLayout(world).pointFor('bell'), anchors = interactionAnchors(pickup,pickup.frame!);
  assert.equal(pickup.interaction?.gesture,'pickup');
  assert.equal(pickup.interaction?.materials?.[0].place,original.place,'A historical table source must not decide where the receiving hands are.');
  assert.ok(Math.abs(anchors.from.left-source.left) < 6,'Collection begins at the loose bell.');
  assert.ok(anchors.to.top < feet.top - 6,'The bell reaches the hand instead of a floor-level item anchor.');
  assert.ok(Math.abs(anchors.to.left-feet.left) < 6);
  assert.equal(characterInteraction(pickup,'player'),'reaching');
  assert.equal(characterInteraction(pickup,'gary'),undefined);
  assert.equal(characterInteraction(pickup,'kevin'),undefined);
});

test('confirmed theft reaches from Gary without posing a willing gift, while a bold negotiated gift still has offering and receiving roles', () => {
  const world = restoreSave(newCampaignSave())!, before = JSON.stringify(world);
  const attempt = p([e({kind:'move',target:'key',place:'player'})],{risk:'bold'}), stolen = resolve(world,attempt,0);
  assert.equal(stolen.success,true);
  assert.ok(stolen.changes.includes('You take Iron key without permission. Ownership does not change.'));
  const theft = stageRoomTurn(world,attempt,stolen).beats.find(b=>b.kind === 'transfer' && b.target === 'key')!;
  assert.equal(theft.interaction?.actor,'gary');
  assert.equal(theft.interaction?.partner,'player');
  assert.equal(theft.interaction?.gesture,'take');
  assert.equal(characterInteraction(theft,'gary'),undefined);
  assert.equal(interactionReaction(theft,'gary'),undefined);
  assert.equal(characterInteraction(theft,'player'),'reaching');
  const anchors = interactionAnchors(theft,theft.frame!), feet = roomLayout(theft.frame!);
  assert.ok(anchors.from.top < feet.pointFor('gary').top - 6);
  assert.ok(anchors.to.top < feet.pointFor('player').top - 6);
  const agreement = p([e({kind:'agreement',target:'gary',name:'gift',materials:['key']})],{risk:'bold'}), accepted = resolve(world,agreement,0);
  assert.equal(accepted.success,true);
  assert.ok(accepted.changes.includes('Gary gives you Iron key. It is yours to keep.'));
  const gift = stageRoomTurn(world,agreement,accepted).beats.find(b=>b.kind === 'transfer' && b.target === 'key')!;
  assert.equal(gift.interaction?.gesture,'give','Bold risk does not imply theft.');
  assert.equal(characterInteraction(gift,'gary'),'offering');
  assert.equal(characterInteraction(gift,'player'),'receiving');
  const failed = resolve(world,attempt,99), failedTurn = stageRoomTurn(world,attempt,failed);
  assert.equal(failed.success,false);
  assert.ok(!failedTurn.beats.some(b=>b.interaction?.gesture === 'take' || b.kind === 'transfer' && b.target === 'key'));
  assert.equal(JSON.stringify(world),before,'Presentation does not change the starting world.');
});


test('a bound sword holder drops the actual sword without offering it, while voluntary placement remains deliberate', () => {
  const original = restoreSave(newCampaignSave())!, offer = p([e({kind:'sword',target:'gary',name:'give',materials:['equipped-sword']})],{risk:'uncertain'});
  const given = resolve(original,offer,0);
  assert.equal(given.success,true);
  assert.equal(given.world.swordCustody?.owner,'gary');
  const bind = p([e({kind:'tag',target:'gary',tag:'bound',enabled:true,materials:['rope']})],{risk:'bold'}), released = resolve(given.world,bind,0);
  assert.equal(released.success,true);
  assert.ok(released.changes.some(line=>line.startsWith('Gary can no longer hold your sword.')));
  assert.equal(released.world.swordCustody?.holder,'floor');
  assert.equal(released.world.swordCustody?.owner,'gary');
  const inputs = JSON.stringify({before:given.world,released}), turn = stageRoomTurn(given.world,bind,released), fall = turn.beats.find(b=>b.kind === 'transfer' && b.target === 'equipped-sword')!;
  assert.equal(fall.interaction?.gesture,'fall');
  assert.equal(fall.interaction?.actor,'gary');
  assert.equal(characterInteraction(fall,'gary'),undefined,'Losing the ability to hold a sword is not a willing offering.');
  assert.equal(interactionReaction(fall,'gary'),undefined);
  assert.equal(fall.frame!.swordCustody?.owner,'gary');
  const anchors = interactionAnchors(fall,fall.frame!);
  assert.ok(anchors.to.top > anchors.from.top,'The actual sword falls from its previous holder toward the floor.');
  assert.deepEqual(anchors.to,released.world.swordCustody!.position,'The animation lands at the saved floor coordinates without another object-height offset.');
  assert.deepEqual(interactionLandingSize(fall.item!,fall.frame!),{width:4.62,aspect:1.1},'The animated sword lands at the static floor-art size.');
  assert.equal(JSON.stringify({before:given.world,released}),inputs);
  const drop = p([e({kind:'sword',target:'player',name:'drop',materials:['equipped-sword']})]), deliberate = staged(original,drop).beats.find(b=>b.kind === 'transfer' && b.target === 'equipped-sword')!;
  assert.equal(deliberate.interaction?.gesture,'place','A deliberate placement is separate from incapacitation.');
  assert.equal(characterInteraction(deliberate,'player'),'offering');
});
