import { expect, test, type Page } from '@playwright/test';
import { restoreSave, type Save } from '../../app/living-dungeon/journey/engine';
import { CAMPAIGN_SAVE_KEY, SAVE_KEY, SIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';
import { discoveryJourney, discoverySceneSave } from '../fixtures/discovery';

// Fresh synthetic saves and intercepted endpoints only. Inspection and walking
// must not require a model, alter a completed discovery or rewrite another slot.
const protectedKeys = [SAVE_KEY, SIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY];
const sentinel = 'wall-mounted-synthetic-save-preserved';
const raw = (page: Page) => page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
const floor = (page: Page) => page.locator('[data-room-painting]');
const fixtures = [
  { id: 'discovery-wall', name: 'Weakened outer wall' },
  { id: 'discovery-face', name: 'Stone face and mouth' },
] as const;

function mountedSave(open: boolean): Save {
  if (!open) return discoverySceneSave('opening');
  const run = discoveryJourney(discoverySceneSave('chest-open'));
  run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0);
  run.read('discovery-face'); run.act('discovery-face', 'open', '', ['undercroft-hammer']);
  run.act('discovery-wall', 'break', '', ['undercroft-hammer']);
  run.act('discovery-wall', 'descend', '', ['undercroft-line']);
  return run.save();
}

async function setup(page: Page, save: Save, view: 'page' | 'room') {
  const calls: string[] = [], errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/living-dungeon/**', route => { calls.push(route.request().url()); return route.abort('blockedbyclient'); });
  await page.addInitScript(({ save, key, keys, intro, sentinel, view }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    for (const other of keys) if (!localStorage.getItem(other)) localStorage.setItem(other, sentinel);
    localStorage.setItem(intro, 'seen'); localStorage.setItem('delveworn-room-view-v1', view);
  }, { save, key: CAMPAIGN_SAVE_KEY, keys: protectedKeys, intro: INTRODUCTION_KEY, sentinel, view });
  await page.goto('/living-dungeon/campaign'); await expect(floor(page)).toBeVisible();
  const dismiss = page.getByRole('button', { name: 'Dismiss arrival', exact: true });
  if (await dismiss.isVisible()) await dismiss.click();
  await floor(page).evaluate(async root => {
    const background = getComputedStyle(root).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    const urls = [...Array.from(root.querySelectorAll<SVGImageElement>('image'), node => node.href.baseVal), ...(background ? [background] : [])];
    await Promise.all([...new Set(urls)].map(async src => { const image = new Image(); image.src = src; await image.decode(); }));
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
  return { calls, errors };
}

async function closeInspection(page: Page) {
  for (const name of ['Back to the room', 'Close panel']) {
    const button = page.getByRole('button', { name, exact: true });
    if (await button.isVisible()) { await button.click(); return; }
  }
}

async function inspectDuringWalk(page: Page, index: number) {
  const target = fixtures[index], canvas = floor(page);
  const bounds = (await canvas.boundingBox())!;
  const player = canvas.locator('[data-person-id="player"]');
  // Pause the genuine route at creation: a short walk can finish while
  // Playwright is still waiting for its pointer click to return. The game
  // still chooses and starts the route in response to an ordinary floor tap.
  await player.evaluate(node => {
    const actor = node as HTMLElement & { wallTestAnimate?: Element['animate'] };
    actor.wallTestAnimate = actor.animate;
    const original = actor.animate;
    actor.animate = function (frames, options) {
      const animation = original.call(this, frames, options);
      if (Array.isArray(frames) && frames.some(frame => frame.left !== undefined)) animation.pause();
      return animation;
    };
  });
  try {
    await canvas.click({ position: { x: bounds.width * (index ? .1 : .9), y: bounds.height * .85 } });
    await expect(canvas).toHaveAttribute('data-walking', 'true');
    expect(await player.evaluate(node => node.getAnimations().some(animation =>
      animation.playState === 'paused' && (animation.effect as KeyframeEffect).getKeyframes().some(frame => frame.left !== undefined)))).toBe(true);
  } finally {
    await player.evaluate(node => {
      const actor = node as HTMLElement & { wallTestAnimate?: Element['animate'] };
      if (actor.wallTestAnimate) actor.animate = actor.wallTestAnimate;
      delete actor.wallTestAnimate;
    });
  }
  const beforeInspection = await raw(page);
  const button = canvas.locator(`[data-scene-target="${target.id}"]`);
  expect(await button.evaluate(node => getComputedStyle(node).pointerEvents)).not.toBe('none');
  await button.click();
  await expect(page.getByRole('heading', { level: 3, name: target.name, exact: true })).toBeVisible();
  expect(await raw(page)).toBe(beforeInspection);
  await closeInspection(page);
}

for (const view of ['page', 'room'] as const) for (const open of [false, true]) {
  test(`wall fixtures stay on the back wall in ${view} view (${open ? 'broken and opened' : 'intact'})`, async ({ page }, info) => {
    const save = mountedSave(open), before = restoreSave(save)!;
    const { calls, errors } = await setup(page, save, view);
    const initialRaw = await raw(page);
    for (const fixture of fixtures) {
      const target = floor(page).locator(`[data-scene-target="${fixture.id}"]`);
      await expect(target).toHaveAttribute('data-wall-mounted', 'true');
      await expect(target).not.toHaveAttribute('data-loose-material', 'true');
      await expect(target.locator(`[data-object-label="${fixture.id}"]`)).toBeVisible();
      const geometry = await target.evaluate(node => {
        const room = node.closest('[data-room-painting]')!.getBoundingClientRect();
        const art = node.getBoundingClientRect();
        return { left: (art.left - room.left) / room.width, right: (art.right - room.left) / room.width,
          top: (art.top - room.top) / room.height, bottom: (art.bottom - room.top) / room.height };
      });
      expect(geometry.left).toBeGreaterThanOrEqual(0); expect(geometry.right).toBeLessThanOrEqual(1);
      expect(geometry.top).toBeGreaterThanOrEqual(-.002); expect(geometry.bottom).toBeLessThanOrEqual(.18);
    }
    const wall = floor(page).locator('[data-scene-target="discovery-wall"]');
    await expect(wall.locator('image')).toHaveCount(0);
    await expect(floor(page).locator('[data-wall-insert="discovery-wall"]')).toHaveAttribute('src', `/living-dungeon/architecture/discovery-wall-${open ? 'breach' : 'crack'}.webp`);
    expect(await raw(page)).toBe(initialRaw);
    await floor(page).screenshot({ path: info.outputPath(`wall-mounted-${view}-${open ? 'open' : 'intact'}.png`) });
    for (let index = 0; index < fixtures.length; index++) await inspectDuringWalk(page, index);
    const committed = await raw(page), after = restoreSave(JSON.parse(committed!))!;
    expect(after.turn).toBe(before.turn); expect(after.discovery).toEqual(before.discovery);
    expect(after.attachments).toEqual(before.attachments);
    await page.reload(); await expect(floor(page)).toBeVisible();
    expect(await raw(page)).toBe(committed);
    for (const fixture of fixtures) await expect(floor(page).locator(`[data-scene-target="${fixture.id}"]`)).toHaveAttribute('data-wall-mounted', 'true');
    expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), protectedKeys)).toEqual(protectedKeys.map(() => sentinel));
    expect(calls).toEqual([]); expect(errors).toEqual([]);
  });
}
