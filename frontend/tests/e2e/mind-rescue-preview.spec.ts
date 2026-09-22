import { test, expect } from "@playwright/test";
import { cases, execute } from "../../scripts/evaluate-rook-plans";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { envelope } from "../../app/living-dungeon/mind/storage";
import { EXPEDITION_SAVE_KEY } from "../../app/living-dungeon/mind/campaign";
import type { Operation } from "../../app/living-dungeon/mind/types";

for (const stage of [1, 2]) test(`rescue preview stage ${stage} shows checked facts beside an untrusted AI sentence`, async ({ page }, info) => {
  let run = cases(42).find(c => c.id === "garden-public-report")!.run;
  const rescue: Operation[] = [{ verb: "DISTRACT", target: "distraction" }, { verb: "RELEASE", target: "captive" }];
  if (stage === 2) run = execute(run, compilePlan(run, rescue));
  const ops: Operation[] = stage === 1 ? rescue : [{ verb: "MOVE", at: { x: 8, y: 1 } }, { verb: "REPORT", target: "guardian" }, ...Array.from({ length: 8 }, () => ({ verb: "WAIT" as const }))];
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: EXPEDITION_SAVE_KEY, value: JSON.stringify(envelope(run)) });
  await page.route("**/api/living-dungeon/mind", async route => {
    const request = route.request().postDataJSON(), plan = compilePlan(run, ops); plan.binding = request.binding;
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", binding: request.binding, plan, teaching: null, family: null, line: "The scribe will witness the rescue.", reason: null, usage: null }) });
  });
  await page.goto("/living-dungeon/expedition");
  await page.getByRole("region", { name: "Plan a public rescue in two steps" }).getByRole("button").click();
  const plan = page.getByTestId("current-plan"), facts = plan.getByRole("region", { name: "Rescue evidence in this preview" });
  await expect(facts).toContainText(stage === 1 ? "Will see the rescue: Velvet Rot" : "Already saw the rescue: Velvet Rot");
  await expect(facts).toContainText(stage === 1 ? "will not have received a report" : "will arrive if you execute");
  await expect(facts).not.toContainText("scribe");
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", String(run.room.turn));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await plan.screenshot({ path: info.outputPath(`rescue-preview-${stage}.png`) });
});
