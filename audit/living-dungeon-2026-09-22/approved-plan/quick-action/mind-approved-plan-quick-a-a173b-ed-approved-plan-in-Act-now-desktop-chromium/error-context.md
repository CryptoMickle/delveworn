# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mind-approved-plan.spec.ts >> quick action preserves a paused approved plan in Act now
- Location: tests/e2e/mind-approved-plan.spec.ts:8:7

# Error details

```
Error: expect(received).toBeNull()

Received: {"cursor": 0, "facts": [], "interrupted": null, "plan": {"binding": {"digest": "5e0ddbeb", "generation": "local", "requestId": "local", "revision": 5, "runId": "approved-plan"}, "boundary": "none", "id": "plan-fd193596", "intentions": [{"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}], "name": "A Possible Future", "steps": [{"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}, {"verb": "WAIT"}]}, "startedAt": 3}
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e3]:
      - link "DELVEWORN" [ref=e4] [cursor=pointer]:
        - /url: /
        - img "DELVEWORN" [ref=e5]
      - generic [ref=e6]:
        - generic [ref=e7]: THE LIVING DUNGEON
        - text: CHAPTER I
      - generic [ref=e9]:
        - button "How to play" [ref=e10] [cursor=pointer]
        - button "Enable sound" [ref=e11] [cursor=pointer]: ♪ Sound off
        - link "All modes ↗" [ref=e12] [cursor=pointer]:
          - /url: /
    - generic [ref=e13]:
      - generic [ref=e14]:
        - heading "The Mind Beneath." [level=1] [ref=e15]
        - paragraph [ref=e16]:
          - text: Teach Rook who you are.
          - emphasis [ref=e17]: Convince the dungeon you are someone else.
      - generic "Your resources" [ref=e18]:
        - generic [ref=e19]:
          - generic [ref=e20]: HEALTH
          - generic [ref=e21]: 40/40
        - generic [ref=e24]:
          - generic [ref=e25]: ROOK’S ENERGY
          - generic [ref=e26]: "16"
        - generic [ref=e29]:
          - generic [ref=e30]: POTIONS
          - generic [ref=e31]: "3"
        - generic [ref=e32]:
          - generic [ref=e33]: ROOK’S TRUST
          - generic [ref=e34]: "5"
    - generic [ref=e35]:
      - generic [ref=e36]: First expedition?
      - link "Play the tutorial →" [ref=e38] [cursor=pointer]:
        - /url: /living-dungeon/tutorial
    - navigation "The expedition's six acts" [ref=e39]:
      - generic [ref=e40]:
        - generic [ref=e41]: "01"
        - generic [ref=e42]: Obedience
      - generic [ref=e43]:
        - generic [ref=e44]: "02"
        - generic [ref=e45]: The First Misunderstanding
      - generic [ref=e46]:
        - generic [ref=e47]: "03"
        - generic [ref=e48]: Someone Was Watching
      - generic [ref=e49]:
        - generic [ref=e50]: "04"
        - generic [ref=e51]: A Useful Misconception
      - generic [ref=e52]:
        - generic [ref=e53]: "05"
        - generic [ref=e54]: Rook Chooses
      - generic [ref=e55]:
        - generic [ref=e56]: "06"
        - generic [ref=e57]: The Echo
    - generic [ref=e58]:
      - generic [ref=e59]:
        - generic [ref=e60]: A shorter expedition is ready
        - text: Six rooms to Echo. Your current journey stays here.
      - link "Play the six-room expedition →" [ref=e61] [cursor=pointer]:
        - /url: /living-dungeon/expedition
    - group [ref=e62]:
      - generic "How to play" [ref=e63] [cursor=pointer]
    - generic [ref=e64]:
      - region "The room" [ref=e65]:
        - generic [ref=e66]:
          - generic [ref=e67]:
            - paragraph [ref=e68]: ACT 1 · Obedience
            - heading "A Voice in the Stone" [level=2] [ref=e69]
          - button "◈ Possibility Lens L" [ref=e70] [cursor=pointer]:
            - generic [ref=e71]: ◈
            - text: Possibility Lens
            - generic [ref=e72]: L
        - paragraph [ref=e73]: Free the captive. Decide who gets to tell the story.
        - paragraph [ref=e74]: “I know these tunnels. You decide how we get through them together.”
        - generic [ref=e76]:
          - generic [ref=e77]:
            - generic [ref=e78]: ▱ CHAMBER 1
            - generic [ref=e79]: LIGHT · TURN 3
          - generic [ref=e80]:
            - button "Closer view" [ref=e82] [cursor=pointer]
            - group "Dungeon floor. When focused, use WASD or arrow keys to move. Tab to a figure and press Enter to inspect." [ref=e84]:
              - button "The Report Conduit" [ref=e206] [cursor=pointer]
              - button "The Watch Lantern" [pressed] [ref=e208] [cursor=pointer]
              - button "Milo Wrongturn · Cartographer" [ref=e210] [cursor=pointer]
              - button "The Blind Alcove" [ref=e212] [cursor=pointer]
              - generic [ref=e213]:
                - button "You" [ref=e214] [cursor=pointer]
                - generic:
                  - generic:
                    - generic:
                      - img "Rook, your fairy companion"
              - button "The Tithe Bell" [ref=e216] [cursor=pointer]
              - button "Gary · Goblin" [ref=e218] [cursor=pointer]
              - button "An Unused Witness Seal" [ref=e220] [cursor=pointer]
              - button "The Stairs Below" [ref=e222] [cursor=pointer]
              - generic: YOU
              - generic: GARY
              - generic:
                - generic: MILO
                - generic: CAPTIVE · BOUND
              - generic: LIGHT
              - generic: EXIT
          - generic [ref=e223]:
            - generic [ref=e224]: The Watch Lantern
            - generic [ref=e226]: Select a figure to inspect
        - status [ref=e227]:
          - generic [ref=e228]: WHAT HAPPENED
          - paragraph [ref=e229]: The completed steps remain. The rest of the plan is set aside.
      - complementary "Your decisions" [ref=e230]:
        - generic [ref=e231]:
          - generic [ref=e232]:
            - text: Inspect a character or object
            - combobox "Inspect a character or object" [ref=e233]:
              - option "Choose something in this room" [disabled]
              - option "You"
              - option "Gary · Goblin"
              - option "Milo Wrongturn · Cartographer"
              - option "The Tithe Bell"
              - option "The Watch Lantern" [selected]
              - option "The Report Conduit"
              - option "The Stairs Below"
              - option "The Blind Alcove"
              - option "An Unused Witness Seal"
          - region "Selected character or object" [ref=e234]:
            - generic [ref=e237]:
              - paragraph [ref=e238]: YOU SELECTED
              - heading "The Watch Lantern" [level=3] [ref=e239]
            - paragraph [ref=e240]: Light makes you easier to see. Extinguish it to reduce witness sight to two tiles.
            - generic [ref=e241]:
              - 'button "Plan: Extinguish the light" [ref=e242] [cursor=pointer]'
              - button "Examine freely" [ref=e243] [cursor=pointer]
          - generic [ref=e244]: Not hidden · Select the floor to preview movement. Focus the floor for WASD / arrow keys. Tab to a figure, then Enter to inspect.
        - generic [ref=e245]:
          - generic [ref=e246]:
            - img "Rook, your fairy companion" [ref=e248]
            - generic [ref=e249]:
              - generic [ref=e250]: ROOK · YOUR FAIRY COMPANION
              - text: A wary new companion
            - generic [ref=e251]: PRIVATE
          - blockquote [ref=e252]: “When someone is in danger, I go to them. Even if you have to wait.”
        - tablist "Knowledge" [ref=e253]:
          - tab "Possibilities" [selected] [ref=e254] [cursor=pointer]
          - tab "Rook" [ref=e255] [cursor=pointer]
          - tab "Traces" [ref=e256] [cursor=pointer]
        - generic [ref=e257]:
          - region "Choose your first action" [ref=e258]:
            - text: YOUR APPROACH
            - heading "How do we get Milo Wrongturn out?" [level=3] [ref=e259]
            - paragraph [ref=e260]: Choose an opening. Add more actions before you approve it.
            - paragraph [ref=e261]: Gary will chase you when you are visible and strike when close. Darkness and distractions change what the guard can see.
            - generic [ref=e262]:
              - button "Start with the light Shorten sightlines. Uses time, no energy." [ref=e263] [cursor=pointer]:
                - generic [ref=e264]: Start with the light
                - generic [ref=e265]: Shorten sightlines. Uses time, no energy.
              - button "Start with a distraction Draw the guard away for 6 turns. Costs 2 energy." [ref=e266] [cursor=pointer]:
                - generic [ref=e267]: Start with a distraction
                - generic [ref=e268]: Draw the guard away for 6 turns. Costs 2 energy.
              - button "Go straight to Milo Wrongturn Save energy. Check the danger along your route." [ref=e269] [cursor=pointer]:
                - generic [ref=e270]: Go straight to Milo Wrongturn
                - generic [ref=e271]: Save energy. Check the danger along your route.
            - button "Study the guard first" [ref=e272] [cursor=pointer]
          - group [ref=e273]:
            - generic "Need an example? Compare complete plans" [ref=e274] [cursor=pointer]
          - group [ref=e275]:
            - generic "Make your own plan with Rook" [ref=e276] [cursor=pointer]
            - generic [ref=e277]: What are you trying to do?
            - textbox "What are you trying to do?" [ref=e278]:
              - /placeholder: Free the captive without the scribe seeing how.
            - paragraph [ref=e279]: Your text is sent to OpenAI when you request a possible future. It is not stored in analytics.
            - button "Show a possible future ↗" [disabled] [ref=e280]
        - generic [ref=e281]:
          - generic [ref=e282]:
            - generic [ref=e283]: ROOK LEARNED
            - paragraph [ref=e285]: Protect the innocent before me
            - generic [ref=e286]: Private between you
          - generic [ref=e287]:
            - generic [ref=e288]: THE DUNGEON SUSPECTS
            - paragraph [ref=e290]: No story has reached it yet.
            - generic [ref=e291]: Only what reaches it
        - generic "Action controls" [ref=e292]:
          - text: Act now · quick actions and movement keys take a turn immediately
          - paragraph [ref=e293]: Map actions and floor movement always preview a plan. Examining is free and pauses your plan.
          - button "Switch to planning" [pressed] [ref=e294] [cursor=pointer]
        - generic "Direct actions" [ref=e295]:
          - button "╱ Attack 1 turn" [ref=e296] [cursor=pointer]:
            - generic [ref=e297]: ╱
            - text: Attack
            - generic [ref=e299]: 1 turn
          - button "ϟ Storm 4 energy" [ref=e300] [cursor=pointer]:
            - generic [ref=e301]: ϟ
            - text: Storm
            - generic [ref=e303]: 4 energy
          - button "♧ Potion Health full" [disabled] [ref=e304]:
            - generic [ref=e305]: ♧
            - text: Potion
            - generic [ref=e307]: Health full
          - button "◇ Protect 2 energy" [ref=e308] [cursor=pointer]:
            - generic [ref=e309]: ◇
            - text: Protect
            - generic [ref=e311]: 2 energy
          - button "◐ Hide 1 turn" [ref=e312] [cursor=pointer]:
            - generic [ref=e313]: ◐
            - text: Hide
            - generic [ref=e315]: 1 turn
          - button "◎ Examine Free action" [ref=e316] [cursor=pointer]:
            - generic [ref=e317]: ◎
            - text: Examine
            - generic [ref=e319]: Free action
    - generic [ref=e320]:
      - generic [ref=e321]: Saved on this device
      - generic [ref=e323]: No wallet needed · Your memory stays in this browser
      - generic [ref=e324]: Every witness sees only part of you.
      - generic [ref=e325]: After the first Echo, your shared experiences may be sent to OpenAI to prepare the next room. Choose Plan first to preview actions, or enable Act now for immediate buttons and movement keys.
  - button "Open Next.js Dev Tools" [ref=e331] [cursor=pointer]
  - alert [ref=e335]
```

# Test source

```ts
  1  | import { execute } from "../../scripts/evaluate-rook-plans";
  2  | import { test, expect } from "@playwright/test";
  3  | import { createRun, transition } from "../../app/living-dungeon/mind/engine";
  4  | import { compilePlan } from "../../app/living-dungeon/mind/planning";
  5  | import { envelope, decodeSave, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
  6  | 
  7  | for (const input of ["keyboard", "quick action"] as const) for (const running of [false, true]) {
  8  |   test(`${input} preserves a ${running ? "running" : "paused"} approved plan in Act now`, async ({ page }, info) => {
  9  |     let run = transition(createRun(42, "approved-plan"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  10 |     if (input === "quick action") run = execute(run, compilePlan(run, [{ verb: "MOVE", at: { x: 2, y: 3 } }]));
  11 |     const plan = compilePlan(run, Array.from({ length: 10 }, () => ({ verb: "WAIT" as const })));
  12 |     run = transition(run, { type: "commit", plan });
  13 |     await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
  14 |     await page.goto("/living-dungeon");
  15 |     await page.getByRole("button", { name: "Enable immediate actions", exact: true }).click();
  16 |     if (running) await page.getByRole("button", { name: "Continue here", exact: true }).click();
  17 |     const tryAction = async () => {
  18 |       if (input === "keyboard") await page.getByRole("group", { name: /^Dungeon floor/ }).press("w");
  19 |       else await page.getByRole("button", { name: /Hide 1 turn/ }).click();
  20 |     };
  21 |     await tryAction();
  22 |     await expect(page.getByText("PLAN PAUSED", { exact: true })).toBeVisible();
  23 |     await expect(page.getByRole("status").filter({ hasText: "Stop and improvise" })).toBeVisible();
  24 |     const paused = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
  25 |     const afterAttempt = decodeSave(paused!)!;
  26 |     expect(afterAttempt.activePlan?.plan.id).toBe(plan.id);
  27 |     expect(afterAttempt.journal.slice(run.revision).every(entry => entry.command.type === "step")).toBe(true);
  28 |     if (!running) expect(afterAttempt.revision).toBe(run.revision);
  29 |     await page.waitForTimeout(1200);
  30 |     expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(paused);
  31 |     await page.locator('[data-entity="light"]').press("Enter");
  32 |     await page.getByRole("button", { name: "Examine freely", exact: true }).click();
  33 |     const inspected = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  34 |     expect(inspected.activePlan?.plan.id).toBe(plan.id);
  35 |     expect(inspected.room.turn).toBe(afterAttempt.room.turn);
  36 |     await page.locator("#mind-active-plan").scrollIntoViewIfNeeded();
  37 |     await page.screenshot({ path: info.outputPath("approved-plan-preserved.png") });
  38 |     if (running) {
  39 |       await page.getByRole("button", { name: "Continue here", exact: true }).click();
  40 |       await expect(page.getByText("PLAN IN MOTION", { exact: true })).toHaveCount(0, { timeout: 15000 });
  41 |       const completed = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  42 |       expect(completed.activePlan).toBeNull();
  43 |       expect(completed.room.turn).toBe(run.room.turn + 10);
  44 |     } else {
  45 |       await page.getByRole("button", { name: "Stop and improvise", exact: true }).click();
  46 |       const cancelled = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
> 47 |       expect(cancelled.activePlan).toBeNull();
     |                                    ^ Error: expect(received).toBeNull()
  48 |       expect(cancelled.room.turn).toBe(inspected.room.turn);
  49 |       await tryAction();
  50 |       await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", String(cancelled.revision + 1));
  51 |       const acted = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  52 |       expect(acted.room.turn).toBe(cancelled.room.turn + 1);
  53 |       expect(acted.journal.at(-1)?.command.type).toBe("act");
  54 |     }
  55 |   });
  56 | }
  57 | 
```