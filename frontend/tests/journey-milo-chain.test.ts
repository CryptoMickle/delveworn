import test from "node:test";
import assert from "node:assert/strict";
import {aiContext,checkProposal,newLivingSave,resolve,restoreSave,type World} from "../app/living-dungeon/journey/engine";
import {hasLockedChain,restraintDescription,restraintLabel,releaseMiloIdea} from "../app/living-dungeon/journey/restraint-description";
import {effect as e,proposal as p,loan} from "./fixtures/journey";

const milo=(w:World)=>w.things.find(t=>t.id==="milo")!;
const unlock=p([e({kind:"tag",target:"milo",tag:"bound",enabled:false})]);

test("Milo's lock is read-only context; a real key unlocks it without using up the key",()=>{
  let w=restoreSave(newLivingSave())!;
  const initial=JSON.stringify(w);
  assert.equal(restraintLabel(w,milo(w)),"Chained · locked");
  assert.match(restraintDescription(w,milo(w))!,/Iron key opens the lock/);
  assert.match(aiContext(w).things.find(t=>t.id==="milo")!.description,/locked shackle/);
  assert.match(aiContext(w).things.find(t=>t.id==="key")!.description,/not a gate key/);
  assert.equal(JSON.stringify(w),initial);
  assert.equal(checkProposal(w,unlock).ok,false);
  w=resolve(w,loan,0).world;
  assert.equal(checkProposal(w,unlock).ok,true);
  w=resolve(w,unlock,0).world;
  assert.equal(hasLockedChain(w,milo(w)),false);
  assert.equal(restraintLabel(w,milo(w)),"");
  assert.equal(w.things.find(t=>t.id==="key")!.place,"player");
});

test("a player-made lever remains an alternative to the key",()=>{
  let w=restoreSave(newLivingSave())!;
  const forge=p([e({kind:"craft",materials:["planks","bell"],name:"Crooked lever",text:"A lever assembled from wood and metal.",traits:["wooden","metal","tool","portable"],place:"player"})]);
  w=resolve(w,forge,0).world;
  const force={...unlock,risk:"bold" as const};
  assert.equal(checkProposal(w,force).ok,true);
  w=resolve(w,force,0).world;
  assert.equal(restraintLabel(w,milo(w)),"");
  assert.equal(w.things.find(t=>t.id==="key")!.place,"gary");
});

test("later rope bindings are not shown as locked chains and can be detached without a key",()=>{
  let w=resolve(restoreSave(newLivingSave())!,loan,0).world;
  w=resolve(w,unlock,0).world;
  w=resolve(w,p([e({kind:"move",target:"key",place:"gary"})]),0).world;
  w=resolve(w,p([e({kind:"tag",target:"milo",tag:"bound",enabled:true,materials:["rope"]})],{risk:"uncertain"}),0).world;
  assert.ok(milo(w).tags.includes("bound"));
  assert.equal(hasLockedChain(w,milo(w)),false);
  assert.equal(restraintLabel(w,milo(w)),"Bound");
  assert.match(restraintDescription(w,milo(w))!,/Coil of rope/);
  assert.match(aiContext(w).things.find(t=>t.id==="milo")!.description,/does not need the Iron key/);
  assert.match(releaseMiloIdea(w,milo(w)),/^Untie/);
  w=resolve(w,p([e({kind:"detach",target:"rope"})]),0).world;
  assert.equal(milo(w).tags.includes("bound"),false);
  assert.equal(w.things.find(t=>t.id==="rope")!.place,"player");
  assert.equal(w.things.find(t=>t.id==="key")!.place,"gary");
});
