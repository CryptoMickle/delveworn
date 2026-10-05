import { test, expect, type Page } from '@playwright/test';
import { newCampaignSave } from '../../app/living-dungeon/journey/side-trip';
import { restoreSave, type Save } from '../../app/living-dungeon/journey/engine';
import { CAMPAIGN_SAVE_KEY, SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY, OPENING_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';
import { roomLayout } from '../../app/living-dungeon/journey/scene-layout';
import { floorDistance } from '../../app/living-dungeon/journey/navigation';
import { effect, proposal } from '../fixtures/journey';

const protectedKeys = [SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY, OPENING_SAVE_KEY];
const scene = (page: Page) => page.getByLabel('The room as it is now');
const arrival = (page: Page) => page.getByRole('region', { name: 'Your arrival', exact: true });
const controls = (page: Page) => page.getByLabel('Room playback');
const saved = (page: Page) => page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
const locked = (page: Page) => scene(page).locator('[data-character="milo"] [data-restraint-art="locked-chain"]');
async function setup(page: Page) {
  const seed = newCampaignSave();
  await page.addInitScript(({ key, raw, others, introduction }) => {
    if (!localStorage.getItem('arrival-gary-seeded')) {
      localStorage.setItem('arrival-gary-seeded', '1'); localStorage.setItem(key, raw);
      for (const other of others) localStorage.setItem(other, `arrival-gary-protected:${other}`);
      localStorage.removeItem(introduction); localStorage.setItem('delveworn-room-view-v1', 'room');
    }
    crypto.getRandomValues = ((array: Uint32Array) => { array.fill(0); return array; }) as typeof crypto.getRandomValues;
  }, { key: CAMPAIGN_SAVE_KEY, raw: JSON.stringify(seed), others: protectedKeys, introduction: INTRODUCTION_KEY });
  await page.route('**/api/living-dungeon/**', route => route.abort('blockedbyclient'));
  await page.goto('/living-dungeon/campaign'); await expect(scene(page)).toBeVisible();
  return seed;
}
async function preserved(page: Page) {
  expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), protectedKeys)).toEqual(protectedKeys.map(key => `arrival-gary-protected:${key}`));
}
async function withinRoom(page: Page) {
  const box = (await arrival(page).boundingBox())!, room = (await scene(page).locator('[data-room-painting]').boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(room.x - 1); expect(box.y).toBeGreaterThanOrEqual(room.y - 1);
  expect(box.x + box.width).toBeLessThanOrEqual(room.x + room.width + 1);
  expect(box.y + box.height).toBeLessThanOrEqual(room.y + room.height + 1);
  if ((page.viewportSize()?.width ?? 0) <= 600) {
    expect(box.height).toBeLessThan(room.height * .65);
    const gary = (await scene(page).locator('[data-character="gary"]').boundingBox())!;
    const overlapWidth = Math.max(0, Math.min(box.x + box.width, gary.x + gary.width) - Math.max(box.x, gary.x));
    const overlapHeight = Math.max(0, Math.min(box.y + box.height, gary.y + gary.height) - Math.max(box.y, gary.y));
    expect(overlapWidth * overlapHeight).toBeLessThan(gary.width * gary.height * .5);
  }
  for (const button of await arrival(page).getByRole('button').all()) {
    expect(await button.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      const target = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
      return target === element || element.contains(target);
    })).toBe(true);
  }
}

test('a fresh campaign opens with Milo and Gary in the room, preserves all saves, and leaves How to play available', async ({ page }, info) => {
  const requests: string[] = []; page.on('request', request => { if (request.url().includes('/api/living-dungeon/')) requests.push(request.url()); });
  await setup(page); const original = await saved(page);
  await expect(page.getByRole('region', { name: 'How to play', exact: true })).toHaveCount(0);
  await expect(arrival(page)).toHaveAttribute('data-arrival-speaker', 'milo');
  await expect(arrival(page)).toContainText('The inspector. Finally. Please look disappointed.');
  await withinRoom(page);
  await page.screenshot({ path: info.outputPath('arrival-milo.png') });
  await arrival(page).getByRole('button', { name: 'Gary’s reply', exact: true }).click();
  await expect(arrival(page)).toHaveAttribute('data-arrival-speaker', 'gary');
  await expect(arrival(page)).toContainText('What are you here to inspect?');
  await expect(scene(page)).toContainText('Play along, tell Gary the truth, or try something of your own.');
  await withinRoom(page); await page.screenshot({ path: info.outputPath('arrival-gary.png') });
  expect(await saved(page)).toBe(original); expect(restoreSave(JSON.parse(original!) as Save)!.turn).toBe(0);
  await arrival(page).getByRole('button', { name: 'Dismiss arrival', exact: true }).click();
  await expect(arrival(page)).toHaveCount(0); expect(await saved(page)).toBe(original);
  await page.getByRole('button', { name: 'Help and options', exact: true }).click();
  await page.getByRole('button', { name: 'How to play', exact: true }).click();
  await expect(page.getByRole('region', { name: 'How to play', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Skip introduction', exact: true }).click();
  expect(await saved(page)).toBe(original); expect(requests).toEqual([]); await preserved(page);
});

test('Gary walks to Milo and unlocks the actual chain while the player stays put and Gary keeps the key', async ({ page }, info) => {
  test.setTimeout(65_000);
  const seed = await setup(page), before = restoreSave(seed)!, initial = roomLayout(before);
  const action = proposal([
    effect({ kind: 'operate', target: 'milo', name: 'gary', tag: 'bound', enabled: false, materials: ['key'] }),
    effect({ target: 'gary', text: 'There. I unlocked his chain, and the key stays with me.' }),
  ], { risk: 'uncertain', understanding: 'Ask Gary to unlock Milo while keeping his key.' });
  let requests = 0;
  await page.route('**/api/living-dungeon/journey', async route => {
    requests++; const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    await route.fulfill({ json: { source: 'ai', proposal: action, revision: world.turn, runId: world.runId, requestId: body.requestId } });
  });
  await arrival(page).getByRole('button', { name: 'Dismiss arrival', exact: true }).click();
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await page.getByLabel('Describe your action and what you hope it will do.').fill('Gary, please unlock Milo with your own key and keep it with you.');
  await page.getByRole('button', { name: 'Try this', exact: true }).click();
  await expect(controls(page)).toBeVisible();
  await controls(page).getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(scene(page).locator('[data-person-id="gary"]')).toHaveAttribute('data-reaction', 'approach');
  await expect(scene(page).locator('[data-person-id="player"]')).not.toHaveAttribute('data-reaction', 'approach');
  await expect(locked(page)).toBeVisible();
  await page.screenshot({ path: info.outputPath('gary-approaches-locked-milo.png') });
  const actionView = scene(page).locator('[data-room-event]');
  for (let step = 0; step < 12 && await actionView.getAttribute('data-room-event') !== 'free'; step++) {
    await controls(page).getByRole('button', { name: 'Next', exact: true }).click();
  }
  await expect(actionView).toHaveAttribute('data-room-event', 'free');
  await expect(actionView).toContainText('Gary unlocks Milo');
  await expect(locked(page)).toHaveCount(0);
  // The visible caption belongs beside the animation, where it cannot cover the rescue.
  await expect(controls(page).getByText(/Gary unlocks Milo/)).toBeVisible();
  const caption = actionView.locator(':scope > div').filter({ hasText: 'Gary unlocks Milo' });
  const captionBounds = await caption.boundingBox();
  const miloBounds = await scene(page).locator('[data-person-id="milo"]').boundingBox();
  expect(captionBounds).not.toBeNull(); expect(miloBounds).not.toBeNull();
  const overlapWidth = Math.max(0, Math.min(captionBounds!.x + captionBounds!.width, miloBounds!.x + miloBounds!.width) - Math.max(captionBounds!.x, miloBounds!.x));
  const overlapHeight = Math.max(0, Math.min(captionBounds!.y + captionBounds!.height, miloBounds!.y + miloBounds!.height) - Math.max(captionBounds!.y, miloBounds!.y));
  expect(overlapWidth * overlapHeight).toBeLessThanOrEqual(1);
  await page.screenshot({ path: info.outputPath('gary-unlocks-milo.png') });
  const afterRaw = await saved(page), after = restoreSave(JSON.parse(afterRaw!) as Save)!, layout = roomLayout(after);
  expect(after.turn).toBe(before.turn + 1);
  expect(after.things.find(thing => thing.id === 'key')).toEqual(before.things.find(thing => thing.id === 'key'));
  expect(after.things.find(thing => thing.id === 'key')!.place).toBe('gary');
  expect(after.things.find(thing => thing.id === 'milo')!.tags).not.toContain('bound');
  expect(layout.pointFor('player')).toEqual(initial.pointFor('player'));
  expect(layout.pointFor('gary')).not.toEqual(initial.pointFor('gary'));
  expect(floorDistance(layout.pointFor('gary'), layout.pointFor('milo'))).toBeLessThanOrEqual(12.1);
  expect(after.garyPermission).toBe(false); expect(after.things.find(thing => thing.id === 'door')!.tags).not.toContain('open');
  await controls(page).getByRole('button', { name: 'Done', exact: true }).click();
  await page.reload(); await expect(scene(page)).toBeVisible(); await expect(arrival(page)).toHaveCount(0); await expect(locked(page)).toHaveCount(0);
  expect(await saved(page)).toBe(afterRaw); expect(requests).toBe(1); await preserved(page);
});
