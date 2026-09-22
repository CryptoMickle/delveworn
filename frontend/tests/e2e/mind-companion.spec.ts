import { test, expect } from "@playwright/test";
import { createRun, transition } from "../../app/living-dungeon/mind/engine";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { envelope, restore, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
import { companionMemory } from "../../app/living-dungeon/mind/companion-memory";
import type { MindRequest } from "../../app/living-dungeon/mind/ai-contract";

function rescuedSave() {
  let run = transition(createRun(901, "companion-browser"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  run = transition(run, { type: "commit", plan: compilePlan(run, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "RELEASE", target: "captive" }]) });
  while (run.activePlan) run = transition(run, { type: "step" });
  return JSON.stringify(envelope(run));
}

test("Tilly's AI interpretation is corrected, saved and used in the next room without auto-executing", async ({ page }, info) => {
  test.setTimeout(90000);
  await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: rescuedSave() });
  const tasks: string[] = [];
  await page.route("**/api/living-dungeon/mind", async route => {
    const request = route.request().postDataJSON() as MindRequest, run = restore(request.save)!;
    tasks.push(request.task);
    let plan = null;
    if (request.task === "plan") {
      expect(run.room.index).toBe(1);
      expect(companionMemory(run).confirmedRules.find(rule => rule.id === "no-harm")!.scope).toBe("innocent-at-risk");
      plan = compilePlan(run, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "RELEASE", target: "captive" }], { boundary: "no-harm" }); plan.binding = request.binding;
    }
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", binding: request.binding, plan, teaching: request.task === "reflect" ? { principle: "no-harm", scope: "always" } : null, family: null, line: request.task === "reflect" ? "I think sparing Gary mattered. Should I always keep the guard safe?" : "You narrowed our rule to protecting innocents. I can free this captive in darkness without hurting the guard.", reason: null, usage: null }) });
  });
  await page.goto("/living-dungeon/classic");
  const reflection = page.getByRole("region", { name: "What Tilly makes of your choices" });
  await expect(reflection.getByText("TILLY’S INTERPRETATION · NOT YET SAVED", { exact: true })).not.toBeVisible();
  await reflection.getByRole("button", { name: "Ask Tilly what she learned", exact: true }).click();
  await expect(reflection).toContainText("I think sparing Gary mattered");
  await page.getByLabel("When this lesson applies").selectOption("innocent-at-risk");
  await page.screenshot({ path: info.outputPath("rook-proposed-lesson.png"), fullPage: true });
  await page.getByRole("button", { name: "Remember my correction →", exact: true }).click();
  await expect(reflection.getByText("TILLY’S INTERPRETATION · NOT YET SAVED", { exact: true })).not.toBeVisible();
  await page.reload();
  await reflection.getByText("Rules you have confirmed", { exact: true }).click();
  await expect(reflection).toContainText("Freedom without needless harm");
  await expect(reflection.locator("li").filter({ hasText: "Freedom without needless harm" })).toContainText("When an innocent is in danger");
  await page.getByRole("button", { name: "Go to the stairs →", exact: true }).click();
  await page.getByRole("button", { name: "Execute the plan →", exact: true }).click();
  await expect(page.getByRole("button", { name: "Go deeper ↓", exact: true })).toBeVisible({ timeout: 20000 });
  await page.getByRole("button", { name: "Go deeper ↓", exact: true }).click();
  await page.getByRole("region", { name: "Plan with Tilly’s experience" }).getByRole("button", { name: "Ask Tilly to use our lessons here →", exact: true }).click();
  await expect(page.getByText("TILLY’S AI PROPOSAL", { exact: true })).toBeVisible();
  await expect(page.getByText("You narrowed our rule to protecting innocents. I can free this captive in darkness without hurting the guard.", { exact: true }).first()).toBeVisible();
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "0");
  expect(tasks).toEqual(["reflect", "plan"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("rook-next-room-plan.png"), fullPage: true });
});

test("failed and late reflections never teach a lesson or replace a newer action", async ({ page }) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: SAVE_KEY, value: rescuedSave() });
  let late: (() => Promise<void>) | undefined;
  await page.route("**/api/living-dungeon/mind", async route => {
    const request = route.request().postDataJSON();
    late = async () => { await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", binding: request.binding, plan: null, teaching: { principle: "survive", scope: "always" }, family: null, line: "A stale interpretation.", reason: null, usage: null }) }).catch(() => {}); };
  });
  await page.goto("/living-dungeon/classic");
  await page.getByRole("button", { name: "Ask Tilly what she learned", exact: true }).click();
  await expect.poll(() => !!late).toBe(true);
  await page.getByRole("button", { name: "Go to the stairs →", exact: true }).click();
  await late!();
  await expect(page.getByText("A stale interpretation.", { exact: false })).not.toBeVisible();
  await expect(page.getByLabel("What I meant")).not.toBeVisible();
  await page.unroute("**/api/living-dungeon/mind");
  await page.route("**/api/living-dungeon/mind", route => route.fulfill({ status: 503, body: "unavailable" }));
  await page.getByRole("button", { name: "Ask Tilly what she learned", exact: true }).click();
  await expect(page.getByRole("region", { name: "What Tilly makes of your choices" })).toContainText("cannot reach me");
  await expect(page.getByLabel("What I meant")).not.toBeVisible();
});

test("an AI failure cannot relabel an existing manual preview as an AI proposal", async ({ page }) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: SAVE_KEY, value: rescuedSave() });
  await page.route("**/api/living-dungeon/mind", async route => {
    const request = route.request().postDataJSON();
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "fallback", binding: request.binding, plan: null, teaching: null, family: null, line: "No generated answer.", reason: "unavailable", usage: null }) });
  });
  await page.goto("/living-dungeon/classic");
  await page.getByRole("button", { name: "Go to the stairs →", exact: true }).click();
  await page.getByText("Make your own plan with Tilly", { exact: true }).click();
  await page.getByLabel("What are you trying to do?").fill("Walk to the stairs.");
  await page.getByRole("button", { name: "Show a possible future ↗", exact: true }).click();
  await expect(page.getByText(/AI interpretation is unavailable right now/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Execute the plan →", exact: true })).toBeEnabled();
  await expect(page.getByText("TILLY’S AI PROPOSAL", { exact: true })).not.toBeVisible();
});
