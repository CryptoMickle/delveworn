# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mind-background-pause.spec.ts >> visibility return waits for explicit continuation
- Location: tests/e2e/mind-background-pause.spec.ts:7:7

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: "{\"version\":6,\"rules\":\"mind-beneath-5\",\"runId\":\"background-pause\",\"seed\":42,\"revision\":2,\"journal\":[{\"revision\":0,\"command\":{\"type\":\"teach\",\"principle\":\"protect\",\"scope\":\"innocent-at-risk\"}},{\"revision\":1,\"command\":{\"type\":\"commit\",\"plan\":{\"id\":\"plan-7ce4c7f2\",\"binding\":{\"runId\":\"background-pause\",\"revision\":1,\"digest\":\"91f9124c\",\"requestId\":\"local\",\"generation\":\"local\"},\"name\":\"A Possible Future\",\"boundary\":\"none\",\"steps\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}],\"intentions\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}]}}}],\"checksum\":\"4d14ae6a\"}"
Received: "{\"version\":6,\"rules\":\"mind-beneath-5\",\"runId\":\"background-pause\",\"seed\":42,\"revision\":4,\"journal\":[{\"revision\":0,\"command\":{\"type\":\"teach\",\"principle\":\"protect\",\"scope\":\"innocent-at-risk\"}},{\"revision\":1,\"command\":{\"type\":\"commit\",\"plan\":{\"id\":\"plan-7ce4c7f2\",\"binding\":{\"runId\":\"background-pause\",\"revision\":1,\"digest\":\"91f9124c\",\"requestId\":\"local\",\"generation\":\"local\"},\"name\":\"A Possible Future\",\"boundary\":\"none\",\"steps\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}],\"intentions\":[{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"},{\"verb\":\"WAIT\"}]}}},{\"revision\":2,\"command\":{\"type\":\"step\"}},{\"revision\":3,\"command\":{\"type\":\"step\"}}],\"checksum\":\"d0d004d5\"}"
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
          - button "◈ Possibility Lens L" [ref=e70] [cursor=pointer]:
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
            - group "Dungeon floor. When focused, use WASD or arrow keys to move. Tab to a figure and press Enter to inspect." [ref=e84]:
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
            - paragraph [ref=e223]: "Dashed line: the remaining route. You can pause or stop the plan."
          - generic [ref=e224]:
            - generic [ref=e225]: Select something in the room
            - generic [ref=e227]: Select a figure to inspect
        - status [ref=e228]:
          - generic [ref=e229]: WHAT HAPPENED
          - paragraph [ref=e230]: Let a moment pass.
      - complementary "Your decisions" [ref=e231]:
        - generic [ref=e232]:
          - generic [ref=e233]:
            - text: Inspect a character or object
            - combobox "Inspect a character or object" [ref=e234]:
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
          - generic [ref=e235]: Not hidden · Select the floor to preview movement. Focus the floor for WASD / arrow keys. Tab to a figure, then Enter to inspect.
        - region "Next step" [ref=e236]:
          - paragraph [ref=e237]: YOUR FIRST RESCUE · 3 OF 5
          - heading "Your actions are happening in the room" [level=3] [ref=e238]
          - paragraph [ref=e239]: Watch your character on the floor. You can pause beside the board. Each step also gives enemies a turn.
        - generic [ref=e240]:
          - generic [ref=e241]:
            - img "Rook, your fairy companion" [ref=e243]
            - generic [ref=e244]:
              - generic [ref=e245]: ROOK · YOUR FAIRY COMPANION
              - text: A wary new companion
            - generic [ref=e246]: PRIVATE
          - blockquote [ref=e247]: “When someone is in danger, I go to them. Even if you have to wait.”
        - tablist "Knowledge" [ref=e248]:
          - tab "Possibilities" [selected] [ref=e249] [cursor=pointer]
          - tab "Rook" [ref=e250] [cursor=pointer]
          - tab "Traces" [ref=e251] [cursor=pointer]
        - generic [ref=e253]:
          - paragraph [ref=e254]: PLAN IN MOTION
          - heading "A Possible Future" [level=3] [ref=e255]
          - paragraph [ref=e256]: Step 3 of 10
          - generic [ref=e257]:
            - button "Next step →" [ref=e258] [cursor=pointer]
            - button "Pause here" [active] [ref=e259] [cursor=pointer]
          - button "Stop and improvise" [ref=e260] [cursor=pointer]
        - generic [ref=e261]:
          - generic [ref=e262]:
            - generic [ref=e263]: ROOK LEARNED
            - paragraph [ref=e265]: Protect the innocent before me
            - generic [ref=e266]: Private between you
          - generic [ref=e267]:
            - generic [ref=e268]: THE DUNGEON SUSPECTS
            - paragraph [ref=e270]: No story has reached it yet.
            - generic [ref=e271]: Only what reaches it
        - generic "Action controls" [ref=e272]:
          - text: Plan first · check and approve before anything happens
          - paragraph [ref=e273]: Map actions and floor movement always preview a plan. Examining is free and pauses your plan. To take a different action, choose Stop and improvise first.
          - button "Enable immediate actions" [ref=e274] [cursor=pointer]
        - generic "Direct actions" [ref=e275]:
          - button "╱ Plan attack 1 turn" [ref=e276] [cursor=pointer]:
            - generic [ref=e277]: ╱
            - text: Plan attack
            - generic [ref=e279]: 1 turn
          - button "ϟ Plan storm 4 energy" [ref=e280] [cursor=pointer]:
            - generic [ref=e281]: ϟ
            - text: Plan storm
            - generic [ref=e283]: 4 energy
          - button "♧ Plan potion Health full" [disabled] [ref=e284]:
            - generic [ref=e285]: ♧
            - text: Plan potion
            - generic [ref=e287]: Health full
          - button "◇ Plan protect 2 energy" [ref=e288] [cursor=pointer]:
            - generic [ref=e289]: ◇
            - text: Plan protect
            - generic [ref=e291]: 2 energy
          - button "◐ Plan hide 1 turn" [ref=e292] [cursor=pointer]:
            - generic [ref=e293]: ◐
            - text: Plan hide
            - generic [ref=e295]: 1 turn
          - button "◎ Examine Free action" [ref=e296] [cursor=pointer]:
            - generic [ref=e297]: ◎
            - text: Examine
            - generic [ref=e299]: Free action
    - generic [ref=e300]:
      - generic [ref=e301]: Saved on this device
      - generic [ref=e303]: No wallet needed · Your memory stays in this browser
      - generic [ref=e304]: Every witness sees only part of you.
      - generic [ref=e305]: After the first Echo, your shared experiences may be sent to OpenAI to prepare the next room. Choose Plan first to preview actions, or enable Act now for immediate buttons and movement keys.
  - button "Open Next.js Dev Tools" [ref=e311] [cursor=pointer]
  - alert [ref=e315]
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | import { createRun, transition } from "../../app/living-dungeon/mind/engine";
  3  | import { compilePlan } from "../../app/living-dungeon/mind/planning";
  4  | import { envelope, decodeSave, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
  5  | 
  6  | for (const lifecycle of ["visibility", "pagehide"] as const) {
  7  |   test(`${lifecycle} return waits for explicit continuation`, async ({ page }, info) => {
  8  |     let run = transition(createRun(42, "background-pause"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  9  |     const plan = compilePlan(run, Array.from({ length: 10 }, () => ({ verb: "WAIT" as const })));
  10 |     run = transition(run, { type: "commit", plan });
  11 |     await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
  12 |     await page.goto("/living-dungeon");
  13 |     await page.getByRole("button", { name: "Continue here", exact: true }).click();
  14 |     await expect(page.getByText("PLAN IN MOTION", { exact: true })).toBeVisible();
  15 |     // Simulated lifecycle, not an OS app switch. Leave and return in the same
  16 |     // browser task: a timeout-only visibility check cannot notice the absence.
  17 |     const saved = await page.evaluate(({ key, lifecycle }) => {
  18 |       const before = localStorage.getItem(key);
  19 |       if (lifecycle === "visibility") {
  20 |         Object.defineProperty(document, "hidden", { configurable: true, value: true });
  21 |         document.dispatchEvent(new Event("visibilitychange"));
  22 |         Reflect.deleteProperty(document, "hidden");
  23 |         document.dispatchEvent(new Event("visibilitychange"));
  24 |       } else {
  25 |         window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
  26 |         window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  27 |       }
  28 |       return before;
  29 |     }, { key: SAVE_KEY, lifecycle });
  30 |     await page.waitForTimeout(1200);
> 31 |     expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
     |                                                                             ^ Error: expect(received).toBe(expected) // Object.is equality
  32 |     const paused = decodeSave(saved!)!;
  33 |     expect(paused.activePlan?.plan.id).toBe(plan.id);
  34 |     await expect(page.getByText("PLAN PAUSED", { exact: true })).toBeVisible();
  35 |     await page.locator("#mind-active-plan").scrollIntoViewIfNeeded();
  36 |     await page.screenshot({ path: info.outputPath("returned-plan-paused.png") });
  37 |     await page.getByRole("button", { name: "Continue here", exact: true }).click();
  38 |     await expect(page.getByText("PLAN IN MOTION", { exact: true })).toHaveCount(0, { timeout: 15000 });
  39 |     const completed = decodeSave((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!)!;
  40 |     expect(completed.activePlan).toBeNull();
  41 |     expect(completed.room.turn).toBe(run.room.turn + 10);
  42 |     expect(completed.journal.slice(run.revision).every(entry => entry.command.type === "step")).toBe(true);
  43 |   });
  44 | }
  45 | 
```