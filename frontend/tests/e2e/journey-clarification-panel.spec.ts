import { test, expect, type Locator, type Page } from '@playwright/test';
import { GUIDE_SAVE_KEY, SAVE_KEY, newLivingSave, restoreSave } from '../../app/living-dungeon/journey/engine';
import { EXPEDITION_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';
import type { ConversationContext } from '../../app/living-dungeon/journey/conversation';
import { proposal } from '../fixtures/journey';

// Replay the exact observed clarification solely to test its presentation.
// Whether the interpreter should ask it is covered by separate server tests.
const original = "Gary, I'm not an inspector. You're hungry and I have cheese. May I trade it for borrowing your key to free Milo, returning the key before we leave?";
const question = 'Do you mean a temporary key loan for the cheese, or a permanent cheese-for-key trade? A trade conflicts with returning the key.';
const understanding = 'You offer Gary cheese for use of his key to free Milo, with the key returned before you leave.';
const field = (page: Page) => page.getByLabel('Describe your action and what you hope it will do.');
const clarification = (page: Page) => page.getByRole('region', { name: 'Clarify your idea', exact: true });

async function fullyVisible(page: Page, locator: Locator) {
  await expect(locator).toBeVisible();
  const bounds = await locator.boundingBox(), viewport = page.viewportSize()!;
  const panel = await page.locator('[data-room-details]').boundingBox();
  expect(bounds).not.toBeNull(); expect(panel).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(bounds!.y).toBeGreaterThanOrEqual(panel!.y - 1);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(Math.min(viewport.height, panel!.y + panel!.height) + 1);
}

async function start(page: Page, desktop: boolean) {
  await page.setViewportSize(desktop ? { width: 1266, height: 720 } : { width: 390, height: 844 });
  const requests: { text: string; conversation: ConversationContext }[] = [];
  await page.addInitScript(({ save, key, main, expanded, intro }) => {
    localStorage.setItem(key, JSON.stringify(save));
    localStorage.setItem(main, 'clarification-main-preserved');
    localStorage.setItem(expanded, 'clarification-expanded-preserved');
    localStorage.setItem(intro, 'seen');
    localStorage.setItem('delveworn-room-view-v1', 'room');
  }, { save: newLivingSave(), key: GUIDE_SAVE_KEY, main: SAVE_KEY, expanded: EXPEDITION_SAVE_KEY, intro: INTRODUCTION_KEY });
  await page.route('**/api/living-dungeon/speak', route => route.abort('blockedbyclient'));
  await page.route('**/api/living-dungeon/transcribe', route => route.abort('blockedbyclient'));
  await page.route('**/api/living-dungeon/journey', async route => {
    const body = route.request().postDataJSON(); requests.push(body);
    const world = restoreSave(body.save)!;
    await route.fulfill({ json: {
      source: 'ai', proposal: proposal([], { status: 'clarify', understanding, assumption: '', reason: question }),
      runId: world.runId, revision: world.turn, requestId: body.requestId,
    } });
  });
  await page.goto('/living-dungeon/learn');
  await expect(page.locator('[data-room-mode="immersive"]')).toBeVisible();
  const initialSave = await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
  await page.getByRole('button', { name: 'Inspect Gary', exact: true }).click();
  await page.getByRole('button', { name: 'Back to the room', exact: true }).click();
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await field(page).fill(original); await field(page).press('Enter');
  await expect(clarification(page)).toBeVisible();
  return { requests, initialSave };
}

async function preserved(page: Page, initial: string | null) {
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBe(initial);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe('clarification-main-preserved');
  expect(await page.evaluate(key => localStorage.getItem(key), EXPEDITION_SAVE_KEY)).toBe('clarification-expanded-preserved');
}

test('long clarification shows the question, answer and send before repeated context, and Enter preserves its reference', async ({ page }, info) => {
  const trace = await start(page, info.project.name === 'desktop-chromium');
  const panel = clarification(page), send = panel.getByRole('button', { name: 'Try this', exact: true });
  for (const target of [panel.getByText(question, { exact: true }), field(page), send, panel.getByRole('button', { name: 'Change my approach', exact: true })]) await fullyVisible(page, target);
  await expect(send).toBeDisabled(); await expect(field(page)).toHaveValue('');
  await expect(field(page)).toHaveAccessibleName('Your answer. Describe your action and what you hope it will do.');
  await expect(field(page)).toHaveAccessibleDescription(question);
  await expect(panel.getByText(understanding, { exact: true })).not.toBeVisible();
  await page.screenshot({ path: info.outputPath('clarification-controls.png') });
  await panel.getByText('What Tilly understood', { exact: true }).click();
  await expect(panel.getByText(understanding, { exact: true })).toBeVisible();
  await expect(panel.getByText(`Your request: ${original}`, { exact: true })).toBeVisible();
  await expect(panel.getByText('You were pointing to Gary.', { exact: true })).toBeVisible();
  await panel.getByText('What Tilly understood', { exact: true }).click();
  await field(page).fill('A temporary loan.'); await field(page).press('Shift+Enter');
  await expect(field(page)).toHaveValue('A temporary loan.\n'); expect(trace.requests).toHaveLength(1);
  await field(page).fill('A temporary loan. I will return it.'); await field(page).press('Enter');
  await expect.poll(() => trace.requests.length).toBe(2);
  await expect(clarification(page)).toBeVisible();
  expect(trace.requests[1].text).toBe('A temporary loan. I will return it.');
  expect(trace.requests[1].conversation.turns).toEqual([{ attempt: original, question, selected: 'gary' }]);
  expect(trace.requests[1].conversation.selected).toBe('gary');
  await preserved(page, trace.initialSave);
});

test('changing approach keeps the original draft and starts a fresh clarification context', async ({ page }, info) => {
  const trace = await start(page, info.project.name === 'desktop-chromium');
  await clarification(page).getByRole('button', { name: 'Change my approach', exact: true }).click();
  await expect(clarification(page)).toHaveCount(0); await expect(field(page)).toHaveValue(original);
  await field(page).fill('Gary, what would you want in exchange for lending me your key?');
  await field(page).press('Enter'); await expect.poll(() => trace.requests.length).toBe(2);
  expect(trace.requests[1].conversation.turns).toEqual([]);
  expect(trace.requests[1].conversation.selected).toBe('gary');
  await preserved(page, trace.initialSave);
});
