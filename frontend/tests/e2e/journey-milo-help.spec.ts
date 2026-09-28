import {test,expect,type Page} from "@playwright/test";
import {GUIDE_SAVE_KEY,SAVE_KEY,newLivingSave,restoreSave,travelProposal,type Save,type Proposal} from "../../app/living-dungeon/journey/engine";
import {activeHelper,helperProposal} from "../../app/living-dungeon/journey/milo-help";
import {roomLayout} from "../../app/living-dungeon/journey/scene-layout";
import {floorDistance} from "../../app/living-dungeon/journey/navigation";
import {loan,rescue} from "../fixtures/journey";
import {append} from "../fixtures/journey-memory";
import historical from "../fixtures/journey-v7-worlds.json";
import {compose,finishAction,closePanel,actionStarted} from "./journey-navigation";
const room=(page:Page)=>page.getByLabel("The room as it is now");
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
function base(stores=false){const save=newLivingSave();append(save,loan);append(save,rescue);if(stores)append(save,travelProposal(restoreSave(save)!,1));const last=save.entries.at(-1)!;if("proposal"in last)last.scene={player:{left:10,top:85},milo:{left:88,top:82}};return save;}
async function seed(page:Page,save:Save,plans:Proposal[]=[]){
 await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,"helper-main-preserved");crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save});
 await page.route("**/api/living-dungeon/journey",route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:"ai",proposal:plans.shift(),revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto("/living-dungeon/learn");await expect(room(page)).toBeVisible();
}
async function finishErrand(page:Page){for(let i=0;i<16&&activeHelper(await world(page));i++){await page.getByRole("button",{name:"Wait for Milo",exact:true}).click();await finishAction(page);}expect((await world(page)).helper!.status).toBe("done");}
async function pauseAtMilo(page:Page){const controls=page.getByLabel("Room playback"),pause=controls.getByRole("button",{name:"Pause",exact:true});if(await pause.isVisible())await pause.click();for(let i=0;i<30;i++){if(await room(page).locator('[data-person-id="milo"][data-reaction="approach"]').count())return;await controls.getByRole("button",{name:"Next",exact:true}).click();}throw new Error("Milo never visibly approached");}

for(const stores of [false,true])test(`Milo visibly fetches ${stores?"Kevin's hammer":"water"} and hands it over only within reach`,async({page},info)=>{
 const item=stores?"hammer":"water-jug";await seed(page,base(stores),[helperProposal("bring",item)]);
 await compose(page,stores?"Milo, bring me Kevin's spare hammer.":"Milo, bring me the water flask.");await actionStarted(page);await pauseAtMilo(page);
 await room(page).screenshot({path:info.outputPath("milo-starts.png")});await finishAction(page);
 const started=await world(page);expect(started.helper!.status).toBe("working");expect(started.things.find(t=>t.id===item)!.place).not.toBe("player");
 const beforeWalk=await raw(page),floor=page.getByRole("group",{name:/^Room floor/});await floor.focus();await page.keyboard.press("ArrowRight");
 expect((await world(page)).helper).toEqual(started.helper);expect((await world(page)).turn).toBe(started.turn);expect(await raw(page)).not.toBe(beforeWalk);
 const feet=roomLayout(await world(page)).pointFor("player");await finishErrand(page);
 const done=await world(page);expect(done.things.find(t=>t.id===item)!.place).toBe("player");expect(roomLayout(done).pointFor("player")).toEqual(feet);
 expect(floorDistance(roomLayout(done).pointFor("milo"),feet)).toBeLessThanOrEqual(12.1);
 await room(page).screenshot({path:info.outputPath("milo-delivered.png")});
 const saved=await raw(page);await page.getByRole("button",{name:"Replay room action",exact:true}).click();await finishAction(page);expect(await raw(page)).toBe(saved);
 await page.reload();await expect(room(page)).toBeVisible();expect(await raw(page)).toBe(saved);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("helper-main-preserved");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test("stopping an unfinished pickup survives reload without moving or delivering it",async({page},info)=>{
 const save=base();await seed(page,save,[helperProposal("bring","water-jug")]);await compose(page,"Milo, fetch the water.");await finishAction(page);
 const pending=await raw(page);await page.reload();await expect(page.getByRole("region",{name:"Milo's errand"})).toBeVisible();expect(await raw(page)).toBe(pending);
 const before=await world(page);await page.getByRole("button",{name:"Stop Milo",exact:true}).click();await finishAction(page);
 const cancelled=await world(page);expect(cancelled.helper!.status).toBe("cancelled");expect(cancelled.things.find(t=>t.id==="water-jug")!.place).toBe(before.things.find(t=>t.id==="water-jug")!.place);expect(roomLayout(cancelled).pointFor("milo")).toEqual(roomLayout(before).pointFor("milo"));
 await expect(page.getByRole("region",{name:"Milo's errand"})).not.toBeVisible();await room(page).screenshot({path:info.outputPath("milo-stopped.png")});
 await page.reload();await expect(room(page)).toBeVisible();expect((await world(page)).helper!.status).toBe("cancelled");
});

test("an old v7 journey can ask through object inspection without overwriting its history",async({page})=>{
 const save=historical.find(f=>f.name==="v7-rescued")!.save as unknown as Save;await seed(page,save);
 expect(await raw(page)).toBe(JSON.stringify(save));
 await room(page).getByRole("button",{name:"Inspect Brass bell",exact:true}).click();
 await page.getByRole("button",{name:"Ask Milo to bring this",exact:true}).click();await finishAction(page);
 const next=JSON.parse((await raw(page))!)as Save;expect(next.version).toBe(11);expect(next.helperEntries).toBe(save.entries.length);expect(next.materialEntries).toBe(save.materialEntries);expect(next.entries.slice(0,save.entries.length)).toEqual(save.entries);
 await closePanel(page);await finishErrand(page);expect((await world(page)).things.find(t=>t.id==="bell")!.place).toBe("player");
});
