import test from "node:test";
import capturedPassage from "./fixtures/social-passage-live.json";
import { placementStep } from "./fixtures/object-placement";
import type { Save, Proposal } from "../app/living-dungeon/journey/engine";
import assert from "node:assert/strict";
import { readJourney } from "../app/living-dungeon/journey/journal-memory";
import { journeyEnding } from "../app/living-dungeon/journey/ending";
import { newExpandedSave, newSideSave } from "../app/living-dungeon/journey/side-trip";
import { endingSave } from "./fixtures/ending";
import { compactSave } from "../app/living-dungeon/journey/save-archive";
import { effect as e, proposal as p } from "./fixtures/journey";
const saves = {social:endingSave("social"),creative:endingSave("creative"),combat:endingSave("combat")};
const ending = (save: unknown) => { const replay=readJourney(save); assert.ok(replay); const result=journeyEnding(replay.world,replay.memory); assert.ok(result); return result; };
const chapter = (save: unknown,id: string) => ending(save).chapters.find(c=>c.id===id)!;

test("three complete journeys leave mechanically different endings without changing saves",()=>{
  for(const save of Object.values(saves)){const before=JSON.stringify(save);assert.equal(readJourney(save)!.world.won,true);ending(save);assert.equal(JSON.stringify(save),before);}
  assert.match(chapter(saves.social,"rescue").details.join(" "),/You agreed with Gary/);
  assert.match(chapter(saves.social,"promises").summary,/2 promises kept. 0 breaches/);
  assert.match(chapter(saves.social,"detour").summary,/without visiting/);
  assert.match(chapter(saves.creative,"methods").summary,/built Alcove screen/);
  assert.match(chapter(saves.creative,"detour").details.join(" "),/Spare fabric: Used or transformed/);
  assert.match(chapter(saves.creative,"echo").summary,/construction/);
  assert.match(chapter(saves.combat,"rescue").details.join(" "),/Gary was defeated/);
  assert.match(chapter(saves.combat,"methods").details.join(" "),/Echo was disarmed/);
  assert.match(chapter(saves.combat,"promises").summary,/no recorded promises/);
  assert.equal(ending(saves.creative).rooms,5);assert.equal(ending(saves.social).rooms,4);
});
test("speech, intentions and failed attempts never become an ending achievement",()=>{
  const replay=readJourney(saves.social)!;
  const before=journeyEnding(replay.world,replay.memory);
  replay.memory.words.push({id:"999:0:0",source:"statement",speaker:"gary",subjects:["milo"],turn:1,room:0,text:"You built a golden screen and rescued Milo with magic."});
  replay.memory.events.push({id:"999:0:1",source:"outcome",kind:"attempt",key:"attempt:made",subjects:["made-screen"],turn:1,room:0,important:false,actor:"player",text:"A failed attempt to build a screen."});
  assert.deepEqual(journeyEnding(replay.world,replay.memory),before);
});
test("no ending before escape, and practice never claims a rescue it did not contain",()=>{
  const start=readJourney(newExpandedSave())!;assert.equal(journeyEnding(start.world,start.memory),null);
  const practice={...newSideSave(),entries:saves.social.entries.slice(3)};
  assert.match(chapter(practice,"rescue").summary,/already free when this practice began/);
});
test("breaking the key promise survives a successful escape",()=>{
  const save=structuredClone(saves.social);
  const rescue=save.entries[1];assert.ok("proposal" in rescue);
  rescue.proposal.effects=rescue.proposal.effects.filter(e=>!(e.kind==="move"&&e.target==="key"));
  const promises=chapter(save,"promises");
  assert.match(promises.summary,/1 breach recorded/);
  assert.match(promises.details.join(" "),/Broken: Return Gary/);
});
test("full journal survives compaction and keeps the earlier rescue in the ending",()=>{
  const save=structuredClone(saves.social);
  save.entries.splice(2,0,...Array.from({length:130},()=>({proposal:p([e({kind:"reflect",target:"player",text:"We returned the key."})]),roll:0})));
  const before=ending(save),compact=compactSave(save);
  assert.ok(compact.archive);assert.deepEqual(ending(compact),before);
});
test("stopped reports and undelivered reports never become Echo knowledge",()=>{
  const replay=readJourney(saves.social)!;
  replay.world.reports=[{id:"stop",kind:"fire",detail:"A fire",madeAt:1,dueAt:4,status:"stopped"},{id:"pending",kind:"construction",detail:"A screen",madeAt:2,dueAt:5,status:"pending"}];
  const echo=journeyEnding(replay.world,replay.memory)!.chapters.find(c=>c.id==="echo")!;
  assert.match(echo.summary,/No report reached Echo/);assert.deepEqual(echo.details,["Stopped before delivery: A fire","Not delivered when you escaped: A screen"]);
});

// Captured player trade after using (then returning and receiving) the hammer.
// The ending must describe the repair as history, not claim present possession.
test("a paid-away repair tool is not claimed as still kept in the ending", ()=>{
  const record=capturedPassage[1];
  const save=placementStep(record.request.save as unknown as Save,record.reply.proposal as Proposal,0);
  const replay=readJourney(save)!;
  assert.equal(replay.world.things.find(t=>t.id==="hammer")!.place,"echo");
  const before=JSON.stringify(replay.memory);
  const summary=journeyEnding(replay.world,replay.memory)!.chapters.find(c=>c.id==="methods")!.summary;
  assert.match(summary,/You repaired the loading ramp/);
  assert.match(summary,/tool was not used up/);
  assert.doesNotMatch(summary,/you keep the tool/i);
  assert.equal(JSON.stringify(replay.memory),before);
  assert.ok(replay.memory.events.some(e=>e.text.includes("The part stays fitted; you keep the tool.")),"historical event stays byte-identical");
});
