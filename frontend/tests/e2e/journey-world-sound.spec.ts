import { test, expect, type Page, type Route } from '@playwright/test';
import { newLivingSave, restoreSave, type Save, type Proposal } from '../../app/living-dungeon/journey/engine';
import { GUIDE_SAVE_KEY, SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY, OPENING_SAVE_KEY, CAMPAIGN_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';
import { effect, proposal, loan } from '../fixtures/journey';
import { placementStep } from '../fixtures/object-placement';

type NativeSound = {
  id: number; kind: string; phase: string; text: string; walking: boolean;
  when: number; now: number; wall: number; loop: boolean; duration: number;
  stopAt: number | null; ended: boolean; scheduled: boolean;
};
type SoundProbe = { supported: boolean; sources: NativeSound[]; runningContexts: number };
type SoundWindow = typeof window & { __journeyNativeSound: () => SoundProbe };
const protectedKeys = [SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY, OPENING_SAVE_KEY, CAMPAIGN_SAVE_KEY];
const scene = (page: Page) => page.getByLabel('The room as it is now');
const controls = (page: Page) => page.getByLabel('Room playback');
const field = (page: Page) => page.getByLabel('Describe your action and what you hope it will do.');
const probe = (page: Page) => page.evaluate(() => (window as SoundWindow).__journeyNativeSound());
const saved = (page: Page) => page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
const effects = (value: SoundProbe) => value.sources.filter(source => !source.loop && source.duration !== 0);
const cues = (value: SoundProbe, phase: string) => effects(value).filter(source => source.phase === phase);
const activeLoops = (value: SoundProbe) => value.sources.filter(source => source.loop && source.scheduled);

/** Tests observe native nodes and DOM beats only; the app exposes no test API. */
async function installProbe(page: Page) {
  await page.addInitScript(() => {
    const Context = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    const sources: Array<{ node: AudioScheduledSourceNode; record: NativeSound }> = [];
    const contexts = new Set<AudioContext>();
    const observe = <T extends AudioScheduledSourceNode>(node: T, kind: string) => {
      const start = node.start.bind(node), stop = node.stop.bind(node);
      let entry: typeof sources[number] | undefined;
      node.start = (when = 0) => {
        const buffer = node instanceof AudioBufferSourceNode ? node.buffer : null;
        // A one-sample unlock buffer is not an audible world effect.
        if (!buffer || buffer.length > 1) {
          const marker = document.querySelector('[data-room-event]');
          const record: NativeSound = {
            id: sources.length, kind, phase: marker?.getAttribute('data-room-event') ?? '', text: marker?.textContent ?? '',
            walking: !!document.querySelector('[data-person-id="player"][data-walking="true"]'),
            when, now: node.context.currentTime, wall: performance.now(),
            loop: node instanceof AudioBufferSourceNode && node.loop,
            duration: buffer?.duration ?? -1, stopAt: null, ended: false, scheduled: true,
          };
          entry = { node, record }; sources.push(entry); contexts.add(node.context as AudioContext);
          node.addEventListener('ended', () => { record.ended = true; });
        }
        start(when);
      };
      node.stop = (when = 0) => {
        if (entry) entry.record.stopAt = Math.max(when, node.context.currentTime);
        stop(when);
      };
      return node;
    };
    if (Context) {
      const buffer = Context.prototype.createBufferSource, oscillator = Context.prototype.createOscillator;
      Context.prototype.createBufferSource = function () { return observe(buffer.call(this), 'buffer'); };
      Context.prototype.createOscillator = function () { return observe(oscillator.call(this), 'oscillator'); };
    }
    (window as SoundWindow).__journeyNativeSound = () => ({
      supported: !!Context,
      sources: sources.map(({ node, record }) => ({ ...record, scheduled: !record.ended && (record.stopAt === null || record.stopAt > node.context.currentTime + .015) })),
      runningContexts: [...contexts].filter(context => context.state === 'running').length,
    });
  });
}

async function setup(page: Page, save = newLivingSave()) {
  await installProbe(page);
  await page.addInitScript(({ raw, key, others, introduction }) => {
    if (!localStorage.getItem('world-sound-seeded')) {
      localStorage.setItem('world-sound-seeded', '1'); localStorage.setItem(key, raw);
      for (const other of others) localStorage.setItem(other, `world-sound-protected:${other}`);
      localStorage.setItem(introduction, 'seen'); localStorage.setItem('delveworn-room-view-v1', 'room');
    }
    crypto.getRandomValues = ((array: Uint32Array) => { array.fill(0); return array; }) as typeof crypto.getRandomValues;
  }, { raw: JSON.stringify(save), key: GUIDE_SAVE_KEY, others: protectedKeys, introduction: INTRODUCTION_KEY });
  await page.route('**/api/living-dungeon/speak', route => route.abort('blockedbyclient'));
  await page.route('**/api/living-dungeon/transcribe', route => route.abort('blockedbyclient'));
  // Every individual interpretation test replaces this route with a local response.
  await page.route('**/api/living-dungeon/journey', route => route.abort('blockedbyclient'));
  await page.goto('/living-dungeon/learn'); await expect(scene(page)).toBeVisible();
  test.skip(!(await probe(page)).supported, 'This browser has no native Web Audio implementation.');
}
async function assertProtected(page: Page) {
  expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), protectedKeys)).toEqual(protectedKeys.map(key => `world-sound-protected:${key}`));
}
async function settings(page: Page) {
  const view = page.getByRole('button', { name: 'View controls', exact: true });
  if (await view.isVisible()) {
    if (await view.getAttribute('aria-expanded') !== 'true') await view.click();
  } else await page.getByRole('button', { name: 'Help and options', exact: true }).click();
  const volume = page.getByRole('slider', { name: 'Effects volume', exact: true });
  if (!(await volume.isVisible())) await page.getByText('Sound settings', { exact: true }).click();
  await expect(volume).toBeVisible();
}
async function closeView(page: Page) {
  const back = page.getByRole('button', { name: 'Back to the room', exact: true });
  if (await page.getByRole('region', { name: 'Help & options', exact: true }).isVisible()) await back.click();
  const view = page.getByRole('button', { name: 'View controls', exact: true });
  if (await view.isVisible() && await view.getAttribute('aria-expanded') === 'true') await view.click();
  else {
    const summary = page.getByText('Sound settings', { exact: true });
    if (await summary.isVisible() && await summary.evaluate(element => (element.parentElement as HTMLDetailsElement).open)) await summary.click();
  }
}
async function compose(page: Page, text: string) {
  await closeView(page);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  const another = page.getByRole('button', { name: 'Try another idea', exact: true });
  if (await another.isVisible()) await another.click();
  await field(page).fill(text); await page.getByRole('button', { name: 'Try this', exact: true }).click();
}
async function reply(route: Route, plan: Proposal) {
  const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
  await route.fulfill({ json: { source: 'ai', proposal: plan, revision: world.turn, runId: world.runId, requestId: body.requestId } });
}
async function finish(page: Page) {
  const done = controls(page).getByRole('button', { name: 'Done', exact: true });
  if (await done.isVisible()) {
    try { await done.click({ timeout: 1800 }); } catch (error) {
      // The final beat may finish naturally while WebKit scrolls to Done.
      if (await scene(page).locator('[data-room-event]').count()) throw error;
    }
  }
  await expect(scene(page).locator('[data-room-event]')).toHaveCount(0);
}
async function tapFloor(page: Page, left: number, top: number) {
  const floor = page.getByRole('group', { name: /^Room floor\./ });
  await floor.scrollIntoViewIfNeeded(); const bounds = (await floor.boundingBox())!;
  await page.mouse.click(bounds.x + bounds.width * left / 100, bounds.y + bounds.height * top / 100);
}

test('world audio waits for interaction, exposes independent levels, and mute survives reload without touching saves', async ({ page }, info) => {
  await setup(page); const original = await saved(page);
  expect((await probe(page)).sources).toHaveLength(0);
  await settings(page);
  await expect.poll(async () => activeLoops(await probe(page)).length).toBeGreaterThan(0);
  const effectsVolume = page.getByRole('slider', { name: 'Effects volume', exact: true });
  const ambienceVolume = page.getByRole('slider', { name: 'Room ambience', exact: true });
  await effectsVolume.press('Home'); await ambienceVolume.press('Home'); await ambienceVolume.press('ArrowRight');
  const levels = [await effectsVolume.inputValue(), await ambienceVolume.inputValue()];
  expect(levels[0]).not.toBe(levels[1]);
  await page.getByRole('button', { name: 'Sound on', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sound off', exact: true })).toBeVisible();
  await expect.poll(async () => (await probe(page)).sources.filter(source => source.scheduled).length).toBe(0);
  expect(await saved(page)).toBe(original); await assertProtected(page);
  await page.reload(); await expect(scene(page)).toBeVisible(); expect((await probe(page)).sources).toHaveLength(0);
  await settings(page); await expect(page.getByRole('button', { name: 'Sound off', exact: true })).toBeVisible();
  expect([await effectsVolume.inputValue(), await ambienceVolume.inputValue()]).toEqual(levels);
  expect((await probe(page)).sources).toHaveLength(0); expect(await saved(page)).toBe(original);
  await page.screenshot({ path: info.outputPath('world-sound-settings.png') }); await assertProtected(page);
});

test('a bell sounds with its confirmed visible beat; pause, Next and Done cannot leak queued or duplicate cues', async ({ page }, info) => {
  await setup(page);
  let release!: () => void;
  await page.route('**/api/living-dungeon/journey', async route => {
    await new Promise<void>(resolve => { release = resolve; });
    await reply(route, proposal([effect({ kind: 'sound', target: 'bell' })], { risk: 'uncertain' }));
  });
  await compose(page, 'Ring the brass bell once.');
  await expect(page.getByText('Tilly is considering your idea…', { exact: true })).toBeVisible();
  expect(effects(await probe(page))).toHaveLength(0);
  release();
  await expect.poll(async () => cues(await probe(page), 'sound').length).toBeGreaterThan(0);
  await expect(scene(page).locator('[data-room-event="sound"]')).toBeVisible();
  const heard = cues(await probe(page), 'sound').length;
  await controls(page).getByRole('button', { name: 'Pause', exact: true }).click();
  await expect.poll(async () => cues(await probe(page), 'sound').filter(source => source.scheduled).length).toBe(0);
  const paused = effects(await probe(page)).length;
  await page.waitForTimeout(240);
  expect(effects(await probe(page))).toHaveLength(paused);
  await controls(page).getByRole('button', { name: 'Play', exact: true }).click();
  await page.waitForTimeout(140); expect(cues(await probe(page), 'sound')).toHaveLength(heard);
  await controls(page).getByRole('button', { name: 'Pause', exact: true }).click();
  await controls(page).getByRole('button', { name: 'Next', exact: true }).click();
  await page.waitForTimeout(180); expect(effects(await probe(page))).toHaveLength(paused);
  await finish(page); const done = effects(await probe(page)).length;
  await page.waitForTimeout(300); expect(effects(await probe(page))).toHaveLength(done);
  await assertProtected(page);
  await info.attach('native-bell-clock', { body: JSON.stringify(await probe(page), null, 2), contentType: 'application/json' });
});

test('a clarification never plays a success cue or changes the world', async ({ page }) => {
  await setup(page); const original = await saved(page);
  await page.route('**/api/living-dungeon/journey', route => reply(route, proposal([], { status: 'clarify', understanding: 'Choose the bell you mean.', reason: 'Which object should make the sound?' })));
  await compose(page, 'Make that ring.');
  await expect(page.getByText('Which object should make the sound?', { exact: true }).first()).toBeVisible();
  await page.waitForTimeout(240);
  expect(effects(await probe(page))).toHaveLength(0); expect(await saved(page)).toBe(original); await assertProtected(page);
});

test('unlock and gate effects follow their own beats, explicit Replay repeats them, and reload plays no saved history', async ({ page }, info) => {
  test.setTimeout(75_000);
  await setup(page, placementStep(newLivingSave(), loan));
  const plan = proposal([effect({ kind: 'unshackle', target: 'milo', materials: ['key'] }), effect({ kind: 'tag', target: 'door', tag: 'open', enabled: true })]);
  await page.route('**/api/living-dungeon/journey', route => reply(route, plan));
  await compose(page, 'Use the iron key to free Milo, then open the gate.');
  await expect.poll(async () => cues(await probe(page), 'free').length).toBeGreaterThan(0);
  expect(cues(await probe(page), 'open')).toHaveLength(0);
  await expect.poll(async () => cues(await probe(page), 'open').length, { timeout: 20_000 }).toBeGreaterThan(0);
  const first = await probe(page), firstFree = cues(first, 'free').length, firstOpen = cues(first, 'open').length;
  expect(Math.max(...cues(first, 'free').map(source => source.wall))).toBeLessThan(Math.min(...cues(first, 'open').map(source => source.wall)));
  await finish(page); const resolved = await saved(page);
  await controls(page).getByRole('button', { name: 'Replay room action', exact: true }).click();
  await expect.poll(async () => cues(await probe(page), 'free').length, { timeout: 20_000 }).toBe(firstFree * 2);
  await expect.poll(async () => cues(await probe(page), 'open').length, { timeout: 20_000 }).toBe(firstOpen * 2);
  await finish(page); expect(await saved(page)).toBe(resolved);
  await info.attach('native-unlock-gate-clock', { body: JSON.stringify(await probe(page), null, 2), contentType: 'application/json' });
  await page.reload(); await expect(scene(page)).toBeVisible(); expect((await probe(page)).sources).toHaveLength(0);
  await page.getByRole('button', { name: 'Write', exact: true }).click(); await page.waitForTimeout(220);
  expect(effects(await probe(page))).toHaveLength(0); expect(await saved(page)).toBe(resolved); await assertProtected(page);
});

test('free-walk steps follow actual movement, redirect and Escape stop the previous route, and reduced motion does not invent a walk', async ({ page }, info) => {
  await setup(page); const player = page.getByRole('button', { name: 'Inspect You', exact: true });
  await tapFloor(page, 80, 85); await expect(player).toHaveAttribute('data-walking', 'true');
  await expect.poll(async () => effects(await probe(page)).filter(source => source.walking && !source.phase).length).toBeGreaterThan(0);
  await tapFloor(page, 12, 85); await expect(player).toHaveAttribute('data-walking', 'true');
  await page.keyboard.press('Escape'); await expect(player).not.toHaveAttribute('data-walking', 'true');
  await expect.poll(async () => effects(await probe(page)).filter(source => source.scheduled).length).toBe(0);
  const stopped = effects(await probe(page)).length; await page.waitForTimeout(450); expect(effects(await probe(page))).toHaveLength(stopped);
  expect(restoreSave(JSON.parse((await saved(page))!) as Save)!.turn).toBe(0);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await tapFloor(page, 74, 85);
  await expect(player).not.toHaveAttribute('data-walking', 'true'); await page.waitForTimeout(200);
  expect(effects(await probe(page))).toHaveLength(stopped);
  await info.attach('native-footstep-clock', { body: JSON.stringify(await probe(page), null, 2), contentType: 'application/json' }); await assertProtected(page);
});

test('extinguishing a real torch changes its ambience at the displayed state and mute stops every loop', async ({ page }, info) => {
  test.setTimeout(50_000);
  await setup(page);
  await settings(page); await expect.poll(async () => activeLoops(await probe(page)).length).toBeGreaterThan(0);
  const before = activeLoops(await probe(page)).map(source => source.id); await closeView(page);
  await page.route('**/api/living-dungeon/journey', route => reply(route, proposal([effect({ kind: 'pour', target: 'torch', materials: ['water-jug'] })])));
  await compose(page, 'Pour water over the wall torch to extinguish it.');
  await expect.poll(async () => cues(await probe(page), 'dark').length, { timeout: 20_000 }).toBeGreaterThan(0);
  await expect.poll(async () => (await probe(page)).sources.filter(source => before.includes(source.id) && !source.scheduled).length).toBeGreaterThan(0);
  const world = restoreSave(JSON.parse((await saved(page))!) as Save)!;
  expect(world.things.find(thing => thing.id === 'torch')!.tags).not.toContain('burning');
  await finish(page); const resolved = await saved(page);
  await settings(page); await page.getByRole('button', { name: 'Sound on', exact: true }).click();
  await expect.poll(async () => (await probe(page)).sources.filter(source => source.scheduled).length).toBe(0);
  expect(await saved(page)).toBe(resolved); await assertProtected(page);
  await info.attach('native-extinguished-ambience', { body: JSON.stringify(await probe(page), null, 2), contentType: 'application/json' });
});


test('losing focus stops native sound and resuming cannot replay footsteps queued before the blur', async ({ page }, info) => {
  await setup(page);
  await tapFloor(page, 88, 85);
  const player = page.getByRole('button', { name: 'Inspect You', exact: true });
  await expect(player).toHaveAttribute('data-walking', 'true');
  await expect.poll(async () => effects(await probe(page)).length).toBeGreaterThan(0);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect.poll(async () => (await probe(page)).sources.filter(source => source.scheduled).length).toBe(0);
  const interrupted = effects(await probe(page)).length;
  await page.getByLabel('Room view and camera', { exact: true }).focus();
  await page.keyboard.press('Shift');
  await expect.poll(async () => activeLoops(await probe(page)).length).toBeGreaterThan(0);
  await page.waitForTimeout(900);
  expect(effects(await probe(page))).toHaveLength(interrupted);
  await page.keyboard.press('Escape');
  expect(restoreSave(JSON.parse((await saved(page))!) as Save)!.turn).toBe(0);
  await assertProtected(page);
  await info.attach('native-blur-resume-clock', { body: JSON.stringify(await probe(page), null, 2), contentType: 'application/json' });
});
