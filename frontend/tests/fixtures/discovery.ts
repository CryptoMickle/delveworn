import assert from 'node:assert/strict';
import { checkProposal, resolve, restoreSave, departureProposal, type Proposal, type Save } from '../../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../../app/living-dungeon/journey/side-trip';
import { discoveryActionProposal, discoveryReadProposal } from '../../app/living-dungeon/journey/discovery-rules';
import { stageRoomTurn } from '../../app/living-dungeon/journey/interaction-staging';
import { effect, proposal } from './journey';

/** Synthetic play only. Every checkpoint comes from validated proposals and
 * labelled controlled roll 0; no user's save or invented World is loaded. */
export function discoveryJourney(seed: Save = newCampaignSave()) {
  let save = structuredClone(seed);
  let current = restoreSave(save)!;
  assert.ok(current, 'The synthetic discovery save must replay.');
  const step = (plan: Proposal) => {
    const checked = checkProposal(current, plan);
    assert.ok(checked.ok, `${plan.understanding}: ${checked.reason}`);
    const result = resolve(current, plan, 0);
    assert.equal(result.success, true, result.changes.join(' '));
    const scene = stageRoomTurn(current, plan, result).positions;
    save = { ...save, entries: [...save.entries, { proposal: plan, roll: 0, scene }] };
    current = { ...result.world, actors: structuredClone(scene) };
    assert.deepEqual(restoreSave(save), current, 'The supported action and its recorded scene must replay.');
    return result;
  };
  const go = (destination: number) => step(departureProposal(current, destination));
  const act = (target: string, action: Parameters<typeof discoveryActionProposal>[2], text = '', materials: string[] = []) => step(discoveryActionProposal(current, target, action, text, materials));
  const read = (target: string) => {
    const plan = discoveryReadProposal(current, target);
    assert.ok(plan, `${target} must be a real readable object here.`);
    const turn = current.turn;
    step(plan);
    assert.equal(current.turn, turn, 'Reading a clue costs no turn.');
  };
  const take = (target: string) => current.things.find(thing => thing.id === target)?.place === 'rune-keeper'
    ? step(proposal([effect({ kind: 'agreement', target: 'rune-keeper', name: 'handover', materials: [target] })], { risk: 'uncertain', understanding: 'Ask the Keeper to hand over his actual held item.' }))
    : step(proposal([effect({ kind: 'move', target, place: 'player' })]));
  return { step, go, act, read, take, world: () => current, save: () => structuredClone(save) };
}
export type DiscoveryCheckpoint = 'opening' | 'undercroft' | 'chest-open' | 'safari-ledge' | 'safari-bank' | 'safari-settled' | 'safari-riding' | 'face-passage' | 'court' | 'queen';
export function discoverySceneSave(checkpoint: DiscoveryCheckpoint): Save {
  const run = discoveryJourney({ ...newCampaignSave(), runId: `synthetic-discovery-${checkpoint}` });
  if (checkpoint === 'opening') return run.save();
  run.go(12);
  if (checkpoint === 'undercroft') return run.save();
  run.read('password-plaque'); run.act('password-chest', 'password', 'dawn');
  if (checkpoint === 'chest-open') return run.save();
  run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0);
  if (checkpoint.startsWith('safari-')) {
    run.act('discovery-wall', 'break', '', ['undercroft-hammer']);
    run.act('discovery-wall', 'descend', '', ['undercroft-line']); run.go(13);
    if (checkpoint === 'safari-ledge') return run.save();
    run.take('safari-rope');
    if (checkpoint === 'safari-settled' || checkpoint === 'safari-riding') run.take('safari-bait');
    run.act('safari-river', 'cross', '', ['safari-rope']);
    if (checkpoint === 'safari-bank') return run.save();
    run.act('safari-wildebeest', 'settle', '', ['safari-bait']);
    if (checkpoint === 'safari-settled') return run.save();
    run.act('safari-wildebeest', 'ride');
    return run.save();
  }
  run.read('discovery-face'); run.act('discovery-face', 'open', '', ['undercroft-hammer']); run.go(14);
  if (checkpoint === 'face-passage') return run.save();
  run.read('face-inscription'); run.act('hidden-court-door', 'open'); run.go(15);
  if (checkpoint === 'court') return run.save();
  run.read('court-charter'); run.act('court-charter', 'pledge', 'I will protect the guests and welcome travellers.');
  run.act('court-crown', 'claim', 'queen');
  return run.save();
}
