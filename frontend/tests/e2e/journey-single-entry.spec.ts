import { expect, test, type Page } from '@playwright/test';
import { newLivingSave, restoreSave, type Save } from '../../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_SAVE_KEY, SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY, OPENING_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { wait } from '../fixtures/journey';
import { compose, finishAction } from './journey-navigation';

const keys = [CAMPAIGN_SAVE_KEY, SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY, OPENING_SAVE_KEY];
const room = (page: Page) => page.getByLabel('The room as it is now');
const stored = (page: Page) => page.evaluate(keys => Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])), keys);
async function setup(page: Page, entries: Record<string, string> = {}) {
  await page.addInitScript(entries => {
    if (!sessionStorage.getItem('single-journey-seeded')) {
      for (const [key, raw] of Object.entries(entries)) localStorage.setItem(key, raw);
      sessionStorage.setItem('single-journey-seeded', 'yes');
    }
    crypto.getRandomValues = ((a: Uint32Array) => { a.fill(0); return a; }) as typeof crypto.getRandomValues;
  }, entries);
  const requests: { save: Save; text: string }[] = [];
  await page.route('**/api/living-dungeon/**', async route => {
    if (!route.request().url().endsWith('/journey')) return route.abort('blockedbyclient');
    const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    requests.push(body);
    await route.fulfill({ json: { source: 'ai', proposal: wait, revision: world.turn, runId: world.runId, requestId: body.requestId } });
  });
  return requests;
}
async function home(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'The Living Dungeon · Experimental', exact: true }).click();
}

async function artwork(page: Page) {
  const loaded = await page.getByRole('main').evaluate(async root => {
    const sources = new Set<string>();
    const visibleImages = Array.from(root.querySelectorAll('img')).filter(image => image.getClientRects().length > 0 && getComputedStyle(image).visibility !== 'hidden');
    visibleImages.forEach(image => sources.add(image.currentSrc || image.src));
    root.querySelectorAll('svg image').forEach(image => { const href = image.getAttribute('href'); if (href) sources.add(href); });
    const painting = root.querySelector('[data-room-painting]');
    const background = painting ? getComputedStyle(painting).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] : undefined;
    if (background) sources.add(background);
    const results = await Promise.all([...sources].filter(Boolean).map(async src => {
      const image = new Image(); image.src = src;
      try { await image.decode(); return { src, loaded: image.naturalWidth > 0 }; }
      catch { return { src, loaded: false }; }
    }));
    await Promise.all(visibleImages.map(image => image.decode()));
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    return results;
  });
  expect(loaded.length).toBeGreaterThan(1);
  expect(loaded.filter(image => !image.loaded), 'decode room background, sprites and visible portraits before keeping visual evidence').toEqual([]);
}

test('a fresh player enters the full campaign directly without choosing a version', async ({ page }, info) => {
  const requests = await setup(page);
  await home(page);
  await expect(page.getByRole('link', { name: 'Saved games →', exact: true })).toHaveAttribute('href', '/living-dungeon/journeys');
  await expect(page.getByRole('link', { name: /Learn by trying|Try The promises|Open the test opening/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Start your journey', exact: true }).click();
  await expect(page).toHaveURL(/\/living-dungeon$/);
  await expect(room(page)).toContainText('The Watch Room');
  await expect(page.getByLabel('Your arrival', { exact: true })).toBeVisible();
  expect(Object.values(await stored(page)).every(raw => raw === null)).toBe(true);
  expect(requests).toHaveLength(0);
  await artwork(page);
  await page.screenshot({ path: info.outputPath('one-journey-fresh.png'), fullPage: false });
});

test('older progress is preserved and discoverable but never selects another game as the main entry', async ({ page }) => {
  const old = JSON.stringify(newLivingSave(), null, 2);
  const requests = await setup(page, { [SAVE_KEY]: old, [GUIDE_SAVE_KEY]: 'legacy-practice-kept' });
  await home(page);
  await page.getByRole('button', { name: 'Start your journey', exact: true }).click();
  await expect(page).toHaveURL(/\/living-dungeon$/); await expect(room(page)).toBeVisible();
  const before = await stored(page);
  expect(before[SAVE_KEY]).toBe(old); expect(before[CAMPAIGN_SAVE_KEY]).toBeNull();
  await page.goto('/living-dungeon/journeys');
  await expect(page.getByRole('heading', { name: 'Saved games', exact: true })).toBeVisible();
  await page.getByText('Earlier saved games', { exact: true }).click();
  await expect(page.locator('a[href="/living-dungeon/archive/original"]')).toBeVisible();
  await expect(page.locator('a[href="/living-dungeon/learn"]')).toBeVisible();
  await expect(page.locator('a[href="/living-dungeon/heart"]')).toHaveCount(0);
  expect(await stored(page)).toEqual(before); expect(requests).toHaveLength(0);
});

test('existing campaign wins the main entry when old and current saves both exist', async ({ page }) => {
  const campaign = JSON.stringify({ ...newCampaignSave(), runId: 'single-current-progress' }, null, 2);
  await setup(page, { [CAMPAIGN_SAVE_KEY]: campaign, [SAVE_KEY]: 'older-byte-exact-progress' });
  await home(page); await page.getByRole('button', { name: 'Continue your journey', exact: true }).click();
  await expect(page).toHaveURL(/\/living-dungeon$/); await expect(room(page)).toBeVisible();
  expect((await stored(page))[CAMPAIGN_SAVE_KEY]).toBe(campaign);
  expect((await stored(page))[SAVE_KEY]).toBe('older-byte-exact-progress');
});

test('unreadable campaign is protected and is never silently replaced by an older saved game', async ({ page }) => {
  await setup(page, { [CAMPAIGN_SAVE_KEY]: 'unreadable-current-progress', [SAVE_KEY]: JSON.stringify(newLivingSave()) });
  await home(page); await page.getByRole('button', { name: 'Continue your journey', exact: true }).click();
  await expect(page.getByText(/saved data could not be read/).first()).toBeVisible();
  const before = await stored(page);
  await compose(page, 'Wait while I look around.'); await finishAction(page);
  expect(await stored(page)).toEqual(before);
});

test('the campaign compatibility address reads the identical save without creating a second journey', async ({ page }) => {
  const campaign = JSON.stringify({ ...newCampaignSave(), runId: 'single-alias-progress' }, null, 2);
  await setup(page, { [CAMPAIGN_SAVE_KEY]: campaign, [SAVE_KEY]: 'old-original-kept' });
  await page.goto('/living-dungeon/campaign?view=room'); await expect(room(page)).toBeVisible();
  await expect(page.locator('[data-room-mode="immersive"]')).toBeVisible();
  const before = await stored(page);
  await page.goto('/living-dungeon'); await expect(room(page)).toBeVisible();
  expect(await stored(page)).toEqual(before); expect(before[CAMPAIGN_SAVE_KEY]).toBe(campaign);
  await page.reload(); await expect(room(page)).toBeVisible(); expect(await stored(page)).toEqual(before);
});

test('a first action at the canonical address writes only the campaign and the alias resumes that action', async ({ page }) => {
  const old = Object.fromEntries(keys.filter(key => key !== CAMPAIGN_SAVE_KEY).map(key => [key, `preserved-${key}`]));
  const requests = await setup(page, old);
  await page.goto('/living-dungeon'); await expect(room(page)).toBeVisible();
  await compose(page, 'Wait while I look around.'); await finishAction(page);
  expect(requests).toHaveLength(1); expect(requests[0].save.campaignVersion).toBe(1);
  const after = await stored(page), current = restoreSave(JSON.parse(after[CAMPAIGN_SAVE_KEY]!))!;
  expect(current.turn).toBe(1);
  for (const [key, value] of Object.entries(old)) expect(after[key]).toBe(value);
  await page.goto('/living-dungeon/campaign'); await expect(room(page)).toBeVisible();
  expect(await stored(page)).toEqual(after);
});

test('the saved-games archive has no historical start links and creates no save on an empty device', async ({ page }, info) => {
  const requests = await setup(page);
  await page.goto('/living-dungeon/journeys');
  await expect(page.getByRole('heading', { name: 'Saved games', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Start your journey', exact: true })).toHaveAttribute('href', '/living-dungeon');
  for (const suffix of ['heart', 'deeper', 'adventure', 'opening', 'learn', 'side-trip', 'archive/original']) {
    await expect(page.locator(`a[href="/living-dungeon/${suffix}"]`)).toHaveCount(0);
  }
  expect(Object.values(await stored(page)).every(raw => raw === null)).toBe(true); expect(requests).toHaveLength(0);
  await page.screenshot({ path: info.outputPath('empty-saved-games.png'), fullPage: true });
});

test('an explicit original archive action still writes its original slot and cannot alter the campaign', async ({ page }) => {
  const campaign = JSON.stringify({ ...newCampaignSave(), runId: 'current-protected-from-original' }, null, 2);
  const original = JSON.stringify({ ...newLivingSave(), runId: 'original-archive-action' });
  const requests = await setup(page, { [CAMPAIGN_SAVE_KEY]: campaign, [SAVE_KEY]: original, [GUIDE_SAVE_KEY]: 'old-practice-exact' });
  await page.goto('/living-dungeon/archive/original'); await expect(room(page)).toBeVisible();
  await compose(page, 'Wait beside Gary.'); await finishAction(page);
  expect(requests).toHaveLength(1); expect(requests[0].save.campaignVersion).toBeUndefined();
  const after = await stored(page);
  expect(restoreSave(JSON.parse(after[SAVE_KEY]!))!.turn).toBe(1);
  expect(after[CAMPAIGN_SAVE_KEY]).toBe(campaign); expect(after[GUIDE_SAVE_KEY]).toBe('old-practice-exact');
  await page.reload(); await expect(room(page)).toBeVisible(); expect(await stored(page)).toEqual(after);
});
