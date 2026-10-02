import {requestedOperatorIssue} from "../app/living-dungeon/journey/npc-operation";
import {roomDefinition} from "../app/living-dungeon/journey/rooms";
import {proposal,effect} from "./fixtures/journey";
import test from 'node:test';
import assert from 'node:assert/strict';
import {aiContext,restoreSave} from '../app/living-dungeon/journey/engine';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {expandedSave} from './fixtures/expanded-journey';
import {characterName,characterDialogue,CHARACTER_NAME_INSTRUCTIONS} from '../app/living-dungeon/character-identity';

test('current AI names keep original ids and do not rewrite saved world or walking positions',()=>{
 for(const [room,id,name]of [['archive','witness','Miss Morgue (Witness)'],['echo','echo','The Chairman Below (Echo)']] as const){
  const save=expandedSave(room,false),world=restoreSave(save)!,raw=JSON.stringify(world),before=roomLayout(world).pointFor(id);
  const context=aiContext(world),npc=context.things.find(t=>t.id===id)!;
  assert.equal(npc.name,name);assert.equal(characterName(world.things.find(t=>t.id===id)!),name);
  for(const addressed of [name,name.split(' (')[0],id]){
   const issue=requestedOperatorIssue(world,proposal([effect({kind:'tag',target:roomDefinition(world.room).door,tag:'open',enabled:true})]),`Ask ${addressed} to open the gate.`);
   assert.match(issue,new RegExp(`asked ${id} to open`),'Renamed NPC requests still prevent the player being substituted.');
  }
  assert.equal(JSON.stringify(world),raw);assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),world);
  assert.deepEqual(roomLayout(world).pointFor(id),before);
 }
 assert.match(CHARACTER_NAME_INSTRUCTIONS,/Witness and Echo remain understood role aliases/);
 assert.equal(characterName({id:'made-17',name:'Echo-shaped mask'}),'Echo-shaped mask','Player named creations are not renamed.');
});

test('speaker labels change without rewriting the player, quoted words or created names',()=>{
 assert.equal(characterDialogue('Echo: “Call the statue Echo.”'),'The Chairman Below (Echo): “Call the statue Echo.”');
 assert.equal(characterDialogue('The Witness: “Echo heard me.”'),'Miss Morgue (Witness): “Echo heard me.”');
 for(const line of ['You: “I call this Echo.”','Echo: now broken.'])assert.equal(characterDialogue(line),line);
});
