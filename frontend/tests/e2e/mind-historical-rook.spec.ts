import { test, expect } from "@playwright/test";
import { createRun, transition } from "../../app/living-dungeon/mind/legacy-v3/engine";
import { hash } from "../../app/living-dungeon/mind/protocol";
import { decodeSave, SAVE_KEY } from "../../app/living-dungeon/mind/storage";

test("historical Tilly subtitle displays correctly without rewriting the saved journey", async ({ page }, info) => {
  const run = transition(createRun(413, "historical-rook-copy"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  const data = { version: run.version, rules: run.rules, runId: run.runId, seed: run.seed, revision: run.revision, journal: run.journal };
  const saved = JSON.stringify({ ...data, checksum: hash(data) });
  expect(decodeSave(saved)?.room.subtitle).toContain("I was part of what waits beneath us");
  await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: saved });
  await page.goto("/living-dungeon/classic");
  const quote = page.getByText("“I know these tunnels. You decide how we get through them together.”", { exact: true });
  await expect(quote).toBeVisible();
  await expect(page.getByText(/I was part of what waits beneath us/)).toHaveCount(0);
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "0");
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await quote.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("historical-rook.png") });
  await page.reload();
  await expect(quote).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
});
