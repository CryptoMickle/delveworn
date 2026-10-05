"use client";
import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { JourneySoundController, INITIAL_JOURNEY_SOUND_SNAPSHOT } from './sound-engine';
import type { JourneySoundCue } from './sound-palette';
import type { World } from './engine';
import type { RoomBeat } from './room-events';
import { beatDuration } from './room-events';
import { roomAmbience, soundForBeat } from './sound-scene';
import styles from './sound-controls.module.css';

export function useJourneySound() {
  const controller = useRef<JourneySoundController | null>(null);
  const requestedAmbience = useRef<ReturnType<typeof roomAmbience>>(null);
  const requestedMix = useRef({ voiceActive: false, microphoneBusy: false, voiceListening: false });
  const walkSerial = useRef(0);
  const [snapshot, setSnapshot] = useState(INITIAL_JOURNEY_SOUND_SNAPSHOT);
  useEffect(() => {
    const audio = new JourneySoundController(); controller.current = audio;
    audio.setAmbience(requestedAmbience.current); audio.setMix(requestedMix.current);
    const unsubscribe = audio.subscribe(() => setSnapshot(audio.getSnapshot()));
    const frame = requestAnimationFrame(() => setSnapshot(audio.getSnapshot()));
    const hide = () => { if (document.hidden) audio.pause(); };
    const pause = () => audio.pause();
    document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', pause); window.addEventListener('blur', pause);
    return () => { cancelAnimationFrame(frame); unsubscribe(); document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', pause); window.removeEventListener('blur', pause); audio.destroy(); controller.current = null; };
  }, []);
  const actions = useMemo(() => ({
    nextWalkId: () => ++walkSerial.current,
    unlock: (event?: SyntheticEvent) => { if (event?.target instanceof Element && event.target.closest('[data-sound-toggle]')) return; if (!event || event.isTrusted) void controller.current?.activate(); },
    play: (cue: JourneySoundCue, pan = 0, id?: string) => controller.current?.play(cue, pan, id) ?? false,
    stopEffects: () => controller.current?.stopEffects(),
    isOutputActive: () => controller.current?.isOutputActive() ?? false,
    setAmbience: (world: World) => { requestedAmbience.current = roomAmbience(world); controller.current?.setAmbience(requestedAmbience.current); },
    setMix: (mix: { voiceActive: boolean; microphoneBusy: boolean; voiceListening?: boolean }) => { requestedMix.current = { ...mix, voiceListening: mix.voiceListening ?? false }; controller.current?.setMix(mix); },
    setMuted: (value: boolean) => { controller.current?.setMuted(value); if (!value) void controller.current?.activate(); },
    setEffectsLevel: (value: number) => controller.current?.setEffectsLevel(value),
    setAmbienceLevel: (value: number) => controller.current?.setAmbienceLevel(value),
  }), []);
  return { ...snapshot, ...actions, bridge: actions };
}
export type JourneySoundBridge = ReturnType<typeof useJourneySound>['bridge'];
export function SoundControls({ sound }: { sound: ReturnType<typeof useJourneySound> }) {
  return <fieldset className={styles.sound} aria-label="Room sound settings">
    <legend>Room sound</legend>
    <button data-sound-toggle disabled={!sound.available} aria-pressed={!sound.muted} onClick={() => sound.paused && !sound.muted ? sound.unlock() : sound.setMuted(!sound.muted)}>{!sound.available ? 'Sound unavailable' : sound.muted ? 'Sound off' : sound.paused ? 'Resume sound' : 'Sound on'}</button>
    <label>Effects volume<input type="range" min="0" max="100" step="5" value={Math.round(sound.effectsLevel * 100)} onChange={e => sound.setEffectsLevel(Number(e.target.value) / 100)} /></label>
    <label>Room ambience<input type="range" min="0" max="100" step="5" value={Math.round(sound.ambienceLevel * 100)} onChange={e => sound.setAmbienceLevel(Number(e.target.value) / 100)} /></label>
    <small>Tilly’s voice has its own controls. Voice play keeps ambience and footsteps quiet. Brief action sounds pause listening.</small>
  </fieldset>;
}
function cancelWhenAway(cancel: () => void) {
  const hide = () => { if (document.hidden) cancel(); };
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('pagehide', cancel); window.addEventListener('blur', cancel);
  return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', cancel); window.removeEventListener('blur', cancel); };
}
export function useSceneSound(sound: JourneySoundBridge | undefined, world: World, beat: RoomBeat | null, key: string, paused: boolean, speed: number, walking: { key: number; duration: number; pan: number } | null) {
  useEffect(() => { sound?.setAmbience(world); }, [sound, world]);
  const beatClock = useRef({key: '', elapsed: 0});
  useEffect(() => {
    if (beatClock.current.key !== key) beatClock.current = {key, elapsed: 0};
    if (!sound || !beat || paused) return;
    const elapsed = beatClock.current.elapsed, started = performance.now();
    const pan = Math.max(-.7, Math.min(.7, (beat.point.left - 50) / 70));
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (beat.route && beat.route.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (let at = 0, step = 0; at < beatDuration(beat) - 80; at += 430, step++) {
        if (at < elapsed) continue;
        const id = `${key}:step:${step}`;
        timers.push(setTimeout(() => sound.play('stone-step', pan, id), (at - elapsed) / speed));
      }
    } else soundForBeat(beat).forEach((cue, index) => { if (index * 120 < elapsed) return; timers.push(setTimeout(() => sound.play(cue, pan, `${key}:${index}`), (index * 120 - elapsed) / speed)); });
    const removeAway = cancelWhenAway(() => { timers.forEach(clearTimeout); sound.stopEffects(); });
    return () => { removeAway(); beatClock.current.elapsed += (performance.now() - started) * speed; timers.forEach(clearTimeout); sound.stopEffects(); };
  }, [sound, beat, key, paused, speed]);
  useEffect(() => {
    if (!sound || !walking) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let at = 0, step = 0; at < walking.duration; at += 430, step++) {
      const id = `walk:${walking.key}:${step}`;
      timers.push(setTimeout(() => sound.play('stone-step', walking.pan, id), at));
    }
    const removeAway = cancelWhenAway(() => { timers.forEach(clearTimeout); sound.stopEffects(); });
    return () => { removeAway(); timers.forEach(clearTimeout); sound.stopEffects(); };
  }, [sound, walking]);
  useEffect(() => () => sound?.stopEffects(), [sound]);
}
