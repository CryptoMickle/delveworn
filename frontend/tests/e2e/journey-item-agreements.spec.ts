import {writeFile} from "node:fs/promises";
import {test,expect,type Page} from "@playwright/test";
import historical from "../fixtures/journey-v9-agreements.json";
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,type Save,type Proposal} from "../../app/living-dungeon/journey/engine";
import {itemOwner} from "../../app/living-dungeon/journey/item-agreements";
import {effect as e,proposal as p} from "../fixtures/journey";
import {compose,finishAction,openPanel,closePanel,onPhone} from "./journey-navigation";
const saved=(name="active-loan")=>structuredClone(historical.find(f=>f.name===name)!.save)as unknown as Save;
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
const gift=p([e({kind:"agreement",target:"kevin",name:"gift",materials:["hammer"]}),e({target:"kevin",text:"You've put it to good use. The hammer is yours to keep."})],{risk:"uncertain"});
async function setup(page:Page,save:Save,plans:Proposal[]|null){
 await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,"gifts-main-preserved");crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save});
 if(plans)await page.route("**/api/living-dungeon/journey",route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:"ai",proposal:plans.shift(),revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto("/living-dungeon/learn");await expect(page.getByRole("group",{name:/^Room floor/})).toBeVisible();
}
async function inspectHammer(page:Page){
 await openPanel(page,"things");
 if(onPhone(page))await page.getByRole("button",{name:/Kevin’s spare hammer/}).last().click();
 else await page.getByLabel("Find a person or object").selectOption("hammer");
 await expect(page.getByRole("heading",{name:"Kevin’s spare hammer",exact:true})).toBeVisible();
}
test("a borrowed hammer becomes a gift in the room, inspection, journal and saved continuation",async({page},info)=>{
 await setup(page,saved(),[gift,p([e({kind:"move",target:"hammer",place:"table"})]),p([e({kind:"move",target:"hammer",place:"player"})])]);
 await compose(page,"Ask Kevin to let me keep the borrowed hammer as a gift.");await finishAction(page);expect(itemOwner(await world(page),"hammer")).toBe("player");expect((await world(page)).living!.debts[0].status).toBe("released");
 await inspectHammer(page);await expect(page.getByText(/Gift from Quartermaster Kevin. Yours to keep./).last()).toBeVisible();await page.screenshot({path:info.outputPath("gift-inspection.png"),fullPage:true});
 await openPanel(page,"journal");const journal=page.getByRole("region",{name:"Tilly’s lasting memories"});await expect(journal).toContainText("Released by agreement");await page.screenshot({path:info.outputPath("released-promise.png"),fullPage:true});
 await compose(page,"Set the hammer on the table.");await finishAction(page);await compose(page,"Take my hammer back into my satchel.");await finishAction(page);
 const committed=await raw(page);await page.reload();expect(await raw(page)).toBe(committed);expect(itemOwner(await world(page),"hammer")).toBe("player");expect((await world(page)).living!.debts[0].status).toBe("released");
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("gifts-main-preserved");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test("release of the return promise keeps ownership with Kevin and does not invent a gift",async({page},info)=>{
 const save=saved(),debt=restoreSave(save)!.living!.debts[0];
 await setup(page,save,[p([e({kind:"agreement",target:"kevin",name:"release",text:debt.id})],{risk:"uncertain"})]);
 await compose(page,"Ask Kevin to release me from the promise to return the hammer.");await finishAction(page);expect(itemOwner(await world(page),"hammer")).toBe("kevin");
 await inspectHammer(page);await expect(page.getByText(/The return promise was released; ownership did not change./).last()).toBeVisible();await page.screenshot({path:info.outputPath("released-not-gift.png"),fullPage:true});
 await closePanel(page);expect((await world(page)).living!.gifts).toBeUndefined();
});
test("an accepted gift held by Kevin visibly transfers into the player's hands",async({page},info)=>{
 await setup(page,saved("stores"),[gift]);await compose(page,"Ask Kevin to give me his spare hammer.");await expect(page.getByLabel("Room playback")).toBeVisible();await finishAction(page);
 expect((await world(page)).things.find(t=>t.id==="hammer")!.place).toBe("player");expect(itemOwner(await world(page),"hammer")).toBe("player");
 await closePanel(page);await page.getByLabel("The room as it is now").screenshot({path:info.outputPath("gift-handover.png")});
});
test("real AI arranges Kevin's gift and later recalls ownership without inventing a new loan",async({page},info)=>{
 test.skip(process.env.LIVING_DUNGEON_LIVE_AI!=="1"||info.project.name!=="small-iphone-webkit","Authorized opt-in live AI in isolated practice.");test.setTimeout(120_000);
 await setup(page,saved(),null);
 async function ask(words:string,label:string){const response=page.waitForResponse(r=>r.url().endsWith("/api/living-dungeon/journey")&&r.request().method()==="POST");await compose(page,words);const reply=await(await response).json();await writeFile(info.outputPath(label+".json"),JSON.stringify(reply,null,2));expect(reply.source).toBe("ai");expect(reply.proposal.status).toBe("ready");return reply;}
 const answer=await ask("Ask Kevin to let me keep his borrowed spare hammer as a permanent gift, instead of owing its return. If he agrees, settle the return promise.","gift");expect(answer.proposal.effects.some((x:{kind:string;name:string})=>x.kind==="agreement"&&x.name==="gift")).toBe(true);await finishAction(page);
 expect(itemOwner(await world(page),"hammer")).toBe("player");expect((await world(page)).living!.debts[0].status).toBe("released");
 const before=await raw(page),turn=(await world(page)).turn;
 const advice=await ask("Tilly, do I still owe Kevin this hammer back, or is it mine to keep? Explain what actually happened; do not act.","recall");expect(advice.proposal.effects.every((x:{kind:string})=>x.kind==="reflect")).toBe(true);expect((await world(page)).turn).toBe(turn);expect((await world(page)).living!.gifts).toEqual(restoreSave(JSON.parse(before!))!.living!.gifts);
 await inspectHammer(page);await page.screenshot({path:info.outputPath("live-gift.png"),fullPage:true});expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("gifts-main-preserved");
});
