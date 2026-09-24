import {writeFile} from "node:fs/promises";
import {test,expect} from "@playwright/test";
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave} from "../../app/living-dungeon/journey/engine";
import {holdingGate} from "../../app/living-dungeon/journey/milo-help";
import {holdSave} from "../fixtures/milo-hold";
import {compose,finishAction,closePanel} from "./journey-navigation";
test("real AI prepares Milo's hold, opens the gate, and the guard closes it when he lets go",async({page},info)=>{
 test.skip(process.env.LIVING_DUNGEON_LIVE_AI!=="1"||info.project.name!=="small-iphone-webkit","Opt-in public AI in isolated practice.");test.setTimeout(120_000);
 await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,"hold-live-main-preserved");crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save:holdSave()});await page.goto("/living-dungeon/learn");
 const world=async()=>restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY))!))!;
 async function ask(words:string,label:string){const response=page.waitForResponse(r=>r.url().endsWith("/api/living-dungeon/journey")&&r.request().method()==="POST");await compose(page,words);const reply=await(await response).json();await writeFile(info.outputPath(label+".json"),JSON.stringify(reply,null,2));expect(reply.source).toBe("ai");expect(reply.proposal.status).toBe("ready");await finishAction(page);await closePanel(page);return reply;}
 const reply=await ask("Milo, collect the rope and get ready to hold the gate open for me. I will open it myself once you are in position.","hold-reply");expect(reply.proposal.effects).toEqual(expect.arrayContaining([expect.objectContaining({kind:"help",name:"hold",target:"milo",materials:["rope","door"]})]));
 expect(holdingGate(await world())).toBe(false);for(let i=0;i<15&&(await world()).helper!.phase!=="holding";i++){await page.getByRole("button",{name:"Wait for Milo",exact:true}).click();await finishAction(page);}expect((await world()).helper!.phase).toBe("holding");
 await ask("Force the gate open now without negotiating with Gary. Milo should keep holding the rope.","open-reply");expect(holdingGate(await world())).toBe(true);await page.getByRole("button",{name:"Wait a turn",exact:true}).click();await finishAction(page);expect(holdingGate(await world())).toBe(true);await page.screenshot({path:info.outputPath("live-holding.png"),fullPage:true});
 await page.getByRole("button",{name:"Stop Milo",exact:true}).click();await finishAction(page);const end=await world();expect(end.helper!.status).toBe("cancelled");expect(end.things.find(t=>t.id==="door")!.tags).not.toContain("open");expect(end.things.find(t=>t.id==="rope")!.place).toBe("milo");expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("hold-live-main-preserved");await page.screenshot({path:info.outputPath("live-released.png"),fullPage:true});
});
