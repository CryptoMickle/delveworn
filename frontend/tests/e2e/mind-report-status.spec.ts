import { test, expect } from "@playwright/test";
import { reportJourney } from "../fixtures/mind-report-journey";
import { envelope, restore } from "../../app/living-dungeon/mind/storage";
import { EXPEDITION_SAVE_KEY } from "../../app/living-dungeon/mind/campaign";

for (const [stage, heading] of [["empty", "Nothing to report yet"], ["seen", "A witness is preparing to report"], ["pending", "Report on its way"], ["delivered", "Report delivered"], ["closed", "Report route closed"]] as const) {
  test(`public reporting: ${stage} distinguishes sight from knowledge without spending a turn`, async ({ page }, info) => {
    const run = reportJourney()[stage];
    expect(restore(envelope(run))).toEqual(run);
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: EXPEDITION_SAVE_KEY, value: JSON.stringify(envelope(run)) });
    await page.goto("/living-dungeon/expedition");
    const status = page.getByRole("region", { name: "Report status", exact: true });
    await expect(status.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    if (stage !== "empty") await expect(status).toContainText("The One-Handed Scribe");
    if (stage === "closed") await expect(status).toContainText("Already delivered reports remain known.");
    if (stage === "pending") await expect(status).toContainText("waiting alone may not be enough");
    await status.locator("summary").click();
    if (["empty", "seen", "pending"].includes(stage)) await expect(status).toContainText("No delivered reports support a theory");
    else {
      await expect(status).toContainText("1 report from 1 independent room (chambers 2)");
      await expect(status).toContainText("One room is not enough");
    }
    const revision = await page.getByTestId("mind-game").getAttribute("data-revision");
    await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", String(run.room.turn));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await status.screenshot({ path: info.outputPath(`${stage}-status.png`) });
    await status.getByRole("button", { name: "Follow the evidence: action → witness → report", exact: true }).click();
    await expect(page.getByRole("region", { name: "From action to consequence" })).toBeVisible();
    await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", revision!);
    await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", String(run.room.turn));
  });
}
