import { test, expect } from "@playwright/test";
import { createRun, transition } from "../../app/living-dungeon/mind/engine";
import { compilePlan, previewPlan } from "../../app/living-dungeon/mind/planning";
import { decodeSave, envelope, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
import { entity, playerEntity } from "../../app/living-dungeon/mind/world";
import { execute } from "../../scripts/evaluate-rook-plans";

function injuredJourney() {
  let run = transition(createRun(42, "resource-clarity"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  run = execute(run, compilePlan(run, [{ verb: "MOVE", at: { x: 6, y: 5 } }]));
  for (let i = 0; run.player.hp === 40 && i < 5; i++) run = transition(run, { type: "act", operation: { verb: "WAIT" } });
  expect(run.player.hp).toBe(37);
  return run;
}

test("a potion explains capped healing, consumption and the guard's response before approval", async ({ page }, info) => {
  const run = injuredJourney(), saved = JSON.stringify(envelope(run));
  const forecast = previewPlan(run, compilePlan(run, [{ verb: "POTION" }]));
  expect(forecast.healthCost).toBe(0); expect(forecast.potionCost).toBe(1);
  await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: saved });
  await page.goto("/living-dungeon/classic");
  const potion = page.getByRole("button", { name: /Plan potion/ });
  await expect(potion).toContainText("Heal up to 3 · 1 potion · 1 turn");
  await potion.click();
  const plan = page.getByTestId("current-plan");
  await expect(plan.getByTestId("plan-health")).toContainText("37 → 37");
  await expect(plan).toContainText("Health unchanged overall");
  await expect(plan).toContainText("Uses 1 potion. You will have 2 left.");
  await expect(plan).toContainText("the health total includes any damage taken in response");
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
  await plan.screenshot({ path: info.outputPath("potion-reaction.png") });
  await plan.getByRole("button", { name: "Execute the plan →", exact: true }).click();
  await expect(page.getByLabel("Your resources")).toContainText("POTIONS2");
  const after = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  expect(after.player.hp).toBe(37); expect(after.room.turn).toBe(run.room.turn + 1);
  await page.reload(); await expect(potion).toContainText("Heal up to 3");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("returning after a fall states and preserves the room's consequences", async ({ page }, info) => {
  let run = injuredJourney();
  for (let i = 0; run.status !== "fallen" && i < 30; i++) run = transition(run, { type: "act", operation: { verb: "WAIT" } });
  expect(run.status).toBe("fallen");
  const saved = JSON.stringify(envelope(run));
  await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: saved });
  await page.goto("/living-dungeon/classic");
  const recovery = page.getByRole("region", { name: "Return after falling" });
  await expect(recovery).toContainText("24/40 health and 12 energy for Tilly");
  await expect(recovery).toContainText("Your potions are not refilled");
  await expect(recovery).toContainText("delivered reports remain delivered");
  await recovery.screenshot({ path: info.outputPath("return-after-falling.png") });
  await recovery.getByRole("button", { name: "Return to the entrance", exact: true }).click();
  await expect(recovery).toHaveCount(0);
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-hp", "24");
  const after = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  expect(after.relic.energy).toBe(12); expect(after.player.potions).toBe(run.player.potions);
  expect(playerEntity(after.room)).toMatchObject({ x: 2, y: 6 });
  expect(after.room.turn).toBe(run.room.turn);
  expect(after.reports).toEqual(run.reports);
  expect(entity(after.room, "guardian")).toEqual(entity(run.room, "guardian"));
  expect(after.scars.length).toBe(run.scars.length + 1);
  await page.reload(); await expect(page.getByTestId("mind-game")).toHaveAttribute("data-hp", "24");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
