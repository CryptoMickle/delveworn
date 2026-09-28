import { test, expect, type Page } from "@playwright/test";
import { GUIDE_SAVE_KEY, SAVE_KEY, newLivingSave, restoreSave, type Save, type Proposal } from "../../app/living-dungeon/journey/engine";
import { roomLayout } from "../../app/living-dungeon/journey/scene-layout";
import { floorDistance } from "../../app/living-dungeon/journey/navigation";
import { effect as e, proposal as p, loan } from "../fixtures/journey";
import { append } from "../fixtures/journey-memory";
import historical from "../fixtures/journey-v6-worlds.json";
import { compose, finishAction, actionStarted } from "./journey-navigation";
const scene = (page: Page) => page.getByLabel("The room as it is now");
const saved = (page: Page) => page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
async function start(page: Page, save: Save, plans: Proposal[]) {
  await page.addInitScript(({ key, main, raw }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    localStorage.setItem(main, "material-main-preserved");
    crypto.getRandomValues = ((a: Uint32Array) => { a.fill(0); return a; }) as typeof crypto.getRandomValues;
  }, { key: GUIDE_SAVE_KEY, main: SAVE_KEY, raw: JSON.stringify(save) });
  await page.route("**/api/living-dungeon/journey", route => {
    const b = route.request().postDataJSON(), w = restoreSave(b.save)!;
    return route.fulfill({ json: { source: "ai", proposal: plans.shift(), revision: w.turn, runId: w.runId, requestId: b.requestId } });
  });
  await page.goto("/living-dungeon/learn"); await expect(scene(page)).toBeVisible();
}
async function until(page: Page, kind: string, words?: string) {
  const controls = page.getByLabel("Room playback"), pause = controls.getByRole("button", { name: "Pause", exact: true });
  if (await pause.isVisible()) await pause.click();
  for (let i = 0; i < 40; i++) {
    if (await scene(page).locator(`[data-room-event="${kind}"]`).count() && (!words || (await scene(page).getByLabel("Room action").innerText()).includes(words))) return;
    await controls.getByRole("button", { name: "Next", exact: true }).click();
  }
  throw new Error(`Missing ${kind}: ${words}`);
}
async function unchangedReplay(page: Page) {
  const before = await saved(page);
  await page.getByRole("button", { name: "Replay room action", exact: true }).click(); await finishAction(page);
  expect(await saved(page)).toBe(before); await page.reload(); await expect(scene(page)).toBeVisible(); expect(await saved(page)).toBe(before);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("material-main-preserved");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}

test("the bottle is collected before pouring and a v6 journey upgrades only when continued", async ({ page }, info) => {
  const old = historical.find(f => f.name === "v6-fresh")!.save as unknown as Save;
  await start(page, old, [p([e({ kind: "pour", target: "torch", materials: ["water-jug"] })])]);
  expect(await saved(page)).toBe(JSON.stringify(old));
  await compose(page, "Use the water flask to put out the wall torch."); await actionStarted(page);
  await until(page, "transfer", "collected");
  await expect(scene(page).locator("[data-light]")).toHaveAttribute("data-light", "lit");
  await scene(page).screenshot({ path: info.outputPath("bottle-collected.png") });
  await until(page, "dark"); await scene(page).screenshot({ path: info.outputPath("torch-extinguished.png") });
  await finishAction(page);
  const save = JSON.parse((await saved(page))!) as Save, world = restoreSave(save)!;
  expect(save.version).toBe(11); expect(save.materialEntries).toBe(old.entries.length);
  expect(world.turn).toBe(1); expect(world.things.find(t => t.id === "water-jug")!.place).toBe("player");
  expect(world.things.find(t => t.id === "water-jug")!.water).toBe(1);
  expect(floorDistance(roomLayout(world).pointFor("player"), roomLayout(world).pointFor("torch"))).toBeLessThanOrEqual(11.1);
  await unchangedReplay(page);
});

test("building at the workspace continues through placement and the next person contact", async ({ page }, info) => {
  const save = newLivingSave(); append(save, loan);
  const plan = p([e({ kind: "craft", materials: ["planks", "cloth"], name: "Cloth screen", text: "Wood covered in cloth.", traits: ["wooden", "cloth", "portable", "barrier"], place: "entry" }), e({ kind: "contact", target: "gary", name: "handshake" })]);
  await start(page, save, [plan]); await compose(page, "Build a cloth screen by the entrance, then shake Gary's hand."); await actionStarted(page);
  await until(page, "craft"); await scene(page).screenshot({ path: info.outputPath("workspace-construction.png") });
  await until(page, "transfer", "Cloth screen");
  await expect(scene(page).getByRole("button", { name: "Inspect Cloth screen", exact: true })).toBeVisible();
  await scene(page).screenshot({ path: info.outputPath("screen-placed.png") });
  await until(page, "notice", "shake hands"); await finishAction(page);
  const world = restoreSave(JSON.parse((await saved(page))!))!;
  expect(world.turn).toBe(restoreSave(save)!.turn + 2);
  expect(floorDistance(roomLayout(world).pointFor("player"), roomLayout(world).pointFor("gary"))).toBeLessThanOrEqual(12.1);
  expect(world.things.some(t => t.id === "planks" || t.id === "cloth")).toBe(false);
  expect(world.things.find(t => t.name === "Cloth screen")!.place).toBe("entry");
  await unchangedReplay(page);
});

test("removing a restraint reaches its wearer and puts the rope in the satchel", async ({ page }, info) => {
  const save = newLivingSave(); append(save, p([e({ kind: "tag", target: "gary", tag: "bound", enabled: true, materials: ["rope"] })], { risk: "uncertain" }));
  save.entries.push({ walk: { left: 10, top: 85 } });
  const gary = roomLayout(restoreSave(save)!).pointFor("gary");
  await start(page, save, [p([e({ kind: "detach", target: "rope" })])]);
  await compose(page, "Untie Gary and keep the rope."); await actionStarted(page);
  await until(page, "free"); await scene(page).screenshot({ path: info.outputPath("restraint-removed.png") });
  await finishAction(page); const world = restoreSave(JSON.parse((await saved(page))!))!;
  expect(world.things.find(t => t.id === "rope")!.place).toBe("player"); expect(world.living!.links).toHaveLength(0);
  expect(roomLayout(world).pointFor("gary")).toEqual(gary);
  expect(floorDistance(roomLayout(world).pointFor("player"), gary)).toBeLessThanOrEqual(12.1);
  await unchangedReplay(page);
});
