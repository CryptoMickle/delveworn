import { test, expect, type Page, type Locator } from '@playwright/test';
import { GUIDE_SAVE_KEY, SAVE_KEY, newLivingSave, restoreSave } from '../../app/living-dungeon/journey/engine';
import { effect, proposal } from '../fixtures/journey';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';

const room = (page: Page) => page.locator('[data-room-mode="immersive"]');
const painting = (page: Page) => page.locator('[data-room-painting]');
const draft = (page: Page) => page.getByLabel('Describe your action and what you hope it will do.');
const readSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
const actionNames = ['Start voice play', 'Write', 'Things', 'Journal', 'Journey'];
async function install(page: Page, seen = true, installed = false) {
  if (installed) await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { configurable: true, value: true }));
  await page.addInitScript(({ raw, guide, main, intro, seen }) => {
    if (localStorage.getItem('landscape-test-seeded')) return;
    localStorage.setItem('landscape-test-seeded', '1');
    localStorage.setItem(guide, raw);
    localStorage.setItem(main, 'landscape-original-preserved');
    localStorage.setItem('delveworn-room-view-v1', 'room');
    if (seen) localStorage.setItem(intro, 'seen');
  }, { raw: JSON.stringify(newLivingSave()), guide: GUIDE_SAVE_KEY, main: SAVE_KEY, intro: INTRODUCTION_KEY, seen });
  await page.route('**/api/living-dungeon/**', route => route.abort('blockedbyclient'));
  await page.goto('/living-dungeon/learn');
  await expect(room(page)).toBeVisible();
}
async function inside(page: Page, locator: Locator) {
  await expect(locator).toBeVisible();
  const rect = await locator.boundingBox(), viewport = page.viewportSize()!;
  expect(rect).not.toBeNull();
  expect(rect!.x).toBeGreaterThanOrEqual(-1);
  expect(rect!.y).toBeGreaterThanOrEqual(-1);
  expect(rect!.x + rect!.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(rect!.y + rect!.height).toBeLessThanOrEqual(viewport.height + 1);
}
async function closePanel(page: Page) {
  await page.getByRole('button', { name: 'Back to the room', exact: true }).click();
}
async function noOverlap(page: Page) {
  const rects = await Promise.all(actionNames.map(async name => {
    const button = page.getByRole('button', { name, exact: true });
    await inside(page, button);
    return { name, rect: (await button.boundingBox())! };
  }));
  for (let a = 0; a < rects.length; a++) for (let b = a + 1; b < rects.length; b++) {
    const one = rects[a], two = rects[b];
    const width = Math.min(one.rect.x + one.rect.width, two.rect.x + two.rect.width) - Math.max(one.rect.x, two.rect.x);
    const height = Math.min(one.rect.y + one.rect.height, two.rect.y + two.rect.height) - Math.max(one.rect.y, two.rect.y);
    expect(width <= 1 || height <= 1, `${one.name} and ${two.name} must not overlap`).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
}

for (const installed of [false, true]) for (const [width, height] of [[667, 375], [844, 390], [844, 320], [1280, 591]]) {
  test(`${installed ? 'installed' : 'browser'} landscape ${width}x${height} uses the available room area and keeps actions visible`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await install(page, true, installed);
    const safe = installed ? { left: 44, right: 44, top: 0, bottom: 21 } : { left: 0, right: 0, top: 0, bottom: 0 };
    if (installed) {
      await page.addStyleTag({ content: '[data-room-mode="immersive"] { --room-safe-left:44px; --room-safe-right:44px; --room-safe-top:0px; --room-safe-bottom:21px; }' });
      await expect(room(page)).toHaveAttribute('data-display-mode', 'standalone');
    }
    // Geometry can settle before remote artwork arrives. Verify decoded art
    // before keeping the screenshot as visual evidence.
    const artwork = await room(page).evaluate(async root => {
      const sources = new Set<string>();
      root.querySelectorAll('img').forEach(image => sources.add(image.currentSrc || image.src));
      root.querySelectorAll('svg image').forEach(image => { const href = image.getAttribute('href'); if (href) sources.add(href); });
      const painting = root.querySelector('[data-room-painting]');
      const background = painting ? getComputedStyle(painting).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] : undefined;
      if (background) sources.add(background);
      return Promise.all([...sources].filter(Boolean).map(async src => {
        const image = new Image(); image.src = src;
        try { await image.decode(); return { src, loaded: image.naturalWidth > 0 }; }
        catch { return { src, loaded: false }; }
      }));
    });
    expect(artwork.length).toBeGreaterThan(1);
    expect(artwork.filter(image => !image.loaded), 'room artwork must load before visual approval').toEqual([]);
    await page.screenshot({ path: info.outputPath(`landscape-${width}-${height}.png`) });
    const rect = (await painting(page).boundingBox())!;
    const toolbar = (await room(page).locator(':scope > header').boundingBox())!;
    const sceneHeader = (await page.locator('[data-room-canvas] > div').first().boundingBox())!;
    // Desktop browser scrollbar gutters can reduce the actual grid width.
    // Measure the room column up to the rail instead of assuming innerWidth.
    const availableWidth = toolbar.x - safe.left;
    const availableHeight = height - safe.top - safe.bottom - sceneHeader.height;
    const maximumHeight = Math.min(availableWidth / 1.5, availableHeight);
    await info.attach('layout-metrics', { body: JSON.stringify({ viewport: page.viewportSize(), installed, safe, painting: rect, toolbar, sceneHeader, maximumHeight, occupancy: rect.height / maximumHeight }), contentType: 'application/json' });
    await inside(page, painting(page));
    expect(toolbar.width, 'the HUD must sit beside the room rather than taking another full-width row').toBeLessThanOrEqual(width * .34);
    expect(sceneHeader.height, 'room name and turn must not create a tall header').toBeLessThanOrEqual(44);
    expect(rect.height / maximumHeight, 'use at least 90% of the naturally fitting room height').toBeGreaterThanOrEqual(.9);
    expect(rect.width / rect.height, 'retain the complete natural room instead of cropping or stretching it').toBeCloseTo(1.5, 2);
    // Narrow safe-area layouts can be width-limited; permit only their natural
    // centered letterbox, not a separate toolbar or camera row above the room.
    const naturalLetterbox = Math.max(0, (availableHeight - maximumHeight) / 2);
    expect(rect.y).toBeLessThanOrEqual(safe.top + sceneHeader.height + naturalLetterbox + 2);
    expect(rect.x).toBeGreaterThanOrEqual(safe.left - 1);
    expect(rect.y + rect.height).toBeLessThanOrEqual(height - safe.bottom + 1);
    expect(rect.x + rect.width).toBeLessThanOrEqual(toolbar.x + 1);
    expect(toolbar.x + toolbar.width).toBeLessThanOrEqual(width - safe.right + 1);
    for (const name of actionNames) {
      const button = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
      expect(button.x).toBeGreaterThanOrEqual(safe.left - 1);
      expect(button.x + button.width).toBeLessThanOrEqual(width - safe.right + 1);
      expect(button.y + button.height).toBeLessThanOrEqual(height - safe.bottom + 1);
    }
    for (const id of ['gary', 'milo', 'door', 'torch']) {
      const target = painting(page).locator(`[data-scene-target="${id}"]`);
      await inside(page, target);
      expect(await target.evaluate(element => {
        const rect = element.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return !!hit && element.contains(hit);
      }), `${id} must remain directly tappable in the fitted room`).toBe(true);
    }
    await noOverlap(page);
    expect(await page.locator('[data-room-information]').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'room context must wrap inside the landscape rail').toBe(true);
    await inside(page, page.getByRole('button', { name: 'Help and options', exact: true }));
    const view = page.getByRole('button', { name: 'View controls', exact: true });
    await inside(page, view);
    await view.click();
    for (const name of ['Zoom in', 'Show the whole room', 'Zoom out', 'Page view']) await inside(page, page.getByRole('button', { name, exact: true }));
    if (!installed) await inside(page, page.getByRole('button', { name: 'Fullscreen', exact: true }));
    await page.getByRole('button', { name: 'Show the whole room', exact: true }).click();
    await view.click();
    const original = await readSave(page);
    await page.locator('[data-room-information] summary').click();
    const material = page.getByRole('group', { name: 'More materials in this room', exact: true }).getByRole('button').first();
    await material.scrollIntoViewIfNeeded();
    await inside(page, material);
    const materialName = (await material.locator('span').innerText()).split('\n')[0];
    expect(await page.locator('[data-room-information]').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await material.click();
    await expect(page.getByRole('region', { name: 'Look closer', exact: true })).toContainText(materialName);
    await closePanel(page);
    expect(await readSave(page)).toBe(original);
  });
}

test('rotating the room and its panels retains the unsent idea and every saved world', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await install(page);
  const original = await readSave(page);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await draft(page).fill('Ask Gary whether he would help Milo leave quietly.');
  await page.setViewportSize({ width: 844, height: 390 });
  await inside(page, page.getByRole('button', { name: 'Back to the room', exact: true }));
  await draft(page).scrollIntoViewIfNeeded();
  await inside(page, draft(page));
  await expect(draft(page)).toHaveValue('Ask Gary whether he would help Milo leave quietly.');
  const submit = page.getByRole('button', { name: 'Try this', exact: true });
  await submit.scrollIntoViewIfNeeded();
  await inside(page, submit);
  await page.screenshot({ path: info.outputPath('landscape-write.png') });
  await closePanel(page);
  for (const name of ['Things', 'Journal', 'Journey']) {
    await page.getByRole('button', { name, exact: true }).click();
    await inside(page, page.getByRole('button', { name: 'Back to the room', exact: true }));
    await closePanel(page);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await noOverlap(page);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(draft(page)).toHaveValue('Ask Gary whether he would help Milo leave quietly.');
  expect(await readSave(page)).toBe(original);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe('landscape-original-preserved');
});

test('short landscape keeps introduction navigation and enlarged-text panels reachable', async ({ page }, info) => {
  await page.setViewportSize({ width: 667, height: 320 });
  await install(page, false);
  const original = await readSave(page);
  const introduction = page.getByRole('region', { name: 'How to play', exact: true });
  await inside(page, introduction);
  for (let step = 0; step < 2; step++) {
    const next = introduction.getByRole('button', { name: 'Continue introduction', exact: true });
    await inside(page, next);
    await next.click();
  }
  const start = introduction.getByRole('button', { name: 'Start playing', exact: true });
  await inside(page, start);
  await start.click();
  await page.addStyleTag({ content: 'html {font-size: 200% !important;}' });
  for (const name of actionNames) {
    const button = page.getByRole('button', { name, exact: true });
    await button.scrollIntoViewIfNeeded();
    await inside(page, button);
    expect(await button.evaluate(el => el.scrollWidth <= el.clientWidth + 1), `${name} must remain readable at 200% text`).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(667);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await inside(page, page.getByRole('button', { name: 'Back to the room', exact: true }));
  await draft(page).fill('Ask Gary about the iron key.');
  const submit = page.getByRole('button', { name: 'Try this', exact: true });
  await submit.scrollIntoViewIfNeeded();
  await inside(page, submit);
  await page.screenshot({ path: info.outputPath('landscape-large-text-panel.png') });
  await closePanel(page);
  expect(await readSave(page)).toBe(original);
});


test('a short landscape action leaves playback controls and its result reachable', async ({ page }, info) => {
  await page.setViewportSize({ width: 844, height: 320 });
  await install(page);
  let requests = 0;
  await page.route('**/api/living-dungeon/journey', async route => {
    requests++;
    const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    await route.fulfill({ json: { source: 'ai', proposal: proposal([effect({ target: 'gary', text: 'The key stays with me until we agree on a fair exchange.' })]), revision: world.turn, runId: world.runId, requestId: body.requestId } });
  });
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await draft(page).fill('Gary, could you lend me the key?');
  await draft(page).press('Enter');
  const playback = page.getByLabel('Room playback');
  await expect(playback).toBeVisible();
  const done = playback.getByRole('button', { name: 'Done', exact: true });
  await done.scrollIntoViewIfNeeded();
  await inside(page, done);
  await done.click();
  const result = page.getByRole('region', { name: 'What matters now', exact: true });
  await expect(result).toContainText('The key stays with me');
  await inside(page, result);
  await noOverlap(page);
  await page.screenshot({ path: info.outputPath('landscape-result.png') });
  expect(requests).toBe(1);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe('landscape-original-preserved');
});

test('a simulated mobile keyboard keeps the writing panel inside the visual viewport without losing the draft', async ({ page }, info) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await install(page);
  const original = await readSave(page);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await draft(page).fill('Offer to help Gary in exchange for the key.');
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperties(viewport, { height: { configurable: true, get: () => 220 }, offsetTop: { configurable: true, get: () => 40 }, scale: { configurable: true, get: () => 1 } });
    viewport.dispatchEvent(new Event('resize'));
  });
  await expect.poll(async () => (await room(page).boundingBox())?.height).toBe(220);
  expect((await room(page).boundingBox())!.y).toBe(40);
  const panel = page.getByRole('region', { name: 'Your idea', exact: true });
  const panelBox = (await panel.boundingBox())!;
  expect(panelBox.y).toBeGreaterThanOrEqual(40);
  expect(panelBox.y + panelBox.height).toBeLessThanOrEqual(261);
  const submit = page.getByRole('button', { name: 'Try this', exact: true });
  await submit.scrollIntoViewIfNeeded();
  const submitBox = (await submit.boundingBox())!;
  expect(submitBox.y).toBeGreaterThanOrEqual(40);
  expect(submitBox.y + submitBox.height).toBeLessThanOrEqual(261);
  await inside(page, page.getByRole('button', { name: 'Back to the room', exact: true }));
  await page.screenshot({ path: info.outputPath('landscape-keyboard-viewport.png') });
  // Pinch zoom must not resize the game to a tiny visual viewport.
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport!, 'scale', { configurable: true, get: () => 2 });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  await expect.poll(async () => (await room(page).boundingBox())?.height).toBe(390);
  expect((await room(page).boundingBox())!.y).toBe(0);
  await expect(draft(page)).toHaveValue('Offer to help Gary in exchange for the key.');
  expect(await readSave(page)).toBe(original);
});

test('landscape View options yield to writing and inspection, close with Escape, and keep fullscreen help usable', async ({ page }, info) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => {
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { configurable: true, value: undefined });
    Object.defineProperty(HTMLElement.prototype, 'webkitRequestFullscreen', { configurable: true, value: undefined });
  });
  await install(page);
  const original = await readSave(page);
  const view = page.getByRole('button', { name: 'View controls', exact: true });
  const back = page.getByRole('button', { name: 'Back to the room', exact: true });
  await view.click();
  await expect(view).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(view).toHaveAttribute('aria-expanded', 'false');
  await draft(page).fill('Ask Gary whether he needs help with the watch.');
  await inside(page, back);
  await back.click(); // A visible header must also receive the pointer, without a View dropdown covering it.
  await view.click();
  await page.getByRole('button', { name: 'Inspect Gary', exact: true }).click();
  await expect(view).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('region', { name: 'Look closer', exact: true })).toBeVisible();
  await back.click();
  await view.click();
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(room(page)).toHaveCSS('--room-zoom', '1.25');
  await page.getByRole('button', { name: 'Show the whole room', exact: true }).click();
  await expect(room(page)).toHaveCSS('--room-zoom', '1');
  await page.keyboard.press('Escape');
  await expect(view).toHaveAttribute('aria-expanded', 'false');
  await expect(view).toBeFocused();
  await view.click();
  await page.getByRole('button', { name: 'Fullscreen', exact: true }).click();
  const help = page.getByRole('dialog', { name: 'Play without browser bars' });
  await expect(help).toBeVisible();
  const keepPlaying = help.getByRole('button', { name: 'Keep playing here', exact: true });
  await keepPlaying.scrollIntoViewIfNeeded();
  await inside(page, keepPlaying);
  await page.screenshot({ path: info.outputPath('landscape-fullscreen-help.png') });
  await keepPlaying.click();
  await expect(help).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Fullscreen', exact: true })).toBeFocused();
  await expect(view).toHaveAttribute('aria-expanded', 'true');
  await page.setViewportSize({ width: 390, height: 844 });
  const portraitView = room(page).locator('button[aria-label="View controls"]');
  await expect(portraitView).not.toBeVisible();
  await expect(portraitView).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(draft(page)).toHaveValue('Ask Gary whether he needs help with the watch.');
  expect(await readSave(page)).toBe(original);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe('landscape-original-preserved');
});
