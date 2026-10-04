import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, restoreSave, travelProposal } from '../app/living-dungeon/journey/engine';
import { newCampaignSave, newOpeningSave } from '../app/living-dungeon/journey/side-trip';
import { campaignReadProposal, CAMPAIGN_RECORD } from '../app/living-dungeon/journey/campaign-rules';
import { campaignDecisionPause } from '../app/living-dungeon/journey/campaign-feedback';
import { visibleOutcome } from '../app/living-dungeon/journey/outcome-summary';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { campaignStoryContext } from '../app/living-dungeon/journey/campaign-story';
import { effect as e, proposal as p, loan, rescue, wait } from './fixtures/journey';

const fresh = () => restoreSave(newCampaignSave())!;
test('a new personal account pauses queued intentions, ordinary chatter and replay do not', () => {
 let before = resolve(resolve(fresh(),loan,0).world,rescue,0).world;
 const result=resolve(before,travelProposal(before,1),0);
 assert.match(campaignDecisionPause(before,result)!,/Milo told you/);
 assert.equal(campaignDecisionPause(result.world,resolve(result.world,wait,0)),null);
 before=structuredClone(result.world);
 assert.equal(campaignDecisionPause(before,result),null);
 const old=restoreSave(newOpeningSave())!;
 assert.equal(campaignDecisionPause(old,resolve(old,wait,0)),null);
});
test('source reading pauses a queue once but neither spends time nor duplicates its source', () => {
 const before=fresh();before.room=2;
 const proposal=campaignReadProposal(before,CAMPAIGN_RECORD)!;assert.ok(proposal);
 const result=resolve(before,proposal,0);
 assert.equal(result.world.turn,before.turn);
 assert.match(campaignDecisionPause(before,result)!,/dated record/);
 assert.equal(campaignDecisionPause(result.world,resolve(result.world,proposal,0)),null);
 assert.ok(stageRoomTurn(before,proposal,result).beats.some(beat=>beat.text.includes('dated shift 18')));
});
test('a committed Milo reaction follows the rescue frame and adds no invented walk or turn', () => {
 const before=resolve(fresh(),loan,0).world,result=resolve(before,rescue,0);
 const event=result.world.campaign!.events.find(event=>event.id==='milo-freed')!;
 assert.ok(event?.speaker==='milo');
 const staged=stageRoomTurn(before,rescue,result);
 const freedom=staged.beats.findIndex(beat=>beat.target==='milo'&&beat.kind==='free');
 const speech=staged.beats.findIndex(beat=>beat.kind==='speech'&&beat.text===event.text);
 assert.ok(freedom>=0&&speech>freedom);
 assert.equal(staged.beats.filter(beat=>beat.text===event.text).length,1);
 assert.equal(staged.beats[speech].target,'milo');
 assert.ok(!staged.beats[speech].frame!.things.find(t=>t.id==='milo')!.tags.includes('bound'));
 assert.match(visibleOutcome(result.world,result.changes),/Milo/);
 assert.doesNotMatch(visibleOutcome(result.world,['You fall.',...result.changes]),/Milo:/);
 assert.doesNotMatch(visibleOutcome(result.world,['The remaining plan stops: The gate closed.',...result.changes]),/Milo:/);
});
test('campaign AI scene context offers optional current help without undiscovered document contents', () => {
 const world=fresh(),context=campaignStoryContext(world)!;
 assert.ok(context.situation);assert.deepEqual(context.knownAccounts,[]);
 assert.doesNotMatch(JSON.stringify(context),/shift 18|maintenance plan shows|I told Thud/);
 assert.equal(campaignStoryContext(restoreSave(newOpeningSave())!),undefined);
});


test('reading a new maintenance note pauses existing intentions even after a historical record read', () => {
 const start=fresh();start.room=2;
 const legacy=p([e({kind:'read',target:CAMPAIGN_RECORD,place:'player'})]);
 const before=resolve(start,legacy,0).world;
 const action=campaignReadProposal(before,CAMPAIGN_RECORD)!;
 const result=resolve(before,action,0);
 assert.match(campaignDecisionPause(before,result)!,/lever clasp.*different equipment/);
 assert.equal(result.world.turn,before.turn);
 assert.equal(campaignDecisionPause(result.world,resolve(result.world,action,0)),null);
});
