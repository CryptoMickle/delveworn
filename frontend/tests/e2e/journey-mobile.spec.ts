import { test, expect, type Page } from "@playwright/test";
import { SAVE_KEY, GUIDE_SAVE_KEY, restoreSave } from "../../app/living-dungeon/journey/engine";
import { wait } from "../fixtures/journey";
import { openPanel, closePanel } from "./journey-navigation";

async function mockMic(page: Page, mode: "normal" | "denied" | "pending" = "normal") {
  await page.addInitScript(mode => {
    const state = { stopped: 0, started: 0, release: () => {} };
    Object.assign(window, { testMic: state });
    const stream = { getTracks: () => [{ stop() { state.stopped++; } }] };
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: async () => {
      state.started++;
      if (mode === "denied") throw new DOMException("Permission denied", "NotAllowedError");
      if (mode === "pending") await new Promise<void>(resolve => { state.release = resolve; });
      return stream;
    } } });
    class FakeRecorder {
      static isTypeSupported() { return true; }
      state = "inactive"; mimeType = "audio/mp4";
      ondataavailable?: (event: { data: Blob }) => void; onstop?: () => void;
      start() { this.state = "recording"; }
      stop() {
        this.state = "inactive";
        const bytes = new Uint8Array(96); bytes.set(new TextEncoder().encode("ftyp"), 4);
        queueMicrotask(() => { this.ondataavailable?.({ data: new Blob([bytes], { type: this.mimeType }) }); this.onstop?.(); });
      }
    }
    Object.defineProperty(window, "MediaRecorder", { value: FakeRecorder, configurable: true });
  }, mode);
}
const micState = (page: Page) => page.evaluate(() => (window as unknown as { testMic: { started: number; stopped: number } }).testMic);
const draft = (page: Page) => page.getByLabel("Describe your action and what you hope it will do.");
async function startVoice(page: Page) { await openPanel(page, "rook"); await page.getByRole("button", { name: "🎙 Dictate your idea", exact: true }).click(); }

for (const [width, height] of [[320, 568], [375, 667], [390, 844], [430, 932]]) test(`room and main actions fit ${width}px, panels preserve the draft and room position`, async ({ page }, info) => {
  await page.setViewportSize({ width, height }); await page.goto("/living-dungeon/learn");
  await expect(page.getByRole("button", { name: "Write to Tilly" })).toBeInViewport();
  await expect(page.getByLabel("The room as it is now")).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const metrics = await page.evaluate(() => ({ height: innerHeight, pageHeight: document.documentElement.scrollHeight, scroll: scrollY }));
  expect(metrics.pageHeight).toBeLessThanOrEqual(height + 1);
  await page.screenshot({ path: info.outputPath(`room-${width}.png`), fullPage: true });
  await openPanel(page, "rook"); await expect(draft(page)).not.toBeFocused();
  await page.getByRole("button", { name: "Write instead", exact: true }).click(); await expect(draft(page)).toBeFocused();
  await draft(page).fill("Ask Gary what he wants. Keep Milo safe.");
  await closePanel(page); await page.getByRole("button", { name: "Inspect Gary", exact: true }).click();
  await expect(page.getByRole("img", { name: "Portrait of Gary" })).toBeVisible();
  await page.screenshot({ path: info.outputPath(`inspection-${width}.png`) });
  await page.getByRole("button", { name: "Use in my idea", exact: true }).click();
  await expect(draft(page)).toHaveValue("Ask Gary what he wants. Keep Milo safe. Gary");
  await page.screenshot({ path: info.outputPath(`draft-${width}.png`) });
  await closePanel(page); expect(await page.evaluate(() => scrollY)).toBe(metrics.scroll);
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
});

test("dictation appends editable text without sending an idea or changing the save", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 }); await mockMic(page);
  let transcriptions = 0, ideas = 0;
  await page.route("**/api/living-dungeon/transcribe", async route => { transcriptions++; await route.fulfill({ json: { text: "Ask Gary about Milo." } }); });
  await page.route("**/api/living-dungeon/journey", async route => { ideas++; const b = route.request().postDataJSON(), w = restoreSave(b.save)!; await route.fulfill({ json: { source: "ai", proposal: wait, message: "", revision: w.turn, runId: w.runId, requestId: b.requestId } }); });
  await page.goto("/living-dungeon"); await openPanel(page, "rook"); await draft(page).fill("Keep the bell quiet.");
  await page.getByRole("button", { name: "🎙 Dictate your idea", exact: true }).click();
  await expect(page.getByText("Listening · 0s / 60s", { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("recording.png") });
  await page.getByRole("button", { name: "Stop and transcribe", exact: true }).click();
  await expect(draft(page)).toHaveValue("Keep the bell quiet. Ask Gary about Milo.");
  expect(transcriptions).toBe(1); expect(ideas).toBe(0); expect((await micState(page)).stopped).toBeGreaterThan(0);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  await page.getByRole("button", { name: "Consider my idea", exact: true }).click();
  await expect(page.getByRole("button", { name: "Try it · 1 turn", exact: true })).toBeVisible();
  await closePanel(page); await page.getByRole("button", { name: "Inspect Gary", exact: true }).click(); await closePanel(page); await openPanel(page, "rook");
  await expect(page.getByRole("button", { name: "Try it · 1 turn", exact: true })).toBeVisible();
  expect(ideas).toBe(1); expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  await page.getByRole("button", { name: "Try it · 1 turn", exact: true }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.getByLabel("Room action", { exact: true })).toBeVisible();
  expect(restoreSave(JSON.parse((await page.evaluate(key => localStorage.getItem(key), SAVE_KEY))!))!.turn).toBe(1);
  await page.screenshot({ path: info.outputPath("outcome.png") });
});
test("closing, denying or abandoning microphone permission preserves the draft and stops tracks", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }); await mockMic(page, "pending"); await page.goto("/living-dungeon");
  await openPanel(page, "rook"); await draft(page).fill("My original idea."); await page.getByRole("button", { name: "🎙 Dictate your idea", exact: true }).click();
  await expect(page.getByText("Allow microphone access to begin…", { exact: true })).toBeVisible();
  await closePanel(page);
  await page.evaluate(() => (window as unknown as { testMic: { release: () => void } }).testMic.release());
  await expect.poll(async () => (await micState(page)).stopped).toBeGreaterThan(0);
  await openPanel(page, "rook");
  await expect(page.getByRole("button", { name: "🎙 Dictate your idea", exact: true })).toBeVisible();
  expect((await micState(page)).started).toBe(1); // Writing never restarts a previous recording.
  await expect(draft(page)).toHaveValue("My original idea.");
});
test("microphone denial offers writing, and a failed transcription cannot erase text", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }); await mockMic(page, "denied"); await page.goto("/living-dungeon");
  await startVoice(page); await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Microphone access was not allowed");
  await page.getByRole("button", { name: "Write instead", exact: true }).click(); await expect(draft(page)).toBeFocused(); await draft(page).fill("Ask about the key.");
  await closePanel(page); await mockMic(page); await page.reload();
  await page.route("**/api/living-dungeon/transcribe", route => route.fulfill({ status: 503, json: { message: "Dictation is unavailable. You can type instead." } }));
  await openPanel(page, "rook"); await draft(page).fill("Ask about the key."); await page.getByRole("button", { name: "🎙 Dictate your idea", exact: true }).click();
  await page.getByRole("button", { name: "Stop and transcribe", exact: true }).click(); await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Dictation is unavailable"); await expect(draft(page)).toHaveValue("Ask about the key.");
});
test("late transcription after closing is discarded and full drafts are never overwritten", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await mockMic(page); let release!: () => void;
  await page.route("**/api/living-dungeon/transcribe", async route => { await new Promise<void>(r => release = r); await route.fulfill({ json: { text: "Hjelp Milo og distraher Gary." } }).catch(() => {}); });
  await page.goto("/living-dungeon"); await openPanel(page, "rook"); await draft(page).fill("a".repeat(990)); await page.getByRole("button", { name: "🎙 Dictate your idea", exact: true }).click(); await page.getByRole("button", { name: "Stop and transcribe", exact: true }).click();
  await expect(page.getByText("Turning your voice into text…", { exact: true })).toBeVisible(); await closePanel(page); release();
  await openPanel(page, "things"); await page.getByRole("navigation", { name: "Switch panel" }).getByRole("button", { name: "Tilly", exact: true }).click(); await expect(draft(page)).toHaveValue("a".repeat(990));
  await page.unroute("**/api/living-dungeon/transcribe"); await page.route("**/api/living-dungeon/transcribe", route => route.fulfill({ json: { text: "Hjelp Milo og distraher Gary." } }));
  await page.getByRole("button", { name: "🎙 Dictate your idea", exact: true }).click(); await page.getByRole("button", { name: "Stop and transcribe", exact: true }).click();
  await expect(page.getByText("Hjelp Milo og distraher Gary.", { exact: true })).toBeVisible(); await expect(draft(page)).toHaveValue("a".repeat(990)); await page.getByRole("button", { name: "Keep original draft", exact: true }).click();
});
test("small landscape and enlarged text keep panel controls reachable without horizontal overflow", async ({ page }, info) => {
  await page.setViewportSize({ width: 667, height: 320 }); await page.goto("/living-dungeon");
  await page.addStyleTag({ content: "html,main{font-size:24px !important}" }); await openPanel(page, "rook");
  await page.getByRole("button", { name: "Expand panel", exact: true }).click(); await page.getByRole("button", { name: "Write instead", exact: true }).click(); await draft(page).fill("Ask Gary a question.");
  await expect(page.getByRole("button", { name: "Consider my idea", exact: true })).toBeEnabled(); await page.getByRole("button", { name: "Consider my idea", exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Consider my idea", exact: true })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(667); await page.screenshot({ path: info.outputPath("landscape-large-text.png") }); await closePanel(page);
});
test("a real browser encoder records synthetic audio using a supported container", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: async () => {
      const context = new AudioContext(), oscillator = context.createOscillator(), destination = context.createMediaStreamDestination();
      oscillator.connect(destination); oscillator.start(); await context.resume();
      return destination.stream;
    } } });
  });
  await page.addInitScript(() => {
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      if (String(input).includes("/api/living-dungeon/transcribe") && init?.body instanceof Blob) {
        const bytes = new Uint8Array(await init.body.arrayBuffer());
        Object.assign(window, { encodedAudio: { audioBytes: bytes.length, contentType: init.body.type, signature: [...bytes.slice(0, 12)] } });
      }
      return original(input, init);
    };
  });
  await page.route("**/api/living-dungeon/transcribe", route => route.fulfill({ json: { text: "Synthetic audio check." } }));
  await page.goto("/living-dungeon"); await startVoice(page);
  await expect(page.getByText(/Listening · [2-9]s/)).toBeVisible();
  await page.getByRole("button", { name: "Stop and transcribe", exact: true }).click(); await expect(draft(page)).toHaveValue("Synthetic audio check.");
  const encoded = await page.evaluate(() => (window as unknown as { encodedAudio: { audioBytes: number; contentType: string; signature: number[] } }).encodedAudio);
  expect(encoded.audioBytes).toBeGreaterThan(1000); expect(encoded.contentType).toMatch(/audio\/(mp4|webm)/);
  if(encoded.contentType.startsWith("audio/mp4")) expect(String.fromCharCode(...encoded.signature.slice(4, 8))).toBe("ftyp");
  else expect(encoded.signature.slice(0, 4)).toEqual([0x1a, 0x45, 0xdf, 0xa3]);
  await info.attach("encoder", { body: JSON.stringify(encoded), contentType: "application/json" });
});
