import { writeFile } from 'node:fs/promises';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { GUIDE_SAVE_KEY, SAVE_KEY, HEART_SAVE_KEY, newLivingSave, restoreSave, resolve } from '../../app/living-dungeon/journey/engine';
import { EXPEDITION_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { VOICE_SAMPLE_RATE } from '../../app/living-dungeon/journey/voice-audio';
import { beatDuration } from '../../app/living-dungeon/journey/room-events';
import { stageRoomTurn } from '../../app/living-dungeon/journey/interaction-staging';
import { effect, proposal } from '../fixtures/journey';
import { placementStep } from '../fixtures/object-placement';

const remaining = ['water-jug', 'bell'];
const pickup = proposal(remaining.map(target => effect({ kind: 'move', target, place: 'player' })), { understanding: 'Pick up every remaining loose belonging.' });
const seed = () => placementStep(newLivingSave(), proposal(['rope', 'cloth', 'planks'].map(target => effect({ kind: 'move', target, place: 'player' }))));
const bubble = (page: Page) => page.getByRole('complementary', { name: 'Speak with Tilly' });
type Sound = { scheduledMs: number; startedMs?: number; ended: boolean; stopped: boolean; roomActive?: boolean; audioState: string };
type PickupClock = { started: number; events: { kind: string; ms: number; text?: string }[]; texts: string[]; sounds: Sound[]; commits: number; speechRequests: number; plannerRequests: number; speechAborts: number; lastFrame: string; frameCount: number; firstFrameMs?: number; finishMs?: number };
const clock = (page: Page) => page.evaluate(() => (window as unknown as { pickupClock: PickupClock }).pickupClock);
const rawSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
async function record(page: Page, info: TestInfo, label: string) {
  const captured = await clock(page);
  await writeFile(info.outputPath(`${label}-clock.json`), JSON.stringify({ measurement: 'Synthetic recording, mocked planner and PCM; actual browser room and scheduled non-silent audio clocks, not physical or acoustic testing.', project: info.project.name, ...captured }, null, 2));
  await page.screenshot({ path: info.outputPath(`${label}.png`) });
  return captured;
}
async function setup(page: Page, delayMs = 0, unavailable = false) {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const save = seed(), world = restoreSave(save)!, outcome = resolve(world, pickup, 0);
  const calculatedMs = stageRoomTurn(world, pickup, outcome).beats.reduce((n, beat) => n + beatDuration(beat), 0);
  expect(calculatedMs).toBeLessThan(5000);
  await page.addInitScript(({ save, key, preservedKeys, sampleRate, delayMs, unavailable }) => {
    localStorage.setItem(key, JSON.stringify(save));
    for (const other of preservedKeys) localStorage.setItem(other, 'pickup-voice-other-save-preserved');
    crypto.getRandomValues = ((array: Uint32Array) => { array.fill(0); return array; }) as typeof crypto.getRandomValues;
    const probe: PickupClock = { started: 0, events: [], texts: [], sounds: [], commits: 0, speechRequests: 0, plannerRequests: 0, speechAborts: 0, lastFrame: '', frameCount: 0 };
    Object.assign(window, { pickupClock: probe });
    const ms = () => performance.now() - probe.started;
    const mark = (kind: string, text?: string) => { if (probe.started) probe.events.push({ kind, ms: ms(), ...(text ? { text } : {}) }); };
    document.addEventListener('click', event => {
      const element = (event.target as Element | null)?.closest('button');
      const label = element?.getAttribute('aria-label') ?? element?.textContent?.trim();
      if (label === 'Send to Tilly') { probe.started = performance.now(); mark('send'); }
    }, true);
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } });
    class Recorder {
      static isTypeSupported() { return true; }
      state = 'inactive'; mimeType = 'audio/mp4';
      ondataavailable?: (event: { data: Blob }) => void; onstop?: () => void;
      start() { this.state = 'recording'; }
      stop() { this.state = 'inactive'; queueMicrotask(() => { this.ondataavailable?.({ data: new Blob([new Uint8Array(96)], { type: this.mimeType }) }); this.onstop?.(); }); }
    }
    Object.defineProperty(window, 'MediaRecorder', { configurable: true, value: Recorder });
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) { setItem.call(this, name, value); if (name === key && probe.started) { probe.commits++; mark('save'); } };
    const observe = () => {
      if (!probe.started) return;
      const action = document.querySelector('[data-room-event]');
      if (action) {
        const identity = `${action.getAttribute('data-room-event')}:${action.textContent}`;
        if (identity !== probe.lastFrame) { probe.lastFrame = identity; probe.frameCount++; probe.firstFrameMs ??= ms(); mark(`room:${action.getAttribute('data-room-event')}`, action.textContent ?? ''); }
      } else if (probe.frameCount && probe.finishMs === undefined && document.querySelector('[aria-label="Room playback"]')) { probe.finishMs = ms(); mark('room:finished'); }
    };
    new MutationObserver(observe).observe(document, { subtree: true, childList: true, attributes: true });
    const start = AudioBufferSourceNode.prototype.start, stop = AudioBufferSourceNode.prototype.stop;
    const voiceContexts = new WeakSet<BaseAudioContext>(), soundRecords = new WeakMap<AudioBufferSourceNode, Sound>();
    AudioBufferSourceNode.prototype.start = function (...args) {
      const buffer = this.buffer;
      if (buffer?.length === 1 && buffer.numberOfChannels === 1 && buffer.sampleRate === sampleRate) voiceContexts.add(this.context);
      if (voiceContexts.has(this.context) && buffer && buffer.length > 1 && probe.started) {
        const first = buffer.getChannelData(0).findIndex(value => Math.abs(value) > .005);
        if (first >= 0) {
          const waitMs = Math.max(0, ((args[0] ?? this.context.currentTime) - this.context.currentTime) * 1000) + first / buffer.sampleRate / this.playbackRate.value * 1000;
          const sound: Sound = { scheduledMs: ms() + waitMs, ended: false, stopped: false, audioState: this.context.state };
          probe.sounds.push(sound); soundRecords.set(this, sound); mark('audio:scheduled');
          setTimeout(() => { if (!sound.stopped) { sound.startedMs = ms(); sound.roomActive = !!document.querySelector('[data-room-event]'); mark('audio:first-sound'); } }, waitMs);
          this.addEventListener('ended', () => { sound.ended = true; mark('audio:ended'); }, { once: true });
        }
      }
      return start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) { const sound = soundRecords.get(this); if (sound) { sound.stopped = true; mark('audio:stopped'); } return stop.apply(this, args); };
    const original = window.fetch.bind(window);
    window.fetch = async (url, init) => {
      const path = String(url);
      if (path === '/api/living-dungeon/journey') { probe.plannerRequests++; mark('planner:start'); return original(url, init); }
      if (path !== '/api/living-dungeon/speak') return original(url, init);
      probe.speechRequests++; probe.texts.push(JSON.parse(String(init?.body)).text); mark('speech:request');
      await new Promise<void>((done, reject) => {
        const timer = setTimeout(done, delayMs);
        init?.signal?.addEventListener('abort', () => { clearTimeout(timer); probe.speechAborts++; mark('speech:aborted'); reject(new DOMException('aborted', 'AbortError')); }, { once: true });
      });
      if (init?.signal?.aborted) throw new DOMException('aborted', 'AbortError');
      if (unavailable) return new Response(JSON.stringify({ message: 'Voice is unavailable. Your pickup is unchanged.' }), { status: 503, headers: { 'content-type': 'application/json' } });
      const samples = sampleRate * 8, pcm = new Uint8Array(samples * 2), view = new DataView(pcm.buffer);
      for (let index = 0; index < samples; index++) view.setInt16(index * 2, 6000, true);
      mark('speech:pcm');
      return new Response(pcm, { headers: { 'content-type': 'audio/pcm' } });
    };
  }, { save, key: GUIDE_SAVE_KEY, preservedKeys: [SAVE_KEY, EXPEDITION_SAVE_KEY, HEART_SAVE_KEY], sampleRate: VOICE_SAMPLE_RATE, delayMs, unavailable });
  await page.route('**/api/living-dungeon/**', route => {
    if (route.request().url().endsWith('/transcribe')) return route.fulfill({ json: { text: 'Pick up everything still loose in the room.' } });
    if (!route.request().url().endsWith('/journey')) return route.abort();
    const body = route.request().postDataJSON(), current = restoreSave(body.save)!;
    return route.fulfill({ json: { source: 'ai', proposal: pickup, revision: current.turn, runId: current.runId, requestId: body.requestId } });
  });
  await page.goto('/living-dungeon/learn');
  await page.getByRole('button', { name: 'Speak with Tilly', exact: true }).click();
  await bubble(page).getByRole('button', { name: 'Start talking', exact: true }).click();
  await bubble(page).getByRole('button', { name: 'Send to Tilly', exact: true }).click();
  await expect.poll(async () => (await clock(page)).commits).toBe(1);
  return { save, outcome, calculatedMs };
}
async function committed(page: Page, expected: ReturnType<typeof resolve>) {
  const raw = await rawSave(page), world = restoreSave(JSON.parse(raw!))!;
  expect(world.turn).toBe(expected.world.turn);
  for (const id of remaining) expect(world.things.find(thing => thing.id === id)!.place).toBe('player');
  expect(world.things.find(thing => thing.id === 'key')!.place).toBe('gary');
  for (const key of [SAVE_KEY, EXPEDITION_SAVE_KEY, HEART_SAVE_KEY]) expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe('pickup-voice-other-save-preserved');
  return raw;
}
for (const delayMs of [0, 5000]) test(`automatic multi-pickup narration overlaps collection with ${delayMs}ms PCM preparation`, async ({ page }, info) => {
  const { outcome, calculatedMs } = await setup(page, delayMs);
  // Phase captures are visual evidence only. They add screenshot overhead to
  // candidate/public clocks, without changing onset/order/save assertions.
  if (delayMs === 5000) {
    await expect(page.getByLabel('Room playback')).toContainText('Preparing Tilly’s voice…');
    await page.screenshot({ path: info.outputPath('overlap-5000-preparing.png') });
  }
  await expect.poll(async () => (await clock(page)).sounds.some(sound => sound.startedMs !== undefined), { timeout: 15_000 }).toBe(true);
  if (delayMs === 5000) await page.screenshot({ path: info.outputPath('overlap-5000-speaking.png') });
  await expect.poll(async () => (await clock(page)).finishMs !== undefined, { timeout: 15_000 }).toBe(true);
  const measured = await record(page, info, `overlap-${delayMs}`), sound = measured.sounds[0];
  expect(measured.texts).toEqual(['Water jug is now in your satchel. Brass bell is now in your satchel.']);
  expect(measured.events.filter(event => event.kind === 'room:transfer').map(event => event.text)).toEqual(['Water jug · Your satchel', 'Brass bell · Your satchel']);
  expect(measured.plannerRequests).toBe(1); expect(measured.speechRequests).toBe(1); expect(measured.commits).toBe(1);
  expect(sound.audioState).toBe('running');
  expect(sound.startedMs!).toBeLessThan(measured.finishMs!);
  expect(sound.roomActive).toBe(true);
  expect(measured.finishMs! - measured.firstFrameMs!).toBeGreaterThanOrEqual(calculatedMs - 150);
  await committed(page, outcome);
});
test('room pause and replay never duplicate narration; explicit voice stop preserves the committed pickups', async ({ page }, info) => {
  const { outcome } = await setup(page), controls = page.getByLabel('Room playback');
  await expect.poll(async () => (await clock(page)).sounds.some(sound => sound.startedMs !== undefined)).toBe(true);
  await controls.getByRole('button', { name: 'Pause', exact: true }).click();
  const label = await page.locator('[data-room-event]').textContent(), saved = await committed(page, outcome);
  await page.waitForTimeout(300); expect(await page.locator('[data-room-event]').textContent()).toBe(label);
  expect((await clock(page)).sounds[0].stopped).toBe(false);
  await page.getByRole('button', { name: 'Speak with Tilly', exact: true }).click();
  await bubble(page).getByRole('button', { name: 'Stop voice', exact: true }).click();
  await expect.poll(async () => (await clock(page)).sounds[0].stopped).toBe(true);
  await bubble(page).getByRole('button', { name: 'Close Tilly’s voice conversation', exact: true }).click();
  await controls.getByRole('button', { name: 'Done', exact: true }).click();
  await controls.getByRole('button', { name: 'Replay room action', exact: true }).click();
  await controls.getByRole('button', { name: 'Done', exact: true }).click();
  const measured = await record(page, info, 'pause-stop-replay');
  expect(measured.speechRequests).toBe(1); expect(measured.plannerRequests).toBe(1); expect(measured.commits).toBe(1); expect(await rawSave(page)).toBe(saved);
});
test('stopping pending pickup speech prevents late audio and leaves the resolved room replayable', async ({ page }, info) => {
  const { outcome } = await setup(page, 5000), saved = await committed(page, outcome);
  await expect.poll(async () => (await clock(page)).speechRequests).toBe(1);
  await page.getByRole('button', { name: 'Speak with Tilly', exact: true }).click();
  await bubble(page).getByRole('button', { name: 'Cancel voice', exact: true }).click();
  await bubble(page).getByRole('button', { name: 'Close Tilly’s voice conversation', exact: true }).click();
  await expect.poll(async () => (await clock(page)).finishMs !== undefined).toBe(true);
  await page.waitForTimeout(5100);
  const controls = page.getByLabel('Room playback');
  await controls.getByRole('button', { name: 'Replay room action', exact: true }).click();
  await controls.getByRole('button', { name: 'Done', exact: true }).click();
  const measured = await record(page, info, 'stop-before-first-sound');
  expect(measured.sounds).toHaveLength(0); expect(measured.speechAborts).toBe(1); expect(measured.speechRequests).toBe(1); expect(measured.commits).toBe(1); expect(await rawSave(page)).toBe(saved);
});
test('unavailable pickup speech lets the room finish without another action or hidden audio request', async ({ page }, info) => {
  const { outcome } = await setup(page, 0, true);
  await expect.poll(async () => (await clock(page)).finishMs !== undefined).toBe(true);
  await expect(page.getByRole('button', { name: 'Hear reply again', exact: true })).toBeVisible();
  const measured = await record(page, info, 'voice-unavailable');
  expect(measured.sounds).toHaveLength(0); expect(measured.speechRequests).toBe(1); expect(measured.plannerRequests).toBe(1); expect(measured.commits).toBe(1); await committed(page, outcome);
});
test('pickup speech startup has a bounded deadline and cannot start after its fallback collection', async ({ page }, info) => {
  const { outcome } = await setup(page, 11_000), saved = await committed(page, outcome);
  await expect.poll(async () => (await clock(page)).speechAborts, { timeout: 13_000 }).toBe(1);
  await expect.poll(async () => (await clock(page)).finishMs !== undefined, { timeout: 8000 }).toBe(true);
  await expect(bubble(page).getByRole('alert')).toContainText('Voice interrupted');
  await page.getByRole('button', { name: 'Speak with Tilly', exact: true }).click();
  await expect(bubble(page).getByRole('alert')).toContainText('Tilly’s voice took too long to start.');
  // The 11s original arrival is past before this measurement; canceled audio
  // must never appear later, even though the resolved pickups remain real.
  const requestMs = (await clock(page)).events.find(event => event.kind === 'speech:request')!.ms;
  await expect.poll(() => page.evaluate(() => performance.now() - (window as unknown as { pickupClock: PickupClock }).pickupClock.started)).toBeGreaterThan(requestMs + 11_000);
  const measured = await record(page, info, 'startup-deadline');
  expect(measured.sounds).toHaveLength(0); expect(measured.speechRequests).toBe(1); expect(measured.plannerRequests).toBe(1); expect(measured.commits).toBe(1); expect(await rawSave(page)).toBe(saved);
});
test('manual room pause survives pickup voice preparation and resumes only when the player chooses Play', async ({ page }, info) => {
  const { outcome } = await setup(page, 5000), controls = page.getByLabel('Room playback'), action = page.locator('[data-room-event]');
  await expect(controls).toContainText('Preparing Tilly’s voice…');
  await controls.getByRole('button', { name: 'Pause', exact: true }).click();
  const initialKind = await action.getAttribute('data-room-event'), initialText = await action.textContent(), saved = await committed(page, outcome);
  await expect.poll(async () => (await clock(page)).sounds.some(sound => sound.startedMs !== undefined), { timeout: 10_000 }).toBe(true);
  await expect(controls.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await page.waitForTimeout(350);
  expect(await action.getAttribute('data-room-event')).toBe(initialKind); expect(await action.textContent()).toBe(initialText); expect((await clock(page)).finishMs).toBeUndefined();
  await controls.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(async () => (await clock(page)).finishMs !== undefined).toBe(true);
  await controls.getByRole('button', { name: 'Replay room action', exact: true }).click();
  await controls.getByRole('button', { name: 'Done', exact: true }).click();
  const measured = await record(page, info, 'pause-during-preparation');
  expect(measured.speechRequests).toBe(1); expect(measured.plannerRequests).toBe(1); expect(measured.commits).toBe(1); expect(await rawSave(page)).toBe(saved);
});
