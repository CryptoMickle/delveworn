import { test, expect, type Page } from "@playwright/test";
import captured from "../fixtures/player-roles-recheck-live.json";
import { restoreSave, type Save, type Proposal } from "../../app/living-dungeon/journey/engine";
import { newHeartSave } from "../../app/living-dungeon/journey/side-trip";
import { roomLayout } from "../../app/living-dungeon/journey/scene-layout";
import { floorDistance } from "../../app/living-dungeon/journey/navigation";
import { OPENING_SAVE_KEY, SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY } from "../../app/living-dungeon/journey/save-keys";
import { compose, actionStarted, closePanel, finishAction } from "./journey-navigation";

const record = captured.cases.find(item => item.name === "gary-gate-sequence")!;
const protectedKeys = [SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY];
const protectedSave = JSON.stringify({ ...newHeartSave(), runId: "protected-compound-gary-browser" });
const scene = (page: Page) => page.getByLabel("The room as it is now");
const controls = (page: Page) => page.getByLabel("Room playback");
const saved = (page: Page) => page.evaluate(key => localStorage.getItem(key), OPENING_SAVE_KEY);
async function actorPoint(page: Page, id: string) {
  return scene(page).locator(`[data-person-id="${id}"]`).evaluate(element => ({
    left: parseFloat((element as HTMLElement).style.left),
    top: parseFloat((element as HTMLElement).style.top),
  }));
}

test("recorded rescue returns the key before Gary approaches, opens and speaks, with stable saves", async ({ page }, info) => {
  test.setTimeout(150_000);
  const initialSave = record.save as Save, before = restoreSave(initialSave)!, plan = record.proposal as Proposal;
  const completion = plan.effects.find(effect => effect.kind === "say" && effect.target === "gary")!.text;
  await page.addInitScript(({ key, save, otherKeys, protectedSave, roll }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    for (const other of otherKeys) if (!localStorage.getItem(other)) localStorage.setItem(other, protectedSave);
    crypto.getRandomValues = ((array: Uint32Array) => { array.fill(Math.ceil(roll / 100 * 4294967296)); return array; }) as typeof crypto.getRandomValues;
  }, { key: OPENING_SAVE_KEY, save: initialSave, otherKeys: protectedKeys, protectedSave, roll: record.roll });
  let requests = 0;
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/api/living-dungeon/**", async route => {
    if (!route.request().url().endsWith("/journey")) return route.abort();
    requests++;
    const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    expect(requests).toBe(1); expect(body.text).toBe(record.text); expect(world.turn).toBe(before.turn);
    await route.fulfill({ json: { source: "ai", proposal: plan, revision: world.turn, runId: world.runId, requestId: body.requestId } });
  });
  await page.goto("/living-dungeon/opening");
  await expect(scene(page)).toBeVisible();
  const gate = scene(page).locator('[data-scene-target="door"]');
  const chain = scene(page).locator('[data-character="milo"] [data-restraint-art="locked-chain"]');
  await expect(chain).toBeVisible();
  await expect(gate).not.toHaveAttribute("data-object-condition", /\bopen\b/);
  await compose(page, record.text); await actionStarted(page);
  const pause = controls(page).getByRole("button", { name: "Pause", exact: true });
  if (await pause.isVisible()) await pause.click();
  await closePanel(page);
  const action = scene(page).locator("[data-room-event]");
  const frames: Array<{ kind: string | null; text: string }> = [];
  let stationaryPlayer: { left: number; top: number } | undefined;
  let garyBeforeGate: { left: number; top: number } | undefined;
  for (let i = 0; i < 60 && await action.count(); i++) {
    const kind = await action.getAttribute("data-room-event"), text = await action.innerText();
    frames.push({ kind, text });
    if (kind === "free") {
      await expect(action).toContainText("Unlocked · Iron key");
      await expect(chain).toHaveCount(0);
      await expect(gate).not.toHaveAttribute("data-object-condition", /\bopen\b/);
    }
    if (kind === "approach" && text.includes("Gary moves within reach.")) {
      expect(frames.some(frame => frame.kind === "free")).toBe(true);
      expect(frames.some(frame => frame.kind === "transfer" && frame.text.includes("Carried by Gary"))).toBe(true);
      expect(frames.some(frame => frame.kind === "speech" && frame.text.includes(completion))).toBe(false);
      await expect(scene(page).locator('[data-person-id="gary"]')).toHaveAttribute("data-reaction", "approach");
      await expect(scene(page).locator('[data-person-id="player"]')).not.toHaveAttribute("data-reaction", "approach");
      await expect(gate).not.toHaveAttribute("data-object-condition", /\bopen\b/);
      await expect(chain).toHaveCount(0);
      stationaryPlayer = await actorPoint(page, "player");
      garyBeforeGate = await actorPoint(page, "gary");
      await scene(page).screenshot({ path: info.outputPath("gary-approaches-after-key-return.png") });
    }
    if (kind === "open") {
      await expect(action).toContainText("Gary opened the gate");
      expect(stationaryPlayer).toBeDefined(); expect(garyBeforeGate).toBeDefined();
      expect(await actorPoint(page, "player")).toEqual(stationaryPlayer);
      expect(await actorPoint(page, "gary")).not.toEqual(garyBeforeGate);
      await expect(gate).toHaveAttribute("data-object-condition", /\bopen\b/);
      await expect(chain).toHaveCount(0);
      await scene(page).screenshot({ path: info.outputPath("gary-opens-after-rescue.png") });
    }
    if (kind === "speech" && text.includes(completion)) {
      expect(frames.slice(0, -1).some(frame => frame.kind === "open")).toBe(true);
      await expect(gate).toHaveAttribute("data-object-condition", /\bopen\b/);
      expect(await actorPoint(page, "player")).toEqual(stationaryPlayer);
      await scene(page).screenshot({ path: info.outputPath("gary-completion-after-open.png") });
    }
    await controls(page).getByRole("button", { name: "Next", exact: true }).click();
  }
  await expect(action).toHaveCount(0);
  const freed = frames.findIndex(frame => frame.kind === "free");
  const returned = frames.findIndex(frame => frame.kind === "transfer" && frame.text.includes("Carried by Gary"));
  const approached = frames.findIndex(frame => frame.kind === "approach" && frame.text.includes("Gary moves within reach."));
  const opened = frames.findIndex(frame => frame.kind === "open");
  const spoken = frames.findIndex(frame => frame.kind === "speech" && frame.text.includes(completion));
  expect(freed).toBeGreaterThanOrEqual(0); expect(returned).toBeGreaterThan(freed);
  expect(approached).toBeGreaterThan(returned); expect(opened).toBeGreaterThan(approached); expect(spoken).toBeGreaterThan(opened);
  const raw = (await saved(page))!, finalSave = JSON.parse(raw) as Save, after = restoreSave(finalSave)!;
  expect(finalSave.entries).toHaveLength(initialSave.entries.length + 1);
  expect(finalSave.entries.at(-1)).toMatchObject({ proposal: plan, roll: record.roll });
  expect(after.turn).toBe(before.turn + 5); expect(after.room).toBe(0);
  expect(after.things.find(thing => thing.id === "milo")!.tags).not.toContain("bound");
  expect(after.things.find(thing => thing.id === "key")!.place).toBe("gary");
  expect(after.things.find(thing => thing.id === "door")!.tags).toContain("open");
  expect(after.agreements.find(agreement => agreement.condition === "return-key")!.status).toBe("kept");
  const layout = roomLayout(after), shownPlayer = await actorPoint(page, "player"), shownGary = await actorPoint(page, "gary");
  expect(shownPlayer).toEqual(stationaryPlayer);
  expect(shownPlayer.left).toBeCloseTo(layout.pointFor("player").left, 3);
  expect(shownPlayer.top).toBeCloseTo(layout.pointFor("player").top, 3);
  expect(shownGary.left).toBeCloseTo(layout.pointFor("gary").left, 3);
  expect(shownGary.top).toBeCloseTo(layout.pointFor("gary").top, 3);
  expect(floorDistance(layout.pointFor("gary"), layout.pointFor("door"))).toBeLessThanOrEqual(11.1);
  await expect(page.getByLabel("Opening situation")).toContainText("The gate is open");
  await expect(page.getByLabel("Room outcome")).toContainText("Milo is free");
  await expect(page.getByLabel("Room outcome")).toContainText("Gary has the Iron key");
  await page.screenshot({ path: info.outputPath("compound-gary-result.png") });
  await controls(page).getByRole("button", { name: "Replay room action", exact: true }).click(); await finishAction(page);
  expect(await saved(page)).toBe(raw);
  await page.reload(); await expect(scene(page)).toBeVisible();
  await expect(gate).toHaveAttribute("data-object-condition", /\bopen\b/); await expect(chain).toHaveCount(0);
  expect(await saved(page)).toBe(raw);
  expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), protectedKeys)).toEqual(protectedKeys.map(() => protectedSave));
  expect(requests).toBe(1); expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: info.outputPath("compound-gary-after-reload.png") });
});
