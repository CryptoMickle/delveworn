import { test, expect, type Page } from "@playwright/test";
import { restoreSave, GUIDE_SAVE_KEY, SAVE_KEY, type Proposal } from "../../app/living-dungeon/journey/engine";
import { holdProposal, holdingGate } from "../../app/living-dungeon/journey/milo-help";
import { roomLayout } from "../../app/living-dungeon/journey/scene-layout";
import { holdSave } from "../fixtures/milo-hold";
import { open } from "../fixtures/journey";
import { compose, finishAction, closePanel, travelTo } from "./journey-navigation";
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
const room=(page:Page)=>page.getByLabel("The room as it is now");
async function seed(page:Page,archive:boolean,plans:Proposal[]) {
 await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,"hold-main-preserved");crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save:holdSave(archive)});
 await page.route("**/api/living-dungeon/journey",route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:"ai",proposal:plans.shift(),revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto("/living-dungeon/learn");await expect(room(page)).toBeVisible();
}
async function ready(page:Page) {
 for(let i=0;i<15&&(await world(page)).helper!.phase!=="holding";i++){await page.getByRole("button",{name:"Wait for Milo",exact:true}).click();await finishAction(page);}
 expect((await world(page)).helper!.phase).toBe("holding");
}
for(const archive of [false,true])test(`Milo visibly holds ${archive?"Witness's gate with boards":"Gary's gate with rope"} and lets go on request`,async({page},info)=>{
 const item=archive?"archive-boards":"rope",gate=archive?"archive-door":"door";
 await seed(page,archive,archive?[open(gate)]:[holdProposal(item,gate),open(gate)]);
 if(archive){await room(page).getByRole("button",{name:"Inspect Archive shelving boards",exact:true}).click();await page.getByRole("button",{name:"Ask Milo to hold the gate with this",exact:true}).click();}
 else await compose(page,"Milo, use the rope to hold the gate open for me.");
 await finishAction(page);await closePanel(page);expect(holdingGate(await world(page))).toBe(false);await ready(page);
 await expect(room(page).getByRole("img",{name:/Milo is ready at the gate with/})).toBeVisible();expect((await world(page)).things.find(t=>t.id===gate)!.tags).not.toContain("open");
 await room(page).screenshot({path:info.outputPath("milo-ready.png")});
 const pending=await raw(page);await page.reload();await expect(room(page)).toBeVisible();expect(await raw(page)).toBe(pending);
 await compose(page,"Open the gate now without negotiating. Milo can keep holding it.");await finishAction(page);await closePanel(page);expect(holdingGate(await world(page))).toBe(true);
 await expect(room(page).getByRole("img",{name:/Milo holds the gate open with/})).toBeVisible();
 const before=await world(page),feet=roomLayout(before).pointFor("milo");await page.getByRole("group",{name:/^Room floor/}).focus();await page.keyboard.press("ArrowLeft");expect((await world(page)).turn).toBe(before.turn);expect(holdingGate(await world(page))).toBe(true);
 await page.getByRole("button",{name:"Wait a turn",exact:true}).click();await finishAction(page);expect(holdingGate(await world(page))).toBe(true);expect(roomLayout(await world(page)).pointFor("milo")).toEqual(feet);
 await room(page).screenshot({path:info.outputPath("milo-holding.png")});
 const saved=await raw(page);await page.getByRole("button",{name:"Replay room action",exact:true}).click();await finishAction(page);expect(await raw(page)).toBe(saved);
 await page.getByRole("button",{name:"Stop Milo",exact:true}).click();await finishAction(page);
 const stopped=await world(page);expect(stopped.helper!.status).toBe("cancelled");expect(stopped.things.find(t=>t.id===gate)!.tags).not.toContain("open");expect(stopped.things.find(t=>t.id===item)!.place).toBe("milo");
 await expect(room(page).getByRole("img",{name:/Milo holds the gate open/})).not.toBeVisible();await room(page).screenshot({path:info.outputPath("milo-released.png")});
 await page.reload();await expect(room(page)).toBeVisible();expect((await world(page)).helper!.status).toBe("cancelled");expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("hold-main-preserved");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test("travelling releases support in the previous room without leaving Milo behind",async({page},info)=>{
 await seed(page,false,[holdProposal("rope","door"),open("door")]);await compose(page,"Milo, hold the gate with the rope.");await finishAction(page);await ready(page);await compose(page,"Open the gate.");await finishAction(page);await travelTo(page,"Go to Kevin’s Stores");await finishAction(page);
 const next=await world(page);expect(next.room).toBe(1);expect(next.helper!.status).toBe("cancelled");expect(next.things.find(t=>t.id==="rope")!.place).toBe("milo");expect(next.things.find(t=>t.id==="door")!.tags).not.toContain("open");await expect(page.getByRole("region",{name:"Milo’s support"})).not.toBeVisible();await room(page).screenshot({path:info.outputPath("milo-travel.png")});
});
