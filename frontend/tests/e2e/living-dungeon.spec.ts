import { expect, test, type Page } from "@playwright/test";
import { createRun } from "../../app/living-dungeon/mind/engine";
import { envelope, SAVE_KEY } from "../../app/living-dungeon/mind/storage";
import type { MindRequest } from "../../app/living-dungeon/mind/ai-contract";

// This suite exercises the preserved twelve-room chapter. New-player short
// expeditions have a separate suite and must not rewrite historical expectations.
async function begin(page: Page) {
  await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: JSON.stringify(envelope(createRun(20260921, "original-chapter-browser"))) });
  await page.goto("/living-dungeon/classic");
  await expect(page.getByTestId("mind-game")).toBeVisible();
  await expect(page.getByTestId("board-inspection")).toHaveCount(0);
  await page.getByRole("button", { name: "◇ Protect the innocent before me", exact: true }).click();
  await expect(page.getByText("THIS IS HOW I UNDERSTAND IT", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Yes. Remember it that way →", exact: true }).click();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", "1");
}
async function commit(page: Page) {
  await expect(page.getByRole("button", { name: "Execute the plan →", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Execute the plan →", exact: true }).click();
  await expect(page.getByText("PLAN IN MOTION", { exact: true })).toBeVisible();
  await expect(page.getByText("PLAN IN MOTION", { exact: true })).not.toBeVisible({ timeout: 25000 });
}
async function preparedRescue(page: Page) {
  await page.getByText("Need an example? Compare complete plans", { exact: true }).click();
  await page.getByRole("button", { name: /01 Create a hidden opening/ }).click();
}
async function rescue(page: Page, learned: boolean) {
  if (learned) {
    await page.getByRole("tab", { name: "Tilly", exact: true }).click();
    await page.getByRole("button", { name: "Use in this room ↗", exact: true }).click();
  } else await preparedRescue(page);
  await commit(page);
}
async function descend(page: Page, room: number) {
  const walk = page.getByRole("button", { name: "Go to the stairs →", exact: true });
  if (await walk.isVisible()) { await walk.click(); await commit(page); }
  await page.getByRole("button", { name: "Go deeper ↓", exact: true }).click();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-room", String(room + 1));
  await expect(page.getByTestId("board-inspection")).toHaveCount(0);
}

test("first lesson, visible future, physical rescue, custom maneuver and reload", async ({ page }) => {
  await begin(page);
  await rescue(page, false);
  await expect(page.getByRole("heading", { name: "Who gets to tell the story?", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Tilly", exact: true }).click();
  await page.getByLabel("Name your maneuver").fill("A Door Without Blood");
  await page.getByRole("button", { name: "Remember the maneuver", exact: true }).click();
  await expect(page.getByRole("heading", { name: "A Door Without Blood", exact: true })).toBeVisible();
  const revision = await page.getByTestId("mind-game").getAttribute("data-revision");
  await page.reload();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", revision!);
  await page.getByRole("tab", { name: "Tilly", exact: true }).click();
  await expect(page.getByRole("heading", { name: "A Door Without Blood", exact: true })).toBeVisible();
  await descend(page, 0);
  await page.getByLabel("Inspect a character or object").selectOption("captive");
  await expect(page.getByRole("heading", { name: "Quartermaster Kevin", exact: true })).toBeVisible();
  await expect(page.locator('[data-sprite-role="captive"] image').first()).toHaveAttribute("href", "/characters/merchant-quartermaster-kevin.webp");
  await rescue(page, true);
  await page.getByRole("tab", { name: "Tilly", exact: true }).click();
  await expect(page.getByText("2 USES · 2 ROOM TYPES", { exact: true })).toBeVisible();
});

test("keyboard, mouse or touch target, mobile layout and reduced motion", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await begin(page);
  await page.getByRole("button", { name: "Enable immediate actions", exact: true }).click();
  const game = page.getByTestId("mind-game"), before = Number(await game.getAttribute("data-revision"));
  await page.getByRole("group", { name: /^Dungeon floor/ }).press("w");
  await expect(game).toHaveAttribute("data-revision", String(before + 1));
  await page.getByRole("group", { name: /^Dungeon floor/ }).press("ArrowDown");
  await expect(game).toHaveAttribute("data-revision", String(before + 2));
  const bell = page.locator('[data-entity="distraction"]');
  if (isMobile) await bell.tap(); else await bell.click();
  await expect(page.getByRole("heading", { name: "The Tithe Bell", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Plan: Distract", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const rect = await page.getByTestId("mind-board").boundingBox();
  expect(rect!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  const animations = await page.evaluate(() => document.getAnimations().filter(a => a.playState === "running").length);
  expect(animations).toBe(0);
});

test("AI timeout/failure leaves immediate movement and authored plans available", async ({ page }) => {
  await page.route("**/api/living-dungeon/mind", route => route.fulfill({ status: 503, body: "unavailable" }));
  await begin(page);
  await expect(page.getByLabel("What are you trying to do?")).toBeVisible();
  await page.getByLabel("What are you trying to do?").fill("Use the bell to free the captive without harming the guard.");
  await page.getByRole("button", { name: "Show a possible future ↗", exact: true }).click();
  await expect(page.getByText(/The words cannot reach me just now/)).toBeVisible();
  await rescue(page, false);
});

test("stale AI reply cannot replace a plan after the player moves", async ({ page }) => {
  let release: (() => void) | undefined;
  let received = false;
  await page.route("**/api/living-dungeon/mind", async route => {
    const request = route.request().postDataJSON() as MindRequest;
    received = true;
    await new Promise<void>(resolve => { release = resolve; });
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", binding: request.binding, plan: null, teaching: null, family: null, line: "An old future.", reason: null, usage: null }) });
  });
  await begin(page);
  await expect(page.getByLabel("What are you trying to do?")).toBeVisible();
  await page.getByLabel("What are you trying to do?").fill("Create a distraction.");
  await page.getByRole("button", { name: "Show a possible future ↗", exact: true }).click();
  await expect.poll(() => received).toBe(true);
  await page.getByRole("button", { name: "Enable immediate actions", exact: true }).click();
  await page.getByRole("group", { name: /^Dungeon floor/ }).press("w");
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", "2");
  release!();
  await expect(page.getByRole("button", { name: "Show a possible future ↗", exact: true })).toBeEnabled();
  await expect(page.getByText("An old future.", { exact: true })).not.toBeVisible();
});

test("full expedition: public Storm, private maneuver, corrected learning, Echo and continuation", async ({ page }, testInfo) => {
  test.setTimeout(360000);
  await page.route("**/api/living-dungeon/mind", route => route.fulfill({ status: 503, body: "offline test" }));
  await begin(page);
  for (let room = 0; room < 12; room++) {
    await expect(page.locator('[data-room-art]')).toHaveAttribute("href", /\/living-dungeon\/.+-room-v1\.webp$/);
    await page.getByTestId("mind-board").screenshot({ path: testInfo.outputPath(`painted-room-${room}.png`) });
    if (room === 2) {
      await page.getByRole("tab", { name: "Tilly", exact: true }).click();
      await page.getByRole("button", { name: "No. The captive must actually go free.", exact: true }).click();
      await page.getByRole("tab", { name: "Possibilities", exact: true }).click();
    }
    if ([4, 5, 7, 10].includes(room)) {
      for (let i = 0; i < 2; i++) {
        const before = Number(await page.getByTestId("mind-game").getAttribute("data-revision"));
        await page.getByRole("button", { name: "ϟ Plan storm 4 energy", exact: true }).click();
        const approve = page.getByRole("button", { name: "Execute the plan →", exact: true });
        await expect.poll(async () => Number(await page.getByTestId("mind-game").getAttribute("data-revision")) > before || await approve.isVisible()).toBe(true);
        if (await approve.isVisible()) await commit(page);
      }
    }
    if (room === 11) {
      // Two physical turns allow Tilly to make its independent, learned opening.
      await page.getByRole("group", { name: /^Dungeon floor/ }).press("w");
      await commit(page);
      await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "1");
      await page.getByRole("group", { name: /^Dungeon floor/ }).press("s");
      await commit(page);
      await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "2");
    }
    await rescue(page, room > 0);
    if (room === 0) {
      await page.getByRole("tab", { name: "Tilly", exact: true }).click();
      await page.getByRole("button", { name: "Remember the maneuver", exact: true }).click();
      const beforeCorrection = Number(await page.getByTestId("mind-game").getAttribute("data-revision"));
      await page.getByRole("button", { name: "Correct: Freedom, without harming the guard", exact: true }).click();
      await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", String(beforeCorrection + 1));
      await expect(page.getByText("Tilly learned this boundary.", { exact: true })).toBeVisible();
    }
    if (room === 11) {
      for (let i = 0; i < 10 && !await page.getByRole("heading", { name: "It was certain. You were not finished.", exact: true }).isVisible(); i++) {
        await page.getByRole("button", { name: "Preview a hidden attack →", exact: true }).click();
        const approve = page.getByRole("button", { name: "Execute the plan →", exact: true });
        if (await approve.isVisible()) await commit(page);
      }
      await expect(page.getByRole("heading", { name: "It was certain. You were not finished.", exact: true })).toBeVisible();
      await page.getByRole("tab", { name: "Traces", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Why the Echo broke", exact: true })).toBeVisible();
      await expect(page.getByText(/Tilly used the principle behind/).first()).toBeVisible();
      await expect(page.getByText(/The Echo guards your public strategy/).first()).toBeVisible();
    }
    await descend(page, room);
  }
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-room", "12");
  await rescue(page, true);
  const guide = page.getByRole("region", { name: "Next step", exact: true });
  for (let turn = 0; turn < 16; turn++) {
    if (await guide.getByRole("heading", { name: "Room complete", exact: true }).isVisible()) break;
    const guided = guide.getByRole("button", { name: /^(Show the way to the stairs|Preview a turn at the stairs) →$/ });
    if (await guided.isVisible()) await guided.click();
    else { await page.getByText("Need an example? Compare complete plans", { exact: true }).click(); await page.getByRole("button", { name: /^01 / }).click(); }
    await commit(page);
  }
  await expect(guide.getByRole("heading", { name: "Room complete", exact: true })).toBeVisible();
  await descend(page, 12);
  await page.reload();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-room", "13");
});

test("removed and executed intentions never return when adding another action", async ({ page }) => {
  await begin(page);
  await preparedRescue(page);
  await page.getByRole("button", { name: "Remove step 2", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Remove step/ })).toHaveCount(3);
  await page.getByLabel("Add an action from another object").selectOption("distraction");
  await expect(page.getByRole("button", { name: /^Remove step/ })).toHaveCount(3);
  await expect(page.getByTestId("board-inspection")).toContainText("The Tithe Bell");
  await expect(page.getByRole("button", { name: "Execute the plan →", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add: Make noise", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Remove step/ })).toHaveCount(4);
  await expect(page.locator("li").filter({ has: page.getByRole("button", { name: /^Remove step/ }) })).not.toContainText(["Distract"]);
  await page.getByRole("button", { name: "Change", exact: true }).click();
  await rescue(page, false);
  await page.getByLabel("Inspect a character or object").selectOption("relay");
  await page.getByRole("button", { name: "Plan: Interrupt the report", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Remove step/ })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Execute the plan →", exact: true })).toBeEnabled();
});

test("editing pending AI words cancels the old reply and clarification preserves the draft", async ({ page }) => {
  let release: (() => void) | undefined;
  let calls = 0;
  await page.route("**/api/living-dungeon/mind", async route => {
    const request = route.request().postDataJSON() as MindRequest;
    calls++;
    if (calls === 1) await new Promise<void>(resolve => { release = resolve; });
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "fallback", binding: request.binding, plan: null, teaching: null, family: null, line: "Which guard did you mean?", reason: "clarification", usage: null }) });
  });
  await begin(page);
  const words = page.getByLabel("What are you trying to do?");
  await words.fill("Attack the guard.");
  await page.getByRole("button", { name: "Show a possible future ↗", exact: true }).click();
  await expect.poll(() => calls).toBe(1);
  await words.fill("Distract Gary and rescue Milo.");
  release!();
  await expect(page.getByText(/Which guard did you mean/)).toHaveCount(0);
  await page.getByRole("button", { name: "Show a possible future ↗", exact: true }).click();
  await expect(page.getByText(/Which guard did you mean/)).toBeVisible();
  await expect(words).toHaveValue("Distract Gary and rescue Milo.");
});

test("painted art loads and floor hit targets still match movement", async ({ page, isMobile }, testInfo) => {
  const artLoaded = Promise.all(["/living-dungeon/mind-atlas-v1.webp", "/dungeon/adventurer.webp", "/living-dungeon/milo-room-v1.webp", "/monsters/goblin-1-gary.webp", "/characters/milo-wrongturn-v1.png"].map(path => page.waitForResponse(response => response.url().endsWith(path) && response.ok())));
  await begin(page);
  await artLoaded;
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-art-version", "painted-room-2");
  await page.getByRole("button", { name: /Possibility Lens/ }).click();
  await expect(page.getByTestId("mind-board").getByText("GOBLIN", { exact: true })).toBeVisible();
  await expect(page.locator('[data-art="warden"]')).toHaveCount(0);
  await page.locator('[data-entity="guardian"]').click();
  await expect(page.getByRole("heading", { name: "Gary · Goblin", exact: true })).toBeVisible();
  const game = page.getByTestId("mind-game"), revision = Number(await game.getAttribute("data-revision"));
  const north = page.locator('[data-cell="1,6"]');
  if (isMobile) await north.tap(); else await north.click();
  await expect(game).toHaveAttribute("data-revision", String(revision));
  await commit(page);
  await expect(game).toHaveAttribute("data-revision", String(revision + 2));
  await page.locator('[data-entity="player"]').click();
  await expect(page.getByRole("heading", { name: "You", exact: true })).toBeVisible();
  await preparedRescue(page);
  await expect(page.getByRole("button", { name: "Execute the plan →", exact: true })).toBeEnabled();
  await page.getByTestId("mind-board").screenshot({ path: testInfo.outputPath("painted-plan.png") });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

for (const help of ["supplies", "silence"] as const) test(`Kevin's ${help} favour changes the room and persists`, async ({ page, isMobile }, testInfo) => {
  const { kevinJourney } = await import("../fixtures/mind-kevin");
  const { envelope } = await import("../../app/living-dungeon/mind/storage");
  const run = kevinJourney();
  await page.addInitScript(save => {
    if (!localStorage.getItem("delveworn:mind-beneath:v2")) localStorage.setItem("delveworn:mind-beneath:v2", save);
  }, JSON.stringify(envelope(run)));
  await page.goto("/living-dungeon/classic");
  const routes = page.getByRole("region", { name: "Kevin's supply routes" });
  await expect(routes.getByText("1 favour owed · earned by freeing him", { exact: true })).toBeVisible();
  const action = routes.getByRole("button", { name: help === "supplies" ? "Ask for a potion · 1 favour" : "Close the report route · 1 favour", exact: true });
  if (isMobile) await action.tap(); else await action.click();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", String(run.revision + 1));
  await expect(routes.getByText(/^Quartermaster Kevin repaid a favour:/)).toBeVisible();
  if (help === "silence") {
    await expect(page.getByTestId("mind-board").locator('[data-entity="relay"]')).toBeVisible();
    await page.getByLabel("Inspect a character or object").selectOption("relay");
    await expect(page.getByTestId("board-inspection")).toContainText("This report route is closed");
  }
  else await expect(page.getByLabel("Your resources")).toContainText(`POTIONS${run.player.potions + 1}`);
  await routes.screenshot({ path: testInfo.outputPath(`kevin-${help}.png`) });
  await page.reload();
  await expect(routes.getByText("0 favours owed · earned by freeing him", { exact: true })).toBeVisible();
  await expect(routes.getByRole("button")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("home and other mode links remain available", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "The Living Dungeon · Experimental", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your idea. A dungeon that answers.", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "ENTER THE LIVING DUNGEON", exact: true }).click();
  await expect(page.getByRole("heading", { name: "The Living Dungeon", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Continue your original expedition", exact: true }).click();
  await expect(page.getByRole("heading", { name: "The Mind Beneath.", exact: true })).toBeVisible();
});


test("next-step guide carries a new player through rescue, memory, exit and correction", async ({ page }) => {
  test.setTimeout(90000);
  await begin(page);
  const guide = page.getByRole("region", { name: "Next step", exact: true });
  await expect(page.getByRole("heading", { name: "How do we get Milo Wrongturn out?", exact: true })).toBeVisible();
  await expect(page.getByLabel("What are you trying to do?")).toBeVisible();
  await page.getByRole("button", { name: /^Start with the light/ }).click();
  await page.getByRole("button", { name: "Add freeing Milo Wrongturn →", exact: true }).click();
  await expect(guide.getByText("This is only a preview", { exact: true })).toBeVisible();
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "0");
  await expect(page.getByLabel("Map key")).toHaveCount(0);
  await page.getByRole("button", { name: /Possibility Lens/ }).click();
  await expect(page.getByLabel("Map key")).toContainText("Amber: witnesses can see you here");
  await commit(page);
  await expect(guide).toContainText("The rescue can become your own ability");
  await page.reload();
  await page.getByRole("button", { name: "Remember this rescue →", exact: true }).click();
  await expect(guide).toContainText("First room complete");
  await guide.getByRole("button", { name: "Show the way to the stairs →", exact: true }).click();
  await commit(page);
  await guide.getByRole("button", { name: "Continue to the next room →", exact: true }).click();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-room", "1");
  await page.getByRole("button", { name: "Adapt this rescue →", exact: true }).click();
  await commit(page);
  await descend(page, 1);
  await expect(guide).toContainText("Tilly misunderstood");
  await guide.getByRole("button", { name: "Correct the lesson →", exact: true }).click();
  await expect(page.getByRole("region", { name: "Choose your first action" })).toBeVisible();
  await page.getByRole("button", { name: "How to play", exact: true }).click();
  await expect(page.getByRole("heading", { name: "One room. One plan. Who saw it?", exact: true })).toBeVisible();
  const revision = await page.getByTestId("mind-game").getAttribute("data-revision");
  await page.locator("#mind-how-to > summary").press("ArrowDown");
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", revision!);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("an existing Norwegian memory resumes its approved plan in English", async ({ page }) => {
  const { createRun, transition } = await import("../../app/living-dungeon/mind/legacy-v2/engine");
  const { bind, hash } = await import("../../app/living-dungeon/mind/legacy-v2/protocol");
  let old = transition(createRun(31, "browser-legacy-memory"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  old = transition(old, { type: "commit", plan: { id: "old-approved-plan", name: "En mulig framtid", binding: bind(old), boundary: "none", steps: [{ verb: "WAIT" }, { verb: "WAIT" }] } });
  old = transition(old, { type: "step" });
  const data = { version: 2, rules: "mind-beneath-1", runId: old.runId, seed: old.seed, revision: old.revision, journal: old.journal };
  await page.addInitScript(save => localStorage.setItem("delveworn:mind-beneath:v2", save), JSON.stringify({ ...data, checksum: hash(data) }));
  await page.goto("/living-dungeon/classic");
  await expect(page.getByTestId("mind-game")).toHaveAttribute("lang", "en");
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", "3");
  await expect(page.getByRole("heading", { name: "The plan is paused", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continue here", exact: true }).click();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", "4");
  await expect(page.getByText("Saved on this device", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("delveworn:mind-beneath:v2")!).version)).toBe(6);
});


test("choosing a local preview cancels an older AI future at the same world revision", async ({ page }) => {
  let release: (() => void) | undefined;
  let received = false;
  await page.route("**/api/living-dungeon/mind", async route => {
    const request = route.request().postDataJSON() as MindRequest; received = true;
    await new Promise<void>(resolve => { release = resolve; });
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ source: "ai", binding: request.binding, plan: { id: "late", name: "The overwritten choice", binding: request.binding, boundary: "none", steps: [{ verb: "WAIT" }] }, teaching: null, family: null, line: "An old future.", reason: null, usage: null }) });
  });
  await begin(page);
  await expect(page.getByLabel("What are you trying to do?")).toBeVisible();
  await page.getByLabel("What are you trying to do?").fill("Think of an opening.");
  await page.getByRole("button", { name: "Show a possible future ↗", exact: true }).click();
  await expect.poll(() => received).toBe(true);
  await preparedRescue(page);
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", "1");
  release!();
  await expect(page.getByRole("heading", { name: "Create a hidden opening", exact: true })).toBeVisible();
  await expect(page.getByText("The overwritten choice", { exact: true })).not.toBeVisible();
  await commit(page);
  await expect(page.getByRole("button", { name: "Release ＋", exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "First room complete", exact: true })).toHaveCount(0);
  await expect(page.getByText("The rescue can become your own ability", { exact: true })).toBeVisible();
});
