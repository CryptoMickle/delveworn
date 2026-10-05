import { test, expect, type Page, type Route } from '@playwright/test';
import {
  GUIDE_SAVE_KEY, newLivingSave, restoreSave, departureProposal,
  type Save, type Proposal,
} from '../../app/living-dungeon/journey/engine';
import {
  SAVE_KEY, SIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY,
  HEART_SAVE_KEY, OPENING_SAVE_KEY, CAMPAIGN_SAVE_KEY,
} from '../../app/living-dungeon/journey/save-keys';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';
import { effect, proposal, wait } from '../fixtures/journey';
import { finishAction, onPhone } from './journey-navigation';

const compound = "Take Gary's key, free Milo with it, and leave the room with Milo.";
const remaining = ['Free Milo with the key.', 'Open the gate and leave with Milo.'];
const takeKey = proposal([effect({ kind: 'move', target: 'key', place: 'player' })], {
  risk: 'bold', understanding: "Take Gary's key without assuming permission.",
});
const acceptKey = proposal([effect({ kind: 'move', target: 'key', place: 'player' })], {
  garyDecision: 'accepts-deal', agreements: ['no-fire'], risk: 'uncertain',
  understanding: "Accept Gary's no-fire condition and borrow his key.",
});
const freeMilo = proposal([effect({ kind: 'unshackle', target: 'milo', materials: ['key'] })], {
  understanding: 'Free Milo with the key you now carry.',
});
const preserve = [SAVE_KEY, SIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, OPENING_SAVE_KEY, CAMPAIGN_SAVE_KEY];
type RequestBody = { text: string; save: Save; requestId: string; sequenceContinuation?: boolean; conversation: { selected: string | null; turns: { attempt: string; question: string }[] } };
const queueRegion = (page: Page) => page.getByRole('region', { name: 'Action queue', exact: true });
const rawSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
const world = async (page: Page) => restoreSave(JSON.parse((await rawSave(page))!))!;
const leaveRoom = (before: NonNullable<ReturnType<typeof restoreSave>>): Proposal => ({
  ...departureProposal(before, 1), risk: before.garyPermission ? 'safe' : 'bold',
});

async function openPanel(page: Page) {
  if (!await page.getByRole('region', { name: 'Your idea', exact: true }).isVisible()) {
    await page.getByRole('button', { name: 'Write', exact: true }).click();
  }
}
async function closePanel(page: Page) {
  const back = page.getByRole('button', { name: 'Back to the room', exact: true });
  if (await back.isVisible()) await back.click();
}
async function compose(page: Page, text: string) {
  await openPanel(page);
  const another = page.getByRole('button', { name: 'Try another idea', exact: true });
  if (await another.isVisible()) await another.click();
  await page.getByLabel('Describe your action and what you hope it will do.').fill(text);
  await page.getByRole('button', { name: 'Try this', exact: true }).click();
}

async function prepare(page: Page, highRoll = false) {
  const save = newLivingSave(), unexpected: string[] = [];
  // Every network service is blocked unless the test supplies its local reply.
  await page.route('**/api/living-dungeon/**', route => {
    unexpected.push(route.request().url()); return route.abort('blockedbyclient');
  });
  await page.addInitScript(({ raw, key, preserve, intro, highRoll }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    for (const savedKey of preserve) if (!localStorage.getItem(savedKey)) localStorage.setItem(savedKey, `preserved:${savedKey}`);
    localStorage.setItem(intro, 'seen'); localStorage.setItem('delveworn-room-view-v1', 'room');
    crypto.getRandomValues = ((array: Uint32Array) => { array.fill(highRoll ? 0xffffffff : 0); return array; }) as typeof crypto.getRandomValues;
  }, { raw: JSON.stringify(save), key: GUIDE_SAVE_KEY, preserve, intro: INTRODUCTION_KEY, highRoll });
  return { save, unexpected };
}
async function enter(page: Page) {
  await page.goto('/living-dungeon/learn');
  await expect(page.getByLabel('The room as it is now')).toBeVisible();
}
async function requestsFor(page: Page) {
  const requests: RequestBody[] = [], pending: Route[] = [];
  await page.route('**/api/living-dungeon/journey', route => {
    requests.push(route.request().postDataJSON()); pending.push(route);
  });
  return { requests, pending };
}
async function answer(route: Route, next: Proposal, queuedActions?: string[], firstAction?: string) {
  const body = route.request().postDataJSON() as RequestBody, before = restoreSave(body.save)!;
  await route.fulfill({ json: {
    source: 'ai', proposal: next, runId: before.runId, revision: before.turn, requestId: body.requestId,
    ...(queuedActions ? { queuedActions } : {}),
    ...(firstAction ? { firstAction } : {}),
  } });
}
async function pausePlayback(page: Page) {
  const playback = page.getByLabel('Room playback');
  await expect(playback.getByRole('button', { name: 'Done', exact: true })).toBeVisible();
  await playback.getByRole('button', { name: 'Pause', exact: true }).click();
}
async function visiblePlan(page: Page, expected = remaining) {
  await openPanel(page);
  const queue = queueRegion(page);
  // The compound reply expands its plan; the player need not discover a hidden list.
  await expect(queue.getByRole('list')).toBeVisible();
  await expect(queue.locator('li > span')).toHaveText(expected);
  await queue.getByRole('list').scrollIntoViewIfNeeded();
  return queue;
}
async function preserved(page: Page, unexpected: string[]) {
  for (const key of preserve) expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(`preserved:${key}`);
  expect(unexpected, 'No unmocked model, transcription, or speech API may run').toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}
async function settle(page: Page) {
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
}

test('one compound request displays an ordered plan and sends each step with the newly changed room', async ({ page }, info) => {
  test.setTimeout(90_000);
  const { unexpected } = await prepare(page), { requests, pending } = await requestsFor(page);
  await enter(page); await compose(page, compound);
  await expect.poll(() => pending.length).toBe(1);
  await answer(pending[0], takeKey, remaining); await pausePlayback(page);
  const roomQueue = page.getByLabel('Queue status');
  await expect(roomQueue.getByRole('listitem')).toHaveText(remaining);
  await expect(roomQueue.getByRole('list')).toBeInViewport();
  await page.screenshot({ path: info.outputPath('compound-room-queue.png'), fullPage: !onPhone(page) });
  const queue = await visiblePlan(page);
  await expect(queue).not.toContainText('Only one thing');
  expect(requests.map(request => request.text)).toEqual([compound]);
  expect((await world(page)).things.find(thing => thing.id === 'key')!.place).toBe('player');
  expect((await world(page)).things.find(thing => thing.id === 'milo')!.tags).toContain('bound');
  await page.screenshot({ path: info.outputPath('compound-ordered-plan.png'), fullPage: !onPhone(page) });

  await closePanel(page); await finishAction(page);
  await expect.poll(() => pending.length).toBe(2);
  const beforeRescue = restoreSave(requests[1].save)!;
  expect(requests[1].text).toBe(remaining[0]);
  expect(requests[0].sequenceContinuation).not.toBe(true);
  expect(requests[1].sequenceContinuation).toBe(true);
  expect(beforeRescue.turn).toBe(1);
  expect(beforeRescue.things.find(thing => thing.id === 'key')!.place).toBe('player');
  expect(beforeRescue.things.find(thing => thing.id === 'milo')!.tags).toContain('bound');
  await answer(pending[1], freeMilo); await pausePlayback(page);
  expect(requests).toHaveLength(2);
  await finishAction(page); await expect.poll(() => pending.length).toBe(3);
  await expect(page.locator('[data-character="milo"] [data-restraint-art]')).toHaveCount(0);
  const beforeDeparture = restoreSave(requests[2].save)!;
  expect(requests[2].text).toBe(remaining[1]);
  expect(requests[2].sequenceContinuation).toBe(true);
  expect(beforeDeparture.turn).toBe(2);
  expect(beforeDeparture.things.find(thing => thing.id === 'key')!.place).toBe('player');
  expect(beforeDeparture.things.find(thing => thing.id === 'milo')!.tags).not.toContain('bound');
  await answer(pending[2], leaveRoom(beforeDeparture));
  await expect.poll(async () => (await world(page)).room).toBe(1);
  await expect(page.getByLabel('Queue status')).toHaveCount(0);
  const after = await world(page);
  expect(after.things.find(thing => thing.id === 'milo')!.room).toBe('party');
  expect(after.things.find(thing => thing.id === 'milo')!.place).toBe('entry');
  expect(requests.map(request => request.text)).toEqual([compound, ...remaining]);
  const saved = await rawSave(page);
  expect(JSON.parse(saved!).entries).toHaveLength(3);
  await page.reload(); await expect(page.getByLabel('The room as it is now')).toBeVisible();
  expect(await rawSave(page)).toBe(saved); await settle(page); expect(requests).toHaveLength(3);
  await preserved(page, unexpected);
});

test('a failed first step keeps both remaining intentions paused and never tries to free or move Milo', async ({ page }, info) => {
  const { unexpected } = await prepare(page, true), { requests, pending } = await requestsFor(page);
  await enter(page); await compose(page, compound); await expect.poll(() => pending.length).toBe(1);
  await answer(pending[0], takeKey, remaining); await finishAction(page);
  await expect(page.getByLabel('Queue status')).toContainText('Paused');
  await visiblePlan(page); await settle(page); expect(requests).toHaveLength(1);
  const after = await world(page);
  expect(after.turn).toBe(1);
  expect(after.things.find(thing => thing.id === 'key')!.place).toBe('gary');
  expect(after.things.find(thing => thing.id === 'milo')!.tags).toContain('bound');
  expect(after.room).toBe(0);
  await page.screenshot({ path: info.outputPath('compound-first-step-failed.png'), fullPage: !onPhone(page) });
  await preserved(page, unexpected);
});

test('Gary giving terms pauses later steps even though his reply succeeds', async ({ page }) => {
  const { unexpected } = await prepare(page), { requests, pending } = await requestsFor(page);
  await enter(page); await compose(page, compound); await expect.poll(() => pending.length).toBe(1);
  await answer(pending[0], proposal([effect({ target: 'gary', text: 'Promise to light no fires, and I will lend you the key.' })], {
    garyDecision: 'counteroffer', risk: 'uncertain', understanding: 'Hear Gary\u2019s terms without accepting them.',
  }), remaining);
  await finishAction(page); await expect(page.getByLabel('Queue status')).toContainText('Paused');
  await visiblePlan(page); await settle(page); expect(requests).toHaveLength(1);
  const after = await world(page);
  expect(after.turn).toBe(1); expect(after.garyPermission).toBe(false); expect(after.agreements).toEqual([]);
  expect(after.things.find(thing => thing.id === 'key')!.place).toBe('gary');
  expect(after.things.find(thing => thing.id === 'milo')!.tags).toContain('bound');
  await preserved(page, unexpected);
});

test('a compound plan that exceeds queue capacity preserves existing ideas and executes no first step', async ({ page }) => {
  const { unexpected } = await prepare(page), { requests, pending } = await requestsFor(page);
  await enter(page); const unchanged = await rawSave(page);
  await compose(page, compound); await expect.poll(() => pending.length).toBe(1);
  await openPanel(page); const queue = queueRegion(page);
  if (!await queue.getByLabel('Next idea', { exact: true }).isVisible()) await queue.getByRole('button', { name: /^Queue/ }).click();
  const existing = Array.from({ length: 5 }, (_, index) => `Wait and reconsider step ${index + 1}.`);
  for (const text of existing) {
    await queue.getByLabel('Next idea', { exact: true }).fill(text);
    await queue.getByRole('button', { name: 'Add to queue', exact: true }).click();
  }
  await answer(pending[0], takeKey, remaining);
  await expect(page.getByLabel('Queue status')).toContainText('Paused');
  await expect(queue.locator('li > span')).toHaveText(existing);
  await settle(page); expect(requests).toHaveLength(1); expect(await rawSave(page)).toBe(unchanged);
  expect((await world(page)).things.find(thing => thing.id === 'key')!.place).toBe('gary');
  await preserved(page, unexpected);
});

test('a clarification holds the plan until the player answers and explicitly resumes it', async ({ page }) => {
  test.setTimeout(90_000);
  const { unexpected } = await prepare(page), { requests, pending } = await requestsFor(page);
  await enter(page); await compose(page, compound); await expect.poll(() => pending.length).toBe(1);
  await answer(pending[0], proposal([], {
    status: 'clarify', understanding: "You want Gary's key before freeing Milo and leaving.",
    reason: "Will you accept Gary's condition that you light no fires?",
  }), remaining, "Take Gary's key.");
  await expect(page.getByRole('heading', { name: 'One thing to work out.' })).toBeVisible();
  const queue = await visiblePlan(page);
  await expect(page.getByLabel('Queue status')).toContainText('Paused');
  await expect(queue.getByRole('button', { name: 'Resume queue', exact: true })).toBeDisabled();
  expect((await world(page)).turn).toBe(0); expect(requests).toHaveLength(1);
  const clarification = page.getByRole('region', { name: 'Clarify your idea', exact: true });
  await clarification.getByRole('textbox').fill("Yes. I accept Gary's no-fire condition; take his key first.");
  await clarification.getByRole('button', { name: 'Try this', exact: true }).click();
  await expect.poll(() => pending.length).toBe(2);
  expect(requests[1].conversation.turns[0].attempt).toBe("Take Gary's key.");
  await answer(pending[1], acceptKey); await finishAction(page);
  await visiblePlan(page); await expect(page.getByLabel('Queue status')).toContainText('Paused');
  await settle(page); expect(requests).toHaveLength(2);
  await queue.getByRole('button', { name: 'Resume queue', exact: true }).click();
  await expect.poll(() => pending.length).toBe(3);
  expect(requests[2].text).toBe(remaining[0]);
  expect(requests[1].sequenceContinuation).toBe(true);
  expect(requests[2].sequenceContinuation).toBe(true);
  expect(restoreSave(requests[2].save)!.things.find(thing => thing.id === 'key')!.place).toBe('player');
  await closePanel(page); await answer(pending[2], freeMilo); await finishAction(page);
  await expect.poll(() => pending.length).toBe(4);
  await answer(pending[3], leaveRoom(restoreSave(requests[3].save)!));
  await expect.poll(async () => (await world(page)).room).toBe(1);
  expect(requests.map(request => request.text).slice(2)).toEqual(remaining);
  await preserved(page, unexpected);
});

test('stopping a pending queued step rejects its late reply and pauses the remaining departure', async ({ page }) => {
  const { unexpected } = await prepare(page), { requests, pending } = await requestsFor(page);
  await enter(page); await compose(page, compound); await expect.poll(() => pending.length).toBe(1);
  await answer(pending[0], takeKey, remaining); await finishAction(page);
  await expect.poll(() => pending.length).toBe(2);
  const committed = await rawSave(page);
  await openPanel(page);
  await page.getByRole('button', { name: 'Stop waiting', exact: true }).click();
  await expect(page.getByLabel('Queue status')).toContainText('Paused');
  await answer(pending[1], freeMilo).catch(() => {}); await settle(page);
  await visiblePlan(page, [remaining[1]]);
  expect(await rawSave(page)).toBe(committed); expect(requests).toHaveLength(2);
  expect((await world(page)).things.find(thing => thing.id === 'milo')!.tags).toContain('bound');
  expect((await world(page)).room).toBe(0); await preserved(page, unexpected);
});

test('a new approach pauses the compound plan instead of automatically continuing its old rescue', async ({ page }) => {
  const { unexpected } = await prepare(page), { requests, pending } = await requestsFor(page);
  await enter(page); await compose(page, compound); await expect.poll(() => pending.length).toBe(1);
  await answer(pending[0], takeKey, remaining); await pausePlayback(page);
  await compose(page, 'Wait and reconsider the plan.'); await expect.poll(() => pending.length).toBe(2);
  expect(requests[1].text).toBe('Wait and reconsider the plan.');
  await answer(pending[1], wait); await finishAction(page);
  await expect(page.getByLabel('Queue status')).toContainText('Paused');
  await visiblePlan(page); await settle(page);
  expect(requests.map(request => request.text)).toEqual([compound, 'Wait and reconsider the plan.']);
  expect((await world(page)).things.find(thing => thing.id === 'milo')!.tags).toContain('bound');
  expect((await world(page)).room).toBe(0); await preserved(page, unexpected);
});

test('a compound reply arriving after cancellation cannot create ghost queue items or change the save', async ({ page }) => {
  const { unexpected } = await prepare(page), { requests, pending } = await requestsFor(page);
  await enter(page); const unchanged = await rawSave(page);
  await compose(page, compound); await expect.poll(() => pending.length).toBe(1);
  await page.getByRole('button', { name: 'Stop waiting', exact: true }).click();
  await answer(pending[0], takeKey, remaining).catch(() => {}); await settle(page);
  await expect(page.getByLabel('Queue status')).toHaveCount(0);
  expect(await rawSave(page)).toBe(unchanged); expect(requests).toHaveLength(1);
  expect((await world(page)).things.find(thing => thing.id === 'key')!.place).toBe('gary');
  expect((await world(page)).things.find(thing => thing.id === 'milo')!.tags).toContain('bound');
  await preserved(page, unexpected);
});

type VoiceHarness = { emit(ms: number, volume?: number): void; captureRate: number; microphoneStarts: number; clicks: number; speechRequests: number };
async function installVoice(page: Page) {
  await page.addInitScript(() => {
    const state: VoiceHarness = { emit() {}, captureRate: 48000, microphoneStarts: 0, clicks: 0, speechRequests: 0 };
    Object.assign(window, { compoundVoiceTest: state }); document.addEventListener('click', () => state.clicks++);
    let input: ((event: { data: Float32Array }) => void) | null = null;
    const track = { stop() {}, addEventListener() {}, getSettings() { return { echoCancellation: true }; } };
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: {
      getUserMedia: async () => { state.microphoneStarts++; return { getTracks: () => [track], getAudioTracks: () => [track] }; },
    } });
    Object.defineProperty(AudioContext.prototype, 'audioWorklet', { configurable: true, get() { return { addModule: async () => {} }; } });
    AudioContext.prototype.createMediaStreamSource = (() => ({ connect() {}, disconnect() {} })) as unknown as typeof AudioContext.prototype.createMediaStreamSource;
    class Worklet {
      port = { get onmessage() { return input; }, set onmessage(value) { input = value; }, close() {} };
      constructor(context: AudioContext) { state.captureRate = context.sampleRate; }
      connect() {} disconnect() {}
    }
    Object.defineProperty(window, 'AudioWorkletNode', { configurable: true, value: Worklet });
    state.emit = (ms, volume = 0) => {
      const size = Math.round(state.captureRate * .02);
      for (let frame = 0; frame < ms / 20; frame++) input?.({ data: Float32Array.from({ length: size }, (_, index) => index % 2 ? volume : -volume) });
    };
    setInterval(() => state.emit(100), 100);
    const nativeFetch = window.fetch.bind(window);
    window.fetch = async (url, init) => {
      if (String(url) !== '/api/living-dungeon/speak') return nativeFetch(url, init);
      state.speechRequests++;
      const pcm = new Uint8Array(24000 * 2), samples = new DataView(pcm.buffer);
      for (let index = 0; index < pcm.length / 2; index++) samples.setInt16(index * 2, Math.sin(index / 20) * 800, true);
      return new Response(pcm, { headers: { 'content-type': 'audio/pcm' } });
    };
  });
}

test('one spoken compound utterance advances the same plan without more speech or clicks', async ({ page }) => {
  test.setTimeout(120_000);
  const { unexpected } = await prepare(page), { requests, pending } = await requestsFor(page);
  await installVoice(page);
  let transcriptions = 0;
  await page.route('**/api/living-dungeon/transcribe', async route => {
    transcriptions++; expect(await route.request().headerValue('content-type')).toBe('audio/wav');
    await route.fulfill({ json: { text: compound } });
  });
  await enter(page); await page.getByRole('button', { name: 'Start voice play', exact: true }).click();
  await expect(page.getByRole('button', { name: 'End voice mode', exact: true })).toHaveAttribute('data-voice-state', 'Listening');
  await page.evaluate(() => {
    const voice = (window as unknown as { compoundVoiceTest: VoiceHarness }).compoundVoiceTest;
    voice.emit(400, .08); voice.emit(2400);
  });
  await expect.poll(() => pending.length).toBe(1);
  await answer(pending[0], takeKey, remaining);
  await expect.poll(() => pending.length, { timeout: 30_000 }).toBe(2);
  expect(restoreSave(requests[1].save)!.things.find(thing => thing.id === 'key')!.place).toBe('player');
  await answer(pending[1], freeMilo);
  await expect.poll(() => pending.length, { timeout: 30_000 }).toBe(3);
  expect(restoreSave(requests[2].save)!.things.find(thing => thing.id === 'milo')!.tags).not.toContain('bound');
  await answer(pending[2], leaveRoom(restoreSave(requests[2].save)!));
  await expect.poll(async () => (await world(page)).room).toBe(1);
  expect(requests.map(request => request.text)).toEqual([compound, ...remaining]);
  expect(transcriptions).toBe(1);
  const voice = await page.evaluate(() => {
    const state = (window as unknown as { compoundVoiceTest: VoiceHarness }).compoundVoiceTest;
    return { clicks: state.clicks, microphoneStarts: state.microphoneStarts, speechRequests: state.speechRequests };
  });
  expect(voice.clicks).toBe(1); expect(voice.microphoneStarts).toBe(1); expect(voice.speechRequests).toBeGreaterThan(0);
  await preserved(page, unexpected);
});
