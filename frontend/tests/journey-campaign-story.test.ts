import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, restoreSave, travelProposal, type Resolution, type Save, type World } from '../app/living-dungeon/journey/engine';
import { newCampaignSave, newOpeningSave } from '../app/living-dungeon/journey/side-trip';
import { campaignEnding, campaignEventText, campaignGuidance, campaignReaction, campaignResume, campaignRoomGoal, campaignRoomStory, campaignStoryContext } from '../app/living-dungeon/journey/campaign-story';
import { campaignReadProposal, CAMPAIGN_RECORD } from '../app/living-dungeon/journey/campaign-rules';
import { readJourney, type JourneyMemory } from '../app/living-dungeon/journey/journal-memory';
import { effect as e, proposal as p, loan, rescue, wait } from './fixtures/journey';

const fresh = () => restoreSave(newCampaignSave())!;
const thing = (w: World, id: string) => w.things.find(t => t.id === id)!;
const at = (room: number) => { const w = fresh(); w.room = room; w.visited = [...new Set([...w.visited, room])]; return w; };
const emptyMemory: JourneyMemory = { events: [], words: [] };
const resolution = (w: World): Resolution => ({ world: w, success: true, changes: [] });
function finish(save: Save, action: Parameters<typeof resolve>[1]) {
  const result = resolve(restoreSave(save)!, action, 0);
  assert.ok(result.success, result.changes.join(' '));
  return { ...save, entries: [...save.entries, { proposal: action, roll: 0 }] };
}

// These are presentation state tests. The separate campaign-rules tests replay
// source reading and the entire saved event boundary through the real engine.
test('all eleven campaign rooms have concise distinct situations and optional idea help without mutating the world', () => {
  const stories = new Set<string>();
  for (const room of [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11]) {
    const w = at(room), before = structuredClone(w);
    const story = campaignRoomStory(w), goal = campaignRoomGoal(w), help = campaignGuidance(w);
    assert.ok(story && story.length < 550, `room ${room}`);
    assert.ok(goal && help?.observations.length && help.possibilities.length, `room ${room}`);
    assert.doesNotMatch(story, /materials:\[|forge-guard|brace\(|Step 1|must rescue Thud|must visit every/i);
    stories.add(story);
    assert.deepEqual(w, before, `read-only room ${room}`);
  }
  assert.equal(stories.size, 11);
});

test('unmarked journeys get no campaign presentation, reactions, ending or new lore context', () => {
  const w = restoreSave(newOpeningSave())!;
  assert.equal(campaignRoomStory(w), null);
  assert.equal(campaignRoomGoal(w), null);
  assert.equal(campaignGuidance(w), null);
  assert.equal(campaignResume(w, emptyMemory), null);
  assert.equal(campaignReaction(w, resolution(w)), null);
  assert.equal(campaignEventText('milo-promise', w, w), null);
  assert.equal(campaignStoryContext(w), undefined);
  w.won = true;
  assert.equal(campaignEnding(w), null);
});

test('opening does not expose the later Thud account, future documents or an assigned player debt', () => {
  const w = fresh();
  assert.match(campaignRoomStory(w)!, /accept, refuse or replace/);
  assert.doesNotMatch(JSON.stringify(campaignStoryContext(w)), /Thud|shift 18|pen clerk|four emergency|lift-route-plan/);
  assert.deepEqual(w.agreements, []);
  assert.deepEqual(w.living!.debts, []);
});

test('absent, home, defeated or remote-waiting Milo has no opening speech or offered help', () => {
  for (const state of ['away', 'home', 'defeated', 'waiting'] as const) {
    const w = fresh();
    if (state === 'away') thing(w, 'milo').room = 7;
    if (state === 'home') w.miloHome = { from: 3, turn: 0 };
    if (state === 'defeated') w.combat = { health: { milo: 0 }, engaged: [], disarmed: [], surrendered: [], openingTurn: null };
    if (state === 'waiting') { w.miloWaiting = { room: 7, point: { left: 20, top: 70 } }; thing(w, 'milo').room = 7; }
    assert.doesNotMatch(campaignRoomStory(w) ?? '', /Milo whispers|inspector/);
    assert.ok(!campaignGuidance(w)?.possibilities.some(line => line.startsWith('You can ask Milo')), state);
    assert.equal(campaignEventText('milo-promise', w, { ...w, room: 1 }), null, state);
  }
});

test('actual rescue produces one stored local reaction; a boast, failed attempt or rereading the result does not', () => {
  const w = fresh();
  const claim = resolve(w, p([e({ target: 'gary', text: 'I freed Milo and repaired every machine.' })]), 0);
  assert.equal(campaignReaction(w, claim), null);
  const borrowed = resolve(w, loan, 0).world;
  const freed = resolve(borrowed, rescue, 0);
  assert.equal(campaignReaction(borrowed, freed)?.speaker, 'milo');
  assert.equal(campaignReaction(borrowed, freed)?.id, 'milo-freed');
  assert.equal(campaignReaction(freed.world, resolution(freed.world)), null);
  assert.equal(campaignReaction(freed.world, resolve(freed.world, wait, 0)), null);
});

test('Milo’s rescue reaction follows the chosen real tool, even while another method is available', () => {
  const texts = new Set<string>();
  for (const tool of ['key', 'equipped-sword', 'planks']) {
    let save = finish(newCampaignSave(), loan);
    const before = restoreSave(save)!;
    const action = p([e({ kind: 'unshackle', target: 'milo', materials: [tool] })], { risk: tool === 'key' ? 'safe' : 'bold' });
    const result = resolve(before, action, 0);
    assert.ok(result.success, result.changes.join(' '));
    const reaction = campaignReaction(before, result)!;
    assert.equal(reaction.id, 'milo-freed');
    assert.equal(reaction.speaker, 'milo');
    assert.match(reaction.text, tool === 'key' ? /lock.*key/i : tool === 'planks' ? /Wood against iron/ : /swords/);
    if (tool === 'key') {
      const liveReply = campaignReaction(before, result, action)!;
      assert.match(liveReply.text, /promised to give back/);
      assert.match(liveReply.text, /hold the gate/);
      const withoutPlanks = structuredClone(result.world);
      thing(withoutPlanks, 'planks').tags.push('broken');
      assert.doesNotMatch(campaignReaction(before, { ...result, world: withoutPlanks }, action)!.text, /hold the gate/);
      assert.match(reaction.text, /A lock. A key/);
    }
    texts.add(reaction.text);
    save = finish(save, action);
    assert.equal(restoreSave(JSON.parse(JSON.stringify(save)))!.campaign!.events.find(event => event.id === 'milo-freed')!.text, reaction.text);
  }
  assert.equal(texts.size, 3);
  const before = fresh(), after = structuredClone(before);
  thing(after, 'milo').tags = thing(after, 'milo').tags.filter(tag => tag !== 'bound');
  const laterUnexecutedTool = p([e({ kind: 'tag', target: 'milo', tag: 'bound', enabled: false }), e({ kind: 'unshackle', target: 'milo', materials: ['equipped-sword'] })]);
  assert.doesNotMatch(campaignEventText('milo-freed', before, after, laterUnexecutedTool)!.text, /sword/, 'a later planned step is not evidence of the method already used');
});

test('Thud and Milo acknowledge only their learned promise in a real local reunion', () => {
  const before = at(3), met = structuredClone(before);
  met.room = 7; met.visited.push(7);
  const unknown = campaignEventText('thud-met', before, met)!;
  assert.equal(unknown.speaker, 'thud');
  assert.doesNotMatch(unknown.text, /Milo|promise|came back/);
  met.campaign!.knowledge.push({ fact: 'milo-promise', source: 'milo', room: 1, turn: 2, text: 'Milo’s own promise.' });
  thing(met, 'milo').tags = thing(met, 'milo').tags.filter(tag => tag !== 'bound');
  const reunion = campaignEventText('thud-met', before, met)!;
  assert.equal(reunion.speaker, 'thud');
  assert.match(reunion.text, /Milo.*came back/);
  const freed = structuredClone(met); thing(freed, 'thud').tags = thing(freed, 'thud').tags.filter(tag => tag !== 'bound');
  const release = campaignEventText('thud-freed', met, freed)!;
  assert.equal(release.speaker, 'milo');
  assert.match(release.text, /Thud.*what I promised/);
  assert.equal(campaignEventText('thud-met', before, freed), null, 'one compound arrival and release must not add both reunion lines');
  assert.equal(campaignEventText('thud-freed', freed, freed), null);
  assert.deepEqual(freed.living!.debts, []);
  for (const state of ['absent', 'home', 'waiting', 'defeated'] as const) {
    const remote = structuredClone(met);
    if (state === 'absent') thing(remote, 'milo').room = 0;
    if (state === 'home') remote.miloHome = { from: 3, turn: 3 };
    if (state === 'waiting') { remote.miloWaiting = { room: 1, point: { left: 20, top: 70 } }; thing(remote, 'milo').room = 1; }
    if (state === 'defeated') remote.combat = { health: { milo: 0 }, engaged: [], disarmed: [], surrendered: [], openingTurn: null };
    assert.doesNotMatch(campaignEventText('thud-met', before, remote)!.text, /Milo|came back/, state);
    const free = structuredClone(remote); thing(free, 'thud').tags = thing(free, 'thud').tags.filter(tag => tag !== 'bound');
    assert.equal(campaignEventText('thud-freed', remote, free)?.speaker, 'thud', state);
  }
});

test('a real Kevin arrival reveals Milo’s own promise once and the remembered text survives reload', () => {
  let save = newCampaignSave();
  save = finish(save, loan); save = finish(save, rescue);
  const before = restoreSave(save)!;
  const travel = travelProposal(before, 1), result = resolve(before, travel, 0);
  const reaction = campaignReaction(before, result)!;
  assert.equal(reaction.id, 'milo-promise');
  assert.equal(reaction.speaker, 'milo');
  assert.match(reaction.text, /I told Thud.*checking exits.*when I last saw him/);
  save = finish(save, travel);
  const reloaded = readJourney(JSON.parse(JSON.stringify(save)))!;
  assert.equal(reloaded.world.campaign!.events.find(event => event.id === reaction.id)!.text, reaction.text);
  assert.equal(campaignReaction(reloaded.world, resolution(reloaded.world)), null);
  assert.equal(reloaded.world.living!.debts.length, 0);
});

test('source discovery is a committed free reaction and never speaks through an absent character', () => {
  const before = at(2);
  thing(before, 'milo').room = 0;
  const action = campaignReadProposal(before, CAMPAIGN_RECORD)!;
  const result = resolve(before, action, 0), reaction = campaignReaction(before, result)!;
  assert.equal(result.world.turn, before.turn);
  assert.equal(reaction.id, 'thud-clasp-read');
  assert.equal(reaction.speaker, undefined);
  assert.match(reaction.text, /dated shift 18/);
  assert.match(reaction.text, /not a report of his condition now/);
  assert.equal(campaignReaction(result.world, resolution(result.world)), null);
});

test('damaged or absent source has no invitation pretending it is intact and readable', () => {
  const w = at(2);
  assert.match(campaignRoomStory(w)!, /dated intake record/);
  thing(w, CAMPAIGN_RECORD).tags.push('broken');
  assert.doesNotMatch(campaignRoomStory(w)!, /dated intake record/);
  w.things = w.things.filter(t => t.id !== CAMPAIGN_RECORD);
  assert.doesNotMatch(campaignRoomStory(w)!, /dated intake record/);
  assert.ok(!w.campaign!.knowledge.length);
});

test('Echo presentation distinguishes no, pending, stopped and delivered reports without inventing knowledge', () => {
  for (const state of [undefined, 'pending', 'stopped', 'sent'] as const) {
    const w = at(3);
    if (state) w.reports.push({ id: 'real-report', kind: 'construction', detail: 'You built a screen.', madeAt: 1, dueAt: 3, status: state });
    const text = campaignRoomStory(w)!;
    if (state === 'sent') assert.match(text, /Delivered reports.*construction/);
    else assert.match(text, /No report reached/);
    assert.doesNotMatch(text, /all your actions|knows everything|must pay/);
  }
  const w = at(3); thing(w, 'echo-door').tags.push('open');
  assert.match(campaignRoomStory(w)!, /already open/);
});

test('Works presentation separates a crossing, drained passage and water power; governor state changes none of them', () => {
  const w = at(6);
  assert.match(campaignRoomStory(w)!, /Floodwater covers/);
  assert.doesNotMatch(campaignRoomStory(w)!, /rising|countdown|hurry/);
  w.attachments.push({ material: 'rope', target: 'works-exit', mode: 'brace' });
  assert.match(campaignRoomStory(w)!, /secured crossing/);
  thing(w, 'works-sluice').tags.push('open');
  assert.match(campaignRoomStory(w)!, /drained.*drive is not running/);
  thing(w, 'works-pump').tags = thing(w, 'works-pump').tags.filter(tag => tag !== 'broken');
  const flowing = campaignRoomStory(w);
  assert.match(flowing!, /Water runs/);
  thing(w, 'heart-governor').tags = ['metal', 'broken'];
  assert.equal(campaignRoomStory(w), flowing);
});

test('Lift offers a real stopping point for both drives and cannot claim source contents before they were read', () => {
  const w = at(8);
  assert.match(campaignRoomStory(w)!, /Neither the water drive/);
  assert.doesNotMatch(campaignGuidance(w)!.observations.join(' '), /four emergency passages/);
  thing(w, 'lift-winch').tags = thing(w, 'lift-winch').tags.filter(tag => tag !== 'broken');
  assert.match(campaignRoomStory(w)!, /repaired hand winch/);
  assert.match(campaignRoomGoal(w)!, /working way home/);
  w.campaign!.knowledge.push({ fact: 'lift-plan', source: 'lift-route-plan', room: 8, turn: 0, text: 'An actual recorded plan.' });
  assert.match(campaignGuidance(w)!.observations.join(' '), /not opening them/);
  thing(w, 'works-pump').tags = ['metal']; thing(w, 'works-sluice').tags.push('open');
  assert.match(campaignRoomStory(w)!, /water drive.*hand winch/i);
});

test('self-named forged equipment gets a grounded function reaction; the same name alone grants no ability', () => {
  const before = at(9), after = structuredClone(before);
  after.things.push({ id: 'made-personal', name: 'Crooked crow', kind: 'object', room: 'party', place: 'player', tags: ['metal', 'tool', 'portable'], description: 'My own long lever.' });
  assert.equal(campaignEventText('forged-tool', before, after), null);
  after.living!.functions['made-personal'] = ['heavy-pry'];
  const line = campaignEventText('forged-tool', before, after)!;
  assert.match(line.text, /Crooked crow.*risky attempt.*governor/);
  assert.doesNotMatch(line.text, /infinite|any machinery|automatically/);
  assert.equal(campaignEventText('forged-tool', after, after), null);
});

test('Office distinguishes a fitted seal from a carried seal without claiming ownership or friendship', () => {
  const w = at(10);
  thing(w, 'control-seal').place = 'player'; thing(w, 'control-seal').room = 'party';
  assert.match(campaignRoomStory(w)!, /seal travels with your party/);
  w.attachments.push({ material: 'control-seal', target: 'office-register', mode: 'brace' });
  thing(w, 'control-seal').place = 'table'; thing(w, 'control-seal').room = 10;
  assert.match(campaignRoomStory(w)!, /seal sits in the register.*wire carries the order/);
  assert.doesNotMatch(campaignRoomStory(w)!, /belongs to you|trusts you|only.*manifold/);
  for (const id of ['control-seal', 'office-register']) {
    const broken = structuredClone(w); thing(broken, id).tags.push('broken');
    assert.match(campaignRoomStory(broken)!, /unable to authorise/);
    assert.doesNotMatch(campaignRoomStory(broken)!, /wire carries the order/);
  }
});

test('Heart separates open exits, reversible stop and permanent damage without forcing any control', () => {
  const w = at(11);
  assert.match(campaignRoomStory(w)!, /route home is already open/);
  thing(w, 'heart-manifold').tags.push('open');
  thing(w, 'heart-governor').tags = ['metal'];
  assert.match(campaignRoomStory(w)!, /Four emergency routes.*waiting to be restarted/);
  thing(w, 'heart-governor').tags.push('broken');
  assert.match(campaignRoomStory(w)!, /silenced its machinery for good/);
  assert.doesNotMatch(campaignRoomStory(w)!, /everyone is free|lift stops|cooling stops/);
});

test('resume uses the latest actual consequence, chosen goal, active terms and warnings; no guessed quest', () => {
  const w = at(3); w.turn = 12;
  w.campaign!.events.push({ id: 'milo-freed', turn: 1, room: 0, text: 'Milo was freed.', speaker: 'milo' });
  w.living!.notes.push({ id: 'goal', turn: 1, text: 'My goal: Leave by my own route.' });
  w.living!.debts.push({ id: 'loan', person: 'kevin', condition: 'return-item', item: 'hammer', status: 'active', text: 'I will return it.' });
  w.echoReserve!.phase = 'warned'; w.echoReserve!.message = 'The Chairman plans to prepare the actual water jug.';
  const memory: JourneyMemory = { words: [], events: [{ id: '12:1:0', source: 'outcome', kind: 'combat', key: 'health:player', actor: 'world', subjects: ['player'], turn: 12, room: 3, text: 'You were injured in the fight.', important: true }] };
  const resumed = campaignResume(w, memory)!;
  assert.equal(resumed.event, 'You were injured in the fight.');
  assert.equal(resumed.goal, 'Leave by my own route.');
  assert.match(resumed.agreements.join(' '), /Return Kevin’s spare hammer.*Kevin/);
  assert.match(resumed.warnings.join(' '), /water jug/);
  assert.doesNotMatch(JSON.stringify(resumed), /must rescue Thud/);
});

test('a short ending is complete, does not reveal unknown Thud and never conjures a paid item into the player’s hand', () => {
  const w = at(3); w.won = true;
  thing(w, 'milo').tags = thing(w, 'milo').tags.filter(tag => tag !== 'bound');
  thing(w, 'hammer').room = 3; thing(w, 'hammer').place = 'echo';
  w.living!.gifts = { hammer: { from: 'player', to: 'echo', previousLoans: [], turn: 4, gateService: 'echo-door' } };
  const ending = campaignEnding(w)!;
  assert.equal(ending.status, 'won');
  assert.equal(ending.title, 'You found your way.');
  assert.match(ending.facts.join(' '), /paid Kevin’s spare hammer/);
  assert.doesNotMatch(JSON.stringify(ending), /Thud|unfinished|true ending|hammer in your hand|keep.*hammer/);
});

test('endings distinguish Milo with you, waiting elsewhere and already home; no remote voice or reunion', () => {
  for (const state of ['with', 'waiting', 'home', 'absent'] as const) {
    const w = at(8); w.won = true;
    thing(w, 'milo').tags = thing(w, 'milo').tags.filter(tag => tag !== 'bound');
    if (state === 'waiting') { w.miloWaiting = { room: 7, point: { left: 20, top: 70 } }; thing(w, 'milo').room = 7; }
    if (state === 'home') { w.miloHome = { from: 3, turn: 4 }; thing(w, 'milo').room = 4; }
    if (state === 'absent') thing(w, 'milo').room = 0;
    const ending = campaignEnding(w)!;
    if (state === 'with') assert.match(ending.reaction!, /^Milo:/);
    else { assert.equal(ending.reaction, null); assert.doesNotMatch(ending.introduction, /unfolds his map|embrace|reunited/); }
    if (state === 'waiting') assert.match(ending.facts.join(' '), /waiting in The Beast Pens/);
    if (state === 'home') assert.match(ending.introduction, /home before you/);
  }
});

test('Thud’s last-known account, local freedom and actual homecoming stay different in the ending', () => {
  const w = at(3); w.won = true;
  w.campaign!.knowledge.push({ fact: 'thud-record', source: CAMPAIGN_RECORD, room: 2, turn: 2, text: 'Last known location.' });
  assert.match(campaignEnding(w)!.facts.join(' '), /did not establish his current condition/);
  w.visited.push(7);
  assert.match(campaignEnding(w)!.facts.join(' '), /remains held/);
  thing(w, 'thud').tags = thing(w, 'thud').tags.filter(tag => tag !== 'bound');
  assert.match(campaignEnding(w)!.facts.join(' '), /free of his clasp and remains/);
  w.thudHome = { version: 1, from: 7, turn: 8, route: 'lift', liftPower: 'manual' };
  assert.match(campaignEnding(w)!.facts.join(' '), /repaired manual lift/);
  assert.doesNotMatch(campaignEnding(w)!.facts.join(' '), /remains held|still in the pens/);
});

test('loss suppresses campaign banter and does not pretend a victory or a rewind', () => {
  for (const fallen of ['player', 'milo']) {
    const before = at(11), after = structuredClone(before);
    after.combat = { health: { [fallen]: 0 }, engaged: [], disarmed: [], surrendered: [], openingTurn: null };
    after.campaign!.events.push({ id: 'forged-tool', turn: 8, room: 11, text: 'A new tool.' });
    assert.equal(campaignReaction(before, resolution(after)), null);
    assert.equal(campaignRoomStory(after), null);
    const ending = campaignEnding(after)!;
    assert.equal(ending.status, 'lost'); assert.equal(ending.reaction, null);
    assert.match(ending.facts.join(' '), /journal before starting another/);
    assert.doesNotMatch(ending.facts.join(' '), /Nothing.*undone|preserved|archived|kept after/);
    assert.doesNotMatch(ending.introduction, /You found your way|Milo unfolds/);
  }
});
