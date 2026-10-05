import { resemblesVoiceEcho, VoiceActivity, voiceWav } from "./voice-activity";
import { MicrophoneStartupError, microphoneStartupError, microphoneStartupFailure, type MicrophoneStartupIssue, type MicrophoneStartupStage } from "./microphone-error";
export type HandsFreeStatus = "off" | "permission" | "listening" | "hearing" | "transcribing" | "paused" | "error";
export type HandsFreeEndReason = "user" | "hidden" | "unmount" | "error";
export type HandsFreeSnapshot = { status: HandsFreeStatus; error: string; canRetry: boolean; retryIn: number; bargeIn: boolean; issue?: MicrophoneStartupIssue };
export type VoiceCapture = { sampleRate: number; echoCancellation: boolean; close(): void };
export type VoiceCaptureFactory = (receive: (pcm: Float32Array) => void, lost: () => void) => Promise<VoiceCapture>;
type Callbacks = {
  onText(text: string): void;
  onSpeechStart(): void;
  onEnd(reason: HandsFreeEndReason): void;
  onChange(snapshot: HandsFreeSnapshot): void;
  output(): { active: boolean; text?: string; hold?: boolean };
};
type ActiveSession = { generation: number; capture?: VoiceCapture; activity?: VoiceActivity; abort?: AbortController; utterance: number; echoText: string; echoGuard: boolean; lastOutputAt: number; lastOutputText: string; lastFrame: number; watchdog?: ReturnType<typeof setInterval> };

/** Owns one mic session and rejects every completion from a replaced utterance/session. */
export class HandsFreeSession {
  private current: ActiveSession | null = null;
  private generation = 0;
  private pending: Blob | null = null;
  private retryAt = 0;
  private retryTimer?: ReturnType<typeof setInterval>;
  private snapshot: HandsFreeSnapshot = { status: "off", error: "", canRetry: false, retryIn: 0, bargeIn: false };
  constructor(private callbacks: Callbacks, private capture: VoiceCaptureFactory, private fetcher: typeof fetch = (...args) => fetch(...args)) {}
  private change(update: Partial<HandsFreeSnapshot>) {
    if (Object.entries(update).every(([key, value]) => this.snapshot[key as keyof HandsFreeSnapshot] === value)) return;
    this.snapshot = { ...this.snapshot, ...update }; this.callbacks.onChange(this.snapshot);
  }
  private closeCapture(session: ActiveSession) { clearInterval(session.watchdog); session.capture?.close(); session.capture = undefined; session.activity?.reset(); }
  stop(reason: HandsFreeEndReason = "user") {
    const session = this.current; this.current = null; this.generation++;
    if (session) { session.abort?.abort(); this.closeCapture(session); }
    clearInterval(this.retryTimer); this.pending = null; this.retryAt = 0;
    this.change({ status: "off", error: "", canRetry: false, retryIn: 0, bargeIn: false, issue: undefined });
    if (session) this.callbacks.onEnd(reason);
  }
  /** Discard one unfinished utterance while retaining the already-authorized capture. */
  interrupt(): boolean {
    const session = this.current;
    if (!session) return false;
    if (!session.capture) {
      // A kept-recording retry has an upload but deliberately has no microphone.
      // A pending permission request has neither; only End cancels that session.
      if (session.abort) { this.stop(); return false; }
      return true;
    }
    session.abort?.abort(); session.abort = undefined; session.utterance++;
    session.activity?.reset();
    this.change({ status: this.snapshot.status === "permission" || this.snapshot.status === "paused" ? this.snapshot.status : "listening", error: "", canRetry: false, retryIn: 0 });
    return true;
  }
  private fail(session: ActiveSession, message: string, pending?: Blob, retryAfter = 0, issue?: MicrophoneStartupIssue) {
    if (this.current !== session) return;
    this.current = null; session.abort?.abort(); this.closeCapture(session); this.generation++;
    this.pending = pending ?? null; this.retryAt = Date.now() + retryAfter * 1000;
    this.change({ status: "error", error: message, canRetry: !!pending, retryIn: retryAfter, bargeIn: false, issue });
    clearInterval(this.retryTimer);
    if (retryAfter) this.retryTimer = setInterval(() => {
      const retryIn = Math.max(0, Math.ceil((this.retryAt - Date.now()) / 1000)); this.change({ retryIn });
      if (!retryIn) clearInterval(this.retryTimer);
    }, 500);
    this.callbacks.onEnd("error");
  }
  async start() {
    if (this.current) return;
    clearInterval(this.retryTimer); this.pending = null; this.retryAt = 0;
    const session: ActiveSession = { generation: ++this.generation, utterance: 0, echoText: "", echoGuard: false, lastOutputAt: -Infinity, lastOutputText: "", lastFrame: Date.now() };
    this.current = session; this.change({ status: "permission", error: "", canRetry: false, retryIn: 0, bargeIn: false, issue: undefined });
    try {
      const capture = await this.capture(pcm => this.receive(session, pcm), () => this.fail(session, "The microphone stopped. Start voice play again, or write your idea."));
      if (this.current !== session) { capture.close(); return; }
      session.capture = capture; session.activity = new VoiceActivity(capture.sampleRate);
      this.change({ bargeIn: capture.echoCancellation });
      session.lastFrame = Date.now();
      session.watchdog = setInterval(() => {
        if (this.current === session && Date.now() - session.lastFrame > 4000) this.fail(session, "The microphone is no longer receiving audio. Start voice play again, or write your idea.");
      }, 1000);
      // Listening is shown only once the audio processor actually delivers samples.
    } catch (error) {
      if (this.current !== session) return;
      const failure = microphoneStartupFailure(error);
      this.fail(session, failure.message, undefined, 0, failure.issue);
    }
  }
  private receive(session: ActiveSession, pcm: Float32Array) {
    if (this.current !== session || !session.activity || !session.capture) return;
    session.lastFrame = Date.now();
    const output = this.callbacks.output();
    if (output.active) { session.lastOutputAt = Date.now(); session.lastOutputText = output.text ?? ""; }
    if (output.hold || output.active && !session.capture.echoCancellation) {
      session.activity.reset(); this.change({ status: "paused" }); return;
    }
    if (this.snapshot.status === "permission" || this.snapshot.status === "paused") this.change({ status: "listening" });
    for (const event of session.activity.push(pcm, output.active)) {
      if (event.kind === "start") {
        session.abort?.abort(); session.abort = undefined; session.utterance++;
        session.echoGuard = Date.now() - session.lastOutputAt < 1500;
        session.echoText = session.lastOutputText;
        this.change({ status: "hearing", error: "" });
        // Hold/abort pending world mutation and stop audio now, not after STT.
        this.callbacks.onSpeechStart();
      } else if (event.kind === "ignored") {
        this.change({ status: "listening" });
      } else if (event.kind === "too-long") {
        this.fail(session, "That idea is too long. Nothing was sent. Start voice play again with a shorter idea, or write it.");
      } else {
        const audio = voiceWav(event.samples, session.capture.sampleRate);
        void this.upload(session, audio, session.utterance, session.echoGuard, session.echoText);
      }
    }
  }
  private async upload(session: ActiveSession, audio: Blob, utterance: number, guardEcho: boolean, echoText: string) {
    if (this.current !== session) return;
    const controller = new AbortController(); session.abort = controller;
    this.change({ status: "transcribing", error: "", canRetry: false });
    const timer = setTimeout(() => controller.abort(), 28_000);
    const fresh = () => this.current === session && session.utterance === utterance && session.abort === controller;
    try {
      const response = await this.fetcher("/api/living-dungeon/transcribe", { method: "POST", headers: { "content-type": "audio/wav" }, body: audio, signal: controller.signal });
      const body = await response.json();
      if (!fresh()) return;
      if (response.status === 422 && body.code === "no_speech") {
        session.abort = undefined;
        if (session.capture) {
          this.change({ status: "listening", error: "No clear words were heard. Still listening; try speaking again.", canRetry: false });
        } else {
          this.stop();
          this.change({ error: "No clear words were heard. Start voice play when you want to try again." });
        }
        return;
      }
      if (!response.ok) {
        const message = typeof body.message === "string" && body.message.length <= 400 ? body.message : "Voice input is unavailable. Retry this recording or write your idea.";
        const retryAfter = response.status === 429 && Number.isFinite(body.retryAfterSeconds) ? Math.max(0, Math.min(3600, Math.ceil(body.retryAfterSeconds))) : 0;
        this.fail(session, message, response.status === 429 || response.status >= 500 ? audio : undefined, retryAfter); return;
      }
      if (typeof body.text !== "string" || !body.text.trim() || body.text.length > 1000) {
        this.fail(session, "No clear short idea was recognised. Start voice play again, or write your idea."); return;
      }
      const text = body.text.trim();
      session.abort = undefined; this.change({ status: session.capture ? "listening" : "off" });
      if (!(guardEcho && resemblesVoiceEcho(text, echoText))) this.callbacks.onText(text);
      // A retry does not silently reopen the microphone after a failure.
      if (!session.capture && this.current === session) this.current = null;
    } catch (error) {
      if (fresh()) this.fail(session, error instanceof Error && error.name === "AbortError" ? "Voice input timed out. Retry this recording or write your idea." : "Voice input was interrupted. Retry this recording or write your idea.", audio);
    } finally { clearTimeout(timer); }
  }
  retry() {
    if (!this.pending || this.current || Date.now() < this.retryAt) return;
    const audio = this.pending; this.pending = null;
    const session: ActiveSession = { generation: ++this.generation, utterance: 0, echoText: "", echoGuard: false, lastOutputAt: -Infinity, lastOutputText: "", lastFrame: Date.now() };
    this.current = session; this.change({ canRetry: false, retryIn: 0 });
    void this.upload(session, audio, 0, false, "");
  }
}

/** Called directly from the Start voice play gesture, before awaiting permission. */
export const captureHandsFreeMicrophone: VoiceCaptureFactory = async (receive, lost) => {
  if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === "undefined" || typeof AudioWorkletNode === "undefined") throw new MicrophoneStartupError("unsupported");
  let context: AudioContext;
  try { context = new AudioContext({ latencyHint: "interactive" }); }
  catch (error) { throw microphoneStartupError(error, "audio"); }
  let stream: MediaStream | undefined, source: MediaStreamAudioSourceNode | undefined, node: AudioWorkletNode | undefined, closing = false;
  const close = () => {
    if (closing) return; closing = true;
    if (node) { node.port.onmessage = null; node.disconnect(); node.port.close(); }
    source?.disconnect(); stream?.getTracks().forEach(track => track.stop());
    void context.close().catch(() => undefined);
  };
  let stage: MicrophoneStartupStage = "audio";
  try {
    // Unlock the audio context in the initiating gesture. Both requests start immediately.
    const resumed = context.resume();
    void resumed.catch(() => undefined);
    stage = "microphone";
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    stage = "audio";
    await resumed;
    await context.audioWorklet.addModule("/living-dungeon/voice-capture.js");
    source = context.createMediaStreamSource(stream);
    node = new AudioWorkletNode(context, "living-voice-capture", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
    node.port.onmessage = event => { if (!closing && event.data instanceof Float32Array) receive(event.data); };
    node.onprocessorerror = () => { if (!closing) lost(); };
    const track = stream.getAudioTracks()[0];
    track.addEventListener("ended", () => { if (!closing) lost(); });
    source.connect(node); node.connect(context.destination); // Processor leaves its output silent.
    return { sampleRate: context.sampleRate, echoCancellation: track.getSettings().echoCancellation === true, close };
  } catch (error) { close(); throw microphoneStartupError(error, stage); }
};
