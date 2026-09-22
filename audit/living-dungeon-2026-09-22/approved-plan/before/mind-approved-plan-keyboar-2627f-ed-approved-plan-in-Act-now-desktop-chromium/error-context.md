# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mind-approved-plan.spec.ts >> keyboard preserves a paused approved plan in Act now
- Location: tests/e2e/mind-approved-plan.spec.ts:7:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('status').filter({ hasText: 'Stop and improvise' })
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('status').filter({ hasText: 'Stop and improvise' }) with timeout 10000ms
  - waiting for getByRole('status').filter({ hasText: 'Stop and improvise' })

```

```yaml
- main:
  - link "DELVEWORN":
    - /url: /
    - img "DELVEWORN"
  - text: THE LIVING DUNGEON CHAPTER I
  - button "How to play"
  - button "Enable sound": ♪ Sound off
  - link "All modes ↗":
    - /url: /
  - heading "The Mind Beneath." [level=1]
  - paragraph:
    - text: Teach Rook who you are.
    - emphasis: Convince the dungeon you are someone else.
  - text: HEALTH 40/40 ROOK’S ENERGY 16 POTIONS 3 ROOK’S TRUST 5 First expedition?
  - link "Play the tutorial →":
    - /url: /living-dungeon/tutorial
  - navigation "The expedition's six acts": 01 Obedience 02 The First Misunderstanding 03 Someone Was Watching 04 A Useful Misconception 05 Rook Chooses 06 The Echo
  - text: A shorter expedition is ready Six rooms to Echo. Your current journey stays here.
  - link "Play the six-room expedition →":
    - /url: /living-dungeon/expedition
  - group: How to play
  - region "The room":
    - paragraph: ACT 1 · Obedience
    - heading "A Voice in the Stone" [level=2]
    - button "◈ Possibility Lens L"
    - paragraph: Free the captive. Decide who gets to tell the story.
    - paragraph: “I know these tunnels. You decide how we get through them together.”
    - text: ▱ CHAMBER 1 LIGHT · TURN 1
    - button "Closer view"
    - group "Dungeon floor. When focused, use WASD or arrow keys to move. Tab to a figure and press Enter to inspect.":
      - button "The Report Conduit"
      - img
      - button "The Watch Lantern"
      - img
      - button "Milo Wrongturn · Cartographer"
      - img
      - img:
        - img
      - button "The Blind Alcove"
      - img
      - img:
        - img
      - button "The Tithe Bell"
      - img
      - button "Gary · Goblin"
      - img
      - img:
        - img
      - button "You"
      - img
      - img "Rook, your fairy companion"
      - button "An Unused Witness Seal"
      - img
      - button "The Stairs Below"
      - img
      - text: YOU GARY MILO CAPTIVE · BOUND EXIT
    - text: Select something in the room Select a figure to inspect
    - status:
      - text: WHAT HAPPENED
      - paragraph: Moved one tile.
  - complementary "Your decisions":
    - text: Inspect a character or object
    - combobox "Inspect a character or object":
      - option "Choose something in this room" [disabled] [selected]
      - option "You"
      - option "Gary · Goblin"
      - option "Milo Wrongturn · Cartographer"
      - option "The Tithe Bell"
      - option "The Watch Lantern"
      - option "The Report Conduit"
      - option "The Stairs Below"
      - option "The Blind Alcove"
      - option "An Unused Witness Seal"
    - text: Not hidden · Select the floor to preview movement. Focus the floor for WASD / arrow keys. Tab to a figure, then Enter to inspect.
    - img "Rook, your fairy companion"
    - text: ROOK · YOUR FAIRY COMPANION A wary new companion PRIVATE
    - blockquote: “When someone is in danger, I go to them. Even if you have to wait.”
    - tablist "Knowledge":
      - tab "Possibilities" [selected]
      - tab "Rook"
      - tab "Traces"
    - region "Choose your first action":
      - text: YOUR APPROACH
      - heading "How do we get Milo Wrongturn out?" [level=3]
      - paragraph: Choose an opening. Add more actions before you approve it.
      - paragraph: Gary will chase you when you are visible and strike when close. Darkness and distractions change what the guard can see.
      - button "Start with the light Shorten sightlines. Uses time, no energy."
      - button "Start with a distraction Draw the guard away for 6 turns. Costs 2 energy."
      - button "Go straight to Milo Wrongturn Save energy. Check the danger along your route."
      - button "Study the guard first"
    - group: Need an example? Compare complete plans
    - group:
      - text: Make your own plan with Rook What are you trying to do?
      - textbox "What are you trying to do?":
        - /placeholder: Free the captive without the scribe seeing how.
      - paragraph: Your text is sent to OpenAI when you request a possible future. It is not stored in analytics.
      - button "Show a possible future ↗" [disabled]
    - text: ROOK LEARNED
    - paragraph: Protect the innocent before me
    - text: Private between you THE DUNGEON SUSPECTS
    - paragraph: No story has reached it yet.
    - text: Only what reaches it Act now · quick actions and movement keys take a turn immediately
    - paragraph: Map actions and floor movement always preview a plan. Examining is free and pauses your plan.
    - button "Switch to planning" [pressed]
    - button "╱ Attack 1 turn"
    - button "ϟ Storm 4 energy"
    - button "♧ Potion Health full" [disabled]
    - button "◇ Protect 2 energy"
    - button "◐ Hide 1 turn"
    - button "◎ Examine Free action"
  - text: Saved on this device No wallet needed · Your memory stays in this browser Every witness sees only part of you. After the first Echo, your shared experiences may be sent to OpenAI to prepare the next room. Choose Plan first to preview actions, or enable Act now for immediate buttons and movement keys.
- alert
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
> 21 |     await expect(page.getByRole("status").filter({ hasText: "Stop and improvise" })).toBeVisible();
     |                                                                                      ^ Error: expect(locator).toBeVisible() failed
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
  48 |       await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", String(cancelled.revision + 1));
  49 |       const acted = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  50 |       expect(acted.room.turn).toBe(cancelled.room.turn + 1);
  51 |       expect(acted.journal.at(-1)?.command.type).toBe("act");
  52 |     }
  53 |   });
  54 | }
  55 | 
```