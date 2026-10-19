# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: journey-wall-mounted.spec.ts >> wall fixtures stay on the back wall in room view (broken and opened)
- Location: tests/e2e/journey-wall-mounted.spec.ts:78:7

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator:  locator('[data-room-painting]')
Expected: "true"
Received: ""
Timeout:  10000ms

Call log:
  - Expect "toHaveAttribute" locator('[data-room-painting]') with timeout 10000ms
  - waiting for locator('[data-room-painting]')
    24 × locator resolved to <div role="group" tabindex="0" data-light="lit" data-room-painting="true" data-compact-labels="false" class="journey-module__3VJEeW__painting journey-module__3VJEeW__walkable  " aria-label="Room floor. Tap clear floor to walk. Use arrow keys or WASD when focused.">…</div>
       - unexpected value "null"

```

```yaml
- group "Room floor. Tap clear floor to walk. Use arrow keys or WASD when focused.":
  - group "Worktable"
  - button "Inspect You"
  - button "Inspect Gary"
  - button "Inspect Milo Wrongturn"
  - text: ENTRANCE
  - button "Inspect Exit gate": CLOSED
  - button "Inspect Wall torch": WALL TORCH
  - button "Inspect Stairs to the Undercroft": STAIRS DOWN
  - button "Inspect Weakened outer wall" [pressed]: WAY DOWN
  - button "Inspect Stone face and mouth": MOUTH OPEN
  - button "Inspect Coil of rope": Coil of rope
  - button "Inspect Old cloak": Old cloak
```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test';
  2   | import { restoreSave, type Save } from '../../app/living-dungeon/journey/engine';
  3   | import { CAMPAIGN_SAVE_KEY, SAVE_KEY, SIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
  4   | import { INTRODUCTION_KEY } from '../../app/living-dungeon/journey/introduction';
  5   | import { discoveryJourney, discoverySceneSave } from '../fixtures/discovery';
  6   | 
  7   | // Fresh synthetic saves and intercepted endpoints only. Inspection and walking
  8   | // must not require a model, alter a completed discovery or rewrite another slot.
  9   | const protectedKeys = [SAVE_KEY, SIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY];
  10  | const sentinel = 'wall-mounted-synthetic-save-preserved';
  11  | const raw = (page: Page) => page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
  12  | const floor = (page: Page) => page.locator('[data-room-painting]');
  13  | const fixtures = [
  14  |   { id: 'discovery-wall', name: 'Weakened outer wall' },
  15  |   { id: 'discovery-face', name: 'Stone face and mouth' },
  16  | ] as const;
  17  | 
  18  | function mountedSave(open: boolean): Save {
  19  |   if (!open) return discoverySceneSave('opening');
  20  |   const run = discoveryJourney(discoverySceneSave('chest-open'));
  21  |   run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0);
  22  |   run.read('discovery-face'); run.act('discovery-face', 'open', '', ['undercroft-hammer']);
  23  |   run.act('discovery-wall', 'break', '', ['undercroft-hammer']);
  24  |   run.act('discovery-wall', 'descend', '', ['undercroft-line']);
  25  |   return run.save();
  26  | }
  27  | 
  28  | async function setup(page: Page, save: Save, view: 'page' | 'room') {
  29  |   const calls: string[] = [], errors: string[] = [];
  30  |   page.on('pageerror', error => errors.push(error.message));
  31  |   await page.route('**/api/living-dungeon/**', route => { calls.push(route.request().url()); return route.abort('blockedbyclient'); });
  32  |   await page.addInitScript(({ save, key, keys, intro, sentinel, view }) => {
  33  |     if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
  34  |     for (const other of keys) if (!localStorage.getItem(other)) localStorage.setItem(other, sentinel);
  35  |     localStorage.setItem(intro, 'seen'); localStorage.setItem('delveworn-room-view-v1', view);
  36  |   }, { save, key: CAMPAIGN_SAVE_KEY, keys: protectedKeys, intro: INTRODUCTION_KEY, sentinel, view });
  37  |   await page.goto('/living-dungeon/campaign'); await expect(floor(page)).toBeVisible();
  38  |   const dismiss = page.getByRole('button', { name: 'Dismiss arrival', exact: true });
  39  |   if (await dismiss.isVisible()) await dismiss.click();
  40  |   await floor(page).evaluate(async root => {
  41  |     const background = getComputedStyle(root).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  42  |     const urls = [...Array.from(root.querySelectorAll<SVGImageElement>('image'), node => node.href.baseVal), ...(background ? [background] : [])];
  43  |     await Promise.all([...new Set(urls)].map(async src => { const image = new Image(); image.src = src; await image.decode(); }));
  44  |     await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  45  |   });
  46  |   return { calls, errors };
  47  | }
  48  | 
  49  | async function closeInspection(page: Page) {
  50  |   for (const name of ['Back to the room', 'Close panel']) {
  51  |     const button = page.getByRole('button', { name, exact: true });
  52  |     if (await button.isVisible()) { await button.click(); return; }
  53  |   }
  54  | }
  55  | 
  56  | async function inspectDuringWalk(page: Page, index: number) {
  57  |   const target = fixtures[index], canvas = floor(page);
  58  |   const bounds = (await canvas.boundingBox())!;
  59  |   await canvas.click({ position: { x: bounds.width * (index ? .1 : .9), y: bounds.height * .85 } });
> 60  |   await expect(canvas).toHaveAttribute('data-walking', 'true');
      |                        ^ Error: expect(locator).toHaveAttribute(expected) failed
  61  |   // Hold the actual native walk so small mobile layouts have time to exercise
  62  |   // a pointer hit while the walking state (and its hit-area rules) is active.
  63  |   await canvas.locator('[data-person-id="player"]').evaluate(node => {
  64  |     const walk = node.getAnimations().find(animation => (animation.effect as KeyframeEffect).getKeyframes().some(frame => frame.left !== undefined));
  65  |     if (!walk) throw new Error('The walking test needs a real actor route animation.');
  66  |     walk.pause();
  67  |   });
  68  |   const beforeInspection = await raw(page);
  69  |   const button = canvas.locator(`[data-scene-target="${target.id}"]`);
  70  |   expect(await button.evaluate(node => getComputedStyle(node).pointerEvents)).not.toBe('none');
  71  |   await button.click();
  72  |   await expect(page.getByRole('heading', { level: 3, name: target.name, exact: true })).toBeVisible();
  73  |   expect(await raw(page)).toBe(beforeInspection);
  74  |   await closeInspection(page);
  75  | }
  76  | 
  77  | for (const view of ['page', 'room'] as const) for (const open of [false, true]) {
  78  |   test(`wall fixtures stay on the back wall in ${view} view (${open ? 'broken and opened' : 'intact'})`, async ({ page }, info) => {
  79  |     const save = mountedSave(open), before = restoreSave(save)!;
  80  |     const { calls, errors } = await setup(page, save, view);
  81  |     const initialRaw = await raw(page);
  82  |     for (const fixture of fixtures) {
  83  |       const target = floor(page).locator(`[data-scene-target="${fixture.id}"]`);
  84  |       await expect(target).toHaveAttribute('data-wall-mounted', 'true');
  85  |       await expect(target).not.toHaveAttribute('data-loose-material', 'true');
  86  |       await expect(target.locator(`[data-object-label="${fixture.id}"]`)).toBeVisible();
  87  |       const geometry = await target.evaluate(node => {
  88  |         const room = node.closest('[data-room-painting]')!.getBoundingClientRect();
  89  |         const art = node.querySelector('svg')!.getBoundingClientRect();
  90  |         return { left: (art.left - room.left) / room.width, right: (art.right - room.left) / room.width,
  91  |           top: (art.top - room.top) / room.height, bottom: (art.bottom - room.top) / room.height };
  92  |       });
  93  |       expect(geometry.left).toBeGreaterThanOrEqual(0); expect(geometry.right).toBeLessThanOrEqual(1);
  94  |       expect(geometry.top).toBeGreaterThanOrEqual(-.002); expect(geometry.bottom).toBeLessThanOrEqual(.18);
  95  |     }
  96  |     const wall = floor(page).locator('[data-scene-target="discovery-wall"]');
  97  |     await expect(wall.locator('image')).toHaveAttribute('href', `/living-dungeon/discovery/weak-wall-${open ? 'broken' : 'intact'}-v1.webp`);
  98  |     expect(await raw(page)).toBe(initialRaw);
  99  |     await floor(page).screenshot({ path: info.outputPath(`wall-mounted-${view}-${open ? 'open' : 'intact'}.png`) });
  100 |     for (let index = 0; index < fixtures.length; index++) await inspectDuringWalk(page, index);
  101 |     const committed = await raw(page), after = restoreSave(JSON.parse(committed!))!;
  102 |     expect(after.turn).toBe(before.turn); expect(after.discovery).toEqual(before.discovery);
  103 |     expect(after.attachments).toEqual(before.attachments);
  104 |     await page.reload(); await expect(floor(page)).toBeVisible();
  105 |     expect(await raw(page)).toBe(committed);
  106 |     for (const fixture of fixtures) await expect(floor(page).locator(`[data-scene-target="${fixture.id}"]`)).toHaveAttribute('data-wall-mounted', 'true');
  107 |     expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), protectedKeys)).toEqual(protectedKeys.map(() => sentinel));
  108 |     expect(calls).toEqual([]); expect(errors).toEqual([]);
  109 |   });
  110 | }
  111 | 
```