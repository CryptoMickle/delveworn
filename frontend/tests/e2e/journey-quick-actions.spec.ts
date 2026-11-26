import { expect, test, type Page } from "@playwright/test";
import { restoreSave, type Save } from "../../app/living-dungeon/journey/engine";
import { garyQuickProposal } from "../../app/living-dungeon/journey/quick-actions";
import { CAMPAIGN_SAVE_KEY, HEART_SAVE_KEY } from "../../app/living-dungeon/journey/save-keys";
import { newHeartSave } from "../../app/living-dungeon/journey/side-trip";
import { closePanel, openPanel } from "./journey-navigation";

async function savedJourney(page: Page): Promise<Save | null> {
  const text = await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
  return text ? JSON.parse(text) : null;
}

async function committedTurns(page: Page): Promise<number> {
  return (await savedJourney(page))?.entries.length ?? 0;
}

const room = (page: Page) => page.getByRole("region", { name: "The room as it is now" });
const move = (page: Page, id: string) => page.getByRole("button").and(page.locator(`[data-quick-action="${id}"]`));
const conversation = (page: Page, who?: string) => page.getByRole("dialog", { name: who ? `Conversation with ${who}` : /^Conversation with / });

async function closeConversation(page: Page) {
  const dialog = conversation(page);
  if (await dialog.isVisible()) {
    await dialog.getByRole("button", { name: "Back to room", exact: true }).click();
    await expect(dialog).toBeHidden();
  }
}

async function inspect(page: Page, id: string) {
  await closeConversation(page);
  await closePanel(page);
  const target = id === "stores-door"
    ? room(page).getByRole("button", { name: "Examine loading ramp", exact: true })
    : room(page).locator(`[data-scene-target="${id}"]`);
  await expect(target).toBeVisible();
  // Activate what the player chose, even when two small objects share the same
  // rendered footprint. Keyboard activation also exercises discoverable controls.
  await target.press("Enter");
}

async function chooseMove(page: Page, id: string) {
  const turns = await committedTurns(page);
  const button = move(page, id);
  await expect(button).toBeEnabled();
  await button.click();
  await expect.poll(() => committedTurns(page)).toBe(turns + 1);
  await closeConversation(page);
  const done = page.getByLabel("Room playback").getByRole("button", { name: "Done", exact: true });
  if (await done.isVisible()) await done.click();
  await expect(page.locator("[data-quick-action]:visible")).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const random = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = new Proxy(random, {
      apply(target, receiver, [array]) {
        if (array instanceof Uint32Array) {
          array.fill(0);
          return array;
        }
        return Reflect.apply(target, receiver, [array]);
      },
    });
  });
});

test("Living Dungeon lets players discover local actions by inspecting people and supplies", async ({ page }) => {
  const olderSave = JSON.stringify({ ...newHeartSave(), runId: "preserved-before-quick-actions" });
  await page.addInitScript(({ key, olderSave }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, olderSave);
  }, { key: HEART_SAVE_KEY, olderSave });
  const networkActions: string[] = [];
  await page.route("**/api/living-dungeon/**", route => {
    networkActions.push(new URL(route.request().url()).pathname);
    return route.abort();
  });

  await page.goto("/living-dungeon");
  await expect(room(page)).toBeVisible();
  await expect(page.locator("[data-quick-action]:visible")).toHaveCount(0);

  await inspect(page, "milo");
  await expect(conversation(page, "Milo Wrongturn")).toBeVisible();
  await expect(move(page, "gary-release")).toBeHidden();
  await expect.poll(() => committedTurns(page)).toBe(0);

  await inspect(page, "gary");
  await expect(conversation(page, "Gary")).toBeVisible();
  await expect(conversation(page, "Gary").getByText(/Promise to return it before you leave/)).toBeVisible();
  await closeConversation(page);
  await expect(move(page, "gary-release")).toBeHidden();

  await inspect(page, "gary");
  await chooseMove(page, "gary-release");
  await expect(page.locator("[data-campaign-status]").getByRole("status")).toContainText(/keeps the key|you can keep the key/i);
  await inspect(page, "gary");
  await chooseMove(page, "open-door");
  await openPanel(page, "travel");
  await page.getByRole("group", { name: /Travel to Kevin’s Stores/ }).getByRole("button", { name: /Kevin’s Stores/ }).click();
  await expect.poll(() => committedTurns(page)).toBe(3);

  await inspect(page, "kevin");
  await expect(move(page, "borrow-hammer")).toContainText(/return/i);
  await chooseMove(page, "borrow-hammer");
  await inspect(page, "stores-door");
  await expect(move(page, "repair-stores-door-stores-boards")).toBeHidden();
  await inspect(page, "stores-boards");
  await chooseMove(page, "take-stores-boards");
  await inspect(page, "stores-door");
  await expect(page.getByText(/The fitted part stays here/)).toBeVisible();
  await chooseMove(page, "repair-stores-door-stores-boards");

  await inspect(page, "kevin");
  await expect(page.getByRole("button", { name: "Accept the thank-you hammer" })).toBeHidden();
  await chooseMove(page, "return-hammer");
  await inspect(page, "kevin");
  const gift = page.getByRole("button", { name: "Accept the thank-you hammer" });
  await expect(gift).toBeVisible();
  const turnsBeforeGift = await committedTurns(page);
  await gift.click();
  await expect.poll(() => committedTurns(page)).toBe(turnsBeforeGift + 1);

  const final = await savedJourney(page);
  expect(final).not.toBeNull();
  const world = final && restoreSave(final);
  expect(world?.room).toBe(1);
  expect(world?.things.find(thing => thing.id === "milo")?.tags).not.toContain("bound");
  expect(world?.things.find(thing => thing.id === "stores-door")?.tags).not.toContain("broken");
  expect(world?.things.find(thing => thing.id === "hammer")?.place).toBe("player");
  expect(world?.living?.debts).toEqual(expect.arrayContaining([expect.objectContaining({
    person: "kevin", condition: "return-item", item: "hammer", status: "kept",
  })]));
  expect(world?.living?.gifts?.hammer?.from).toBe("kevin");

  await page.reload();
  await expect(room(page)).toBeVisible();
  await expect(page.locator("[data-quick-action]:visible")).toHaveCount(0);
  expect(await savedJourney(page)).toEqual(final);
  expect(await page.evaluate(key => localStorage.getItem(key), HEART_SAVE_KEY)).toBe(olderSave);
  expect(networkActions).toEqual([]);
});

test("selecting Gary opens a close portrait conversation and keeps his reply in view", async ({ page, hasTouch }) => {
  const networkActions: string[] = [];
  await page.route("**/api/living-dungeon/**", route => {
    networkActions.push(new URL(route.request().url()).pathname);
    return route.abort();
  });
  await page.goto("/living-dungeon");
  await expect(room(page)).toBeVisible();
  const before = await savedJourney(page);
  const gary = room(page).locator('[data-scene-target="gary"]');
  const dialog = conversation(page, "Gary");
  await expect(dialog).toBeHidden();

  if (hasTouch) await gary.tap();
  else await gary.press("Enter");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("img", { name: "Portrait of Gary", exact: true })).toBeVisible();
  await expect.poll(() => dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
  expect(await savedJourney(page)).toEqual(before);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(gary).toBeFocused();

  await gary.press("Enter");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Back to room", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(gary).toBeFocused();
  expect(await savedJourney(page)).toEqual(before);
  await expect(page.locator("[data-quick-action]:visible")).toHaveCount(0);

  await gary.press("Enter");
  await expect(dialog).toBeVisible();
  await dialog.locator('button[data-quick-action="gary-release"]').click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("status")).toContainText(/keeps the key|you can keep the key/i);
  await expect.poll(() => committedTurns(page)).toBe(1);
  await closeConversation(page);
  await expect(gary).toBeFocused();
  expect(networkActions).toEqual([]);
});

test("closing a character conversation prevents a late reply and keeps the typed draft", async ({ page }) => {
  let releaseReply = () => {};
  const replyDelay = new Promise<void>(resolve => { releaseReply = resolve; });
  let received = false;
  let delivered = false;
  let cancelled = false;
  const errors: string[] = [];
  const endpoint = "**/api/living-dungeon/journey";
  page.on("pageerror", error => errors.push(error.message));
  page.on("requestfailed", request => {
    if (request.url().endsWith("/api/living-dungeon/journey")) cancelled = true;
  });
  await page.route(endpoint, async route => {
    const body = route.request().postDataJSON();
    const world = restoreSave(body.save);
    const proposal = world && garyQuickProposal(world, "release");
    expect(proposal).not.toBeNull();
    expect(body.conversation.selected).toBe("gary");
    received = true;
    await replyDelay;
    try {
      await route.fulfill({ json: {
        source: "ai", proposal, runId: body.save.runId, revision: world!.turn,
        requestId: body.requestId, firstAction: body.text, queuedActions: [],
      } });
    } catch (error) {
      if (!cancelled) throw error;
    } finally {
      delivered = true;
    }
  });
  try {
    await page.goto("/living-dungeon");
    await expect(room(page)).toBeVisible();
    const before = await savedJourney(page);
    await inspect(page, "gary");
    const dialog = conversation(page, "Gary");
    await dialog.getByRole("button", { name: "Say something else", exact: true }).click();
    const draft = "Gary, will you leave your post long enough to undo Milo’s chain?";
    await dialog.getByLabel("Describe your action and what you hope it will do.").fill(draft);
    await dialog.getByRole("button", { name: "Try this", exact: true }).click();
    await expect.poll(() => received).toBe(true);

    await closeConversation(page);
    await inspect(page, "milo");
    const milo = conversation(page, "Milo Wrongturn");
    await expect(milo).toBeVisible();
    releaseReply();
    await expect.poll(() => delivered).toBe(true);
    await expect.poll(() => cancelled).toBe(true);
    await expect(milo.getByRole("status")).toBeEmpty();
    expect(await savedJourney(page)).toEqual(before);

    await closeConversation(page);
    await openPanel(page, "rook");
    await expect(page.getByLabel("Describe your action and what you hope it will do.")).toHaveValue(draft);
    expect(errors).toEqual([]);
  } finally {
    releaseReply();
  }
});

test("an unavailable interpreter preserves the draft and leaves inspected actions playable", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/living-dungeon/**", route => {
    if (!route.request().url().endsWith("/journey")) return route.abort();
    requests++;
    return route.fulfill({ status: 503, body: "Unavailable in this test" });
  });

  await page.goto("/living-dungeon");
  await expect(room(page)).toBeVisible();
  const initial = await savedJourney(page);
  await openPanel(page, "rook");
  const idea = "Ask Gary who counts the key after his shift.";
  const editor = page.getByLabel("Describe your action and what you hope it will do.");
  await editor.fill(idea);
  await page.getByRole("button", { name: "Try this", exact: true }).click();
  await expect(page.getByRole("heading", { name: "No reply this time" })).toBeVisible();
  await expect(editor).toHaveValue(idea);
  expect(await savedJourney(page)).toEqual(initial);

  await inspect(page, "gary");
  await chooseMove(page, "gary-release");
  expect(requests).toBe(1);
});

test("combat choices appear after an actual confrontation and work locally", async ({ page }) => {
  const networkActions: string[] = [];
  await page.route("**/api/living-dungeon/**", route => {
    networkActions.push(new URL(route.request().url()).pathname);
    return route.abort();
  });
  await page.goto("/living-dungeon");
  await expect(room(page)).toBeVisible();
  const combat = page.locator("[data-combat-moves]");
  await expect(combat).toBeHidden();

  await inspect(page, "gary");
  await page.getByRole("button", { name: "Attack Gary", exact: true }).click();
  await expect(combat).toBeVisible();
  await expect(combat).toContainText(/Gary[\s\S]+HP/);

  for (const action of ["guard", "disarm"]) {
    const before = await committedTurns(page);
    const button = combat.locator(`[data-quick-action="${action}"]`);
    await expect(button).toBeEnabled();
    await button.click();
    await expect.poll(() => committedTurns(page)).toBe(before + 1);
  }
  expect(networkActions).toEqual([]);
});
