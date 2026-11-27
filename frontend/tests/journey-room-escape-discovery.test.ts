import test from 'node:test';
import assert from 'node:assert/strict';
import { checkProposal, departureProposal, travelProposal, resolve, restoreSave, type Proposal, type Save } from '../app/living-dungeon/journey/engine';
import { canLayRiverSupport, discoveryActionProposal, discoveryReturnProposal, riverSupports } from '../app/living-dungeon/journey/discovery-rules';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { roomLayout } from '../app/living-dungeon/journey/scene-layout';
import { combatProposal, opponents, vitality } from '../app/living-dungeon/journey/combat';
import { companyProposal } from '../app/living-dungeon/journey/milo-company';
import { effect as e, proposal as p } from './fixtures/journey';
import { discoveryJourney, discoverySceneSave } from './fixtures/discovery';

// Controlled synthetic player sequences. All entries, including failed attempts,
// use the actual engine and replayable scenes; no live AI or user save is used.
function failedAttempt(save: Save, proposal: Proposal) {
  const before = restoreSave(save)!;
  const checked = checkProposal(before, proposal);
  assert.ok(checked.ok, checked.reason);
  const result = resolve(before, proposal, 99);
  assert.equal(result.success, false, 'The controlled high draw must fail this risky attempt.');
  const scene = stageRoomTurn(before, proposal, result).positions;
  const next = { ...save, entries: [...save.entries, { proposal, roll: 99, scene }] };
  assert.deepEqual(restoreSave(next), { ...result.world, actors: structuredClone(scene) });
  return discoveryJourney(next);
}
const object = (run: ReturnType<typeof discoveryJourney>, id: string) => run.world().things.find(t => t.id === id)!;
const failedPlan = (run: ReturnType<typeof discoveryJourney>, target: string, action: string, materials: string[] = []) => discoveryActionProposal(run.world(), target, action, '', materials);
const waitHere = p([e({ kind: 'help', target: 'milo', name: 'wait-here' })]);
const readThenOpenMouth = (run: ReturnType<typeof discoveryJourney>) => { run.read('discovery-face'); run.act('discovery-face', 'open', '', ['undercroft-hammer']); run.go(14); };

for (const attempt of ['wrong password', 'Keeper fight', 'closed return stairs', 'dark room'] as const) {
  test(`Undercroft remains escapable after ${attempt}`, () => {
    const run = discoveryJourney(discoverySceneSave('undercroft'));
    if (attempt === 'wrong password') run.act('password-chest', 'password', 'midnight');
    if (attempt === 'Keeper fight') { run.step(combatProposal('strike', 'rune-keeper')); assert.equal(checkProposal(run.world(), departureProposal(run.world(), 0)).ok, false); run.step(combatProposal('retreat')); }
    if (attempt === 'closed return stairs') run.step(p([e({ kind: 'tag', target: 'undercroft-return', tag: 'open', enabled: false })]));
    if (attempt === 'dark room') { run.go(0); run.take('water-jug'); run.go(12); run.step(p([e({ kind: 'pour', target: 'undercroft-torch', materials: ['water-jug'] })])); }
    run.go(0); assert.equal(run.world().room, 0); assert.equal(object(run, 'milo').room, 0);
    assert.ok(object(run, 'milo').tags.includes('bound')); assert.ok(vitality(run.world(), 'player').health > 0);
  });
}

test('a refused Keeper loan leaves the chest and stairs usable; a later agreement can continue exploration', () => {
  let run = discoveryJourney(discoverySceneSave('chest-open'));
  const loan = p([e({ kind: 'agreement', target: 'rune-keeper', name: 'handover', materials: ['undercroft-hammer'] })], { risk: 'uncertain' });
  run = failedAttempt(run.save(), loan);
  assert.equal(object(run, 'undercroft-hammer').place, 'rune-keeper'); run.go(0); run.go(12); run.take('undercroft-hammer'); run.go(0);
  assert.equal(object(run, 'undercroft-hammer').place, 'player');
});

for (const action of ['break', 'descend'] as const) {
  test(`a failed wall ${action} attempt preserves the stairs fallback and may be retried`, () => {
    let run = discoveryJourney(discoverySceneSave('chest-open')); run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0);
    if (action === 'descend') run.act('discovery-wall', 'break', '', ['undercroft-hammer']);
    const materials = [action === 'break' ? 'undercroft-hammer' : 'undercroft-line'];
    run = failedAttempt(run.save(), failedPlan(run, 'discovery-wall', action, materials));
    assert.equal(checkProposal(run.world(), departureProposal(run.world(), 13)).ok, false); run.go(12); run.go(0);
    run.act('discovery-wall', action, '', materials);
    if (action === 'break') run.act('discovery-wall', 'drop');
    run.go(13); run.go(0); assert.equal(run.world().room, 0);
  });
}

for (const entry of ['open', 'climb'] as const) {
  test(`a failed mouth ${entry} attempt preserves Watch Room exits and supports a real retry`, () => {
    let run = discoveryJourney(discoverySceneSave('chest-open')); run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0); run.read('discovery-face');
    const materials = [entry === 'open' ? 'undercroft-hammer' : 'undercroft-line'];
    run = failedAttempt(run.save(), failedPlan(run, 'discovery-face', entry, materials));
    assert.equal(checkProposal(run.world(), departureProposal(run.world(), 14)).ok, false); run.go(12); run.go(0); run.act('discovery-face', entry, '', materials); run.go(14); run.go(0);
    assert.equal(run.world().room, 0);
  });
}

test('an unknown concealed court door does not strand the player in the Face Passage', () => {
  const run = discoveryJourney(discoverySceneSave('face-passage'));
  assert.equal(checkProposal(run.world(), departureProposal(run.world(), 15)).ok, false); run.go(0); assert.equal(run.world().room, 0);
});

test('putting out the Face Passage torch before reading the inscription still permits returning through the mouth', () => {
  const run = discoveryJourney(discoverySceneSave('chest-open')); run.take('undercroft-hammer'); run.go(0); run.take('water-jug'); readThenOpenMouth(run);
  run.step(p([e({ kind: 'pour', target: 'face-passage-torch', materials: ['water-jug'] })]));
  run.go(0); assert.equal(run.world().room, 0);
});

for (const outcome of ['failed distraction', 'failed crossing', 'failed settling', 'spent food'] as const) {
  test(`the river has a truthful return after ${outcome}`, () => {
    let run = discoveryJourney(discoverySceneSave('safari-ledge')); run.take('safari-rope'); run.take('safari-bait');
    if (outcome === 'failed distraction') { run = failedAttempt(run.save(), failedPlan(run, 'safari-crocodile', 'distract', ['safari-bait'])); assert.ok(object(run, 'safari-bait')); }
    if (outcome === 'failed crossing') { run = failedAttempt(run.save(), failedPlan(run, 'safari-river', 'cross', ['safari-rope'])); assert.equal(run.world().discovery?.riverSide, 'ledge'); }
    if (outcome === 'spent food') run.act('safari-crocodile', 'distract', '', ['safari-bait']);
    run.act('safari-river', 'cross', '', ['safari-rope']);
    if (outcome === 'failed settling') { run = failedAttempt(run.save(), failedPlan(run, 'safari-wildebeest', 'settle', ['safari-bait'])); assert.ok(object(run, 'safari-bait')); assert.equal(run.world().discovery?.wildebeestSettled, false); }
    if (outcome === 'spent food') assert.equal(checkProposal(run.world(), failedPlan(run, 'safari-wildebeest', 'settle', ['safari-bait'])).ok, false);
    run.act('safari-river', 'return'); run.go(0); assert.equal(run.world().room, 0);
  });
}

test('the bank remains escapable after detaching and deliberately consuming its only secured crossing support', () => {
  let run = discoveryJourney(discoverySceneSave('safari-bank'));
  run.step(p([e({ kind: 'detach', target: 'safari-rope' })])); run.step(p([e({ kind: 'consume', target: 'safari-rope' })]));
  assert.ok(!object(run, 'safari-rope')); const returnPlan = failedPlan(run, 'safari-river', 'return'); assert.equal(returnPlan.risk, 'uncertain');
  run = failedAttempt(run.save(), returnPlan); assert.equal(run.world().discovery?.riverSide, 'bank'); run.act('safari-river', 'return'); run.go(0);
  assert.equal(run.world().room, 0);
});

test('a genuinely broken bank crossing can still be left by an explicitly risky return', () => {
  const run = discoveryJourney(discoverySceneSave('safari-bank'));
  run.step(p([e({ kind: 'tag', target: 'safari-rope', tag: 'broken', enabled: true })], { risk: 'bold' }));
  assert.ok(object(run, 'safari-rope').tags.includes('broken')); assert.equal(run.world().attachments.filter(a => a.target === 'safari-river').length, 0);
  run.act('safari-river', 'return'); run.go(0); assert.equal(run.world().room, 0);
});

test('a mounted rider can ask for the actual river return and leave without a separate dismount request', () => {
  const run = discoveryJourney(discoverySceneSave('safari-riding')); run.act('safari-river', 'return');
  assert.equal(run.world().discovery?.riding, false); assert.equal(run.world().discovery?.riverSide, 'ledge'); assert.ok(roomLayout(run.world()).pointFor('player').left <= 39);
  run.go(0); assert.equal(run.world().room, 0);
});

for (const outcome of ['failed theft', 'actual theft', 'failed pledge', 'closed return', 'fight'] as const) {
  test(`the Hidden Court remains escapable after ${outcome}`, () => {
    let run = discoveryJourney(discoverySceneSave('court'));
    if (outcome === 'failed theft') run = failedAttempt(run.save(), failedPlan(run, 'court-crown', 'take'));
    if (outcome === 'actual theft') run.act('court-crown', 'take');
    if (outcome === 'failed pledge') { run.read('court-charter'); run = failedAttempt(run.save(), discoveryActionProposal(run.world(), 'court-charter', 'pledge', 'I promise to protect the guests and welcome travellers.')); }
    if (outcome === 'closed return') run.step(p([e({ kind: 'tag', target: 'court-return', tag: 'open', enabled: false })]));
    if (outcome === 'fight') run.step(combatProposal('strike', 'court-king'));
    if (opponents(run.world()).length) { assert.equal(checkProposal(run.world(), departureProposal(run.world(), 14)).ok, false); run.step(combatProposal('retreat')); }
    run.go(14); run.go(0); assert.equal(run.world().room, 0); assert.ok(vitality(run.world(), 'player').health > 0);
  });
}

function rescuedExplorer() {
  const run = discoveryJourney(discoverySceneSave('chest-open')); run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0);
  run.step(p([e({ kind: 'unshackle', target: 'milo', materials: ['undercroft-hammer'] })], { risk: 'bold' })); run.step(companyProposal('follow'));
  return run;
}

test('Milo can wait on the river bank while the player returns upstairs, then be reunited through a real second crossing', () => {
  const run = rescuedExplorer(); run.act('discovery-wall', 'break', '', ['undercroft-hammer']); run.act('discovery-wall', 'descend', '', ['undercroft-line']); run.go(13);
  run.take('safari-rope'); run.act('safari-river', 'cross', '', ['safari-rope']); run.step(waitHere); const point = structuredClone(run.world().miloWaiting!.point);
  run.act('safari-river', 'return'); assert.equal(run.world().miloWaiting?.room, 13); assert.deepEqual(run.world().miloWaiting?.point, point); run.go(0); run.go(13);
  assert.equal(run.world().discovery?.riverSide, 'ledge'); assert.equal(object(run, 'milo').room, 13); run.act('safari-river', 'cross'); run.step(companyProposal('follow'));
  run.act('safari-river', 'return'); run.go(0); assert.equal(run.world().miloWaiting, undefined); assert.equal(object(run, 'milo').room, 'party');
});

test('Milo can wait in the Hidden Court while the player leaves through two rooms and returns for him', () => {
  const run = rescuedExplorer(); readThenOpenMouth(run); run.read('face-inscription'); run.act('hidden-court-door', 'open'); run.go(15); run.step(waitHere); run.go(14); run.go(0); run.go(14); run.go(15);
  run.step(companyProposal('follow')); run.go(14); run.go(0); assert.equal(object(run, 'milo').room, 'party'); assert.equal(run.world().miloWaiting, undefined);
});

test('a player can build an actual river support from ledge materials without an invisible underwater workspace', () => {
  const run = discoveryJourney(discoverySceneSave('safari-ledge'));
  const build = p([e({ kind: 'craft', target: '', name: 'Bound driftwood crossing', text: 'Real driftwood boards bound together with the actual ledge safety line.', materials: ['safari-boards', 'safari-rope'], traits: ['wooden', 'flexible', 'portable', 'barrier'], place: 'player' })], { risk: 'uncertain' });
  const checked = checkProposal(run.world(), build);
  assert.ok(checked.ok, `A river construction with real available materials must not require a phantom workbench: ${checked.reason}`);
  run.step(build); const made = run.world().things.find(t => t.name === 'Bound driftwood crossing')!;
  assert.ok(made); run.act('safari-river', 'cross', '', [made.id]); run.act('safari-river', 'return'); run.go(0);
  assert.equal(run.world().room, 0);
});

test('a failed dry-bank construction retains the gathered inputs and a retry can produce a reusable real crossing', () => {
  let run = discoveryJourney(discoverySceneSave('safari-ledge')); run.take('safari-boards'); run.take('safari-rope'); run.act('safari-river', 'cross', '', ['safari-rope']);
  const build = p([e({ kind: 'craft', target: '', name: 'Driftwood platform', text: 'The actual driftwood bundle arranged into a rigid wooden crossing platform.', materials: ['safari-boards'], traits: ['wooden', 'portable', 'barrier'], place: 'player' })], { risk: 'uncertain' });
  run = failedAttempt(run.save(), build);
  assert.equal(run.world().discovery?.riverSide, 'bank'); assert.ok(roomLayout(run.world()).pointFor('player').left >= 69);
  assert.equal(object(run, 'safari-boards').place, 'player'); assert.ok(!run.world().things.some(t => t.name === 'Driftwood platform'));
  const before = run.world(), built = run.step(build), staged = stageRoomTurn(before, build, built);
  const creation = staged.beats.find(beat => beat.kind === 'craft')!; assert.ok(creation); assert.ok(creation.point!.left >= 69);
  assert.ok(roomLayout(run.world()).pointFor('player').left >= 69);
  const made = run.world().things.find(t => t.name === 'Driftwood platform')!; assert.equal(made.place, 'player');
  run.act('safari-river', 'return'); run.step(p([e({ kind: 'detach', target: 'safari-rope' })]));
  run.act('safari-river', 'cross', '', [made.id]); run.act('safari-river', 'return'); run.go(0); assert.equal(run.world().room, 0);
});

function strandedLedgeExplorer() {
  const run = discoveryJourney(discoverySceneSave('chest-open'));
  run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0); run.take('rope');
  run.act('discovery-wall', 'break', '', ['undercroft-hammer']); run.act('discovery-wall', 'descend', '', ['undercroft-line']); run.go(13);
  // The real return fixture may also hold a line from this lower side. It lets
  // the player re-enter after actually removing the original upper anchor.
  run.step(p([e({ kind: 'brace', target: 'safari-return', materials: ['rope'] })])); run.go(0);
  run.step(p([e({ kind: 'detach', target: 'undercroft-line' })])); run.step(p([e({ kind: 'consume', target: 'undercroft-line' })]));
  run.go(13); run.step(p([e({ kind: 'detach', target: 'rope' })])); run.step(p([e({ kind: 'consume', target: 'rope' })]));
  run.take('safari-rope'); run.step(p([e({ kind: 'consume', target: 'safari-rope' })]));
  return run;
}

test('a river return cannot become a permanent softlock after both genuinely reachable safety lines are spent', () => {
  let run = strandedLedgeExplorer();
  assert.equal(run.world().discovery?.riverSide, 'ledge');
  assert.equal(run.world().things.filter(t => (t.room === 13 || t.room === 'party') && t.tags.includes('flexible')).length, 0);
  const normalReturn = checkProposal(run.world(), departureProposal(run.world(), 0));
  const climbingReturn = checkProposal(run.world(), discoveryActionProposal(run.world(), 'safari-return', 'climb'));
  assert.ok(normalReturn.ok || climbingReturn.ok, `No real return remains after legal recorded actions: travel=${normalReturn.reason}; climb=${climbingReturn.reason}`);
  const scramble = discoveryReturnProposal(run.world())!; assert.ok(scramble); assert.equal(scramble.risk, 'bold');
  const safeScramble = { ...scramble, risk: 'safe' as const }; assert.equal(checkProposal(run.world(), safeScramble).ok, false);
  run = failedAttempt(run.save(), scramble);
  assert.equal(run.world().room, 13); assert.equal(run.world().discovery?.wallNeedsLine, true);
  assert.ok(!object(run, 'safari-return').tags.includes('open')); assert.equal(checkProposal(run.world(), departureProposal(run.world(), 0)).ok, false);
  run.step(discoveryReturnProposal(run.world())!);
  assert.equal(run.world().room, 13, 'Reopening the climb does not silently travel.');
  assert.equal(run.world().discovery?.wallNeedsLine, false); assert.ok(object(run, 'safari-return').tags.includes('open')); assert.ok(object(run, 'discovery-wall').tags.includes('open'));
  assert.equal(discoveryReturnProposal(run.world()), null); run.go(0); assert.equal(run.world().room, 0);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
});


test('the explicit risky climb-and-return request stops before travel on failure, then returns without moving waiting Milo', () => {
  let run = strandedLedgeExplorer(); const before = run.world(), waiting = structuredClone(before.miloWaiting);
  const recovery = discoveryReturnProposal(before)!;
  const combined = { ...recovery, understanding: 'Risk the climb and return upstairs.', effects: [...recovery.effects, ...travelProposal(before, 0).effects] };
  assert.ok(checkProposal(before, combined).ok);
  run = failedAttempt(run.save(), combined);
  assert.equal(run.world().room, 13); assert.equal(run.world().discovery?.wallNeedsLine, true); assert.deepEqual(run.world().miloWaiting, waiting);
  run.step(combined);
  assert.equal(run.world().room, 0); assert.equal(run.world().discovery?.wallNeedsLine, false); assert.deepEqual(run.world().miloWaiting, waiting);
  assert.equal(object(run, 'milo').room, 0); assert.ok(object(run, 'milo').tags.includes('bound'));
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
});

const groundRiverCraft = (name: string) => p([e({ kind: 'craft', target: '', name, text: 'Actual driftwood boards secured with the real ledge safety line.', materials: ['safari-boards', 'safari-rope'], traits: ['wooden', 'flexible', 'portable', 'barrier'], place: 'table' })], { risk: 'uncertain' });

test('build and lay a real bridge from the ledge without moving the party across; reload and use it', () => {
  const run = discoveryJourney(discoverySceneSave('safari-ledge'));
  const build = groundRiverCraft('Ledge bridge');
  const lay = discoveryActionProposal(run.world(), 'safari-river', 'lay', '', ['$craft:1']);
  const start = run.world().turn;
  run.step({ ...build, effects: [...build.effects, ...lay.effects] });
  const secured = riverSupports(run.world());
  assert.deepEqual(secured.map(t => t.name), ['Ledge bridge']);
  assert.equal(run.world().turn, start + 2);
  assert.equal(run.world().discovery?.riverSide, 'ledge');
  assert.equal(object(run, 'safari-bank').tags.includes('open'), false);
  assert.equal(canLayRiverSupport(run.world(), secured[0].id), false);
  const restored = discoveryJourney(run.save());
  assert.deepEqual(riverSupports(restored.world()), secured);
  restored.act('safari-river', 'cross');
  restored.act('safari-river', 'return');
  restored.step(p([e({ kind: 'detach', target: secured[0].id })]));
  assert.deepEqual(riverSupports(restored.world()), []);
});

test('a player can lay reachable boards beside an existing line from the far bank', () => {
  const run = discoveryJourney(discoverySceneSave('safari-ledge'));
  run.take('safari-boards');
  run.act('safari-river', 'cross', '', ['safari-rope']);
  const world = run.world(), lay = discoveryActionProposal(world, 'safari-river', 'lay', '', ['safari-boards']);
  assert.ok(canLayRiverSupport(world, 'safari-boards'));
  assert.equal(checkProposal(world, { ...lay, risk: 'safe' }).ok, false);
  const failed = failedAttempt(run.save(), lay);
  assert.deepEqual(riverSupports(failed.world()).map(t => t.id), ['safari-rope']);
  assert.equal(object(failed, 'safari-boards').place, 'player');
  const beforeLay = failed.world(), installed = failed.step(lay);
  const receipt = stageRoomTurn(beforeLay, lay, installed).beats.find(beat => beat.target === 'safari-river' && beat.text.includes('spans the river'));
  assert.ok(receipt?.frame);
  assert.deepEqual(riverSupports(receipt.frame).map(t => t.id), ['safari-rope', 'safari-boards']);
  assert.deepEqual(riverSupports(failed.world()).map(t => t.id), ['safari-rope', 'safari-boards']);
  assert.equal(failed.world().discovery?.riverSide, 'bank');
  assert.ok(roomLayout(failed.world()).pointFor('player').left >= 69);
  assert.deepEqual(restoreSave(failed.save()), failed.world());
});

test('laying a crossing needs a reachable structural material', () => {
  const run = discoveryJourney(discoverySceneSave('safari-ledge'));
  assert.equal(canLayRiverSupport(run.world(), 'safari-rope'), false);
  assert.equal(canLayRiverSupport(run.world(), 'safari-bait'), false);
  const plan = (materials: string[]) => discoveryActionProposal(run.world(), 'safari-river', 'lay', '', materials);
  assert.equal(checkProposal(run.world(), plan([])).ok, false);
  assert.equal(checkProposal(run.world(), plan(['safari-boards', 'safari-rope'])).ok, false);
  run.act('safari-river', 'cross', '', ['safari-rope']);
  assert.equal(canLayRiverSupport(run.world(), 'safari-boards'), false);
  assert.match(checkProposal(run.world(), plan(['safari-boards'])).reason, /reach/i);
});

test('a formerly reachable ledge ground construction keeps its exact historical point and can support a real crossing after reload', () => {
  const run = discoveryJourney(discoverySceneSave('safari-ledge'));
  const build = groundRiverCraft('Ledge raft');
  run.step(build);
  const made = run.world().things.find(t => t.name === 'Ledge raft')!;
  assert.ok(made); assert.equal(made.position, undefined);
  assert.deepEqual(roomLayout(run.world()).pointFor(made.id), { left: 38, top: 34 });
  const restored = discoveryJourney(JSON.parse(JSON.stringify(run.save())));
  assert.deepEqual(restored.world(), run.world());
  restored.act('safari-river', 'cross', '', [made.id]);
  assert.ok(restored.world().attachments.some(a => a.material === made.id && a.target === 'safari-river'));
  restored.act('safari-river', 'return'); restored.act('safari-river', 'cross'); restored.act('safari-river', 'return'); restored.go(0);
  assert.equal(restored.world().room, 0);
});

test('a far-bank ground construction is placed on reachable dry floor and its real result can later support repeated crossings', () => {
  const run = discoveryJourney(discoverySceneSave('safari-ledge'));
  run.take('safari-boards'); run.take('safari-rope'); run.act('safari-river', 'cross', '', ['safari-rope']);
  run.step(p([e({ kind: 'detach', target: 'safari-rope' })]));
  const build = groundRiverCraft('Bank raft'), before = run.world();
  const checked = checkProposal(before, build);
  assert.ok(checked.ok, `Construction on the actual dry bank must not deposit its result on the opposite ledge: ${checked.reason}`);
  const built = run.step(build), made = run.world().things.find(t => t.name === 'Bank raft')!;
  assert.equal(made.room, 13); assert.equal(made.place, 'table');
  assert.ok(made.position && made.position.left >= 69);
  const staged = stageRoomTurn(before, build, built), drop = staged.beats.find(b => b.kind === 'transfer' && b.target === made.id)!;
  assert.ok(drop); assert.deepEqual(drop.point, made.position);
  assert.ok(roomLayout(drop.frame!).pointFor(made.id).left >= 69);
  const restored = discoveryJourney(JSON.parse(JSON.stringify(run.save())));
  assert.deepEqual(restored.world(), run.world());
  restored.take(made.id); assert.equal(object(restored, made.id).place, 'player');
  restored.act('safari-river', 'return'); restored.act('safari-river', 'cross', '', [made.id]);
  assert.ok(restored.world().attachments.some(a => a.material === made.id && a.target === 'safari-river'));
  restored.act('safari-river', 'return'); restored.act('safari-river', 'cross'); restored.act('safari-river', 'return'); restored.go(0);
  assert.equal(restored.world().room, 0);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(restored.save()))), restored.world());
});
