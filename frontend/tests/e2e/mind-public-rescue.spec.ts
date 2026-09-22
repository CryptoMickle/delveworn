import { test, expect } from "@playwright/test";
import { cases, execute } from "../../scripts/evaluate-rook-plans";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { envelope } from "../../app/living-dungeon/mind/storage";
import { EXPEDITION_SAVE_KEY } from "../../app/living-dungeon/mind/campaign";

for (const stage of [1, 2]) test(`player explicitly asks Tilly for public rescue stage ${stage}`, async ({ page }, info) => {
  let run = cases().find(c => c.id === "garden-public-report")!.run;
  if (stage === 2) run = execute(run, compilePlan(run, [{ verb: "DISTRACT", target: "distraction" }, { verb: "RELEASE", target: "captive" }]));
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: EXPEDITION_SAVE_KEY, value: JSON.stringify(envelope(run)) });
  let asked = "", calls = 0;
  await page.route("**/api/living-dungeon/mind", async route => {
    const request = route.request().postDataJSON(); asked = request.text; calls++;
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "fallback", binding: request.binding, plan: null, teaching: null, family: null, line: "Try a shorter part.", reason: "timeout", usage: null }) });
  });
  await page.goto("/living-dungeon/expedition");
  const prompt = page.getByRole("region", { name: "Plan a public rescue in two steps" });
  await expect(prompt).toContainText(`Step ${stage} of 2`);
  await expect(prompt).toContainText("Nothing happens until you approve");
  expect(calls).toBe(0);
  await prompt.getByRole("button").click();
  await expect(prompt.getByRole("status")).toContainText("took too long");
  expect(calls).toBe(1);
  expect(asked).toMatch(stage === 1 ? /do not wait for report delivery yet/ : /Deliver a witness report of the captive's actual rescue/);
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", String(run.room.turn));
  await expect(page.getByTestId("current-plan")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await prompt.screenshot({ path: info.outputPath(`public-stage-${stage}.png`) });
});

test("a different delivered report leaves an explicitly optional rescue available", async ({ page }, info) => {
  const start = cases().find(c => c.id === "garden-public-report")!.run;
  const run = execute(start, compilePlan(start, [{ verb: "PROTECT", target: "captive" }, { verb: "MOVE", at: { x: 8, y: 1 } }, { verb: "REPORT", target: "guardian" }, ...Array.from({ length: 8 }, () => ({ verb: "WAIT" as const }))]));
  expect(run.room.solved).toBe(true);
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: EXPEDITION_SAVE_KEY, value: JSON.stringify(envelope(run)) });
  await page.goto("/living-dungeon/expedition");
  const prompt = page.getByRole("region", { name: "Plan a public rescue in two steps" });
  await expect(prompt).toContainText("This rescue is optional");
  await expect(prompt.getByRole("button")).toBeEnabled();
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", String(run.room.turn));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await prompt.screenshot({ path: info.outputPath("optional-rescue.png") });
});
