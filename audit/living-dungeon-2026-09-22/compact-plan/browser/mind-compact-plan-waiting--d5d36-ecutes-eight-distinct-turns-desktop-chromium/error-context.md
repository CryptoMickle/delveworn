# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mind-compact-plan.spec.ts >> waiting is readable as one group, removable, and still executes eight distinct turns
- Location: tests/e2e/mind-compact-plan.spec.ts:6:5

# Error details

```
Test timeout of 45000ms exceeded.
```

```
Error: locator.click: Test timeout of 45000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'Show a possible future ↗', exact: true })
    - locator resolved to <button disabled>Show a possible future ↗</button>
  - attempting click action
    2 × waiting for element to be visible, enabled and stable
      - element is not enabled
    - retrying click action
    - waiting 20ms
    2 × waiting for element to be visible, enabled and stable
      - element is not enabled
    - retrying click action
      - waiting 100ms
    85 × waiting for element to be visible, enabled and stable
       - element is not enabled
     - retrying click action
       - waiting 500ms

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
            - generic [ref=e79]: LIGHT · TURN 0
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
              - generic: GARY
              - generic:
                - generic: MILO
                - generic: CAPTIVE · BOUND
              - generic: EXIT
          - generic [ref=e223]:
            - generic [ref=e224]: Select something in the room
            - generic [ref=e226]: Select a figure to inspect
        - status [ref=e227]:
          - generic [ref=e228]: WHAT HAPPENED
          - paragraph [ref=e229]: Rook learned. The dungeon heard nothing.
      - complementary "Your decisions" [ref=e230]:
        - generic [ref=e231]:
          - generic [ref=e232]:
            - text: Inspect a character or object
            - combobox "Inspect a character or object" [ref=e233]:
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
          - generic [ref=e234]: Not hidden · Select the floor to preview movement. Tab to a figure, then Enter to inspect.
        - generic [ref=e235]:
          - generic [ref=e236]:
            - img "Rook, your fairy companion" [ref=e238]
            - generic [ref=e239]:
              - generic [ref=e240]: ROOK · YOUR FAIRY COMPANION
              - text: A wary new companion
            - generic [ref=e241]: PRIVATE
          - blockquote [ref=e242]: “I look for a way that leaves both captive and guard alive.”
        - tablist "Knowledge" [ref=e243]:
          - tab "Possibilities" [selected] [ref=e244] [cursor=pointer]
          - tab "Rook" [ref=e245] [cursor=pointer]
          - tab "Traces" [ref=e246] [cursor=pointer]
        - generic [ref=e247]:
          - region "Choose your first action" [ref=e248]:
            - text: YOUR APPROACH
            - heading "How do we get Milo Wrongturn out?" [level=3] [ref=e249]
            - paragraph [ref=e250]: Choose an opening. Add more actions before you approve it.
            - paragraph [ref=e251]: Gary will chase you when you are visible and strike when close. Darkness and distractions change what the guard can see.
            - generic [ref=e252]:
              - button "Start with the light Shorten sightlines. Uses time, no energy." [ref=e253] [cursor=pointer]:
                - generic [ref=e254]: Start with the light
                - generic [ref=e255]: Shorten sightlines. Uses time, no energy.
              - button "Start with a distraction Draw the guard away for 6 turns. Costs 2 energy." [ref=e256] [cursor=pointer]:
                - generic [ref=e257]: Start with a distraction
                - generic [ref=e258]: Draw the guard away for 6 turns. Costs 2 energy.
              - button "Go straight to Milo Wrongturn Save energy. Check the danger along your route." [ref=e259] [cursor=pointer]:
                - generic [ref=e260]: Go straight to Milo Wrongturn
                - generic [ref=e261]: Save energy. Check the danger along your route.
            - button "Study the guard first" [ref=e262] [cursor=pointer]
          - group [ref=e263]:
            - generic "Need an example? Compare complete plans" [ref=e264] [cursor=pointer]
          - group [ref=e265]:
            - generic "Make your own plan with Rook" [ref=e266] [cursor=pointer]
            - generic [ref=e267]: What are you trying to do?
            - textbox "What are you trying to do?" [ref=e268]:
              - /placeholder: Free the captive without the scribe seeing how.
            - paragraph [ref=e269]: Your text is sent to OpenAI when you request a possible future. It is not stored in analytics.
            - button "Show a possible future ↗" [disabled] [ref=e270]
            - status [ref=e271]: I will wait eight turns beside you.
        - generic [ref=e272]:
          - generic [ref=e273]:
            - generic [ref=e274]: ROOK LEARNED
            - paragraph [ref=e276]: Freedom without needless harm
            - generic [ref=e277]: Private between you
          - generic [ref=e278]:
            - generic [ref=e279]: THE DUNGEON SUSPECTS
            - paragraph [ref=e281]: No story has reached it yet.
            - generic [ref=e282]: Only what reaches it
        - generic "Action controls" [ref=e283]:
          - text: Plan first · check and approve before anything happens
          - paragraph [ref=e284]: Map actions and floor movement always preview a plan. Examining is free and pauses your plan.
          - button "Enable immediate actions" [ref=e285] [cursor=pointer]
        - generic "Direct actions" [ref=e286]:
          - button "╱ Plan attack 1 turn" [ref=e287] [cursor=pointer]:
            - generic [ref=e288]: ╱
            - text: Plan attack
            - generic [ref=e290]: 1 turn
          - button "ϟ Plan storm 4 energy" [ref=e291] [cursor=pointer]:
            - generic [ref=e292]: ϟ
            - text: Plan storm
            - generic [ref=e294]: 4 energy
          - button "♧ Plan potion +16 health" [disabled] [ref=e295]:
            - generic [ref=e296]: ♧
            - text: Plan potion
            - generic [ref=e298]: +16 health
          - button "◇ Plan protect 2 energy" [ref=e299] [cursor=pointer]:
            - generic [ref=e300]: ◇
            - text: Plan protect
            - generic [ref=e302]: 2 energy
          - button "◐ Plan hide 1 turn" [ref=e303] [cursor=pointer]:
            - generic [ref=e304]: ◐
            - text: Plan hide
            - generic [ref=e306]: 1 turn
          - button "◎ Examine Free action" [ref=e307] [cursor=pointer]:
            - generic [ref=e308]: ◎
            - text: Examine
            - generic [ref=e310]: Free action
    - generic [ref=e311]:
      - generic [ref=e312]: Saved on this device
      - generic [ref=e314]: No wallet needed · Your memory stays in this browser
      - generic [ref=e315]: Every witness sees only part of you.
      - generic [ref=e316]: After the first Echo, your shared experiences may be sent to OpenAI to prepare the next room. Choose Plan first to preview actions, or enable Act now for immediate buttons and movement keys.
  - button "Open Next.js Dev Tools" [ref=e322] [cursor=pointer]
  - alert [ref=e326]
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | import { createRun, transition } from "../../app/living-dungeon/mind/engine";
  3  | import { compilePlan } from "../../app/living-dungeon/mind/planning";
  4  | import { envelope, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
  5  | 
  6  | test("waiting is readable as one group, removable, and still executes eight distinct turns", async ({ page }, info) => {
  7  |   const run = transition(createRun(8, "compact-plan-review"), { type: "teach", principle: "no-harm", scope: "always" });
  8  |   await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: SAVE_KEY, value: JSON.stringify(envelope(run)) });
  9  |   await page.route("**/api/living-dungeon/mind", async route => {
  10 |     const request = route.request().postDataJSON();
  11 |     const plan = compilePlan(run, Array.from({ length: 8 }, () => ({ verb: "WAIT" })));
  12 |     plan.binding = request.binding;
  13 |     await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", binding: request.binding, plan, teaching: null, family: null, line: "I will wait eight turns beside you.", reason: null, usage: null }) });
  14 |   });
  15 |   await page.goto("/living-dungeon");
  16 |   await page.getByLabel("What are you trying to do?").fill("Wait eight turns.");
  17 |   await page.getByRole("button", { name: "Show a possible future ↗", exact: true }).click();
  18 |   const plan = page.getByTestId("current-plan");
  19 |   await expect(plan.getByRole("heading")).toHaveText("Your next move");
  20 |   await expect(plan.getByRole("list", { name: "Planned actions" }).locator("li")).toHaveCount(1);
  21 |   await expect(plan).toContainText("Wait 8 turns");
  22 |   await expect(plan.getByTestId("plan-health")).toContainText("40 → 40");
  23 |   await expect(plan.getByTestId("plan-energy")).toContainText("16 → 16");
  24 |   await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "0");
  25 |   await plan.getByText("Every turn · movement and actions", { exact: true }).click();
  26 |   await expect(plan.locator("details").last().locator("li")).toHaveCount(8);
  27 |   await plan.getByText("Every turn · movement and actions", { exact: true }).click();
  28 |   expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  29 |   expect((await plan.boundingBox())!.height).toBeLessThan(1050);
  30 |   await plan.screenshot({ path: info.outputPath("compact-waiting.png") });
  31 |   await plan.getByRole("button", { name: "Remove waiting (8 turns)", exact: true }).click();
  32 |   await expect(plan).toHaveCount(0);
  33 |   await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "0");
> 34 |   await page.getByRole("button", { name: "Show a possible future ↗", exact: true }).click();
     |                                                                                     ^ Error: locator.click: Test timeout of 45000ms exceeded.
  35 |   await plan.getByRole("button", { name: "Execute the plan →", exact: true }).click();
  36 |   await expect(page.getByText("PLAN IN MOTION", { exact: true })).not.toBeVisible({ timeout: 20000 });
  37 |   await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "8");
  38 | });
  39 | 
```