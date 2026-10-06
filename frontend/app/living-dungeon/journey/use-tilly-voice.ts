"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { TillyPcmProcessor, TillyPlayoutBuffer, VOICE_PITCH_RATE, VOICE_SAMPLE_RATE } from "./voice-audio";

type VoicePlaybackOptions = { onPlaybackStarted?: () => void; onSettled?: () => void; startupTimeoutMs?: number };
type Playback = { controller: AbortController; sources: Set<AudioBufferSourceNode>; timer?: ReturnType<typeof setTimeout>; startupTimer?: ReturnType<typeof setTimeout>; started: boolean; onSettled?: () => void };
export function useTillyVoice() {
  const context = useRef<AudioContext | null>(null), playing = useRef<Playback | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "speaking">("idle");
  const [error, setError] = useState("");
  const stop = useCallback(() => {
    const old = playing.current; playing.current = null;
    if (old) { clearTimeout(old.timer); clearTimeout(old.startupTimer); old.onSettled?.(); old.controller.abort(); for (const source of old.sources) { source.onended = null; try { source.stop(); } catch {} source.disconnect(); } old.sources.clear(); }
    setStatus("idle");
  }, []);
  // Call in the tap handler, before microphone permission or any network awaits.
  const unlock = useCallback(() => {
    try {
      context.current ??= new AudioContext({ latencyHint: "interactive" });
      void context.current.resume().catch(() => setError("Tap Listen to enable audio, or read the reply."));
      const buffer = context.current.createBuffer(1, 1, VOICE_SAMPLE_RATE);
      const source = context.current.createBufferSource(); source.buffer = buffer; source.connect(context.current.destination); source.onended = () => source.disconnect(); source.start();
      setError("");
    } catch { setError("This browser could not play Tilly’s voice. Her replies remain readable."); }
  }, []);
  const say = useCallback(async (text: string, options: VoicePlaybackOptions = {}) => {
    stop(); setError("");
    const audio = context.current;
    if (!audio) { setError("Tap Listen to enable audio, or read the reply."); options.onSettled?.(); return; }
    const session: Playback = { controller: new AbortController(), sources: new Set(), started: false, onSettled: options.onSettled };
    playing.current = session; setStatus("loading");
    session.timer = setTimeout(() => session.controller.abort(), 25_000);
    if (options.startupTimeoutMs !== undefined) session.startupTimer = setTimeout(() => {
      if (playing.current !== session || session.started) return;
      stop(); setError("Tilly’s voice took too long to start. You can still read the reply or listen again.");
    }, Math.max(1000, Math.min(25_000, options.startupTimeoutMs)));
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    let networkDone = false, total = 0, samples = 0;
    const playout = new TillyPlayoutBuffer();
    const complete = () => {
      if (session.sources.size || playing.current !== session) return;
      if (networkDone) { clearTimeout(session.timer); clearTimeout(session.startupTimer); playing.current = null; session.onSettled?.(); setStatus("idle"); }
      else setStatus("loading");
    };
    const schedule = (pcm: Float32Array, when: number) => {
      if (!pcm.length || playing.current !== session) return;
      samples += pcm.length;
      const buffer = audio.createBuffer(1, pcm.length, VOICE_SAMPLE_RATE); buffer.copyToChannel(pcm as Float32Array<ArrayBuffer>, 0);
      const source = audio.createBufferSource(); source.buffer = buffer; source.playbackRate.value = VOICE_PITCH_RATE;
      source.connect(audio.destination); session.sources.add(source);
      source.onended = () => { source.disconnect(); session.sources.delete(source); complete(); };
      source.start(when);
      if (!session.started) {
        session.started = true; clearTimeout(session.startupTimer);
        options.onPlaybackStarted?.();
      }
      setStatus("speaking");
    };
    const queue = (pcm: Float32Array, done = false) => {
      for (const block of playout.push(pcm, audio.currentTime, done)) schedule(block.pcm, block.when);
    };
    try {
      if (audio.state !== "running") await Promise.race([audio.resume(), new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Tap Listen to enable audio, or read the reply.")), 2000))]);
      if (playing.current !== session || session.controller.signal.aborted) return;
      const response = await fetch("/api/living-dungeon/speak", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, voice: "marin", format: "pcm" }), signal: session.controller.signal });
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        throw new Error(typeof failure?.message === "string" && failure.message.length <= 300 ? failure.message : "Tilly’s voice is unavailable. You can still read her reply.");
      }
      if (response.headers.get("content-type")?.split(";")[0] !== "audio/pcm" || !response.body) throw new Error("The voice reply could not be played. You can still read it.");
      reader = response.body.getReader();
      const processor = new TillyPcmProcessor();
      while (true) {
        const part = await reader.read();
        if (playing.current !== session || session.controller.signal.aborted) return;
        if (part.done) break;
        total += part.value.length;
        if (total > 1_000_000) throw new Error("The voice reply was too long. You can still read it.");
        queue(processor.push(part.value));
      }
      queue(processor.finish(), true);
      if (!samples) throw new Error("No voice audio arrived. You can still read the reply.");
      clearTimeout(session.timer); networkDone = true;
      // Bound playback even if a browser suspends audio without a visibility event.
      session.timer = setTimeout(() => { if (playing.current === session) { stop(); setError("Audio paused. Tap Listen to hear the reply again."); } }, Math.max(1000, (playout.endTime - audio.currentTime) * 1000 + 3000));
      complete();
    } catch (e) {
      if (playing.current === session) { stop(); setError(e instanceof Error && e.name !== "AbortError" ? e.message : "The voice was interrupted. You can still read the reply."); }
    } finally { void reader?.cancel().catch(() => undefined); }
  }, [stop]);
  useEffect(() => {
    const hidden = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", hidden); window.addEventListener("pagehide", stop);
    return () => { document.removeEventListener("visibilitychange", hidden); window.removeEventListener("pagehide", stop); stop(); void context.current?.close().catch(() => undefined); context.current = null; };
  }, [stop]);
  return { status, error, unlock, say, stop, active: status !== "idle" };
}
