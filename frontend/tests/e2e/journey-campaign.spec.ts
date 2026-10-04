import { test, expect, type Page, type Locator } from '@playwright/test';
import { restoreSave, type Save, type Proposal } from '../../app/living-dungeon/journey/engine';
import { newCampaignSave, newHeartSave } from '../../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_RECORD, campaignReadProposal } from '../../app/living-dungeon/journey/campaign-rules';
import { CAMPAIGN_SAVE_KEY, OPENING_SAVE_KEY, SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { planIntegratedSave, type PlanCheckpoint } from '../fixtures/plan-integrated';
import { wait } from '../fixtures/journey';
import { compose, openPanel, closePanel, finishAction, onPhone } from './journey-navigation';

// Deterministic browser continuations, not independent players or enjoyment evidence.
// Every Living Dungeon API endpoint is intercepted; no model or voice call is made.
const protectedKeys = [OPENING_SAVE_KEY, SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY];
const protectedSave = JSON.stringify({ ...newHeartSave(), runId: 'campaign-browser-protected' });
const scene = (page: Page) => page.getByLabel('The room as it is now');
const queue = (page: Page) => page.getByRole('region', { name: 'Action queue', exact: true });
const saved = (page: Page) => page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
const current = async (page: Page) => restoreSave(JSON.parse((await saved(page))!))!;
function checkpoint(name: PlanCheckpoint): Save {
  return { ...newCampaignSave(), runId: `campaign-browser-${name}`, entries: structuredClone(planIntegratedSave(name).entries) };
}
async function seed(page: Page, save: Save) {
  await page.addInitScript(({ save, key, keys, preserved }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    for (const key of keys) if (!localStorage.getItem(key)) localStorage.setItem(key, preserved);
    crypto.getRandomValues = ((a: Uint32Array) => { a.fill(0); return a; }) as typeof crypto.getRandomValues;
  }, { save, key: CAMPAIGN_SAVE_KEY, keys: protectedKeys, preserved: protectedSave });
}
async function protectedSaves(page: Page) {
  expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), protectedKeys)).toEqual(protectedKeys.map(() => protectedSave));
}
async function rejectApis(page: Page) {
  const calls: string[] = [];
  await page.route('**/api/living-dungeon/**', route => { calls.push(route.request().url()); return route.abort(); });
  return calls;
}
async function inspectRecord(page: Page) {
  await closePanel(page);
  await page.getByRole('button', { name: 'Inspect Dated custody record', exact: true }).click();
}
async function containedHorizontally(page: Page, locator: Locator) {
  await locator.scrollIntoViewIfNeeded();
  await expect(locator).toBeVisible();
  const box = (await locator.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}
async function openQueue(page: Page) {
  await openPanel(page, 'rook');
  const area = queue(page);
  if (!await area.getByLabel('Next idea', { exact: true }).isVisible()) await area.getByRole('button', { name: /^Queue/ }).click();
  return area;
}

test('reading reveals the actual source without a turn, stays visible on mobile, and survives journal/reload', async ({ page }, info) => {
  test.setTimeout(90_000);
  const initial = checkpoint('archive-closed'), before = restoreSave(initial)!;
  await seed(page, initial); const calls = await rejectApis(page);
  await page.goto('/living-dungeon/campaign'); await expect(scene(page)).toBeVisible();
  await inspectRecord(page);
  await expect(page.getByLabel('What you learned', { exact: true })).toHaveCount(0);
  expect((await current(page)).campaign!.knowledge.some(fact => fact.fact === 'thud-record')).toBe(false);
  const read = page.getByRole('button', { name: 'Read and keep in journal · no turn', exact: true });
  await read.click();
  const knowledge = page.getByLabel('What you learned', { exact: true });
  await expect(knowledge).toContainText('dated shift 18');
  await expect(knowledge).toContainText('not a report of his condition now');
  await containedHorizontally(page, knowledge);
  await page.screenshot({ path: info.outputPath('campaign-source-read.png'), fullPage: !onPhone(page) });
  const after = await current(page);
  expect(after.turn).toBe(before.turn); expect(after.things).toEqual(before.things);
  expect(after.reports).toEqual(before.reports); expect(after.opening).toEqual(before.opening);
  expect(JSON.parse((await saved(page))!).entries).toHaveLength(initial.entries.length + 1);
  await expect(read).toHaveCount(0); expect(calls).toEqual([]);
  await openPanel(page, 'journal');
  await expect(page.getByLabel('What you have learned', { exact: true })).toContainText('dated shift 18');
  const committed = await saved(page);
  await page.reload(); await expect(scene(page)).toBeVisible();
  const recap = page.getByLabel('Your journey so far', { exact: true });
  await recap.locator('summary').click(); await expect(recap).toContainText('dated shift 18');
  await inspectRecord(page); await expect(page.getByLabel('What you learned', { exact: true })).toContainText('dated shift 18');
  expect(await saved(page)).toBe(committed); await protectedSaves(page);
});

test('campaign entry and optional help spend nothing, while restart replaces only the campaign slot', async ({ page }, info) => {
  await seed(page, newCampaignSave()); const calls = await rejectApis(page);
  await page.goto('/living-dungeon/journeys');
  await page.getByRole('link', { name: 'Continue The promises we carry', exact: true }).click();
  await expect(scene(page)).toBeVisible();
  const initial = await saved(page);
  await expect(page.getByLabel('Optional journey help', { exact: true })).toHaveCount(0);
  if (onPhone(page)) await page.getByRole('button', { name: 'Help and options', exact: true }).click();
  await page.getByRole('button', { name: 'Show guidance', exact: true }).first().click();
  const help = page.getByLabel('Optional journey help', { exact: true }).first();
  const observations = help.locator('details').filter({ has: page.locator('summary', { hasText: 'What can I notice?' }) });
  const possibilities = help.locator('details').filter({ has: page.locator('summary', { hasText: 'Help me think of an approach' }) });
  await expect(observations).not.toHaveAttribute('open', ''); await expect(possibilities).not.toHaveAttribute('open', '');
  await observations.locator('summary').click(); await possibilities.locator('summary').click();
  await expect(help).toContainText('you do not need a special phrase');
  await containedHorizontally(page, help); await page.screenshot({ path: info.outputPath('campaign-optional-help.png'), fullPage: !onPhone(page) });
  expect(await saved(page)).toBe(initial); expect(calls).toEqual([]);
  await page.getByRole('button', { name: 'Start another approach', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, start a fresh journey', exact: true }).click();
  expect((await current(page)).turn).toBe(0);
  expect(JSON.parse((await saved(page))!).runId).not.toBe(JSON.parse(initial!).runId);
  expect(JSON.parse((await saved(page))!).campaignVersion).toBe(1);
  await protectedSaves(page);
});

test('cancelled interpretation cannot overwrite a subsequently read source', async ({ page }) => {
  test.setTimeout(90_000);
  const initial = checkpoint('archive-closed'), before = restoreSave(initial)!;
  await seed(page, initial);
  let release!: () => void, finished = false, calls = 0;
  await page.route('**/api/living-dungeon/**', async route => {
    if (!route.request().url().endsWith('/journey')) return route.abort();
    calls++; const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    await new Promise<void>(resolve => { release = resolve; });
    await route.fulfill({ json: { source: 'ai', proposal: wait, revision: world.turn, runId: world.runId, requestId: body.requestId } }).catch(() => {});
    finished = true;
  });
  await page.goto('/living-dungeon/campaign'); await expect(scene(page)).toBeVisible();
  await compose(page, 'Wait before deciding.'); await expect.poll(() => !!release).toBe(true);
  await inspectRecord(page); await expect(page.getByRole('button', { name: 'Read and keep in journal · no turn', exact: true })).toBeDisabled();
  await openPanel(page, 'rook'); await page.getByRole('button', { name: 'Stop waiting', exact: true }).click();
  await inspectRecord(page); await page.getByRole('button', { name: 'Read and keep in journal · no turn', exact: true }).click();
  const committed = await saved(page); release(); await expect.poll(() => finished).toBe(true);
  await expect(page.getByLabel('What you learned', { exact: true })).toContainText('dated shift 18');
  expect(await saved(page)).toBe(committed); expect((await current(page)).turn).toBe(before.turn);
  expect(calls).toBe(1); await protectedSaves(page);
});

test('new source knowledge pauses queued ideas until an explicit resume uses the updated save', async ({ page }) => {
  test.setTimeout(90_000);
  const initial = checkpoint('archive-closed'), before = restoreSave(initial)!;
  await seed(page, initial);
  let release!: () => void;
  const bodies: { save: Save; text: string }[] = [];
  await page.route('**/api/living-dungeon/**', async route => {
    if (!route.request().url().endsWith('/journey')) return route.abort();
    const body = route.request().postDataJSON(), world = restoreSave(body.save)!; bodies.push(body);
    const proposal: Proposal = bodies.length === 1 ? campaignReadProposal(world, CAMPAIGN_RECORD)! : wait;
    if (bodies.length === 1) await new Promise<void>(resolve => { release = resolve; });
    await route.fulfill({ json: { source: 'ai', proposal, revision: world.turn, runId: world.runId, requestId: body.requestId } });
  });
  await page.goto('/living-dungeon/campaign'); await expect(scene(page)).toBeVisible();
  await compose(page, 'Read the dated custody record.'); await expect.poll(() => !!release).toBe(true);
  const area = await openQueue(page);
  await area.getByLabel('Next idea', { exact: true }).fill('Wait while I consider what I learned.');
  await area.getByRole('button', { name: 'Add to queue', exact: true }).click();
  await closePanel(page); release(); await finishAction(page);
  await openQueue(page);
  await expect(page.getByLabel('Queue status')).toContainText('Paused');
  await expect(area).toContainText('dated record describes a lever clasp');
  await expect(area).toContainText('different equipment');
  expect(bodies).toHaveLength(1); expect((await current(page)).turn).toBe(before.turn);
  await closePanel(page);
  await page.getByLabel('Queue status').getByRole('button', { name: 'Resume queue', exact: true }).click();
  await expect.poll(() => bodies.length).toBe(2); await finishAction(page);
  const resumedKnowledge = restoreSave(bodies[1].save)!.campaign!.knowledge;
  expect(resumedKnowledge.some(fact => fact.fact === 'thud-record')).toBe(true);
  expect(resumedKnowledge.some(fact => fact.fact === 'thud-clasp')).toBe(true);
  expect((await current(page)).turn).toBe(before.turn + 1); await protectedSaves(page);
});

test('the completed campaign shows actual personal consequences and retains the full journal on reload', async ({ page }, info) => {
  test.setTimeout(90_000);
  await seed(page, checkpoint('finished')); const calls = await rejectApis(page);
  await page.goto('/living-dungeon/campaign'); await expect(scene(page)).toBeVisible();
  await openPanel(page, 'rook');
  const ending = page.getByLabel('What you leave behind', { exact: true });
  await expect(ending).toContainText('Thud reached the surface through the emergency passage you opened');
  await expect(ending).toContainText('The four emergency routes remain open');
  await expect(ending).toContainText('Its intact governor can still be restarted');
  await containedHorizontally(page, ending); await page.screenshot({ path: info.outputPath('campaign-ending.png'), fullPage: !onPhone(page) });
  const text = await ending.innerText(), committed = await saved(page);
  await page.getByRole('button', { name: 'Open your full journal', exact: true }).click();
  await expect(page.getByLabel('Your journey record', { exact: true })).toBeVisible();
  await page.reload(); await expect(scene(page)).toBeVisible(); await openPanel(page, 'rook');
  expect(await ending.innerText()).toBe(text); expect(await saved(page)).toBe(committed);
  expect(calls).toEqual([]); await protectedSaves(page);
});
