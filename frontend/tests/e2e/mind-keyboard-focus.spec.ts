import { test, expect } from "@playwright/test";
import { envelope, SAVE_KEY, decodeSave } from "../../app/living-dungeon/mind/storage";
import { reportJourney } from "../fixtures/mind-report-journey";

for (const immediate of [true, false]) {
  test(`reading controls do not move the player in ${immediate ? "immediate" : "preview"} mode`, async ({ page }, info) => {
    const run = reportJourney().empty;
    await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
    await page.goto("/living-dungeon/classic");
    if (immediate) await page.getByRole("button", { name: "Enable immediate actions", exact: true }).click();
    const saved = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
    const unchanged = async () => {
      expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
      await expect(page.locator("#mind-current-plan")).toHaveCount(0);
    };
    for (const tab of ["Tilly", "Traces"] as const) {
      const target = page.getByRole("tab", { name: tab, exact: true });
      await target.click();
      await target.press("ArrowUp");
      await target.press("w");
      await unchanged();
    }
    const report = page.getByText("Witnesses and Echo’s evidence", { exact: true });
    await report.click();
    await report.press("ArrowUp");
    await report.press("w");
    await unchanged();
    const figure = page.locator('[data-entity="guardian"]');
    await figure.press("Enter");
    await expect(page.getByTestId("board-inspection")).toBeVisible();
    await figure.press("ArrowUp");
    await unchanged();
    const input = page.getByRole("combobox", { name: "Inspect a character or object" });
    await input.focus();
    await input.press("w");
    await unchanged();
    await input.evaluate(element => (element as HTMLElement).blur());
    await page.keyboard.press("ArrowUp");
    await unchanged();
    const floor = page.getByRole("group", { name: /^Dungeon floor/ });
    await floor.press("w");
    if (immediate) {
      await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", String(run.revision + 1));
      const after = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
      expect(after.room.turn).toBe(run.room.turn + 1);
      expect(after.journal.at(-1)?.command.type).toBe("act");
    } else {
      await expect(page.locator("#mind-current-plan")).toBeVisible();
      expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
      await page.locator("#mind-current-plan").press("ArrowUp");
      expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
    }
    await page.getByTestId("board-inspection").scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath("keyboard-inspection.png") });
  });
}
