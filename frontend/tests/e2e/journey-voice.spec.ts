import { test, expect, type Page } from "@playwright/test";
import { SAVE_KEY, GUIDE_SAVE_KEY, restoreSave } from "../../app/living-dungeon/journey/engine";
import { proposal, effect } from "../fixtures/journey";
const bell = proposal([effect({ kind: "move", target: "bell", place: "player" })], { understanding: "Pick up the brass bell." });
const bubble = (page: Page) => page.getByRole("complementary", { name: "Speak with Tilly" });
async function setup(page: Page, mode: "normal" | "denied" | "pending" = "normal") {
  await page.addInitScript(({ mode, mainKey }) => {
    localStorage.setItem(mainKey, "untouched-expedition");
    const state = { started: 0, stopped: 0, played: 0, stoppedAudio: 0, speechRequests: 0, speechCancelled: 0, release: () => {} };
    Object.assign(window, { voiceTest: state });
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: async () => {
      state.started++;
      if (mode === "denied") throw new DOMException("denied", "NotAllowedError");
      if (mode === "pending") await new Promise<void>(resolve => { state.release = resolve; });
      return { getTracks: () => [{ stop() { state.stopped++; } }] };
    } } });
    class Recorder {
      static isTypeSupported() { return true; }
      state = "inactive"; mimeType = "audio/mp4";
      ondataavailable?: (event: { data: Blob }) => void; onstop?: () => void;
      start() { this.state = "recording"; }
      stop() { this.state = "inactive"; queueMicrotask(() => { this.ondataavailable?.({ data: new Blob([new Uint8Array(96)], { type: this.mimeType }) }); this.onstop?.(); }); }
    }
    Object.defineProperty(window, "MediaRecorder", { configurable: true, value: Recorder });
    const start = AudioBufferSourceNode.prototype.start, stop = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start = function(...args) { if ((this.buffer?.length ?? 0) > 1) state.played++; return start.apply(this, args); };
    AudioBufferSourceNode.prototype.stop = function(...args) { state.stoppedAudio++; return stop.apply(this, args); };
    const original = window.fetch.bind(window);
    window.fetch = async (url, init) => {
      if (String(url) !== "/api/living-dungeon/speak") return original(url, init);
      state.speechRequests++;
      const pcm = new Uint8Array(48000); const view = new DataView(pcm.buffer);
      for (let i = 0; i < 24000; i++) view.setInt16(i * 2, Math.sin(i / 20) * 2000, true);
      return new Response(new ReadableStream<Uint8Array>({
        start(output) {
          output.enqueue(pcm);
          const timer = setTimeout(() => { try { output.enqueue(pcm); output.close(); } catch {} }, 2500);
          init?.signal?.addEventListener("abort", () => { state.speechCancelled++; clearTimeout(timer); try { output.error(new Error("aborted")); } catch {} }, { once: true });
        },
      }), { headers: { "content-type": "audio/pcm" } });
    };
  }, { mode, mainKey: SAVE_KEY });
  await page.route("**/api/living-dungeon/transcribe", route => route.fulfill({ json: { text: "Pick up the brass bell." } }));
  await page.route("**/api/living-dungeon/journey", route => {
    const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    return route.fulfill({ json: { source: "ai", proposal: bell, message: "", runId: world.runId, revision: world.turn, requestId: body.requestId } });
  });
}
const metrics = (page: Page) => page.evaluate(() => (window as unknown as { voiceTest: { started: number; stopped: number; played: number; stoppedAudio: number; speechRequests: number; speechCancelled: number; release: () => void } }).voiceTest);
async function open(page: Page) { await page.goto("/living-dungeon/learn", { waitUntil: "networkidle" }); await page.getByRole("button", { name: "Speak with Tilly", exact: true }).click(); }
async function send(page: Page) { await bubble(page).getByRole("button", { name: "Start talking", exact: true }).click(); await expect(bubble(page).getByText("Listening", { exact: true })).toBeVisible(); await expect(bubble(page).getByRole("region", { name: "Tilly voice conversation" })).toHaveAttribute("data-voice-state", "listening"); await bubble(page).getByRole("button", { name: "Send to Tilly", exact: true }).click(); }

test("voice streams before completion, keeps the room visible and only acts after confirmation", async ({ page }, info) => {
  await setup(page); await open(page);
  expect((await metrics(page)).started).toBe(0); // Opening is not microphone consent.
  await send(page);
  await expect(bubble(page).getByText("Proposed · not yet tried", { exact: true })).toBeVisible();
  await expect.poll(async () => (await metrics(page)).played).toBeGreaterThan(0);
  await expect(bubble(page).getByRole("button", { name: "Stop voice", exact: true })).toBeVisible();
  await expect(bubble(page).getByRole("region", { name: "Tilly voice conversation" })).toHaveAttribute("data-voice-state", "speaking");
  await expect(bubble(page).getByText(/Here’s the idea/)).not.toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
  await page.screenshot({ path: info.outputPath("voice-proposal.png") });
  await bubble(page).getByRole("button", { name: "Try it · 1 turn", exact: true }).click();
  await expect(bubble(page).getByRole("region", { name: "Tilly voice conversation" })).toHaveCount(0);
  await expect(page.getByLabel("Room action", { exact: true })).toBeVisible();
  await expect.poll(async () => (await metrics(page)).speechRequests).toBe(2);
  await page.screenshot({ path: info.outputPath("voice-room-action.png") });
  await page.getByRole("button", { name: "Speak with Tilly", exact: true }).click();
  await expect(bubble(page).getByText("What actually happened", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Room outcome")).toContainText("bell");
  expect(restoreSave(JSON.parse((await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY))!))!.turn).toBe(1);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("untouched-expedition");
  expect((await metrics(page)).stopped).toBeGreaterThan(0);
  await expect.poll(async () => (await metrics(page)).speechRequests).toBe(2);
  await page.screenshot({ path: info.outputPath("voice-outcome.png") });
  await bubble(page).getByRole("button", { name: "Close Tilly’s voice conversation", exact: true }).click();
  await expect.poll(async () => (await metrics(page)).speechCancelled).toBeGreaterThan(0);
  expect((await metrics(page)).stoppedAudio).toBeGreaterThan(0);
});

test("closing during a delayed interpretation prevents a late spoken reply", async ({ page }) => {
  await setup(page); let release!: () => void;
  await page.route("**/api/living-dungeon/journey", async route => {
    const b = route.request().postDataJSON(), w = restoreSave(b.save)!;
    await new Promise<void>(resolve => { release = resolve; });
    await route.fulfill({ json: { source: "ai", proposal: bell, revision: w.turn, runId: w.runId, requestId: b.requestId } }).catch(() => {});
  });
  await open(page); await send(page); await expect(bubble(page).getByText("Tilly is considering your idea…")).toBeVisible();
  await expect.poll(() => Boolean(release)).toBe(true);
  await bubble(page).getByRole("button", { name: "Close Tilly’s voice conversation" }).click(); release();
  await page.getByRole("button", { name: "Speak with Tilly" }).click();
  await expect(bubble(page).getByRole("button", { name: "Speak again", exact: true })).toBeVisible();
  expect((await metrics(page)).speechRequests).toBe(0);
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
});

test("denied microphone offers typing, and closing pending permission stops a late stream", async ({ page }) => {
  await setup(page, "denied"); await open(page); await bubble(page).getByRole("button", { name: "Start talking" }).click();
  await expect(bubble(page).getByRole("alert")).toContainText("Microphone access was not allowed");
  await bubble(page).getByRole("button", { name: "Write instead" }).click();
  await expect(page.getByLabel("Describe your action and what you hope it will do.")).toBeFocused();
  expect((await metrics(page)).speechRequests).toBe(0);
});

test("abandoned microphone permission cannot start recording later", async ({ page }) => {
  await setup(page, "pending"); await open(page); await bubble(page).getByRole("button", { name: "Start talking" }).click();
  await expect(bubble(page).getByText("Allow microphone access to begin…")).toBeVisible();
  await bubble(page).getByRole("button", { name: "Close Tilly’s voice conversation" }).click();
  await page.evaluate(() => (window as unknown as { voiceTest: { release: () => void } }).voiceTest.release());
  await expect.poll(async () => (await metrics(page)).stopped).toBeGreaterThan(0);
  expect((await metrics(page)).speechRequests).toBe(0);
});

test("voice controls fit a narrow phone without a keyboard or horizontal overflow", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 }); await setup(page); await open(page);
  await expect(bubble(page).getByRole("button", { name: "Start talking" })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.screenshot({ path: info.outputPath("voice-intro-320.png") });
  await send(page); await expect(bubble(page).getByRole("button", { name: "Try it · 1 turn" })).toBeInViewport();
  await page.screenshot({ path: info.outputPath("voice-review-320.png") });
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("TEXTAREA");
  await bubble(page).getByText("Read reply", { exact: true }).click();
  await expect(bubble(page).getByText(/Here’s the idea/)).toBeVisible();
  await page.setViewportSize({ width: 667, height: 320 });
  await expect(bubble(page).getByRole("button", { name: "Close Tilly’s voice conversation" })).toBeInViewport({ ratio: 1 });
  await bubble(page).getByRole("button", { name: "Try it · 1 turn" }).scrollIntoViewIfNeeded();
  await expect(bubble(page).getByRole("button", { name: "Try it · 1 turn" })).toBeInViewport({ ratio: .99 }); // Allow subpixel rounding at the scroll edge.
  await page.screenshot({ path: info.outputPath("voice-landscape.png") });
});

test("voice failure keeps the proposal readable and a clarification cannot be executed", async ({ page }) => {
  await setup(page);
  await page.addInitScript(() => {
    const original = fetch.bind(window);
    window.fetch = (url, init) => String(url) === "/api/living-dungeon/speak" ? Promise.resolve(Response.json({ code: "voice_unavailable" }, { status: 503 })) : original(url, init);
  });
  await page.route("**/api/living-dungeon/journey", route => {
    const b = route.request().postDataJSON(), w = restoreSave(b.save)!;
    return route.fulfill({ json: { source: "ai", proposal: { ...bell, status: "clarify", effects: [], reason: "Which object would you like to use?" }, revision: w.turn, runId: w.runId, requestId: b.requestId } });
  });
  await open(page); await send(page);
  await expect(bubble(page).getByText(/Which object would you like to use\?/)).toBeVisible();
  await expect(bubble(page).getByRole("alert")).toContainText("still read");
  await expect(bubble(page).getByRole("button", { name: "Try it · 1 turn" })).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
});

test("a typed plan can be heard without granting microphone access", async ({ page }) => {
  await setup(page); await open(page); await bubble(page).getByRole("button", { name: "Write instead" }).click();
  await page.getByLabel("Describe your action and what you hope it will do.").fill("Pick up the brass bell.");
  await page.getByRole("button", { name: "Consider my idea", exact: true }).click();
  await expect(page.getByRole("button", { name: "Try it · 1 turn", exact: true })).toBeVisible();
  if (await page.getByRole("button", { name: "Close panel", exact: true }).isVisible()) await page.getByRole("button", { name: "Close panel", exact: true }).click();
  await page.getByRole("button", { name: "Speak with Tilly" }).click();
  await bubble(page).getByRole("button", { name: "Listen", exact: true }).click();
  await expect.poll(async () => (await metrics(page)).played).toBeGreaterThan(0);
  expect((await metrics(page)).started).toBe(0);
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
});

test("a combat suggestion explains health risk instead of claiming there is a promise", async ({ page }) => {
  const { combatProposal } = await import("../../app/living-dungeon/journey/combat");
  await setup(page);
  await page.route("**/api/living-dungeon/journey", route => {
    const b = route.request().postDataJSON(), w = restoreSave(b.save)!;
    return route.fulfill({ json: { source: "ai", proposal: combatProposal("strike", "gary"), revision: w.turn, runId: w.runId, requestId: b.requestId } });
  });
  await open(page); await send(page);
  await expect(bubble(page).getByText("Someone could be hurt on this turn. Check the health changes before acting.")).toBeVisible();
  await expect(bubble(page).getByRole("button", { name: "Try it · 1 turn" })).toHaveCount(0);
  await bubble(page).getByRole("button", { name: "Check the details", exact: true }).click();
  await expect(page.getByRole("button", { name: "Try it · 1 turn", exact: true })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
});


test("the portrait stops on Escape, restores focus and respects reduced motion", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 }); await setup(page); await open(page);
  await expect(bubble(page).getByRole("button", { name: "Start talking", exact: true })).toBeFocused();
  await bubble(page).getByRole("button", { name: "Start talking", exact: true }).click();
  const portrait = bubble(page).getByRole("button", { name: "Send to Tilly", exact: true }).getByRole("img", { name: "Tilly", exact: true });
  await expect(portrait).toBeVisible();
  await expect.poll(() => portrait.evaluate(el => getComputedStyle(el).animationName)).not.toBe("none");
  await page.screenshot({ path: info.outputPath("tilly-listening.png") });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => portrait.evaluate(el => getComputedStyle(el).animationName)).toBe("none");
  await page.keyboard.press("Escape");
  await expect(bubble(page).getByRole("button", { name: "Speak with Tilly", exact: true })).toBeFocused();
  expect((await metrics(page)).stopped).toBeGreaterThan(0);
  expect((await metrics(page)).speechRequests).toBe(0);
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
});

test("a throttled follow-up keeps the recording, separates the previous outcome and retries without another microphone capture", async ({page}, info) => {
  await setup(page); await open(page); await send(page);
  await bubble(page).getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
  await page.getByRole("button",{name:"Speak with Tilly",exact:true}).click();
  await expect(bubble(page).getByRole("button",{name:"Stop voice",exact:true})).toBeVisible();
  await bubble(page).getByRole("button",{name:"Stop voice",exact:true}).click();
  const saved = await page.evaluate(key=>localStorage.getItem(key), GUIDE_SAVE_KEY);
  let attempts=0;
  await page.evaluate(() => {
    const original = window.fetch.bind(window), recordings: Blob[] = [];
    Object.assign(window, { retryRecordings: recordings });
    window.fetch = (url, init) => {
      if (String(url) === "/api/living-dungeon/transcribe") recordings.push(init?.body as Blob);
      return original(url, init);
    };
  });
  await page.route("**/api/living-dungeon/transcribe",route=>{
    attempts++;
    return route.fulfill(attempts === 1 ? {status:429,json:{code:"rate_limited",retryAfterSeconds:2,message:"Voice input needs a short pause. Retry this recording, or write your idea."}} : {json:{text:"Ask Gary how he is doing."}});
  });
  await page.route("**/api/living-dungeon/journey",route=>{
    const b=route.request().postDataJSON(),w=restoreSave(b.save)!;
    return route.fulfill({json:{source:"ai",proposal:proposal([effect({target:"gary",text:"Still guarding. Still hungry."})]),message:"",runId:w.runId,revision:w.turn,requestId:b.requestId}});
  });
  await bubble(page).getByRole("button",{name:"Speak again",exact:true}).click();
  await bubble(page).getByRole("button",{name:"Send to Tilly",exact:true}).click();
  await expect(bubble(page).getByRole("alert")).toContainText("Voice input");
  await expect(bubble(page).getByText("What actually happened",{exact:true})).not.toBeVisible();
  await expect(bubble(page).getByText("Previous reply",{exact:true})).toBeVisible();
  await expect(bubble(page).getByRole("button",{name:"Try it · 1 turn",exact:true})).toHaveCount(0);
  await page.screenshot({path:info.outputPath("recover-recording.png")});
  const starts=(await metrics(page)).started;
  await expect(bubble(page).getByRole("button",{name:"Retry sending",exact:true})).toBeEnabled();
  await bubble(page).getByRole("button",{name:"Retry sending",exact:true}).click();
  await expect(bubble(page).getByText("Proposed · not yet tried",{exact:true})).toBeVisible();
  await expect(bubble(page).getByRole("alert")).toHaveCount(0);
  expect(attempts).toBe(2);
  expect(await page.evaluate(() => {
    const recordings = (window as unknown as {retryRecordings: Blob[]}).retryRecordings;
    return recordings.length === 2 && recordings[0].size > 0 && recordings[0] === recordings[1];
  })).toBe(true);
  expect((await metrics(page)).started).toBe(starts);
  expect(await page.evaluate(key=>localStorage.getItem(key), GUIDE_SAVE_KEY)).toBe(saved);
  expect(await page.evaluate(key=>localStorage.getItem(key), SAVE_KEY)).toBe("untouched-expedition");
});

test("closing a failed voice input discards its recording and stale error", async ({page}) => {
  await setup(page);
  await page.route("**/api/living-dungeon/transcribe",route=>route.fulfill({status:503,json:{message:"Voice input is unavailable. Retry this recording or write your idea."}}));
  await open(page);await send(page);
  await expect(bubble(page).getByRole("button",{name:"Retry sending",exact:true})).toBeVisible();
  await bubble(page).getByRole("button",{name:"Close Tilly’s voice conversation",exact:true}).click();
  await page.getByRole("button",{name:"Speak with Tilly",exact:true}).click();
  await expect(bubble(page).getByRole("alert")).toHaveCount(0);
  await expect(bubble(page).getByRole("button",{name:"Retry sending",exact:true})).toHaveCount(0);
  await expect(bubble(page).getByRole("button",{name:"Speak again",exact:true})).toBeVisible();
  expect(await page.evaluate(key=>localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
});
