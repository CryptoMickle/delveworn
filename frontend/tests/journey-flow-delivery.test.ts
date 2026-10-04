import test from 'node:test';
import assert from 'node:assert/strict';
import {newLivingSave,restoreSave,resolve,type Proposal,type Save} from '../app/living-dungeon/journey/engine';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {recordAttempt} from '../app/living-dungeon/journey/attempt-memory';
import {committedOutcomeLines} from '../app/living-dungeon/journey/outcome-lines';
import {visibleOutcome} from '../app/living-dungeon/journey/outcome-summary';
import {spokenOutcome} from '../app/living-dungeon/journey/voice-copy';
import {hasUnresolvedPassageReply} from '../app/living-dungeon/journey/dialogue';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {effect as e,proposal as p,fixture} from './fixtures/journey';
import {diagnosticExecutionOrder} from '../app/living-dungeon/journey/execution-order';
import failedWitness from './fixtures/flow-witness-failed.json';
import conditionalWitness from './fixtures/flow-witness-conditional.json';
import {chosenRepairSave} from './fixtures/chosen-repair';
const start=()=>restoreSave(newLivingSave())!;
const deal=p([e({kind:'move',target:'cheese',place:'gary'}),e({kind:'move',target:'key',place:'player'}),e({kind:'unshackle',target:'milo',materials:['key']}),e({kind:'move',target:'key',place:'gary'})],{risk:'uncertain',agreements:['return-key'],garyDecision:'accepts-deal'});

test('synthetic Gary counteroffer is not consent; failed first negotiation preserves payment, key and restraint',()=>{
 const before=start(),offered=resolve(before,p([e({text:'Bring me the cheese and promise to return my key.'})],{garyDecision:'counteroffer'}),99).world;
 assert.equal(offered.garyPermission,false);assert.equal(offered.agreements.length,0);
 const original=JSON.stringify(offered),out=resolve(offered,deal,99),a=recordAttempt(1,offered,deal,out)!;
 assert.equal(a.steps[0].status,'failed');assert.equal(a.steps[0].evidence!.consent.garyPermission,false);
 assert.equal(a.steps[0].evidence!.check!.draw,99);assert.ok(a.steps[0].evidence!.check!.threshold<99);
 assert.equal(out.world.things.find(t=>t.id==='cheese')!.place,offered.things.find(t=>t.id==='cheese')!.place);
 assert.equal(out.world.things.find(t=>t.id==='key')!.place,'gary');assert.ok(out.world.things.find(t=>t.id==='milo')!.tags.includes('bound'));
 assert.equal(out.world.garyPermission,false);assert.equal(out.world.turn,offered.turn+1);
 const lines=committedOutcomeLines(offered,deal,out);
 for(const summary of [visibleOutcome(out.world,lines),spokenOutcome(lines,out.world)]) {
  assert.match(summary,/deal with Gary did not succeed/);assert.match(summary,/Later steps were not attempted/);assert.match(summary,/Wrapped cheese/);
  assert.doesNotMatch(summary,/Gary refused|changed his mind|missing consent|Milo is free/);
 }
 assert.equal(JSON.stringify(offered),original);
});

test('already granted permission does not reroll when carrying out the loan at draw 99',()=>{
 const before=start(),accepted=resolve(before,p([e({text:'Return my key when Milo is free.'})],{risk:'uncertain',agreements:['return-key'],garyDecision:'accepts-deal'}),0).world;
 const carry=p(deal.effects.slice(1),{risk:'uncertain'}),out=resolve(accepted,carry,99),attempt=recordAttempt(1,accepted,carry,out)!;
 assert.equal(out.success,true);assert.ok(attempt.steps.every(s=>s.evidence?.check?.threshold===100));
 assert.ok(attempt.steps.every(s=>s.evidence?.consent.garyPermission));
 assert.equal(out.world.things.find(t=>t.id==='key')!.place,'gary');assert.ok(!out.world.things.find(t=>t.id==='milo')!.tags.includes('bound'));
 assert.equal(out.world.agreements.filter(a=>a.condition==='return-key').length,1);
});

test('repair short results show final fitted boards and returned hammer without rewriting chronology',()=>{
 const before=restoreSave(chosenRepairSave())!,plan=p([e({kind:'move',target:'stores-boards',place:'player'}),e({kind:'fit-repair',target:'stores-door',materials:['stores-boards','hammer']}),e({kind:'move',target:'hammer',place:'kevin'})]);
 const out=resolve(before,plan,0),lines=committedOutcomeLines(before,plan,out),original=JSON.stringify(out);
 assert.equal(out.success,true);assert.ok(lines.some(line=>line==='Spare ramp boards → your satchel.'));
 for(const summary of [visibleOutcome(out.world,lines),spokenOutcome(lines,out.world)]) {
  assert.match(summary,/loading ramp is repaired/);assert.match(summary,/Spare ramp boards: fitted/);assert.match(summary,/hammer is now with Quartermaster Kevin/);
  assert.doesNotMatch(summary,/boards is now in your satchel|keep the tool in your satchel/);
 }
 assert.equal(JSON.stringify(out),original);
});

test('new passage reply acknowledges decision, while wariness and historical speech remain allowed',()=>{
 const before=restoreSave(fixture(2))!,opening=p([e({kind:'tag',target:'witness',tag:'friendly',enabled:true}),e({kind:'tag',target:'archive-door',tag:'open',enabled:true}),e({target:'witness',text:'I cannot vouch for a rescue you have not yet made, or for what waits below. I need to believe you will not turn this archive into a cover for harm.'})],{risk:'uncertain'});
 assert.equal(hasUnresolvedPassageReply(before,opening),true);
 const honest={...opening,effects:[...opening.effects.slice(0,-1),e({target:'witness',text:'I still need to believe you will keep your word, but I will let you through for now.'})]};
 assert.equal(hasUnresolvedPassageReply(before,honest),false);
 assert.equal(hasUnresolvedPassageReply(before,p([opening.effects.at(-1)!])),false);
 assert.deepEqual(resolve(before,opening,0).world.things,resolve(before,honest,0).world.things);
});

test('a contradictory passage reply gets one bounded text-only repair and diagnostic attempt count',async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const save=fixture(2),draft=p([e({kind:'tag',target:'witness',tag:'friendly',enabled:true}),e({kind:'tag',target:'archive-door',tag:'open',enabled:true}),e({target:'witness',text:'I cannot vouch for a rescue you have not yet made, or for what waits below. I need to believe you will not turn this archive into a cover for harm.'})],{risk:'uncertain'});
 const fixed:Proposal={...draft,effects:[...draft.effects.slice(0,-1),e({target:'witness',text:'I will let you through. Keep your word.'})]};
 const req=()=>new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'Please let us pass.',requestId:'flow-passage-test'})});
 const opts={env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed' as const,fetchImpl:async()=>Response.json({status:'completed',output_text:JSON.stringify(++calls===1?draft:fixed)})};
 const res=await handleJourney(req(),opts);assert.equal(res.headers.get('X-Journey-Provider-Attempts'),'2');
 assert.match(res.headers.get('Server-Timing')!,/provider_2;dur=/);assert.deepEqual((await res.json()).proposal,fixed);
 const cached=await handleJourney(req(),opts);assert.equal(cached.headers.get('X-Journey-Provider-Attempts'),'0');assert.equal(calls,2);
});

test('a completed handover stays completed when a later distraction fails',()=>{
 const before=start(),plan=p([e({kind:'move',target:'cheese',place:'gary'}),e({kind:'sound',target:'bell'}),e({kind:'move',target:'key',place:'player'})],{risk:'bold'});
 const out=resolve(before,plan,99),attempt=recordAttempt(0,before,plan,out)!;
 assert.equal(out.success,false);assert.deepEqual(attempt.steps.map(s=>s.status),['completed','failed','not-attempted']);
 assert.equal(out.world.things.find(t=>t.id==='cheese')!.place,'gary');assert.equal(out.world.things.find(t=>t.id==='key')!.place,'gary');
 const lines=committedOutcomeLines(before,plan,out);assert.ok(lines.some(line=>line==='Completed first: moving Wrapped cheese to Gary.'));
 assert.match(visibleOutcome(out.world,lines),/sound involving Brass bell did not succeed/);
 assert.match(lines.join(' '),/Chance check: 99 needed to be below/);
 assert.doesNotMatch(spokenOutcome(lines,out.world),/Chance check|Gary refused|cheese is in your satchel/);
});

test('a failed repair reports materials actually gathered without inventing a repaired ramp',()=>{
 const before=restoreSave(chosenRepairSave())!,plan=p([e({kind:'fit-repair',target:'stores-door',materials:['stores-boards','hammer']})],{risk:'uncertain'}),out=resolve(before,plan,99);
 assert.equal(out.success,false);assert.ok(out.world.things.find(t=>t.id==='stores-door')!.tags.includes('broken'));
 const lines=committedOutcomeLines(before,plan,out);
 for(const summary of [visibleOutcome(out.world,lines),spokenOutcome(lines,out.world)]) {
  assert.match(summary,/repairing .+ did not succeed/);assert.match(summary,/Spare ramp boards: in your satchel/);assert.doesNotMatch(summary,/ramp is repaired|stays fitted/);
 }
});

test('gathered then consumed components never remain in the short receipt as carried belongings',()=>{
 const before=start(),plan=p([e({kind:'move',target:'rope',place:'player'}),e({kind:'move',target:'bell',place:'player'}),e({kind:'craft',materials:['rope','bell'],name:'Bell lure',text:'A bell suspended from a cord.',traits:['metal','flexible','portable'],place:'player'})]);
 const out=resolve(before,plan,0),lines=committedOutcomeLines(before,plan,out);assert.equal(out.success,true);
 assert.ok(lines.includes('Coil of rope → your satchel.'));assert.ok(!out.world.things.some(t=>t.id==='rope'||t.id==='bell'));
 for(const summary of [visibleOutcome(out.world,lines),spokenOutcome(lines,out.world)]) {
  assert.match(summary,/were used to make Bell lure/);assert.doesNotMatch(summary,/Coil of rope is now in your satchel|Brass bell is now in your satchel/);
 }
});


test('execution diagnostics are opt-in and cannot rewrite historical journal projections',()=>{
 const save=newLivingSave();save.entries.push({proposal:deal,roll:99});
 const original=readJourney(save)!,diagnostic=readJourney(save,{executionEvidence:true})!;
 assert.ok(original.memory.recentAttempts!.every(a=>a.steps.every(s=>!s.evidence)));
 assert.ok(diagnostic.memory.recentAttempts!.some(a=>a.steps.some(s=>s.evidence?.check)));
 assert.deepEqual(original.world,diagnostic.world);
 assert.deepEqual(readJourney(save),original);
});


test('captured conditional Witness permission receives one text-only repair without changing the original result',async()=>{
 const save=conditionalWitness.request.save as unknown as Save,before=restoreSave(save)!,draft=conditionalWitness.proposal as Proposal;
 assert.equal(hasUnresolvedPassageReply(before,draft),true);
 assert.deepEqual(resolve(before,draft,conditionalWitness.roll).changes,conditionalWitness.changes,'historical words and outcomes still replay as originally captured');
 const withReply=(text:string):Proposal=>({...draft,effects:draft.effects.map(e=>e.kind==='say'&&e.target==='witness'?{...e,text}:e)});
 for(const line of ['You may pass while you keep your word.','I will let you pass for now. If you harm anyone here, my permission ends.','I said I would let you pass if I believed you. You may pass now.'])assert.equal(hasUnresolvedPassageReply(before,withReply(line)),false,line);
 assert.equal(hasUnresolvedPassageReply(before,withReply('I will open the gate once I am convinced.')),true);
 const fixed=withReply('I will let you and Milo through. Keep your word in this archive.');
 journeyAiInternals.clearCache();let calls=0;
 const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({...conditionalWitness.request,requestId:'captured-conditional-witness-regression'})}),{
  env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',fetchImpl:async()=>Response.json({status:'completed',output_text:JSON.stringify(++calls===1?draft:fixed)}),
 });
 assert.equal(calls,2);assert.equal(response.headers.get('X-Journey-Provider-Attempts'),'2');assert.deepEqual((await response.json()).proposal,fixed);
 assert.deepEqual(resolve(before,draft,conditionalWitness.roll).world.things,resolve(before,fixed,conditionalWitness.roll).world.things);
});


test('captured failed cooperation records the real remaining gate operation without repeating the player speech',()=>{
 const before=restoreSave(failedWitness.request.save as unknown as Save)!,plan=failedWitness.proposal as Proposal,out=resolve(before,plan,failedWitness.roll);
 assert.equal(out.success,false);assert.deepEqual(out.changes,failedWitness.changes);
 const actual=recordAttempt(failedWitness.originalAttempt.entry,before,plan,out)!;
 assert.deepEqual(actual.steps.map(step=>step.status),['completed','failed','not-attempted','not-attempted']);
 assert.deepEqual(actual.steps.map(step=>step.actions.map(action=>[action.kind,action.target])),[[['say','player']],[['tag','witness']],[['operate','archive-door']],[['say','witness']]]);
 assert.deepEqual(actual.steps[1].evidence?.check,{risk:'uncertain',threshold:80,draw:83});
 assert.equal(actual.steps.flatMap(s=>s.actions).filter(a=>a.kind==='say'&&a.target==='player').length,1);
 const original=structuredClone(failedWitness.originalAttempt);for(const step of original.steps)delete (step as {evidence?:unknown}).evidence;
 assert.deepEqual(recordAttempt(failedWitness.originalAttempt.entry,before,plan,out,false),original,'default historical projection remains byte-identical, including its old ordering');
 const lines=committedOutcomeLines(before,plan,out);
 assert.match(lines[0],/getting Miss Morgue to cooperate did not succeed/);
 for(const receipt of [visibleOutcome(out.world,lines),spokenOutcome(lines,out.world)])assert.doesNotMatch(receipt,/setting friendly|refused|will open the way|is now open/);
 assert.ok(!out.world.things.find(t=>t.id==='archive-door')!.tags.includes('open'));
});

test('diagnostic ordering follows atomic custody, help-home and final departure boundaries',()=>{
 const w=restoreSave(failedWitness.request.save as unknown as Save)!;
 const speech=e({kind:'say',target:'player',text:'First I explain the plan.'}),reply=e({kind:'say',target:'milo',text:'I understand.'}),physical=e({kind:'move',target:'cheese',place:'player'});
 const custody=p([speech,e({kind:'sword',target:'echo',name:'pledge',materials:['equipped-sword','echo-door']}),reply]);
 assert.deepEqual(diagnosticExecutionOrder(w,custody),custody.effects);
 const home=p([speech,e({kind:'help',target:'milo',name:'home'}),physical,reply]);
 assert.deepEqual(diagnosticExecutionOrder(w,home),home.effects);
 const atomic=p([speech,e({kind:'operate',target:'archive-door',name:'witness',tag:'open',enabled:true}),reply]);
 assert.deepEqual(diagnosticExecutionOrder(w,atomic),atomic.effects);
 const leave=e({kind:'travel',target:'3'}),departure=p([speech,physical,reply,leave]);
 assert.deepEqual(diagnosticExecutionOrder(w,departure),[physical,speech,reply,leave]);
 const delegated={...failedWitness.proposal,effects:[...failedWitness.proposal.effects,leave]} as Proposal;
 assert.deepEqual(diagnosticExecutionOrder(w,delegated),delegated.effects);
});
