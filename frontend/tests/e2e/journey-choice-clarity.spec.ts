import { test, expect, type Page } from '@playwright/test';
import { restoreSave, travelProposal, newLivingSave } from '../../app/living-dungeon/journey/engine';
import { SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, GUIDE_SAVE_KEY, SIDE_SAVE_KEY, CAMPAIGN_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { heartSave, deeperLiftSave } from '../fixtures/heart-journey';
import { expandedSave, expandedStep } from '../fixtures/expanded-journey';

const keys = [SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, GUIDE_SAVE_KEY, SIDE_SAVE_KEY, CAMPAIGN_SAVE_KEY];
const stored = (page: Page) => page.evaluate(keys => Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])), keys);
async function seed(page: Page, values: Record<string, string>) {
  await page.addInitScript(values => {
    if (!sessionStorage.getItem('choice-clarity-seeded')) {
      for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
      sessionStorage.setItem('choice-clarity-seeded', 'yes');
    }
  }, values);
}
const earlier = (page: Page) => page.getByText('Earlier saved games', { exact: true });
test.beforeEach(async ({ page }) => {
  await page.route('**/api/living-dungeon/**', route => { throw new Error(`Entry must not call a game provider: ${route.request().url()}`); });
});

test('an empty archive offers one current journey and no invitations to start historical versions', async ({ page }, info) => {
  await page.goto('/living-dungeon/journeys');
  await expect(page.getByRole('heading', { name: 'Saved games', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Start your journey', exact: true })).toHaveAttribute('href', '/living-dungeon');
  await expect(earlier(page)).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Try The promises|test opening|Practise/ })).toHaveCount(0);
  const before = await stored(page); expect(Object.values(before).every(value => value === null)).toBe(true);
  await page.screenshot({ path: info.outputPath('new-player-saved-games.png'), fullPage: true });
  await page.getByRole('link', { name: 'Start your journey', exact: true }).click();
  await expect(page.getByLabel('The room as it is now')).toContainText('The Watch Room');
  expect(await stored(page)).toEqual(before);
});

for (const finished of [false, true]) test(`${finished ? 'completed' : 'active'} archived Heart journey opens its actual state without replacing any saved slot`, async ({ page }) => {
  const source = heartSave(finished ? 8 : 9), save = finished ? expandedStep(source, travelProposal(restoreSave(source)!, 4)) : source;
  const values: Record<string, string> = { [HEART_SAVE_KEY]: JSON.stringify(save), [SAVE_KEY]: 'earlier-protected', [EXPEDITION_SAVE_KEY]: 'expanded-protected', [DEEPER_SAVE_KEY]: 'deeper-protected', [GUIDE_SAVE_KEY]: 'practice-protected', [SIDE_SAVE_KEY]: 'side-protected' };
  await seed(page, values); await page.goto('/living-dungeon/journeys');
  await expect(page.getByRole('link', { name: 'Start your journey', exact: true })).toHaveAttribute('href', '/living-dungeon');
  await earlier(page).click();
  const before = await stored(page); expect(before).toEqual({ ...values, [CAMPAIGN_SAVE_KEY]: null });
  await page.getByRole('link', { name: 'Open saved heart journey', exact: true }).click();
  await expect(page.getByLabel('The room as it is now')).toContainText(finished ? 'The Old Lift' : 'The Broken Foundry');
  if (finished) await expect(page.getByRole('region', { name: 'Keep exploring after your ending' })).toBeVisible();
  expect(await stored(page)).toEqual(before);
  await page.reload(); await expect(page.getByLabel('The room as it is now')).toBeVisible(); expect(await stored(page)).toEqual(before);
});

test('historical saved routes remain accessible without creating current progress or altering their sources', async ({ page }) => {
  const values = { [SAVE_KEY]: JSON.stringify(newLivingSave()), [EXPEDITION_SAVE_KEY]: JSON.stringify(expandedSave('won', false)), [DEEPER_SAVE_KEY]: JSON.stringify(deeperLiftSave(true)), [GUIDE_SAVE_KEY]: 'practice-protected', [SIDE_SAVE_KEY]: 'side-protected' };
  await seed(page, values);
  for (const [label, path, room] of [['Open saved original four-room journey', '/living-dungeon/archive/original', 'The Watch Room'], ['Open saved echo and the supply alcove', '/living-dungeon/adventure', 'Echo’s Threshold'], ['Open saved below echo', '/living-dungeon/deeper', 'The Old Lift']] as const) {
    await page.goto('/living-dungeon/journeys');
    await expect(page.getByRole('link', { name: 'Start your journey', exact: true })).toBeVisible();
    await earlier(page).click();
    await page.getByRole('link', { name: label, exact: true }).click(); await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByLabel('The room as it is now')).toContainText(room);
    expect(await stored(page)).toEqual({ ...values, [HEART_SAVE_KEY]: null, [CAMPAIGN_SAVE_KEY]: null });
  }
});

test('unreadable archived progress stays protected and is never advertised as a fresh start', async ({ page }) => {
  await seed(page, { [HEART_SAVE_KEY]: 'unreadable-main-progress' }); await page.goto('/living-dungeon/journeys');
  await earlier(page).click();
  await page.getByRole('link', { name: 'Open saved heart journey', exact: true }).click();
  await expect(page.getByText(/saved data could not be read/).first()).toBeVisible();
  expect((await stored(page))[HEART_SAVE_KEY]).toBe('unreadable-main-progress');
});

test('blocked storage offers recovery wording instead of a promised new start', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked for test'); } }));
  await page.goto('/living-dungeon/journeys');
  await expect(page.getByRole('status')).toContainText('Some saved games could not be checked');
  await expect(page.getByRole('link', { name: 'Open Living Dungeon', exact: true })).toHaveAttribute('href', '/living-dungeon');
  await expect(page.getByRole('link', { name: /^Start / })).toHaveCount(0);
  await expect(earlier(page)).toHaveCount(0);
});

test('saved games fit larger text and narrow or landscape viewports', async ({ page }, info) => {
  await seed(page, { [SAVE_KEY]: 'original-kept', [HEART_SAVE_KEY]: 'heart-kept', [GUIDE_SAVE_KEY]: 'practice-kept' });
  await page.goto('/living-dungeon/journeys');
  await expect(page.getByRole('heading', { name: 'Saved games', exact: true })).toBeVisible();
  await earlier(page).click();
  for (const viewport of [{ width: 320, height: 700 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport); await page.addStyleTag({ content: 'html{font-size:200%!important}' });
    await expect(page.getByRole('link', { name: 'Start your journey', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: info.outputPath(`saved-games-large-text-${viewport.width}.png`), fullPage: true });
  }
});

test('desktop current opening shows the room sooner and presents its situation once', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium', 'Desktop header only.');
  await page.setViewportSize({ width: 1265, height: 712 }); await page.goto('/living-dungeon');
  const room = page.getByLabel('The room as it is now'); await expect(room).toBeVisible();
  const story = 'Milo whispers, “The inspector. Finally. Please look disappointed.” His chain is real. The role is yours to accept, refuse or replace with an idea of your own.';
  await expect(page.getByText(story, { exact: true })).toHaveCount(1);
  const box = await room.boundingBox(); expect(box?.y).toBeLessThan(350);
  await page.screenshot({ path: info.outputPath('compact-desktop-opening.png') });
});
