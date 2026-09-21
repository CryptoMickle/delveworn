import { test, expect, type Page } from "@playwright/test";
import { createRun } from "../../app/living-dungeon/mind/engine";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { envelope, restore, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
import type { MindRequest } from "../../app/living-dungeon/mind/ai-contract";

async function begin(page: Page) {
  await page.goto("/living-dungeon/tutorial");
  await page.getByRole("button", { name: /^Examine the captive/ }).click();
  await page.getByRole("button", { name: /^Examine the guard/ }).click();
  await page.getByRole("button", { name: "Teach that goal →", exact: true }).click();
  await expect(page.getByTestId("mind-tutorial")).toHaveAttribute("data-lesson", "1");
}
async function act(page: Page) {
  await page.getByRole("button", { name: "Approve and act", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Watch your choice unfold.", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Watch your choice unfold.", exact: true })).not.toBeVisible({ timeout: 25000 });
}

test("complete tutorial offline, compare reports and attacks, preserve the expedition", async ({ page }, testInfo) => {
  test.setTimeout(150000);
  const saved = JSON.stringify(envelope(createRun(413, "preserved-expedition")));
  await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: saved });
  await page.route("**/api/living-dungeon/mind", route => route.fulfill({ status: 503, body: "unavailable" }));
  await begin(page);
  const portrait = page.locator('img[alt="Rook, your fairy companion"]');
  await expect(portrait).toBeVisible();
  await expect.poll(() => portrait.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(page.getByTestId("mind-board").locator('[data-companion="rook"]')).toHaveAttribute("href", "/characters/rook-fairy-v1.png");
  await page.screenshot({ path: testInfo.outputPath("tutorial-rook.png"), fullPage: true });
  await page.getByLabel("What would you like to try?").fill("Distract the guard and free the captive.");
  await page.getByRole("button", { name: "Ask Rook for a plan", exact: true }).click();
  await expect(page.getByText(/The AI could not answer/)).toBeVisible();
  await page.getByText("Try a prepared example instead", { exact: true }).click();
  await page.getByRole("button", { name: /^Create a hidden opening/ }).click();
  await expect(page.getByTestId("plan-health")).toContainText("You finish at full health.");
  await expect(page.getByTestId("plan-health").getByLabel("40 of 40 now; 40 of 40 in this forecast")).toBeVisible();
  await expect(page.getByTestId("plan-energy").getByLabel("16 now; 14 in this forecast")).toBeVisible();
  await expect(page.getByTestId("plan-energy")).toContainText("2 energy spent overall. 14 left for other abilities.");
  await expect(page.getByLabel("Energy changes by action")).toContainText("Distract");
  await expect(page.getByLabel("Energy changes by action")).toContainText("−2 energy");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByTestId("plan-energy").scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("tutorial-resources.png"), fullPage: true });
  const revision = await page.getByTestId("mind-tutorial").getAttribute("data-revision");
  await page.getByRole("button", { name: "Change my plan", exact: true }).click();
  await expect(page.getByTestId("mind-tutorial")).toHaveAttribute("data-revision", revision!);
  await page.getByText("Try a prepared example instead", { exact: true }).click();
  await page.getByRole("button", { name: /^Create a hidden opening/ }).click();
  await act(page);
  await expect(page.getByText("You: 40/40 health · Rook: 14 energy", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remember my rescue →", exact: true }).click();
  await page.getByRole("button", { name: "Practise a correction →", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Nobody died/ })).toBeVisible();
  await page.getByRole("button", { name: "Correct: the captive must go free", exact: true }).click();
  await page.getByRole("button", { name: "Meet a witness →", exact: true }).click();
  await page.getByRole("button", { name: /^Close the report route first/ }).click();
  await act(page);
  await expect(page.getByText(/closed route kept that report/)).toBeVisible();
  await page.getByRole("button", { name: "Try the other choice", exact: true }).click();
  await page.getByRole("button", { name: /^Let the witness see Storm/ }).click();
  await act(page);
  for (let i = 0; i < 16 && await page.getByRole("button", { name: "Let one turn pass", exact: true }).isVisible(); i++) await page.getByRole("button", { name: "Let one turn pass", exact: true }).click();
  await expect(page.getByText(/The report arrived. The dungeon has evidence/)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("tutorial-witness.png"), fullPage: true });
  await page.getByRole("button", { name: "See how a boss learns →", exact: true }).click();
  await page.getByRole("button", { name: /^Use Storm again/ }).click();
  await act(page);
  await expect(page.getByRole("heading", { name: "2 damage dealt", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Compare the other attack", exact: true }).click();
  await page.getByRole("button", { name: /^Hide and strike with steel/ }).click();
  await act(page);
  await expect(page.getByRole("heading", { name: "9 damage dealt", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Finish the tutorial →", exact: true }).click();
  await expect(page.getByTestId("mind-tutorial")).toHaveAttribute("data-finished", "true");
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("link", { name: "Enter or resume my expedition →", exact: true }).click();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", "0");
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
});

test("AI proposal requires approval; changing scenes discards a late reply", async ({ page }) => {
  let pending: (() => void) | undefined;
  let calls = 0;
  await page.route("**/api/living-dungeon/mind", async route => {
    const request = route.request().postDataJSON() as MindRequest;
    const run = restore(request.save)!;
    if (++calls === 2) await new Promise<void>(resolve => { pending = resolve; });
    const plan = compilePlan(run, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "DISTRACT", target: "distraction" }, { verb: "HIDE" }, { verb: "RELEASE", target: "captive" }], { name: "Rook's proposed rescue", boundary: "no-harm" });
    plan.binding = request.binding;
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", binding: request.binding, plan, teaching: null, family: null, line: calls === 1 ? "Here is one possible rescue." : "This is the late reply.", reason: null, usage: null }) });
  });
  await begin(page);
  const revision = await page.getByTestId("mind-tutorial").getAttribute("data-revision");
  await page.getByLabel("What would you like to try?").fill("Use the bell to free the captive.");
  await page.getByRole("button", { name: "Ask Rook for a plan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Rook's proposed rescue", exact: true })).toBeVisible();
  await expect(page.getByTestId("mind-tutorial")).toHaveAttribute("data-revision", revision!);
  await page.getByRole("button", { name: "Change my plan", exact: true }).click();
  await page.getByRole("button", { name: "Ask Rook for a plan", exact: true }).click();
  await expect.poll(() => !!pending).toBe(true);
  await page.getByRole("button", { name: "Restart this scene", exact: true }).click();
  pending!();
  await page.getByLabel("What would you like to try?").fill("Try another rescue.");
  await expect(page.getByRole("button", { name: "Ask Rook for a plan", exact: true })).toBeEnabled();
  await expect(page.getByRole("heading", { name: "Rook's proposed rescue", exact: true })).not.toBeVisible();
  await expect(page.getByText("This is the late reply.", { exact: true })).not.toBeVisible();
});
