import { test, expect, type Page, type Route } from "@playwright/test";
import { fastAction } from "../../app/living-dungeon/journey/fast-action";
import { restoreSave, type Save, type Proposal } from "../../app/living-dungeon/journey/engine";
import { newCampaignSave } from "../../app/living-dungeon/journey/side-trip";
import { emptyConversation, type ConversationContext } from "../../app/living-dungeon/journey/conversation";
import { INTRODUCTION_KEY } from "../../app/living-dungeon/journey/introduction";
import { CAMPAIGN_SAVE_KEY, SAVE_KEY, GUIDE_SAVE_KEY, SIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, OPENING_SAVE_KEY } from "../../app/living-dungeon/journey/save-keys";
import { effect, proposal } from "../fixtures/journey";
import { finishAction, onPhone } from "./journey-navigation";

// Rule replies use the actual engine parser in Node, while the browser only
// receives mocked HTTP transport. Every other AI/media API is blocked.
type Body = { text: string; save: Save; requestId: string; conversation?: ConversationContext; sequenceContinuation?: boolean };
const protectedKeys = [SAVE_KEY, GUIDE_SAVE_KEY, SIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, OPENING_SAVE_KEY];
const scene = (page: Page) => page.getByLabel("The room as it is now");
const saved = (page: Page) => page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
const current = async (page: Page) => restoreSave(JSON.parse((await saved(page))!))!;

async function prepare(page: Page) {
  const save = { ...newCampaignSave(), runId: "fast-action-browser-synthetic" }, unexpected: string[] = [], errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  // The local production server has no Vercel analytics asset. Mock only that
  // platform script; all application runtime and console errors still fail.
  await page.route("**/_vercel/insights/script.js", route => route.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await page.route("**/api/living-dungeon/**", route => { unexpected.push(route.request().url()); return route.abort("blockedbyclient"); });
  await page.addInitScript(({ save, key, keys, intro }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    for (const savedKey of keys) if (!localStorage.getItem(savedKey)) localStorage.setItem(savedKey, `preserved:${savedKey}`);
    localStorage.setItem(intro, "seen"); localStorage.setItem("delveworn-room-view-v1", "room");
    crypto.getRandomValues = ((array: Uint32Array) => { array.fill(0); return array; }) as typeof crypto.getRandomValues;
  }, { save, key: CAMPAIGN_SAVE_KEY, keys: protectedKeys, intro: INTRODUCTION_KEY });
  return { save, unexpected, errors };
}
async function enter(page: Page) {
  await page.goto("/living-dungeon"); await expect(scene(page)).toBeVisible();
}
async function compose(page: Page, text: string) {
  if (!await page.getByRole("region", { name: "Your idea", exact: true }).isVisible()) await page.getByRole("button", { name: "Write", exact: true }).click();
  const another = page.getByRole("button", { name: "Try another idea", exact: true });
  if (await another.isVisible()) await another.click();
  await page.getByLabel("Describe your action and what you hope it will do.").fill(text);
  await page.getByRole("button", { name: "Try this", exact: true }).click();
}
async function closePanel(page: Page) {
  const back = page.getByRole("button", { name: "Back to the room", exact: true });
  if (await back.isVisible()) await back.click();
}
async function rulesReply(route: Route) {
  const body = route.request().postDataJSON() as Body, world = restoreSave(body.save)!;
  const next = fastAction(world, body.text, body.conversation ?? emptyConversation());
  expect(next, `The test only emulates an actual recognized rules request: ${body.text}`).toBeTruthy();
  await route.fulfill({ json: { source: "rules", proposal: next, firstAction: body.text, queuedActions: [], message: "", runId: world.runId, revision: world.turn, requestId: body.requestId } });
}
async function pausePlayback(page: Page) {
  const playback = page.getByLabel("Room playback");
  await expect(playback.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await playback.getByRole("button", { name: "Pause", exact: true }).click();
}
async function verifyIsolation(page: Page, state: Awaited<ReturnType<typeof prepare>>) {
  for (const key of protectedKeys) expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(`preserved:${key}`);
  expect(state.unexpected, "No real model, speech or transcription request").toEqual([]);
  expect(state.errors, "No runtime or console errors").toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}

test("rules replies execute waiting and sword stance exactly once and replay after reload", async ({ page }, info) => {
  test.setTimeout(90_000);
  const state = await prepare(page), requests: Body[] = [];
  await page.route("**/api/living-dungeon/journey", async route => { requests.push(route.request().postDataJSON()); await rulesReply(route); });
  await enter(page);
  for (const [index, text] of ["Wait one turn", "Sheathe my sword"].entries()) {
    await compose(page, text); await finishAction(page); await closePanel(page);
    await expect.poll(async () => (await current(page)).turn).toBe(index + 1);
    expect(requests).toHaveLength(index + 1);
  }
  const beforeReload = await saved(page);
  await expect(scene(page).locator('[data-person-id="player"] [data-sword-stance="sheathed"]')).toBeVisible();
  await page.screenshot({ path: info.outputPath("rules-sword-outcome.png"), fullPage: !onPhone(page) });
  await page.reload(); await expect(scene(page)).toBeVisible();
  expect(await saved(page)).toBe(beforeReload);
  expect((await current(page)).swordSheathed).toBe(true);
  await compose(page, "Draw my sword"); await finishAction(page); await closePanel(page);
  await expect.poll(async () => (await current(page)).turn).toBe(3);
  expect((await current(page)).swordSheathed).toBeUndefined();
  expect(requests.map(body => restoreSave(body.save)!.turn)).toEqual([0, 1, 2]);
  const after = await current(page);
  expect(after.garyPermission).toBe(false);
  expect(after.things.find(thing => thing.id === "key")!.place).toBe("gary");
  expect(after.things.find(thing => thing.id === "milo")!.tags).toContain("bound");
  await verifyIsolation(page, state);
});

test("an AI compound plan continues with rules replies and each queued step receives the changed world", async ({ page }, info) => {
  test.setTimeout(90_000);
  const state = await prepare(page), requests: Body[] = [], pending: Route[] = [];
  const source = "Ask Gary what he values, sheathe my sword, then wait one turn.";
  const waiting = ["Sheathe my sword.", "Wait one turn."];
  await page.route("**/api/living-dungeon/journey", route => { requests.push(route.request().postDataJSON()); pending.push(route); });
  await enter(page); await compose(page, source);
  await expect.poll(() => pending.length).toBe(1);
  const before = restoreSave(requests[0].save)!;
  const first: Proposal = proposal([
    effect({ kind: "say", target: "player", text: "What matters to you, Gary?" }),
    effect({ kind: "say", target: "gary", text: "I value knowing that my key will come back." }),
  ], { understanding: "Ask Gary what matters to him." });
  await pending[0].fulfill({ json: { source: "ai", proposal: first, firstAction: "Ask Gary what he values.", queuedActions: waiting, message: "", runId: before.runId, revision: before.turn, requestId: requests[0].requestId } });
  await pausePlayback(page);
  await expect(page.getByLabel("Queue status").getByRole("listitem")).toHaveText(waiting);
  await closePanel(page); await finishAction(page);
  await expect.poll(() => pending.length).toBe(2);
  expect(requests[1].text).toBe(waiting[0]);
  expect(requests[1].sequenceContinuation).toBe(true);
  expect(restoreSave(requests[1].save)!.turn).toBe(1);
  await rulesReply(pending[1]); await pausePlayback(page);
  expect((await current(page)).swordSheathed).toBe(true);
  await finishAction(page);
  await expect.poll(() => pending.length).toBe(3);
  expect(requests[2].text).toBe(waiting[1]);
  expect(requests[2].sequenceContinuation).toBe(true);
  const lastInput = restoreSave(requests[2].save)!;
  expect(lastInput.turn).toBe(2);
  expect(lastInput.swordSheathed).toBe(true);
  await rulesReply(pending[2]); await finishAction(page); await closePanel(page);
  await expect.poll(async () => (await current(page)).turn).toBe(3);
  expect(requests.map(body => body.text)).toEqual([source, ...waiting]);
  await expect(page.getByLabel("Queue status")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("rules-queued-outcome.png"), fullPage: !onPhone(page) });
  await verifyIsolation(page, state);
});

test("a rules clarification for an already drawn sword costs no turn and creates no effects", async ({ page }, info) => {
  const state = await prepare(page), requests: Body[] = [];
  await page.route("**/api/living-dungeon/journey", async route => { requests.push(route.request().postDataJSON()); await rulesReply(route); });
  await enter(page);
  const before = await saved(page);
  await compose(page, "Draw my sword");
  await expect(page.getByRole("heading", { name: "One thing to work out.", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your idea", exact: true })).toContainText("already drawn");
  expect(await saved(page)).toBe(before);
  expect((await current(page)).turn).toBe(0);
  expect(requests).toHaveLength(1);
  await expect(page.getByLabel("Room playback")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("rules-invalid-no-turn.png"), fullPage: !onPhone(page) });
  await verifyIsolation(page, state);
});

test("exact loose pickup uses the ordinary room animation and survives reload once", async ({ page }, info) => {
  const state = await prepare(page), requests: Body[] = [];
  await page.route("**/api/living-dungeon/journey", async route => { requests.push(route.request().postDataJSON()); await rulesReply(route); });
  await enter(page);
  const before = await saved(page);
  await compose(page, "Pick up the brass bell.");
  await finishAction(page); await closePanel(page);
  await expect.poll(async () => (await current(page)).turn).toBe(1);
  expect(requests).toHaveLength(1); expect(requests[0].save.entries).toHaveLength(0);
  const after = await current(page);
  expect(after.things.find(t => t.id === "bell")!.place).toBe("player");
  expect(after.things.find(t => t.id === "key")!.place).toBe("gary");
  expect(after.things.find(t => t.id === "milo")!.tags).toContain("bound");
  expect(after.garyPermission).toBe(false);
  expect(await saved(page)).not.toBe(before);
  await page.screenshot({ path: info.outputPath("fast-loose-pickup.png"), fullPage: !onPhone(page) });
  await page.reload(); await expect(scene(page)).toBeVisible();
  expect((await current(page)).turn).toBe(1); expect((await current(page)).things.find(t=>t.id==="bell")!.place).toBe("player");
  expect(requests).toHaveLength(1); await verifyIsolation(page, state);
});
