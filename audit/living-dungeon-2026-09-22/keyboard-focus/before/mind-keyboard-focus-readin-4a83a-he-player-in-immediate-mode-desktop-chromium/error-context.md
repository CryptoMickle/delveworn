# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mind-keyboard-focus.spec.ts >> reading controls do not move the player in immediate mode
- Location: tests/e2e/mind-keyboard-focus.spec.ts:6:7

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: "{\"campaign\":\"first-expedition-v1\",\"version\":6,\"rules\":\"mind-beneath-5\",\"runId\":\"public-report-status\",\"seed\":20260922,\"revision\":21,\"journal\":[{\"revision\":0,\"command\":{\"type\":\"teach\",\"principle\":\"no-harm\",\"scope\":\"innocent-at-risk\"}},{\"revision\":1,\"command\":{\"type\":\"commit\",\"plan\":{\"id\":\"plan-8511a7c6\",\"binding\":{\"runId\":\"public-report-status\",\"revision\":1,\"digest\":\"fe1ddecf\",\"requestId\":\"local\",\"generation\":\"local\"},\"name\":\"A Possible Future\",\"boundary\":\"none\",\"steps\":[{\"verb\":\"MOVE\",\"at\":{\"x\":2,\"y\":5}},{\"verb\":\"MOVE\",\"at\":{\"x\":2,\"y\":4}},{\"verb\":\"MOVE\",\"at\":{\"x\":2,\"y\":3}},{\"verb\":\"MOVE\",\"at\":{\"x\":2,\"y\":2}},{\"verb\":\"MOVE\",\"at\":{\"x\":3,\"y\":2}},{\"verb\":\"EXTINGUISH_LIGHT\",\"target\":\"light\"},{\"verb\":\"DISTRACT\",\"target\":\"distraction\"},{\"verb\":\"MOVE\",\"at\":{\"x\":4,\"y\":2}},{\"verb\":\"MOVE\",\"at\":{\"x\":5,\"y\":2}},{\"verb\":\"MOVE\",\"at\":{\"x\":6,\"y\":2}},{\"verb\":\"MOVE\",\"at\":{\"x\":7,\"y\":2}},{\"verb\":\"RELEASE\",\"target\":\"captive\"},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":2}},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":3}},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":4}},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":5}},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":6}},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":7}}],\"intentions\":[{\"verb\":\"EXTINGUISH_LIGHT\",\"target\":\"light\"},{\"verb\":\"DISTRACT\",\"target\":\"distraction\"},{\"verb\":\"RELEASE\",\"target\":\"captive\"},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":7}}]}}},{\"revision\":2,\"command\":{\"type\":\"step\"}},{\"revision\":3,\"command\":{\"type\":\"step\"}},{\"revision\":4,\"command\":{\"type\":\"step\"}},{\"revision\":5,\"command\":{\"type\":\"step\"}},{\"revision\":6,\"command\":{\"type\":\"step\"}},{\"revision\":7,\"command\":{\"type\":\"step\"}},{\"revision\":8,\"command\":{\"type\":\"step\"}},{\"revision\":9,\"command\":{\"type\":\"step\"}},{\"revision\":10,\"command\":{\"type\":\"step\"}},{\"revision\":11,\"command\":{\"type\":\"step\"}},{\"revision\":12,\"command\":{\"type\":\"step\"}},{\"revision\":13,\"command\":{\"type\":\"step\"}},{\"revision\":14,\"command\":{\"type\":\"step\"}},{\"revision\":15,\"command\":{\"type\":\"step\"}},{\"revision\":16,\"command\":{\"type\":\"step\"}},{\"revision\":17,\"command\":{\"type\":\"step\"}},{\"revision\":18,\"command\":{\"type\":\"step\"}},{\"revision\":19,\"command\":{\"type\":\"step\"}},{\"revision\":20,\"command\":{\"type\":\"descend\"}}],\"checksum\":\"6c185ced\"}"
Received: "{\"campaign\":\"first-expedition-v1\",\"version\":6,\"rules\":\"mind-beneath-5\",\"runId\":\"public-report-status\",\"seed\":20260922,\"revision\":22,\"journal\":[{\"revision\":0,\"command\":{\"type\":\"teach\",\"principle\":\"no-harm\",\"scope\":\"innocent-at-risk\"}},{\"revision\":1,\"command\":{\"type\":\"commit\",\"plan\":{\"id\":\"plan-8511a7c6\",\"binding\":{\"runId\":\"public-report-status\",\"revision\":1,\"digest\":\"fe1ddecf\",\"requestId\":\"local\",\"generation\":\"local\"},\"name\":\"A Possible Future\",\"boundary\":\"none\",\"steps\":[{\"verb\":\"MOVE\",\"at\":{\"x\":2,\"y\":5}},{\"verb\":\"MOVE\",\"at\":{\"x\":2,\"y\":4}},{\"verb\":\"MOVE\",\"at\":{\"x\":2,\"y\":3}},{\"verb\":\"MOVE\",\"at\":{\"x\":2,\"y\":2}},{\"verb\":\"MOVE\",\"at\":{\"x\":3,\"y\":2}},{\"verb\":\"EXTINGUISH_LIGHT\",\"target\":\"light\"},{\"verb\":\"DISTRACT\",\"target\":\"distraction\"},{\"verb\":\"MOVE\",\"at\":{\"x\":4,\"y\":2}},{\"verb\":\"MOVE\",\"at\":{\"x\":5,\"y\":2}},{\"verb\":\"MOVE\",\"at\":{\"x\":6,\"y\":2}},{\"verb\":\"MOVE\",\"at\":{\"x\":7,\"y\":2}},{\"verb\":\"RELEASE\",\"target\":\"captive\"},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":2}},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":3}},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":4}},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":5}},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":6}},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":7}}],\"intentions\":[{\"verb\":\"EXTINGUISH_LIGHT\",\"target\":\"light\"},{\"verb\":\"DISTRACT\",\"target\":\"distraction\"},{\"verb\":\"RELEASE\",\"target\":\"captive\"},{\"verb\":\"MOVE\",\"at\":{\"x\":8,\"y\":7}}]}}},{\"revision\":2,\"command\":{\"type\":\"step\"}},{\"revision\":3,\"command\":{\"type\":\"step\"}},{\"revision\":4,\"command\":{\"type\":\"step\"}},{\"revision\":5,\"command\":{\"type\":\"step\"}},{\"revision\":6,\"command\":{\"type\":\"step\"}},{\"revision\":7,\"command\":{\"type\":\"step\"}},{\"revision\":8,\"command\":{\"type\":\"step\"}},{\"revision\":9,\"command\":{\"type\":\"step\"}},{\"revision\":10,\"command\":{\"type\":\"step\"}},{\"revision\":11,\"command\":{\"type\":\"step\"}},{\"revision\":12,\"command\":{\"type\":\"step\"}},{\"revision\":13,\"command\":{\"type\":\"step\"}},{\"revision\":14,\"command\":{\"type\":\"step\"}},{\"revision\":15,\"command\":{\"type\":\"step\"}},{\"revision\":16,\"command\":{\"type\":\"step\"}},{\"revision\":17,\"command\":{\"type\":\"step\"}},{\"revision\":18,\"command\":{\"type\":\"step\"}},{\"revision\":19,\"command\":{\"type\":\"step\"}},{\"revision\":20,\"command\":{\"type\":\"descend\"}},{\"revision\":21,\"command\":{\"type\":\"act\",\"operation\":{\"verb\":\"MOVE\",\"at\":{\"x\":2,\"y\":5}}}}],\"checksum\":\"ed6b89f7\"}"
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e3]:
      - link "DELVEWORN" [ref=e4] [cursor=pointer]:
        - /url: /
        - img "DELVEWORN" [ref=e5]
      - generic [ref=e6]:
        - generic [ref=e7]: THE LIVING DUNGEON
        - text: ROOM 2 OF 6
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
          - generic [ref=e26]: "20"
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
    - navigation "Your six-room expedition" [ref=e39]:
      - generic [ref=e40]:
        - generic [ref=e41]: "01"
        - generic [ref=e42]: Milo
      - generic [ref=e43]:
        - generic [ref=e44]: "02"
        - generic [ref=e45]: Kevin
      - generic [ref=e46]:
        - generic [ref=e47]: "03"
        - generic [ref=e48]: Nell
      - generic [ref=e49]:
        - generic [ref=e50]: "04"
        - generic [ref=e51]: The report
      - generic [ref=e52]:
        - generic [ref=e53]: "05"
        - generic [ref=e54]: Rook’s choice
      - generic [ref=e55]:
        - generic [ref=e56]: "06"
        - generic [ref=e57]: Echo
    - group [ref=e58]:
      - generic "How to play" [ref=e59] [cursor=pointer]
    - generic [ref=e60]:
      - region "The room" [ref=e61]:
        - generic [ref=e62]:
          - generic [ref=e63]:
            - paragraph [ref=e64]: ROOM 2 OF 6 · Kevin
            - heading "A Favour in the Furnace" [level=2] [ref=e65]
          - button "◈ Possibility Lens L" [ref=e66] [cursor=pointer]:
            - generic [ref=e67]: ◈
            - text: Possibility Lens
            - generic [ref=e68]: L
        - paragraph [ref=e69]: Free Kevin. A witness can carry your actions to the dungeon; close the conduit if you want to keep them private.
        - paragraph [ref=e70]: Kevin knows the supply passages. Help him, and he can help you later.
        - generic [ref=e72]:
          - generic [ref=e73]:
            - generic [ref=e74]: ▱ CHAMBER 2
            - generic [ref=e75]: LIGHT · TURN 1
          - generic [ref=e76]:
            - button "Closer view" [ref=e78] [cursor=pointer]
            - group "Dungeon floor. Select a figure to inspect, or the floor to plan a move." [ref=e80]:
              - button "The Report Conduit" [ref=e202] [cursor=pointer]
              - button "The Emberstone" [ref=e204] [cursor=pointer]
              - button "Quartermaster Kevin" [ref=e206] [cursor=pointer]
              - button "The Blind Alcove" [ref=e208] [cursor=pointer]
              - button "The Pressure Valve" [ref=e210] [cursor=pointer]
              - button "Brutus · Orc" [ref=e212] [cursor=pointer]
              - generic [ref=e213]:
                - button "You" [ref=e214] [cursor=pointer]
                - generic:
                  - generic:
                    - generic:
                      - img "Rook, your fairy companion"
              - button "An Unused Witness Seal" [ref=e216] [cursor=pointer]
              - button "The One-Handed Scribe" [ref=e218] [cursor=pointer]
              - button "The Stairs Below" [ref=e220] [cursor=pointer]
              - generic: YOU
              - generic: BRUTUS
              - generic:
                - generic: KEVIN
                - generic: CAPTIVE · BOUND
              - generic: EXIT
              - generic: WITNESS
          - generic [ref=e221]:
            - generic [ref=e222]: Select something in the room
            - generic [ref=e224]: Select a figure to inspect
        - status [ref=e225]:
          - generic [ref=e226]: WHAT HAPPENED
          - paragraph [ref=e227]: Moved one tile.
        - region "Report status" [ref=e228]:
          - text: WHAT REACHES THE DUNGEON
          - heading "Nothing to report yet" [level=3] [ref=e229]
          - paragraph [ref=e230]: A witness must see a meaningful action before it has a story to send. Walking alone is not a report.
          - group [ref=e231]:
            - generic "Witnesses and Echo’s evidence" [ref=e232] [cursor=pointer]
      - complementary "Your decisions" [ref=e233]:
        - generic [ref=e234]:
          - generic [ref=e235]:
            - text: Inspect a character or object
            - combobox "Inspect a character or object" [ref=e236]:
              - option "Choose something in this room" [disabled] [selected]
              - option "You"
              - option "Brutus · Orc"
              - option "Quartermaster Kevin"
              - option "The Pressure Valve"
              - option "The Emberstone"
              - option "The Report Conduit"
              - option "The Stairs Below"
              - option "The Blind Alcove"
              - option "An Unused Witness Seal"
              - option "The One-Handed Scribe"
          - generic [ref=e237]: Not hidden · Select the floor to preview movement. Tab to a figure, then Enter to inspect.
        - generic [ref=e238]:
          - generic [ref=e239]:
            - img "Rook, your fairy companion" [ref=e241]
            - generic [ref=e242]:
              - generic [ref=e243]: ROOK · YOUR FAIRY COMPANION
              - text: Learning to trust you
            - generic [ref=e244]: PRIVATE
          - blockquote [ref=e245]: “It only writes down what it sees. We need not show it everything.”
        - tablist "Knowledge" [ref=e246]:
          - tab "Possibilities" [ref=e247] [cursor=pointer]
          - tab "Rook" [active] [selected] [ref=e248] [cursor=pointer]
          - tab "Traces" [ref=e249] [cursor=pointer]
        - generic [ref=e250]:
          - paragraph [ref=e251]: WHAT ONLY YOU TWO KNOW
          - heading "What did you learn?" [level=3] [ref=e252]
          - generic [ref=e253]:
            - heading "Freedom without needless harm" [level=4] [ref=e254]
            - paragraph [ref=e255]: I look for a way that leaves both captive and guard alive.
            - generic [ref=e256]: Still uncertain · When an innocent is in danger
            - group [ref=e257]:
              - generic "Why?" [ref=e258] [cursor=pointer]
            - generic [ref=e259]:
              - text: When should this apply?
              - combobox "Correct Freedom without needless harm" [ref=e260]:
                - option "Every time"
                - option "When an innocent is in danger" [selected]
                - option "When no one else is harmed"
                - option "When an offer seems too easy"
            - group [ref=e261]:
              - generic "What are you unsure of?" [ref=e262] [cursor=pointer]
          - button "Teach another principle ＋" [ref=e263] [cursor=pointer]
          - heading "Personal maneuvers" [level=3] [ref=e264]
          - paragraph [ref=e265]: An opening you create and make work can become something you carry forward.
        - generic [ref=e266]:
          - group [ref=e268]:
            - generic "Our rescue in chamber 1" [ref=e269] [cursor=pointer]
          - region "What Rook makes of your choices" [ref=e270]:
            - text: YOU AND ROOK
            - heading "What did our last rescue mean?" [level=3] [ref=e271]
            - paragraph [ref=e272]: Ask Rook how she interpreted our last rescue. You can confirm or correct the lesson before using it again.
            - group [ref=e273]:
              - generic "Rules you have confirmed" [ref=e274] [cursor=pointer]
            - button "Ask Rook what she learned" [ref=e275] [cursor=pointer]
            - generic [ref=e276]: Asking sends this expedition’s actions and private lessons to OpenAI. Only the rule you confirm is saved; Rook’s proposed interpretation is not a fact about you.
        - generic [ref=e277]:
          - generic [ref=e278]:
            - generic [ref=e279]: ROOK LEARNED
            - paragraph [ref=e281]: Freedom without needless harm
            - generic [ref=e282]: Private between you
          - generic [ref=e283]:
            - generic [ref=e284]: THE DUNGEON SUSPECTS
            - paragraph [ref=e286]: No story has reached it yet.
            - generic [ref=e287]: Only what reaches it
        - generic "Action controls" [ref=e288]:
          - text: Act now · quick actions and movement keys take a turn immediately
          - paragraph [ref=e289]: Map actions and floor movement always preview a plan. Examining is free and pauses your plan.
          - button "Switch to planning" [pressed] [ref=e290] [cursor=pointer]
        - generic "Direct actions" [ref=e291]:
          - button "╱ Attack 1 turn" [ref=e292] [cursor=pointer]:
            - generic [ref=e293]: ╱
            - text: Attack
            - generic [ref=e295]: 1 turn
          - button "ϟ Storm 4 energy" [ref=e296] [cursor=pointer]:
            - generic [ref=e297]: ϟ
            - text: Storm
            - generic [ref=e299]: 4 energy
          - button "♧ Potion Health full" [disabled] [ref=e300]:
            - generic [ref=e301]: ♧
            - text: Potion
            - generic [ref=e303]: Health full
          - button "◇ Protect 2 energy" [ref=e304] [cursor=pointer]:
            - generic [ref=e305]: ◇
            - text: Protect
            - generic [ref=e307]: 2 energy
          - button "◐ Hide 1 turn" [ref=e308] [cursor=pointer]:
            - generic [ref=e309]: ◐
            - text: Hide
            - generic [ref=e311]: 1 turn
          - button "◎ Examine Free action" [ref=e312] [cursor=pointer]:
            - generic [ref=e313]: ◎
            - text: Examine
            - generic [ref=e315]: Free action
    - generic [ref=e316]:
      - generic [ref=e317]: Saved on this device
      - generic [ref=e319]: No wallet needed · Your memory stays in this browser
      - generic [ref=e320]: Every witness sees only part of you.
      - generic [ref=e321]: After the first Echo, your shared experiences may be sent to OpenAI to prepare the next room. Choose Plan first to preview actions, or enable Act now for immediate buttons and movement keys.
  - button "Open Next.js Dev Tools" [ref=e327] [cursor=pointer]
  - alert [ref=e331]
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | import { envelope, SAVE_KEY, decodeSave } from "../../app/living-dungeon/mind/storage";
  3  | import { reportJourney } from "../fixtures/mind-report-journey";
  4  | 
  5  | for (const immediate of [true, false]) {
  6  |   test(`reading controls do not move the player in ${immediate ? "immediate" : "preview"} mode`, async ({ page }, info) => {
  7  |     const run = reportJourney().empty;
  8  |     await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
  9  |     await page.goto("/living-dungeon");
  10 |     if (immediate) await page.getByRole("button", { name: "Enable immediate actions", exact: true }).click();
  11 |     const saved = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
  12 |     const unchanged = async () => {
> 13 |       expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
     |                                                                               ^ Error: expect(received).toBe(expected) // Object.is equality
  14 |       await expect(page.locator("#mind-current-plan")).toHaveCount(0);
  15 |     };
  16 |     for (const tab of ["Rook", "Traces"] as const) {
  17 |       const target = page.getByRole("tab", { name: tab, exact: true });
  18 |       await target.click();
  19 |       await target.press("ArrowUp");
  20 |       await target.press("w");
  21 |       await unchanged();
  22 |     }
  23 |     const report = page.getByText("Witnesses and Echo’s evidence", { exact: true });
  24 |     await report.click();
  25 |     await report.press("ArrowUp");
  26 |     await report.press("w");
  27 |     await unchanged();
  28 |     const figure = page.locator('[data-entity="guardian"]');
  29 |     await figure.press("Enter");
  30 |     await expect(page.getByTestId("board-inspection")).toBeVisible();
  31 |     await figure.press("ArrowUp");
  32 |     await unchanged();
  33 |     const input = page.getByRole("combobox", { name: "Inspect a character or object" });
  34 |     await input.focus();
  35 |     await input.press("w");
  36 |     await unchanged();
  37 |     await input.evaluate(element => (element as HTMLElement).blur());
  38 |     await page.keyboard.press("ArrowUp");
  39 |     await unchanged();
  40 |     const floor = page.getByRole("group", { name: /^Dungeon floor/ });
  41 |     await floor.press("w");
  42 |     if (immediate) {
  43 |       await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", String(run.revision + 1));
  44 |       const after = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  45 |       expect(after.room.turn).toBe(run.room.turn + 1);
  46 |       expect(after.journal.at(-1)?.command.type).toBe("act");
  47 |     } else {
  48 |       await expect(page.locator("#mind-current-plan")).toBeVisible();
  49 |       expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
  50 |       await page.locator("#mind-current-plan").press("ArrowUp");
  51 |       expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
  52 |     }
  53 |     await page.getByTestId("board-inspection").scrollIntoViewIfNeeded();
  54 |     await page.screenshot({ path: info.outputPath("keyboard-inspection.png") });
  55 |   });
  56 | }
  57 | 
```