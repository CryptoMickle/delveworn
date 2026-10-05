import { expect, test, type Locator, type Page } from '@playwright/test';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';
import { CAMPAIGN_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { ARCHIVED_JOURNEYS } from '../../app/living-dungeon/journey/saved-journeys';

// Fresh browser contexts and synthetic capture only. No user microphone,
// transcription, synthesis, AI call or existing player's storage is used.
type CaptureHarness = { allowed: boolean; started: number; stopped: number };
const historicalKeys = [...new Set(ARCHIVED_JOURNEYS.flatMap(slot => [...slot.keys]))];
const allKeys = [CAMPAIGN_SAVE_KEY, ...historicalKeys];
const readout = (page: Page) => page.getByRole('region', { name: 'What matters now', exact: true });
const problem = (page: Page) => page.getByRole('group', { name: 'Voice input problem', exact: true });
const help = (page: Page) => page.getByRole('region', { name: 'Help & options', exact: true });
const field = (page: Page) => page.getByLabel('Describe your action and what you hope it will do.');
const stored = (page: Page) => page.evaluate(keys => Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])), allKeys);
const capture = (page: Page) => page.evaluate(() => {
  const { allowed, started, stopped } = (window as unknown as { voiceRecoveryTest: CaptureHarness }).voiceRecoveryTest;
  return { allowed, started, stopped };
});

async function install(page: Page) {
  await page.addInitScript(({ keys, introduction }) => {
    for (const key of keys) localStorage.setItem(key, `voice-recovery-preserved:${key}`);
    localStorage.setItem(introduction, 'seen');
    localStorage.setItem('delveworn-room-view-v1', 'room');
    const state: CaptureHarness = { allowed: false, started: 0, stopped: 0 };
    Object.assign(window, { voiceRecoveryTest: state });
    let receive: ((event: { data: Float32Array }) => void) | null = null;
    let rate = 48_000;
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => {
      state.started++;
      if (!state.allowed) throw new DOMException('Permission denied', 'NotAllowedError');
      const track = { stop() { state.stopped++; }, addEventListener() {}, getSettings() { return { echoCancellation: true }; } };
      return { getTracks: () => [track], getAudioTracks: () => [track] };
    } } });
    Object.defineProperty(AudioContext.prototype, 'audioWorklet', { configurable: true, get() { return { addModule: async () => {} }; } });
    AudioContext.prototype.createMediaStreamSource = (() => ({ connect() {}, disconnect() {} })) as unknown as typeof AudioContext.prototype.createMediaStreamSource;
    class Worklet {
      port = { get onmessage() { return receive; }, set onmessage(value) { receive = value; }, close() {} };
      constructor(context: AudioContext) { rate = context.sampleRate; }
      connect() {} disconnect() {}
    }
    Object.defineProperty(window, 'AudioWorkletNode', { configurable: true, value: Worklet });
    // Deliver only silence so a successful capture becomes Listening without
    // ever producing an utterance or reaching a provider endpoint.
    setInterval(() => receive?.({ data: new Float32Array(Math.round(rate * .1)) }), 100);
  }, { keys: historicalKeys, introduction: INTRODUCTION_KEY });
  const apiCalls: string[] = [];
  await page.route('**/api/living-dungeon/**', route => { apiCalls.push(route.request().url()); return route.abort('blockedbyclient'); });
  await page.goto('/living-dungeon?view=room');
  await expect(page.locator('[data-room-mode="immersive"]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start voice play', exact: true })).toBeVisible();
  const initial = await stored(page);
  expect(initial[CAMPAIGN_SAVE_KEY]).toBeNull();
  return { apiCalls, initial };
}

async function inside(page: Page, locator: Locator) {
  await expect(locator).toBeVisible();
  const box = (await locator.boundingBox())!, viewport = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(-1); expect(box.y).toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
  expect(await locator.evaluate(element => element.scrollWidth <= element.clientWidth + 1), 'controls must not clip their text horizontally').toBe(true);
  expect(await locator.evaluate(element => {
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return !!hit && element.contains(hit);
  }), 'controls must remain reachable above the room and other panels').toBe(true);
}
async function artwork(page: Page) {
  const failures = await page.locator('[data-room-mode="immersive"]').evaluate(async root => {
    const sources = new Set<string>();
    root.querySelectorAll('img').forEach(image => sources.add(image.currentSrc || image.src));
    root.querySelectorAll('svg image').forEach(image => { const href = image.getAttribute('href'); if (href) sources.add(href); });
    const painting = root.querySelector('[data-room-painting]');
    const background = painting ? getComputedStyle(painting).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] : undefined;
    if (background) sources.add(background);
    return (await Promise.all([...sources].filter(Boolean).map(async source => {
      const image = new Image(); image.src = source;
      try { await image.decode(); return image.naturalWidth > 0 ? '' : source; }
      catch { return source; }
    }))).filter(Boolean);
  });
  expect(failures, 'decode room artwork before preserving visual evidence').toEqual([]);
}
async function deny(page: Page) {
  await page.getByRole('button', { name: 'Start voice play', exact: true }).click();
  await expect(problem(page)).toHaveAttribute('data-microphone-issue', 'permission');
  await expect(problem(page).getByRole('alert')).toContainText('Microphone access was not allowed');
  await expect(page.getByRole('button', { name: 'End voice mode', exact: true })).toHaveCount(0);
  expect((await capture(page)).started).toBe(1);
}
async function unchanged(page: Page, before: Record<string, string | null>, calls: string[]) {
  expect(await stored(page)).toEqual(before);
  expect(calls, 'permission recovery must not call a paid game or audio endpoint').toEqual([]);
  await expect(page.getByLabel('The room as it is now')).toContainText('Turn 0');
}

test('denied voice input stays compact and offers reachable help while historical saves stay discoverable', async ({ page }, info) => {
  await page.setViewportSize(info.project.name === 'desktop-chromium' ? { width: 3440, height: 1440 } : { width: 390, height: 844 });
  const { apiCalls, initial } = await install(page); await deny(page);
  await expect(readout(page)).not.toContainText('Recordings are not saved');
  await expect(readout(page)).not.toContainText('Your earlier progress is safe');
  expect((await problem(page).getByRole('alert').innerText()).length).toBeLessThan(150);
  for (const name of ['Try microphone again', 'Microphone help', 'Write instead']) await inside(page, problem(page).getByRole('button', { name, exact: true }));
  await inside(page, page.getByRole('button', { name: 'Start voice play', exact: true }));
  await artwork(page); await page.screenshot({ path: info.outputPath('microphone-denied-compact.png') });
  await problem(page).getByRole('button', { name: 'Microphone help', exact: true }).click();
  await expect(help(page)).toBeVisible();
  const disclosure = help(page).getByRole('group', { name: 'Voice play & microphone', exact: true });
  await expect(disclosure).toHaveAttribute('open', '');
  await inside(page, disclosure.locator(':scope > summary'));
  await inside(page, disclosure.getByRole('heading', { name: 'When the microphone cannot start', exact: true }));
  await expect(disclosure).toContainText('AI voice');
  await expect(disclosure).toContainText('transcribed');
  await expect(disclosure).toContainText('Recordings are not saved');
  await expect(help(page)).toContainText('earlier progress');
  await expect(help(page).getByRole('link', { name: 'Saved games', exact: true }).first()).toHaveAttribute('href', '/living-dungeon/journeys');
  await inside(page, page.getByRole('button', { name: 'Back to the room', exact: true }));
  await page.screenshot({ path: info.outputPath('microphone-help-open.png') });
  const chromeHelp = disclosure.locator('details').filter({ hasText: 'Chrome: no permission prompt' });
  await chromeHelp.locator('summary').click();
  await expect(chromeHelp).toHaveAttribute('open', '');
  await expect(chromeHelp).toContainText('Privacy and security → Site settings → Microphone');
  await expect(chromeHelp).toContainText('allow it there too');
  await chromeHelp.locator('p').scrollIntoViewIfNeeded();
  await inside(page, chromeHelp.locator('p'));
  await page.screenshot({ path: info.outputPath('chrome-microphone-help.png') });
  await page.getByRole('button', { name: 'Back to the room', exact: true }).click();
  expect((await capture(page)).started, 'help must never retry the microphone automatically').toBe(1);
  await unchanged(page, initial, apiCalls);
});

test('a fresh retry clears denial only after microphone permission is granted and delivers live listening', async ({ page }, info) => {
  const { apiCalls, initial } = await install(page); await deny(page);
  await page.evaluate(() => { (window as unknown as { voiceRecoveryTest: CaptureHarness }).voiceRecoveryTest.allowed = true; });
  expect((await capture(page)).started, 'changing permission alone must not open the microphone').toBe(1);
  await problem(page).getByRole('button', { name: 'Try microphone again', exact: true }).click();
  const end = page.getByRole('button', { name: 'End voice mode', exact: true });
  await expect(end).toHaveAttribute('data-voice-state', 'Listening');
  await expect(problem(page)).toHaveCount(0);
  expect(await capture(page)).toEqual({ allowed: true, started: 2, stopped: 0 });
  await artwork(page); await page.screenshot({ path: info.outputPath('microphone-retry-listening.png') });
  await end.click();
  await expect(page.getByRole('button', { name: 'Start voice play', exact: true })).toBeVisible();
  expect(await capture(page)).toEqual({ allowed: true, started: 2, stopped: 1 });
  await unchanged(page, initial, apiCalls);
});

test('writing after denial retains the existing draft and never restarts voice capture', async ({ page }) => {
  const { apiCalls, initial } = await install(page);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await field(page).fill('Ask Gary what he wants in exchange for freeing Milo.');
  await page.getByRole('button', { name: 'Back to the room', exact: true }).click();
  await deny(page);
  await problem(page).getByRole('button', { name: 'Write instead', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Your idea', exact: true })).toBeVisible();
  await expect(field(page)).toHaveValue('Ask Gary what he wants in exchange for freeing Milo.');
  await field(page).fill('Ask Gary whether he will lend me the key.');
  await page.getByRole('button', { name: 'Back to the room', exact: true }).click();
  await expect(problem(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(field(page)).toHaveValue('Ask Gary whether he will lend me the key.');
  expect(await capture(page)).toEqual({ allowed: false, started: 1, stopped: 0 });
  await unchanged(page, initial, apiCalls);
});
