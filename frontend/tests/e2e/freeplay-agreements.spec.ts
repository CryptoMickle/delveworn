import { SAVE_KEY as LEGACY_SAVE_KEY } from "../../app/living-dungeon/freeplay/engine";
import { test, expect, type Page } from "@playwright/test";
import { SAVE_KEY, restoreSave, type Proposal } from "../../app/living-dungeon/freeplay/v3/engine";
import { effect, fire, honour, loan, proposal } from "../fixtures/freeplay-agreements";
import { fresh as oldFresh, conversation } from "../fixtures/freeplay";
const ask = async (page: Page, words: string) => { await page.getByLabel("Describe your action and what you hope it will do.").fill(words); await page.getByRole("button", { name: "Consider my idea", exact: true }).click(); };
const act = async (page: Page) => page.getByRole("button", { name: "Try it · 1 turn", exact: true }).click();
async function setup(page: Page, proposals: Proposal[]) {
  await page.addInitScript(() => { crypto.getRandomValues = ((array: Uint32Array) => { array.fill(0); return array; }) as typeof crypto.getRandomValues; });
  let n = 0;
  await page.route("**/api/living-dungeon/freeplay", async route => { const b = route.request().postDataJSON(); const w = restoreSave(b.save)!; await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", proposal: proposals[n++], message: "", revision: w.turn, runId: w.runId, requestId: b.requestId }) }); });
}
test("a clearly reviewed loan is kept through reload and a complete rescue", async ({ page }, info) => {
  await setup(page, [loan, honour]); await page.goto("/living-dungeon/freeplay"); await ask(page, "May I borrow the key? I promise to return it.");
  await expect(page.getByRole("heading", { name: "The deal you would be making" })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  await page.getByRole("heading", { name: "The deal you would be making" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("promise-review.png"), fullPage: true });
  await act(page); await page.reload();
  const promises = page.getByRole("region", { name: "Your promises to Gary" });
  await expect(promises.getByText("Still owed", { exact: true })).toBeVisible();
  await ask(page, "Unlock Milo, return the key and leave together."); await expect(page.getByText("100% chance", { exact: true })).toBeVisible(); await act(page);
  await expect(page.getByText("You escaped and kept your word to Gary.", { exact: false })).toBeVisible();
  await expect(promises.getByText("Kept", { exact: true })).toBeVisible();
  await expect.poll(async () => {
    const milo = await page.getByRole("button", { name: "Inspect Milo Wrongturn", exact: true }).boundingBox();
    const you = await page.getByRole("button", { name: "Inspect You", exact: true }).boundingBox();
    return milo && you ? milo.x - you.x : Infinity;
  }).toBeLessThan(100);
  await page.screenshot({ path: info.outputPath("promise-kept.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
test("broken promise stays visible and Gary refuses his old permission", async ({ page }, info) => {
  await setup(page, [{ ...loan, agreements: ["no-fire"] }, fire, proposal([effect({ kind: "tag", target: "door", tag: "open", enabled: true })])]);
  await page.goto("/living-dungeon/freeplay"); await ask(page, "Help us and I promise not to start fires."); await act(page);
  await ask(page, "Actually set the planks on fire with the torch.");
  await expect(page.getByText("Promise broken: Start no new fires before leaving together.", { exact: true })).toBeVisible(); await act(page);
  await page.reload(); const promises = page.getByRole("region", { name: "Your promises to Gary" }); await expect(promises.getByText("Broken", { exact: true })).toBeVisible();
  await expect(page.getByText("Turn 2 · Suspicion 1/5", { exact: true })).toBeVisible();
  await ask(page, "Open the gate as if he still agreed."); await expect(page.getByRole("button", { name: "Try it · 1 turn", exact: true })).toBeDisabled();
  await expect(page.getByRole("region", { name: "Your next attempt" }).getByRole("alert")).toContainText("Opening the gate under Gary's watch is a bold attempt");
  await page.screenshot({ path: info.outputPath("promise-broken.png"), fullPage: true });
});
test("v1 save remains byte-identical while its continuation saves to v2", async ({ page }) => {
  const original = JSON.stringify({ ...oldFresh("migration"), entries: [{ proposal: conversation, roll: 0 }] });
  await page.addInitScript(({ key, raw }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, raw); }, { key: LEGACY_SAVE_KEY, raw: original });
  await setup(page, [loan]); await page.goto("/living-dungeon/freeplay"); await expect(page.getByText("Turn 1 · Suspicion 0/5", { exact: true })).toBeVisible();
  await ask(page, "Can I borrow the key if I return it?"); await act(page); await page.reload();
  await expect(page.getByText("Turn 2 · Suspicion 0/5", { exact: true })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), LEGACY_SAVE_KEY)).toBe(original);
  const current = JSON.parse((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!);
  expect(current.base.base).toEqual(JSON.parse(original)); expect(restoreSave(current)!.agreements[0].status).toBe("active");
});
test("changes by a still-open v1 tab stop a migrating tab from forking stale history", async ({ page, context }) => {
  await setup(page, [loan]); await page.goto("/living-dungeon/freeplay"); await ask(page, "Borrow his key.");
  const other = await context.newPage(); await other.goto("/living-dungeon/freeplay");
  await other.evaluate(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), { key: LEGACY_SAVE_KEY, save: oldFresh("other-tab") });
  await expect(page.getByRole("button", { name: "Reload the updated room" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try it · 1 turn", exact: true })).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBeNull(); await other.close();
});
test("malformed current save never falls back to and overwrites an older valid save", async ({ page }) => {
  const old = JSON.stringify(oldFresh("corrupt-new"));
  await page.addInitScript(({ oldKey, newKey, raw }) => { localStorage.setItem(oldKey, raw); localStorage.setItem(newKey, "bad-new-version"); }, { oldKey: LEGACY_SAVE_KEY, newKey: SAVE_KEY, raw: old });
  await setup(page, [proposal([effect({ text: "Hello." })])]); await page.goto("/living-dungeon/freeplay");
  await expect(page.getByText(/Existing data has been left untouched/)).toBeVisible();
  await ask(page, "Say hello."); await act(page);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("bad-new-version");
  expect(await page.evaluate(key => localStorage.getItem(key), LEGACY_SAVE_KEY)).toBe(old);
});

test("a counteroffer is labelled as a conversation and creates no promise", async ({ page }) => {
  await setup(page, [proposal([effect({ text: "Return my key and do not light fires. Do you agree?" })], { garyDecision: "counteroffer" })]);
  await page.goto("/living-dungeon/freeplay"); await ask(page, "Lend me the key.");
  await expect(page.getByText("Gary has a counteroffer.", { exact: true })).toBeVisible(); await act(page);
  await expect(page.getByRole("button", { name: "Iron key Gary carries", exact: true })).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Your promises to Gary" })).toHaveCount(0);
});
