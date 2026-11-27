import test from "node:test";
import assert from "node:assert/strict";
import { newLivingSave, initialWorld, resolve, restoreSave, walkingSave, travelProposal, type Save, type World, type Proposal } from "../app/living-dungeon/journey/engine";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import { floorDistance } from "../app/living-dungeon/journey/navigation";
import { characterInteraction } from "../app/living-dungeon/journey/interaction-presentation";
import { combatProposal, vitality } from "../app/living-dungeon/journey/combat";
import { fixture, effect, proposal, loan, rescue, wait } from "./fixtures/journey";
const staged=(w:World,p:Proposal,roll=0)=>stageRoomTurn(w,p,resolve(w,p,roll));
const gap=(w:World,a:string,b:string)=>floorDistance(roomLayout(w).pointFor(a),roomLayout(w).pointFor(b));
function checkPaths(turn:ReturnType<typeof staged>) {
  for(const beat of turn.beats.filter(b=>b.route)) for(let i=1;i<beat.route!.length;i++) for(let j=0;j<=50;j++) {
    const a=beat.route![i-1],b=beat.route![i],x=a.left+(b.left-a.left)*j/50,y=a.top+(b.top-a.top)*j/50;
    assert.ok(!(x>26 && x<62 && y>39 && y<57),`Route through bench: ${x},${y}`);
  }
}
test("walk close before either side speaks, in all four rooms, without changing the resolved rules",()=>{
  for(let room=0;room<4;room++) {
    const w=restoreSave(fixture(room))!,before=JSON.stringify(w),npc=["gary","kevin","witness","echo"][room];
    const p=proposal([effect({target:"player",text:"Hello there."}),effect({target:npc,text:"Hello."})]);
    const turn=staged(w,p);assert.equal(turn.beats[0].kind,"approach");
    for(const b of turn.beats.filter(b=>b.kind==="speech")) assert.ok(gap(b.frame!,"player",npc)<=23.1);
    assert.equal(turn.beats.filter(b=>b.kind==="approach").length,1,"No jitter between conversational replies");
    assert.equal(JSON.stringify(w),before);checkPaths(turn);
  }
});
test("Kevin's handover happens closer than conversation, from his hands to the receiver",()=>{
  const w=restoreSave(fixture(1))!;
  // fixture already collected his supplies; restore the finite gift to its original owner.
  w.things.find(t=>t.id==="hammer")!.place="kevin";
  const p=proposal([effect({target:"kevin",text:"Here, take my spare hammer."}),effect({kind:"move",target:"hammer",place:"player"})]);
  const t=staged(w,p),speech=t.beats.find(b=>b.kind==="speech")!,handover=t.beats.find(b=>b.kind==="transfer")!;
  assert.ok(gap(handover.frame!,"player","kevin")<=14.1);
  assert.ok(gap(handover.frame!,"player","kevin")<gap(speech.frame!,"player","kevin"));
  assert.ok(floorDistance(handover.from!,handover.point)<=14.1);
  assert.equal(t.beats[0].frame!.things.find(t=>t.id==="hammer")!.place,"kevin");
  assert.equal(handover.frame!.things.find(t=>t.id==="hammer")!.place,"player");checkPaths(t);
});
test("holding the Witness's hand brings the player into contact distance; shouting can stay distant",()=>{
  const w=restoreSave(fixture(2))!;
  const p=proposal([effect({target:"player",text:"May I hold your hand?"}),effect({target:"witness",text:"You may."})],{understanding:"Hold the Witness's hand."});
  const turn=staged(w,p);assert.ok(gap(turn.beats.find(b=>b.kind==="speech")!.frame!,"player","witness")<=14.1);checkPaths(turn);
  const call=staged(w,proposal([effect({target:"player",text:"I shout: can you hear me?"}),effect({target:"witness",text:"Yes."})]));
  assert.ok(!call.beats.some(b=>b.kind==="approach"));
});
test("a bound captive stays still; rescue approaches them before showing release",()=>{
  const w=resolve(initialWorld("staging-rescue"),loan,0).world,t=staged(w,rescue);
  const free=t.beats.findIndex(b=>b.kind==="free");assert.ok(free>0);
  assert.ok(t.beats.slice(0,free).every(b=>b.frame!.things.find(t=>t.id==="milo")!.tags.includes("bound")));
  assert.ok(gap(t.beats[free].frame!,"player","milo")<=14.1);
  assert.ok(!t.beats.slice(0,free).some(b=>b.kind==="approach" && b.target==="milo"));checkPaths(t);
});
test("a failed bargain never delivers a gift, but a failed attack still has approach and retaliation",()=>{
  const w=initialWorld("staging-fail"),deal=staged(w,loan,99);
  assert.ok(!deal.beats.some(b=>b.kind==="speech" || b.kind==="transfer"));
  const combat=staged(w,combatProposal("strike","gary"),99);
  assert.ok(combat.beats.some(b=>b.kind==="approach"));
  assert.ok(combat.beats.some(b=>b.kind==="damage" && b.target==="player"));
  assert.ok(!combat.beats.some(b=>b.kind==="damage" && b.target==="gary"));
});
test("watchers walk to a sound and back; the actual sound does not jump to follow them",()=>{
  const w=initialWorld("staging-sound"),p=proposal([effect({kind:"sound",target:"bell"})],{risk:"uncertain"});
  const out=resolve(w,p,0),t=stageRoomTurn(w,p,out),npc=t.beats.find(b=>b.kind==="approach" && b.target==="gary");
  assert.ok(npc);assert.ok(floorDistance(npc.point,roomLayout(w).pointFor("bell"))<=11.1);checkPaths(t);
  const next={...out.world,actors:t.positions},back=staged(next,wait);
  assert.ok(back.beats.some(b=>b.kind==="approach" && b.target==="gary"));checkPaths(back);
});
test("Milo receives a gift in person and travels to the exit with the player",()=>{
  const w=restoreSave(fixture(1))!;w.things.find(t=>t.id==="hammer")!.place="kevin";
  const gift=staged(w,proposal([effect({kind:"move",target:"hammer",place:"milo"})]));
  assert.ok(gift.beats.some(b=>b.kind==="approach" && b.target==="milo"));
  const handover=gift.beats.find(b=>b.kind==="transfer")!;assert.ok(gap(handover.frame!,"milo","kevin")<=14.1);
  const trip=staged(w,travelProposal(w,2));assert.ok(trip.beats.some(b=>b.kind==="approach" && b.target==="player"));assert.ok(trip.beats.some(b=>b.kind==="approach" && b.target==="milo"));
  assert.equal(trip.beats[0].frame!.room,1);assert.equal(trip.beats.at(-1)!.frame!.room,2);
});
test("recorded positions preserve v1/v2 history, reload, and subsequent free walking",()=>{
  const old=walkingSave(fixture(2),{left:75,top:84}),raw=JSON.stringify(old),w=restoreSave(old)!;
  const p=proposal([effect({target:"witness",text:"I am listening."})]),out=resolve(w,p,0),turn=stageRoomTurn(w,p,out);
  const next:Save={...old,version:3,entries:[...old.entries,{proposal:p,roll:0,scene:turn.positions}]};
  const replay=restoreSave(next)!;assert.ok(replay);assert.equal(replay.turn,w.turn+1);
  const {actors,...rules}=replay;assert.deepEqual(rules,out.world);assert.deepEqual(actors,turn.positions);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))),replay);assert.equal(JSON.stringify(old),raw);
  const walked=walkingSave(next,{left:24,top:84});assert.equal(walked.version,3);assert.deepEqual(restoreSave(walked)!.actors!.player,{left:24,top:84});
  const again=walkingSave(walked,{left:18,top:74});assert.equal(again.entries.length,walked.entries.length);
  assert.equal(restoreSave({...next,version:2}),null);
  assert.equal(restoreSave({...next,entries:[...old.entries,{proposal:p,roll:0,scene:{witness:{left:NaN,top:40}}}]}),null);
  assert.equal(restoreSave({...next,entries:[...old.entries,{proposal:p,roll:0,scene:{kevin:{left:20,top:40}}}]}),null);
});

test("swing and damage are separate and health changes on the struck actor's own beat", () => {
  const w = restoreSave(newLivingSave())!;
  for (const roll of [0, 99]) {
    const turn = staged(w, combatProposal("strike","gary"), roll);
    const swing = turn.beats.find(b => b.kind === "strike")!;
    assert.equal(characterInteraction(swing,"player"), "swinging");
    assert.equal(characterInteraction(swing,"gary"), undefined);
    assert.deepEqual(swing.face?.player, swing.point);
    assert.equal(vitality(swing.frame!,"gary").health,12);
    const injury = turn.beats.find(b => b.kind === "damage" && b.target === "gary");
    if (roll === 0) {
      assert.equal(injury?.cause,"melee");
      assert.equal(injury.weapon,"equipped-sword");
      assert.equal(vitality(injury.frame!,"player").health,24);
    } else assert.equal(injury, undefined);
    const counter = turn.beats.find(b => b.kind === "damage" && b.target === "player")!;
    assert.equal(counter.source,"gary");
    assert.equal(characterInteraction(counter,"gary"),"swinging");
    assert.ok(vitality(counter.frame!,"player").health < 24);
  }
});

test("torch impact and a subsequent burn retain their distinct sources without a staged sword swing", () => {
  const w = restoreSave(newLivingSave())!;
  const throwTorch = proposal([effect({kind:"throw",target:"gary",materials:["torch"]})],{risk:"uncertain"});
  const landed = resolve(w,throwTorch,0);
  const thrown = stageRoomTurn(w,throwTorch,landed);
  const impact = thrown.beats.find(b=>b.kind==="damage" && b.target==="gary")!;
  assert.equal(impact.cause,"throw");
  assert.equal(impact.weapon,"torch");
  assert.ok(!thrown.beats.some(b=>characterInteraction(b,"player")==="swinging"));
  const burning = staged(landed.world,wait);
  const injury = burning.beats.find(b=>b.kind==="damage" && b.target==="gary")!;
  assert.equal(injury.cause,"fire");
  assert.equal(injury.source,undefined);
  assert.ok(!burning.beats.some(b=>characterInteraction(b,"player")==="swinging"));
});
