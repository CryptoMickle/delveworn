# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mind-moving-targets.spec.ts >> review and execute a route to a moving guard, including after reload
- Location: tests/e2e/mind-moving-targets.spec.ts:21:5

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator:  getByTestId('mind-game')
Expected: "2"
Received: "1"
Timeout:  10000ms

Call log:
  - Expect "toHaveAttribute" getByTestId('mind-game') with timeout 10000ms
  - waiting for getByTestId('mind-game')
    23 × locator resolved to <main lang="en" data-hp="37" data-room="1" data-revision="34" data-status="playing" data-testid="mind-game" class="mind-module__BM_rbW__root " data-campaign="first-expedition-v1">…</main>
       - unexpected value "1"

```

```yaml
- main:
  - link "DELVEWORN":
    - /url: /
  - text: THE LIVING DUNGEON ROOM 2 OF 6
  - button "How to play"
  - button "Enable sound": ♪ Sound off
  - link "All modes ↗":
    - /url: /
  - heading "The Mind Beneath." [level=1]
  - paragraph
  - text: HEALTH 37/40 ROOK’S ENERGY 18 POTIONS 3 ROOK’S TRUST 5 First expedition?
  - link "Play the tutorial →":
    - /url: /living-dungeon/tutorial
  - navigation "Your six-room expedition": 01 Milo 02 Kevin 03 Nell 04 The report 05 Rook’s choice 06 Echo
  - group: How to play
  - region "The room"
  - complementary "Your decisions"
  - text: Saved on this device No wallet needed · Your memory stays in this browser COMBAT AND EXPLORATION · ONE WORLD After the first Echo, your shared experiences may be sent to OpenAI to prepare the next room. Choose Plan first to preview actions, or enable Act now for immediate buttons and movement keys.
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | import { createRun, transition } from "../../app/living-dungeon/mind/engine";
  3  | import { compilePlan } from "../../app/living-dungeon/mind/planning";
  4  | import { FIRST_EXPEDITION } from "../../app/living-dungeon/mind/campaign";
  5  | import { envelope, restore, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
  6  | import { entity } from "../../app/living-dungeon/mind/world";
  7  | import type { Operation, Run } from "../../app/living-dungeon/mind/types";
  8  | 
  9  | function act(run: Run, operations: Operation[]) {
  10 |   run = transition(run, { type: "commit", plan: compilePlan(run, operations) });
  11 |   for (let i = 0; run.activePlan && i < 49; i++) run = transition(run, { type: "step" });
  12 |   return run;
  13 | }
  14 | function guardInMotion() {
  15 |   let run = transition(createRun(20260922, "browser-moving-target", FIRST_EXPEDITION), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  16 |   run = act(run, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "RELEASE", target: "captive" }, { verb: "MOVE", at: { x: 8, y: 7 } }]);
  17 |   run = transition(run, { type: "descend" });
  18 |   return act(run, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "DISTRACT", target: "distraction" }]);
  19 | }
  20 | 
  21 | test("review and execute a route to a moving guard, including after reload", async ({ page }, info) => {
  22 |   const run = guardInMotion();
  23 |   expect(entity(run.room, "guardian")!.distracted).toBeGreaterThan(0);
  24 |   await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
  25 |   await page.goto("/living-dungeon");
  26 |   await page.getByLabel("Inspect a character or object").selectOption("guardian");
  27 |   await page.getByRole("button", { name: /^╱ Plan attack/ }).click();
  28 |   const review = page.getByTestId("current-plan");
  29 |   await expect(review).toContainText("Attack · Brutus");
  30 |   await expect(review.getByRole("button", { name: "Execute the plan →", exact: true })).toBeEnabled();
  31 |   await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", String(run.room.turn));
  32 |   await review.screenshot({ path: info.outputPath("moving-guard-plan.png") });
  33 |   await review.getByRole("button", { name: "Execute the plan →", exact: true }).click();
  34 |   await expect(page.getByText("PLAN IN MOTION", { exact: true })).not.toBeVisible({ timeout: 30000 });
  35 |   await page.reload();
> 36 |   await expect(page.getByTestId("mind-game")).toHaveAttribute("data-room", "2");
     |                                               ^ Error: expect(locator).toHaveAttribute(expected) failed
  37 |   const result = restore(JSON.parse((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!))!;
  38 |   expect(entity(result.room, "guardian")!.hp).toBeLessThan(entity(run.room, "guardian")!.hp);
  39 |   expect(result.activePlan).toBeNull();
  40 |   expect(result.room.turn).toBeGreaterThan(run.room.turn);
  41 | });
  42 | 
```