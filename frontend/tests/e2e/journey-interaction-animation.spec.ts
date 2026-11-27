import { test, expect, type Page, type Locator } from '@playwright/test';
import { restoreSave, type Save, type Proposal } from '../../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_SAVE_KEY, SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY, OPENING_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { itemOwner } from '../../app/living-dungeon/journey/item-agreements';
import { roomLayout } from '../../app/living-dungeon/journey/scene-layout';
import { planIntegratedSave } from '../fixtures/plan-integrated';
import { expandedStep } from '../fixtures/expanded-journey';
import { effect, proposal } from '../fixtures/journey';
import { closePanel } from './journey-navigation';

// Synthetic, isolated game journals. Every game API is intercepted; no model,
// transcription, synthesis, microphone or real player storage is used.
const protectedKeys = [SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY, OPENING_SAVE_KEY];
const scene = (page: Page) => page.getByLabel('The room as it is now');
const controls = (page: Page) => page.getByLabel('Room playback');
const actor = (page: Page, id: string) => scene(page).locator(`[data-person-id="${id}"]`);
const raw = (page: Page) => page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
const current = async (page: Page) => restoreSave(JSON.parse((await raw(page))!) as Save)!;
const release = proposal([effect({ kind: 'operate', target: 'milo', name: 'gary', tag: 'bound', enabled: false, materials: ['key'] })], { risk: 'uncertain', understanding: 'Ask Gary to unlock Milo with his own key.' });
const gift = proposal([effect({ kind: 'agreement', target: 'kevin', name: 'gift', materials: ['hammer'] })], { risk: 'uncertain', understanding: 'Ask Kevin to give me his spare hammer.' });
function stores(): Save {
  return { ...newCampaignSave(), runId: 'animation-stores', entries: structuredClone(planIntegratedSave('stores-before-repair').entries) };
}
async function setup(page: Page, save: Save, plans: Proposal[]) {
  let calls = 0;
  await page.addInitScript(({ key, value, others }) => {
    if (!localStorage.getItem('interaction-animation-seeded')) {
      localStorage.setItem('interaction-animation-seeded', '1'); localStorage.setItem(key, value);
      for (const other of others) localStorage.setItem(other, `interaction-animation-protected:${other}`);
      localStorage.setItem('delveworn-room-view-v1', 'room');
    }
    crypto.getRandomValues = ((a: Uint32Array) => { a.fill(0); return a; }) as typeof crypto.getRandomValues;
  }, { key: CAMPAIGN_SAVE_KEY, value: JSON.stringify(save), others: protectedKeys });
  await page.route('**/api/living-dungeon/**', route => route.abort('blockedbyclient'));
  await page.route('**/api/living-dungeon/journey', async route => {
    const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    const action = plans[calls++]; expect(action, 'An unexpected game request was made').toBeDefined();
    await route.fulfill({ json: { source: 'ai', proposal: action, revision: world.turn, runId: world.runId, requestId: body.requestId } });
  });
  await page.goto('/living-dungeon?view=room'); await expect(scene(page)).toBeVisible();
  const arrival = page.getByRole('button', { name: 'Dismiss arrival', exact: true });
  if (await arrival.isVisible()) await arrival.click();
  return () => calls;
}
async function attempt(page: Page, words: string) {
  await closePanel(page); await page.getByRole('button', { name: 'Write', exact: true }).click();
  const again = page.getByRole('button', { name: 'Try another idea', exact: true });
  if (await again.isVisible()) await again.click();
  await page.getByLabel('Describe your action and what you hope it will do.').fill(words);
  await page.getByRole('button', { name: 'Try this', exact: true }).click();
  await expect(controls(page)).toBeVisible();
  const pause = controls(page).getByRole('button', { name: 'Pause', exact: true });
  if (await pause.isVisible()) await pause.click();
  await closePanel(page);
}
async function findBeat(page: Page, locator: Locator) {
  for (let n = 0; n < 45; n++) {
    if (await locator.count()) return;
    const next = controls(page).getByRole('button', { name: 'Next', exact: true });
    if (!await next.isVisible()) break;
    await next.click();
  }
  await expect(locator).toHaveCount(1);
}
const motion = (page: Page, kind: string, source?: string, target?: string) => scene(page).locator(`[data-interaction-motion="${kind}"]${source ? `[data-interaction-source="${source}"]` : ''}${target ? `[data-interaction-target="${target}"]` : ''}`);
async function frozen(locator: Locator) {
  const animation = await locator.evaluate(async element => {
    const animations = element.getAnimations({ subtree: true });
    const times = animations.map(animation => Number(animation.currentTime));
    await new Promise(resolve => setTimeout(resolve, 220));
    return { count: animations.length, states: animations.map(animation => animation.playState), times, later: animations.map(animation => Number(animation.currentTime)) };
  });
  expect(animation.count).toBeGreaterThan(0);
  expect(animation.states.every(state => state === 'paused' || state === 'finished')).toBe(true);
  expect(animation.later).toEqual(animation.times);
}
async function unchangedAfterDoneReplayReload(page: Page, saved: string, kind: string, source: string, target: string) {
  await controls(page).getByRole('button', { name: 'Done', exact: true }).click();
  await expect(scene(page).locator('[data-interaction-motion]')).toHaveCount(0); expect(await raw(page)).toBe(saved);
  await controls(page).getByRole('button', { name: 'Replay room action', exact: true }).click();
  const pause = controls(page).getByRole('button', { name: 'Pause', exact: true }); if (await pause.isVisible()) await pause.click();
  await findBeat(page, motion(page, kind, source, target)); expect(await raw(page)).toBe(saved);
  await controls(page).getByRole('button', { name: 'Done', exact: true }).click();
  await page.reload(); await expect(scene(page)).toBeVisible();
  await expect(scene(page).locator('[data-interaction-motion]')).toHaveCount(0); expect(await raw(page)).toBe(saved);
  expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), protectedKeys)).toEqual(protectedKeys.map(key => `interaction-animation-protected:${key}`));
}
async function frame(page: Page, path: string, overlay?: Locator, phase = .46) {
  await scene(page).locator('[data-interaction-role] [data-action-motion]').evaluateAll((elements, phase) => {
    for (const element of elements) for (const animation of element.getAnimations({ subtree: true })) {
      const duration = Number(animation.effect!.getTiming().duration);
      if (Number.isFinite(duration)) { animation.pause(); animation.currentTime = duration * phase; }
    }
  }, phase);
  if (overlay) await overlay.evaluate((element, phase) => {
    for (const animation of element.getAnimations({ subtree: true })) {
      animation.pause(); const duration = Number(animation.effect!.getTiming().duration); animation.currentTime = duration * phase;
    }
  }, phase);
  await scene(page).locator('[data-room-painting]').evaluate(async element => {
    await element.querySelector<HTMLImageElement>(':scope > img')?.decode();
    const background = getComputedStyle(element).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    const sources = [background, ...Array.from(element.querySelectorAll<SVGImageElement>('image'), image => image.href.baseVal)].filter((src): src is string => !!src);
    await Promise.all([...new Set(sources)].map(async src => { const image = new Image(); image.src = src; await image.decode(); }));
  });
  await page.screenshot({ path, animations: 'allow' });
}

test('Gary uses his key to unlock Milo; only Gary reaches, pause freezes acting, and replay never repeats the action', async ({ page }, info) => {
  const seed = newCampaignSave(), before = restoreSave(seed)!, initial = roomLayout(before), calls = await setup(page, seed, [release]);
  await attempt(page, 'Gary, unlock Milo with your own key and keep it.');
  const cue = motion(page, 'tool', 'gary', 'milo'); await findBeat(page, cue);
  await expect(cue.locator('[data-interaction-material="key"]')).toHaveCount(1);
  await expect(actor(page, 'gary')).toHaveAttribute('data-interaction-role', 'reaching');
  await expect(actor(page, 'player')).not.toHaveAttribute('data-interaction-role', 'reaching');
  await expect(actor(page, 'gary').locator('[data-character-motion]')).toHaveAttribute('data-motion-paused', 'true');
  await frozen(cue); await frozen(actor(page, 'gary').locator('[data-character-motion]'));
  const speed = controls(page).getByRole('button', { name: /^Playback speed/ });
  const material = cue.locator('[data-interaction-material]');
  const originalAnimation = await material.evaluateHandle(el => {
    const animation = el.getAnimations()[0]; animation.pause();
    animation.currentTime = Number(animation.effect!.getTiming().duration) * .46; return animation;
  });
  const animationPose = () => material.evaluate(el => {
    const animation = el.getAnimations()[0], style = getComputedStyle(el), transform = new DOMMatrix(style.transform);
    return { duration: Number(animation.effect!.getTiming().duration) / animation.playbackRate, time: Number(animation.currentTime),
      left: parseFloat(style.left), top: parseFloat(style.top), matrix: [transform.a, transform.b, transform.c, transform.d, transform.e, transform.f] };
  });
  const first = await animationPose();
  await expect(speed).toHaveText('2×');
  await speed.click(); await expect(speed).toHaveText('1×');
  const slower = await animationPose();
  expect(slower.duration).toBeCloseTo(first.duration * 2, 3);
  expect(slower.time).toBeCloseTo(first.time * 2, 3);
  expect(slower.left).toBeCloseTo(first.left, 2); expect(slower.top).toBeCloseTo(first.top, 2);
  for (const [index, value] of first.matrix.entries()) expect(slower.matrix[index]).toBeCloseTo(value, 3);
  expect(await material.evaluate((el, original) => el.getAnimations()[0] === original, originalAnimation)).toBe(true);
  await originalAnimation.dispose(); await frozen(cue);
  await frame(page, info.outputPath('gary-key-unlock.png'), cue);
  const saved = (await raw(page))!, after = await current(page);
  expect(after.turn).toBe(before.turn + 1); expect(after.things.find(t => t.id === 'key')!.place).toBe('gary');
  expect(after.things.find(t => t.id === 'milo')!.tags).not.toContain('bound'); expect(roomLayout(after).pointFor('player')).toEqual(initial.pointFor('player'));
  await unchangedAfterDoneReplayReload(page, saved, 'tool', 'gary', 'milo'); expect(calls()).toBe(1);
});

test('Kevin offers the actual hammer to the player at handover and ownership changes once', async ({ page }, info) => {
  const seed = stores(), before = restoreSave(seed)!, calls = await setup(page, seed, [gift]);
  await attempt(page, 'Kevin, may I keep your spare hammer?');
  const cue = motion(page, 'handover', 'kevin', 'hammer'); await findBeat(page, cue);
  await expect(cue.locator('[data-interaction-material="hammer"]')).toHaveCount(1);
  await expect(actor(page, 'kevin')).toHaveAttribute('data-interaction-role', 'offering');
  await expect(actor(page, 'player')).toHaveAttribute('data-interaction-role', 'receiving'); await frozen(cue);
  await frame(page, info.outputPath('kevin-hammer-handover.png'), cue);
  const saved = (await raw(page))!, after = await current(page);
  expect(after.turn).toBe(before.turn + 1); expect(after.things.find(t => t.id === 'hammer')!.place).toBe('player');
  expect(itemOwner(after, 'hammer')).toBe('player');
  await unchangedAfterDoneReplayReload(page, saved, 'handover', 'kevin', 'hammer'); expect(calls()).toBe(1);
});

test('the player pours real jug water onto cloth then applies that same wet cloth to the flame', async ({ page }, info) => {
  const soak = proposal([effect({ kind: 'pour', target: 'cloth', materials: ['water-jug'] })]);
  const smother = proposal([effect({ kind: 'smother', target: 'torch', materials: ['cloth'] })]);
  const calls = await setup(page, newCampaignSave(), [soak, smother]);
  await attempt(page, 'Soak the old cloak with the water jug.');
  const water = motion(page, 'pour', 'player', 'cloth'); await findBeat(page, water);
  await expect(water.locator('[data-interaction-material="water-jug"]')).toHaveCount(1);
  await expect(water.locator('svg path')).toHaveCount(1); await expect(actor(page, 'player')).toHaveAttribute('data-interaction-role', 'pouring');
  await frozen(water); await frame(page, info.outputPath('jug-water-on-cloth.png'), water);
  await controls(page).getByRole('button', { name: 'Done', exact: true }).click();
  expect((await current(page)).things.find(t => t.id === 'cloth')!.tags).toContain('wet');
  await attempt(page, 'Cover the wall torch with the wet cloak to smother its flame.');
  const cover = motion(page, 'smother', 'player', 'torch'); await findBeat(page, cover);
  await expect(cover.locator('[data-interaction-material="cloth"]')).toHaveCount(1);
  await expect(actor(page, 'player')).toHaveAttribute('data-interaction-role', 'reaching');
  await expect(scene(page).locator('[data-object-label="torch"]')).toHaveText('UNLIT'); await frame(page, info.outputPath('cloth-smothers-flame.png'), cover);
  const saved = (await raw(page))!, after = await current(page);
  expect(after.things.find(t => t.id === 'water-jug')!.water).toBe(1); expect(after.things.find(t => t.id === 'torch')!.tags).not.toContain('burning');
  await unchangedAfterDoneReplayReload(page, saved, 'smother', 'player', 'torch'); expect(calls()).toBe(2);
});

test('Milo steadies the actual ramp part while the player repairs using the kept hammer', async ({ page }, info) => {
  const seed = expandedStep(stores(), gift), before = restoreSave(seed)!;
  const repair = proposal([effect({ kind: 'assist-repair', target: 'stores-door', materials: ['stores-boards', 'hammer'] })], { understanding: 'Milo steadies the boards while I repair the ramp with my hammer.' });
  const calls = await setup(page, seed, [repair]); await attempt(page, 'Milo, hold the boards while I repair the loading ramp with the hammer.');
  const spectator = await actor(page, 'kevin').locator('[data-character]').elementHandle();
  const helper = motion(page, 'tool', 'milo', 'stores-door'); await findBeat(page, helper);
  await expect(helper.locator('[data-interaction-material="stores-boards"]')).toHaveCount(1);
  await expect(actor(page, 'milo')).toHaveAttribute('data-interaction-role', 'reaching'); await frame(page, info.outputPath('milo-steadying-boards.png'), helper);
  const work = motion(page, 'repair', 'player', 'stores-door'); await findBeat(page, work);
  await expect(work.locator('[data-interaction-material="stores-boards"]')).toHaveCount(1);
  await expect(work.locator('[data-interaction-material="hammer"]')).toHaveCount(1);
  await expect(actor(page, 'player')).toHaveAttribute('data-interaction-role', 'working');
  await expect(actor(page, 'milo')).toHaveAttribute('data-interaction-role', 'working'); await frozen(work);
  await frame(page, info.outputPath('player-repairs-ramp.png'), work);
  expect(await actor(page, 'kevin').locator('[data-character]').evaluate((current, prior) => current === prior, spectator!)).toBe(true);
  const proximity = await work.evaluate(node => {
    const dust = node.querySelector('circle')!.parentElement!.getBoundingClientRect();
    const part = node.querySelector('[data-interaction-material="stores-boards"]')!.getBoundingClientRect();
    const room = node.getBoundingClientRect();
    return Math.hypot((dust.x + dust.width / 2 - part.x - part.width / 2) / room.width,
      (dust.y + dust.height / 2 - part.y - part.height / 2) / room.height);
  });
  expect(proximity).toBeLessThan(.08);
  const saved = (await raw(page))!, after = await current(page);
  expect(after.turn).toBe(before.turn + 1); expect(after.attachments).toContainEqual({ material: 'stores-boards', target: 'stores-door', mode: 'brace' });
  expect(after.things.find(t => t.id === 'hammer')!.place).toBe('player'); expect(after.things.find(t => t.id === 'stores-door')!.tags).not.toContain('broken');
  await unchangedAfterDoneReplayReload(page, saved, 'repair', 'player', 'stores-door'); expect(calls()).toBe(1);
});

test('crafting shows the selected real ingredients and the one made object without replay consuming them twice', async ({ page }, info) => {
  const craft = proposal([effect({ kind: 'craft', name: 'Cloaked screen', materials: ['planks', 'cloth'], traits: ['wooden', 'cloth', 'portable', 'barrier'], text: 'A portable wooden screen covered in old cloth.', place: 'player' })]);
  const calls = await setup(page, newCampaignSave(), [craft]); await attempt(page, 'Make a portable cloaked screen from the planks and old cloak.');
  const cue = motion(page, 'craft', 'player'); await findBeat(page, cue);
  await expect(cue.locator('[data-interaction-material="planks"]')).toHaveCount(1); await expect(cue.locator('[data-interaction-material="cloth"]')).toHaveCount(1);
  await expect(cue.locator('[data-interaction-result]')).toHaveCount(1); await expect(actor(page, 'player')).toHaveAttribute('data-interaction-role', 'working');
  await frozen(cue); await frame(page, info.outputPath('craft-ingredients.png'), cue);
  await frame(page, info.outputPath('crafted-screen.png'), cue, .82);
  expect(await cue.locator('[data-interaction-result]').evaluate(el => parseFloat(getComputedStyle(el).opacity))).toBeGreaterThanOrEqual(.9);
  const saved = (await raw(page))!, after = await current(page), made = after.things.find(t => t.name === 'Cloaked screen')!;
  expect(made.place).toBe('player'); expect(after.things.some(t => t.id === 'planks' || t.id === 'cloth')).toBe(false);
  await unchangedAfterDoneReplayReload(page, saved, 'craft', 'player', made.id); expect(calls()).toBe(1);
});

test('reduced motion retains the tool and final outcome without animated action poses or effects', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const calls = await setup(page, newCampaignSave(), [release]); await attempt(page, 'Gary, unlock Milo with your key.');
  const cue = motion(page, 'tool', 'gary', 'milo'); await findBeat(page, cue);
  await expect(cue.locator('[data-interaction-material="key"]')).toHaveCount(1);
  expect(await cue.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  expect(await actor(page, 'gary').evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(scene(page).locator('[data-restraint-art="locked-chain"]')).toHaveCount(0); await frame(page, info.outputPath('reduced-motion-unlock.png'));
  const saved = (await raw(page))!; await unchangedAfterDoneReplayReload(page, saved, 'tool', 'gary', 'milo'); expect(calls()).toBe(1);
});

test('a conversation names the actual speaker and listener, faces them toward each other, and replay only presents the reply', async ({ page }, info) => {
  const dialogue = proposal([
    effect({ target: 'player', text: 'Gary, what do you need in exchange for helping Milo?' }),
    effect({ target: 'gary', text: 'Ask for my key, promise to return it, and I will consider the loan.' }),
  ], { understanding: 'Talk with Gary about what he wants.' });
  const calls = await setup(page, newCampaignSave(), [dialogue]);
  await attempt(page, 'Ask Gary what he needs before he will help Milo.');
  const speaking = (id: string) => actor(page, id).filter({ has: page.locator(`[data-acting="speaking"]`) });
  await findBeat(page, speaking('player'));
  await expect(actor(page, 'player')).toHaveAttribute('data-interaction-role', 'speaking');
  await expect(actor(page, 'gary')).toHaveAttribute('data-interaction-role', 'listening');
  await frozen(actor(page, 'player').locator('[data-character-motion]'));
  await frame(page, info.outputPath('player-speaks-gary-listens.png'));
  await findBeat(page, speaking('gary'));
  await expect(actor(page, 'gary')).toHaveAttribute('data-interaction-role', 'speaking');
  await expect(actor(page, 'player')).toHaveAttribute('data-interaction-role', 'listening');
  await expect(scene(page).locator('[data-room-event="speech"]')).toContainText('Ask for my key');
  const points = await Promise.all(['gary', 'player'].map(id => actor(page, id).evaluate(el => ({ left: parseFloat(getComputedStyle(el).left) }))));
  await expect(actor(page, 'gary').locator('[data-character-motion]')).toHaveAttribute('data-character-facing', points[1].left < points[0].left ? 'left' : 'right');
  await expect(actor(page, 'player').locator('[data-character-motion]')).toHaveAttribute('data-character-facing', points[0].left < points[1].left ? 'left' : 'right');
  await frozen(actor(page, 'gary').locator('[data-character-motion]'));
  await frame(page, info.outputPath('gary-replies-player-listens.png'));
  const saved = (await raw(page))!; await controls(page).getByRole('button', { name: 'Done', exact: true }).click();
  await controls(page).getByRole('button', { name: 'Replay room action', exact: true }).click();
  const pause = controls(page).getByRole('button', { name: 'Pause', exact: true }); if (await pause.isVisible()) await pause.click();
  await findBeat(page, speaking('gary')); expect(await raw(page)).toBe(saved);
  await controls(page).getByRole('button', { name: 'Done', exact: true }).click();
  await page.reload(); await expect(scene(page)).toBeVisible(); expect(await raw(page)).toBe(saved); expect(calls()).toBe(1);
});

test('a loose bell is picked up at the hand, while a stolen key shows the taker reaching without Gary offering it', async ({ page }, info) => {
  const pickup = proposal([effect({ kind: 'move', target: 'bell', place: 'player' })], { understanding: 'Pick up the loose brass bell and carry it.' });
  const steal = proposal([effect({ kind: 'move', target: 'key', place: 'player' })], { risk: 'bold', understanding: 'Steal Gary’s key without asking permission.' });
  const calls = await setup(page, newCampaignSave(), [pickup, steal]);
  await attempt(page, 'Pick up the brass bell from the workbench.');
  const bell = motion(page, 'handover', 'player', 'bell'); await findBeat(page, bell);
  await expect(actor(page, 'player')).toHaveAttribute('data-interaction-role', 'reaching');
  await expect(bell.locator('[data-interaction-material="bell"]')).toHaveCount(1);
  // The moving bell uses an atlas crop; neighbouring sheet artwork must not
  // escape that crop beside the player's hand.
  const bellArt = bell.locator('[data-interaction-material="bell"] svg[data-art="bell"]');
  await expect(bellArt).toHaveCount(1);
  expect(await bellArt.evaluate(el => getComputedStyle(el).overflow)).toBe('hidden');
  const anchors = await bell.evaluate(el => {
    const style = getComputedStyle(el);
    return { from: parseFloat(style.getPropertyValue('--from-left')), toTop: parseFloat(style.getPropertyValue('--to-top')) };
  });
  const feet = await actor(page, 'player').evaluate(el => ({ left: parseFloat((el as HTMLElement).style.left), top: parseFloat((el as HTMLElement).style.top) }));
  expect(anchors.toTop).toBeLessThan(feet.top - 5);
  await expect(actor(page, 'player').locator('[data-character-motion]')).toHaveAttribute('data-character-facing', anchors.from < feet.left ? 'left' : 'right');
  await frame(page, info.outputPath('bell-picked-up-at-hand.png'), bell, .72);
  await controls(page).getByRole('button', { name: 'Done', exact: true }).click();
  expect((await current(page)).things.find(t => t.id === 'bell')!.place).toBe('player');
  await attempt(page, 'Steal Gary’s key without his permission.');
  const theft = motion(page, 'handover', 'gary', 'key'); await findBeat(page, theft);
  await expect(theft.locator('[data-interaction-material="key"]')).toHaveCount(1);
  await expect(actor(page, 'player')).toHaveAttribute('data-interaction-role', 'reaching');
  await expect(actor(page, 'gary')).not.toHaveAttribute('data-interaction-role', 'offering');
  await expect(actor(page, 'gary').locator('[data-character-motion]')).not.toHaveAttribute('data-acting', 'offering');
  await expect(actor(page, 'gary')).not.toHaveAttribute('data-reaction', 'handover');
  await frozen(theft); await frame(page, info.outputPath('key-taken-without-false-offer.png'), theft);
  const saved = (await raw(page))!, after = await current(page);
  expect(after.things.find(t => t.id === 'key')!.place).toBe('player'); expect(itemOwner(after, 'key')).toBe('gary');
  expect(after.garyPermission).toBe(false);
  await unchangedAfterDoneReplayReload(page, saved, 'handover', 'gary', 'key'); expect(calls()).toBe(2);
});


test('Gary drops the gifted sword when bound; one falling sword replaces the floor prop until playback ends', async ({ page }, info) => {
  const giveSword = proposal([effect({ kind: 'sword', target: 'gary', name: 'give', materials: ['equipped-sword'] })], { risk: 'uncertain' });
  const seed = expandedStep(newCampaignSave(), giveSword), before = restoreSave(seed)!;
  expect(before.swordCustody?.holder).toBe('gary'); expect(before.swordCustody?.owner).toBe('gary');
  const bind = proposal([effect({ kind: 'tag', target: 'gary', tag: 'bound', enabled: true, materials: ['rope'] })], { risk: 'bold', understanding: 'Restrain Gary with the rope.' });
  const calls = await setup(page, seed, [bind]); await attempt(page, 'Bind Gary with the rope.');
  const drop = motion(page, 'place', 'gary', 'equipped-sword'); await findBeat(page, drop);
  const sword = drop.locator('[data-interaction-material="equipped-sword"]');
  await expect(sword).toHaveCount(1); await expect(sword).toBeVisible();
  await expect(actor(page, 'gary')).not.toHaveAttribute('data-interaction-role', 'offering');
  await expect(actor(page, 'gary').locator('[data-character-motion]')).not.toHaveAttribute('data-acting', 'offering');
  const floorSword = scene(page).locator('[data-scene-target="equipped-sword"]');
  await expect(floorSword).toHaveAttribute('data-in-transit', 'true'); await expect(floorSword).toBeHidden();
  const anchors = await drop.evaluate(el => {
    const style = getComputedStyle(el);
    return { from: parseFloat(style.getPropertyValue('--from-top')), to: parseFloat(style.getPropertyValue('--to-top')) };
  });
  expect(anchors.to).toBeGreaterThan(anchors.from + 5);
  await frozen(drop); await frame(page, info.outputPath('gary-sword-falling.png'), drop, .46);
  // Seek to the exact settled frame: compare artwork in the painting's own
  // 1000 × 667 coordinates so a responsive refit cannot hide a landing jump.
  await frame(page, info.outputPath('gary-sword-on-floor.png'), drop, 1);
  const artworkBox = (art: Locator) => art.evaluate(el => {
    const room = el.closest('[data-room-painting]')!.getBoundingClientRect(), box = el.getBoundingClientRect();
    return { centerX: (box.x + box.width / 2 - room.x) / room.width * 1000,
      centerY: (box.y + box.height / 2 - room.y) / room.height * 667,
      width: box.width / room.width * 1000, height: box.height / room.height * 667 };
  });
  const landed = await artworkBox(sword.locator('svg[data-item-art="adventurer-sword"]'));

  expect(await sword.evaluate(el => parseFloat(getComputedStyle(el).opacity))).toBeGreaterThanOrEqual(.9);
  const saved = (await raw(page))!, after = await current(page);
  expect(after.swordCustody?.holder).toBe('floor'); expect(after.swordCustody?.owner).toBe('gary');
  expect(after.things.find(t => t.id === 'gary')!.tags).toContain('bound');
  await controls(page).getByRole('button', { name: 'Done', exact: true }).click();
  await expect(floorSword).toBeVisible(); await expect(floorSword).not.toHaveAttribute('data-in-transit', 'true');
  expect(await raw(page)).toBe(saved);
  await frame(page, info.outputPath('gary-sword-final-floor-prop.png'));
  const settled = await artworkBox(floorSword.locator('svg[data-item-art="adventurer-sword"]'));
  for (const dimension of ['centerX', 'centerY', 'width', 'height'] as const)
    expect(Math.abs(settled[dimension] - landed[dimension]), `The sword's ${dimension} must stay continuous at the floor landing`).toBeLessThanOrEqual(3);

  await controls(page).getByRole('button', { name: 'Replay room action', exact: true }).click();
  const pause = controls(page).getByRole('button', { name: 'Pause', exact: true }); if (await pause.isVisible()) await pause.click();
  await findBeat(page, drop); await expect(floorSword).toBeHidden(); expect(await raw(page)).toBe(saved);
  await unchangedAfterDoneReplayReload(page, saved, 'place', 'gary', 'equipped-sword');
  await expect(floorSword).toBeVisible(); expect(calls()).toBe(1);
});
