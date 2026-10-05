import { test, expect, type Page } from '@playwright/test';
import { GUIDE_SAVE_KEY, SAVE_KEY, newLivingSave } from '../../app/living-dungeon/journey/engine';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';
const room = (page: Page) => page.locator('[data-room-mode="immersive"]');
async function setup(page: Page, kind: 'standard' | 'webkit' | 'missing' | 'rejected' | 'standalone') {
  await page.addInitScript(({ raw, key, main, intro, kind }) => {
    localStorage.setItem(key, raw); localStorage.setItem(main, 'fullscreen-original-preserved');
    localStorage.setItem(intro, 'seen'); localStorage.setItem('delveworn-room-view-v1', 'room');
    let element: Element | null = null;
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => kind === 'webkit' ? null : element });
    Object.defineProperty(document, 'webkitFullscreenElement', { configurable: true, get: () => kind === 'webkit' ? element : null });
    const change = () => document.dispatchEvent(new Event(kind === 'webkit' ? 'webkitfullscreenchange' : 'fullscreenchange'));
    const activate = (target: HTMLElement) => { element = target; change(); };
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { configurable: true, value: kind === 'standard' || kind === 'rejected' ? function(this: HTMLElement) {
      if (kind === 'rejected') return Promise.reject(new Error('Fullscreen not allowed'));
      activate(this); return Promise.resolve();
    } : undefined });
    Object.defineProperty(HTMLElement.prototype, 'webkitRequestFullscreen', { configurable: true, value: kind === 'webkit' ? function(this: HTMLElement) { activate(this); } : undefined });
    const exit = () => { element = null; change(); return Promise.resolve(); };
    Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: kind === 'webkit' ? undefined : exit });
    Object.defineProperty(document, 'webkitExitFullscreen', { configurable: true, value: kind === 'webkit' ? exit : undefined });
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: kind === 'standalone' });
  }, { raw: JSON.stringify(newLivingSave()), key: GUIDE_SAVE_KEY, main: SAVE_KEY, intro: INTRODUCTION_KEY, kind });
  await page.route('**/api/living-dungeon/**', route => route.abort('blockedbyclient'));
  await page.goto('/living-dungeon/learn'); await expect(room(page)).toBeVisible();
  return page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
}
async function openView(page: Page) {
  const toggle = page.getByRole('button', { name: 'View controls', exact: true });
  if (await toggle.isVisible() && await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
}
async function unchanged(page: Page, original: string | null) {
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBe(original);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe('fullscreen-original-preserved');
}
for (const kind of ['standard', 'webkit'] as const) test(`${kind} fullscreen reflects browser entry and exit without leaving the room or changing a save`, async ({ page }) => {
  const original = await setup(page, kind);
  await openView(page);
  await page.getByRole('button', { name: 'Fullscreen', exact: true }).click();
  await expect(room(page)).toHaveAttribute('data-display-mode', 'fullscreen');
  await page.getByRole('button', { name: 'Exit fullscreen', exact: true }).click();
  await expect(room(page)).toHaveAttribute('data-display-mode', 'browser');
  await openView(page);
  await page.getByRole('button', { name: 'Fullscreen', exact: true }).click();
  await page.evaluate(kind => kind === 'webkit' ? (document as Document & { webkitExitFullscreen(): void }).webkitExitFullscreen() : document.exitFullscreen(), kind);
  await expect(page.getByRole('button', { name: 'Fullscreen', exact: true })).toBeVisible();
  await expect(room(page)).toBeVisible(); await unchanged(page, original);
});
for (const kind of ['missing', 'rejected'] as const) test(`${kind} fullscreen offers an honest Home Screen route and keeps the current game intact`, async ({ page }, info) => {
  const original = await setup(page, kind);
  await openView(page);
  await page.getByRole('button', { name: 'Fullscreen', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Play without browser bars' });
  await expect(dialog).toBeVisible(); await expect(dialog).toContainText('separate progress');
  await expect(dialog.getByRole('link', { name: 'Home Screen setup' })).toHaveAttribute('href', '/living-dungeon/install');
  await page.screenshot({ path: info.outputPath(`fullscreen-${kind}.png`) });
  await page.getByRole('button', { name: 'Keep playing here' }).click();
  await expect(dialog).not.toBeVisible(); await expect(room(page)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Fullscreen', exact: true })).toBeFocused();
  await unchanged(page, original);
});
test('Home Screen display avoids a misleading fullscreen toggle and Living Dungeon installs its own entry', async ({ page }) => {
  const original = await setup(page, 'standalone');
  await expect(room(page)).toHaveAttribute('data-display-mode', 'standalone');
  await expect(page.getByRole('button', { name: 'Fullscreen', exact: true })).toHaveCount(0);
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(1);
  const manifestPath = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifestPath).toBe('/living-dungeon/manifest.webmanifest');
  const response = await page.request.get(manifestPath!); expect(response.status()).toBe(200);
  const manifest = await response.json(); expect(manifest.start_url).toBe('/living-dungeon/install?launch=1'); expect(manifest.scope).toBe('/living-dungeon'); expect(manifest.display).toBe('standalone');
  // Manifest navigation scopes use path-prefix matching, including the legacy root route.
  const scope = new URL(manifest.scope, page.url());
  for (const path of ['/living-dungeon?view=room', '/living-dungeon/learn', '/living-dungeon/heart']) {
    const journey = new URL(path, page.url());
    expect(journey.origin).toBe(scope.origin);
    expect(journey.pathname.startsWith(scope.pathname), `${path} must remain inside the installed app`).toBe(true);
  }
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/);
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
  expect(await page.locator('meta[name="viewport"]').getAttribute('content')).not.toMatch(/user-scalable=no|maximum-scale=1/);
  await unchanged(page, original);
});
