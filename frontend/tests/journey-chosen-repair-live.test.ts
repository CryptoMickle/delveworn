import test from "node:test";
import assert from "node:assert/strict";
import {restoreSave,validProposal} from "../app/living-dungeon/journey/engine";
import {readJourney} from "../app/living-dungeon/journey/journal-memory";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {chosenRepairSave} from "./fixtures/chosen-repair";
import {expandedStep} from "./fixtures/expanded-journey";
import live from "./fixtures/chosen-repair-live.json";

test("captured actual AI fits the selected part, keeps the chosen tool and recalls both without another turn",()=>{
  let save=chosenRepairSave();const before=restoreSave(save)!,original=JSON.stringify(save);
  const lever=before.things.find(t=>t.name==="Crooked lever")!;
  assert.deepEqual(live[0].proposal.effects[0].materials,["stores-boards",lever.id]);
  assert.equal(live[0].proposal.effects[0].kind,"fit-repair");
  for(const reply of live){assert.ok(validProposal(reply.proposal));save=expandedStep(save,reply.proposal);}
  const after=restoreSave(save)!;assert.equal(after.turn,before.turn+1);
  assert.ok(after.attachments.some(a=>a.material==="stores-boards"&&a.target==="stores-door"));
  assert.equal(after.things.find(t=>t.id===lever.id)!.place,"player");
  assert.deepEqual(after.things.find(t=>t.id==="hammer"),before.things.find(t=>t.id==="hammer"));
  const memory=readJourney(save)!.memory;
  assert.match(memory.events.find(e=>e.kind==="route"&&e.subjects.includes("stores-door"))!.text,/Spare ramp boards, using Crooked lever/);
  assert.match(memory.words.at(-1)!.text,/boards.*fitted.*Crooked lever.*kept/);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(save)))),after);
  assert.equal(JSON.stringify(chosenRepairSave()),original);
});
