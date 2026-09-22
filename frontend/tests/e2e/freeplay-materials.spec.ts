import { test, expect, type Page } from "@playwright/test";
import { SAVE_KEY, LEGACY_SAVE_KEYS, restoreSave, type Proposal } from "../../app/living-dungeon/freeplay/v3/engine";
import { fresh as v2Fresh, loan } from "../fixtures/freeplay-agreements";
import { brace, darken, effect, fire, muffle, proposal, ring, steal, wait } from "../fixtures/freeplay-materials";
const ask = async (page: Page, words: string) => { await page.getByLabel("Describe your action and what you hope it will do.").fill(words); await page.getByRole("button", { name: "Consider my idea", exact: true }).click(); };
const act = async (page: Page) => page.getByRole("button", { name: "Try it · 1 turn", exact: true }).click();
async function setup(page: Page, proposals: Proposal[]) {
  await page.addInitScript(() => { crypto.getRandomValues = ((array: Uint32Array) => { array.fill(0); return array; }) as typeof crypto.getRandomValues; });
  let i = 0;
  await page.route("**/api/living-dungeon/freeplay", async route => { const b = route.request().postDataJSON(); const w = restoreSave(b.save)!; await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", proposal: proposals[i++], message: "", revision: w.turn, runId: w.runId, requestId: b.requestId }) }); });
}
test("water and wet cloth visibly darken the room and improve the next attempt, surviving reload", async ({ page }, info) => {
  await setup(page, [darken, steal]); await page.goto("/living-dungeon/freeplay");
  await page.screenshot({ path: info.outputPath("materials-start.png"), fullPage: true });
  await ask(page, "Soak the cloak and cover the flame.");
  await expect(page.getByLabel("Room conditions").getByText("Lit", { exact: true })).toBeVisible();
  await expect(page.getByText(/The last flame is out/)).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  await act(page); await page.reload();
  await expect(page.getByLabel("Room conditions").getByText("Dark", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Inspect Wall torch", exact: true }).click();
  await expect(page.getByText("Covered by Old cloak", { exact: true }).first()).toBeVisible();
  await ask(page, "Take the key while it is dark."); await expect(page.getByText("70% chance", { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("dark-room.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
test("wrapped bell stays quiet until unwrapped, then its sound draws Gary to the actual zone", async ({ page }, info) => {
  await setup(page, [muffle, proposal([effect({ kind: "detach", target: "cloth" })]), ring, wait]);
  await page.goto("/living-dungeon/freeplay"); await ask(page, "Wrap the bell and bring it to the entrance."); await act(page);
  await expect(page.getByRole("button", { name: /Brass bell Entrance · quiet/ })).toHaveCount(1);
  await ask(page, "Unwrap the cloak from the bell."); await act(page); await ask(page, "Ring the bell here."); await act(page);
  await expect(page.getByRole("img", { name: "Last sound at the entry", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Inspect Gary", exact: true }).click(); await expect(page.getByText("Entrance · distracted", { exact: false })).toBeVisible();
  await page.screenshot({ path: info.outputPath("sound-draws-gary.png"), fullPage: true });
  await ask(page, "Wait for him to return."); await act(page);
  await expect(page.getByRole("img", { name: "Last sound at the entry", exact: true })).toHaveCount(0);
  await expect(page.getByText("Exit gate · No special condition", { exact: false })).toBeVisible();
});
test("a braced gate stays open; removing the real support makes Gary close it", async ({ page }, info) => {
  await setup(page, [brace, wait, proposal([effect({ kind: "detach", target: "planks" })])]); await page.goto("/living-dungeon/freeplay");
  await ask(page, "Open the gate and prop it with the planks."); await act(page); await ask(page, "Wait."); await act(page);
  await expect(page.getByLabel("The gate is held open by a support")).toBeVisible(); await page.screenshot({ path: info.outputPath("braced-gate.png"), fullPage: true });
  await ask(page, "Remove the planks."); await expect(page.getByText(/Gary shuts the unbraced gate/)).toBeVisible(); await act(page);
  await expect(page.getByLabel("The gate is held open by a support")).toHaveCount(0);
  await expect(page.getByText("GATE CLOSED", { exact: true })).toBeVisible();
});
test("smoke and burning props clear at burnout, including during a failed attempt", async ({ page }, info) => {
  await setup(page, [fire, wait, steal]); await page.goto("/living-dungeon/freeplay"); await ask(page, "Light the planks."); await act(page);
  await expect(page.getByLabel("Room conditions")).toContainText("Smoke");
  await expect(page.getByRole("img", { name: "Loose planks: burning", exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("smoke.png"), fullPage: true });
  await ask(page, "Wait once."); await act(page); await ask(page, "Take the key now.");
  await page.evaluate(() => { crypto.getRandomValues = ((array: Uint32Array) => { array.fill(4294967295); return array; }) as typeof crypto.getRandomValues; });
  await expect(page.getByRole("region", { name: "Your next attempt" }).getByText(/Loose planks burns out/)).toHaveCount(2);
  await act(page); await expect(page.getByLabel("Room conditions")).not.toContainText("Smoke");
  await expect(page.getByRole("button", { name: /Loose planks Worktable · broken/ })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Iron key Gary carries", exact: true })).toHaveCount(1);
});
test("v2 loan and previous room survive the upgrade without a surprise new water supply", async ({ page }) => {
  const previous = JSON.stringify({ ...v2Fresh("materials"), entries: [{ proposal: loan, roll: 0 }] });
  await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: LEGACY_SAVE_KEYS[0], value: previous });
  await setup(page, [wait]); await page.goto("/living-dungeon/freeplay");
  await expect(page.getByText("Turn 1 · Suspicion 0/5", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Inspect Water jug", exact: true })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Your promises to Gary" }).getByText("Still owed", { exact: true })).toBeVisible();
  await ask(page, "Wait a moment."); await act(page); await page.reload();
  expect(await page.evaluate(key => localStorage.getItem(key), LEGACY_SAVE_KEYS[0])).toBe(previous);
  const current = JSON.parse((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!); expect(current.base).toEqual(JSON.parse(previous));
});
test("an empty corrupted v3 save stays untouched", async ({ page }) => {
  await page.addInitScript(key => localStorage.setItem(key, ""), SAVE_KEY); await setup(page, [wait]); await page.goto("/living-dungeon/freeplay");
  await expect(page.getByText(/Existing data has been left untouched/)).toBeVisible(); await ask(page, "Wait."); await act(page);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("");
});
