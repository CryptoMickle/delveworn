import { test, expect, type Page, type Locator } from '@playwright/test';
import { GUIDE_SAVE_KEY, SAVE_KEY, newLivingSave, restoreSave } from '../../app/living-dungeon/journey/engine';
import { effect, proposal } from '../fixtures/journey';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';

const room = (page: Page) => page.locator('[data-room-mode="immersive"]');
const painting = (page: Page) => page.locator('[data-room-painting]');
const draft = (page: Page) => page.getByLabel('Describe your action and what you hope it will do.');
const readSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
const actionNames = ['Start voice play', 'Write', 'Things', 'Journal', 'Journey'];
async function install(page: Page, seen = true) {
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

for (const [width, height, minimumPaintingHeight] of [[667, 375, 220], [844, 390, 235], [844, 320, 170]]) {
  test(`landscape ${width}x${height} gives the room useful height and keeps actions visible`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await install(page);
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
    const rect = await painting(page).boundingBox();
    await info.attach('layout-metrics', { body: JSON.stringify({ viewport: page.viewportSize(), painting: rect }), contentType: 'application/json' });
    await inside(page, painting(page));
    expect(rect!.height).toBeGreaterThanOrEqual(minimumPaintingHeight);
    await noOverlap(page);
    expect(await page.locator('[data-room-information]').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'room context must wrap inside the landscape rail').toBe(true);
    for (const name of ['Help and options', 'Fullscreen', 'Show the whole room']) await inside(page, page.getByRole('button', { name, exact: true }));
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
