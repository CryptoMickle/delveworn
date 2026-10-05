"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Status = "idle" | "permission" | "recording" | "transcribing";
type Session = { generation: number; requesting?: boolean; stream?: MediaStream; recorder?: MediaRecorder; timer?: ReturnType<typeof setInterval>; controller?: AbortController; chunks: Blob[] };
export function useDictation(onText: (text: string) => void) {
  const [status, setStatus] = useState<Status>("idle"), [error, setError] = useState(""), [seconds, setSeconds] = useState(0);
  const pending = useRef<Blob | null>(null);
  const [canRetry, setCanRetry] = useState(false), [retryIn, setRetryIn] = useState(0);
  const session = useRef<Session>({ generation: 0, chunks: [] });
  const receive = useRef(onText);
  useEffect(() => { receive.current = onText; }, [onText]);
  const cancel = useCallback(() => {
    const old = session.current;
    session.current = { generation: old.generation + 1, chunks: [] };
    clearInterval(old.timer); old.controller?.abort();
    if (old.recorder?.state === "recording") old.recorder.stop();
    old.stream?.getTracks().forEach(track => track.stop()); old.chunks.length = 0;
    pending.current = null; setCanRetry(false); setRetryIn(0); setError("");
    setStatus("idle");
  }, []);
  useEffect(() => {
    const hide = () => { if (document.hidden) cancel(); };
    document.addEventListener("visibilitychange", hide); window.addEventListener("pagehide", cancel);
    return () => { document.removeEventListener("visibilitychange", hide); window.removeEventListener("pagehide", cancel); cancel(); };
  }, [cancel]);
  useEffect(() => {
    if (!retryIn) return;
    const timer = setTimeout(() => setRetryIn(value => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [retryIn]);
  async function upload(s: Session, audio: Blob) {
    setStatus("transcribing"); setError(""); setCanRetry(false); s.controller = new AbortController();
    const timeout = setTimeout(() => s.controller?.abort(), 28000);
    let retryable = true;
    try {
      const response = await fetch("/api/living-dungeon/transcribe", { method: "POST", headers: { "content-type": audio.type }, body: audio, signal: s.controller.signal });
      const body = await response.json();
      if (session.current !== s) return;
      if (!response.ok || typeof body.text !== "string" || !body.text.trim() || body.text.length > 1000) {
        retryable = response.status === 429 || response.status >= 500;
        if (response.status === 429 && Number.isFinite(body.retryAfterSeconds)) setRetryIn(Math.max(0, Math.min(3600, Math.ceil(body.retryAfterSeconds))));
        throw new Error(body.message || "No words were recognised. Try again or type instead.");
      }
      pending.current = null; setCanRetry(false); setRetryIn(0);
      receive.current(body.text.trim()); setStatus("idle");
    } catch (e) {
      if (session.current === s) {
        // Keep only this short recording in memory. Never auto-resend or save it.
        pending.current = retryable ? audio : null; setCanRetry(retryable); setStatus("idle");
        setError(e instanceof Error && e.name !== "AbortError" ? e.message : "Voice input timed out. Retry this recording or write your idea.");
      }
    } finally { clearTimeout(timeout); if (session.current === s) s.controller = undefined; }
  }
  function retry() {
    if (pending.current && !retryIn && !session.current.controller) void upload(session.current, pending.current);
  }
  function stop() {
    const s = session.current;
    clearInterval(s.timer);
    if (s.recorder?.state === "recording") s.recorder.stop();
    s.stream?.getTracks().forEach(track => track.stop());
  }
  async function start() {
    if (session.current.stream || session.current.controller || session.current.requesting) return;
    pending.current = null; setCanRetry(false); setRetryIn(0); setError(""); setSeconds(0);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setError("This browser cannot record audio. Choose Write instead."); return; }
    const s: Session = { generation: session.current.generation + 1, requesting: true, chunks: [] };
    session.current = s; setStatus("permission");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session.current !== s) { stream.getTracks().forEach(t => t.stop()); return; }
      s.requesting = false; s.stream = stream;
      const mimeType = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find(type => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw new Error("format");
      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 64000 }); s.recorder = recorder;
      recorder.ondataavailable = event => { if (session.current === s && event.data.size) s.chunks.push(event.data); };
      recorder.onerror = () => { if (session.current === s) { cancel(); setError("Recording stopped unexpectedly. Your draft is safe."); } };
      recorder.onstop = async () => {
        if (session.current !== s) return;
        clearInterval(s.timer); stream.getTracks().forEach(t => t.stop()); s.stream = undefined;
        const audio = new Blob(s.chunks, { type: recorder.mimeType }); s.chunks.length = 0;
        if (audio.size < 64 || audio.size > 2_000_000) { cancel(); setError("Try a short recording with a few words. Your draft is safe."); return; }
        await upload(s, audio);
      };
      recorder.start(); setStatus("recording");
      const started = Date.now();
      s.timer = setInterval(() => { const elapsed = Math.floor((Date.now() - started) / 1000); setSeconds(elapsed); if (elapsed >= 60) stop(); }, 500);
    } catch (e) {
      if (session.current !== s) return;
      cancel(); setError(e instanceof Error && e.name === "NotAllowedError" ? "Microphone access was not allowed. You can enable it in browser settings or choose Write instead." : "The microphone could not start. Choose Write instead, or try again.");
    }
  }
  return { status, error, seconds, start, stop, cancel, retry, canRetry, retryIn, active: status !== "idle" };
}
