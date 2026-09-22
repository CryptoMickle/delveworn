import { test, expect } from "@playwright/test";
import { createRun, transition } from "../../app/living-dungeon/mind/engine";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { FIRST_EXPEDITION, EXPEDITION_SAVE_KEY } from "../../app/living-dungeon/mind/campaign";
import { envelope } from "../../app/living-dungeon/mind/storage";
import type { Run, Operation } from "../../app/living-dungeon/mind/types";

function act(run: Run, operations: Operation[]) {
  run = transition(run, { type: "commit", plan: compilePlan(run, operations) });
  while (run.activePlan) { if (run.activePlan.interrupted) throw new Error(run.activePlan.interrupted); run = transition(run, { type: "step" }); }
  return run;
}
function archiveSave() {
  let run = transition(createRun(42, "decision-layout", FIRST_EXPEDITION), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  for (let room = 0; room < 2; room++) {
    run = act(run, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "DISTRACT", target: "distraction" }, { verb: "RELEASE", target: "captive" }]);
    run = transition(run, { type: "save-maneuver", name: `Quiet rescue ${room + 1}`, boundary: "no-harm" });
    run = act(run, [{ verb: "MOVE", at: { x: 8, y: 7 } }]); run = transition(run, { type: "descend" });
  }
  return JSON.stringify(envelope(run));
}

test("the current goal and plan precede past memories; the board shortcut only reviews", async ({ page }, info) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: EXPEDITION_SAVE_KEY, value: archiveSave() });
  await page.goto("/living-dungeon/expedition");
  const history = page.getByTestId("companion-history"), goal = page.getByRole("region", { name: "Recover Nell’s record" });
  await expect(goal).toBeVisible();
  expect((await goal.boundingBox())!.y).toBeLessThan((await history.boundingBox())!.y);
  const remembered = page.getByTestId("rescue-follow-up");
  await expect(remembered).toContainText("Freeing Nell Quill is optional here");
  await expect(remembered).toContainText("will not complete the room’s record goal");
  await expect(remembered.locator("details")).not.toHaveAttribute("open");
  await remembered.locator("summary").click();
  await expect(page.getByLabel("Rescue rule to remember")).toHaveValue("no-harm");
  await remembered.locator("summary").click();
  await goal.getByRole("button", { name: /^Reach and read the seal/ }).click();
  const revision = await page.getByTestId("mind-game").getAttribute("data-revision");
  const plan = page.getByTestId("current-plan");
  await expect(plan.getByRole("heading")).toHaveText("Recover the missing record");
  await expect(plan).toContainText("The missing record is recovered.");
  expect((await plan.boundingBox())!.y).toBeLessThan((await history.boundingBox())!.y);
  await page.getByRole("button", { name: /^Review your plan →/ }).click();
  await expect(plan).toBeFocused();
  await plan.press("ArrowDown");
  await expect(plan.getByRole("heading")).toHaveText("Recover the missing record");
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", revision!);
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "0");
  await expect(page.getByRole("button", { name: "Execute the plan →", exact: true })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("current-decision.png") });
  await plan.press("Escape");
  await expect(plan).toHaveCount(0);
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", revision!);
});

test("a failed memory-based AI request explains the failure beside its button", async ({ page }) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: EXPEDITION_SAVE_KEY, value: archiveSave() });
  await page.route("**/api/living-dungeon/mind", route => route.fulfill({ status: 503, body: "offline test" }));
  await page.goto("/living-dungeon/expedition");
  const request = page.getByRole("region", { name: "Plan with Tilly’s experience" });
  await request.getByRole("button", { name: "Ask Tilly to use our lessons here →", exact: true }).click();
  await expect(request.getByRole("status")).toContainText("cannot reach me");
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "0");
  await expect(page.getByTestId("current-plan")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Recover Nell’s record" })).toBeVisible();
});
