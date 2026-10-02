import { test, expect } from "@playwright/test";
import { GUIDE_SAVE_KEY, SAVE_KEY, restoreSave, validProposal } from "../../app/living-dungeon/journey/engine";
import { combatProposal, vitality } from "../../app/living-dungeon/journey/combat";
import { rearmSave } from "../fixtures/rearm";
import live from "../fixtures/rearm-live.json";
import { compose, closePanel, finishAction } from "./journey-navigation";

test("Gary can be rearmed through Tilly, visibly approached and remembered after reload",async({page},info)=>{
  test.setTimeout(120_000);
  const save=rearmSave(),before=restoreSave(save)!;let calls=0;
  if(!validProposal(live.proposal))throw Error("Invalid recorded AI proposal");
  await page.addInitScript(({key,raw,main})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,raw);
    if(!localStorage.getItem(main))localStorage.setItem(main,"separate-expedition-kept");
    crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;
  },{key:GUIDE_SAVE_KEY,raw:JSON.stringify(save),main:SAVE_KEY});
  await page.route("**/api/living-dungeon/journey",async route=>{
    calls++;const body=route.request().postDataJSON(),w=restoreSave(body.save)!;
    await route.fulfill({json:{source:"ai",proposal:calls===1?live.proposal:combatProposal("disarm","gary"),message:"",runId:w.runId,revision:w.turn,requestId:body.requestId}});
  });
  await page.goto("/living-dungeon/learn");
  const room=page.getByRole("group",{name:/^Room floor/});
  await expect(room).toContainText("Disarmed");
  await compose(page,"rearm gary");
  const playback=page.getByLabel("Room playback");
  await expect(playback).toBeVisible();await playback.getByRole("button",{name:"Pause",exact:true}).click();
  await closePanel(page);
  await expect(room.locator('[data-room-event="approach"]')).toBeVisible();
  await expect(room).toContainText("Disarmed");
  await playback.getByRole("button",{name:"Next",exact:true}).click();
  await expect(room).toContainText("Rearmed · weapon ready");
  await room.evaluate(async node=>{
    const sources=Array.from(node.querySelectorAll<SVGImageElement>("image"),i=>i.href.baseVal);
    await Promise.all([...new Set(sources)].map(async src=>{const image=new Image();image.src=src;await image.decode();}));
  });
  await room.screenshot({path:info.outputPath("gary-rearmed.png")});
  await finishAction(page);
  const read=async()=>restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY))!))!;
  const after=await read();
  expect(after.combat!.disarmed).not.toContain("gary");expect(after.turn).toBe(before.turn+1);
  expect(after.combat!.health).toEqual(before.combat!.health);
  expect(after.things.find(t=>t.id==="gary")!.tags).toContain("friendly");
  await page.reload();await expect(room).not.toContainText("Disarmed");expect(await read()).toEqual(after);
  await compose(page,"Disarm Gary again.");await finishAction(page);await closePanel(page);
  await expect(room).toContainText("Disarmed");
  expect(vitality(await read(),"player").health).toBe(vitality(after,"player").health-1);
  expect(calls).toBe(2);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("separate-expedition-kept");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
