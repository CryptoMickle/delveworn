import { test, expect } from "@playwright/test";
import { createRun, transition } from "../../app/living-dungeon/mind/engine";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { envelope, SAVE_KEY } from "../../app/living-dungeon/mind/storage";

test("waiting is readable as one group, removable, and still executes eight distinct turns", async ({ page }, info) => {
  const run = transition(createRun(8, "compact-plan-review"), { type: "teach", principle: "no-harm", scope: "always" });
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
  await page.route("**/api/living-dungeon/mind", async route => {
    const request = route.request().postDataJSON();
    const plan = compilePlan(run, Array.from({ length: 8 }, () => ({ verb: "WAIT" })));
    plan.binding = request.binding;
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", binding: request.binding, plan, teaching: null, family: null, line: "I will wait eight turns beside you.", reason: null, usage: null }) });
  });
  await page.goto("/living-dungeon/classic");
  await page.getByLabel("What are you trying to do?").fill("Wait eight turns.");
  await page.getByRole("button", { name: "Show a possible future ↗", exact: true }).click();
  const plan = page.getByTestId("current-plan");
  await expect(plan.getByRole("heading")).toHaveText("Your next move");
  await expect(plan.getByRole("list", { name: "Planned actions" }).locator("li")).toHaveCount(1);
  await expect(plan).toContainText("Wait 8 turns");
  await expect(plan.getByTestId("plan-health")).toContainText("40 → 40");
  await expect(plan.getByTestId("plan-energy")).toContainText("16 → 16");
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "0");
  await plan.getByText("Every turn · movement and actions", { exact: true }).click();
  await expect(plan.locator("details").last().locator("li")).toHaveCount(8);
  await plan.getByText("Every turn · movement and actions", { exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await plan.boundingBox())!.height).toBeLessThan(1050);
  await plan.screenshot({ path: info.outputPath("compact-waiting.png") });
  await plan.getByRole("button", { name: "Remove waiting (8 turns)", exact: true }).click();
  await expect(plan).toHaveCount(0);
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "0");
  await page.getByLabel("What are you trying to do?").fill("Wait eight turns.");
  await page.getByRole("button", { name: "Show a possible future ↗", exact: true }).click();
  await plan.getByRole("button", { name: "Execute the plan →", exact: true }).click();
  await expect(page.getByText("PLAN IN MOTION", { exact: true })).not.toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "8");
});
