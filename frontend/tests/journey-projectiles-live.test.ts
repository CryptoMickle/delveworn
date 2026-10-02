import test from 'node:test';
import assert from 'node:assert/strict';
import {projectileSave} from './fixtures/projectiles';
import {expandedStep} from './fixtures/expanded-journey';
import {restoreSave,validProposal} from '../app/living-dungeon/journey/engine';
import {vitality} from '../app/living-dungeon/journey/combat';
import {burningPerson} from '../app/living-dungeon/journey/projectiles';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import live from './fixtures/projectiles-live.json';
test('captured real AI throws the actual torch and extinguishes Echo without healing or duplicate items',()=>{
 let save=projectileSave();const initial=restoreSave(save)!;
 for(const [i,reply]of live.entries()){
  assert.ok(validProposal(reply.proposal));save=expandedStep(save,reply.proposal);const w=restoreSave(save)!;
  assert.equal(w.turn,initial.turn+i+1);assert.equal(vitality(w,'echo').health,20);assert.equal(burningPerson(w,'echo'),i===0);
  assert.equal(w.things.filter(t=>t.id==='echo-torch').length,1);assert.ok(w.things.find(t=>t.id==='echo-torch')!.position);
 }
 const final=restoreSave(save)!;assert.equal(final.things.find(t=>t.id==='water-jug')!.water,initial.things.find(t=>t.id==='water-jug')!.water!-1);
 assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),final);
 const events=readJourney(save)!.memory.events;assert.ok(events.some(x=>x.key.startsWith('throw:')&&x.text.includes('hit')));assert.ok(events.some(x=>x.text.includes('flames on Echo went out')));
});
