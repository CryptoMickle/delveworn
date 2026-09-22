# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mind-reading-pause.spec.ts >> reading lens pauses an approved plan without spending a turn or discarding it
- Location: tests/e2e/mind-reading-pause.spec.ts:9:7

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: "{\"version\":6,\"rules\":\"mind-beneath-5\",\"runId\":\"reading-lens\",\"seed\":42,\"revision\":2,\"journal\":[{\"revision\":0,\"command\":{\"type\":\"teach\",\"principle\":\"protect\",\"scope\":\"innocent-at-risk\"}},{\"revision\":1,\"command\":{\"type\":\"commit\",\"plan\":{\"id\":\"plan-7ce4c7f2\",\"binding\":{\"runId\":\"reading-lens\",\"revision\":1,\"digest\":\"9d6a0e50\",\"requestId\":\"local\",\"generation\":\"local\"},\"name\":\"A Possible Future\",\"boundary\":\"none\",\"steps\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}],\"intentions\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}]}}}],\"checksum\":\"e03192e1\"}"
Received: "{\"version\":6,\"rules\":\"mind-beneath-5\",\"runId\":\"reading-lens\",\"seed\":42,\"revision\":4,\"journal\":[{\"revision\":0,\"command\":{\"type\":\"teach\",\"principle\":\"protect\",\"scope\":\"innocent-at-risk\"}},{\"revision\":1,\"command\":{\"type\":\"commit\",\"plan\":{\"id\":\"plan-7ce4c7f2\",\"binding\":{\"runId\":\"reading-lens\",\"revision\":1,\"digest\":\"9d6a0e50\",\"requestId\":\"local\",\"generation\":\"local\"},\"name\":\"A Possible Future\",\"boundary\":\"none\",\"steps\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}],\"intentions\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}]}}},{\"revision\":2,\"command\":{\"type\":\"step\"}},{\"revision\":3,\"command\":{\"type\":\"step\"}}],\"checksum\":\"4e70845a\"}"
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
          - button "◈ Possibility Lens L" [active] [pressed] [ref=e70] [cursor=pointer]:
            - generic [ref=e71]: ◈
            - text: Possibility Lens
            - generic [ref=e72]: L
        - paragraph [ref=e73]: Free the captive. Decide who gets to tell the story.
        - paragraph [ref=e74]: “I know these tunnels. You decide how we get through them together.”
        - generic [ref=e76]:
          - generic [ref=e77]:
            - generic [ref=e78]: ▱ CHAMBER 1
            - generic [ref=e79]: LIGHT · TURN 2
          - generic [ref=e80]:
            - button "Closer view" [ref=e82] [cursor=pointer]
            - group "Dungeon floor. Select a figure to inspect, or the floor to plan a move." [ref=e84]:
              - button "The Report Conduit" [ref=e206] [cursor=pointer]
              - button "The Watch Lantern" [ref=e208] [cursor=pointer]
              - button "Milo Wrongturn · Cartographer" [ref=e210] [cursor=pointer]
              - button "The Blind Alcove" [ref=e212] [cursor=pointer]
              - button "The Tithe Bell" [ref=e214] [cursor=pointer]
              - button "Gary · Goblin" [ref=e216] [cursor=pointer]
              - generic [ref=e217]:
                - button "You" [ref=e218] [cursor=pointer]
                - generic:
                  - generic:
                    - generic:
                      - img "Rook, your fairy companion"
              - button "An Unused Witness Seal" [ref=e220] [cursor=pointer]
              - button "The Stairs Below" [ref=e222] [cursor=pointer]
              - generic: YOU
              - generic:
                - generic: GARY
                - generic: GOBLIN
              - generic:
                - generic: MILO
                - generic: CAPTIVE · BOUND
              - generic: BELL
              - generic: LIGHT
              - generic: CONDUIT
              - generic: EXIT
              - generic: COVER
              - generic: SEAL
              - generic: "1"
              - generic: "2"
              - generic: "3"
              - generic: "4"
              - generic: "5"
              - generic: "6"
              - generic: "7"
              - generic: "8"
            - paragraph [ref=e223]: "Dashed line: the remaining route. You can pause or stop the plan."
          - generic "Map key" [ref=e224]:
            - generic [ref=e225]: "Amber: witnesses can see you here"
            - generic [ref=e227]: "Moon: a place to use Hide"
            - generic [ref=e228]: "Dashed: your planned route"
          - generic [ref=e230]:
            - generic [ref=e231]: Select something in the room
            - generic [ref=e233]: ◉ Sightlines are visible
        - status [ref=e234]:
          - generic [ref=e235]: WHAT HAPPENED
          - paragraph [ref=e236]: Let a moment pass.
      - complementary "Your decisions" [ref=e237]:
        - generic [ref=e238]:
          - generic [ref=e239]:
            - text: Inspect a character or object
            - combobox "Inspect a character or object" [ref=e240]:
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
          - generic [ref=e241]: Not hidden · Select the floor to preview movement. Tab to a figure, then Enter to inspect.
        - region "Next step" [ref=e242]:
          - paragraph [ref=e243]: YOUR FIRST RESCUE · 3 OF 5
          - heading "Your actions are happening in the room" [level=3] [ref=e244]
          - paragraph [ref=e245]: Watch your character on the floor. You can pause beside the board. Each step also gives enemies a turn.
        - generic [ref=e246]:
          - generic [ref=e247]:
            - img "Rook, your fairy companion" [ref=e249]
            - generic [ref=e250]:
              - generic [ref=e251]: ROOK · YOUR FAIRY COMPANION
              - text: A wary new companion
            - generic [ref=e252]: PRIVATE
          - blockquote [ref=e253]: “When someone is in danger, I go to them. Even if you have to wait.”
        - tablist "Knowledge" [ref=e254]:
          - tab "Possibilities" [selected] [ref=e255] [cursor=pointer]
          - tab "Rook" [ref=e256] [cursor=pointer]
          - tab "Traces" [ref=e257] [cursor=pointer]
        - generic [ref=e259]:
          - paragraph [ref=e260]: PLAN IN MOTION
          - heading "A Possible Future" [level=3] [ref=e261]
          - paragraph [ref=e262]: Step 3 of 10
          - generic [ref=e263]:
            - button "Next step →" [ref=e264] [cursor=pointer]
            - button "Pause here" [ref=e265] [cursor=pointer]
          - button "Stop and improvise" [ref=e266] [cursor=pointer]
        - generic [ref=e267]:
          - generic [ref=e268]:
            - generic [ref=e269]: ROOK LEARNED
            - paragraph [ref=e271]: Protect the innocent before me
            - generic [ref=e272]: Private between you
          - generic [ref=e273]:
            - generic [ref=e274]: THE DUNGEON SUSPECTS
            - paragraph [ref=e276]: No story has reached it yet.
            - generic [ref=e277]: Only what reaches it
        - generic "Action controls" [ref=e278]:
          - text: Plan first · check and approve before anything happens
          - paragraph [ref=e279]: Map actions and floor movement always preview a plan. Examining is free and pauses your plan.
          - button "Enable immediate actions" [ref=e280] [cursor=pointer]
        - generic "Direct actions" [ref=e281]:
          - button "╱ Plan attack 1 turn" [ref=e282] [cursor=pointer]:
            - generic [ref=e283]: ╱
            - text: Plan attack
            - generic [ref=e285]: 1 turn
          - button "ϟ Plan storm 4 energy" [ref=e286] [cursor=pointer]:
            - generic [ref=e287]: ϟ
            - text: Plan storm
            - generic [ref=e289]: 4 energy
          - button "♧ Plan potion Health full" [disabled] [ref=e290]:
            - generic [ref=e291]: ♧
            - text: Plan potion
            - generic [ref=e293]: Health full
          - button "◇ Plan protect 2 energy" [ref=e294] [cursor=pointer]:
            - generic [ref=e295]: ◇
            - text: Plan protect
            - generic [ref=e297]: 2 energy
          - button "◐ Plan hide 1 turn" [ref=e298] [cursor=pointer]:
            - generic [ref=e299]: ◐
            - text: Plan hide
            - generic [ref=e301]: 1 turn
          - button "◎ Examine Free action" [ref=e302] [cursor=pointer]:
            - generic [ref=e303]: ◎
            - text: Examine
            - generic [ref=e305]: Free action
    - generic [ref=e306]:
      - generic [ref=e307]: Saved on this device
      - generic [ref=e309]: No wallet needed · Your memory stays in this browser
      - generic [ref=e310]: Every witness sees only part of you.
      - generic [ref=e311]: After the first Echo, your shared experiences may be sent to OpenAI to prepare the next room. Choose Plan first to preview actions, or enable Act now for immediate buttons and movement keys.
  - button "Open Next.js Dev Tools" [ref=e317] [cursor=pointer]
  - alert [ref=e321]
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