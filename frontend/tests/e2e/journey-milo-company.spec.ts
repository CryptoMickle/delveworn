import {writeFile} from "node:fs/promises";
import {test,expect,type Page} from "@playwright/test";
import {newLivingSave,GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,resolve,type Proposal} from "../../app/living-dungeon/journey/engine";
import {companyProposal} from "../../app/living-dungeon/journey/milo-company";
import {stageRoomTurn} from "../../app/living-dungeon/journey/interaction-staging";
import {roomLayout} from "../../app/living-dungeon/journey/scene-layout";
import {floorDistance} from "../../app/living-dungeon/journey/navigation";
import {loan,rescue} from "../fixtures/journey";
import {compose,finishAction,closePanel,onPhone} from "./journey-navigation";
const floor=(page:Page)=>page.getByRole("group",{name:/^Room floor/});
const person=(page:Page,id:string)=>page.locator(`[data-person-id="${id}"]`);
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
function seed(){let save=newLivingSave();for(const proposal of [loan,rescue]){const before=restoreSave(save)!,out=resolve(before,proposal,0);save={...save,entries:[...save.entries,{proposal,roll:0,scene:stageRoomTurn(before,proposal,out).positions}]};}return save;}
async function setup(page:Page,plans:Proposal[]|null=[]){
 await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,"company-main-preserved");crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save:seed()});
 if(plans)await page.route("**/api/living-dungeon/journey",route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:"ai",proposal:plans.shift(),revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto("/living-dungeon/learn");await expect(floor(page)).toBeVisible();
}
async function tap(page:Page,left:number,top:number){await floor(page).scrollIntoViewIfNeeded();const b=(await floor(page).boundingBox())!;const [x,y]=[b.x+b.width*left/100,b.y+b.height*top/100];if(onPhone(page))await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);}
async function pause(page:Page,id:string){return person(page,id).evaluate(el=>{const a=el.getAnimations().find(a=>a.playState!=="finished")!;a.pause();a.currentTime=Number(a.effect!.getTiming().duration)*.35;const parent=el.parentElement!,s=getComputedStyle(el);return {left:parseFloat(s.left)/parent.clientWidth*100,top:parseFloat(s.top)/parent.clientHeight*100};});}
async function startFollow(page:Page){await person(page,"milo").click();await page.getByRole("button",{name:"Milo, follow me",exact:true}).click();await finishAction(page);await closePanel(page);expect((await world(page)).company!.status).toBe("following");}

test("Milo follows real paths, redirects from his visible feet, and waits there when interrupted",async({page},info)=>{
 await setup(page);await startFollow(page);const start=await world(page),turn=start.turn;
 await tap(page,12,85);await expect(person(page,"milo")).toHaveAttribute("data-walking","true");await pause(page,"player");const first=await pause(page,"milo");
 const gait=person(page,"milo").locator("[data-milo-gait]");
 const stride=await gait.evaluate(art => {
   const near=art.querySelector('[data-milo-part="near-leg"]')!, far=art.querySelector('[data-milo-part="far-leg"]')!;
   const feet=[near,far].map(leg=>leg.getAnimations()[0]);
   const period=Number(feet[0].effect!.getTiming().duration);
   const sample=(t:number)=>{for(const step of feet){step.pause();step.currentTime=t;}return [getComputedStyle(near).transform,getComputedStyle(far).transform];};
   return {plant:sample(0),next:sample(period/2)};
 });
 expect(stride.plant[0]).not.toBe(stride.plant[1]);
 expect(stride.next).toEqual([stride.plant[1],stride.plant[0]]);
 await tap(page,50,22);await expect(person(page,"milo")).toHaveAttribute("data-walking","true");
 const frames=await person(page,"milo").evaluate(el=>(el.getAnimations()[0].effect as KeyframeEffect).getKeyframes());expect(parseFloat(String(frames[0].left))).toBeCloseTo(first.left,1);expect(parseFloat(String(frames[0].top))).toBeCloseTo(first.top,1);
 const footPlayer=await pause(page,"player"),footMilo=await pause(page,"milo");
 await page.getByLabel("Milo's company",{exact:true}).getByRole("button",{name:"Milo, wait here",exact:true}).click();await finishAction(page);
 await expect(gait).toHaveCount(0);
 const stopped=await world(page);expect(stopped.company!.status).toBe("waiting");expect(stopped.turn).toBe(turn+1);expect(floorDistance(roomLayout(stopped).pointFor("milo"),footMilo)).toBeLessThan(.2);expect(floorDistance(roomLayout(stopped).pointFor("player"),footPlayer)).toBeLessThan(.2);
 await tap(page,12,84);await expect(person(page,"player")).not.toHaveAttribute("data-walking","true");expect(roomLayout(await world(page)).pointFor("milo")).toEqual(roomLayout(stopped).pointFor("milo"));
 const saved=await raw(page);await page.reload();await expect(floor(page)).toBeVisible();expect(await raw(page)).toBe(saved);expect((await world(page)).company!.status).toBe("waiting");
 await page.getByLabel("Milo's company",{exact:true}).getByRole("button",{name:"Milo, follow me",exact:true}).click();await finishAction(page);await tap(page,80,85);await expect(person(page,"milo")).not.toHaveAttribute("data-walking","true");await expect(person(page,"player")).not.toHaveAttribute("data-walking","true");
 const end=await world(page);expect(floorDistance(roomLayout(end).pointFor("milo"),roomLayout(end).pointFor("player"))).toBeLessThanOrEqual(12.1);expect(end.turn).toBe(turn+2);
 await page.getByLabel("The room as it is now").screenshot({path:info.outputPath("following.png")});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("company-main-preserved");
});

test("reduced motion and AI-issued follow/wait preserve the same visible state without extra approvals",async({page},info)=>{
 await page.emulateMedia({reducedMotion:"reduce"});await setup(page,[companyProposal("follow"),companyProposal("stay")]);
 await compose(page,"Milo, stay close and follow me.");await finishAction(page);const before=await world(page);
 await tap(page,12,84);await expect(person(page,"milo")).not.toHaveAttribute("data-walking","true");expect((await world(page)).turn).toBe(before.turn);
 await compose(page,"Milo, wait here until I call you.");await finishAction(page);expect((await world(page)).company!.status).toBe("waiting");await expect(page.getByRole("button",{name:/Try it ·/})).toHaveCount(0);
 await page.screenshot({path:info.outputPath("waiting.png"),fullPage:true});
});

test("real AI uses persistent follow and wait orders in isolated practice",async({page},info)=>{
 test.skip(process.env.LIVING_DUNGEON_LIVE_AI!=="1"||info.project.name!=="small-iphone-webkit","Authorized opt-in live AI.");test.setTimeout(120_000);await setup(page,null);
 for(const [words,name] of [["Milo, follow me and stay close as I walk around the room.","follow"],["Milo, wait right here until I ask you to follow again.","stay"]]){
  const response=page.waitForResponse(r=>r.url().endsWith("/api/living-dungeon/journey")&&r.request().method()==="POST");await compose(page,words);const reply=await(await response).json();await writeFile(info.outputPath(name+".json"),JSON.stringify(reply,null,2));expect(reply.source).toBe("ai");expect(reply.proposal.status).toBe("ready");expect(reply.proposal.effects.some((e:{kind:string;name:string})=>e.kind==="help"&&e.name===name)).toBe(true);await finishAction(page);
  if(name==="follow"){await tap(page,12,85);await expect(person(page,"milo")).not.toHaveAttribute("data-walking","true");expect((await world(page)).company!.status).toBe("following");}
 }
 expect((await world(page)).company!.status).toBe("waiting");expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("company-main-preserved");await page.screenshot({path:info.outputPath("live-company.png"),fullPage:true});
});
