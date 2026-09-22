# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mind-public-rescue.spec.ts >> player explicitly asks Rook for public rescue stage 2
- Location: tests/e2e/mind-public-rescue.spec.ts:7:33

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByRole('region', { name: 'Plan with Rook’s experience' }).getByRole('status')
Expected substring: "took too long"
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toContainText" getByRole('region', { name: 'Plan with Rook’s experience' }).getByRole('status') with timeout 10000ms
  - waiting for getByRole('region', { name: 'Plan with Rook’s experience' }).getByRole('status')

```

```yaml
- main:
  - link "DELVEWORN":
    - /url: /
    - img "DELVEWORN"
  - text: THE LIVING DUNGEON ROOM 4 OF 6
  - button "How to play"
  - button "Enable sound": ♪ Sound off
  - link "All modes ↗":
    - /url: /
  - heading "The Mind Beneath." [level=1]
  - paragraph:
    - text: Teach Rook who you are.
    - emphasis: Convince the dungeon you are someone else.
  - text: HEALTH 34/40 ROOK’S ENERGY 18 POTIONS 4 ROOK’S TRUST 5 First expedition?
  - link "Play the tutorial →":
    - /url: /living-dungeon/tutorial
  - navigation "Your six-room expedition": 01 Milo 02 Kevin 03 Nell 04 The report 05 Rook’s choice 06 Echo
  - paragraph:
    - link "← Your original journey":
      - /url: /living-dungeon
    - text: · This expedition has its own save.
  - group: How to play
  - region "The room":
    - paragraph: ROOM 4 OF 6 · The report
    - heading "Who Gets to Tell It?" [level=2]
    - button "◈ Possibility Lens L"
    - paragraph: "Choose the report’s fate: close the conduit, or let a witness deliver something it actually saw."
    - paragraph: Something may have arrived ahead of you. Look for what the room expects.
    - text: ▱ CHAMBER 4 LIGHT · TURN 11
    - button "Closer view"
    - group "Dungeon floor. Select a figure to inspect, or the floor to plan a move.":
      - button "The Report Conduit"
      - img
      - button "The Night Bloom"
      - img
      - button "Velvet Rot · Zombie"
      - img
      - button "You"
      - img
      - img "Rook, your fairy companion"
      - button "The Rootkeeper, free"
      - img
      - img:
        - img
      - img:
        - img
      - button "The Blind Alcove"
      - img
      - button "The Dry Fountain Wheel"
      - img
      - img:
        - img
      - button "The One-Handed Scribe"
      - img
      - img:
        - img
      - button "An Unused Witness Seal"
      - img
      - button "The Stairs Below"
      - img
      - text: YOU VELVET ROOTKEEPER FREE EXIT WITNESS
    - text: Select something in the room Select a figure to inspect
    - status:
      - text: WHAT HAPPENED
      - paragraph: Freed The Rootkeeper.
    - region "Report status":
      - text: WHAT REACHES THE DUNGEON
      - heading "Seen, not delivered" [level=3]
      - paragraph: Someone saw a meaningful action. Seeing it does not mean the dungeon knows it yet.
      - paragraph: "Witnesses: Velvet Rot · Zombie."
      - paragraph: Leaving this room with the conduit open lets surviving witnesses report what they saw.
      - group: Witnesses and Echo’s evidence
  - complementary "Your decisions":
    - text: Inspect a character or object
    - combobox "Inspect a character or object":
      - option "Choose something in this room" [disabled] [selected]
      - option "You"
      - option "Velvet Rot · Zombie"
      - option "The Rootkeeper · free"
      - option "The Dry Fountain Wheel"
      - option "The Night Bloom"
      - option "The Report Conduit"
      - option "The Stairs Below"
      - option "The Blind Alcove"
      - option "An Unused Witness Seal"
      - option "The One-Handed Scribe"
    - text: Not hidden · Select the floor to preview movement. Tab to a figure, then Enter to inspect.
    - img "Rook, your fairy companion"
    - text: ROOK · YOUR FAIRY COMPANION Learning to trust you PRIVATE
    - blockquote: “It knows too little yet. We can choose what it sees.”
    - tablist "Knowledge":
      - tab "Possibilities" [selected]
      - tab "Rook"
      - tab "Traces"
    - region "Choose the report’s fate":
      - text: WHO GETS TO TELL IT?
      - heading "Close the route, or choose what is seen." [level=3]
      - paragraph: This room ends when you close its conduit or a report arrives. A witness needs to see a real action before it has anything to report. Already delivered reports remain.
      - button "Close this report route Costs 2 energy plus the time to reach it."
      - button "Let them see Storm Spend 4 energy on a real attack. Check who will see it."
      - button "Let Velvet Rot report Only actions it has actually seen can travel onward."
    - region "Plan a public rescue in two steps":
      - text: ANOTHER APPROACH · A PUBLIC RESCUE
      - heading "Step 2 of 2 · Get that report through" [level=3]
      - paragraph: Someone saw the rescue. Now plan how that witness can reach the conduit and deliver it. The report is not delivered yet.
      - button "Ask Rook to get the rescue report through"
      - text: This asks the AI for one part of your goal. Nothing happens until you approve the plan.
    - group: Need an example? Compare complete plans
    - region "Kevin's supply routes":
      - img "Quartermaster Kevin"
      - text: SOMEONE REMEMBERED
      - heading "Quartermaster Kevin" [level=3]
      - text: 1 favour owed · earned by freeing him
      - paragraph: His supply routes reach ahead of you. Call in a favour for a potion, or have him close a reporting conduit from the other side.
      - button "Potion bag full · 4/4" [disabled]
      - button "Close the report route · 1 favour"
      - group: Why?
    - group: Make your own plan with Rook
    - group:
      - text: Our rescue in chamber 4
      - paragraph: You freed The Rootkeeper using a distraction. You left Velvet Rot unharmed.
      - paragraph: We can remember the actions you actually used and adapt them in another room.
      - button "Remember this rescue →"
      - text: Private between you and Rook. This does not send a report.
    - region "What Rook makes of your choices":
      - text: YOU AND ROOK
      - heading "What did that mean to you?" [level=3]
      - paragraph: Rook saw what you did. She still needs to understand why. Let her suggest a lesson, then correct it in your own way.
      - group: Rules you have confirmed
      - button "Ask Rook what she learned"
      - text: Asking sends this expedition’s actions and private lessons to OpenAI. Only the rule you confirm is saved; Rook’s proposed interpretation is not a fact about you.
    - text: ROOK LEARNED
    - paragraph: Freedom without needless harm
    - text: Private between you THE DUNGEON SUSPECTS
    - paragraph: No story has reached it yet.
    - text: Only what reaches it Plan first · check and approve before anything happens
    - paragraph: Map actions and floor movement always preview a plan. Examining is free and pauses your plan.
    - button "Enable immediate actions"
    - button "╱ Plan attack 1 turn"
    - button "ϟ Plan storm 4 energy"
    - button "♧ Plan potion +16 health"
    - button "◇ Plan protect 2 energy"
    - button "◐ Plan hide 1 turn"
    - button "◎ Examine Free action"
  - text: Saved on this device No wallet needed · Your memory stays in this browser COMBAT AND EXPLORATION · ONE WORLD After the first Echo, your shared experiences may be sent to OpenAI to prepare the next room. Choose Plan first to preview actions, or enable Act now for immediate buttons and movement keys.
- alert
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | import { cases, execute } from "../../scripts/evaluate-rook-plans";
  3  | import { compilePlan } from "../../app/living-dungeon/mind/planning";
  4  | import { envelope } from "../../app/living-dungeon/mind/storage";
  5  | import { EXPEDITION_SAVE_KEY } from "../../app/living-dungeon/mind/campaign";
  6  | 
  7  | for (const stage of [1, 2]) test(`player explicitly asks Rook for public rescue stage ${stage}`, async ({ page }, info) => {
  8  |   let run = cases().find(c => c.id === "garden-public-report")!.run;
  9  |   if (stage === 2) run = execute(run, compilePlan(run, [{ verb: "DISTRACT", target: "distraction" }, { verb: "RELEASE", target: "captive" }]));
  10 |   await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: EXPEDITION_SAVE_KEY, value: JSON.stringify(envelope(run)) });
  11 |   let asked = "", calls = 0;
  12 |   await page.route("**/api/living-dungeon/mind", async route => {
  13 |     const request = route.request().postDataJSON(); asked = request.text; calls++;
  14 |     await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "fallback", binding: request.binding, plan: null, teaching: null, family: null, line: "Try a shorter part.", reason: "timeout", usage: null }) });
  15 |   });
  16 |   await page.goto("/living-dungeon/expedition");
  17 |   const prompt = page.getByRole("region", { name: "Plan a public rescue in two steps" });
  18 |   await expect(prompt).toContainText(`Step ${stage} of 2`);
  19 |   await expect(prompt).toContainText("Nothing happens until you approve");
  20 |   expect(calls).toBe(0);
  21 |   await prompt.getByRole("button").click();
> 22 |   await expect(page.getByRole("region", { name: "Plan with Rook’s experience" }).getByRole("status")).toContainText("took too long");
     |                                                                                                       ^ Error: expect(locator).toContainText(expected) failed
  23 |   expect(calls).toBe(1);
  24 |   expect(asked).toMatch(stage === 1 ? /do not wait for report delivery yet/ : /Deliver a witness report of the captive's actual rescue/);
  25 |   await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", String(run.room.turn));
  26 |   await expect(page.getByTestId("current-plan")).toHaveCount(0);
  27 |   expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  28 |   await prompt.screenshot({ path: info.outputPath(`public-stage-${stage}.png`) });
  29 | });
  30 | 
```