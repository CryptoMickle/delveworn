import { test, expect } from "@playwright/test";
import { createRun, transition } from "../../app/living-dungeon/mind/engine";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { envelope, decodeSave, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
import { execute } from "../../scripts/evaluate-rook-plans";

for (const reading of ["figure", "selector", "Rook", "Traces", "overlap"] as const) {
  test(`reading ${reading} pauses an approved plan without spending a turn or discarding it`, async ({ page }, info) => {
    let run = transition(createRun(42, `reading-${reading}`), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
    if (reading === "overlap") run = execute(run, compilePlan(run, [{ verb: "RELEASE", target: "captive" }]));
    const plan = compilePlan(run, Array.from({ length: 10 }, () => ({ verb: "WAIT" as const })));
    run = transition(run, { type: "commit", plan });
    expect(run.activePlan).not.toBeNull();
    await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
    await page.goto("/living-dungeon");
    await page.getByRole("button", { name: "Continue here", exact: true }).click();
    await expect(page.getByRole("button", { name: "Pause here", exact: true })).toBeVisible();
    if (reading === "figure") await page.getByTestId("mind-board").getByRole("button", { name: "The Watch Lantern", exact: true }).click();
    else if (reading === "selector") await page.getByRole("combobox", { name: "Inspect a character or object" }).selectOption("light");
    else if (reading === "overlap") {
      await page.locator('[data-entity="player"]').click();
      await expect(page.getByRole("group", { name: "Characters sharing this spot" })).toBeVisible();
    } else await page.getByRole("tab", { name: reading, exact: true }).click();
    const paused = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
    // More than two automatic turn intervals: reading must freeze the actual journal.
    await page.waitForTimeout(1200);
    expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(paused);
    expect(decodeSave(paused!)!.activePlan?.plan.id).toBe(plan.id);
    if (reading === "overlap") await page.getByRole("group", { name: "Characters sharing this spot" }).getByRole("button", { name: "You", exact: true }).click();
    await page.getByRole("tab", { name: "Possibilities", exact: true }).click();
    await expect(page.getByRole("button", { name: "Continue here", exact: true })).toBeVisible();
    if (reading === "selector") await page.getByTestId("play-guide").screenshot({ path: info.outputPath("paused-for-reading.png") });
    await page.getByRole("button", { name: "Continue here", exact: true }).click();
    await expect(page.getByRole("button", { name: "Pause here", exact: true })).toHaveCount(0, { timeout: 15000 });
    const after = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
    expect(after.activePlan).toBeNull(); expect(after.room.turn).toBe(run.room.turn + 10);
    expect(after.journal.slice(run.revision).every(entry => entry.command.type === "step")).toBe(true);
  });
}
