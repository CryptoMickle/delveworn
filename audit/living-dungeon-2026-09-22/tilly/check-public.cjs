const { webkit, devices, expect } = require('../../../frontend/node_modules/@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');
(async () => {
  const browser = await webkit.launch();
  const context = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await context.newPage();
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto('https://delveworn.app/living-dungeon/learn');
    const talk = page.getByRole('button', { name: '🎙 Tell Tilly', exact: true });
    await expect(talk).toBeInViewport();
    await page.waitForLoadState('networkidle');
    await talk.click();
    await expect(page.getByRole('heading', { name: 'With Tilly', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tilly', exact: true })).toBeVisible();
    await page.screenshot({ path: path.join(__dirname, 'public-mobile.png'), scale: 'css' });
    await page.goto('https://delveworn.app/living-dungeon/tutorial');
    const portrait = page.locator('img[alt="Tilly, your fairy companion"]');
    await expect(portrait).toBeVisible();
    await expect.poll(() => portrait.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.getByText('First, meet the prisoner and his guard. Then give Tilly a rule for the rescue.', { exact: true })).toBeVisible();
    expect(await page.locator('body').innerText()).not.toMatch(/\bRook\b/);
    expect(errors).toEqual([]);
    const report = { date: new Date().toISOString(), mobilePanel: 'With Tilly', tutorialPortrait: 'Tilly, your fairy companion', errors, isolation: 'New temporary browser context; no game actions or AI requests.' };
    await fs.writeFile(path.join(__dirname, 'public-check.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
  } finally { await context.close(); await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
