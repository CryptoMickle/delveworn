import { providerInputText } from "./helpers/provider-request";
import {newOpeningSave} from '../app/living-dungeon/journey/side-trip';
import test from 'node:test';
import assert from 'node:assert/strict';
import {conversationFor,validConversation} from '../app/living-dungeon/journey/conversation';
import {newLivingSave,restoreSave,resolve} from '../app/living-dungeon/journey/engine';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {effect,proposal} from './fixtures/journey';
const turn={attempt:'Ask him a question.',question:'What would you like to ask?'};
test('old open clients remain valid and per-attempt references are bounded',()=>{
 assert.equal(validConversation({selected:'milo',turns:[turn]}),true);
 for(const selected of ['gary',null])assert.equal(validConversation({selected:'milo',turns:[{...turn,selected}]}),true);
 for(const selected of [42,{},[],true,'g'.repeat(49),'<gary>'])assert.equal(validConversation({selected:'milo',turns:[{...turn,selected}]}),false);
 assert.equal(validConversation({selected:'milo',turns:[{...turn,selected:'gary',extra:true}]}),false);
 assert.equal(validConversation({selected:'milo',turns:Array(5).fill(turn)}),false);
});
test('each reference is checked against the current room without changing old context',()=>{
 const world=restoreSave(newLivingSave())!;
 const c={selected:'milo',turns:[{...turn,selected:'gary'},{...turn,selected:'kevin'},{...turn,selected:'unknown'},turn]};
 const before=JSON.stringify(c),grounded=conversationFor(world,c);
 assert.equal(grounded.selected,'milo');
 assert.deepEqual(grounded.turns,[{...turn,selected:'gary'},{...turn,selected:null},{...turn,selected:null},turn]);
 assert.equal(JSON.stringify(c),before);
});
test('the API sends the earlier referent and current selection separately to the interpreter',async()=>{
 journeyAiInternals.clearCache();const save=newLivingSave();let calls=0;
 const conversation={selected:'milo',turns:[{...turn,selected:'gary'}]};
 const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'What are you waiting for?',requestId:'reference-test-123',conversation})}),{
  env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed',fetchImpl:async(_u,init)=>{
   calls++;const request=JSON.parse(String(init!.body)),input=JSON.parse(providerInputText(request));
   assert.equal(input.conversation.selected,'milo');assert.equal(input.conversation.turns[0].selected,'gary');
   return Response.json({status:'completed',output_text:JSON.stringify(proposal([effect({kind:'say',target:'gary',text:'I am guarding this room.'})]))});
  }
 });
 assert.equal(response.status,200);assert.equal((await response.json()).source,'ai');assert.equal(calls,1);
});

test('the one virtual sword is a reference only after an actual custody action and only in its current room',()=>{
 const before=restoreSave(newOpeningSave())!,context={selected:'equipped-sword',turns:[{...turn,selected:'equipped-sword'}]};
 assert.equal(conversationFor(before,context).selected,null);
 const drop=proposal([effect({kind:'sword',name:'drop',target:'player',materials:['equipped-sword']})]);
 const dropped=resolve(before,drop,0).world,here=conversationFor(dropped,context);
 assert.equal(here.selected,'equipped-sword');assert.equal(here.turns[0].selected,'equipped-sword');
 const remote=structuredClone(dropped);remote.room=1;assert.equal(conversationFor(remote,context).selected,null);assert.equal(conversationFor(remote,context).turns[0].selected,null);
 assert.equal(dropped.things.some(t=>t.id==='equipped-sword'),false);
 const carried=resolve(dropped,proposal([effect({kind:'sword',name:'collect',target:'player',materials:['equipped-sword']})]),0).world;
 carried.room=1;assert.equal(conversationFor(carried,context).selected,'equipped-sword');
});
