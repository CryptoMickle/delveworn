import { expect, test, type Page } from "@playwright/test";
import { restoreSave, type Save } from "../../app/living-dungeon/journey/engine";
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
const move = (page: Page, id: string) => page.locator(`button[data-quick-action="${id}"]`);

async function inspect(page: Page, id: string) {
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
  await expect(page.getByRole("heading", { name: "Milo Wrongturn", level: 3 })).toBeVisible();
  await expect(move(page, "gary-release")).toBeHidden();
  await expect.poll(() => committedTurns(page)).toBe(0);

  await inspect(page, "gary");
  await expect(page.getByRole("heading", { name: "Gary", level: 3, exact: true })).toBeVisible();
  await expect(page.getByText(/Promise to return it before you leave/)).toBeVisible();
  await closePanel(page);
  if (await move(page, "gary-release").isVisible()) {
    // Desktop inspections stay in the page until the player selects another thing.
    await inspect(page, "milo");
  }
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
