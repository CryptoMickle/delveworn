import { test, expect, type Page } from "@playwright/test";
import { GUIDE_SAVE_KEY, SAVE_KEY, restoreSave } from "../../app/living-dungeon/journey/engine";
import { fixture, wait, proposal, effect } from "../fixtures/journey";
import { compose, closePanel, onPhone } from "./journey-navigation";
const floor = (page: Page) => page.getByRole("group", { name: /^Room floor\./ });
async function walk(page: Page, left: number, top: number) {
  await floor(page).scrollIntoViewIfNeeded();
  const box = (await floor(page).boundingBox())!;
  await page.mouse.click(box.x + box.width*left/100, box.y + box.height*top/100);
  await expect(page.getByRole("button", {name:"Inspect You",exact:true})).not.toHaveAttribute("data-walking", "true");
}
const saved = (page: Page, key = GUIDE_SAVE_KEY) => page.evaluate(key => localStorage.getItem(key), key);

test("floor taps move to exact positions, keep actors fixed and survive reload without spending turns", async ({page}, info) => {
  await page.goto("/living-dungeon/learn"); await expect(floor(page)).toBeVisible();
  const gary = page.getByRole("button",{name:"Inspect Gary",exact:true}), before = await gary.getAttribute("style");
  await walk(page, 74, 85);
  const raw = await saved(page), state = restoreSave(JSON.parse(raw!))!;
  expect(state.turn).toBe(0); expect(state.navigation!.point.left).toBeCloseTo(74,0);
  expect(state.navigation!.point.top).toBeCloseTo(85,0); expect(state.things.find(t=>t.id==="player")!.place).toBe("gate");
  expect(await gary.getAttribute("style")).toBe(before); expect(await saved(page,SAVE_KEY)).toBeNull();
  await page.screenshot({path:info.outputPath("walked-to-right.png"),fullPage:true});
  await page.reload(); await expect(floor(page)).toBeVisible(); expect(await saved(page)).toBe(raw);
  await expect(page.getByRole("button",{name:"Inspect You",exact:true})).toHaveCSS("left", /px$/);
  await walk(page,20,61); const again=restoreSave(JSON.parse((await saved(page))!))!;
  expect(again.turn).toBe(0); expect(JSON.parse((await saved(page))!).entries).toHaveLength(1);
  await walk(page,78,37); await page.getByLabel("The room as it is now").screenshot({path:info.outputPath("behind-workbench.png")});
  expect(restoreSave(JSON.parse((await saved(page))!))!.navigation!.point.top).toBeCloseTo(37,0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test("objects inspect, blocked floor and drags do not move, and keyboard walking respects reduced motion",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"}); await page.goto("/living-dungeon/learn"); await expect(floor(page)).toBeVisible();
  await page.getByRole("button",{name:"Inspect Gary",exact:true}).click(); await expect(page.getByRole("heading",{name:"Gary",level:3,exact:true})).toBeVisible();await closePanel(page);expect(await saved(page)).toBeNull();
  await walk(page,44,48);expect(await saved(page)).toBeNull();
  const box=(await floor(page).boundingBox())!;
  await page.mouse.move(box.x+box.width*.73,box.y+box.height*.8);await page.mouse.down();await page.mouse.move(box.x+box.width*.85,box.y+box.height*.8);await page.mouse.up();expect(await saved(page)).toBeNull();
  await floor(page).focus();await page.keyboard.press("ArrowLeft");
  const world=restoreSave(JSON.parse((await saved(page))!))!;expect(world.turn).toBe(0);expect(world.navigation!.point.left).toBe(14);
  await expect(page.getByRole("button",{name:"Inspect You",exact:true})).not.toHaveAttribute("data-walking","true");
});

test("walking cancels an old AI response while keeping the draft, and the next request includes the new position",async({page})=>{
  let release!:()=>void, calls=0;
  await page.route("**/api/living-dungeon/journey",async route=>{
    const body=route.request().postDataJSON();calls++;
    if(calls===1)await new Promise<void>(r=>release=r);
    const world=restoreSave(body.save)!;
    if(calls===2)expect(world.navigation!.point.left).toBeCloseTo(74,0);
    await route.fulfill({json:{source:"ai",proposal:wait,message:"",revision:world.turn,runId:world.runId,requestId:body.requestId}}).catch(()=>{});
  });
  await page.goto("/living-dungeon");await compose(page,"Watch Gary for a moment.");await expect(page.getByText("Tilly is considering your idea…")).toBeVisible();await closePanel(page);
  await walk(page,74,85);release();
  await expect(page.getByRole("button",{name:"Try it · 1 turn",exact:true})).toHaveCount(0);
  expect(restoreSave(JSON.parse((await saved(page,SAVE_KEY))!))!.turn).toBe(0);
  if(onPhone(page))await page.getByRole("button",{name:"🎙 Tell Tilly"}).click();
  await expect(page.getByLabel("Describe your action and what you hope it will do.")).toHaveValue("Watch Gary for a moment.");
  await page.getByRole("button",{name:"Consider my idea",exact:true}).click();await expect(page.getByRole("button",{name:"Try it · 1 turn",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  expect(restoreSave(JSON.parse((await saved(page,SAVE_KEY))!))!.turn).toBe(1);
});

test("walking does not consume a pending report or travel through the gate",async({page})=>{
  const seed=fixture(2);
  seed.entries.push({proposal:proposal([effect({kind:"craft",materials:["archive-boards","canvas"],name:"Archive screen",traits:["wooden","cloth","portable","barrier"],place:"player",text:"A canvas-covered wooden screen."})]),roll:0});
  expect(restoreSave(seed)!.reports.filter(r=>r.status==="pending")).toHaveLength(1);
  await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:GUIDE_SAVE_KEY,value:JSON.stringify(seed)});
  await page.goto("/living-dungeon/learn");await expect(floor(page)).toBeVisible();
  const before=restoreSave(seed)!;await walk(page,74,85);
  const after=restoreSave(JSON.parse((await saved(page))!))!;
  expect(after.turn).toBe(before.turn);expect(after.reports).toEqual(before.reports);expect(after.room).toBe(2);
});
