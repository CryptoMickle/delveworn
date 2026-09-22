import { test, expect } from "@playwright/test";
import { createRun, transition } from "../../app/living-dungeon/mind/engine";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { envelope, decodeSave, SAVE_KEY } from "../../app/living-dungeon/mind/storage";

for (const lifecycle of ["visibility", "pagehide"] as const) {
  test(`${lifecycle} return waits for explicit continuation`, async ({ page }, info) => {
    let run = transition(createRun(42, "background-pause"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
    const plan = compilePlan(run, Array.from({ length: 10 }, () => ({ verb: "WAIT" as const })));
    run = transition(run, { type: "commit", plan });
    await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
    await page.goto("/living-dungeon/classic");
    await page.getByRole("button", { name: "Continue here", exact: true }).click();
    await expect(page.getByText("PLAN IN MOTION", { exact: true })).toBeVisible();
    // Simulated lifecycle, not an OS app switch. Leave and return in the same
    // browser task: a timeout-only visibility check cannot notice the absence.
    const saved = await page.evaluate(({ key, lifecycle }) => {
      const before = localStorage.getItem(key);
      if (lifecycle === "visibility") {
        Object.defineProperty(document, "hidden", { configurable: true, value: true });
        document.dispatchEvent(new Event("visibilitychange"));
        Reflect.deleteProperty(document, "hidden");
        document.dispatchEvent(new Event("visibilitychange"));
      } else {
        window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
        window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
      }
      return before;
    }, { key: SAVE_KEY, lifecycle });
    await page.waitForTimeout(1200);
    expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
    const paused = decodeSave(saved!)!;
    expect(paused.activePlan?.plan.id).toBe(plan.id);
    await expect(page.getByText("PLAN PAUSED", { exact: true })).toBeVisible();
    await page.locator("#mind-active-plan").scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath("returned-plan-paused.png") });
    await page.getByRole("button", { name: "Continue here", exact: true }).click();
    await expect(page.getByText("PLAN IN MOTION", { exact: true })).toHaveCount(0, { timeout: 15000 });
    const completed = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
    expect(completed.activePlan).toBeNull();
    expect(completed.room.turn).toBe(run.room.turn + 10);
    expect(completed.journal.slice(run.revision).every(entry => entry.command.type === "step")).toBe(true);
  });
}
