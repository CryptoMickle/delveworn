import { expect, test, type Page, type Route } from "@playwright/test";
import { restoreSave, type Save } from "../../app/living-dungeon/journey/engine";
import { garyQuickProposal } from "../../app/living-dungeon/journey/quick-actions";
import { CAMPAIGN_SAVE_KEY, HEART_SAVE_KEY } from "../../app/living-dungeon/journey/save-keys";
import { newHeartSave } from "../../app/living-dungeon/journey/side-trip";
import { discoverySceneSave } from "../fixtures/discovery";
import { closePanel, openPanel } from "./journey-navigation";

async function savedJourney(page: Page): Promise<Save | null> {
  const text = await page.evaluate(key => localStorage.getItem(key), CAMPAIGN_SAVE_KEY);
  return text ? JSON.parse(text) : null;
}

async function committedTurns(page: Page): Promise<number> {
  return (await savedJourney(page))?.entries.length ?? 0;
}

const room = (page: Page) => page.getByRole("region", { name: "The room as it is now" });
const move = (page: Page, id: string) => page.getByRole("button").and(page.locator(`[data-quick-action="${id}"]`));
const conversation = (page: Page, who?: string) => page.getByRole("dialog", { name: who ? `Conversation with ${who}` : /^Conversation with / });
const dialogueEndpoint = "/api/living-dungeon/dialogue";

type DialogueRequest = {
  npcId: string;
  text: string;
  save: Save;
  history: { player: string; reply: string }[];
  requestId: string;
};

async function replyAsNpc(route: Route, prompt: DialogueRequest, reply: string) {
  const world = restoreSave(prompt.save);
  if (!world) throw new Error("A requested NPC reply requires a readable campaign save.");
  await route.fulfill({
    json: { speakerId: prompt.npcId, reply, requestId: prompt.requestId, runId: prompt.save.runId, revision: world.turn },
  });
}

async function closeConversation(page: Page) {
  const dialog = conversation(page);
  if (await dialog.isVisible()) {
    await dialog.getByRole("button", { name: "Back to room", exact: true }).click();
    await expect(dialog).toBeHidden();
  }
}

async function inspect(page: Page, id: string) {
  await closeConversation(page);
  await closePanel(page);
  const target = id === "stores-door"
    ? room(page).getByRole("button", { name: "Examine loading ramp", exact: true })
    : room(page).locator(`[data-scene-target="${id}"]`);
  await expect(target).toBeVisible();
  // Activate what the player chose, even when two small objects share the same
  // rendered footprint. Keyboard activation also exercises discoverable controls.
  await target.press("Enter");
}

async function touchPassage(page: Page, hasTouch: boolean, id: string, choiceName: RegExp) {
  const target = room(page).locator(`button[data-scene-target="${id}"]`);
  if (hasTouch) await target.tap();
  else await target.click();
  const choices = room(page).getByRole("group", { name: "Choose what to inspect" });
  if (await choices.isVisible()) {
    const choice = choices.getByRole("button", { name: choiceName });
    if (hasTouch) await choice.tap();
    else await choice.click();
  }
}

async function chooseMove(page: Page, id: string) {
  const turns = await committedTurns(page);
  const button = move(page, id);
  await expect(button).toBeEnabled();
  await button.click();
  await expect.poll(() => committedTurns(page)).toBe(turns + 1);
  await closeConversation(page);
  const done = page.getByLabel("Room playback").getByRole("button", { name: "Done", exact: true });
  if (await done.isVisible()) {
    await done.click({ timeout: 1_500 }).catch(async error => {
      // Playback can finish naturally while Playwright waits for this button.
      if (await done.isVisible()) throw error;
    });
  }
  await expect(page.locator("[data-quick-action]:visible")).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const random = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = new Proxy(random, {
      apply(target, receiver, [array]) {
        if (array instanceof Uint32Array) {
          array.fill(0);
          return array;
        }
        return Reflect.apply(target, receiver, [array]);
      },
    });
  });
});

test("Living Dungeon lets players discover local actions by inspecting people and supplies", async ({ page }) => {
  const olderSave = JSON.stringify({ ...newHeartSave(), runId: "preserved-before-quick-actions" });
  await page.addInitScript(({ key, olderSave }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, olderSave);
  }, { key: HEART_SAVE_KEY, olderSave });
  const networkActions: string[] = [];
  await page.route("**/api/living-dungeon/**", route => {
    networkActions.push(new URL(route.request().url()).pathname);
    return route.abort();
  });

  await page.goto("/living-dungeon");
  await expect(room(page)).toBeVisible();
  await expect(page.locator("[data-quick-action]:visible")).toHaveCount(0);

  await inspect(page, "milo");
  await expect(conversation(page, "Milo Wrongturn")).toBeVisible();
  await expect(move(page, "gary-release")).toBeHidden();
  await expect.poll(() => committedTurns(page)).toBe(0);

  await inspect(page, "gary");
  await expect(conversation(page, "Gary")).toBeVisible();
  await expect(conversation(page, "Gary").getByText(/Promise to return it before you leave/)).toBeVisible();
  await closeConversation(page);
  await expect(move(page, "gary-release")).toBeHidden();

  await inspect(page, "gary");
  await chooseMove(page, "gary-release");
  await expect(page.locator("[data-campaign-status]").getByRole("status")).toContainText(/keeps the key|you can keep the key/i);
  await inspect(page, "gary");
  await chooseMove(page, "open-door");
  await openPanel(page, "travel");
  await page.getByRole("group", { name: /Travel to Kevin’s Stores/ }).getByRole("button", { name: /Kevin’s Stores/ }).click();
  await expect.poll(() => committedTurns(page)).toBe(3);

  await inspect(page, "kevin");
  await expect(move(page, "borrow-hammer")).toContainText(/return/i);
  await chooseMove(page, "borrow-hammer");
  await inspect(page, "stores-door");
  await expect(move(page, "repair-stores-door-stores-boards")).toBeHidden();
  await inspect(page, "stores-boards");
  await chooseMove(page, "take-stores-boards");
  await inspect(page, "stores-door");
  await expect(page.getByText(/The fitted part stays here/)).toBeVisible();
  await chooseMove(page, "repair-stores-door-stores-boards");

  await inspect(page, "kevin");
  await expect(page.getByRole("button", { name: "Accept the thank-you hammer" })).toBeHidden();
  await chooseMove(page, "return-hammer");
  await inspect(page, "kevin");
  const gift = page.getByRole("button", { name: "Accept the thank-you hammer" });
  await expect(gift).toBeVisible();
  const turnsBeforeGift = await committedTurns(page);
  await gift.click();
  await expect.poll(() => committedTurns(page)).toBe(turnsBeforeGift + 1);

  const final = await savedJourney(page);
  expect(final).not.toBeNull();
  const world = final && restoreSave(final);
  expect(world?.room).toBe(1);
  expect(world?.things.find(thing => thing.id === "milo")?.tags).not.toContain("bound");
  expect(world?.things.find(thing => thing.id === "stores-door")?.tags).not.toContain("broken");
  expect(world?.things.find(thing => thing.id === "hammer")?.place).toBe("player");
  expect(world?.living?.debts).toEqual(expect.arrayContaining([expect.objectContaining({
    person: "kevin", condition: "return-item", item: "hammer", status: "kept",
  })]));
  expect(world?.living?.gifts?.hammer?.from).toBe("kevin");

  await page.reload();
  await expect(room(page)).toBeVisible();
  await expect(page.locator("[data-quick-action]:visible")).toHaveCount(0);
  expect(await savedJourney(page)).toEqual(final);
  expect(await page.evaluate(key => localStorage.getItem(key), HEART_SAVE_KEY)).toBe(olderSave);
  expect(networkActions).toEqual([]);
});

test("selecting Gary opens a close portrait conversation and keeps his reply in view", async ({ page, hasTouch }) => {
  const networkActions: string[] = [];
  await page.route("**/api/living-dungeon/**", route => {
    networkActions.push(new URL(route.request().url()).pathname);
    return route.abort();
  });
  await page.goto("/living-dungeon");
  await expect(room(page)).toBeVisible();
  const before = await savedJourney(page);
  const gary = room(page).locator('[data-scene-target="gary"]');
  const dialog = conversation(page, "Gary");
  await expect(dialog).toBeHidden();

  if (hasTouch) await gary.tap();
  else await gary.press("Enter");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("img", { name: "Portrait of Gary", exact: true })).toBeVisible();
  await expect.poll(() => dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
  expect(await savedJourney(page)).toEqual(before);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(gary).toBeFocused();

  await gary.press("Enter");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Back to room", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(gary).toBeFocused();
  expect(await savedJourney(page)).toEqual(before);
  await expect(page.locator("[data-quick-action]:visible")).toHaveCount(0);

  await gary.press("Enter");
  await expect(dialog).toBeVisible();
  await dialog.locator('button[data-quick-action="gary-release"]').click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("status")).toContainText(/keeps the key|you can keep the key/i);
  await expect.poll(() => committedTurns(page)).toBe(1);
  await closeConversation(page);
  await expect(gary).toBeFocused();
  expect(networkActions).toEqual([]);
});

test("touching the Watch Room gate shows its blocker and travels directly once open", async ({ page, hasTouch }) => {
  const calls: string[] = [];
  await page.route("**/api/living-dungeon/**", route => {
    calls.push(new URL(route.request().url()).pathname);
    return route.abort();
  });
  await page.goto("/living-dungeon");
  await expect(room(page)).toBeVisible();
  const before = await savedJourney(page);
  const destinations = page.getByRole("region", { name: "Passage destinations" });
  const onward = destinations.getByRole("button", { name: "Go to Kevin’s Stores", exact: true });
  const gate = /^Inspect .*?(door|gate)$/i;
  await expect(destinations).toBeHidden();
  await touchPassage(page, hasTouch, "door", gate);
  await expect(onward).toHaveAccessibleDescription(/Opening a watched gate.*win the watcher’s help/i);
  await expect(onward).toBeDisabled();
  expect(await savedJourney(page)).toEqual(before);

  await inspect(page, "gary");
  await chooseMove(page, "gary-release");
  await inspect(page, "gary");
  await chooseMove(page, "open-door");
  await touchPassage(page, hasTouch, "door", gate);
  await expect(onward).toBeEnabled();
  if (hasTouch) await onward.tap();
  else await onward.click();
  await expect.poll(async () => {
    const save = await savedJourney(page);
    return save && restoreSave(save)?.room;
  }).toBe(1);
  await expect.poll(() => committedTurns(page)).toBe(3);
  expect(calls).toEqual([]);
});

test("the optional stairs and their return passage work directly in room view", async ({ page, hasTouch }) => {
  const initial = discoverySceneSave("opening");
  await page.addInitScript(({ key, initial }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(initial));
  }, { key: CAMPAIGN_SAVE_KEY, initial });
  const calls: string[] = [];
  await page.route("**/api/living-dungeon/**", route => {
    calls.push(new URL(route.request().url()).pathname);
    return route.abort();
  });
  await page.goto("/living-dungeon?view=room");
  const immersive = page.locator('[data-room-mode="immersive"]');
  await expect(immersive).toBeVisible();
  const destinations = immersive.getByRole("region", { name: "Passage destinations" });
  await touchPassage(page, hasTouch, "discovery-stairs", /^Inspect .*stairs/i);
  const down = destinations.getByRole("button", { name: /^Go to (the )?undercroft$/i });
  await expect(down).toBeEnabled();
  if (hasTouch) await down.tap();
  else await down.click();
  const current = async () => {
    const save = await savedJourney(page);
    return save && restoreSave(save);
  };
  await expect.poll(async () => (await current())?.room).toBe(12);
  expect((await current())?.miloWaiting?.room).toBe(0);

  await touchPassage(page, hasTouch, "undercroft-return", /^Inspect .*?(stairs|return)/i);
  const up = destinations.getByRole("button", { name: /^Go to (the )?watch room$/i });
  await expect(up).toBeEnabled();
  if (hasTouch) await up.tap();
  else await up.click();
  await expect.poll(async () => (await current())?.room).toBe(0);
  expect((await current())?.things.find(thing => thing.id === "milo")?.tags).toContain("bound");
  expect(await committedTurns(page)).toBe(initial.entries.length + 2);
  expect(calls).toEqual([]);
});

test("portrait chat exchanges turns with the selected NPC and keeps their conversations separate", async ({ page }) => {
  const firstLine = "Who checks your key at the end of the night?";
  const firstReply = "The watch captain checks it at dawn.";
  const secondLine = "What happens if the captain arrives late?";
  const secondReply = "Then I stay right here until the next watch.";
  const miloLine = "Milo, what does your map tell us about this room and the route ahead?";
  const miloReply = "I was sketching the passage in my mapbook.";
  const calls: DialogueRequest[] = [];
  const unexpected: string[] = [];
  let startReply = () => {};
  const firstPending = new Promise<void>(resolve => { startReply = resolve; });
  await page.route("**/api/living-dungeon/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path !== dialogueEndpoint) {
      unexpected.push(path);
      await route.abort();
      return;
    }
    const prompt: DialogueRequest = route.request().postDataJSON();
    calls.push(prompt);
    if (prompt.text === firstLine) await firstPending;
    const reply = prompt.npcId === "milo" ? miloReply : prompt.text === firstLine ? firstReply : secondReply;
    await replyAsNpc(route, prompt, reply);
  });
  try {
    await page.goto("/living-dungeon");
    await expect(room(page)).toBeVisible();
    const before = await savedJourney(page);
    await inspect(page, "gary");
    const gary = conversation(page, "Gary");
    const editor = gary.getByRole("textbox", { name: "Talk to Gary", exact: true });
    const send = gary.getByRole("button", { name: "Send", exact: true });
    const transcript = gary.getByRole("log", { name: "Conversation transcript" });
    await expect(editor).toBeVisible();
    await expect(send).toBeDisabled();
    await editor.fill(firstLine);
    await send.click();
    await expect(gary.getByText("Gary is thinking…", { exact: true })).toBeVisible();
    await expect(send).toBeDisabled();
    await expect.poll(() => calls.length).toBe(1);
    startReply();
    await expect(transcript.locator("strong")).toHaveText(["You", "Gary"]);
    await expect(transcript.locator("p > span")).toHaveText([firstLine, firstReply]);

    await editor.fill(secondLine);
    await send.click();
    await expect(transcript.locator("strong")).toHaveText(["You", "Gary", "You", "Gary"]);
    await expect(transcript.locator("p > span")).toHaveText([firstLine, firstReply, secondLine, secondReply]);
    expect(calls[0]).toMatchObject({ npcId: "gary", text: firstLine, history: [] });
    expect(calls[1]).toMatchObject({ npcId: "gary", text: secondLine, history: [{ player: firstLine, reply: firstReply }] });

    await inspect(page, "milo");
    const milo = conversation(page, "Milo Wrongturn");
    await expect(milo.getByText(firstReply, { exact: true })).toBeHidden();
    await expect(milo.getByRole("textbox", { name: "Talk to Milo Wrongturn", exact: true })).toHaveValue("");
    expect(calls).toHaveLength(2);
    await milo.getByRole("button", { name: "Ask Milo about the route", exact: true }).click();
    const miloTranscript = milo.getByRole("log", { name: "Conversation transcript" });
    await expect(miloTranscript.locator("strong")).toHaveText(["You", "Milo Wrongturn"]);
    await expect(miloTranscript.locator("p > span")).toHaveText([miloLine, miloReply]);
    expect(calls[2]).toMatchObject({ npcId: "milo", text: miloLine, history: [] });

    await inspect(page, "gary");
    await expect(transcript.getByText(secondReply, { exact: true })).toBeVisible();
    await expect(transcript.getByText(miloReply, { exact: true })).toBeHidden();
    expect(calls).toHaveLength(3);
    expect(new Set(calls.map(call => call.requestId)).size).toBe(3);
    expect(await savedJourney(page)).toEqual(before);
    expect(unexpected).toEqual([]);
  } finally {
    startReply();
  }
});

test("each NPC keeps the 12 most recent exchanges after its portrait closes", async ({ page }) => {
  const exchanges = Array.from({ length: 14 }, (_, index) => ({
    player: `Watch question ${index + 1}`,
    reply: `Watch answer ${index + 1}`,
  }));
  const calls: DialogueRequest[] = [];
  const miloLine = "What did you find here?";
  const miloReply = "I found my way to the Watch Room.";
  await page.route(`**${dialogueEndpoint}`, async route => {
    const prompt: DialogueRequest = route.request().postDataJSON();
    calls.push(prompt);
    const reply = prompt.npcId === "gary" ? exchanges.find(pair => pair.player === prompt.text)?.reply : miloReply;
    if (!reply) throw new Error("Unexpected portrait chat prompt.");
    await replyAsNpc(route, prompt, reply);
  });

  await page.goto("/living-dungeon");
  await expect(room(page)).toBeVisible();
  const before = await savedJourney(page);
  await inspect(page, "gary");
  const gary = conversation(page, "Gary");
  const editor = gary.getByRole("textbox", { name: "Talk to Gary", exact: true });
  const send = gary.getByRole("button", { name: "Send", exact: true });
  const log = gary.getByRole("log", { name: "Conversation transcript" });
  const messages = log.locator("p > span");
  for (const [index, pair] of exchanges.slice(0, 13).entries()) {
    await editor.fill(pair.player);
    await send.click();
    await expect(messages.last()).toHaveText(pair.reply);
    expect(calls[index]).toMatchObject({ npcId: "gary", text: pair.player, history: exchanges.slice(0, index) });
  }
  const retained = exchanges.slice(1, 13);
  const retainedMessages = retained.flatMap(pair => [pair.player, pair.reply]);
  await expect(messages).toHaveText(retainedMessages);

  await inspect(page, "milo");
  const milo = conversation(page, "Milo Wrongturn");
  const miloMessages = milo.getByRole("log", { name: "Conversation transcript" }).locator("p > span");
  await expect(miloMessages).toHaveCount(0);
  await milo.getByRole("textbox", { name: "Talk to Milo Wrongturn", exact: true }).fill(miloLine);
  await milo.getByRole("button", { name: "Send", exact: true }).click();
  await expect(miloMessages).toHaveText([miloLine, miloReply]);
  expect(calls.at(-1)).toMatchObject({ npcId: "milo", text: miloLine, history: [] });
  await inspect(page, "gary");
  await expect(messages).toHaveText(retainedMessages);
  const next = exchanges[13];
  await editor.fill(next.player);
  await send.click();
  await expect(messages.last()).toHaveText(next.reply);
  expect(calls.at(-1)).toMatchObject({ npcId: "gary", text: next.player, history: retained });
  expect(calls).toHaveLength(15);
  expect(await savedJourney(page)).toEqual(before);
});

test("closing an NPC chat cancels its late reply and restores its own draft on reopen", async ({ page }) => {
  const line = "Is anyone expecting you on the next watch?";
  const lateReply = "The captain should be along in a minute.";
  let releaseReply = () => {};
  const pending = new Promise<void>(resolve => { releaseReply = resolve; });
  let requested = false;
  let delivered = false;
  let cancelled = false;
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("requestfailed", request => {
    if (new URL(request.url()).pathname === dialogueEndpoint) cancelled = true;
  });
  await page.route(`**${dialogueEndpoint}`, async route => {
    const prompt: DialogueRequest = route.request().postDataJSON();
    expect(prompt).toMatchObject({ npcId: "gary", text: line, history: [] });
    requested = true;
    await pending;
    try {
      await replyAsNpc(route, prompt, lateReply);
    } catch (error) {
      if (!cancelled) throw error;
    } finally {
      delivered = true;
    }
  });
  try {
    await page.goto("/living-dungeon");
    await expect(room(page)).toBeVisible();
    const before = await savedJourney(page);
    await inspect(page, "gary");
    const gary = conversation(page, "Gary");
    const editor = gary.getByRole("textbox", { name: "Talk to Gary", exact: true });
    await editor.fill(line);
    await gary.getByRole("button", { name: "Send", exact: true }).click();
    await expect.poll(() => requested).toBe(true);

    await inspect(page, "milo");
    const milo = conversation(page, "Milo Wrongturn");
    await expect(milo.getByRole("textbox", { name: "Talk to Milo Wrongturn", exact: true })).toHaveValue("");
    releaseReply();
    await expect.poll(() => delivered).toBe(true);
    await expect.poll(() => cancelled).toBe(true);
    await expect(milo.getByText(lateReply, { exact: true })).toBeHidden();

    await inspect(page, "gary");
    await expect(editor).toHaveValue(line);
    await expect(gary.getByRole("button", { name: "Send", exact: true })).toBeEnabled();
    await expect(gary.getByText(lateReply, { exact: true })).toBeHidden();
    expect(await savedJourney(page)).toEqual(before);
    expect(errors).toEqual([]);
  } finally {
    releaseReply();
  }
});

test("closing a character action prevents a late reply and keeps the typed action draft", async ({ page }) => {
  let releaseReply = () => {};
  const replyDelay = new Promise<void>(resolve => { releaseReply = resolve; });
  let received = false;
  let delivered = false;
  let cancelled = false;
  const errors: string[] = [];
  const endpoint = "**/api/living-dungeon/journey";
  page.on("pageerror", error => errors.push(error.message));
  page.on("requestfailed", request => {
    if (request.url().endsWith("/api/living-dungeon/journey")) cancelled = true;
  });
  await page.route(endpoint, async route => {
    const body = route.request().postDataJSON();
    const world = restoreSave(body.save);
    const proposal = world && garyQuickProposal(world, "release");
    expect(proposal).not.toBeNull();
    expect(body.conversation.selected).toBe("gary");
    received = true;
    await replyDelay;
    try {
      await route.fulfill({ json: {
        source: "ai", proposal, runId: body.save.runId, revision: world!.turn,
        requestId: body.requestId, firstAction: body.text, queuedActions: [],
      } });
    } catch (error) {
      if (!cancelled) throw error;
    } finally {
      delivered = true;
    }
  });
  try {
    await page.goto("/living-dungeon");
    await expect(room(page)).toBeVisible();
    const before = await savedJourney(page);
    await inspect(page, "gary");
    const dialog = conversation(page, "Gary");
    await dialog.getByRole("button", { name: "Try a different action", exact: true }).click();
    const draft = "Gary, will you leave your post long enough to undo Milo’s chain?";
    await dialog.getByLabel("Describe your action and what you hope it will do.").fill(draft);
    await dialog.getByRole("button", { name: "Try this", exact: true }).click();
    await expect.poll(() => received).toBe(true);

    await closeConversation(page);
    await inspect(page, "milo");
    const milo = conversation(page, "Milo Wrongturn");
    await expect(milo).toBeVisible();
    releaseReply();
    await expect.poll(() => delivered).toBe(true);
    await expect.poll(() => cancelled).toBe(true);
    await expect(milo.getByRole("status")).toBeEmpty();
    expect(await savedJourney(page)).toEqual(before);

    await closeConversation(page);
    await openPanel(page, "rook");
    await expect(page.getByLabel("Describe your action and what you hope it will do.")).toHaveValue(draft);
    expect(errors).toEqual([]);
  } finally {
    releaseReply();
  }
});

test("an unavailable interpreter preserves the draft and leaves inspected actions playable", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/living-dungeon/**", route => {
    if (!route.request().url().endsWith("/journey")) return route.abort();
    requests++;
    return route.fulfill({ status: 503, body: "Unavailable in this test" });
  });

  await page.goto("/living-dungeon");
  await expect(room(page)).toBeVisible();
  const initial = await savedJourney(page);
  await openPanel(page, "rook");
  const idea = "Ask Gary who counts the key after his shift.";
  const editor = page.getByLabel("Describe your action and what you hope it will do.");
  await editor.fill(idea);
  await page.getByRole("button", { name: "Try this", exact: true }).click();
  await expect(page.getByRole("heading", { name: "No reply this time" })).toBeVisible();
  await expect(editor).toHaveValue(idea);
  expect(await savedJourney(page)).toEqual(initial);

  await inspect(page, "gary");
  await chooseMove(page, "gary-release");
  expect(requests).toBe(1);
});

test("combat choices appear after an actual confrontation and work locally", async ({ page }) => {
  const networkActions: string[] = [];
  await page.route("**/api/living-dungeon/**", route => {
    networkActions.push(new URL(route.request().url()).pathname);
    return route.abort();
  });
  await page.goto("/living-dungeon");
  await expect(room(page)).toBeVisible();
  const combat = page.locator("[data-combat-moves]");
  await expect(combat).toBeHidden();

  await inspect(page, "gary");
  await page.getByRole("button", { name: "Attack Gary", exact: true }).click();
  await expect(combat).toBeVisible();
  await expect(combat).toContainText(/Gary[\s\S]+HP/);

  for (const action of ["guard", "disarm"]) {
    const before = await committedTurns(page);
    const button = combat.locator(`[data-quick-action="${action}"]`);
    await expect(button).toBeEnabled();
    await button.click();
    await expect.poll(() => committedTurns(page)).toBe(before + 1);
  }
  expect(networkActions).toEqual([]);
});
