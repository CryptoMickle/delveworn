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
  if(onPhone(page))await page.getByRole("button",{name:"Write to Tilly"}).click();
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

test("a new floor tap and keyboard input redirect a walk from the visible position without jumping",async({page})=>{
  await page.goto("/living-dungeon/learn");await expect(floor(page)).toBeVisible();await floor(page).scrollIntoViewIfNeeded();
  const player=page.getByRole("button",{name:"Inspect You",exact:true});
  const tap=async(left:number,top:number)=>{const box=(await floor(page).boundingBox())!;if(onPhone(page))await page.touchscreen.tap(box.x+box.width*left/100,box.y+box.height*top/100);else await page.mouse.click(box.x+box.width*left/100,box.y+box.height*top/100);};
  const pause=()=>player.evaluate(el=>{const motion=el.getAnimations()[0];motion.pause();motion.currentTime=Number(motion.effect!.getTiming().duration)*.35;const rect=el.parentElement!.getBoundingClientRect(),css=getComputedStyle(el);return {left:parseFloat(css.left)/rect.width*100,top:parseFloat(css.top)/rect.height*100,width:parseFloat(css.width)/rect.width*100};});
  await tap(80,85);await expect(player).toHaveAttribute("data-walking","true");const underSprite=await pause();
  // The moving sprite must not swallow floor taps and open its inspector.
  await tap(underSprite.left,underSprite.top-10);
  expect(restoreSave(JSON.parse((await saved(page))!))!.navigation!.point.top).toBeCloseTo(underSprite.top-10,0);
  const visible=await pause();
  await tap(12,85);await expect(player.locator("[data-avatar-facing]")).toHaveAttribute("data-avatar-facing","left");
  const first=await player.evaluate(el=>(el.getAnimations()[0].effect as KeyframeEffect).getKeyframes()[0]);
  expect(parseFloat(String(first.left))).toBeCloseTo(visible.left,1);expect(parseFloat(String(first.top))).toBeCloseTo(visible.top,1);expect(parseFloat(String(first.width))).toBeCloseTo(visible.width,1);
  expect(restoreSave(JSON.parse((await saved(page))!))!.navigation!.point.left).toBeCloseTo(12,0);
  const moving=await pause(),beforeInvalid=await saved(page);await tap(50,8);expect(await saved(page)).toBe(beforeInvalid);await expect(player).toHaveAttribute("data-walking","true");
  await floor(page).focus();await page.keyboard.press("ArrowRight");
  const latest=JSON.parse((await saved(page))!);expect(latest.entries).toHaveLength(1);
  const world=restoreSave(latest)!;expect(world.navigation!.point.left).toBeCloseTo(moving.left+6,1);expect(world.navigation!.point.top).toBeCloseTo(moving.top,1);expect(world.turn).toBe(0);
  await expect(player).not.toHaveAttribute("data-walking","true");await page.reload();
  await expect(floor(page)).toBeVisible();expect(await saved(page)).toBe(JSON.stringify(latest));
});

test("visible floor near the back, sides and front can be reached and reloaded",async({page},info)=>{
  await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/living-dungeon/learn");await expect(floor(page)).toBeVisible();
  for(const [left,top] of [[50,22],[7,60],[93,75],[50,88]]){
    await walk(page,left,top);const world=restoreSave(JSON.parse((await saved(page))!))!;
    expect(world.navigation!.point.left).toBeCloseTo(left,0);expect(world.navigation!.point.top).toBeCloseTo(top,0);expect(world.turn).toBe(0);
    if(top===22)await page.getByLabel("The room as it is now").screenshot({path:info.outputPath("back-wall-floor.png")});
  }
  await page.reload();await expect(floor(page)).toBeVisible();expect(restoreSave(JSON.parse((await saved(page))!))!.navigation!.point.top).toBeCloseTo(88,0);
});
