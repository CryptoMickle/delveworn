import { actionStarted } from "./journey-navigation";
import { test, expect, type Locator, type Page } from "@playwright/test";
import { GUIDE_SAVE_KEY, SAVE_KEY, newSave, restoreSave, type Save } from "../../app/living-dungeon/journey/engine";
import { characterName } from "../../app/living-dungeon/character-identity";
import { combatProposal } from "../../app/living-dungeon/journey/combat";
import { fixture, loan, rescue } from "../fixtures/journey";
import { closePanel, compose } from "./journey-navigation";

const room = (page: Page) => page.getByLabel("The room as it is now");
const actor = (page: Page, name: string) => room(page).getByRole("button", {name:`Inspect ${name}`, exact:true});
const motion = (figure: Locator) => figure.locator("[data-character-motion]");
const body = (figure: Locator) => motion(figure).locator(":scope > span:last-child");
async function seed(page: Page, save: Save) {
  await page.addInitScript(({practice, main, value}) => {
    if (!localStorage.getItem(practice)) localStorage.setItem(practice, value);
    localStorage.setItem(main, "leave-this-expedition-alone");
  }, {practice:GUIDE_SAVE_KEY, main:SAVE_KEY, value:JSON.stringify(save)});
  await page.goto("/living-dungeon/learn");
  await expect(room(page)).toBeVisible();
}
async function pose(figure: Locator, time: number) {
  return body(figure).evaluate((el, time) => {
    const animation = el.getAnimations()[0];
    if (!animation) throw new Error("The character is still a static painting");
    animation.pause(); animation.currentTime = time;
    return getComputedStyle(el).transform;
  }, time);
}
for (const [index, id] of ["gary", "kevin", "witness", "echo"].entries()) {
  test(`room ${index+1}: figures act without moving targets, spending turns or changing saves`, async ({page}, info) => {
    const save = index ? fixture(index) : newSave(), serialized = JSON.stringify(save);
    await seed(page, save);
    const name = characterName(restoreSave(save)!.things.find(person => person.id === id)!);
    for (const label of ["You", "Milo Wrongturn", name]) {
      const figure = actor(page, label), before = await figure.boundingBox();
      await expect.poll(() => body(figure).evaluate(el => el.getAnimations().some(a => a.playState === "running"))).toBe(true);
      const start = await pose(figure, 0), later = await pose(figure, 1800);
      expect(later).not.toBe(start);
      expect(await figure.boundingBox()).toEqual(before);
    }
    expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBe(serialized);
    expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("leave-this-expedition-alone");
    // Precise screen-centre selection still opens the correct character on touch screens.
    const target = actor(page, name); await target.scrollIntoViewIfNeeded();
    const box = (await target.boundingBox())!;
    await page.mouse.click(box.x + box.width/2, box.y + box.height/2);
    await expect(page.getByRole("heading", {name, exact:true, level:3})).toBeVisible();
    if (index === 2) {
      await expect(target.locator('image[href="/monsters/zombie-2-miss-morgue.webp"]')).toHaveCount(1);
      await expect(page.getByRole("img", {name:`Portrait of ${name}`}).locator("image")).toHaveAttribute("href", "/monsters/zombie-2-miss-morgue.webp");
      await page.screenshot({path:info.outputPath("witness-portrait.png")});
    }
    await closePanel(page);
    await room(page).screenshot({path:info.outputPath(`cast-room-${index+1}.png`), animations:"allow"});
    await page.emulateMedia({reducedMotion:"reduce"});
    for (const figure of await room(page).locator("[data-character-motion]").all()) {
      expect(await figure.evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0);
    }
    await page.reload();
    await expect(actor(page, name)).toBeVisible();
    expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBe(serialized);
  });
}

test("Milo's restrained acting and ropes change together only when he is actually freed", async ({page}) => {
  await page.addInitScript(() => {crypto.getRandomValues = ((a:Uint32Array) => {a.fill(0); return a;}) as typeof crypto.getRandomValues;});
  const plans = [loan, rescue];
  await page.route("**/api/living-dungeon/journey", route => {
    const b = route.request().postDataJSON(), w = restoreSave(b.save)!;
    return route.fulfill({json:{source:"ai", proposal:plans.shift(), runId:w.runId, revision:w.turn, requestId:b.requestId}});
  });
  await page.goto("/living-dungeon/learn");
  const milo = actor(page, "Milo Wrongturn");
  await expect(motion(milo)).toHaveAttribute("data-character-motion", "bound");
  await expect(body(milo).locator('[data-condition-art~="bound"]')).toBeVisible();
  await compose(page, "Ask Gary to lend his key."); await actionStarted(page);
  await compose(page, "Free Milo and return the key.");
  await expect(motion(milo)).toHaveAttribute("data-character-motion", "bound");
  await actionStarted(page);
  await expect(motion(milo)).toHaveAttribute("data-character-motion", "idle");
  await expect(milo.locator('[data-condition-art~="bound"]')).toHaveCount(0);
});

test("a defeated character stays still while living characters continue acting", async ({page}, info) => {
  const save = newSave();
  for (let i=0; i<3; i++) save.entries.push({proposal:combatProposal("strike", "gary"), roll:0});
  expect(restoreSave(save)!.combat!.health.gary).toBe(0);
  await seed(page, save);
  const gary = actor(page, "Gary");
  await expect(motion(gary)).toHaveAttribute("data-character-motion", "defeated");
  expect(await body(gary).evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0);
  await expect(body(gary)).toHaveCSS("opacity", "0.5");
  expect(await body(actor(page,"You")).evaluate(el => el.getAnimations().length)).toBeGreaterThan(0);
  await room(page).screenshot({path:info.outputPath("defeated-gary.png")});
});
