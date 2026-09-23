import { test, expect, type Page } from "@playwright/test";
import { GUIDE_SAVE_KEY, SAVE_KEY, restoreSave } from "../../app/living-dungeon/journey/engine";
import { wait } from "../fixtures/journey";
import { closePanel } from "./journey-navigation";

const floor = (page: Page) => page.getByRole("group", { name: /^Room floor\./ });
const draft = (page: Page) => page.getByLabel("Describe your action and what you hope it will do.");
async function start(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(key => localStorage.setItem(key, "main-expedition-untouched"), SAVE_KEY);
  await page.goto("/living-dungeon/learn");
  await expect(page.getByRole("navigation", { name: "Room actions" })).toBeVisible();
}
for (const [width, height] of [[844,390],[932,430],[667,320]]) test(`landscape ${width}×${height} keeps the room and controls in view`, async ({ page }, info) => {
  await start(page, width, height);
  await expect(floor(page)).toBeInViewport({ ratio: 1 });
  for (const name of ["Write to Tilly", "Things", "Journal", "Speak with Tilly", "Help and options"]) await expect(page.getByRole("button", { name, exact: true })).toBeInViewport({ ratio: 1 });
  const before = await floor(page).boundingBox();
  expect(before!.width / before!.height).toBeCloseTo(1000/667, 1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height + 1);
  await page.screenshot({ path: info.outputPath(`landscape-${width}.png`) });
  await page.getByRole("button", { name: "Inspect Gary", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("button", { name: "Close panel", exact: true })).toBeInViewport({ ratio: 1 });
  await closePanel(page);
  expect(await floor(page).boundingBox()).toEqual(before);
  const materials = page.locator("details").filter({ has: page.locator("summary", { hasText: /^Materials ·/ }) });
  await materials.locator("summary").click();
  await expect(materials.getByRole("button", { name: /Loose planks/ })).toBeInViewport({ ratio: 1 });
  await materials.getByRole("button", { name: /Loose planks/ }).click();
  await expect(page.getByRole("heading", { name: "Loose planks", exact: true })).toBeVisible();
  await closePanel(page);
  await page.getByRole("button", { name: "Speak with Tilly", exact: true }).click();
  await expect(page.getByRole("button", { name: "Start talking", exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Close Tilly’s voice conversation", exact: true })).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath(`voice-${width}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

test("rotating an open draft and inspecting keeps the same unsent words", async ({ page }, info) => {
  await start(page, 390, 844);
  await page.getByRole("button", { name: "Write to Tilly", exact: true }).click();
  await draft(page).fill("Ask Gary why he caught Milo. Keep the bell quiet.");
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(draft(page)).toHaveValue("Ask Gary why he caught Milo. Keep the bell quiet.");
  await expect(page.getByRole("button", { name: "Close panel", exact: true })).toBeInViewport({ ratio: 1 });
  await closePanel(page); await page.getByRole("button", { name: "Inspect Gary", exact: true }).click();
  await page.getByRole("button", { name: "Use in my idea", exact: true }).click();
  await draft(page).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(draft(page)).toHaveValue("Ask Gary why he caught Milo. Keep the bell quiet. Gary");
  await expect(draft(page)).toBeFocused();
  await page.screenshot({ path: info.outputPath("rotated-draft.png") });
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("main-expedition-untouched");
});

test("large text and a short viewport keep the writing controls reachable", async ({ page }, info) => {
  await start(page, 844, 390);
  await page.addStyleTag({ content: "html,main{font-size:24px!important}" });
  await page.getByRole("button", { name: "Write to Tilly", exact: true }).click();
  await draft(page).fill("Ask Milo about the map.");
  const send = page.getByRole("button", { name: "Try this", exact: true });
  await send.scrollIntoViewIfNeeded(); await expect(send).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Close panel", exact: true })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(844);
  await page.screenshot({ path: info.outputPath("landscape-large-text.png") });
});

test("a result stays beside the room and rotation while Tilly thinks executes only once", async ({ page }, info) => {
  await start(page, 390, 844);
  let release!: () => void, requests = 0;
  await page.route("**/api/living-dungeon/journey", async route => {
    requests++; const b = route.request().postDataJSON(), world = restoreSave(b.save)!;
    await new Promise<void>(resolve => { release = resolve; });
    await route.fulfill({ json: { source: "ai", proposal: wait, revision: world.turn, runId: world.runId, requestId: b.requestId } });
  });
  await page.getByRole("button", { name: "Write to Tilly", exact: true }).click();
  await draft(page).fill("Wait and watch."); await page.getByRole("button", { name: "Try this", exact: true }).click();
  await expect(page.getByText("Tilly is considering your idea…", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 }); release();
  await expect(page.getByLabel("Room playback")).toBeVisible();
  await page.getByLabel("Room playback").getByRole("button", { name: "Done", exact: true }).click();
  await expect(floor(page)).toBeInViewport({ ratio: 1 });
  const before = await floor(page).boundingBox();
  await page.getByLabel("Room outcome", { exact: true }).scrollIntoViewIfNeeded();
  expect(await floor(page).boundingBox()).toEqual(before);
  expect(requests).toBe(1);
  expect(restoreSave(JSON.parse((await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY))!))!.turn).toBe(1);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("main-expedition-untouched");
  await page.screenshot({ path: info.outputPath("landscape-outcome.png") });
});

test("a reduced visual viewport keeps send and close controls above the simulated keyboard", async ({ page }, info) => {
  await start(page, 844, 390);
  await page.getByRole("button", { name: "Write to Tilly", exact: true }).click();
  await draft(page).fill("Ask Gary about his watch.");
  // Model Safari's keyboard viewport events, not the physical keyboard itself.
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport, "height", { configurable: true, value: 230 });
    Object.defineProperty(window.visualViewport, "offsetTop", { configurable: true, value: 22 });
    window.visualViewport!.dispatchEvent(new Event("resize"));
    window.visualViewport!.dispatchEvent(new Event("scroll"));
  });
  const send = page.getByRole("button", { name: "Try this", exact: true });
  await send.scrollIntoViewIfNeeded();
  const dialog = (await page.getByRole("dialog").boundingBox())!, button = (await send.boundingBox())!;
  expect(dialog.y).toBeGreaterThanOrEqual(22); expect(dialog.y + dialog.height).toBeLessThanOrEqual(253);
  expect(button.y + button.height).toBeLessThanOrEqual(253);
  await expect(send).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Close panel", exact: true })).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath("simulated-keyboard.png") });
  await closePanel(page);
  await page.getByRole("button", { name: "Write to Tilly", exact: true }).click();
  await expect(draft(page)).toHaveValue("Ask Gary about his watch.");
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
});
