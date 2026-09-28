import {test,expect,type Page} from "@playwright/test";
import historical from "../fixtures/journey-historical-worlds.json";
import {restoreSave,newLivingSave,GUIDE_SAVE_KEY,SAVE_KEY,type Save,type Proposal} from "../../app/living-dungeon/journey/engine";
import {effect as e,proposal as p} from "../fixtures/journey";
import {compose,finishAction,openPanel} from "./journey-navigation";
async function setup(page:Page,save:Save,queue:Proposal[]){
 await page.addInitScript(({main,practice,raw})=>{localStorage.setItem(main,"untouched-main-journey");if(!localStorage.getItem(practice))localStorage.setItem(practice,raw);crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;},{main:SAVE_KEY,practice:GUIDE_SAVE_KEY,raw:JSON.stringify(save)});
 let index=0;
 await page.route("**/api/living-dungeon/journey",route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:"ai",proposal:queue[index++],runId:w.runId,revision:w.turn,requestId:b.requestId}});});
 await page.goto("/living-dungeon/learn");await expect(page.getByRole("group",{name:/^Room floor/})).toBeVisible();
}
const saved=(page:Page)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),GUIDE_SAVE_KEY) as Promise<Save>;
test("an existing expedition continues with a real pry rescue, preserves its past and reloads",async({page},info)=>{
 const old=historical.find(f=>f.name==="v4-stopped-pry")!.save as Save,raw=JSON.stringify(old),before=restoreSave(old)!;
 await setup(page,old,[p([e({kind:"tag",target:"milo",tag:"bound",enabled:false})],{risk:"bold"})]);
 // Loading upgrades the future in memory; browsing alone never rewrites storage.
 expect(JSON.stringify(await saved(page))).toBe(raw);
 await compose(page,"Use our pry bar to open Milo's chain.");await finishAction(page);
 const next=await saved(page),w=restoreSave(next)!;expect(next.version).toBe(11);expect(next.legacyEntries).toBe(old.entries.length);expect(next.entries.slice(0,old.entries.length)).toEqual(old.entries);
 expect(w.turn).toBe(before.turn+1);expect(w.things.find(t=>t.id==="milo")!.tags).not.toContain("bound");
 await page.reload();await expect(page.getByLabel("Room conditions")).toContainText("Milo is free");
 expect(restoreSave(await saved(page))).toEqual(w);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("untouched-main-journey");
 await page.screenshot({path:info.outputPath("legacy-rescue-continued.png"),fullPage:true});
});
test("occupied material stays reserved until detached and the new binding survives reload",async({page},info)=>{
 const connect=p([e({kind:"connect",target:"bell",materials:["rope"]})]),detach=p([e({kind:"detach",target:"rope"})]),bind=p([e({kind:"tag",target:"gary",tag:"bound",enabled:true,materials:["rope"]})],{risk:"uncertain"});
 await setup(page,newLivingSave(),[connect,bind,detach,bind]);
 await compose(page,"Tie the rope to the bell.");await finishAction(page);
 const before=JSON.stringify(await saved(page));await compose(page,"Use that same rope to bind Gary too.");
 await expect(page.getByText(/material is already in use/i)).toBeVisible();expect(JSON.stringify(await saved(page))).toBe(before);
 await compose(page,"Detach the rope from the bell.");await finishAction(page);await compose(page,"Now bind Gary with the loose rope.");await finishAction(page);
 const w=restoreSave(await saved(page))!;expect(w.living!.links).toEqual([{material:"rope",target:"gary",kind:"restraint"}]);
 await page.reload();await openPanel(page,"things");await page.getByRole("button",{name:/Coil of rope.*Binding Gary/i}).click();
 await expect(page.getByText("Binding Gary. Detach before reusing.",{exact:true}).last()).toBeVisible();
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("untouched-main-journey");await page.screenshot({path:info.outputPath("reserved-rope.png"),fullPage:true});
});
