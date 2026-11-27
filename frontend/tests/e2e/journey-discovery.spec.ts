import { test, expect, type Page } from '@playwright/test';
import { restoreSave, type Save } from '../../app/living-dungeon/journey/engine';
import { CAMPAIGN_SAVE_KEY, SAVE_KEY, SIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';
import { roomLayout } from '../../app/living-dungeon/journey/scene-layout';
import { characterName } from '../../app/living-dungeon/character-identity';
import { discoveryJourney, discoverySceneSave, type DiscoveryCheckpoint } from '../fixtures/discovery';
import { bankGroundCraftSave } from '../fixtures/room-escape';
import { discoveryActionProposal, discoveryReadProposal } from '../../app/living-dungeon/journey/discovery-rules';
import { beforePathsKey } from '../../app/living-dungeon/journey/discovery-adoption';
import { handleJourney, journeyAiInternals } from '../../app/living-dungeon/journey/ai.server';
import { compose, finishAction, closePanel, openPanel } from './journey-navigation';

// Fresh Playwright contexts, synthetic controlled saves and intercepted API
// routes only. These checks do not access user saves or pay any provider.
const protectedKeys = [SAVE_KEY, SIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY];
const preserved = 'synthetic-other-save-do-not-change';
const current = async (page: Page) => restoreSave(JSON.parse((await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY))!))!;
const scene = (page: Page) => page.getByLabel('The room as it is now');
const floor = (page: Page) => page.getByRole('group', { name: /^Room floor/ });
async function setup(page: Page, save: Save) {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({ save, key, intro, keys, preserved }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    keys.forEach(other => { if (!localStorage.getItem(other)) localStorage.setItem(other, preserved); });
    localStorage.setItem(intro, 'seen'); localStorage.setItem('delveworn-room-view-v1', 'page');
    crypto.getRandomValues = ((a: Uint32Array) => { a.fill(0); return a; }) as typeof crypto.getRandomValues;
  }, { save, key: CAMPAIGN_SAVE_KEY, intro: INTRODUCTION_KEY, keys: protectedKeys, preserved });
  await page.route('**/api/living-dungeon/speak', route => route.abort('blockedbyclient'));
  await page.route('**/api/living-dungeon/transcribe', route => route.abort('blockedbyclient'));
  return errors;
}
async function protectedSaves(page: Page) {
  expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), protectedKeys)).toEqual(protectedKeys.map(() => preserved));
}
async function imagesReady(page: Page) {
  await floor(page).evaluate(async node => {
    const background = getComputedStyle(node).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    const urls = [...Array.from(node.querySelectorAll<SVGImageElement>('image'), image => image.href.baseVal), ...(background ? [background] : [])];
    await Promise.all([...new Set(urls)].map(async url => { const image = new Image(); image.src = url; await image.decode(); }));
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
}

const bridgeName = 'Driftwood bridge';
function bridgeOnBank() {
  const save = bankGroundCraftSave(bridgeName);
  const bridge = restoreSave(save)!.things.find(thing => thing.name === bridgeName)!;
  return { save, bridge };
}

test('a ground-built river bridge can be laid from the dry bank and stays visible on reload', async ({ page, hasTouch }, info) => {
  const { save, bridge } = bridgeOnBank();
  const before = restoreSave(save)!;
  const calls: string[] = [];
  const errors = await setup(page, save);
  await page.route('**/api/living-dungeon/**', route => { calls.push(route.request().url()); return route.abort(); });
  await page.goto('/living-dungeon');
  await expect(scene(page)).toBeVisible();
  await expect(floor(page)).toHaveAttribute('data-river-side', 'bank');
  const art = floor(page).locator('[data-river-support="deck"]');
  await expect(art).toHaveCount(0);
  await expect(floor(page).getByRole('button', { name: /^Inspect Driftwood bridge(?: |$)/ })).toHaveAttribute('data-river-construction', 'true');
  await imagesReady(page);
  await floor(page).screenshot({ path: info.outputPath('river-before-bridge.jpg'), quality: 88, type: 'jpeg' });

  const river = floor(page).locator('[data-scene-target="safari-river"]');
  const inspectRiver = async () => {
    if (hasTouch) await river.tap();
    else await river.click();
    const chooser = floor(page).getByRole('group', { name: 'Choose what to inspect' });
    if (await chooser.isVisible()) {
      const pickRiver = chooser.getByRole('button', { name: 'Inspect River crossing', exact: true });
      if (hasTouch) await pickRiver.tap();
      else await pickRiver.click();
    }
  };
  await inspectRiver();
  const lay = page.getByRole('button', { name: /^Lay Driftwood bridge across the river/ });
  await expect(lay).toBeEnabled();
  if (hasTouch) await lay.tap();
  else await lay.click();

  const attached = { target: 'safari-river', material: bridge.id, mode: 'brace' };
  await expect.poll(async () => (await current(page)).attachments).toContainEqual(attached);
  const after = await current(page);
  expect(after.turn).toBe(before.turn + 1);
  expect(after.room).toBe(13);
  expect(after.discovery?.riverSide).toBe('bank');
  await closePanel(page);
  await expect(art).toBeVisible();
  await expect(art).toHaveAccessibleName(/Driftwood bridge/i);
  await art.locator('img').evaluate(image => (image as HTMLImageElement).decode());
  await floor(page).screenshot({ path: info.outputPath('river-with-bridge.jpg'), quality: 88, type: 'jpeg' });

  const committed = await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
  await page.reload();
  await expect(art).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY)).toBe(committed);
  expect(await current(page)).toEqual(after);

  await inspectRiver();
  const returnAcross = page.locator('button[data-quick-action="return-across-river"]');
  await expect(returnAcross).toBeEnabled();
  if (hasTouch) await returnAcross.tap();
  else await returnAcross.click();
  await expect.poll(async () => (await current(page)).discovery?.riverSide).toBe('ledge');
  expect((await current(page)).attachments).toContainEqual(attached);
  await expect(art).toBeVisible();
  expect(calls).toEqual([]);
  expect(errors).toEqual([]);
  await protectedSaves(page);
});

test('a legacy river bridge installed while crossing renders on load and supports the checked return', async ({ page }) => {
  const { save, bridge } = bridgeOnBank();
  const run = discoveryJourney(save);
  run.take(bridge.id);
  run.act('safari-river', 'return');
  run.act('safari-river', 'cross', '', [bridge.id]);
  const installed = run.save();
  const before = run.world();
  const calls: string[] = [];
  const errors = await setup(page, installed);
  await page.route('**/api/living-dungeon/**', route => { calls.push(route.request().url()); return route.abort(); });
  await page.goto('/living-dungeon');
  const art = floor(page).locator('[data-river-support="deck"]');
  await expect(art).toBeVisible();
  await expect(art).toHaveAccessibleName(/Driftwood bridge/i);
  const committed = await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
  await page.reload();
  await expect(art).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY)).toBe(committed);

  await openPanel(page, 'travel');
  const route = page.getByRole('group', { name: 'Travel to The Watch Room', exact: true });
  await expect(route).toContainText('100% chance');
  await route.getByRole('button', { name: /^Cross back and return upstairs/ }).click();
  await expect.poll(async () => (await current(page)).room).toBe(0);
  const returned = await current(page);
  expect(returned.turn).toBe(before.turn + 2);
  expect(returned.attachments).toContainEqual({ target: 'safari-river', material: bridge.id, mode: 'brace' });
  expect(calls).toEqual([]);
  expect(errors).toEqual([]);
  await protectedSaves(page);
});

for (const checkpoint of ['undercroft', 'safari-ledge', 'safari-bank', 'safari-riding', 'face-passage', 'court', 'queen'] as DiscoveryCheckpoint[]) {
  test(`new place gallery: ${checkpoint} has visible art and accessible targets`, async ({ page }, info) => {
    const save = discoverySceneSave(checkpoint), world = restoreSave(save)!;
    const errors = await setup(page, save); const calls: string[] = [];
    await page.route('**/api/living-dungeon/journey', route => { calls.push(route.request().url()); return route.abort(); });
    await page.goto('/living-dungeon/campaign'); await expect(scene(page)).toBeVisible(); await imagesReady(page);
    const localIds = world.room === 12 ? ['password-chest', 'password-plaque', 'rune-keeper'] : world.room === 13 ? ['safari-river', 'safari-crocodile', 'safari-wildebeest'] : world.room === 14 ? ['face-inscription', 'hidden-court-door', 'face-return'] : ['court-king', 'court-queen', 'court-charter'];
    const targets = world.things.filter(thing => localIds.includes(thing.id));
    expect(targets.length).toBeGreaterThan(1);
    for (const target of targets) {
      const name = target.id === 'safari-river' ? /^Inspect River crossing(?: |$)/ : `Inspect ${characterName(target)}`;
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    if (checkpoint === 'safari-riding') {
      const rider = floor(page).locator('[data-person-id="player"][data-mounted="true"]');
      await expect(rider).toBeVisible();
      const avatar = rider.locator('svg[data-mounted-avatar]');
      await expect(avatar).toBeVisible();
      expect(await avatar.evaluate(node => getComputedStyle(node).overflow)).toBe('hidden');
    }
    await floor(page).screenshot({ path: info.outputPath(`discovery-${checkpoint}.png`) });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    if (page.viewportSize()!.width <= 600) {
      const story = page.getByRole('region', { name: 'Your situation', exact: true }).locator('details').filter({ has: page.locator('summary', { hasText: 'About this place' }) });
      await expect(story).toHaveCount(1); await expect(story).not.toHaveAttribute('open', '');
      const painting = (await floor(page).boundingBox())!, dock = (await page.getByRole('navigation', { name: 'Room actions', exact: true }).boundingBox())!;
      const visibleHeight = Math.max(0, Math.min(painting.y + painting.height, dock.y) - Math.max(0, painting.y));
      expect(visibleHeight).toBeGreaterThanOrEqual(painting.height * .9);
    }
    await page.screenshot({ path: info.outputPath(`discovery-${checkpoint}-viewport.png`) });
    const raw = await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
    await page.reload(); await expect(scene(page)).toBeVisible();
    expect(await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY)).toBe(raw);
    expect((await current(page)).room).toBe(world.room); expect(calls).toEqual([]); expect(errors).toEqual([]); await protectedSaves(page);
  });
}

test('taking the stairs leaves locked Milo in the right room and the open return stays usable', async ({ page }, info) => {
  test.setTimeout(90_000);
  const save = discoverySceneSave('opening'), before = restoreSave(save)!;
  const miloLabel = `Inspect ${characterName(before.things.find(thing => thing.id === 'milo')!)}`;
  const errors = await setup(page, save); const calls: string[] = [];
  await page.route('**/api/living-dungeon/journey', route => { calls.push(route.request().url()); return route.abort(); });
  await page.goto('/living-dungeon/campaign'); await expect(scene(page)).toBeVisible();
  await openPanel(page, 'travel');
  await page.getByRole('group', { name: 'Travel to The Undercroft', exact: true }).getByRole('button').click(); await finishAction(page); await closePanel(page);
  let world = await current(page);
  expect(world.room).toBe(12); expect(world.miloWaiting?.room).toBe(0); expect(world.things.find(thing => thing.id === 'milo')?.tags).toContain('bound');
  await expect(page.getByRole('button', { name: miloLabel, exact: true })).toHaveCount(0);
  await floor(page).screenshot({ path: info.outputPath('stairs-leave-milo-safely.png') });
  await openPanel(page, 'travel');
  await page.getByRole('group', { name: 'Travel to The Watch Room', exact: true }).getByRole('button').click(); await finishAction(page); await closePanel(page);
  world = await current(page); expect(world.room).toBe(0); expect(world.turn).toBe(before.turn + 2);
  await expect(page.getByRole('button', { name: miloLabel, exact: true })).toBeVisible();
  expect(world.things.find(thing => thing.id === 'door')?.tags).toEqual(before.things.find(thing => thing.id === 'door')?.tags);
  expect(calls).toEqual([]); expect(errors).toEqual([]); await protectedSaves(page);
});

test('an English password request opens the actual chest after reading and preserves it on reload', async ({ page }, info) => {
  test.setTimeout(90_000);
  const initial = discoverySceneSave('undercroft'), before = restoreSave(initial)!;
  const errors = await setup(page, initial); let requests = 0, providers = 0;
  journeyAiInternals.clearCache();
  await page.route('**/api/living-dungeon/journey', async route => {
    requests++; const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    const plan = requests === 1 ? discoveryReadProposal(world, 'password-plaque')! : discoveryActionProposal(world, 'password-chest', 'password', 'dawn');
    const response = await handleJourney(new Request(route.request().url(), { method: 'POST', headers: { origin: new URL(route.request().url()).origin, 'content-type': 'application/json' }, body: JSON.stringify(body) }), {
      env: { LIVING_DUNGEON_AI_ENABLED: 'true', OPENAI_API_KEY: 'test-only' }, authorize: async () => 'allowed',
      fetchImpl: async () => { providers++; return Response.json({ status: 'completed', output_text: JSON.stringify(plan) }); },
    });
    await route.fulfill({ status: response.status, json: await response.json() });
  });
  await page.goto('/living-dungeon/campaign'); await expect(scene(page)).toBeVisible();
  await compose(page, 'Read the plaque beside the chest and remember its clue.'); await finishAction(page);
  expect((await current(page)).turn).toBe(before.turn);
  await compose(page, 'Say dawn to open the password chest.'); await finishAction(page); await closePanel(page);
  const after = await current(page); expect(after.things.find(thing => thing.id === 'password-chest')?.tags).toContain('open');
  expect(after.things.filter(thing => thing.id === 'dawn-medallion')).toHaveLength(1);
  await floor(page).screenshot({ path: info.outputPath('password-chest-actually-open.png') });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath('password-chest-viewport.png') });
  const raw = await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY); await page.reload(); await expect(scene(page)).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY)).toBe(raw);
  expect(requests).toBe(2); expect(providers).toBe(2); expect(errors).toEqual([]); await protectedSaves(page);
});


test('an existing campaign adds the new paths explicitly and keeps its exact earlier backup', async ({ page }, info) => {
  const save = discoverySceneSave('opening'); delete save.discoveryVersion; delete save.discoveryEntries;
  const before = restoreSave(save)!;
  const errors = await setup(page, save); const calls: string[] = [];
  await page.route('**/api/living-dungeon/journey', route => { calls.push(route.request().url()); return route.abort(); });
  await page.goto('/living-dungeon/campaign'); await expect(scene(page)).toBeVisible();
  const original = await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
  await expect(page.getByRole('button', { name: /^Inspect Stairs to the Undercroft(?: |$)/ })).toHaveCount(0);
  await openPanel(page, 'travel');
  await page.getByRole('region', { name: 'Add new paths', exact: true }).getByRole('button', { name: 'Explore new paths', exact: true }).click();
  await closePanel(page); await expect(page.getByRole('button', { name: /^Inspect Stairs to the Undercroft(?: |$)/ })).toBeVisible();
  const added = await current(page), backupKey = beforePathsKey(CAMPAIGN_SAVE_KEY, save);
  expect(added.discovery).toBeTruthy(); expect(added.turn).toBe(before.turn); expect(added.room).toBe(before.room);
  expect(added.things.filter(thing => before.things.some(old => old.id === thing.id))).toEqual(before.things);
  expect(await page.evaluate(key => localStorage.getItem(key), backupKey)).toBe(original);
  await floor(page).screenshot({ path: info.outputPath('existing-journey-new-paths.png') });
  const committed = await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
  await page.reload(); await expect(scene(page)).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY)).toBe(committed);
  expect(await page.evaluate(key => localStorage.getItem(key), backupKey)).toBe(original);
  expect(calls).toEqual([]); expect(errors).toEqual([]); await protectedSaves(page);
});


test('a real ride plays both actors together, honours pause and speed, and reloads the same committed feet', async ({ page }, info) => {
  test.setTimeout(90_000);
  const seed = discoverySceneSave('safari-settled'), before = restoreSave(seed)!;
  const errors = await setup(page, seed); let calls = 0;
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/api/living-dungeon/journey', async route => {
    calls++; const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    await route.fulfill({ json: { source: 'ai', proposal: discoveryActionProposal(world, 'safari-wildebeest', 'ride'), revision: world.turn, runId: world.runId, requestId: body.requestId } });
  });
  await page.goto('/living-dungeon/campaign'); await expect(scene(page)).toBeVisible();
  const animal = floor(page).locator('[data-person-id="safari-wildebeest"]');
  const player = floor(page).locator('[data-person-id="player"]');
  const playerLabel = floor(page).locator('[data-label-for="player"]');
  await expect(player).not.toHaveAttribute('data-mounted', 'true'); await expect(playerLabel).toBeVisible();
  expect((await current(page)).discovery?.riding).toBe(false);
  const captionGeometry = async () => floor(page).evaluate(node => {
    const avatar = node.querySelector<SVGElement>('[data-person-id="player"] svg[data-mounted-avatar]');
    const label = node.querySelector<HTMLElement>('[data-label-for="player"]');
    if (!avatar || !label) throw new Error('A mounted rider needs visible artwork and its own caption.');
    const floor = node.getBoundingClientRect(), art = avatar.getBoundingClientRect(), caption = label.getBoundingClientRect();
    return {
      separation: Math.abs(caption.x + caption.width / 2 - art.x - art.width / 2) / floor.width,
      captionLeft: (caption.left - floor.left) / floor.width,
      avatarCentre: (art.x + art.width / 2 - floor.left) / floor.width,
    };
  });
  const assertRiderCaption = async () => {
    await expect(playerLabel).toBeVisible();
    // A collision-avoidance label may move above or below the rider, but must
    // stay recognisably attached to the visible avatar on the actual dry bank.
    await expect.poll(async () => (await captionGeometry()).separation, { message: 'You must stay centred on the moving mounted avatar.' }).toBeLessThanOrEqual(.04);
    await expect.poll(async () => (await captionGeometry()).captionLeft, { message: 'The mounted player caption must remain on the dry bank.' }).toBeGreaterThanOrEqual(.66);
    await expect.poll(async () => (await captionGeometry()).avatarCentre).toBeGreaterThanOrEqual(.68);
  };
  await compose(page, 'Mount the settled wildebeest and ride along the dry bank.');
  const controls = page.getByLabel('Room playback'); await expect(controls).toBeVisible();
  const pause = controls.getByRole('button', { name: 'Pause', exact: true }); if (await pause.isVisible()) await pause.click();
  await closePanel(page);
  for (let n = 0; n < 35; n++) {
    if (await animal.getAttribute('data-reaction') === 'approach' && await player.getAttribute('data-mounted') === 'true') break;
    await controls.getByRole('button', { name: 'Next', exact: true }).click();
  }
  await expect(animal).toHaveAttribute('data-reaction', 'approach'); await expect(player).toHaveAttribute('data-mounted', 'true');
  const mounted = player.locator('svg[data-mounted-avatar]');
  await expect(mounted.locator('image[href$="safari-wildebeest-ridden-v1.webp"]')).toHaveCount(1);
  await expect(animal).toHaveAttribute('data-mount-target', 'true');
  await expect(mounted).toHaveAttribute('data-mount-gait', 'walk');
  const legs = mounted.locator('[data-stride-pair]');
  await expect(legs).toHaveCount(4);
  expect(await legs.evaluateAll(segments => segments.map(leg => leg.getAnimations()[0]?.playState))).toEqual(Array(4).fill('paused'));
  const pair = floor(page).locator('[data-person-id="safari-wildebeest"], [data-person-id="player"]');
  const pose = async () => pair.evaluateAll(nodes => nodes.map(node => {
    const animation = node.getAnimations().find(animation => (animation.effect as KeyframeEffect).getKeyframes().some(frame => frame.left !== undefined && frame.top !== undefined));
    if (!animation) throw new Error('Both actual actors need native left/top route animations.');
    return { state: animation.playState, time: Number(animation.currentTime), duration: Number(animation.effect!.getTiming().duration), rate: animation.playbackRate, frames: (animation.effect as KeyframeEffect).getKeyframes() };
  }));
  for (const progress of [.15, .5, .85, .4]) {
    await pair.evaluateAll((nodes, progress) => nodes.forEach(node => {
      const animation = node.getAnimations().find(animation => (animation.effect as KeyframeEffect).getKeyframes().some(frame => frame.left !== undefined && frame.top !== undefined));
      if (!animation) throw new Error('A coupled ride is missing an actor animation.');
      animation.pause(); animation.currentTime = Number(animation.effect!.getTiming().duration) * progress;
    }), progress);
    await assertRiderCaption();
  }
  const frozen = await pose(); expect(frozen).toHaveLength(2); expect(frozen.every(actor => actor.state === 'paused')).toBe(true);
  expect(frozen[0].duration).toBe(frozen[1].duration); expect(frozen[0].time).toBe(frozen[1].time);
  expect(frozen[0].frames.map(frame => frame.offset)).toEqual(frozen[1].frames.map(frame => frame.offset));
  await page.waitForTimeout(180); expect((await pose()).map(actor => actor.time)).toEqual(frozen.map(actor => actor.time));
  await assertRiderCaption();
  const speed = controls.getByRole('button', { name: /^Playback speed/ });
  await expect(speed).toHaveText('2×');
  await speed.click();
  await expect(speed).toHaveText('1×');
  await expect.poll(async () => (await pose()).map(actor => actor.rate)).toEqual([1, 1]);
  expect((await pose()).map(actor => actor.time)).toEqual(frozen.map(actor => actor.time));
  await assertRiderCaption();
  await page.screenshot({ path: info.outputPath('coupled-ride-paused.png'), animations: 'allow' });
  await floor(page).screenshot({ path: info.outputPath('safari-mounted.jpg'), type: 'jpeg', quality: 88, animations: 'allow' });
  const committed = await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY), after = await current(page);
  expect(after.turn).toBe(before.turn + 1); expect(after.discovery?.riding).toBe(true);
  const endpoints = roomLayout(after); expect(endpoints.pointFor('player')).toEqual(endpoints.pointFor('safari-wildebeest'));
  expect(endpoints.pointFor('safari-wildebeest')).not.toEqual(roomLayout(before).pointFor('safari-wildebeest'));
  await controls.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(async () => (await pose()).every(actor => actor.time > frozen[0].time)).toBe(true);
  await assertRiderCaption();
  await controls.getByRole('button', { name: 'Done', exact: true }).click();
  expect(await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY)).toBe(committed);
  await page.reload(); await expect(scene(page)).toBeVisible(); await expect(player).toHaveAttribute('data-mounted', 'true');
  await expect(mounted).toHaveAttribute('data-mount-gait', 'rest');
  await assertRiderCaption();
  expect(await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY)).toBe(committed);
  expect(roomLayout(await current(page)).pointFor('player')).toEqual(endpoints.pointFor('player'));
  expect(calls).toBe(1); expect(errors).toEqual([]); await protectedSaves(page);
});
