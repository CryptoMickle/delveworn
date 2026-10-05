import {actionStarted, finishAction} from "./journey-navigation";
import { test, expect, type Page } from "@playwright/test";
import { SAVE_KEY, GUIDE_SAVE_KEY, restoreSave } from "../../app/living-dungeon/journey/engine";
import { proposal, effect } from "../fixtures/journey";
const bell = proposal([effect({ kind: "move", target: "bell", place: "player" })], { understanding: "Pick up the brass bell." });
const bubble = (page: Page) => page.getByRole("complementary", { name: "Speak with Tilly" });
async function setup(page: Page, mode: "normal" | "denied" | "pending" = "normal", realSpeech = false) {
  await page.addInitScript(({ mode, mainKey, realSpeech }) => {
    localStorage.setItem(mainKey, "untouched-expedition");
    crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;
    const state = { started: 0, stopped: 0, played: 0, ended: 0, peak: 0, audioState: "", stoppedAudio: 0, speechRequests: 0, speechCancelled: 0, release: () => {} };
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
    AudioBufferSourceNode.prototype.start = function(...args) {
      if ((this.buffer?.length ?? 0) > 1) {
        state.played++; state.audioState = this.context.state;
        for (const sample of this.buffer!.getChannelData(0)) state.peak = Math.max(state.peak, Math.abs(sample));
        this.addEventListener("ended", () => { state.ended++; }, { once: true });
      }
      return start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function(...args) { state.stoppedAudio++; return stop.apply(this, args); };
    const original = window.fetch.bind(window);
    window.fetch = async (url, init) => {
      if (String(url) !== "/api/living-dungeon/speak") return original(url, init);
      state.speechRequests++;
      if (realSpeech) return original(url, init);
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
  }, { mode, mainKey: SAVE_KEY, realSpeech });
  await page.route("**/api/living-dungeon/transcribe", route => route.fulfill({ json: { text: "Pick up the brass bell." } }));
  await page.route("**/api/living-dungeon/journey", route => {
    const body = route.request().postDataJSON(), world = restoreSave(body.save)!;
    return route.fulfill({ json: { source: "ai", proposal: bell, message: "", runId: world.runId, revision: world.turn, requestId: body.requestId } });
  });
}
const metrics = (page: Page) => page.evaluate(() => (window as unknown as { voiceTest: { started: number; stopped: number; played: number; ended: number; peak: number; audioState: string; stoppedAudio: number; speechRequests: number; speechCancelled: number; release: () => void } }).voiceTest);
async function open(page: Page) { await page.goto("/living-dungeon/learn", { waitUntil: "networkidle" }); await page.getByRole("button", { name: "Speak with Tilly", exact: true }).click(); }
async function send(page: Page) { await bubble(page).getByRole("button", { name: "Start talking", exact: true }).click(); await expect(bubble(page).getByText("Listening", { exact: true })).toBeVisible(); await expect(bubble(page).getByRole("region", { name: "Tilly voice conversation" })).toHaveAttribute("data-voice-state", "listening"); await bubble(page).getByRole("button", { name: "Send to Tilly", exact: true }).click(); }

test("rotation preserves recording and readback without sending the action twice", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 }); await setup(page); await open(page);
  await bubble(page).getByRole("button", { name: "Start talking", exact: true }).click();
  await expect(bubble(page).getByText("Listening", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(bubble(page).getByRole("button", { name: "Send to Tilly", exact: true })).toBeInViewport({ ratio: 1 });
  expect((await metrics(page)).started).toBe(1); expect((await metrics(page)).stopped).toBe(0);
  await page.screenshot({ path: info.outputPath("landscape-recording.png") });
  await bubble(page).getByRole("button", { name: "Send to Tilly", exact: true }).click();
  await actionStarted(page);
  await expect.poll(async () => (await metrics(page)).played).toBeGreaterThan(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: "Speak with Tilly", exact: true })).toHaveAttribute("data-speaking", "true");
  expect((await metrics(page)).speechCancelled).toBe(0);
  expect((await metrics(page)).speechRequests).toBe(1);
  expect(restoreSave(JSON.parse((await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY))!))!.turn).toBe(1);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("untouched-expedition");
});

test("sending a voice action starts readback alongside the room playback and commits once", async ({ page }, info) => {
  await setup(page); await open(page);
  expect((await metrics(page)).started).toBe(0);
  await send(page);await actionStarted(page);
  await expect(bubble(page).getByRole("region",{name:"Tilly voice conversation"})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Try it · 1 turn",exact:true})).toHaveCount(0);
  await expect.poll(async()=>(await metrics(page)).played).toBeGreaterThan(0);
  await expect(page.getByLabel("Room playback").getByRole("button", { name: "Done", exact: true })).toBeVisible();
  expect((await metrics(page)).speechRequests).toBe(1);
  await page.screenshot({path:info.outputPath("voice-room-action.png")});
  await page.getByRole("button",{name:"Speak with Tilly",exact:true}).click();
  await expect(bubble(page).getByText("What actually happened",{exact:true})).toBeVisible();
  await expect(bubble(page).getByRole("button",{name:"Stop voice",exact:true})).toBeVisible();
  const saved=await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  expect(restoreSave(JSON.parse(saved!))!.turn).toBe(1);
  expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("untouched-expedition");
  await page.screenshot({path:info.outputPath("voice-outcome.png")});
  await bubble(page).getByRole("button",{name:"Close Tilly’s voice conversation",exact:true}).click();
  await expect.poll(async()=>(await metrics(page)).speechCancelled).toBeGreaterThan(0);
  expect(await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)).toBe(saved);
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

test("natural room playback finishes without repeating the spoken reply", async ({ page }) => {
  await setup(page); await open(page); await send(page); await actionStarted(page);
  await expect(page.getByLabel("Room playback")).toContainText("Finished", { timeout: 20_000 });
  await expect.poll(async () => (await metrics(page)).played).toBeGreaterThan(0);
  expect((await metrics(page)).speechRequests).toBe(1);
});

test("walking past the room animation still reads the committed outcome", async ({ page }) => {
  await setup(page); await open(page); await send(page); await actionStarted(page);
  const floor = page.getByRole("group", { name: /^Room floor\./ });
  await floor.focus(); await page.keyboard.press("ArrowLeft");
  await expect(page.getByLabel("Room playback")).toHaveCount(0);
  await expect.poll(async () => (await metrics(page)).played).toBeGreaterThan(0);
  expect((await metrics(page)).speechRequests).toBe(1);
});

test("inspecting a character while waiting for readback does not discard it", async ({ page }) => {
  await setup(page); await open(page); await send(page); await actionStarted(page);
  await page.getByRole("button", { name: "Inspect Gary", exact: true }).click();
  await expect.poll(async () => (await metrics(page)).played, { timeout: 20_000 }).toBeGreaterThan(0);
  expect((await metrics(page)).speechRequests).toBe(1);
});

test("manual Listen is not restarted by finishing the room animation", async ({ page }) => {
  await setup(page); await open(page); await send(page); await actionStarted(page);
  await page.getByLabel("Room playback").getByRole("button", { name: "Pause", exact: true }).click();
  await expect.poll(async () => (await metrics(page)).played).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Speak with Tilly", exact: true }).click();
  await bubble(page).getByRole("button", { name: "Stop voice", exact: true }).click();
  await bubble(page).getByRole("button", { name: "Listen", exact: true }).click();
  await expect.poll(async () => (await metrics(page)).speechRequests).toBe(2);
  await bubble(page).getByRole("button", { name: "Full details", exact: true }).click();
  const close = page.getByRole("button", { name: "Close panel", exact: true });
  if (await close.isVisible()) await close.click();
  await finishAction(page);
  await expect(page.getByLabel("Room playback")).toContainText("Finished");
  expect((await metrics(page)).speechRequests).toBe(2);
  expect((await metrics(page)).speechCancelled).toBe(1);
});

test("starting a new recording cannot revive the previous readback", async ({ page }) => {
  await setup(page); await open(page); await send(page); await actionStarted(page);
  await page.getByLabel("Room playback").getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Speak with Tilly", exact: true }).click();
  await bubble(page).getByRole("button", { name: "Stop voice", exact: true }).click();
  await bubble(page).getByRole("button", { name: "Speak again", exact: true }).click();
  await bubble(page).getByRole("button", { name: "Cancel", exact: true }).click();
  await bubble(page).getByRole("button", { name: "Full details", exact: true }).click();
  const close = page.getByRole("button", { name: "Close panel", exact: true });
  if (await close.isVisible()) await close.click();
  await finishAction(page);
  await expect(page.getByLabel("Room playback")).toContainText("Finished");
  expect((await metrics(page)).speechRequests).toBe(1);
});

test("real Marin readback begins during the room action and continues while walking", async ({ page }, info) => {
  test.skip(process.env.LIVING_REAL_SPEECH !== "true", "Opt-in real speech request on an authorized deployment.");
  await setup(page, "normal", true);
  await page.route("**/api/living-dungeon/journey", route => {
    const b = route.request().postDataJSON(), w = restoreSave(b.save)!;
    const action = proposal([effect({ target: "gary", text: "Go on, take the bell from the worktable. Just keep it quiet while I am watching the gate." }), ...bell.effects]);
    return route.fulfill({ json: { source: "ai", proposal: action, revision: w.turn, runId: w.runId, requestId: b.requestId } });
  });
  await open(page);
  const response = page.waitForResponse(r => r.url().endsWith("/api/living-dungeon/speak"));
  await send(page); await actionStarted(page);
  const audio = await response;
  expect(audio.status()).toBe(200); expect(audio.headers()["content-type"]).toBe("audio/pcm");
  // Chromium's network-finished event can remain pending for streamed fetches.
  // Verify the audible sources and the app's playback completion instead.
  await expect.poll(async () => (await metrics(page)).played, { timeout: 30_000 }).toBeGreaterThan(0);
  await expect(page.getByLabel("Room playback").getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("real-marin-during-action.png") });
  await page.getByRole("group", { name: /^Room floor\./ }).focus(); await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("button", { name: "Speak with Tilly", exact: true })).toHaveAttribute("data-speaking", "false", { timeout: 30_000 });
  await expect.poll(async () => { const m = await metrics(page); return m.played > 0 && m.ended === m.played; }, { timeout: 30_000 }).toBe(true);
  const result = await metrics(page);
  expect(result.peak).toBeGreaterThan(.01); expect(result.audioState).toBe("running"); expect(result.speechRequests).toBe(1);
  await page.getByRole("button", { name: "Speak with Tilly", exact: true }).click();
  await expect(bubble(page).getByRole("alert")).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("untouched-expedition");
  await info.attach("real-readback-metrics", { body: JSON.stringify(result), contentType: "application/json" });
  await page.screenshot({ path: info.outputPath("real-marin-readback.png") });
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
  await send(page);await actionStarted(page);
  await expect(page.getByRole("button",{name:"Speak with Tilly",exact:true})).toBeInViewport();
  await page.getByRole("button",{name:"Speak with Tilly",exact:true}).click();
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("TEXTAREA");
  await bubble(page).getByText("Read reply", { exact: true }).click();
  await expect(bubble(page).getByText(/Brass bell is now in your satchel/)).toBeVisible();
  await page.setViewportSize({ width: 667, height: 320 });
  await expect(bubble(page).getByRole("button", { name: "Close Tilly’s voice conversation" })).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath("voice-landscape.png") });
});

test("voice failure keeps the clarification readable and a clarification cannot be executed", async ({ page }) => {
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

test("a typed action’s result can be heard without granting microphone access", async ({ page }) => {
  await setup(page); await open(page); await bubble(page).getByRole("button", { name: "Write instead" }).click();
  await page.getByLabel("Describe your action and what you hope it will do.").fill("Pick up the brass bell.");
  await page.getByRole("button", { name: "Try this", exact: true }).click();
  await actionStarted(page);
  if (await page.getByRole("button", { name: "Close panel", exact: true }).isVisible()) await page.getByRole("button", { name: "Close panel", exact: true }).click();
  await page.getByRole("button", { name: "Speak with Tilly" }).click();
  await bubble(page).getByRole("button", { name: "Listen", exact: true }).click();
  await expect.poll(async () => (await metrics(page)).played).toBeGreaterThan(0);
  expect((await metrics(page)).started).toBe(0);
  expect(restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY))!))!.turn).toBe(1);
});

test("a spoken combat action executes without a second confirmation and reads its actual outcome",async({page})=>{
  const {combatProposal}=await import("../../app/living-dungeon/journey/combat");
  await setup(page);
  await page.route("**/api/living-dungeon/journey",route=>{
    const b=route.request().postDataJSON(),w=restoreSave(b.save)!;
    return route.fulfill({json:{source:"ai",proposal:combatProposal("strike","gary"),revision:w.turn,runId:w.runId,requestId:b.requestId}});
  });
  await open(page);await send(page);await actionStarted(page);
  const world=restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY))!))!;
  expect(world.turn).toBe(1);expect(world.combat!.health.player).toBe(21);expect(world.combat!.health.gary).toBe(7);
  await expect(page.getByRole("button",{name:"Try it · 1 turn",exact:true})).toHaveCount(0);
  await expect.poll(async()=>(await metrics(page)).speechRequests).toBe(1);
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
  await actionStarted(page);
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
  await expect.poll(async()=>restoreSave(JSON.parse((await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY))!))!.turn).toBe(2);
  await expect(bubble(page).getByRole("alert")).toHaveCount(0);
  expect(attempts).toBe(2);
  expect(await page.evaluate(() => {
    const recordings = (window as unknown as {retryRecordings: Blob[]}).retryRecordings;
    return recordings.length === 2 && recordings[0].size > 0 && recordings[0] === recordings[1];
  })).toBe(true);
  expect((await metrics(page)).started).toBe(starts);
  expect(restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY))!))!.turn).toBe(restoreSave(JSON.parse(saved!))!.turn+1);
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

test("speaking an idea never includes an abandoned typed attack draft",async({page})=>{
 await setup(page);await open(page);await bubble(page).getByRole("button",{name:"Write instead",exact:true}).click();
 await page.getByLabel("Describe your action and what you hope it will do.").fill("Attack Gary with my sword.");
 const close=page.getByRole("button",{name:"Close panel",exact:true});if(await close.isVisible())await close.click();
 let sent="";page.on("request",r=>{if(r.url().endsWith("/api/living-dungeon/journey"))sent=r.postDataJSON().text;});
 await page.getByRole("button",{name:"Speak with Tilly",exact:true}).click();await send(page);await actionStarted(page);
 expect(sent).toBe("Pick up the brass bell.");expect(sent).not.toContain("Attack");await finishAction(page);
});


test("provider cooldown longer than a minute keeps the recording and prevents early manual retry", async ({page}) => {
  await setup(page); let attempts=0;
  await page.route("**/api/living-dungeon/transcribe",route=>{
    attempts++;
    return route.fulfill({status:429,json:{code:"rate_limited",retryAfterSeconds:120,message:"Voice input is busy. Retry this recording after a short pause, or type instead; your draft is safe."}});
  });
  await open(page); await send(page);
  await expect(bubble(page).getByRole("alert")).toContainText("Voice input is busy");
  const retry=bubble(page).getByRole("button",{name:"Retry sending",exact:true});
  await expect(retry).toBeDisabled();
  await expect(bubble(page).getByText(/^Retry in \d+s$/)).toHaveText(/Retry in 1[12]\ds/);
  expect(attempts).toBe(1); expect((await metrics(page)).started).toBe(1);
  expect(await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)).toBeNull();
  expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("untouched-expedition");
});
