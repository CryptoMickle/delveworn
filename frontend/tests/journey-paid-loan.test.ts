import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
/** Provider-seam regressions: no paid model calls. These prove prompt delivery,
 * consent, ownership and replay, not the model's natural-language performance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {newCampaignSave} from '../app/living-dungeon/journey/side-trip';
import {restoreSave,resolve,type Save,type Proposal} from '../app/living-dungeon/journey/engine';
import {itemOwner} from '../app/living-dungeon/journey/item-agreements';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {type ConversationContext} from '../app/living-dungeon/journey/conversation';
import {effect as e,proposal as p} from './fixtures/journey';

const observed = "Gary, I'm not an inspector. You're hungry and I have cheese. May I trade it for borrowing your key to free Milo, returning the key before we leave?";
const terms = 'One piece of cheese to use my key. Bring the key back before leaving. Those are my terms.';
const offer = p([e({target:'player',text:observed}),e({target:'gary',text:terms})],{
  understanding:'Ask Gary whether he will lend his key for cheese, with the key returned before leaving.',
  risk:'safe',garyDecision:'counteroffer',assumption:'A payment for temporary use, not a permanent key trade.',
});
const accept = p([e({kind:'move',target:'cheese',place:'gary'}),e({kind:'move',target:'key',place:'player'}),e({target:'gary',text:'Take my key. Bring it back before leaving.'})],{
  understanding:'Pay the agreed cheese and borrow Gary’s key with a return promise.',risk:'uncertain',agreements:['return-key'],garyDecision:'accepts-deal',
});
const thing = (save: Save, id: string) => restoreSave(save)!.things.find(t=>t.id===id)!;
async function interpret(save:Save,text:string,result:Proposal,conversation?:ConversationContext) {
  journeyAiInternals.clearCache();
  let calls=0;const before=JSON.stringify(save);
  const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{
    method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},
    body:JSON.stringify({save,text,requestId:'paid-loan-regression',...(conversation?{conversation}:{})}),
  }),{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test-only'},authorize:async()=> 'allowed',fetchImpl:async(_url,init)=>{
    calls++;const body=JSON.parse(String(init!.body)),input=JSON.parse(providerInputText(body));
    assert.equal(input.playerAttempt,text);
    assert.match(providerInstructionsText(body),/Payment for use does not mean buying the borrowed item/);
    assert.match(providerInstructionsText(body),/Do not ask loan-versus-purchase when the player already specified borrowing and returning/);
    assert.match(providerInstructionsText(body),/A question asking whether Gary would accept cheese.*ready\/safe say/);
    assert.match(providerInstructionsText(body),/Yes accepts one clear NPC offer in the latest relevant exchange/);
    assert.doesNotMatch(providerInstructionsText(body),/This replaces separate food-giving and key-taking for cheese-for-key barter\./);
    if(conversation) assert.deepEqual(input.conversation.turns,conversation.turns);
    return Response.json({status:'completed',output_text:JSON.stringify(result)});
  }});
  assert.equal(response.status,200);assert.equal(response.headers.get('X-Journey-Provider-Attempts'),'1');assert.equal(calls,1);
  assert.equal(JSON.stringify(save),before,'interpreting must not mutate the saved journey');
  const reply=await response.json();assert.equal(reply.source,'ai');assert.ok(reply.proposal,JSON.stringify(reply));
  return reply.proposal as Proposal;
}

test('observed paid-loan question delivers Gary’s terms without payment, rescue or ownership transfer',async()=>{
  const save=newCampaignSave(),before=restoreSave(save)!;
  const result=await interpret(save,observed,offer);
  assert.equal(result.status,'ready');assert.equal(result.risk,'safe');assert.deepEqual(result.agreements,[]);
  const next=resolve(before,result,99);
  assert.equal(next.success,true);assert.equal(next.world.turn,before.turn+1);
  for(const id of ['cheese','key'])assert.equal(next.world.things.find(t=>t.id===id)!.place,thing(save,id).place);
  assert.equal(itemOwner(next.world,'key'),'gary');assert.equal(next.world.garyPermission,false);
  assert.equal(next.world.agreements.length,0);assert.ok(next.world.things.find(t=>t.id==='milo')!.tags.includes('bound'));
  assert.ok(!next.world.things.find(t=>t.id==='door')!.tags.includes('open'));
  assert.ok(next.changes.some(line=>line.includes(terms)));
});

test('contextual Yes preserves the paid loan, which can still fail before payment',async()=>{
  const save=newCampaignSave();save.entries.push({proposal:offer,roll:0});
  const before=restoreSave(save)!;
  const result=await interpret(save,'Yes.',accept,{selected:'milo',turns:[{attempt:observed,question:terms,selected:'gary'}]});
  assert.deepEqual(result,accept);
  const success=resolve(before,result,0);
  assert.equal(success.success,true);assert.equal(itemOwner(success.world,'key'),'gary');
  assert.equal(success.world.things.find(t=>t.id==='key')!.place,'player');
  assert.equal(success.world.things.find(t=>t.id==='cheese')!.place,'gary');
  assert.ok(success.world.agreements.some(a=>a.condition==='return-key'&&a.status==='active'));
  assert.ok(success.world.things.find(t=>t.id==='milo')!.tags.includes('bound'),'purpose is not an extra rescue action');
  assert.ok(!success.world.things.find(t=>t.id==='door')!.tags.includes('open'));
  const refusal=resolve(before,result,99);
  assert.equal(refusal.success,false);assert.equal(refusal.world.things.find(t=>t.id==='cheese')!.place,'player');
  assert.equal(refusal.world.things.find(t=>t.id==='key')!.place,'gary');assert.equal(refusal.world.agreements.length,0);
  save.entries.push({proposal:result,roll:0});
  save.entries.push({proposal:p([e({kind:'move',target:'key',place:'gary'})]),roll:0});
  const returned=restoreSave(save)!;
  assert.equal(itemOwner(returned,'key'),'gary');assert.equal(returned.things.find(t=>t.id==='key')!.place,'gary');
  assert.ok(returned.agreements.some(a=>a.condition==='return-key'&&a.status==='kept'));
  assert.deepEqual(restoreSave(compactSave(save)),returned,'reload and compaction preserve the actual loan and return');
});

test('Gary’s concrete refusal and the player’s No remain dialogue only',async()=>{
  for(const text of [observed,'No, just asking.']) {
    const save=newCampaignSave();save.entries.push({proposal:offer,roll:0});
    const response=p([e({target:'player',text}),e({target:'gary',text:'Then the key stays with me.'})],{risk:'safe',garyDecision:'none'});
    const result=await interpret(save,text,response,{selected:null,turns:[{attempt:observed,question:terms,selected:'gary'}]});
    assert.deepEqual(result,response);
    const next=resolve(restoreSave(save)!,result,99).world;
    assert.equal(next.things.find(t=>t.id==='key')!.place,'gary');assert.equal(next.things.find(t=>t.id==='cheese')!.place,'player');
    assert.equal(next.garyPermission,false);assert.equal(next.agreements.length,0);
  }
});

test('a permanent purchase still changes ownership and does not create a loan',async()=>{
  const save=newCampaignSave();
  const trade=p([e({kind:'agreement',target:'gary',name:'trade',materials:['cheese','key']})],{risk:'uncertain',understanding:'Trade the cheese for Gary’s key to keep permanently.'});
  const result=await interpret(save,'Trade my cheese for Gary’s key. I want to keep it permanently.',trade);
  const next=resolve(restoreSave(save)!,result,0);
  assert.equal(next.success,true);assert.equal(itemOwner(next.world,'key'),'player');assert.equal(itemOwner(next.world,'cheese'),'gary');
  assert.equal(next.world.agreements.length,0);assert.equal(next.world.garyPermission,false);
});

test('a genuinely unresolved either-or answer remains a clarification with no effects',async()=>{
  const save=newCampaignSave(),question='Would you like to borrow the key or trade for it permanently?';
  const clarify=p([],{status:'clarify',reason:question,assumption:'',understanding:'You have not chosen whether to borrow or buy.'});
  const result=await interpret(save,'Yes.',clarify,{selected:'gary',turns:[{attempt:'I want Gary’s key.',question,selected:'gary'}]});
  assert.equal(result.status,'clarify');assert.deepEqual(result.effects,[]);assert.deepEqual(result.agreements,[]);
});


test('Yes after Tilly’s redundant ownership question still asks Gary; it does not invent his consent',async()=>{
  const save=newCampaignSave();
  const result=await interpret(save,'Yes.',offer,{selected:'milo',turns:[{attempt:observed,question:'Do you mean a temporary key loan for the cheese, or a permanent cheese-for-key trade? A trade conflicts with returning the key.',selected:'gary'}]});
  assert.equal(result.status,'ready');assert.deepEqual(result.effects.map(e=>e.kind),['say','say']);
  const next=resolve(restoreSave(save)!,result,99).world;
  assert.equal(next.things.find(t=>t.id==='key')!.place,'gary');assert.equal(next.things.find(t=>t.id==='cheese')!.place,'player');
  assert.equal(next.garyPermission,false);assert.equal(next.agreements.length,0);
});
