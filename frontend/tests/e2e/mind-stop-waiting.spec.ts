import { test, expect } from "@playwright/test";
import { reportJourney } from "../fixtures/mind-report-journey";
import { cases } from "../../scripts/evaluate-rook-plans";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { envelope, restore, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
import type { MindRequest } from "../../app/living-dungeon/mind/ai-contract";

for (const source of ["words", "memory", "reflection", "public rescue", "teaching"] as const) {
  test(`stop waiting for ${source} keeps the journey and ignores late answers`, async ({ page }, info) => {
    const run = source === "public rescue" ? cases().find(c => c.id === "garden-public-report")!.run : reportJourney().empty;
    const saved = JSON.stringify(envelope(run));
    await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: saved });
    const replies: Array<() => Promise<void>> = [];
    await page.route("**/api/living-dungeon/mind", route => {
      const request = route.request().postDataJSON() as MindRequest;
      const current = restore(request.save)!;
      const plan = request.task === "plan" ? compilePlan(current, [{ verb: "WAIT" }]) : null;
      if (plan) plan.binding = request.binding;
      const line = replies.length ? "The newer answer is ready." : "This late answer must be ignored.";
      replies.push(async () => {
        await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", binding: request.binding, plan, teaching: request.task !== "plan" ? { principle: "survive", scope: "always" } : null, family: null, line, reason: null, usage: null }) }).catch(() => {});
      });
    });
    await page.goto("/living-dungeon/classic");
    let ask;
    if (source === "words") {
      await page.getByText("Make your own plan with Tilly", { exact: true }).click();
      await page.getByLabel("What are you trying to do?").fill("Wait for one turn, please.");
      ask = page.getByRole("button", { name: "Show a possible future ↗", exact: true });
    } else if (source === "memory") ask = page.getByRole("button", { name: "Ask Tilly to use our lessons here →", exact: true });
    else if (source === "reflection") ask = page.getByRole("button", { name: "Ask Tilly what she learned", exact: true });
    else if (source === "public rescue") ask = page.getByRole("region", { name: "Plan a public rescue in two steps" }).getByRole("button").first();
    else {
      await page.getByRole("tab", { name: "Tilly", exact: true }).click();
      await page.getByRole("button", { name: "Teach another principle ＋", exact: true }).click();
      await page.getByLabel("Or explain the principle briefly").fill("Keep me alive.");
      ask = page.getByRole("button", { name: "Interpret the lesson", exact: true });
    }
    await ask.click();
    await expect.poll(() => replies.length).toBe(1);
    const stop = page.getByRole("button", { name: "Stop waiting", exact: true });
    await expect(stop).toHaveCount(1);
    await stop.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`${source.replaceAll(" ", "-")}-waiting.png`) });
    await stop.click();
    await expect(stop).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: "Stopped waiting." })).toHaveCount(1);
    expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
    if (source === "words") await expect(page.getByLabel("What are you trying to do?")).toHaveValue("Wait for one turn, please.");
    if (source === "teaching") await expect(page.getByLabel("Or explain the principle briefly")).toHaveValue("Keep me alive.");
    // Begin a newer request before releasing the cancelled one's answer.
    await ask.click();
    await expect.poll(() => replies.length).toBe(2);
    await replies[0]();
    await expect(stop).toHaveCount(1);
    await expect(page.getByText("This late answer must be ignored.", { exact: false })).toHaveCount(0);
    await replies[1]();
    await expect(stop).toHaveCount(0);
    await expect(page.getByText("The newer answer is ready.", { exact: false }).first()).toBeVisible();
    expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
