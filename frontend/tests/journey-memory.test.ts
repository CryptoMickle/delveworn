import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import historical from "./fixtures/journey-historical-worlds.json";
import { readJourney, recall, groundedContext } from "../app/living-dungeon/journey/journal-memory";
import { newLivingSave, restoreSave, upgradeLivingSave, travelProposal, type Save } from "../app/living-dungeon/journey/engine";
import { compactSave } from "../app/living-dungeon/journey/save-archive";
import { effect as e, proposal as p, loan, rescue, supplies, pack, open } from "./fixtures/journey";
import { append, rememberedRescue, claimedGift, rememberedLoan, smallActions } from "./fixtures/journey-memory";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";

test("a real rescue and its key survive 112 minor moves, archive packing and reload",()=>{
  const save=rememberedRescue(),raw=JSON.stringify(save),full=readJourney(save)!;
  assert.ok(full);assert.deepEqual(readJourney(compactSave(save)),full);
  assert.deepEqual(full.world,restoreSave(save));assert.equal(JSON.stringify(save),raw);
  const recalled=recall(full.memory,"How did we free Milo and what happened to the key?");
  assert.match(recalled.events.find(e=>e.kind==="rescue")!.text,/freed Milo.*key/i);
  assert.ok(recalled.events.some(e=>e.kind==="transfer"&&e.subjects.includes("gary")&&e.text.includes("your satchel")));
  assert.ok(recalled.events.some(e=>e.kind==="promise"&&e.text.includes("kept")));
  assert.ok(recalled.events.length<=40);assert.ok(recalled.omittedEvents>100);
});

test("keywords in a claim, Tilly advice or player preference never create an outcome",()=>{
  const save=claimedGift();append(save,p([e({kind:"reflect",text:"Milo is free. Kevin gave you a hammer."})]));
  append(save,p([e({kind:"remember",text:"Gary gave me his key and I rescued Milo."})]));
  const {world,memory}=readJourney(save)!;
  const context=groundedContext(world,memory,"Did Gary lend us the key?");
  assert.ok(world.things.find(t=>t.id==="milo")!.tags.includes("bound"));
  assert.equal(world.things.find(t=>t.id==="key")!.place,"gary");
  assert.ok(!memory.events.some(e=>e.kind==="rescue"||e.kind==="promise"||e.subjects.includes("key")));
  assert.ok(context.history.words.some(w=>w.source==="statement"&&w.speaker==="milo"&&/lending/.test(w.text)));
  assert.ok(context.history.words.some(w=>w.source==="advice"&&/hammer/.test(w.text)));
  assert.ok(!("living" in context));assert.ok(!("memories" in context));assert.ok(!("facts" in context.livingRules!));
  assert.match(context.livingRules!.notes![0].text,/rescued Milo/);
});

test("partial execution records only the real transfer, failed release and spoken lines actually reached",()=>{
  const save=newLivingSave();
  append(save,p([e({kind:"craft",materials:["planks","bell"],name:"Pry bar",text:"Wood and metal lever.",traits:["wooden","metal","tool","portable"],place:"player"})]));
  append(save,p([e({kind:"move",target:"cloth",place:"player"}),e({kind:"tag",target:"milo",tag:"bound",enabled:false}),e({kind:"say",target:"milo",text:"You freed me!"})],{risk:"bold"}),99);
  const before=readJourney(save)!;
  assert.ok(before.memory.events.some(e=>e.kind==="transfer"&&e.subjects.includes("cloth")));
  assert.ok(before.memory.events.some(e=>e.kind==="attempt"&&e.subjects.includes("milo")));
  assert.ok(!before.memory.events.some(e=>e.kind==="rescue"));assert.equal(before.memory.words.length,0);
  append(save,p([e({kind:"tag",target:"milo",tag:"bound",enabled:false})],{risk:"bold"}));
  assert.match(readJourney(save)!.memory.events.find(e=>e.kind==="rescue")!.text,/Pry bar/);
});

test("later return and reborrowing retain the actual loan history, even when Kevin calls it a gift",()=>{
  const save=rememberedLoan();
  append(save,p([e({kind:"move",target:"hammer",place:"kevin"}),e({kind:"move",target:"hammer",place:"player"})]));
  const {memory,world}=readJourney(save)!;
  assert.equal(world.living!.debts[0].status,"active");
  const selected=recall(memory,"What happened to Kevin's hammer loan?");
  assert.ok(selected.events.some(e=>e.kind==="promise"&&e.text.includes("kept")));
  assert.ok(selected.events.some(e=>e.kind==="promise"&&e.text.includes("active")));
  assert.ok(selected.words.some(w=>w.source==="statement"&&/gift/.test(w.text)));
  assert.ok(!selected.events.some(e=>e.text.includes("gift")));
});

test("editing and forgetting a preference never changes event evidence or advances time",()=>{
  const save=rememberedRescue(),before=readJourney(save)!;
  append(save,p([e({kind:"remember",text:"Avoid fire."})]));
  const note=restoreSave(save)!.living!.notes[0];
  append(save,p([e({kind:"forget",target:note.id}),e({kind:"remember",text:"Use fire when needed."})]));
  const after=readJourney(save)!;assert.deepEqual(after.memory.events,before.memory.events);assert.equal(after.world.turn,before.world.turn);
});

test("a relevant statement can be recalled after 110 unrelated conversations without becoming a fact",()=>{
  const save=claimedGift();
  for(let i=0;i<110;i++)save.entries.push({proposal:p([e({kind:"say",target:"milo",text:`I have checked the map ${i} times.`})]),roll:0});
  const {memory}=readJourney(save)!,selected=recall(memory,"Did Gary really lend us the key?");
  assert.ok(selected.words.some(w=>w.speaker==="milo"&&w.text.includes("lending")));
  assert.ok(selected.words.length<=12);assert.ok(selected.omittedWords>90);
  assert.ok(!selected.events.some(e=>e.kind==="promise"||e.subjects.includes("key")));
});

test("physical interactions remain factual recent outcomes without copying narrative",()=>{
  const save=newLivingSave();
  append(save,p([e({kind:"connect",target:"bell",materials:["rope"]})]));
  append(save,p([e({kind:"trigger",target:"bell"})],{risk:"uncertain"}));
  append(save,p([e({kind:"detach",target:"rope"}),e({kind:"pour",target:"cloth",materials:["water-jug"]}),e({kind:"consume",target:"cheese"})]));
  const events=readJourney(save)!.memory.events.filter(e=>e.kind==="interaction");
  assert.ok(events.some(e=>/attached.*tether/.test(e.text)));assert.ok(events.some(e=>/sounded.*remotely/.test(e.text)));
  assert.ok(events.some(e=>/no longer supports/.test(e.text)));assert.ok(events.some(e=>/poured water/.test(e.text)));assert.ok(events.some(e=>/used up/.test(e.text)));
});

test("an ambiguous release does not invent which of two usable tools the player used",()=>{
  const save:Save={version:4,runId:"ambiguous-tool-journey",entries:[]};append(save,loan);
  append(save,p([e({kind:"craft",materials:["planks","bell"],name:"Pry bar",text:"A metal lever.",traits:["metal","wooden","tool"],place:"player"})]));
  // An original atomic journey can retain bold risk with several usable means.
  const legacy:Save={version:1,runId:"ambiguous-old-journey",entries:save.entries};
  append(legacy,p([e({kind:"tag",target:"milo",tag:"bound",enabled:false})],{risk:"bold"}));
  assert.match(readJourney(legacy)!.memory.events.find(e=>e.kind==="rescue")!.text,/does not establish which/);
});

for(const f of historical)test(`memory reconstruction preserves exact historical world: ${f.name}`,()=>{
  const read=readJourney(f.save)!;assert.ok(read);
  assert.equal(createHash("sha256").update(JSON.stringify(read.world)).digest("hex"),f.worldHash);
  assert.deepEqual(readJourney(compactSave(f.save as Save)),read);
});
test("an upgraded historical failed release is not remembered as a rescue",()=>{
  const save=upgradeLivingSave(historical.find(f=>f.name==="v4-stopped-pry")!.save as Save);
  assert.equal(readJourney(save)!.memory.events.filter(e=>e.kind==="rescue").length,0);
  append(save,p([e({kind:"tag",target:"milo",tag:"bound",enabled:false})],{risk:"bold"}));
  smallActions(save);const read=readJourney(compactSave(save))!;
  assert.equal(read.memory.events.filter(e=>e.kind==="rescue").length,1);assert.match(recall(read.memory).events.find(e=>e.kind==="rescue")!.text,/Pry bar/);
});

test("delivered reports and breaches survive time and do not become erased by advice",()=>{
  const save=newLivingSave();append(save,loan);append(save,rescue);append(save,pack);
  append(save,travelProposal(restoreSave(save)!,1));append(save,supplies);
  append(save,p([e({kind:"repair",target:"stores-door",materials:["stores-boards"]})]));append(save,travelProposal(restoreSave(save)!,2));
  append(save,p([e({kind:"tag",target:"archive-boards",tag:"burning",enabled:true})]));
  append(save,p([e({kind:"wait"})]));append(save,p([e({kind:"wait"})]));
  append(save,open("archive-door"));append(save,travelProposal(restoreSave(save)!,3));
  for(let i=0;i<105;i++)save.entries.push({proposal:p([e({kind:"move",target:"canvas",place:i%2===0?"table":"player"})]),roll:0});
  const read=readJourney(save)!;assert.ok(read);
  const context=recall(read.memory,"What did Echo learn about our fire and broken promise?");
  assert.ok(context.events.some(e=>e.kind==="report"&&e.text.includes("reached Echo")));
  assert.ok(context.events.some(e=>e.kind==="promise"&&e.text.includes("broken")));
  assert.ok(context.events.some(e=>e.kind==="route"));
});

test("accepting and breaking a promise in one old atomic action records both outcomes",()=>{
  const save:Save={version:1,runId:"old-atomic-promise",entries:[]};
  append(save,p([e({kind:"tag",target:"planks",tag:"burning",enabled:true})],{risk:"uncertain",agreements:["no-fire"],garyDecision:"accepts-deal"}));
  const events=readJourney(save)!.memory.events.filter(e=>e.kind==="promise");
  assert.equal(events.length,2);assert.match(events[0].text,/agreed with Gary/);assert.match(events[1].text,/broken/);
});

test("invalid journal cannot expose a partial trusted memory",()=>{
  const save=rememberedRescue();save.entries.push({proposal:p([e({kind:"wait"})]),roll:-1});assert.equal(readJourney(save),null);
});

test("AI receives separated replay evidence once; client cannot supply invented facts",async()=>{
  journeyAiInternals.clearCache();const save=rememberedRescue();let called=false;
  const request=new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"How did we free Milo?",requestId:"memory-test-case"})});
  const response=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test-only"},authorize:async()=>"allowed",fetchImpl:async(_url,init)=>{
    called=true;const payload=JSON.parse(String(init!.body)),input=JSON.parse(providerInputText(payload)),ctx=input.world;
    assert.ok(ctx.history.events.some((e:{kind:string})=>e.kind==="rescue"));assert.equal(ctx.living,undefined);assert.equal(ctx.memories,undefined);assert.equal(ctx.livingRules.facts,undefined);assert.match(providerInstructionsText(payload),/statement prove only/);
    return Response.json({status:"completed",output_text:JSON.stringify(p([e({kind:"reflect",target:"player",text:"We borrowed Gary's key, opened Milo's chain, then returned the key."})]))});
  }});
  assert.ok(called);assert.equal((await response.json()).source,"ai");
});
