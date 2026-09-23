import { test, expect, type Page } from "@playwright/test";
import { GUIDE_SAVE_KEY, SAVE_KEY, restoreSave } from "../../app/living-dungeon/journey/engine";
import { combatProposal } from "../../app/living-dungeon/journey/combat";
import { proposal, effect, loan, rescue } from "../fixtures/journey";
import { compose, onPhone, closePanel } from "./journey-navigation";
const scene = (page: Page) => page.getByLabel("The room as it is now");
async function nextUntil(page: Page, kind: string) {
  const controls = page.getByLabel("Room playback");
  if (await controls.getByRole("button", { name: "Pause", exact: true }).count()) await controls.getByRole("button", { name: "Pause", exact: true }).click();
  for (let i = 0; i < 20; i++) {
    if (await scene(page).locator(`[data-room-event="${kind}"]`).count()) return;
    await controls.getByRole("button", { name: "Next", exact: true }).click();
  }
  throw new Error(`No ${kind} in the confirmed turn`);
}
test("confirmed conversation, rescue and construction play in the room and replay cannot act twice", async ({ page }, info) => {
  await page.addInitScript(({main}) => {
    localStorage.setItem(main, "untouched-expedition");
    crypto.getRandomValues = ((a: Uint32Array) => { a.fill(0); return a; }) as typeof crypto.getRandomValues;
  }, {main: SAVE_KEY});
  const plans = [loan, rescue, proposal([effect({kind:"craft",materials:["planks","cloth"],name:"Cloaked screen",text:"Wood covered by cloth.",traits:["wooden","cloth","portable","barrier"],place:"entry"})])];
  await page.route("**/api/living-dungeon/journey", route => {
    const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    return route.fulfill({json:{source:"ai",proposal:plans.shift(),revision:world.turn,runId:world.runId,requestId:body.requestId}});
  });
  await page.goto("/living-dungeon/learn", {waitUntil:"networkidle"});
  await expect(scene(page).getByRole("img",{name:"Closed wooden gate"})).toBeVisible();
  await expect(scene(page).getByRole("button",{name:"Inspect Milo Wrongturn",exact:true}).locator('[data-condition-art~="bound"]')).toBeVisible();
  await compose(page,"Ask Gary to lend his key.");
  await expect(scene(page).getByLabel("Room action")).toHaveCount(0);
  await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  if (onPhone(page)) await expect(page.getByRole("dialog")).not.toBeVisible();
  await nextUntil(page,"speech");
  await expect(scene(page).locator("[data-light]")).toBeInViewport({ratio:1});
  await expect(scene(page).getByLabel("Room action")).toContainText("Return my key");
  await page.screenshot({path:info.outputPath("gary-speaks-in-room.png")});
  await nextUntil(page,"transfer");
  await expect(scene(page).getByLabel("Room action")).toContainText("Iron key");
  await page.getByLabel("Room playback").getByRole("button",{name:"Done",exact:true}).click();
  const saved = await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  await page.getByRole("button",{name:"Replay room action",exact:true}).click();
  expect(await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)).toBe(saved);
  await compose(page,"Free Milo and open the gate."); await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  await expect(scene(page).getByRole("img",{name:"Closed wooden gate"})).toBeVisible();
  await nextUntil(page,"free");
  await expect(scene(page).getByRole("button",{name:"Inspect Milo Wrongturn",exact:true}).locator('[data-condition-art~="bound"]')).toHaveCount(0);
  await page.screenshot({path:info.outputPath("milo-freed.png")});
  await nextUntil(page,"open");
  await expect(scene(page).getByRole("img",{name:"Closed wooden gate"})).toHaveCount(0);
  await compose(page,"Build and place a cloaked screen at the entrance."); await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  await nextUntil(page,"craft");
  await page.getByLabel("Room playback").getByRole("button",{name:"Done",exact:true}).click();
  await expect(scene(page).getByRole("button",{name:"Inspect Cloaked screen",exact:true}).locator('[data-prop-shape="screen"]')).toBeVisible();
  await expect(scene(page).getByRole("button",{name:"Inspect Old cloak",exact:true})).toHaveCount(0);
  await page.screenshot({path:info.outputPath("built-screen.png")});
  expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("untouched-expedition");
  await page.reload(); await expect(scene(page).getByLabel("Room action")).toHaveCount(0);
  await expect(scene(page).getByRole("button",{name:"Inspect Cloaked screen",exact:true})).toBeVisible();
});
test("a missed attack shows the counterattack and persistent health without fake success", async ({ page }, info) => {
  await page.addInitScript(()=>{crypto.getRandomValues=((a:Uint32Array)=>{a.fill(4294967295);return a;}) as typeof crypto.getRandomValues;});
  await page.route("**/api/living-dungeon/journey",route=>{
    const b=route.request().postDataJSON(),w=restoreSave(b.save)!;
    return route.fulfill({json:{source:"ai",proposal:combatProposal("strike","gary"),runId:w.runId,revision:w.turn,requestId:b.requestId}});
  });
  await page.goto("/living-dungeon/learn");await compose(page,"Strike Gary.");await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  await closePanel(page);await nextUntil(page,"miss");await expect(scene(page).getByLabel("Room action")).toContainText("failed");
  await nextUntil(page,"damage");await expect(scene(page).getByLabel("Room action")).toContainText("−3 health");
  await expect(scene(page).getByRole("img",{name:"You: 21/24 health",exact:true})).toBeVisible();
  await expect(scene(page).getByRole("img",{name:/^Gary: .* health/})).toHaveCount(0);
  await page.screenshot({path:info.outputPath("counterattack.png")});
});

test("long spoken lines fit within a narrow room and reduced motion keeps real consequences", async ({page}) => {
  await page.setViewportSize({width:320,height:568}); await page.emulateMedia({reducedMotion:"reduce"});
  const words = "I will try to get Milo safely through the gate. We can talk to Gary about the key, then return it before leaving. I can use the things on the table if we need another way. We should keep our promises and check the room before our attempt.";
  await page.route("**/api/living-dungeon/journey", route => {
    const b=route.request().postDataJSON(),w=restoreSave(b.save)!;
    return route.fulfill({json:{source:"ai",proposal:proposal([effect({target:"player",text:words})]),runId:w.runId,revision:w.turn,requestId:b.requestId}});
  });
  await page.goto("/living-dungeon/learn"); await compose(page,"Explain my idea."); await page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  await nextUntil(page,"speech");
  const speech=scene(page).getByLabel("Room action").locator("q"); await expect(speech).toHaveText(words);
  const room=(await scene(page).locator("[data-light]").boundingBox())!,text=(await speech.boundingBox())!;
  expect(text.x).toBeGreaterThanOrEqual(room.x);expect(text.x+text.width).toBeLessThanOrEqual(room.x+room.width);
  expect(text.y).toBeGreaterThanOrEqual(room.y);expect(text.y+text.height).toBeLessThanOrEqual(room.y+room.height);
  await expect(scene(page).locator("[data-light]")).toBeInViewport({ratio:1});
});
