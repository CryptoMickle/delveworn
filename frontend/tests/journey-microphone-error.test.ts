import test from "node:test";
import assert from "node:assert/strict";
import { captureHandsFreeMicrophone } from "../app/living-dungeon/journey/handsfree-session";
import { MicrophoneStartupError, microphoneStartupFailure } from "../app/living-dungeon/journey/microphone-error";

test("only microphone-stage permission refusal is permission denial", () => {
  assert.equal(microphoneStartupFailure(new DOMException("blocked", "NotAllowedError")).issue, "permission");
  // Cross-realm DOMExceptions may not extend this realm's Error prototype.
  assert.equal(microphoneStartupFailure({ name: "NotAllowedError" }).issue, "permission");
  assert.equal(microphoneStartupFailure(new DOMException("autoplay blocked", "NotAllowedError"), "audio").issue, "audio");
  assert.equal(microphoneStartupFailure(new DOMException("worklet blocked", "SecurityError"), "audio").issue, "audio");
  assert.equal(microphoneStartupFailure(new MicrophoneStartupError("unsupported")).issue, "unsupported");
});

test("device and browser failures retain an actionable cause without calling them permission denial", () => {
  for (const [name, issue] of [
    ["SecurityError", "restricted"], ["NotFoundError", "missing"], ["NotReadableError", "busy"],
    ["OverconstrainedError", "device"], ["AbortError", "interrupted"], ["TypeError", "unavailable"],
  ]) {
    const result = microphoneStartupFailure({ name });
    assert.equal(result.issue, issue);
    assert.doesNotMatch(result.message, /Microphone access was not allowed/, name);
    assert.match(result.message, /Write/, "typing remains available");
  }
});

test("native capture preserves the failing stage and releases every acquired track and audio context", async () => {
  const properties = ["navigator", "AudioContext", "AudioWorkletNode"] as const;
  const original = new Map(properties.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  try {
    for (const failingStage of ["permission", "resume", "worklet", "graph", "constructor"] as const) {
      const metrics = { started: 0, stopped: 0, closed: 0 };
      const failure = new DOMException("blocked", "NotAllowedError");
      const track = { stop() { metrics.stopped++; }, addEventListener() {}, getSettings() { return { echoCancellation: true }; } };
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: { mediaDevices: { async getUserMedia() {
        metrics.started++;
        if (failingStage === "permission") throw failure;
        return { getTracks: () => [track], getAudioTracks: () => [track] };
      } } } });
      class Context {
        sampleRate = 48000;
        audioWorklet = { async addModule() { if (failingStage === "worklet") throw failure; } };
        constructor() { if (failingStage === "constructor") throw failure; }
        resume() { return failingStage === "resume" ? Promise.reject(failure) : Promise.resolve(); }
        close() { metrics.closed++; return Promise.resolve(); }
        createMediaStreamSource() { if (failingStage === "graph") throw failure; return { connect() {}, disconnect() {} }; }
      }
      class Worklet {
        port = { onmessage: null, close() {} };
        connect() {} disconnect() {}
      }
      Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: Context });
      Object.defineProperty(globalThis, "AudioWorkletNode", { configurable: true, value: Worklet });
      await assert.rejects(captureHandsFreeMicrophone(() => {}, () => {}), error => {
        assert.ok(error instanceof MicrophoneStartupError);
        assert.equal(error.issue, failingStage === "permission" ? "permission" : "audio");
        return true;
      });
      assert.equal(metrics.started, failingStage === "constructor" ? 0 : 1);
      assert.equal(metrics.closed, failingStage === "constructor" ? 0 : 1);
      assert.equal(metrics.stopped, failingStage === "permission" || failingStage === "constructor" ? 0 : 1);
    }
  } finally {
    for (const key of properties) {
      const descriptor = original.get(key);
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
