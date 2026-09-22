# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mind-approved-plan.spec.ts >> quick action preserves a paused approved plan in Act now
- Location: tests/e2e/mind-approved-plan.spec.ts:7:7

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator:  getByTestId('mind-game')
Expected: "5"
Received: "4"
Timeout:  10000ms

Call log:
  - Expect "toHaveAttribute" getByTestId('mind-game') with timeout 10000ms
  - waiting for getByTestId('mind-game')
    23 × locator resolved to <main lang="en" data-hp="40" data-room="0" data-revision="4" data-status="playing" data-testid="mind-game" data-campaign="original-chapter" class="mind-module__BM_rbW__root ">…</main>
       - unexpected value "4"

```

```yaml
- main:
  - link "DELVEWORN":
    - /url: /
  - text: THE LIVING DUNGEON CHAPTER I
  - button "How to play"
  - button "Enable sound": ♪ Sound off
  - link "All modes ↗":
    - /url: /
  - heading "The Mind Beneath." [level=1]
  - paragraph
  - text: HEALTH 40/40 ROOK’S ENERGY 16 POTIONS 3 ROOK’S TRUST 5 First expedition?
  - link "Play the tutorial →":
    - /url: /living-dungeon/tutorial
  - navigation "The expedition's six acts": 01 Obedience 02 The First Misunderstanding 03 Someone Was Watching 04 A Useful Misconception 05 Rook Chooses 06 The Echo
  - text: A shorter expedition is ready Six rooms to Echo. Your current journey stays here.
  - link "Play the six-room expedition →":
    - /url: /living-dungeon/expedition
  - group: How to play
  - region "The room"
  - complementary "Your decisions"
  - text: Saved on this device No wallet needed · Your memory stays in this browser Every witness sees only part of you. After the first Echo, your shared experiences may be sent to OpenAI to prepare the next room. Choose Plan first to preview actions, or enable Act now for immediate buttons and movement keys.
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | import { createRun, transition } from "../../app/living-dungeon/mind/engine";
  3  | import { compilePlan } from "../../app/living-dungeon/mind/planning";
  4  | import { envelope, decodeSave, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
  5  | 
  6  | for (const input of ["keyboard", "quick action"] as const) for (const running of [false, true]) {
  7  |   test(`${input} preserves a ${running ? "running" : "paused"} approved plan in Act now`, async ({ page }, info) => {
  8  |     let run = transition(createRun(42, "approved-plan"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  9  |     const plan = compilePlan(run, Array.from({ length: 10 }, () => ({ verb: "WAIT" as const })));
  10 |     run = transition(run, { type: "commit", plan });
  11 |     await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
  12 |     await page.goto("/living-dungeon");
  13 |     await page.getByRole("button", { name: "Enable immediate actions", exact: true }).click();
  14 |     if (running) await page.getByRole("button", { name: "Continue here", exact: true }).click();
  15 |     const tryAction = async () => {
  16 |       if (input === "keyboard") await page.getByRole("group", { name: /^Dungeon floor/ }).press("w");
  17 |       else await page.getByRole("button", { name: /Hide 1 turn/ }).click();
  18 |     };
  19 |     await tryAction();
  20 |     await expect(page.getByText("PLAN PAUSED", { exact: true })).toBeVisible();
  21 |     await expect(page.getByRole("status").filter({ hasText: "Stop and improvise" })).toBeVisible();
  22 |     const paused = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
  23 |     const afterAttempt = decodeSave(paused!)!;
  24 |     expect(afterAttempt.activePlan?.plan.id).toBe(plan.id);
  25 |     expect(afterAttempt.journal.slice(run.revision).every(entry => entry.command.type === "step")).toBe(true);
  26 |     if (!running) expect(afterAttempt.revision).toBe(run.revision);
  27 |     await page.waitForTimeout(1200);
  28 |     expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(paused);
  29 |     await page.locator('[data-entity="light"]').press("Enter");
  30 |     await page.getByRole("button", { name: "Examine freely", exact: true }).click();
  31 |     const inspected = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  32 |     expect(inspected.activePlan?.plan.id).toBe(plan.id);
  33 |     expect(inspected.room.turn).toBe(afterAttempt.room.turn);
  34 |     await page.locator("#mind-active-plan").scrollIntoViewIfNeeded();
  35 |     await page.screenshot({ path: info.outputPath("approved-plan-preserved.png") });
  36 |     if (running) {
  37 |       await page.getByRole("button", { name: "Continue here", exact: true }).click();
  38 |       await expect(page.getByText("PLAN IN MOTION", { exact: true })).toHaveCount(0, { timeout: 15000 });
  39 |       const completed = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  40 |       expect(completed.activePlan).toBeNull();
  41 |       expect(completed.room.turn).toBe(run.room.turn + 10);
  42 |     } else {
  43 |       await page.getByRole("button", { name: "Stop and improvise", exact: true }).click();
  44 |       const cancelled = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  45 |       expect(cancelled.activePlan).toBeNull();
  46 |       expect(cancelled.room.turn).toBe(inspected.room.turn);
  47 |       await tryAction();
> 48 |       await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", String(cancelled.revision + 1));
     |                                                   ^ Error: expect(locator).toHaveAttribute(expected) failed
  49 |       const acted = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  50 |       expect(acted.room.turn).toBe(cancelled.room.turn + 1);
  51 |       expect(acted.journal.at(-1)?.command.type).toBe("act");
  52 |     }
  53 |   });
  54 | }
  55 | 
```