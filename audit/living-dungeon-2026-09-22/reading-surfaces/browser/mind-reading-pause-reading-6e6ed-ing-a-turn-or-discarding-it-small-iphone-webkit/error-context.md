# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mind-reading-pause.spec.ts >> reading keyboard pauses an approved plan without spending a turn or discarding it
- Location: tests/e2e/mind-reading-pause.spec.ts:9:7

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: "{\"version\":6,\"rules\":\"mind-beneath-5\",\"runId\":\"reading-keyboard\",\"seed\":42,\"revision\":2,\"journal\":[{\"revision\":0,\"command\":{\"type\":\"teach\",\"principle\":\"protect\",\"scope\":\"innocent-at-risk\"}},{\"revision\":1,\"command\":{\"type\":\"commit\",\"plan\":{\"id\":\"plan-7ce4c7f2\",\"binding\":{\"runId\":\"reading-keyboard\",\"revision\":1,\"digest\":\"c8b53242\",\"requestId\":\"local\",\"generation\":\"local\"},\"name\":\"A Possible Future\",\"boundary\":\"none\",\"steps\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}],\"intentions\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}]}}}],\"checksum\":\"bc99e224\"}"
Received: "{\"version\":6,\"rules\":\"mind-beneath-5\",\"runId\":\"reading-keyboard\",\"seed\":42,\"revision\":4,\"journal\":[{\"revision\":0,\"command\":{\"type\":\"teach\",\"principle\":\"protect\",\"scope\":\"innocent-at-risk\"}},{\"revision\":1,\"command\":{\"type\":\"commit\",\"plan\":{\"id\":\"plan-7ce4c7f2\",\"binding\":{\"runId\":\"reading-keyboard\",\"revision\":1,\"digest\":\"c8b53242\",\"requestId\":\"local\",\"generation\":\"local\"},\"name\":\"A Possible Future\",\"boundary\":\"none\",\"steps\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}],\"intentions\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}]}}},{\"revision\":2,\"command\":{\"type\":\"step\"}},{\"revision\":3,\"command\":{\"type\":\"step\"}}],\"checksum\":\"0a5210df\"}"
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e3]:
      - link "DELVEWORN" [ref=e4]:
        - /url: /
        - img "DELVEWORN" [ref=e5]
      - generic [ref=e6]:
        - button "How to play" [ref=e7] [cursor=pointer]
        - button "Enable sound" [ref=e8] [cursor=pointer]: ♪ Sound off
        - link "All modes ↗" [ref=e9]:
          - /url: /
    - generic [ref=e10]:
      - generic [ref=e11]:
        - heading "The Mind Beneath." [level=1] [ref=e12]
        - paragraph [ref=e13]:
          - text: Teach Rook who you are.
          - emphasis [ref=e14]: Convince the dungeon you are someone else.
      - generic "Your resources" [ref=e15]:
        - generic [ref=e16]:
          - generic [ref=e17]: HEALTH
          - generic [ref=e18]: 40/40
        - generic [ref=e21]:
          - generic [ref=e22]: ROOK’S ENERGY
          - generic [ref=e23]: "16"
        - generic [ref=e26]:
          - generic [ref=e27]: POTIONS
          - generic [ref=e28]: "3"
        - generic [ref=e29]:
          - generic [ref=e30]: ROOK’S TRUST
          - generic [ref=e31]: "5"
    - generic [ref=e32]:
      - generic [ref=e33]: First expedition?
      - link "Play the tutorial →" [ref=e35]:
        - /url: /living-dungeon/tutorial
    - navigation "The expedition's six acts" [ref=e36]:
      - generic [ref=e37]:
        - generic [ref=e38]: "01"
        - generic [ref=e39]: Obedience
      - generic [ref=e40]: "02"
      - generic [ref=e42]: "03"
      - generic [ref=e44]: "04"
      - generic [ref=e46]: "05"
      - generic [ref=e48]: "06"
    - generic [ref=e50]:
      - generic [ref=e51]:
        - generic [ref=e52]: A shorter expedition is ready
        - text: Six rooms to Echo. Your current journey stays here.
      - link "Play the six-room expedition →" [ref=e53]:
        - /url: /living-dungeon/expedition
    - group [ref=e54]:
      - generic "How to play" [ref=e55] [cursor=pointer]
    - generic [ref=e56]:
      - region "The room" [ref=e57]:
        - generic [ref=e58]:
          - generic [ref=e59]:
            - paragraph [ref=e60]: ACT 1 · Obedience
            - heading "A Voice in the Stone" [level=2] [ref=e61]
          - button "◈ Possibility Lens" [ref=e62] [cursor=pointer]:
            - generic [ref=e63]: ◈
            - text: Possibility Lens
        - paragraph [ref=e64]: Free the captive. Decide who gets to tell the story.
        - paragraph [ref=e65]: “I know these tunnels. You decide how we get through them together.”
        - generic [ref=e67]:
          - generic [ref=e68]:
            - generic [ref=e69]: ▱ CHAMBER 1
            - generic [ref=e70]: LIGHT · TURN 2
          - generic [ref=e71]:
            - button "Closer view" [ref=e73] [cursor=pointer]
            - group "Dungeon floor. Select a figure to inspect, or the floor to plan a move." [ref=e75]:
              - button "The Report Conduit" [ref=e197] [cursor=pointer]
              - button "The Watch Lantern" [ref=e199] [cursor=pointer]
              - button "Milo Wrongturn · Cartographer" [ref=e201] [cursor=pointer]
              - button "The Blind Alcove" [ref=e203] [cursor=pointer]
              - button "The Tithe Bell" [ref=e205] [cursor=pointer]
              - button "Gary · Goblin" [ref=e207] [cursor=pointer]
              - generic [ref=e208]:
                - button "You" [ref=e209] [cursor=pointer]
                - generic:
                  - generic:
                    - generic:
                      - img "Rook, your fairy companion"
              - button "An Unused Witness Seal" [ref=e211] [cursor=pointer]
              - button "The Stairs Below" [ref=e213] [cursor=pointer]
              - generic: YOU
              - generic: GARY
              - generic:
                - generic: MILO
                - generic: CAPTIVE · BOUND
              - generic: EXIT
              - generic: "1"
              - generic: "2"
              - generic: "3"
              - generic: "4"
              - generic: "5"
              - generic: "6"
              - generic: "7"
              - generic: "8"
            - paragraph [ref=e214]: "Dashed line: the remaining route. You can pause or stop the plan."
          - generic [ref=e215]:
            - generic [ref=e216]: Select something in the room
            - generic [ref=e218]: Select a figure to inspect
        - status [ref=e219]:
          - generic [ref=e220]: WHAT HAPPENED
          - paragraph [ref=e221]: Let a moment pass.
      - complementary "Your decisions" [ref=e222]:
        - generic [ref=e223]:
          - generic [ref=e224]:
            - text: Inspect a character or object
            - combobox "Inspect a character or object" [ref=e225]:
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
          - generic [ref=e226]: Not hidden · Select the floor to preview movement.
        - region "Next step" [ref=e227]:
          - paragraph [ref=e228]: YOUR FIRST RESCUE · 3 OF 5
          - heading "Your actions are happening in the room" [level=3] [ref=e229]
          - paragraph [ref=e230]: Watch your character on the floor. You can pause beside the board. Each step also gives enemies a turn.
        - generic [ref=e231]:
          - generic [ref=e232]:
            - img "Rook, your fairy companion" [ref=e234]
            - generic [ref=e235]:
              - generic [ref=e236]: ROOK · YOUR FAIRY COMPANION
              - text: A wary new companion
            - generic [ref=e237]: PRIVATE
          - blockquote [ref=e238]: “When someone is in danger, I go to them. Even if you have to wait.”
        - tablist "Knowledge" [ref=e239]:
          - tab "Possibilities" [selected] [ref=e240] [cursor=pointer]
          - tab "Rook" [ref=e241] [cursor=pointer]
          - tab "Traces" [ref=e242] [cursor=pointer]
        - generic [active] [ref=e244]:
          - paragraph [ref=e245]: PLAN IN MOTION
          - heading "A Possible Future" [level=3] [ref=e246]
          - paragraph [ref=e247]: Step 3 of 10
          - generic [ref=e248]:
            - button "Next step →" [ref=e249] [cursor=pointer]
            - button "Pause here" [ref=e250] [cursor=pointer]
          - button "Stop and improvise" [ref=e251] [cursor=pointer]
        - generic [ref=e252]:
          - generic [ref=e253]:
            - generic [ref=e254]: ROOK LEARNED
            - paragraph [ref=e256]: Protect the innocent before me
            - generic [ref=e257]: Private between you
          - generic [ref=e258]:
            - generic [ref=e259]: THE DUNGEON SUSPECTS
            - paragraph [ref=e261]: No story has reached it yet.
            - generic [ref=e262]: Only what reaches it
        - generic "Action controls" [ref=e263]:
          - text: Plan first · check and approve before anything happens
          - paragraph [ref=e264]: Map actions and floor movement always preview a plan. Examining is free and pauses your plan.
          - button "Enable immediate actions" [ref=e265] [cursor=pointer]
        - generic "Direct actions" [ref=e266]:
          - button "╱ Plan attack 1 turn" [ref=e267] [cursor=pointer]:
            - generic [ref=e268]: ╱
            - text: Plan attack
            - generic [ref=e270]: 1 turn
          - button "ϟ Plan storm 4 energy" [ref=e271] [cursor=pointer]:
            - generic [ref=e272]: ϟ
            - text: Plan storm
            - generic [ref=e274]: 4 energy
          - button "♧ Plan potion Health full" [disabled] [ref=e275]:
            - generic [ref=e276]: ♧
            - text: Plan potion
            - generic [ref=e278]: Health full
          - button "◇ Plan protect 2 energy" [ref=e279] [cursor=pointer]:
            - generic [ref=e280]: ◇
            - text: Plan protect
            - generic [ref=e282]: 2 energy
          - button "◐ Plan hide 1 turn" [ref=e283] [cursor=pointer]:
            - generic [ref=e284]: ◐
            - text: Plan hide
            - generic [ref=e286]: 1 turn
          - button "◎ Examine Free action" [ref=e287] [cursor=pointer]:
            - generic [ref=e288]: ◎
            - text: Examine
            - generic [ref=e290]: Free action
    - generic [ref=e291]:
      - generic [ref=e292]: Saved on this device
      - generic [ref=e294]: No wallet needed · Your memory stays in this browser
      - generic [ref=e295]: Every witness sees only part of you.
      - generic [ref=e296]: After the first Echo, your shared experiences may be sent to OpenAI to prepare the next room. Choose Plan first to preview actions, or enable Act now for immediate buttons and movement keys.
  - button "Open Next.js Dev Tools" [ref=e302] [cursor=pointer]
  - alert [ref=e306]
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | import { createRun, transition } from "../../app/living-dungeon/mind/engine";
  3  | import { compilePlan } from "../../app/living-dungeon/mind/planning";
  4  | import { envelope, decodeSave, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
  5  | import { reportJourney } from "../fixtures/mind-report-journey";
  6  | import { execute } from "../../scripts/evaluate-rook-plans";
  7  | 
  8  | for (const reading of ["figure", "selector", "Rook", "Traces", "overlap", "lens", "keyboard", "menu-focus", "reports"] as const) {
  9  |   test(`reading ${reading} pauses an approved plan without spending a turn or discarding it`, async ({ page }, info) => {
  10 |     let run = transition(createRun(42, `reading-${reading}`), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  11 |     if (reading === "reports") run = reportJourney().empty;
  12 |     if (reading === "overlap") run = execute(run, compilePlan(run, [{ verb: "RELEASE", target: "captive" }]));
  13 |     const plan = compilePlan(run, Array.from({ length: 10 }, () => ({ verb: "WAIT" as const })));
  14 |     run = transition(run, { type: "commit", plan });
  15 |     expect(run.activePlan).not.toBeNull();
  16 |     await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
  17 |     await page.goto("/living-dungeon");
  18 |     await page.getByRole("button", { name: "Continue here", exact: true }).click();
  19 |     await expect(page.getByRole("button", { name: "Pause here", exact: true })).toBeVisible();
  20 |     if (reading === "figure") await page.getByTestId("mind-board").getByRole("button", { name: "The Watch Lantern", exact: true }).click();
  21 |     else if (reading === "lens") await page.getByRole("button", { name: /Possibility Lens/ }).click();
  22 |     else if (reading === "keyboard") await page.keyboard.press("l");
  23 |     else if (reading === "menu-focus") await page.getByRole("combobox", { name: "Inspect a character or object" }).focus();
  24 |     else if (reading === "reports") await page.getByText("Witnesses and Echo’s evidence", { exact: true }).click();
  25 |     else if (reading === "selector") await page.getByRole("combobox", { name: "Inspect a character or object" }).selectOption("light");
  26 |     else if (reading === "overlap") {
  27 |       await page.locator('[data-entity="player"]').click();
  28 |       await expect(page.getByRole("group", { name: "Characters sharing this spot" })).toBeVisible();
  29 |     } else await page.getByRole("tab", { name: reading, exact: true }).click();
  30 |     const paused = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
  31 |     // More than two automatic turn intervals: reading must freeze the actual journal.
  32 |     await page.waitForTimeout(1200);
> 33 |     expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(paused);
     |                                                                             ^ Error: expect(received).toBe(expected) // Object.is equality
  34 |     expect(decodeSave(paused!)!.activePlan?.plan.id).toBe(plan.id);
  35 |     if (reading === "overlap") await page.getByRole("group", { name: "Characters sharing this spot" }).getByRole("button", { name: "You", exact: true }).click();
  36 |     if (reading === "Rook" || reading === "Traces") {
  37 |       await page.getByRole("button", { name: "Back to my paused plan →", exact: true }).click();
  38 |       await expect(page.getByText("PLAN PAUSED", { exact: true })).toBeVisible();
  39 |       expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(paused);
  40 |     } else await page.getByRole("tab", { name: "Possibilities", exact: true }).click();
  41 |     await expect(page.getByRole("button", { name: "Continue here", exact: true })).toBeVisible();
  42 |     if (reading === "selector") await page.getByTestId("play-guide").screenshot({ path: info.outputPath("paused-for-reading.png") });
  43 |     await page.getByRole("button", { name: "Continue here", exact: true }).click();
  44 |     await expect(page.getByRole("button", { name: "Pause here", exact: true })).toHaveCount(0, { timeout: 15000 });
  45 |     const after = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  46 |     expect(after.activePlan).toBeNull(); expect(after.room.turn).toBe(run.room.turn + 10);
  47 |     expect(after.journal.slice(run.revision).every(entry => entry.command.type === "step")).toBe(true);
  48 |   });
  49 | }
  50 | 
```