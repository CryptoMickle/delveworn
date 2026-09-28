import {test,expect,type Page} from "@playwright/test";
import {restoreSave,GUIDE_SAVE_KEY,SAVE_KEY,echoKnowledge,type Proposal,type Save} from "../../app/living-dungeon/journey/engine";
import {floorDistance} from "../../app/living-dungeon/journey/navigation";
import {reportSave,closeConduit} from "../fixtures/report-delivery";
import {open,wait} from "../fixtures/journey";
import historical from "../fixtures/journey-v8-reports.json";
import {compose,finishAction,closePanel,travelTo,openPanel} from "./journey-navigation";
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
const room=(page:Page)=>page.getByLabel("The room as it is now");
async function seed(page:Page,save:Save,plans:Proposal[]) {
 await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,"report-main-preserved");crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save});
 await page.route("**/api/living-dungeon/journey",route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:"ai",proposal:plans.shift(),revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto("/living-dungeon/learn");await expect(room(page)).toBeVisible();
}
async function waitCourier(page:Page){const details=page.getByRole("region",{name:"Report delivery"}).locator("details");if(!await details.getAttribute("open").then(v=>v!==null))await details.locator("summary").click();await page.getByRole("button",{name:"Wait and watch",exact:true}).click();await finishAction(page);}
test("Witness visibly carries a report, leaves an interception turn, then Echo gains the actual counter",async({page},info)=>{
 await seed(page,reportSave(),[open("archive-door")]);await expect(page.getByRole("region",{name:"Report delivery"})).toContainText("must carry");
 await expect(room(page).getByRole("img",{name:"The Witness carries an undelivered report"})).toBeVisible();await room(page).screenshot({path:info.outputPath("recorded.png")});
 const before=await world(page);await waitCourier(page);const carried=await world(page);expect(carried.courier!.phase).toBe("walking");expect(floorDistance(before.courier!.point,carried.courier!.point)).toBeLessThanOrEqual(18.01);expect(echoKnowledge(carried)).toEqual([]);await room(page).screenshot({path:info.outputPath("carrying.png")});
 const saved=await raw(page);await page.getByRole("button",{name:"Replay room action",exact:true}).click();await finishAction(page);expect(await raw(page)).toBe(saved);await page.reload();await expect(room(page)).toBeVisible();expect(await raw(page)).toBe(saved);
 for(let i=0;i<10&&(await world(page)).courier!.phase!=="ready";i++)await waitCourier(page);
 await expect(page.getByRole("region",{name:"Report delivery"})).toContainText("next uninterrupted turn");expect(echoKnowledge(await world(page))).toEqual([]);await room(page).screenshot({path:info.outputPath("ready-to-intercept.png")});
 await waitCourier(page);expect(echoKnowledge(await world(page))).toEqual(["fire"]);await expect(room(page).getByRole("img",{name:"The Witness carries an undelivered report"})).not.toBeVisible();await room(page).screenshot({path:info.outputPath("delivered.png")});
 await compose(page,"Open the onward gate.");await finishAction(page);await travelTo(page,"Go to Echo’s Threshold");await finishAction(page);await closePanel(page);expect((await world(page)).room).toBe(3);await expect(page.getByLabel("Echo’s preparations")).toContainText("Smoke-proof");await room(page).screenshot({path:info.outputPath("echo-learned.png")});
 await openPanel(page,"journal");await expect(page.getByRole("region",{name:"What Echo knows"})).toContainText("Delivered");expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("report-main-preserved");
});
test("closing the conduit at arrival removes the carried report and Echo never learns it",async({page},info)=>{
 await seed(page,reportSave(true),[closeConduit,open("archive-door")]);await expect(page.getByRole("region",{name:"Report delivery"})).toContainText("next uninterrupted turn");
 await compose(page,"Close the report conduit before the Witness can deliver.");await finishAction(page);await closePanel(page);expect((await world(page)).reports[0].status).toBe("stopped");await expect(page.getByRole("region",{name:"Report delivery"})).not.toBeVisible();await expect(room(page).getByRole("img",{name:"The Witness carries an undelivered report"})).not.toBeVisible();await room(page).screenshot({path:info.outputPath("intercepted.png")});
 const stopped=await raw(page);await page.reload();await expect(room(page)).toBeVisible();expect(await raw(page)).toBe(stopped);
 await compose(page,"Open the onward gate.");await finishAction(page);await travelTo(page,"Go to Echo’s Threshold");await finishAction(page);await closePanel(page);expect(echoKnowledge(await world(page))).toEqual([]);await expect(page.getByLabel("Echo’s preparations")).not.toBeVisible();await room(page).screenshot({path:info.outputPath("echo-uninformed.png")});
 await openPanel(page,"journal");await expect(page.getByRole("region",{name:"What Echo knows"})).toContainText("Stopped");expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("report-main-preserved");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test("an older report already in transit keeps its countdown through upgrade and reload",async({page})=>{
 const old=historical.find(f=>f.name==="pending-fire")!.save as unknown as Save,initial=restoreSave(old)!;
 await seed(page,old,[wait,wait]);expect(await raw(page)).toBe(JSON.stringify(old));await expect(page.getByRole("region",{name:"Report delivery"})).not.toBeVisible();
 await compose(page,"Wait one turn.");await finishAction(page);const upgraded=JSON.parse((await raw(page))!) as Save;expect(upgraded.version).toBe(10);expect(upgraded.reportEntries).toBe(old.entries.length);expect((await world(page)).turn).toBe(initial.turn+1);expect((await world(page)).reports[0].status).toBe("pending");expect((await world(page)).courier).toBeUndefined();
 const saved=await raw(page);await page.reload();await expect(room(page)).toBeVisible();expect(await raw(page)).toBe(saved);
 await compose(page,"Wait another turn.");await finishAction(page);expect((await world(page)).reports[0].status).toBe("sent");expect((await world(page)).courier).toBeUndefined();expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("report-main-preserved");
});
