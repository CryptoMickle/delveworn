import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { restoreSave, type Save } from "../../app/living-dungeon/journey/engine";
import { newOpeningSave, newHeartSave } from "../../app/living-dungeon/journey/side-trip";
import { EQUIPPED_SWORD } from "../../app/living-dungeon/journey/unshackle";
import { roomLayout } from "../../app/living-dungeon/journey/scene-layout";
import { floorDistance } from "../../app/living-dungeon/journey/navigation";
import { OPENING_SAVE_KEY, SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY } from "../../app/living-dungeon/journey/save-keys";
import { effect, proposal } from "../fixtures/journey";
import { compose, actionStarted, closePanel, openPanel, finishAction } from "./journey-navigation";

const protectedKeys = [SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY];
const protectedSave = JSON.stringify({ ...newHeartSave(), runId: "protected-opening-chain-tools" });
const scene = (page: Page) => page.getByLabel("The room as it is now");
const controls = (page: Page) => page.getByLabel("Room playback");
const saved = (page: Page) => page.evaluate(key => localStorage.getItem(key), OPENING_SAVE_KEY);
const lockedChain = (page: Page) => scene(page).locator('[data-character="milo"] [data-restraint-art="locked-chain"]');

async function actorPoint(page: Page, id: string) {
  return scene(page).locator(`[data-person-id="${id}"]`).evaluate(element => ({
    left: parseFloat((element as HTMLElement).style.left),
    top: parseFloat((element as HTMLElement).style.top),
  }));
}

async function inspectFrames(page: Page, info: TestInfo, tool: "sword" | "planks") {
  await actionStarted(page);
  const pause = controls(page).getByRole("button", { name: "Pause", exact: true });
  if (await pause.isVisible()) await pause.click();
  await closePanel(page);
  const action = scene(page).locator("[data-room-event]");
  const frames: Array<{ kind: string | null; text: string; approachingPlayer: boolean }> = [];
  for (let i = 0; i < 50 && await action.count(); i++) {
    const kind = await action.getAttribute("data-room-event"), text = await action.innerText();
    const approachingPlayer = await scene(page).locator('[data-person-id="player"][data-reaction="approach"]').count() > 0;
    frames.push({ kind, text, approachingPlayer });
    if (approachingPlayer && !frames.slice(0, -1).some(frame => frame.approachingPlayer)) {
      await expect(lockedChain(page)).toBeVisible();
      await scene(page).screenshot({ path: info.outputPath(`${tool}-physical-approach.png`) });
    }
    if (tool === "sword" && kind === "free") {
      await expect(action).toContainText("Chain forced open · your equipped sword");
      await expect(lockedChain(page)).toHaveCount(0);
      expect(floorDistance(await actorPoint(page, "player"), await actorPoint(page, "milo"))).toBeLessThanOrEqual(14.1);
      await scene(page).screenshot({ path: info.outputPath("sword-frees-milo.png") });
    }
    if (tool === "planks" && kind === "miss") {
      await expect(action).toContainText("Loose planks splinter under the strain and become broken");
      await expect(action).toContainText("chain stays locked");
      await expect(lockedChain(page)).toBeVisible();
      expect(floorDistance(await actorPoint(page, "player"), await actorPoint(page, "milo"))).toBeLessThanOrEqual(14.1);
      await scene(page).screenshot({ path: info.outputPath("planks-failed-leverage.png") });
    }
    await controls(page).getByRole("button", { name: "Next", exact: true }).click();
  }
  await expect(action).toHaveCount(0);
  const attempted = frames.findIndex(frame => frame.kind === (tool === "sword" ? "free" : "miss"));
  expect(attempted).toBeGreaterThanOrEqual(0);
  expect(frames.slice(0, attempted).some(frame => frame.approachingPlayer)).toBe(true);
  expect(frames.some(frame => frame.kind === "transfer" && /sword/i.test(frame.text))).toBe(false);
  if (tool === "planks") {
    expect(frames.slice(0, attempted).some(frame => frame.kind === "transfer" && /Loose planks collected/.test(frame.text))).toBe(true);
    expect(frames.some(frame => frame.kind === "free")).toBe(false);
  }
}

for (const tool of ["sword", "planks"] as const) test(`opening ${tool}: physical leverage, final equipment and protected saves survive reload`, async ({ page }, info) => {
  test.setTimeout(120_000);
  const save = newOpeningSave(), id = tool === "sword" ? EQUIPPED_SWORD : "planks";
  const text = tool === "sword"
    ? "Work the tip of my sword into a chain link away from Milo’s wrist and twist the blade as a lever to force the link open."
    : "Wedge the narrow edge of a loose plank into a chain link away from Milo’s wrist and use the plank as a lever to force the link open.";
  const plan = proposal([effect({ kind: "unshackle", target: "milo", materials: [id] })], { risk: "bold", understanding: text });
  await page.addInitScript(({ key, save, otherKeys, protectedSave, fail }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    for (const other of otherKeys) if (!localStorage.getItem(other)) localStorage.setItem(other, protectedSave);
    crypto.getRandomValues = ((array: Uint32Array) => { array.fill(fail ? 4294967295 : 0); return array; }) as typeof crypto.getRandomValues;
  }, { key: OPENING_SAVE_KEY, save, otherKeys: protectedKeys, protectedSave, fail: tool === "planks" });
  let requests = 0;
  await page.route("**/api/living-dungeon/**", async route => {
    if (!route.request().url().endsWith("/journey")) return route.abort();
    requests++;
    const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    expect(requests).toBe(1);
    expect(body.text).toBe(text);
    expect(world.turn).toBe(0);
    await route.fulfill({ json: { source: "ai", proposal: plan, revision: world.turn, runId: world.runId, requestId: body.requestId } });
  });
  await page.goto("/living-dungeon/opening");
  await expect(scene(page)).toBeVisible();
  await expect(lockedChain(page)).toBeVisible();
  await compose(page, text);
  await inspectFrames(page, info, tool);
  await closePanel(page);
  await expect(page.getByLabel("Your health and combat")).toContainText("Sword equipped");
  await expect(page.getByLabel("Your health and combat")).toContainText("24/24 health");
  const raw = (await saved(page))!, resultSave = JSON.parse(raw) as Save, world = restoreSave(resultSave)!;
  expect(resultSave.version).toBe(16);
  expect(world.turn).toBe(1);
  expect(world.things.find(thing => thing.id === "key")!.place).toBe("gary");
  expect(world.things.find(thing => thing.id === "milo")!.tags.includes("bound")).toBe(tool === "planks");
  expect(world.things.some(thing => thing.id === EQUIPPED_SWORD || /sword/i.test(thing.name))).toBe(false);
  expect(world.combat?.disarmed.includes("player") ?? false).toBe(false);
  expect(world.things.find(thing => thing.id === "planks")!.tags.includes("broken")).toBe(tool === "planks");
  const layout = roomLayout(world);
  expect(floorDistance(layout.pointFor("player"), layout.pointFor("milo"))).toBeLessThanOrEqual(14.1);
  const shownPlayer = await actorPoint(page, "player");
  expect(shownPlayer.left).toBeCloseTo(layout.pointFor("player").left, 3);
  expect(shownPlayer.top).toBeCloseTo(layout.pointFor("player").top, 3);
  await openPanel(page, "things");
  await expect(page.getByRole("button", { name: /^Iron key/ })).toContainText(/Gary carries|Carried by Gary/);
  await expect(page.getByRole("button", { name: /^.*sword/i })).toHaveCount(0);
  if (tool === "planks") {
    const plank = page.getByRole("button", { name: /^Loose planks/ });
    await expect(plank).toContainText(/satchel/i);
    await plank.click();
    const condition = page.getByText("Now:", { exact: true }).locator("..");
    await expect(condition).toContainText(/broken/i);
    await expect(condition).toContainText(/satchel/i);
    await condition.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath("broken-planks-in-satchel.png") });
  }
  await closePanel(page);
  await controls(page).getByRole("button", { name: "Replay room action", exact: true }).click();
  await finishAction(page);
  expect(await saved(page)).toBe(raw);
  await page.reload();
  await expect(scene(page)).toBeVisible();
  expect(await saved(page)).toBe(raw);
  expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), protectedKeys)).toEqual(protectedKeys.map(() => protectedSave));
  if (tool === "sword") await expect(lockedChain(page)).toHaveCount(0);
  else await expect(lockedChain(page)).toBeVisible();
  await expect(page.getByLabel("Your health and combat")).toContainText("Sword equipped");
  expect(requests).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: info.outputPath(`${tool}-after-reload.png`) });
});
