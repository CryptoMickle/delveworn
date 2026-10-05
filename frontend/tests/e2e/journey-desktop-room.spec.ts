import { test, expect, type Page, type Locator, type Route } from '@playwright/test';
import { GUIDE_SAVE_KEY, SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, newLivingSave, restoreSave } from '../../app/living-dungeon/journey/engine';
import { SIDE_SAVE_KEY } from '../../app/living-dungeon/journey/side-trip';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';
import { effect, proposal } from '../fixtures/journey';
import { heartSave } from '../fixtures/heart-journey';

const room = (page: Page) => page.locator('[data-room-mode="immersive"]');
const painting = (page: Page) => page.locator('[data-room-painting]');
const toolbar = (page: Page) => room(page).locator(':scope > header');
const view = (page: Page) => page.getByRole('button', { name: 'View controls', exact: true });
const field = (page: Page) => page.getByLabel('Describe your action and what you hope it will do.');
const save = (page: Page) => page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
const otherKeys = [SAVE_KEY, SIDE_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY];

async function install(page: Page) {
  await page.addInitScript(({ raw, guide, preserve, introduction }) => {
    if (!localStorage.getItem('desktop-room-test-seeded')) {
      localStorage.setItem('desktop-room-test-seeded', '1');
      localStorage.setItem(guide, raw);
      for (const key of preserve) localStorage.setItem(key, `desktop-preserved:${key}`);
      localStorage.setItem(introduction, 'seen');
      localStorage.setItem('delveworn-room-view-v1', 'room');
    }
  }, { raw: JSON.stringify(newLivingSave()), guide: GUIDE_SAVE_KEY, preserve: otherKeys, introduction: INTRODUCTION_KEY });
  // An isolated synthetic journey must never fall back to any paid service.
  await page.route('**/api/living-dungeon/**', route => route.abort('blockedbyclient'));
  await page.goto('/living-dungeon/learn');
  await expect(room(page)).toBeVisible();
}
async function inside(page: Page, locator: Locator) {
  await expect(locator).toBeVisible();
  const rect = (await locator.boundingBox())!, viewport = page.viewportSize()!;
  expect(rect).not.toBeNull();
  expect(rect.x).toBeGreaterThanOrEqual(-1); expect(rect.y).toBeGreaterThanOrEqual(-1);
  expect(rect.x + rect.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(rect.y + rect.height).toBeLessThanOrEqual(viewport.height + 1);
}
async function preserved(page: Page, original: string | null) {
  expect(await save(page)).toBe(original);
  for (const key of otherKeys) expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(`desktop-preserved:${key}`);
}
async function artwork(page: Page) {
  const loaded = await room(page).evaluate(async root => {
    const sources = new Set<string>();
    root.querySelectorAll('img').forEach(image => sources.add(image.currentSrc || image.src));
    root.querySelectorAll('svg image').forEach(image => { const href = image.getAttribute('href'); if (href) sources.add(href); });
    const canvas = root.querySelector('[data-room-painting]');
    const background = canvas ? getComputedStyle(canvas).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] : undefined;
    if (background) sources.add(background);
    return Promise.all([...sources].filter(Boolean).map(async src => {
      const image = new Image(); image.src = src;
      try { await image.decode(); return { src, loaded: image.naturalWidth > 0 }; }
      catch { return { src, loaded: false }; }
    }));
  });
  expect(loaded.length).toBeGreaterThan(1);
  expect(loaded.filter(image => !image.loaded), 'decode all room artwork before keeping visual evidence').toEqual([]);
}
async function closePanel(page: Page) {
  await page.getByRole('button', { name: 'Back to the room', exact: true }).click();
}

for (const [width, height] of [[1365, 900], [1920, 1080], [3440, 1440]]) {
  test(`desktop ${width}x${height} fits the whole room beside a readable adjacent rail`, async ({ page }, info) => {
    await page.setViewportSize({ width, height }); await install(page); await artwork(page);
    const original = await save(page);
    const rect = (await painting(page).boundingBox())!;
    const rail = (await toolbar(page).boundingBox())!;
    const header = (await page.locator('[data-room-canvas] > div').first().boundingBox())!;
    const edges = await room(page).evaluate(element => {
      const css = getComputedStyle(element);
      return { horizontal: parseFloat(css.paddingLeft) + parseFloat(css.paddingRight), vertical: parseFloat(css.paddingTop) + parseFloat(css.paddingBottom), gap: parseFloat(css.columnGap) || 0 };
    });
    expect(edges.horizontal).toBeLessThanOrEqual(32); expect(edges.vertical).toBeLessThanOrEqual(32);
    const maximumHeight = Math.min((width - rail.width - edges.horizontal - edges.gap - 2) / 1.5, height - header.height - edges.vertical - 2);
    const canvas = (await page.locator('[data-room-canvas]').boundingBox())!;
    await info.attach('desktop-layout', { body: JSON.stringify({ viewport: { width, height }, painting: rect, canvas, rail, header, edges, maximumHeight, occupancy: rect.height / maximumHeight }), contentType: 'application/json' });
    await page.screenshot({ path: info.outputPath(`desktop-${width}-${height}.png`) });
    await inside(page, painting(page));
    expect(rect.width / rect.height).toBeCloseTo(1.5, 2);
    expect(rect.height / maximumHeight, 'the room must use nearly all the space available without cropping').toBeGreaterThanOrEqual(.96);
    expect(rail.x - canvas.x - canvas.width, 'information must be beside the room, not at the far edge of an empty screen').toBeGreaterThanOrEqual(-1);
    expect(rail.x - canvas.x - canvas.width).toBeLessThanOrEqual(16);
    expect(rail.width).toBeGreaterThanOrEqual(280);
    expect(rail.width).toBeLessThanOrEqual(480);
    await inside(page, view(page));
    const result = page.getByRole('region', { name: 'What matters now', exact: true });
    await inside(page, result); await expect(result).toContainText('Free Milo and find a way past Gary.');
    expect(parseFloat(await result.evaluate(el => getComputedStyle(el).fontSize)), 'desktop situation text must be readable').toBeGreaterThanOrEqual(16);
    for (const name of ['Start voice play', 'Write', 'Things', 'Journal', 'Journey']) {
      const button = page.getByRole('button', { name, exact: true }); await inside(page, button);
      const bounds = (await button.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(rail.x - 1);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(rail.x + rail.width + 1);
    }
    for (const target of ['gary', 'milo', 'torch', 'door']) {
      const object = painting(page).locator(`[data-scene-target="${target}"]`);
      expect(await object.evaluate(element => {
        const rect = element.getBoundingClientRect(), hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return !!hit && element.contains(hit);
      }), `${target} must remain visible and directly reachable`).toBe(true);
    }
    await expect(page.getByRole('button', { name: 'Zoom in', exact: true })).toBeHidden();
    await view(page).click();
    for (const name of ['Zoom in', 'Show the whole room', 'Zoom out', 'Fullscreen', 'Page view']) await inside(page, page.getByRole('button', { name, exact: true }));
    await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
    await expect(room(page)).toHaveCSS('--room-zoom', '1.25');
    await page.getByRole('button', { name: 'Show the whole room', exact: true }).click();
    await expect(room(page)).toHaveCSS('--room-zoom', '1');
    await page.keyboard.press('Escape'); await expect(view(page)).toBeFocused();
    await expect(page.getByRole('button', { name: 'Zoom in', exact: true })).toBeHidden();
    await preserved(page, original);
  });
}

test('desktop panels stay in the rail and retain unsent writing and every saved journey', async ({ page }, info) => {
  await page.setViewportSize({ width: 1920, height: 1080 }); await install(page);
  const original = await save(page), rect = (await painting(page).boundingBox())!, rail = (await toolbar(page).boundingBox())!;
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await field(page).fill('Ask Gary what he wants in return for helping Milo.'); await closePanel(page);
  for (const [buttonName, panelName] of [['Write', 'Your idea'], ['Things', 'People & things'], ['Journal', 'Your journal'], ['Journey', 'Your journey']]) {
    await page.getByRole('button', { name: buttonName, exact: true }).click();
    const panel = page.getByRole('region', { name: panelName, exact: true }); await inside(page, panel);
    const bounds = (await panel.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(rail.x - 1);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(rail.x + rail.width + 1);
    expect((await painting(page).boundingBox())!).toEqual(rect);
    await inside(page, page.getByRole('button', { name: 'Back to the room', exact: true }));
    if (buttonName === 'Write') await expect(field(page)).toHaveValue('Ask Gary what he wants in return for helping Milo.');
    await page.screenshot({ path: info.outputPath(`desktop-panel-${buttonName.toLowerCase()}.png`) });
    await closePanel(page);
  }
  await preserved(page, original);
});

test('interface size enlarges the HUD independently of world zoom and persists outside the saves', async ({ page }, info) => {
  await page.setViewportSize({ width: 1920, height: 1080 }); await install(page);
  const original = await save(page), result = page.getByRole('region', { name: 'What matters now', exact: true });
  const font = () => result.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  const standard = await font();
  await view(page).click(); await page.getByRole('combobox', { name: 'Interface size', exact: true }).selectOption('large');
  await expect.poll(font).toBeGreaterThan(standard);
  await expect(room(page)).toHaveCSS('--room-zoom', '1');
  const rect = (await painting(page).boundingBox())!; expect(rect.width / rect.height).toBeCloseTo(1.5, 2);
  await page.keyboard.press('Escape'); await page.screenshot({ path: info.outputPath('desktop-large-interface.png') });
  await preserved(page, original);
  await page.reload(); await expect(room(page)).toBeVisible();
  await expect.poll(font).toBeGreaterThan(standard);
  await view(page).click(); await expect(page.getByRole('combobox', { name: 'Interface size', exact: true })).toHaveValue('large');
  await page.getByRole('combobox', { name: 'Interface size', exact: true }).selectOption('standard');
  await expect.poll(font).toBe(standard); await preserved(page, original);
});

test('200 percent text keeps room context, View options and writing reachable', async ({ page }, info) => {
  await page.setViewportSize({ width: 1365, height: 900 }); await install(page);
  const original = await save(page);
  await page.addStyleTag({ content: 'html { font-size:200% !important; }' });
  for (const name of ['Start voice play', 'Write', 'Things', 'Journal', 'Journey', 'Help and options', 'View controls']) {
    const button = page.getByRole('button', { name, exact: true });
    await button.scrollIntoViewIfNeeded(); await inside(page, button);
    expect(await button.evaluate(el => el.scrollWidth <= el.clientWidth + 1), `${name} must wrap without clipping`).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1365);
  await view(page).click();
  const size = page.getByRole('combobox', { name: 'Interface size', exact: true }); await size.scrollIntoViewIfNeeded(); await inside(page, size);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await inside(page, page.getByRole('button', { name: 'Back to the room', exact: true }));
  await field(page).scrollIntoViewIfNeeded(); await inside(page, field(page));
  await field(page).fill('Ask Gary about his key.');
  const submit = page.getByRole('button', { name: 'Try this', exact: true }); await submit.scrollIntoViewIfNeeded(); await inside(page, submit);
  await page.screenshot({ path: info.outputPath('desktop-200-percent-writing.png') }); await closePanel(page);
  await preserved(page, original);
});

test('active voice and a synthetic reply keep the room, stop control and goal visible', async ({ page }, info) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addInitScript(() => {
    let input: ((event: { data: Float32Array }) => void) | null = null, rate = 48000;
    const harness = { audioStarts: 0, microphoneStarts: 0, emit(ms: number, volume = 0) {
      const size = Math.round(rate * .02);
      for (let frame = 0; frame < ms / 20; frame++) input?.({ data: Float32Array.from({ length: size }, (_, i) => i % 2 ? volume : -volume) });
    } };
    Object.assign(window, { desktopVoiceTest: harness });
    const track = { stop() {}, addEventListener() {}, getSettings() { return { echoCancellation: true }; } };
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => { harness.microphoneStarts++; return { getTracks: () => [track], getAudioTracks: () => [track] }; } } });
    Object.defineProperty(AudioContext.prototype, 'audioWorklet', { configurable: true, get: () => ({ addModule: async () => {} }) });
    AudioContext.prototype.createMediaStreamSource = (() => ({ connect() {}, disconnect() {} })) as unknown as typeof AudioContext.prototype.createMediaStreamSource;
    class Worklet {
      port = { get onmessage() { return input; }, set onmessage(value) { input = value; }, close() {} };
      constructor(context: AudioContext) { rate = context.sampleRate; }
      connect() {} disconnect() {}
    }
    Object.defineProperty(window, 'AudioWorkletNode', { configurable: true, value: Worklet });
    setInterval(() => harness.emit(100), 100);
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) { if ((this.buffer?.length ?? 0) > 1) harness.audioStarts++; return start.apply(this, args); };
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (url, init) => {
      if (String(url) !== '/api/living-dungeon/speak') return originalFetch(url, init);
      const pcm = new Uint8Array(24000 * 2 * 8), samples = new DataView(pcm.buffer);
      for (let i = 0; i < pcm.length / 2; i++) samples.setInt16(i * 2, Math.sin(i / 20) * 800, true);
      return new Response(pcm, { headers: { 'content-type': 'audio/pcm' } });
    };
  });
  await install(page);
  const originalTurn = restoreSave(JSON.parse((await save(page))!))!.turn;
  let requests = 0;
  await page.route('**/api/living-dungeon/transcribe', route => route.fulfill({ json: { text: 'Ask Gary about the key' } }));
  await page.route('**/api/living-dungeon/journey', async route => {
    requests++; const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    await route.fulfill({ json: { source: 'ai', proposal: proposal([effect({ target: 'gary', text: 'The key stays with me until we agree on a fair exchange.' })]), revision: world.turn, runId: world.runId, requestId: body.requestId } });
  });
  await page.getByRole('button', { name: 'Start voice play', exact: true }).click();
  await expect(page.getByRole('button', { name: 'End voice mode', exact: true })).toContainText('Listening');
  await inside(page, page.getByRole('button', { name: 'Stop current action', exact: true }));
  await page.evaluate(() => {
    const state = (window as unknown as { desktopVoiceTest: { emit(ms: number, volume?: number): void } }).desktopVoiceTest;
    state.emit(400, .08); state.emit(2400);
  });
  await expect.poll(() => page.evaluate(() => (window as unknown as { desktopVoiceTest: { audioStarts: number } }).desktopVoiceTest.audioStarts)).toBeGreaterThan(0);
  const result = page.getByRole('region', { name: 'What matters now', exact: true });
  await expect(page.getByLabel('Tilly’s spoken reply', { exact: true })).toContainText('The key stays with me');
  await expect(result).toContainText('Free Milo and find a way past Gary.');
  await inside(page, result); await inside(page, painting(page));
  await inside(page, page.getByRole('button', { name: 'Stop current action', exact: true }));
  await page.screenshot({ path: info.outputPath('desktop-voice-reply.png') });
  await expect.poll(async () => restoreSave(JSON.parse((await save(page))!))!.turn).toBe(originalTurn + 1);
  const committed = await save(page); await page.getByRole('button', { name: 'End voice mode', exact: true }).click();
  await preserved(page, committed); expect(requests).toBe(1);
});


test('the Old Lift shows its real routes beside the room without changing the journey', async ({ page }, info) => {
  await page.setViewportSize({ width: 3440, height: 1440 });
  const raw = JSON.stringify(heartSave(8));
  await page.addInitScript(({ raw, heart, guide, introduction }) => {
    localStorage.setItem(heart, raw); localStorage.setItem(guide, 'desktop-practice-preserved');
    localStorage.setItem(introduction, 'seen'); localStorage.setItem('delveworn-room-view-v1', 'room');
  }, { raw, heart: HEART_SAVE_KEY, guide: GUIDE_SAVE_KEY, introduction: INTRODUCTION_KEY });
  await page.route('**/api/living-dungeon/**', route => route.abort('blockedbyclient'));
  await page.goto('/living-dungeon/heart'); await expect(room(page)).toBeVisible(); await artwork(page);
  await expect(page.locator('[data-room-canvas]')).toContainText('The Old Lift');
  const situation = page.getByLabel('Current situation', { exact: true });
  await inside(page, situation);
  for (const destination of ['surface', 'Broken Foundry', 'Overseer']) await expect(situation).toContainText(destination);
  await page.screenshot({ path: info.outputPath('desktop-old-lift-3440-1440.png') });
  await situation.getByRole('button', { name: /Ways onward/ }).click();
  const travel = page.getByRole('region', { name: 'Your journey', exact: true }); await inside(page, travel);
  await expect(travel.getByRole('button', { name: 'Explore The Broken Foundry', exact: true })).toBeVisible();
  await expect(travel.getByRole('button', { name: 'Explore The Overseer’s Office', exact: true })).toBeVisible();
  const rail = (await toolbar(page).boundingBox())!, panel = (await travel.boundingBox())!;
  expect(panel.x).toBeGreaterThanOrEqual(rail.x - 1);
  await closePanel(page);
  expect(await page.evaluate(key => localStorage.getItem(key), HEART_SAVE_KEY)).toBe(raw);
  expect(await save(page)).toBe('desktop-practice-preserved');
});

test('a short desktop with Large text keeps writing and Back reachable after a long outcome', async ({ page }, info) => {
  await page.setViewportSize({ width: 1100, height: 601 }); await install(page);
  await view(page).click(); await page.getByRole('combobox', { name: 'Interface size', exact: true }).selectOption('large'); await page.keyboard.press('Escape');
  const reply = 'The key stays with me until we agree on a fair exchange. I will not leave this gate unguarded. Tell me what you intend to do with the supplies, and whether you will return them. I need a clear promise before I can trust a stranger.';
  await page.route('**/api/living-dungeon/journey', async route => {
    const body = route.request().postDataJSON(), current = restoreSave(body.save)!;
    await route.fulfill({ json: { source: 'ai', proposal: proposal([effect({ target: 'gary', text: reply })]), revision: current.turn, runId: current.runId, requestId: body.requestId } });
  });
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await field(page).fill('Gary, what would you need before lending me the key?'); await field(page).press('Enter');
  const playback = page.getByLabel('Room playback', { exact: true }); await expect(playback).toBeVisible();
  const done = playback.getByRole('button', { name: 'Done', exact: true }); await done.scrollIntoViewIfNeeded(); await done.click();
  const result = page.getByRole('region', { name: 'What matters now', exact: true }); await expect(result).toContainText('clear promise');
  const committed = await save(page);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  const another = page.getByRole('button', { name: 'Try another idea', exact: true });
  if (await another.isVisible()) await another.click();
  await field(page).scrollIntoViewIfNeeded(); await inside(page, field(page));
  await field(page).fill('Offer a promise to return the key.');
  const submit = page.getByRole('button', { name: 'Try this', exact: true }); await submit.scrollIntoViewIfNeeded(); await inside(page, submit);
  await inside(page, page.getByRole('button', { name: 'Back to the room', exact: true }));
  expect((await page.locator('[data-room-details]').boundingBox())!.height, 'the context must not starve the writing panel of usable space').toBeGreaterThanOrEqual(160);
  await page.screenshot({ path: info.outputPath('desktop-short-large-after-outcome.png') });
  await closePanel(page); await preserved(page, committed);
});


test('leaving the writing panel keeps Stop available while an idea is still pending', async ({ page }) => {
  await page.setViewportSize({ width: 1365, height: 900 }); await install(page);
  const original = await save(page); let pending: Route | undefined;
  await page.route('**/api/living-dungeon/journey', route => { pending = route; });
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await field(page).fill('Take the bell.'); await field(page).press('Enter');
  await expect.poll(() => !!pending).toBe(true);
  await closePanel(page);
  const stop = page.getByRole('button', { name: 'Stop current action', exact: true }); await inside(page, stop); await stop.click();
  const body = pending!.request().postDataJSON(), current = restoreSave(body.save)!;
  await pending!.fulfill({ json: { source: 'ai', proposal: proposal([effect({ kind: 'move', target: 'bell', place: 'player' })]), revision: current.turn, runId: current.runId, requestId: body.requestId } }).catch(() => {});
  await expect(page.getByRole('region', { name: 'What matters now', exact: true })).toContainText('Stopped');
  await preserved(page, original);
});
