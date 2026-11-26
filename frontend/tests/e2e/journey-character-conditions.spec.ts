import { expect, test, type Locator, type Page } from '@playwright/test';
import { restoreSave, walkingSave, type Save, type Proposal, type World } from '../../app/living-dungeon/journey/engine';
import { combatProposal, vitality } from '../../app/living-dungeon/journey/combat';
import { newCampaignSave } from '../../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { ARCHIVED_JOURNEYS } from '../../app/living-dungeon/journey/saved-journeys';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';
import { expandedStep } from '../fixtures/expanded-journey';
import { effect as e, proposal as p } from '../fixtures/journey';

// Every fixture is a replayable, checked real action journal in a fresh browser.
// All game endpoints are intercepted; no paid model, voice or player storage is used.
const archivedKeys = [...new Set(ARCHIVED_JOURNEYS.flatMap(slot => [...slot.keys]))];
const scene = (page: Page) => page.getByLabel('The room as it is now');
const actor = (page: Page, id: string) => scene(page).locator(`[data-person-id="${id}"]`);
const caption = (page: Page, id: string) => scene(page).locator(`[data-label-for="${id}"]`);
const raw = (page: Page) => page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
const world = async (page: Page) => restoreSave(JSON.parse((await raw(page))!) as Save)!;
const garmentOff = p([e({ kind: 'detach', target: 'cloth' })], { understanding: 'Remove my disguise and keep the old cloak in my satchel.' });

function conditionsSave(): Save {
  let save = { ...newCampaignSave(), runId: 'character-conditions-synthetic' };
  for (const action of [
    combatProposal('strike', 'gary'), combatProposal('disarm', 'gary'),
    p([e({ kind: 'tag', target: 'gary', tag: 'friendly', enabled: true })], { risk: 'uncertain' }),
    p([e({ kind: 'move', target: 'cloth', place: 'player' }), e({ kind: 'tag', target: 'player', tag: 'disguised', enabled: true, materials: ['cloth'] })]),
    p([e({ kind: 'pour', target: 'player', materials: ['water-jug'] }), e({ kind: 'pour', target: 'bell', materials: ['water-jug'] })]),
    p([e({ kind: 'tag', target: 'gary', tag: 'distracted', enabled: true })], { risk: 'uncertain' }),
  ]) save = expandedStep(save, action);
  return walkingSave(save, { left: 18, top: 80 });
}

async function setup(page: Page, save: Save, plans: Proposal[] = []) {
  await page.addInitScript(({ key, value, archived, introduction }) => {
    if (!localStorage.getItem('character-conditions-seeded')) {
      localStorage.setItem('character-conditions-seeded', '1');
      localStorage.setItem(key, value);
      for (const other of archived) localStorage.setItem(other, `character-conditions-preserved:${other}`);
      localStorage.setItem(introduction, 'seen');
      localStorage.setItem('delveworn-room-view-v1', 'room');
    }
    crypto.getRandomValues = ((a: Uint32Array) => { a.fill(0); return a; }) as typeof crypto.getRandomValues;
  }, { key: CAMPAIGN_SAVE_KEY, value: JSON.stringify(save), archived: archivedKeys, introduction: INTRODUCTION_KEY });
  const blocked: string[] = []; let calls = 0;
  await page.route('**/api/living-dungeon/**', route => { blocked.push(route.request().url()); return route.abort('blockedbyclient'); });
  await page.route('**/api/living-dungeon/journey', async route => {
    const body = route.request().postDataJSON(), current = restoreSave(body.save)!;
    const action = plans[calls++]; expect(action, 'Unexpected game request').toBeDefined();
    await route.fulfill({ json: { source: 'ai', proposal: action, revision: current.turn, runId: current.runId, requestId: body.requestId } });
  });
  await page.goto('/living-dungeon?view=room'); await expect(scene(page)).toBeVisible();
  const arrival = page.getByRole('button', { name: 'Dismiss arrival', exact: true });
  if (await arrival.isVisible()) await arrival.click();
  return { blocked, calls: () => calls };
}
async function protectedSaves(page: Page) {
  expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), archivedKeys))
    .toEqual(archivedKeys.map(key => `character-conditions-preserved:${key}`));
}
async function readable(page: Page, label: Locator) {
  await expect(label).toBeVisible();
  const area = (await scene(page).locator('[data-room-painting]').boundingBox())!, box = (await label.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(area.x - 1); expect(box.y).toBeGreaterThanOrEqual(area.y - 1);
  expect(box.x + box.width).toBeLessThanOrEqual(area.x + area.width + 1);
  expect(box.y + box.height).toBeLessThanOrEqual(area.y + area.height + 1);
  expect(await label.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
}
async function paintedCast(page: Page) {
  await expect(actor(page, 'player').locator('image[href="/dungeon/adventurer.webp"],image[href="/dungeon/adventurer-south.webp"]')).not.toHaveCount(0);
  await expect(actor(page, 'gary').locator('image[href="/monsters/goblin-1-gary.webp"]')).toHaveCount(1);
  await expect(actor(page, 'milo').locator('image[href="/characters/milo-wrongturn-scene-v1.webp"]')).toHaveCount(1);
  // Check only condition artwork, not the real avatar's articulated-leg paths.
  await expect(scene(page).locator('[data-person-id] [data-condition-art] path,[data-person-id] [data-condition-art] text')).toHaveCount(0);
  await expect(actor(page, 'milo').locator('[data-restraint-art="locked-chain"] image[href="/living-dungeon/items/locked-chain-v1.webp"]')).toHaveCount(1);
  await expect(actor(page, 'player').locator('[data-character-wet]')).toHaveAttribute('data-character-wet', 'true');
  expect(await actor(page, 'player').locator('[data-character-motion] span > svg:first-child').first().evaluate(element => getComputedStyle(element).filter)).toContain('brightness(0.86)');
}
async function screenshot(page: Page, path: string) {
  await scene(page).locator('[data-room-painting]').evaluate(async root => {
    const background = getComputedStyle(root).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    const images = [...Array.from(root.querySelectorAll<SVGImageElement>('image'), image => image.href.baseVal), background].filter((source): source is string => !!source);
    await Promise.all([...new Set(images)].map(async source => { const image = new Image(); image.src = source; await image.decode(); }));
  });
  await page.screenshot({ path, animations: 'disabled' });
}
function stableFacts(state: World) {
  return { turn: state.turn, room: state.room, things: state.things.filter(t => t.id !== 'player'),
    playerTags: state.things.find(t => t.id === 'player')!.tags, combat: state.combat, links: state.living?.links,
    attachments: state.attachments, reports: state.reports };
}
async function walk(page: Page, left: number, top: number, facing: 'left' | 'right') {
  const floor = scene(page).getByRole('group', { name: /^Room floor\./ });
  const box = (await floor.boundingBox())!;
  await page.mouse.click(box.x + box.width * left / 100, box.y + box.height * top / 100);
  await expect(actor(page, 'player')).not.toHaveAttribute('data-walking', 'true');
  await expect(actor(page, 'player').locator('[data-avatar-facing]').first()).toHaveAttribute('data-avatar-facing', facing);
  expect((await world(page)).navigation!.point.left).toBeCloseTo(left, 0);
  expect((await world(page)).navigation!.point.top).toBeCloseTo(top, 0);
}

test('a real disguise and mixed NPC states remain legible without obscuring painted characters or historical saves', async ({ page }, info) => {
  await page.setViewportSize(info.project.name === 'desktop-chromium' ? { width: 1920, height: 1080 } : { width: 390, height: 844 });
  const save = conditionsSave(), seed = restoreSave(save)!, checks = await setup(page, save);
  const initial = await raw(page);
  expect(seed.living!.links).toContainEqual({ kind: 'disguise', target: 'player', material: 'cloth' });
  await expect(caption(page, 'player').locator('[data-character-conditions]')).toHaveText('Disguised · Wet');
  await expect(caption(page, 'gary')).toContainText(`Disarmed · ${vitality(seed, 'gary').health}/${vitality(seed, 'gary').max}`);
  await expect(caption(page, 'gary').locator('[data-character-conditions]')).toHaveText('Distracted · Friendly');
  await expect(caption(page, 'milo')).toContainText('Chained · locked');
  for (const id of ['player', 'gary', 'milo']) await readable(page, caption(page, id));
  await paintedCast(page);
  // Wet objects retain their own material cue; no state is removed merely to tidy people.
  await expect(scene(page).locator('[data-scene-target="bell"] [data-condition-art] path')).toHaveCount(3);
  const description = await actor(page, 'player').getAttribute('aria-describedby');
  await expect(page.locator(`[id="${description}"]`)).toContainText('Old cloak');
  await screenshot(page, info.outputPath('painted-cast-compact-conditions.png'));
  expect(await raw(page)).toBe(initial); await protectedSaves(page);
  expect(checks.calls()).toBe(0); expect(checks.blocked).toEqual([]);
});

test('detaching the real disguise keeps its garment and movement, facing and reload spend no extra turns', async ({ page }, info) => {
  await page.setViewportSize(info.project.name === 'desktop-chromium' ? { width: 1920, height: 1080 } : { width: 390, height: 844 });
  const save = conditionsSave(), before = restoreSave(save)!, checks = await setup(page, save, [garmentOff]);
  const originalFacts = stableFacts(before);
  await walk(page, 80, 85, 'right'); await paintedCast(page);
  expect(stableFacts(await world(page))).toEqual(originalFacts);
  await screenshot(page, info.outputPath('disguised-player-walks-right.png'));
  await walk(page, 14, 85, 'left'); await paintedCast(page);
  expect(stableFacts(await world(page))).toEqual(originalFacts);
  const walked = await raw(page); await page.reload(); await expect(scene(page)).toBeVisible();
  expect(await raw(page)).toBe(walked); await expect(caption(page, 'player')).toContainText('Disguised');
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await page.getByLabel('Describe your action and what you hope it will do.').fill('Take off my disguise and keep the old cloak.');
  await page.getByRole('button', { name: 'Try this', exact: true }).click();
  await expect.poll(async () => (await world(page)).turn).toBe(before.turn + 1);
  const playback = page.getByLabel('Room playback'); await expect(playback).toBeVisible();
  await playback.getByRole('button', { name: 'Done', exact: true }).click();
  const back = page.getByRole('button', { name: 'Back to the room', exact: true }); if (await back.isVisible()) await back.click();
  const after = await world(page), cloak = after.things.find(t => t.id === 'cloth')!;
  expect(after.things.find(t => t.id === 'player')!.tags).not.toContain('disguised');
  expect(after.living!.links.some(link => link.kind === 'disguise' && link.material === 'cloth')).toBe(false);
  expect(cloak.name).toBe('Old cloak'); expect(cloak.place).toBe('player'); expect(cloak.tags).toContain('cloth');
  expect(after.combat).toEqual(before.combat);
  await expect(caption(page, 'player').locator('[data-character-conditions]')).toHaveText('Wet');
  await paintedCast(page); await screenshot(page, info.outputPath('disguise-removed-cloak-kept.png'));
  const saved = await raw(page); await page.reload(); await expect(scene(page)).toBeVisible();
  expect(await raw(page)).toBe(saved); await expect(caption(page, 'player')).not.toContainText('Disguised');
  await protectedSaves(page); expect(checks.calls()).toBe(1); expect(checks.blocked).toEqual([]);
});
