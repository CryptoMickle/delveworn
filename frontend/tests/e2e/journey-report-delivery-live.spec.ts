import {writeFile} from "node:fs/promises";
import {test,expect} from "@playwright/test";
import {restoreSave,GUIDE_SAVE_KEY,SAVE_KEY,echoKnowledge} from "../../app/living-dungeon/journey/engine";
import {reportSave} from "../fixtures/report-delivery";
import {compose,finishAction,closePanel} from "./journey-navigation";
test("real AI explains an undelivered report without spending time, then closes its conduit",async({page},info)=>{
 test.skip(process.env.LIVING_DUNGEON_LIVE_AI!=="1"||info.project.name!=="small-iphone-webkit","Authorized opt-in AI in isolated practice.");test.setTimeout(120_000);
 const save=reportSave(true),turn=restoreSave(save)!.turn;
 await page.addInitScript(({key,main,save})=>{localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,"report-live-main-preserved");crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save});await page.goto("/living-dungeon/learn");
 async function ask(words:string,label:string){const response=page.waitForResponse(r=>r.url().endsWith("/api/living-dungeon/journey")&&r.request().method()==="POST");await compose(page,words);const reply=await(await response).json();await writeFile(info.outputPath(label+".json"),JSON.stringify(reply,null,2));expect(reply.source).toBe("ai");expect(reply.proposal.status).toBe("ready");return reply;}
 const advice=await ask("Tilly, before we act, explain whether this report has reached Echo and how I can stop it. Just give me advice; do not take an action yet.","advice");expect(advice.proposal.effects.every((e:{kind:string})=>e.kind==="reflect")).toBe(true);const world=async()=>restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY))!))!;expect((await world()).turn).toBe(turn);expect(echoKnowledge(await world())).toEqual([]);
 await ask("Close the report conduit's shutter now, before the Witness can deliver that report.","interception");await finishAction(page);await closePanel(page);const end=await world();expect(end.reports[0].status).toBe("stopped");expect(echoKnowledge(end)).toEqual([]);expect(end.turn).toBe(turn+1);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("report-live-main-preserved");await page.screenshot({path:info.outputPath("live-intercepted.png"),fullPage:true});
});
