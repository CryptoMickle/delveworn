import assert from 'node:assert/strict';
import { checkProposal, resolve, restoreSave, travelProposal, type Proposal, type Save } from '../../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_RECORD, CAMPAIGN_PLAN, campaignReadProposal } from '../../app/living-dungeon/journey/campaign-rules';
import { stageRoomTurn } from '../../app/living-dungeon/journey/interaction-staging';
import { readJourney } from '../../app/living-dungeon/journey/journal-memory';
import { compactSave } from '../../app/living-dungeon/journey/save-archive';
import { planIntegratedSave, type PlanCheckpoint } from './plan-integrated';
import { effect as e, proposal as p, open } from './journey';

/** A new campaign deliberately performs authored, controlled inputs from turn
 * zero. This never upgrades an existing user's save or injects a World. */
export function campaignJourney(checkpoint: PlanCheckpoint | Save) {
  let save: Save = typeof checkpoint === 'string'
    ? { ...newCampaignSave(), runId: `campaign-path-${checkpoint}`, entries: structuredClone(planIntegratedSave(checkpoint).entries) }
    : structuredClone(checkpoint);
  assert.equal(save.campaignVersion, 1);
  let current = restoreSave(save)!;
  assert.ok(current);
  const step = (action: Proposal) => {
    const checked = checkProposal(current, action);
    assert.ok(checked.ok, `${action.understanding}: ${checked.reason}`);
    const result = resolve(current, action, 0);
    assert.equal(result.success, true, result.changes.join(' '));
    const scene = stageRoomTurn(current, action, result).positions;
    save = { ...save, entries: [...save.entries, { proposal: action, roll: 0, scene }] };
    current = { ...result.world, actors: structuredClone(scene) };
    return result;
  };
  const go = (room: number) => step(travelProposal(current, room));
  const read = (id: string) => {
    const proposal = campaignReadProposal(current, id);
    assert.ok(proposal, `An actual intact ${id} must be readable here.`);
    const turn = current.turn;
    step(proposal);
    assert.equal(current.turn, turn);
  };
  const replay = () => {
    const reloaded = JSON.parse(JSON.stringify(compactSave(save))) as Save;
    assert.deepEqual(restoreSave(reloaded), current, 'Physical state, scene, knowledge and one-time events replay exactly.');
    const journal = readJourney(reloaded)!;
    assert.ok(journal);
    assert.deepEqual(journal.world, current);
    assert.deepEqual(journal.memory, readJourney(save)!.memory);
    assert.equal(new Set(current.campaign!.events.map(event => event.id)).size, current.campaign!.events.length);
    return journal;
  };
  return { step, go, read, replay, world: () => current, save: () => structuredClone(save) };
}

export const CAMPAIGN_SCENE_CHECKPOINTS = [
  'opening', 'stores', 'stores-repaired', 'alcove', 'archive', 'archive-read', 'archive-closed',
  'echo', 'surface-short', 'works', 'works-powered', 'pens', 'pens-freed',
  'lift', 'lift-ready', 'lift-read', 'foundry', 'foundry-ready', 'office', 'office-authorized',
  'heart', 'manifold-open', 'thud-home', 'surface-heart',
] as const;
export type CampaignSceneCheckpoint = typeof CAMPAIGN_SCENE_CHECKPOINTS[number];
const snapshots = new Map<CampaignSceneCheckpoint, Save>();
const echoToll = () => p([e({ kind: 'agreement', target: 'echo', name: 'gate-toll', materials: ['hammer', 'echo-door'] })], { risk: 'uncertain' });

/** Cached visual/review snapshots are separate branches of real saved play.
 * Every state change uses validated actions, controlled roll 0 and saved scene
 * positions. Names describe checkpoints, not one invented all-room history. */
export function campaignSceneSave(checkpoint: CampaignSceneCheckpoint): Save {
  const cached = snapshots.get(checkpoint);
  if (cached) return structuredClone(cached);
  let run: ReturnType<typeof campaignJourney>;
  const from = (name: CampaignSceneCheckpoint) => campaignJourney(campaignSceneSave(name));
  switch (checkpoint) {
    case 'opening': {
      const save = { ...newCampaignSave(), runId: 'campaign-contact-opening' };
      snapshots.set(checkpoint, save); return structuredClone(save);
    }
    case 'stores': run = campaignJourney('stores-before-repair'); break;
    case 'stores-repaired': run = campaignJourney('stores-repaired'); break;
    case 'alcove':
      run = from('stores');
      run.step(p([e({ kind: 'agreement', target: 'kevin', name: 'handover', materials: ['supply-key'] })], { risk: 'uncertain' }));
      run.step(p([e({ kind: 'tag', target: 'supply-hatch', tag: 'open', enabled: true })]));
      run.go(5); break;
    case 'archive': run = from('stores-repaired'); run.go(2); break;
    case 'archive-read': run = from('archive'); run.read(CAMPAIGN_RECORD); break;
    case 'archive-closed': run = campaignJourney('archive-closed'); break;
    case 'echo': run = campaignJourney('echo'); break;
    case 'surface-short': run = from('echo'); run.step(echoToll()); run.go(4); break;
    case 'works': run = from('echo'); run.step(echoToll()); run.go(6); break;
    case 'works-powered':
      run = from('pens');
      run.step(p([e({ kind: 'move', target: 'pens-bar', place: 'player' })]));
      run.step(p([e({ kind: 'tag', target: 'thud', tag: 'bound', enabled: false })]));
      run.go(3); run.go(6);
      run.step(p([e({ kind: 'fit-repair', target: 'works-pump', materials: ['works-timber', 'pens-bar'] })]));
      run.step(open('works-sluice'));
      run.step(p([e({ kind: 'brace', target: 'works-sluice', materials: ['works-spar'] })]));
      break;
    case 'pens': run = from('echo'); run.step(echoToll()); run.go(7); break;
    case 'pens-freed': run = campaignJourney('pens-freed'); break;
    case 'lift': run = from('pens-freed'); run.step(open('pens-exit')); run.go(8); break;
    case 'lift-ready': run = campaignJourney('lift-ready'); break;
    case 'lift-read': run = from('lift-ready'); run.read(CAMPAIGN_PLAN); break;
    case 'foundry': run = from('lift-read'); run.go(9); break;
    case 'foundry-ready':
      run = from('foundry');
      run.step(p([e({ kind: 'move', target: 'foundry-tongs', place: 'player' })]));
      run.step(p([e({ kind: 'pour', target: 'foundry-basin', materials: ['foundry-water'] })]));
      run.step(p([e({ kind: 'fit-repair', target: 'foundry-forge', materials: ['foundry-patch', 'foundry-tongs'] })]));
      run.step(p([e({ kind: 'forge-guard', target: 'foundry-forge', materials: ['foundry-metal', 'foundry-cloth'], name: 'Return mitt', text: 'A wrapped iron grip for the hot valve.', traits: ['metal', 'cloth', 'portable', 'tool'], place: 'player' })]));
      break;
    case 'office': run = from('lift-read'); run.go(10); break;
    case 'office-authorized':
      run = from('office');
      run.step(p([e({ kind: 'agreement', target: 'overseer', name: 'gift', materials: ['control-seal'] })], { risk: 'uncertain' }));
      break;
    case 'heart':
      run = from('office-authorized');
      run.step(p([e({ kind: 'operate', target: 'office-exit', name: 'overseer', tag: 'open', enabled: true })], { risk: 'uncertain' }));
      run.go(11); break;
    case 'manifold-open': run = from('heart'); run.step(open('heart-manifold')); break;
    case 'thud-home':
      run = from('manifold-open'); run.go(10); run.go(8); run.go(7);
      run.step(p([e({ kind: 'help', target: 'thud', name: 'home', place: 'player' })]));
      break;
    case 'surface-heart': run = from('thud-home'); run.go(4); break;
  }
  const save = run.save();
  assert.deepEqual(restoreSave(save), run.world(), `The ${checkpoint} contact-sheet fixture must replay exactly.`);
  snapshots.set(checkpoint, save);
  return structuredClone(save);
}
