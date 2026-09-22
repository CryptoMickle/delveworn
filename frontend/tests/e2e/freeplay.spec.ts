import { test, expect, type Page } from "@playwright/test";
import { SAVE_KEY, restoreSave, type Proposal as CurrentProposal } from "../../app/living-dungeon/freeplay/v2/engine";
import { bargain, conversation, effect, escape, proposal, screen } from "../fixtures/freeplay";
import { createRun } from "../../app/living-dungeon/mind/engine";
import { envelope, SAVE_KEY as ORIGINAL_KEY } from "../../app/living-dungeon/mind/storage";

const ask = async (page: Page, words: string) => { await page.getByLabel("Describe your action and what you hope it will do.").fill(words); await page.getByRole("button", { name: "Consider my idea", exact: true }).click(); };
const act = async (page: Page) => { await page.getByRole("button", { name: "Try it · 1 turn", exact: true }).click(); };
async function fixedRoll(page: Page, n = 0) {
  await page.addInitScript(value => { crypto.getRandomValues = ((array: Uint32Array) => { array.fill(value); return array; }) as typeof crypto.getRandomValues; }, n);
}
function replies(page: Page, proposals: Array<Omit<CurrentProposal, "agreements" | "garyDecision">>) {
  let index = 0;
  return page.route("**/api/living-dungeon/freeplay", async route => {
    const b = route.request().postDataJSON(); const world = restoreSave(b.save)!;
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", proposal: { ...proposals[index++], agreements: [], garyDecision: "none" }, message: "", revision: world.turn, runId: world.runId, requestId: b.requestId }) });
  });
}
test("conversation and barter become a visible rescue, saved independently", async ({ page }, info) => {
  const original = JSON.stringify(envelope(createRun(20260922, "original-freeplay-test")));
  await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: ORIGINAL_KEY, value: original });
  await fixedRoll(page); await replies(page, [conversation, bargain, escape]);
  await page.goto("/living-dungeon/freeplay");
  await expect(page.getByRole("heading", { name: "Your idea. Their reaction." })).toBeVisible();
  await page.screenshot({ path: info.outputPath("freeplay-start.png"), fullPage: true });
  await ask(page, "Ask Gary what he needs.");
  await expect(page.getByText("Turn 0 · Suspicion 0/5", { exact: true })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  await act(page); await expect(page.getByText("Turn 1 · Suspicion 0/5", { exact: true })).toBeVisible();
  await ask(page, "Offer my cheese for his key.");
  await expect(page.getByText("80% chance", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Try it · 1 turn" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("barter-review.png") });
  await act(page);
  await expect(page.getByRole("button", { name: "Iron key Your satchel", exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Wrapped cheese/ })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Turn 2 · Suspicion 0/5", { exact: true })).toBeVisible();
  await ask(page, "Unlock Milo and leave together."); await act(page);
  await expect(page.getByRole("heading", { name: "You found your way." })).toBeVisible();
  await page.getByRole("button", { name: "Inspect Milo Wrongturn" }).click();
  await expect(page.getByText("Milo is free. Your choices made the opening.")).toBeVisible();
  await page.screenshot({ path: info.outputPath("freeplay-escape.png"), fullPage: true });
  expect(await page.evaluate(key => localStorage.getItem(key), ORIGINAL_KEY)).toBe(original);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
test("a constructed screen exists, can be carried, and survives reload", async ({ page }, info) => {
  await fixedRoll(page);
  await replies(page, [screen, proposal([effect({ kind: "move", target: "made-1-0", place: "player" })], { understanding: "Carry the screen you built." })]);
  await page.goto("/living-dungeon/freeplay");
  await ask(page, "Make a screen from planks and cloth."); await act(page);
  await expect(page.getByRole("button", { name: "Inspect Cloaked screen", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Loose planks|Old cloak/ })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("constructed-screen.png"), fullPage: true });
  await ask(page, "Pick up the screen I made."); await act(page); await page.reload();
  await expect(page.getByRole("button", { name: "Cloaked screen Your satchel", exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Inspect Cloaked screen", exact: true })).toHaveCount(0);
});
test("failure does not hand over the key or speak the success dialogue", async ({ page }) => {
  await fixedRoll(page, 4294967295); await replies(page, [bargain]); await page.goto("/living-dungeon/freeplay");
  await ask(page, "Cheese for the key?"); await act(page);
  await expect(page.getByText("Turn 1 · Suspicion 1/5", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Iron key Gary carries", exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Wrapped cheese Your satchel", exact: true })).toHaveCount(1);
  await expect(page.getByText(/Lunch for a key/)).toHaveCount(0);
});
test("stop waiting keeps words and ignores an obsolete answer", async ({ page }) => {
  let release: (() => Promise<void>) | undefined;
  await page.route("**/api/living-dungeon/freeplay", route => {
    const b = route.request().postDataJSON();
    release = async () => { await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", proposal: conversation, message: "", revision: 0, runId: b.save.runId, requestId: b.requestId }) }).catch(() => {}); };
  });
  await page.goto("/living-dungeon/freeplay"); await ask(page, "Ask Gary about lunch.");
  await expect.poll(() => !!release).toBe(true);
  await page.getByRole("button", { name: "Stop waiting", exact: true }).click(); await release!();
  await expect(page.getByLabel("Describe your action and what you hope it will do.")).toHaveValue("Ask Gary about lunch.");
  await expect(page.getByRole("button", { name: "Try it · 1 turn" })).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBeNull();
});
test("corrupt saves stay untouched and another tab cannot be overwritten", async ({ page, context }) => {
  await page.addInitScript(key => { if (!localStorage.getItem(key)) localStorage.setItem(key, "broken save"); }, SAVE_KEY);
  await fixedRoll(page); await replies(page, [conversation]); await page.goto("/living-dungeon/freeplay");
  await expect(page.getByText(/Existing data has been left untouched/)).toBeVisible();
  await ask(page, "Ask Gary about lunch."); await act(page);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("broken save");
  const other = await context.newPage(); await other.goto("/living-dungeon/freeplay");
  await other.evaluate(key => localStorage.setItem(key, "other tab changed it"), SAVE_KEY);
  await expect(page.getByRole("button", { name: "Reload the updated room" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Consider my idea", exact: true })).toBeDisabled();
  await other.close();
});
