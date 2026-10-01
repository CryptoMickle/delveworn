import {test,expect} from "@playwright/test";
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave} from "../../app/living-dungeon/journey/engine";
import {chosenRepairSave,fitRepair} from "../fixtures/chosen-repair";
import {effect as e,proposal as p} from "../fixtures/journey";
import {compose,finishAction,openPanel,closePanel} from "./journey-navigation";

test("repair shows the fitted part and kept tool, then removes and reuses the same boards",async({page},info)=>{
  test.setTimeout(120_000);
  const save=chosenRepairSave(),before=restoreSave(save)!;
  const lever=before.things.find(t=>t.name==="Crooked lever")!;
  const repair=fitRepair("stores-door","stores-boards",lever.id);
  const actions=[repair,p([e({kind:"detach",target:"stores-boards"})]),repair];let calls=0;
  await page.addInitScript(({key,main,raw})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,raw);
    if(!localStorage.getItem(main))localStorage.setItem(main,"protected-production-journey");
    crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
  },{key:GUIDE_SAVE_KEY,main:SAVE_KEY,raw:JSON.stringify(save)});
  await page.route("**/api/living-dungeon/journey",route=>{
    const body=route.request().postDataJSON(),world=restoreSave(body.save)!;
    return route.fulfill({json:{source:"ai",proposal:actions[calls++],message:"",runId:world.runId,revision:world.turn,requestId:body.requestId}});
  });
  const raw=()=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  await page.goto("/living-dungeon/learn");
  const room=page.getByRole("group",{name:/^Room floor/});await expect(room).toBeVisible();
  await compose(page,"Repair the loading ramp using the spare boards and my Crooked lever. Keep the lever.");
  await finishAction(page);await closePanel(page);
  let after=restoreSave(JSON.parse((await raw())!))!;
  expect(after.turn).toBe(before.turn+1);
  expect(after.attachments).toContainEqual({material:"stores-boards",target:"stores-door",mode:"brace"});
  expect(after.things.find(t=>t.id===lever.id)!.place).toBe("player");
  expect(after.things.find(t=>t.id==="hammer")!.place).toBe("player");
  await room.evaluate(async room=>{
    const background=getComputedStyle(room).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    const sources=[background,...Array.from(room.querySelectorAll<SVGImageElement>("image"),i=>i.href.baseVal)].filter((s):s is string=>!!s);
    await Promise.all([...new Set(sources)].map(async src=>{const i=new Image();i.src=src;await i.decode();}));
  });
  await room.screenshot({path:info.outputPath("repaired-ramp.png")});
  await openPanel(page,"journal");
  const memory=page.getByRole("region",{name:"Journey memories"});await memory.getByText("Important events",{exact:true}).click();
  const important=memory.locator("details").filter({has:page.locator("summary",{hasText:"Important events"})});
  const text="You repaired the loading ramp with Spare ramp boards, using Crooked lever. The part stays fitted; you keep the tool.";
  await expect(important).toContainText(text);await important.getByText(text).scrollIntoViewIfNeeded({timeout:10_000});
  await page.screenshot({path:info.outputPath("chosen-repair-memory.png")});
  const saved=await raw();await page.reload();await expect(room).toBeVisible();expect(await raw()).toBe(saved);
  await compose(page,"Remove the boards from the ramp and keep them.");await finishAction(page);await closePanel(page);
  after=restoreSave(JSON.parse((await raw())!))!;
  expect(after.things.find(t=>t.id==="stores-door")!.tags).toContain("broken");
  expect(after.things.find(t=>t.id==="stores-boards")!.place).toBe("player");
  await compose(page,"Fit the same boards back using the Crooked lever again.");await finishAction(page);await closePanel(page);
  after=restoreSave(JSON.parse((await raw())!))!;
  expect(after.things.find(t=>t.id==="stores-door")!.tags).not.toContain("broken");
  expect(after.things.filter(t=>t.id==="stores-boards")).toHaveLength(1);
  expect(after.things.find(t=>t.id===lever.id)!.place).toBe("player");expect(calls).toBe(3);
  const reused=await raw();await page.reload();await expect(room).toBeVisible();expect(await raw()).toBe(reused);
  expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("protected-production-journey");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
