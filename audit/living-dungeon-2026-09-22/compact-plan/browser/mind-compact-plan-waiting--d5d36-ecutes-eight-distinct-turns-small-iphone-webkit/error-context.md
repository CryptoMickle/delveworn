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
    83 × waiting for element to be visible, enabled and stable
       - element is not enabled
     - retrying click action
       - waiting 500ms

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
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
            - generic [ref=e70]: LIGHT · TURN 0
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
          - generic [ref=e214]:
            - generic [ref=e215]: Select something in the room
            - generic [ref=e217]: Select a figure to inspect
        - status [ref=e218]:
          - generic [ref=e219]: WHAT HAPPENED
          - paragraph [ref=e220]: Rook learned. The dungeon heard nothing.
      - complementary "Your decisions" [ref=e221]:
        - generic [ref=e222]:
          - generic [ref=e223]:
            - text: Inspect a character or object
            - combobox "Inspect a character or object" [ref=e224]:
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
          - generic [ref=e225]: Not hidden · Select the floor to preview movement.
        - generic [ref=e226]:
          - generic [ref=e227]:
            - img "Rook, your fairy companion" [ref=e229]
            - generic [ref=e230]:
              - generic [ref=e231]: ROOK · YOUR FAIRY COMPANION
              - text: A wary new companion
            - generic [ref=e232]: PRIVATE
          - blockquote [ref=e233]: “I look for a way that leaves both captive and guard alive.”
        - tablist "Knowledge" [ref=e234]:
          - tab "Possibilities" [selected] [ref=e235] [cursor=pointer]
          - tab "Rook" [ref=e236] [cursor=pointer]
          - tab "Traces" [ref=e237] [cursor=pointer]
        - generic [ref=e238]:
          - region "Choose your first action" [ref=e239]:
            - text: YOUR APPROACH
            - heading "How do we get Milo Wrongturn out?" [level=3] [ref=e240]
            - paragraph [ref=e241]: Choose an opening. Add more actions before you approve it.
            - paragraph [ref=e242]: Gary will chase you when you are visible and strike when close. Darkness and distractions change what the guard can see.
            - generic [ref=e243]:
              - button "Start with the light Shorten sightlines. Uses time, no energy." [ref=e244] [cursor=pointer]:
                - generic [ref=e245]: Start with the light
                - generic [ref=e246]: Shorten sightlines. Uses time, no energy.
              - button "Start with a distraction Draw the guard away for 6 turns. Costs 2 energy." [ref=e247] [cursor=pointer]:
                - generic [ref=e248]: Start with a distraction
                - generic [ref=e249]: Draw the guard away for 6 turns. Costs 2 energy.
              - button "Go straight to Milo Wrongturn Save energy. Check the danger along your route." [ref=e250] [cursor=pointer]:
                - generic [ref=e251]: Go straight to Milo Wrongturn
                - generic [ref=e252]: Save energy. Check the danger along your route.
            - button "Study the guard first" [ref=e253] [cursor=pointer]
          - group [ref=e254]:
            - generic "Need an example? Compare complete plans" [ref=e255] [cursor=pointer]
          - group [ref=e256]:
            - generic "Make your own plan with Rook" [ref=e257] [cursor=pointer]
            - generic [ref=e258]: What are you trying to do?
            - textbox "What are you trying to do?" [ref=e259]:
              - /placeholder: Free the captive without the scribe seeing how.
            - paragraph [ref=e260]: Your text is sent to OpenAI when you request a possible future. It is not stored in analytics.
            - button "Show a possible future ↗" [disabled] [ref=e261]
            - status [ref=e262]: I will wait eight turns beside you.
        - generic [ref=e263]:
          - generic [ref=e264]:
            - generic [ref=e265]: ROOK LEARNED
            - paragraph [ref=e267]: Freedom without needless harm
            - generic [ref=e268]: Private between you
          - generic [ref=e269]:
            - generic [ref=e270]: THE DUNGEON SUSPECTS
            - paragraph [ref=e272]: No story has reached it yet.
            - generic [ref=e273]: Only what reaches it
        - generic "Action controls" [ref=e274]:
          - text: Plan first · check and approve before anything happens
          - paragraph [ref=e275]: Map actions and floor movement always preview a plan. Examining is free and pauses your plan.
          - button "Enable immediate actions" [ref=e276] [cursor=pointer]
        - generic "Direct actions" [ref=e277]:
          - button "╱ Plan attack 1 turn" [ref=e278] [cursor=pointer]:
            - generic [ref=e279]: ╱
            - text: Plan attack
            - generic [ref=e281]: 1 turn
          - button "ϟ Plan storm 4 energy" [ref=e282] [cursor=pointer]:
            - generic [ref=e283]: ϟ
            - text: Plan storm
            - generic [ref=e285]: 4 energy
          - button "♧ Plan potion +16 health" [disabled] [ref=e286]:
            - generic [ref=e287]: ♧
            - text: Plan potion
            - generic [ref=e289]: +16 health
          - button "◇ Plan protect 2 energy" [ref=e290] [cursor=pointer]:
            - generic [ref=e291]: ◇
            - text: Plan protect
            - generic [ref=e293]: 2 energy
          - button "◐ Plan hide 1 turn" [ref=e294] [cursor=pointer]:
            - generic [ref=e295]: ◐
            - text: Plan hide
            - generic [ref=e297]: 1 turn
          - button "◎ Examine Free action" [ref=e298] [cursor=pointer]:
            - generic [ref=e299]: ◎
            - text: Examine
            - generic [ref=e301]: Free action
    - generic [ref=e302]:
      - generic [ref=e303]: Saved on this device
      - generic [ref=e305]: No wallet needed · Your memory stays in this browser
      - generic [ref=e306]: Every witness sees only part of you.
      - generic [ref=e307]: After the first Echo, your shared experiences may be sent to OpenAI to prepare the next room. Choose Plan first to preview actions, or enable Act now for immediate buttons and movement keys.
  - button "Open Next.js Dev Tools" [ref=e313] [cursor=pointer]
  - alert [ref=e317]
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
> 34 |   await page.getByLabel("What are you trying to do?").fill("Wait eight turns.");
     |                                                                                     ^ Error: locator.click: Test timeout of 45000ms exceeded.
  35 |   await page.getByRole("button", { name: "Show a possible future ↗", exact: true }).click();
  36 |   await plan.getByRole("button", { name: "Execute the plan →", exact: true }).click();
  37 |   await expect(page.getByText("PLAN IN MOTION", { exact: true })).not.toBeVisible({ timeout: 20000 });
  38 |   await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "8");
  39 | });
  40 | 
```