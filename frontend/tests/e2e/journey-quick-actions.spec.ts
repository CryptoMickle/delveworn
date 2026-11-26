import { expect, test, type Page } from "@playwright/test";
import { restoreSave, type Save } from "../../app/living-dungeon/journey/engine";
import { CAMPAIGN_SAVE_KEY, HEART_SAVE_KEY } from "../../app/living-dungeon/journey/save-keys";
import { newHeartSave } from "../../app/living-dungeon/journey/side-trip";

const shortJourney = [
  "gary-release", "open-door", "travel-1", "take-hammer", "repair-stores-door",
  "travel-2", "open-archive-door", "travel-3", "open-echo-door", "travel-4",
];

async function savedJourney(page: Page): Promise<Save | null> {
  const text = await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
  return text ? JSON.parse(text) : null;
}

async function committedTurns(page: Page): Promise<number> {
  return (await savedJourney(page))?.entries.length ?? 0;
}

test("a fresh Living Dungeon can reach the surface with local actions and resumes its ending", async ({ page }) => {
  const olderSave = JSON.stringify({ ...newHeartSave(), runId: "preserved-before-quick-actions" });
  await page.addInitScript(({ key, olderSave }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, olderSave);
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
  }, { key: HEART_SAVE_KEY, olderSave });
  const networkActions: string[] = [];
  await page.route("**/api/living-dungeon/**", route => {
    networkActions.push(new URL(route.request().url()).pathname);
    return route.abort();
  });

  await page.goto("/living-dungeon");
  const nextMoves = page.locator("[data-campaign-actions]");
  await expect(nextMoves).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);

  let sequenceSize = await committedTurns(page);
  for (const action of shortJourney) {
    const move = nextMoves.locator(`button[data-quick-action="${action}"]`);
    await expect(move).toBeEnabled();
    await move.click();
    sequenceSize += 1;
    await expect.poll(() => committedTurns(page)).toBe(sequenceSize);
  }

  const final = await savedJourney(page);
  expect(final).not.toBeNull();
  const world = final && restoreSave(final);
  expect(world?.won).toBe(true);
  expect(world?.room).toBe(3);
  expect(world?.things.find(thing => thing.id === "milo")?.tags).not.toContain("bound");
  const ending = nextMoves.getByRole("button", { name: "Read your ending" });
  await expect(ending).toBeVisible();
  await ending.click();
  await expect(page.getByLabel("What you leave behind", { exact: true })).toBeVisible();

  await page.reload();
  await expect(ending).toBeVisible();
  expect(await savedJourney(page)).toEqual(final);
  expect(await page.evaluate(key => localStorage.getItem(key), HEART_SAVE_KEY)).toBe(olderSave);
  expect(networkActions).toEqual([]);
});

test("an unavailable interpreter keeps the typed idea and leaves local progress playable", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/living-dungeon/**", route => {
    if (!route.request().url().endsWith("/journey")) return route.abort();
    requests++;
    return route.fulfill({ status: 503, body: "Unavailable in this test" });
  });

  await page.goto("/living-dungeon");
  const moves = page.locator("[data-campaign-actions]");
  await expect(moves).toBeVisible();
  const initial = await savedJourney(page);
  await moves.getByRole("button", { name: "Try your own idea" }).click();
  const idea = "Ask Gary who counts the key after his shift.";
  const editor = page.getByLabel("Describe your action and what you hope it will do.");
  await editor.fill(idea);
  await page.getByRole("button", { name: "Try this", exact: true }).click();
  await expect(page.getByRole("heading", { name: "No reply this time" })).toBeVisible();
  await expect(editor).toHaveValue(idea);
  expect(await savedJourney(page)).toEqual(initial);

  const close = page.getByRole("button", { name: "Close panel", exact: true });
  if (await close.isVisible()) await close.click();
  const release = moves.locator('[data-quick-action="gary-release"]');
  await expect(release).toBeEnabled();
  await release.click();
  await expect.poll(() => committedTurns(page)).toBe((initial?.entries.length ?? 0) + 1);
  expect(requests).toBe(1);
});
