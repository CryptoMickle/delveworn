import {test,expect,type Page} from "@playwright/test";
import {SAVE_KEY,GUIDE_SAVE_KEY,restoreSave,type Save,type Proposal} from "../../app/living-dungeon/journey/engine";
import {fixture,proposal,effect} from "../fixtures/journey";
import {compose} from "./journey-navigation";
const scene=(p:Page)=>p.getByLabel("The room as it is now");
const figure=(p:Page,id:string)=>scene(p).locator(`[data-person-id="${id}"]`);
async function seed(page:Page,save:Save,plan:Proposal) {
  await page.addInitScript(({save,key,main})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
    localStorage.setItem(main,"untouched-expedition");
    crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;
  },{save,key:GUIDE_SAVE_KEY,main:SAVE_KEY});
  await page.route("**/api/living-dungeon/journey",route=>{
    const b=route.request().postDataJSON(),w=restoreSave(b.save)!;
    return route.fulfill({json:{source:"ai",proposal:plan,revision:w.turn,runId:w.runId,requestId:b.requestId}});
  });
  await page.goto("/living-dungeon/learn",{waitUntil:"networkidle"});
}
async function position(page:Page,id:string) {return figure(page,id).evaluate(el=>{const s=getComputedStyle(el),r=el.parentElement!.getBoundingClientRect();return {left:parseFloat(s.left)/r.width*100,top:parseFloat(s.top)/r.height*100};});}
async function gap(page:Page,a:string,b:string) {const x=await position(page,a),y=await position(page,b);return Math.hypot(x.left-y.left,(x.top-y.top)*.667);}
async function beat(page:Page,kind:string,target?:string) {
  const controls=page.getByLabel("Room playback");
  if(await controls.getByRole("button",{name:"Pause",exact:true}).count())await controls.getByRole("button",{name:"Pause",exact:true}).click();
  for(let i=0;i<35;i++){
    const action=scene(page).locator(`[data-room-event="${kind}"]`);
    if(await action.count() && (!target || await figure(page,target).getAttribute("data-reaction")===kind))return;
    await controls.getByRole("button",{name:"Next",exact:true}).click();
  }
  throw new Error(`Missing ${kind}/${target}`);
}
const kevinSave=()=>{const save=fixture(1);save.entries.pop();return save;};

test("conversation walks around the bench first, pauses mid-walk, and faces the other speaker",async({page},info)=>{
  const p=proposal([effect({target:"player",text:"Hello Kevin."}),effect({target:"kevin",text:"What do you need?"})]);
  await seed(page,kevinSave(),p);const start=await position(page,"player");
  await compose(page,"Speak with Kevin.");expect(await position(page,"player")).toEqual(start);
  await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  await expect(figure(page,"player")).toHaveAttribute("data-walking","true");
  await expect(scene(page).locator('[data-room-event="speech"]')).toHaveCount(0);
  await page.waitForTimeout(220);expect(await position(page,"player")).not.toEqual(start);
  await page.getByLabel("Room playback").getByRole("button",{name:"Pause",exact:true}).click();
  // Web Animations commits a pending pause on the next frame.
  await figure(page,"player").evaluate(el=>Promise.all(el.getAnimations().map(a=>a.ready)));
  const stopped=await position(page,"player");await page.waitForTimeout(200);expect(await position(page,"player")).toEqual(stopped);
  await beat(page,"speech");expect(await gap(page,"player","kevin")).toBeLessThanOrEqual(23.2);
  await page.screenshot({path:info.outputPath("kevin-conversation.png")});
  expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe("untouched-expedition");
});
test("a gift reaches the satchel only after a closer handover, and positions survive reload",async({page},info)=>{
  const p=proposal([effect({target:"kevin",text:"Here is my spare hammer."}),effect({kind:"move",target:"hammer",place:"player"})]);
  await seed(page,kevinSave(),p);await compose(page,"Ask Kevin for his hammer.");await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  await beat(page,"speech");const talking=await gap(page,"player","kevin");
  await beat(page,"transfer");const handing=await gap(page,"player","kevin");expect(handing).toBeLessThanOrEqual(14.2);expect(handing).toBeLessThan(talking);
  await expect(scene(page).getByLabel("Room action")).toContainText("satchel");
  await page.screenshot({path:info.outputPath("kevin-handover.png")});
  await page.getByLabel("Room playback").getByRole("button",{name:"Done",exact:true}).click();
  const before=await position(page,"player"),saved=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
  expect(JSON.parse(saved!).version).toBe(3);await page.reload();await expect(figure(page,"player")).toBeVisible();expect(await position(page,"player")).toEqual(before);
  expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe(saved);
});
test("holding the Witness's hand brings them together before the reply",async({page},info)=>{
  const p=proposal([effect({target:"player",text:"May I hold your hand?"}),effect({target:"witness",text:"You may."})],{understanding:"Hold the Witness's hand."});
  await seed(page,fixture(2),p);await compose(page,"Hold the Witness's hand.");await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  await beat(page,"speech");expect(await gap(page,"player","witness")).toBeLessThanOrEqual(14.2);
  await page.screenshot({path:info.outputPath("witness-contact.png")});
});
test("the guard really walks towards a sound instead of teleporting; replay spends no turn",async({page},info)=>{
  const save:Save={version:1,runId:"staging-browser-sound",entries:[]},p=proposal([effect({kind:"sound",target:"bell"})],{risk:"uncertain"});
  await seed(page,save,p);const initial=await position(page,"gary");
  await compose(page,"Ring the bell to draw Gary over.");await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  await beat(page,"approach","gary");await page.getByLabel("Room playback").getByRole("button",{name:"Play",exact:true}).click();
  await expect(figure(page,"gary")).toHaveAttribute("data-walking","true");await page.waitForTimeout(240);expect(await position(page,"gary")).not.toEqual(initial);
  await page.screenshot({path:info.outputPath("gary-investigates.png")});
  await page.getByLabel("Room playback").getByRole("button",{name:"Done",exact:true}).click();
  const saved=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY),end=await position(page,"gary");expect(end).not.toEqual(initial);
  await page.getByRole("button",{name:"Replay room action",exact:true}).click();await beat(page,"sound");
  expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe(saved);
});
test("reduced motion and skipping preserve the same end positions without walking animation",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await seed(page,kevinSave(),proposal([effect({target:"kevin",text:"Come and tell me."})]));
  await compose(page,"Speak with Kevin.");await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  await expect(scene(page).locator('[data-room-event="speech"]')).toBeVisible();await expect(figure(page,"player")).not.toHaveAttribute("data-walking","true");
  const before=await position(page,"player"),save=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
  await page.getByLabel("Room playback").getByRole("button",{name:"Done",exact:true}).click();expect(await position(page,"player")).toEqual(before);
  expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe(save);
});

test("a floor tap redirects an automatic approach from the visible position without another action",async({page})=>{
  const save=kevinSave(),startTurn=restoreSave(save)!.turn;
  await seed(page,save,proposal([effect({target:"kevin",text:"What do you need?"})]));
  await compose(page,"Speak with Kevin.");await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  await expect(figure(page,"player")).toHaveAttribute("data-walking","true");
  const visible=await figure(page,"player").evaluate(el=>{
    const a=el.getAnimations()[0];a.pause();a.currentTime=Number(a.effect!.getTiming().duration)*.3;
    const s=getComputedStyle(el),r=el.parentElement!.getBoundingClientRect();return {left:parseFloat(s.left)/r.width*100,top:parseFloat(s.top)/r.height*100};
  });
  const floor=page.getByRole("group",{name:/^Room floor\./}),box=(await floor.boundingBox())!;
  await page.mouse.click(box.x+box.width*.12,box.y+box.height*.82);
  const first=await figure(page,"player").evaluate(el=>(el.getAnimations()[0].effect as KeyframeEffect).getKeyframes()[0]);
  expect(parseFloat(String(first.left))).toBeCloseTo(visible.left,1);expect(parseFloat(String(first.top))).toBeCloseTo(visible.top,1);
  await expect(figure(page,"player")).not.toHaveAttribute("data-walking","true");
  const raw=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY),world=restoreSave(JSON.parse(raw!))!;
  expect(world.turn).toBe(startTurn+1);expect(world.actors!.player.left).toBeCloseTo(12,0);expect(world.actors!.player.top).toBeCloseTo(82,0);
  await expect(scene(page).getByLabel("Room action")).toHaveCount(0);
  await page.reload();await expect(figure(page,"player")).toBeVisible();expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe(raw);
});
