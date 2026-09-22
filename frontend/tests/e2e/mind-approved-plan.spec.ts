import { execute } from "../../scripts/evaluate-rook-plans";
import { test, expect } from "@playwright/test";
import { createRun, transition } from "../../app/living-dungeon/mind/engine";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { envelope, decodeSave, SAVE_KEY } from "../../app/living-dungeon/mind/storage";

for (const input of ["keyboard", "quick action"] as const) for (const running of [false, true]) {
  test(`${input} preserves a ${running ? "running" : "paused"} approved plan in Act now`, async ({ page }, info) => {
    let run = transition(createRun(42, "approved-plan"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
    if (input === "quick action") run = execute(run, compilePlan(run, [{ verb: "MOVE", at: { x: 2, y: 3 } }]));
    const plan = compilePlan(run, Array.from({ length: 10 }, () => ({ verb: "WAIT" as const })));
    run = transition(run, { type: "commit", plan });
    await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
    await page.goto("/living-dungeon/classic");
    await page.getByRole("button", { name: "Enable immediate actions", exact: true }).click();
    if (running) await page.getByRole("button", { name: "Continue here", exact: true }).click();
    const tryAction = async () => {
      if (input === "keyboard") await page.getByRole("group", { name: /^Dungeon floor/ }).press("w");
      else await page.getByRole("button", { name: /Hide 1 turn/ }).click();
    };
    await tryAction();
    await expect(page.getByText("PLAN PAUSED", { exact: true })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Stop and improvise" })).toBeVisible();
    const paused = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
    const afterAttempt = decodeSave(paused!)!;
    expect(afterAttempt.activePlan?.plan.id).toBe(plan.id);
    expect(afterAttempt.journal.slice(run.revision).every(entry => entry.command.type === "step")).toBe(true);
    if (!running) expect(afterAttempt.revision).toBe(run.revision);
    await page.waitForTimeout(1200);
    expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(paused);
    await page.locator('[data-entity="light"]').press("Enter");
    await page.getByRole("button", { name: "Examine freely", exact: true }).click();
    await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", String(afterAttempt.revision + 1));
    const inspected = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
    expect(inspected.activePlan?.plan.id).toBe(plan.id);
    expect(inspected.room.turn).toBe(afterAttempt.room.turn);
    await page.locator("#mind-active-plan").scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath("approved-plan-preserved.png") });
    if (running) {
      await page.getByRole("button", { name: "Continue here", exact: true }).click();
      await expect(page.getByText("PLAN IN MOTION", { exact: true })).toHaveCount(0, { timeout: 15000 });
      const completed = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
      expect(completed.activePlan).toBeNull();
      expect(completed.room.turn).toBe(run.room.turn + 10);
    } else {
      await page.getByRole("button", { name: "Stop and improvise", exact: true }).click();
      await expect(page.locator("#mind-active-plan")).toHaveCount(0);
      const cancelled = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
      expect(cancelled.activePlan).toBeNull();
      expect(cancelled.room.turn).toBe(inspected.room.turn);
      await tryAction();
      await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", String(cancelled.revision + 1));
      const acted = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
      expect(acted.room.turn).toBe(cancelled.room.turn + 1);
      expect(acted.journal.at(-1)?.command.type).toBe("act");
    }
  });
}
