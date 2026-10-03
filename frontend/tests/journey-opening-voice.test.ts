import test from 'node:test';import assert from 'node:assert/strict';
import {restoreSave,resolve} from '../app/living-dungeon/journey/engine';
import {newOpeningSave,newHeartSave} from '../app/living-dungeon/journey/side-trip';
import {spokenOutcome} from '../app/living-dungeon/journey/voice-copy';
import {effect as e,proposal as p,wait} from './fixtures/journey';
import {openingAtStores} from './fixtures/opening-playthrough';

test('a failed Gary attack speaks failure, injury and pending warning in their real order',()=>{
 const world=restoreSave(newOpeningSave())!,r=resolve(world,p([e({kind:'strike',target:'gary'})],{risk:'bold'}),99),spoken=spokenOutcome(r.changes,r.world);
 assert.equal(r.world.opening?.gary.state,'warned');assert.match(spoken,/attempt failed/);assert.match(spoken,/hits back|health/i);assert.match(spoken,/Gary will inspect the workbench after your next attempt/);
 assert.ok(spoken.indexOf('attempt failed')<spoken.indexOf('Gary will inspect'));assert.doesNotMatch(spoken,/Gary:|You:/);
});
test('Kevin warning remains audible without saying a failed theft already transferred the key',()=>{
 const world=restoreSave(openingAtStores())!,r=resolve(world,p([e({kind:'move',target:'supply-key',place:'player'})],{risk:'bold'}),99),spoken=spokenOutcome(r.changes,r.world);
 assert.equal(r.world.opening?.kevin.state,'warned');assert.match(spoken,/attempt failed/);assert.match(spoken,/Kevin will guard uncollected spare stock/);assert.equal(r.world.things.find(t=>t.id==='supply-key')!.place,'kevin');assert.doesNotMatch(spoken,/supply key is (?:yours|in your satchel)/i);
});
test('the response does not repeat an expired warning and legacy readback stays unchanged',()=>{
 const world=restoreSave(newOpeningSave())!,first=resolve(world,p([e({kind:'tag',target:'door',tag:'open',enabled:true})],{risk:'bold'}),99),next=resolve(first.world,wait,0);
 assert.equal(next.world.opening?.gary.state,'settled');assert.doesNotMatch(spokenOutcome(next.changes,next.world),/after your next attempt/);
 const changes=['This step fails. Suspicion rises here; time still passes. Earlier completed steps remain.','Gary hits back for 3 damage. Health: 24 → 21/24.'];
 assert.equal(spokenOutcome(changes,restoreSave(newHeartSave())),spokenOutcome(changes));
});

test('a multistep failed theft speaks final health at its actual point in the sequence',()=>{
 let world=restoreSave(newOpeningSave())!;world=resolve(world,p([e({kind:'strike',target:'gary'})],{risk:'bold'}),0).world;
 const request=p(['bell','planks','cloth','rope','key'].map(target=>e({kind:'move',target,place:'player'})),{risk:'bold'}),r=resolve(world,request,99),before=JSON.stringify(r),spoken=spokenOutcome(r.changes,r.world);
 assert.equal(r.world.combat!.health.player,6);assert.equal(r.world.opening!.gary.state,'warned');
 assert.match(spoken,/Your health is now 6 out of 24/);assert.doesNotMatch(spoken,/health is now (?:18|15|12|9) out of 24/);
 assert.ok(spoken.indexOf('attempt failed')<spoken.indexOf('health is now 6'));assert.ok(spoken.indexOf('health is now 6')<spoken.indexOf('Gary will inspect'));
 assert.equal((spoken.match(/Gary will inspect/g)??[]).length,1);assert.equal(JSON.stringify(r),before,'compact speech must not rewrite committed changes');
});
test('terminal loss takes priority and final health for different affected people stays in event order',()=>{
 const hit=resolve(restoreSave(newOpeningSave())!,p([e({kind:'strike',target:'gary'})],{risk:'bold'}),0),hitSpeech=spokenOutcome(hit.changes,hit.world),world=hit.world;
 assert.match(hitSpeech,/Health is now 5 out of 12/);assert.match(hitSpeech,/Your health is now 21 out of 24/);assert.ok(hitSpeech.indexOf('5 out of 12')<hitSpeech.indexOf('21 out of 24'));
 const burn=resolve(world,p([e({kind:'throw',target:'gary',materials:['torch']})],{risk:'bold'}),0),spoken=spokenOutcome(burn.changes,burn.world);
 assert.match(spoken,/Health is now 1 out of 12/);assert.ok(!/after your next attempt/.test(spoken));
 const dead=structuredClone(world);dead.combat!.health.player=1;
 const loss=resolve(dead,p([e({kind:'strike',target:'gary'})],{risk:'bold'}),99);assert.match(spokenOutcome(loss.changes,loss.world),/^You fall\./);assert.doesNotMatch(spokenOutcome(loss.changes,loss.world),/after your next attempt/);
});
test('Kevin warning excludes a hammer already collected before the failure',()=>{
 const world=restoreSave(openingAtStores())!,r=resolve(world,p([e({kind:'move',target:'hammer',place:'player'}),e({kind:'tag',target:'supply-hatch',tag:'open',enabled:true})],{risk:'bold'}),99),spoken=spokenOutcome(r.changes,r.world);
 assert.equal(r.world.things.find(t=>t.id==='hammer')!.place,'player');assert.match(spoken,/uncollected spare stock/);assert.doesNotMatch(spoken,/guard his spare hammer/);
});

test('simultaneous burning and retaliation retain both final health facts and the pending response window',()=>{
 let world=restoreSave(openingAtStores())!;
 world=resolve(world,p([e({kind:'throw',target:'kevin',materials:['stores-torch']})],{risk:'bold'}),0).world;
 const r=resolve(world,p([e({kind:'strike',target:'kevin'})],{risk:'bold'}),99),spoken=spokenOutcome(r.changes,r.world);
 assert.equal(r.world.combat!.health.kevin,14);assert.equal(r.world.combat!.health.player,16);assert.equal(r.world.opening!.kevin.state,'warned');
 assert.match(spoken,/14 out of 20/);assert.match(spoken,/16 out of 24/);assert.match(spoken,/After your next attempt, Kevin will guard uncollected spares and end free access/);
 assert.ok(spoken.indexOf('14 out of 20')<spoken.indexOf('16 out of 24'));assert.ok(spoken.indexOf('16 out of 24')<spoken.indexOf('After your next attempt'));assert.ok(spoken.length<300);
});
