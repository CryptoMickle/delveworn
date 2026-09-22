import { test, expect, type Page } from "@playwright/test";
import { createRun, transition } from "../../app/living-dungeon/mind/engine";
import { compilePlan, suggestions } from "../../app/living-dungeon/mind/planning";
import { performPracticePlan, startTutorial } from "../../app/living-dungeon/tutorial/lessons";
import { envelope, SAVE_KEY } from "../../app/living-dungeon/mind/storage";

async function begin(page: Page) {
  await page.goto("/living-dungeon/room-preview");
  await expect(page.getByTestId("board-inspection")).toHaveCount(0);
  await page.getByRole("button", { name: /^Examine Milo/ }).click();
  await page.getByRole("button", { name: /^Examine Gary/ }).click();
  await page.getByRole("button", { name: "Teach that goal →", exact: true }).click();
}
test("both room views execute the same rescue and preserve the saved expedition", async ({ page }, info) => {
  test.setTimeout(90000);
  const saved = JSON.stringify(envelope(createRun(413, "untouched")));
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: SAVE_KEY, value: saved });
  let expected = startTutorial();
  for (const target of ["captive", "guardian"]) expected = transition(expected, { type: "act", operation: { verb: "OBSERVE", target } });
  expected = transition(expected, { type: "teach", principle: "no-harm", scope: "always" });
  const choice = suggestions(expected).find(s => s.label === "Create a hidden opening")!;
  expected = performPracticePlan(expected, compilePlan(expected, choice.operations, { boundary: choice.boundary, name: choice.label }));
  for (const view of ["room", "board"]) {
    await begin(page);
    if (view === "board") await page.getByRole("button", { name: "Classic board", exact: true }).click();
    await page.getByText("Try a prepared example instead", { exact: true }).click();
    await page.getByRole("button", { name: /^Create a hidden opening/ }).click();
    const before = await page.getByTestId("mind-tutorial").getAttribute("data-revision");
    await page.getByRole("button", { name: view === "room" ? "Classic board" : "Room view", exact: true }).click();
    await expect(page.getByTestId("mind-tutorial")).toHaveAttribute("data-revision", before!);
    await expect(page.getByRole("heading", { name: "Create a hidden opening", exact: true })).toBeVisible();
    await page.getByRole("button", { name: view === "room" ? "Room view" : "Classic board", exact: true }).click();
    await page.getByRole("button", { name: "Approve and act", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Milo is free.", exact: true })).toBeVisible({ timeout: 25000 });
    await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", String(expected.room.turn));
    await expect(page.getByText(`You: ${expected.player.hp}/40 health · Tilly: ${expected.relic.energy} energy`, { exact: true })).toBeVisible();
    for (const entity of expected.room.entities) {
      await expect(page.getByTestId("mind-board").locator(`[data-entity="${entity.id}"]`)).toHaveAttribute("data-position", `${entity.x},${entity.y}`);
    }
    expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(view + "-rescue.png"), fullPage: true });
  }
});

test("zoom, sightlines, floor selection and keyboard inspection keep their targets", async ({ page, isMobile }, info) => {
  await begin(page);
  const board = page.getByTestId("mind-board"), revision = await page.getByTestId("mind-tutorial").getAttribute("data-revision");
  await expect(board.locator("[data-visible-to-witness]")).toHaveCount(0);
  await page.getByRole("button", { name: "Show sightlines", exact: true }).click();
  expect(await board.locator("[data-visible-to-witness]").count()).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Hide sightlines", exact: true }).click();
  await page.getByRole("button", { name: "Closer view", exact: true }).click();
  await expect(page.getByTestId("mind-tutorial")).toHaveAttribute("data-revision", revision!);
  await page.getByLabel("Inspect a character or object").selectOption("guardian");
  await expect(page.getByTestId("board-inspection")).toHaveAttribute("data-inspected-id", "guardian");
  await page.getByRole("button", { name: "Whole room", exact: true }).click();
  // A tap on the painted face selects the person, not the floor behind their head.
  const portrait = await board.locator('[data-sprite-role="captive"]').boundingBox();
  const face = { x: portrait!.x + portrait!.width / 2, y: portrait!.y + portrait!.height * .2 };
  if (isMobile) await page.touchscreen.tap(face.x, face.y); else await page.mouse.click(face.x, face.y);
  await expect(page.getByTestId("board-inspection")).toHaveAttribute("data-inspected-id", "captive");
  await expect(page.getByRole("button", { name: "Approve and act", exact: true })).toHaveCount(0);
  await board.locator('[data-entity="distraction"]').press("Enter");
  await expect(page.getByTestId("board-inspection")).toContainText("The Tithe Bell");
  await expect(board).toHaveAttribute("data-turn", "0");
  await board.locator('[data-cell="1,6"] rect').click();
  await expect(page.getByRole("button", { name: "Approve and act", exact: true })).toBeEnabled();
  await expect(board).toHaveAttribute("data-turn", "0");
  await page.getByRole("button", { name: "Change my plan", exact: true }).click();
  await board.locator('[data-entity="light"]').click();
  await page.getByRole("button", { name: "Plan: Extinguish the light", exact: true }).click();
  await expect(page.getByRole("button", { name: "Approve and act", exact: true })).toBeEnabled();
  await page.screenshot({ path: info.outputPath("object-plan.png"), fullPage: true });
});

test("the AI path remains optional and an unavailable answer leaves the room playable", async ({ page }) => {
  await page.route("**/api/living-dungeon/mind", route => route.fulfill({ status: 503, body: "unavailable" }));
  await begin(page);
  await expect(page.getByLabel("What would you like to try?")).toHaveCount(0);
  await page.getByRole("button", { name: "Ask Tilly", exact: true }).click();
  await page.getByLabel("What would you like to try?").fill("Put out the light and free Milo.");
  await page.getByRole("button", { name: "Ask Tilly for a plan", exact: true }).click();
  await expect(page.getByText(/The AI could not answer/)).toBeVisible();
  await page.getByRole("button", { name: "Use room objects", exact: true }).click();
  await page.getByLabel("Inspect a character or object").selectOption("captive");
  await expect(page.getByRole("button", { name: "Plan: Release", exact: true })).toBeEnabled();
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "0");
});

