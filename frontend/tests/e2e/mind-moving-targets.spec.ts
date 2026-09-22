import { test, expect } from "@playwright/test";
import { createRun, transition } from "../../app/living-dungeon/mind/engine";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { FIRST_EXPEDITION } from "../../app/living-dungeon/mind/campaign";
import { envelope, restore, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
import { entity } from "../../app/living-dungeon/mind/world";
import type { Operation, Run } from "../../app/living-dungeon/mind/types";

function act(run: Run, operations: Operation[]) {
  run = transition(run, { type: "commit", plan: compilePlan(run, operations) });
  for (let i = 0; run.activePlan && i < 49; i++) run = transition(run, { type: "step" });
  return run;
}
function guardInMotion() {
  let run = transition(createRun(20260922, "browser-moving-target", FIRST_EXPEDITION), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  run = act(run, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "RELEASE", target: "captive" }, { verb: "MOVE", at: { x: 8, y: 7 } }]);
  run = transition(run, { type: "descend" });
  return act(run, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "DISTRACT", target: "distraction" }]);
}

test("review and execute a route to a moving guard, including after reload", async ({ page }, info) => {
  const run = guardInMotion();
  expect(entity(run.room, "guardian")!.distracted).toBeGreaterThan(0);
  await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
  await page.goto("/living-dungeon/classic");
  await page.getByLabel("Inspect a character or object").selectOption("guardian");
  await page.getByRole("button", { name: /^╱ Plan attack/ }).click();
  const review = page.getByTestId("current-plan");
  await expect(review).toContainText("Attack · Brutus");
  await expect(review.getByRole("button", { name: "Execute the plan →", exact: true })).toBeEnabled();
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", String(run.room.turn));
  await review.screenshot({ path: info.outputPath("moving-guard-plan.png") });
  await review.getByRole("button", { name: "Execute the plan →", exact: true }).click();
  await expect(page.getByText("PLAN IN MOTION", { exact: true })).not.toBeVisible({ timeout: 30000 });
  await page.reload();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-room", String(run.room.index));
  const result = restore(JSON.parse((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!))!;
  expect(entity(result.room, "guardian")!.hp).toBeLessThan(entity(run.room, "guardian")!.hp);
  expect(result.activePlan).toBeNull();
  expect(result.room.turn).toBeGreaterThan(run.room.turn);
});
