import {test,expect} from "@playwright/test";
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave} from "../../app/living-dungeon/journey/engine";
import {roomLayout} from "../../app/living-dungeon/journey/scene-layout";
import {operatorSave,garyOpensGate} from "../fixtures/npc-operation";
import {compose,closePanel,finishAction} from "./journey-navigation";
test("Gary opens and closes the gate himself while the player stays in place",async({page},info)=>{
 test.setTimeout(150_000);const save=operatorSave(),before=restoreSave(save)!;let calls=0;
 await page.addInitScript(({key,raw,main})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,raw);
  if(!localStorage.getItem(main))localStorage.setItem(main,"another-expedition-kept");
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
 },{key:GUIDE_SAVE_KEY,raw:JSON.stringify(save),main:SAVE_KEY});
 await page.route("**/api/living-dungeon/journey",async route=>{
  const body=route.request().postDataJSON(),w=restoreSave(body.save)!;calls++;
  const p=calls===1?garyOpensGate:{...garyOpensGate,understanding:"Ask Gary to close the gate.",effects:garyOpensGate.effects.map(e=>e.kind==="operate"?{...e,enabled:false}:{...e,text:"I've closed the gate."})};
  await route.fulfill({json:{source:"ai",proposal:p,message:"",revision:w.turn,runId:w.runId,requestId:body.requestId}});
 });
 await page.goto("/living-dungeon/learn");
 const room=page.getByRole("group",{name:/^Room floor/}),controls=page.getByLabel("Room playback");
 await expect(room).toContainText("CLOSED");
 await compose(page,"Ask Gary to open the exit gate.");
 await expect(controls).toBeVisible();await controls.getByRole("button",{name:"Pause",exact:true}).click();await closePanel(page);
 await expect(room).toContainText("Gary moves within reach.");await expect(room).toContainText("CLOSED");
 const read=async()=>restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY))!))!;
 await room.screenshot({path:info.outputPath("gary-approaches-closed-gate.png")});
 await controls.getByRole("button",{name:"Next",exact:true}).click();
 await expect(room).toContainText("Gary opened the gate");await expect(room).toContainText("OPEN");
 await controls.getByRole("button",{name:"Next",exact:true}).click();
 await expect(room).toContainText("I've opened the gate.");
 await room.evaluate(async node=>{
  const images=Array.from(node.querySelectorAll<SVGImageElement>("image"),i=>i.href.baseVal);
  await Promise.all([...new Set(images)].map(async src=>{const image=new Image();image.src=src;await image.decode();}));
 });
 await room.screenshot({path:info.outputPath("gary-speaks-after-opening.png")});await finishAction(page);
 const after=await read();expect(roomLayout(after).pointFor("player")).toEqual(roomLayout(before).pointFor("player"));
 expect(roomLayout(after).pointFor("gary")).not.toEqual(roomLayout(before).pointFor("gary"));expect(after.turn).toBe(before.turn+1);
 await page.reload();await expect(room).toContainText("OPEN");expect(await read()).toEqual(after);
 await compose(page,"Ask Gary to close the gate.");await finishAction(page);await closePanel(page);
 await expect(room).toContainText("CLOSED");const closed=await read();
 expect(roomLayout(closed).pointFor("player")).toEqual(roomLayout(before).pointFor("player"));expect(closed.turn).toBe(before.turn+2);
 await page.reload();await expect(room).toContainText("CLOSED");expect(await read()).toEqual(closed);
 expect(calls).toBe(2);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("another-expedition-kept");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
