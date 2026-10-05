import test from "node:test";
import assert from "node:assert/strict";
import { newLivingSave, restoreSave, resolve } from "../app/living-dungeon/journey/engine";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import { roomMaterials } from "../app/living-dungeon/journey/scene-details";
import { floorObstacles, walkRoute } from "../app/living-dungeon/journey/navigation";
import { discoveryProp, discoveryRoom, hasWorkbench } from "../app/living-dungeon/journey/discovery-scene";
import { discoverySceneSave, type DiscoveryCheckpoint } from "./fixtures/discovery";
import { discoveryActionProposal, discoveryReadProposal } from "../app/living-dungeon/journey/discovery-rules";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";

test("new exploration preserves the historical worktable and adds no paths to an unmarked save", () => {
  const world=restoreSave(newLivingSave())!;
  assert.equal(discoveryRoom(world),false);
  assert.equal(hasWorkbench(world),true);
  assert.ok(floorObstacles(world).some(t=>t.id==="workbench"));
  assert.ok(![...roomLayout(world).points.keys()].some(id=>id.startsWith("discovery-")));
});

test("the authored exploration fixtures remain inspectable without invisible worktables", () => {
  for (const checkpoint of ["undercroft","safari-ledge","face-passage","court"] as DiscoveryCheckpoint[]) {
    const world=restoreSave(discoverySceneSave(checkpoint))!, snapshot=JSON.stringify(world), layout=roomLayout(world), materials=roomMaterials(world,layout);
    assert.equal(hasWorkbench(world),false);
    assert.ok(!floorObstacles(world).some(t=>t.id==="workbench"));
    for (const person of layout.people) assert.ok(Number.isFinite(layout.pointFor(person.id).left));
    const renderable=new Set([...materials.floor,...materials.bench,...materials.overflow].map(t=>t.id));
    for(const thing of world.things.filter(t=>t.room===world.room && t.kind==="object" && ["entry","table","gate"].includes(t.place) && !t.id.endsWith("torch") && !t.id.endsWith("return") && t.id!=="hidden-court-door")) assert.ok(renderable.has(thing.id),`${thing.id} can be inspected`);
    assert.equal(JSON.stringify(world),snapshot,"Presentation never rewrites the simulation");
  }
});

test("river sides are physical and free walking cannot perform an unchecked crossing", () => {
  for(const checkpoint of ["safari-ledge","safari-bank"] as const) {
    const world=restoreSave(discoverySceneSave(checkpoint))!, layout=roomLayout(world), bank=checkpoint==="safari-bank";
    assert.ok(bank ? layout.pointFor("player").left>=69 : layout.pointFor("player").left<=39);
    assert.ok(floorObstacles(world).some(t=>t.id==="safari-water"));
    assert.equal(walkRoute(world,{left:bank?22:78,top:83}),null);
    assert.equal(walkRoute(world,{left:52,top:74}),null);
  }
});

test("the chest and claimed crown graphics follow resolved facts", () => {
  const locked=restoreSave(discoverySceneSave("undercroft"))!, opened=restoreSave(discoverySceneSave("chest-open"))!, royal=restoreSave(discoverySceneSave("queen"))!;
  assert.match(discoveryProp(locked.things.find(t=>t.id==="password-chest")!,locked)!.asset,/chest-closed/);
  assert.match(discoveryProp(opened.things.find(t=>t.id==="password-chest")!,opened)!.asset,/chest-open/);
  assert.equal(discoveryProp(royal.things.find(t=>t.id==="court-crown")!,royal)!.asset,"/assets/relics/crown-of-ruin.webp");
  assert.equal(royal.discovery?.crown,"queen");
});


test("clue and opened chest facts appear in the frame that actually explains them", () => {
  const before=restoreSave(discoverySceneSave("undercroft"))!;
  const read=discoveryReadProposal(before,"password-plaque")!, result=resolve(before,read,0);
  const reading=stageRoomTurn(before,read,result);
  const receipt=reading.beats.find(b=>b.kind==="notice" && b.target==="password-plaque");
  assert.ok(receipt?.frame?.discovery?.known.includes("password-plaque"));
  for(const approach of reading.beats.filter(b=>b.kind==="approach")) assert.ok(!approach.frame?.discovery?.known.includes("password-plaque"));
  const open=discoveryActionProposal(result.world,"password-chest","password","dawn"), opened=resolve(result.world,open,0);
  const opening=stageRoomTurn(result.world,open,opened), shown=opening.beats.find(b=>b.kind==="open" && b.target==="password-chest");
  assert.equal(shown?.frame?.discovery?.chestLootReleased,true);
  for(const id of ["undercroft-hammer","undercroft-line","dawn-medallion"]) assert.ok(shown?.frame?.things.some(t=>t.id===id),`${id} appears with the actual opened chest`);
  assert.ok(!opening.beats.filter(b=>b.kind==="approach").some(b=>b.frame?.things.some(t=>t.id==="dawn-medallion")));
});

test("riding is presented only after contact and dismount restores actual free walking", () => {
  const mounted=restoreSave(discoverySceneSave("safari-riding"))!;
  assert.equal(mounted.discovery?.riding,true);
  assert.equal(walkRoute(mounted,{left:85,top:80}),null);
  const dismount=discoveryActionProposal(mounted,"safari-wildebeest","dismount"), result=resolve(mounted,dismount,0), staged=stageRoomTurn(mounted,dismount,result);
  assert.equal(result.success,true);
  const receipt=staged.beats.find(b=>b.kind==="notice" && b.target==="safari-wildebeest");
  assert.equal(receipt?.frame?.discovery?.riding,false);
  assert.equal(receipt?.interaction?.kind,"contact");
  const dismountBeat=staged.beats.findIndex(b=>b.interaction?.gesture==="dismount"), walkBeat=staged.beats.findIndex(b=>b.kind==="approach" && b.target==="player");
  assert.ok(dismountBeat>=0 && walkBeat>dismountBeat);
  assert.equal(staged.beats[walkBeat].frame?.discovery?.riding,false);
  assert.ok(walkRoute(result.world,{left:85,top:80}));
});


test("returning from a ride visibly dismounts before the checked crossing", () => {
  const mounted=restoreSave(discoverySceneSave("safari-riding"))!, plan=discoveryActionProposal(mounted,"safari-river","return"), result=resolve(mounted,plan,0), staged=stageRoomTurn(mounted,plan,result);
  assert.equal(result.success,true);
  const dismount=staged.beats.findIndex(b=>b.interaction?.gesture==="dismount"), walk=staged.beats.findIndex(b=>b.kind==="approach" && b.target==="player");
  assert.ok(dismount>=0 && walk>dismount);
  assert.equal(staged.beats[dismount].frame?.discovery?.riding,false);
  assert.equal(staged.beats[walk].frame?.discovery?.riding,false);
  assert.equal(staged.beats.at(-1)?.frame?.discovery?.riverSide,"ledge");
});
