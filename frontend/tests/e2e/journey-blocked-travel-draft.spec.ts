import { test, expect } from '@playwright/test';
import { GUIDE_SAVE_KEY, SAVE_KEY, newLivingSave } from '../../app/living-dungeon/journey/engine';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';

// This is an unsent idea, deliberately unrelated to the selected destination.
const draft = 'Actually, I want to ask Milo how he got caught.';

test('a blocked route keeps its explanation in Journey and preserves an unrelated draft without submitting it', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/living-dungeon/**', route => { requests++; return route.abort('blockedbyclient'); });
  await page.addInitScript(({ save, key, main, introduction }) => {
    localStorage.setItem(key, save);
    localStorage.setItem(main, 'blocked-travel-original-preserved');
    localStorage.setItem(introduction, 'seen');
    localStorage.setItem('delveworn-room-view-v1', 'room');
  }, { save: JSON.stringify(newLivingSave()), key: GUIDE_SAVE_KEY, main: SAVE_KEY, introduction: INTRODUCTION_KEY });
  await page.goto('/living-dungeon/learn');
  await expect(page.locator('[data-room-mode="immersive"]')).toBeVisible();
  const original = await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  const field = page.getByLabel('Describe your action and what you hope it will do.');
  await field.fill(draft);
  await page.getByRole('button', { name: 'Back to the room', exact: true }).click();
  await page.getByRole('button', { name: 'Journey', exact: true }).click();
  const route = page.getByRole('group', { name: 'Travel to Kevin’s Stores', exact: true });
  await expect(route).toContainText(/watched gate|watcher|Milo/i);
  await route.getByRole('button').click();
  await expect(route).toBeVisible();
  await expect(field).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBe(original);
  await page.getByRole('button', { name: 'Back to the room', exact: true }).click();
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(field).toHaveValue(draft);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe('blocked-travel-original-preserved');
  expect(requests).toBe(0);
});
