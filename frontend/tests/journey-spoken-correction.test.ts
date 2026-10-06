import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import captured from './fixtures/player-roles-live.json';
import {restoreSave,resolve,type Proposal,type Save} from '../app/living-dungeon/journey/engine';
import {readJourney,groundedContext} from '../app/living-dungeon/journey/journal-memory';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {spokenCorrection,spokenCorrectionIssue,sameCorrectionMechanics} from '../app/living-dungeon/journey/spoken-correction';
import {placementStep} from './fixtures/object-placement';
import {effect,proposal} from './fixtures/journey';

const recorded=captured[5], save=recorded.request.save as Save, request=recorded.request.text;
const original=recorded.reply.proposal as Proposal;
const world=()=>restoreSave(save)!;
const correction=spokenCorrection(world(),request)!;
const repaired:Proposal={...original,effects:original.effects.map(e=>e.kind==='say'&&e.target==='player'
 ? {...e,text:`I’m not an inspector. ${e.text}`}
 : e.kind==='say'&&e.target==='gary'?{...e,text:'An inspector’s title would not change my terms. Free him, then return my key before you leave.'}:e)};
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

test('captured admission is a short explicit utterance, not its surrounding narration or bargain',()=>{
 assert.deepEqual(correction,{utterance:'I’m not an inspector.',recipient:'gary'});
 assert.match(spokenCorrectionIssue(correction,original),/omitted/);
 assert.equal(spokenCorrectionIssue(correction,repaired),'');
 assert.equal(sameCorrectionMechanics(original,repaired),true);
 const older=world();delete older.opening;assert.equal(spokenCorrection(older,request),undefined);
});

test('negated, hypothetical, historical and third-party quotations stay with the interpreter',()=>{
 for(const text of [
  'I do not tell Gary, “Actually, I’m not an inspector.”',
  'I won’t tell Gary, “Actually, I’m not an inspector.”',
  'If I tell Gary, “Actually, I’m not an inspector,” would that help?',
  'I could tell Gary, “Actually, I’m not an inspector.”',
  'I ask Gary whether I should say, “Actually, I’m not an inspector.”',
  'I remember telling Gary, “Actually, I’m not an inspector.”',
  'I tell Gary that Milo says, “Actually, I’m not an inspector.”',
  'Gary says, “Actually, I’m not an inspector.”',
  'Gary: “Actually, I’m not an inspector.”',
  'I hear “Actually, I’m not an inspector,” says Gary.',
  'I quote Gary: “Actually, I’m not an inspector.”',
  'I tell Gary, “If I’m not an inspector, why trust me?”',
  'I tell Gary, “I never said I’m not an inspector.”',
  'I tell Gary, “I’m not angry.”',
  'I let Gary speak: “Actually, I’m not an inspector.”',
  'I ask Gary to repeat: “Actually, I’m not an inspector.”',
  'I consider telling Gary: “Actually, I’m not an inspector.”',
  'I decline to tell Gary: “Actually, I’m not an inspector.”',
  'I tell Gary to say: “Actually, I’m not an inspector.”',
  'I tell Gary to announce: “Actually, I’m not an inspector.”',
  'I tell Gary to deny it: “Actually, I’m not an inspector.”',
  'I lower my hand while Gary speaks. “Actually, I’m not an inspector.” I wait for Gary’s answer.',
  'I tell Gary, “Actually, Milo thinks I lied about the key.”',
  'I tell Gary, “Actually, I am not saying I lied about being an inspector.”',
 ]) assert.equal(spokenCorrection(world(),text),undefined,text);
 assert.deepEqual(spokenCorrection(world(),'I tell Gary, "Actually, I was bluffing about my title."'),{utterance:'I was bluffing about my title.',recipient:'gary'});
 assert.deepEqual(spokenCorrection(world(),'I say to Gary: “Actually, I lied about my title.”'),{utterance:'I lied about my title.',recipient:'gary'});
 assert.deepEqual(spokenCorrection(world(),'I confess: “I lied about my title.” I wait for Gary’s answer.'),{utterance:'I lied about my title.',recipient:'gary'});
 assert.deepEqual(spokenCorrection(world(),'I nod. “I was wrong about that promise.” I wait for Milo’s response.'),{utterance:'I was wrong about that promise.',recipient:'milo'});
 assert.equal(spokenCorrection(world(),'I nod. “I was wrong about that promise.” I point at Milo.'),undefined);
});

async function interpret(sequence:Proposal[]) {
 journeyAiInternals.clearCache();let calls=0;
 const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:request,requestId:'spoken-correction-captured'})}),{
  env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',
  fetchImpl:async(_url,init)=>{
   const body=JSON.parse(String(init!.body));calls++;
   assert.deepEqual(JSON.parse(providerInputText(body)).spokenCorrection,correction);
   assert.match(providerInstructionsText(body),/answer the correction substantively/);
   assert.match(providerInstructionsText(body),/Never create friendship, consent, permission/);
   if(calls===2)assert.match(providerInstructionsText(body),/explicit spoken correction.*omitted/);
   return Response.json({status:'completed',output_text:JSON.stringify(sequence[Math.min(calls-1,sequence.length-1)])});
  },
 });
 return {calls,body:await response.json()};
}

test('one existing repair preserves actual correction and NPC reply without changing the bargain',async()=>{
 const {calls,body}=await interpret([original,repaired]);assert.equal(calls,2);assert.equal(body.source,'ai');assert.deepEqual(body.proposal,repaired);
 const before=world(),oldResult=resolve(before,original,0).world,nextResult=resolve(before,body.proposal,0).world;
 const mechanics=(w:typeof before)=>({...w,memories:[],living:{...w.living,facts:[]}});
 assert.deepEqual(mechanics(nextResult),mechanics(oldResult));
 assert.equal(nextResult.things.find(t=>t.id==='gary')!.tags.includes('friendly'),oldResult.things.find(t=>t.id==='gary')!.tags.includes('friendly'));
 let next=placementStep(save,body.proposal);
 next=placementStep(next,proposal([effect({kind:'say',target:'gary',text:'My key must come back before you leave.'})]));
 const replay=readJourney(next)!;
 const context=groundedContext(replay.world,replay.memory,'Gary, what do you think of me now?','gary');
 assert.ok(context.history.words.some(w=>w.speaker==='player'&&w.text==='I’m not an inspector. I promise to return your key after I unlock Milo’s chains.'));
 assert.ok(context.history.words.some(w=>w.speaker==='gary'&&w.text.startsWith('An inspector’s title')));
 assert.ok(context.history.words.every(w=>!w.text.includes('I lower my outstretched hand')));
});

test('a second omitted correction does not become an executable partial proposal',async()=>{
 const {calls,body}=await interpret([original]);assert.equal(calls,2);assert.equal(body.proposal.status,'clarify');assert.deepEqual(body.proposal.effects,[]);assert.deepEqual(body.proposal.agreements,[]);
});

test('correction repair cannot add friendship, consent, ownership or a different bargain',async()=>{
 const changed={...repaired,effects:[...repaired.effects,effect({kind:'tag',target:'gary',tag:'friendly',enabled:true})]};
 const {calls,body}=await interpret([original,changed]);assert.equal(calls,2);assert.equal(body.source,'unavailable');assert.equal(body.proposal,null);assert.deepEqual(body.validationIssues,['correction-changed-actions']);
 assert.equal(sameCorrectionMechanics(original,{...repaired,agreements:[]}),false);
 assert.equal(sameCorrectionMechanics(original,{...repaired,risk:'safe'}),false);
});

test('a correction and substantive reply supplied on the first call need no extra call',async()=>{
 const {calls,body}=await interpret([repaired]);assert.equal(calls,1);assert.deepEqual(body.proposal,repaired);
 assert.match(spokenCorrectionIssue(correction,{...repaired,effects:repaired.effects.filter(e=>e.target!=='gary')}),/own substantive reply/);
});

test('historical captured omission remains exact and is not retroactively rewritten',()=>{
 const replay=readJourney(captured[7].request.save)!;
 assert.equal(hash(replay.world),'dc7338fc809efff00ca3e07aaf4ce655b3422af7a25756ce6449e184bdbaabfb');
 assert.equal(hash(replay.memory),'ae38248eca208ec9e405c2705cd46d961db7823e5bcc44bc55ec400d5c02b03e');
 assert.ok(replay.memory.words.some(w=>w.text.includes('conduct the inspection')));
 assert.ok(replay.memory.words.every(w=>!w.text.includes('not an inspector')));
});
