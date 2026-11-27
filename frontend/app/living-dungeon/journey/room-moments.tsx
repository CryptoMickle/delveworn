"use client";
import { characterName } from "../character-identity";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { beatDuration, preparationGroup, type RoomBeat, type RoomTurn } from "./room-events";
import type { World } from "./engine";
import { LoosePropArt } from "./prop-art";
import { interactionHand, interactionLandingSize } from "./interaction-presentation";
import { InteractionArt } from "./interaction-art";
import { useAnimationPhase } from "./use-animation-phase";
import styles from "./journey.module.css";

export function useRoomPlayback(moment: RoomTurn | null, holdStart = false, initialSpeed = 1) {
  const [speed,setSpeed]=useState(initialSpeed);
  const [playback, setPlayback] = useState({ id: "", index: 0, paused: false, replay: 0 });
  const same = playback.id === moment?.id;
  const index = same ? playback.index : 0, paused = same && playback.paused, replay = same ? playback.replay : 0;
  const beat = moment?.beats[index] ?? null;
  // Only this turn's initial presentation waits. Next/Done and Replay bypass
  // the latch; releasing it never changes the player's explicit Pause.
  const waiting = holdStart && index === 0 && replay === 0;
  const held = paused || waiting;
  const key = `${moment?.id}:${index}:${replay}`;
  const clock = useRef({ key: "", elapsed: 0 });
  const update = (next: number, pause = paused) => { if (moment) setPlayback({ id: moment.id, index: next, paused: pause, replay }); };
  useEffect(() => {
    if (clock.current.key !== key) clock.current = { key, elapsed: 0 };
    if (!moment || !beat || held) return;
    const duration = beat.route && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 100 : beatDuration(beat);
    const started = performance.now();
    const timer = setTimeout(() => setPlayback({ id: moment.id, index: index + 1, paused: false, replay }), Math.max(0, duration-clock.current.elapsed)/speed);
    return () => { clearTimeout(timer); clock.current.elapsed += (performance.now()-started)*speed; };
  }, [moment, beat, index, held, replay, speed, key]);
  return { beat, index, paused: held, manuallyPaused: paused, waiting, speed, setSpeed, fastSpeed: initialSpeed > 1 ? initialSpeed : 2, key, preparing: !!moment && preparationGroup(moment.beats, index), next: () => update(index + 1),
    skip: () => update(moment?.beats.length ?? 0), pause: () => update(index, !paused),
    replay: () => { if (moment) setPlayback({ id: moment.id, index: 0, paused: false, replay: replay + 1 }); } };
}
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
export function RoomMoment({ beat, world, speed = 1, paused = false, preparing = false }: { beat: RoomBeat; world: World; speed?: number; paused?: boolean; preparing?: boolean }) {
  const art = useRef<HTMLDivElement>(null);
  useAnimationPhase(art, speed, beatDuration(beat));
  const { point } = beat;
  const textPoint = { left: `${clamp(point.left, 43, 57)}%`, top: `${beat.kind === "speech" ? clamp(point.top - 55, 4, 22) : clamp(point.top + 7, 10, 70)}%` };
  const motion = { left: `${point.left}%`, top: `${point.top - 5}%`, "--from-left": `${beat.from?.left ?? point.left}%`, "--from-top": `${(beat.from?.top ?? point.top) - 5}%` } as CSSProperties;
  if (beat.kind === "throw" && beat.item) {
    const hand = interactionHand(beat.from ?? point, beat.source ?? "player", point);
    const footprint = interactionLandingSize(beat.item, world);
    Object.assign(motion, {
      top: `${point.top}%`, width: `${footprint.width}%`, aspectRatio: footprint.aspect,
      "--from-left": `${hand.left}%`, "--from-top": `${hand.top}%`,
      "--arc-left": `${(hand.left + point.left) / 2}%`, "--arc-top": `${Math.min(hand.top, point.top) - 4}%`,
      "--release-tilt": hand.left < point.left ? "-58deg" : "58deg",
    });
  }
  const animation = { "--item-duration": `${Math.min(1100, beatDuration(beat) - 50) / speed}ms`, "--item-play-state": paused ? "paused" : "running" } as CSSProperties;
  return <div ref={art} style={animation} className={styles.roomMoment} aria-label="Room action" role="status" aria-live="polite" data-room-event={beat.kind}>
    <InteractionArt beat={beat} world={world} />
    {beat.kind === "speech" ? <div className={styles.sceneSpeech} style={textPoint}><b>{characterName({id:beat.target,name:beat.name})}</b><q>{beat.text}</q></div>
      : <>
        {!beat.interaction && beat.item && ["transfer", "craft", "throw"].includes(beat.kind) && <div className={styles.momentItem} data-projectile={beat.kind === "throw" || undefined} style={motion}><LoosePropArt thing={beat.item} world={world} /></div>}
        {!beat.interaction && !(["approach", "interrupted"].includes(beat.kind)) && <div className={styles.momentRing} data-kind={beat.kind} style={{ left: `${point.left}%`, top: `${point.top - 5}%` }} aria-hidden="true" />}
        <div className={styles.momentLabel} data-moving={beat.kind === "approach" || undefined} data-interrupted={beat.kind === "interrupted" || undefined} style={beat.kind === "interrupted" ? {left:"50%",top:"34%"} : textPoint}>{beat.kind === "interrupted" && <b>Plan stopped</b>}{preparing && <b>Preparing materials · </b>}<span>{beat.text}</span></div>
        {!beat.interaction && beat.kind === "wet" && <svg className={styles.momentSplash} style={{ left: `${point.left}%`, top: `${point.top - 10}%` }} viewBox="0 0 100 100" aria-hidden="true"><path d="m50 60-25-20m25 20 28-28m-28 28 7-41m-7 41-30 2m30-2 29 9" fill="none" stroke="#bbdce3" strokeWidth="4" strokeLinecap="round" /></svg>}
        {beat.kind === "damage" && <svg className={styles.momentSplash} data-impact={beat.cause ?? "other"} style={{ left: `${point.left}%`, top: `${point.top - 10}%` }} viewBox="0 0 100 100" aria-hidden="true">
          {beat.cause === "fire" ? <path d="M51 87C19 86 24 64 38 46Q38 59 45 60Q61 37 55 16C83 40 86 75 64 85Z" fill="#ec862d" stroke="#ffd480" strokeWidth="3" />
            : beat.cause === "melee" && beat.weapon === "equipped-sword" ? <path d="M19 78Q50 56 81 17M35 85Q62 63 76 42" fill="none" stroke="#f0b392" strokeWidth="5" />
            : <path d="M22 46L37 50M35 23L43 38M66 23L59 39M79 46L65 51M67 77L59 64M35 78L42 64" fill="none" stroke="#f4cd96" strokeWidth="5" strokeLinecap="round" />}
        </svg>}
      </>}
  </div>;
}
export function RoomMomentControls({ moment, playback }: { moment: RoomTurn; playback: ReturnType<typeof useRoomPlayback> }) {
  return <div className={styles.momentControls} aria-label="Room playback" data-interrupted={!playback.beat && !!moment.interruption || undefined}>
    <span role={!playback.beat ? "status" : undefined}>{playback.beat ? `${playback.index + 1}/${moment.beats.length} · ${playback.waiting ? "Preparing Tilly’s voice… · " : ""}${playback.beat.kind === "speech" ? playback.beat.name === "You" ? "You speak" : `${characterName({id:playback.beat.target,name:playback.beat.name})} speaks` : playback.beat.text}` : moment.interruption ? <><strong>Turn {moment.turn} · Plan stopped</strong>{moment.interruption}</> : `Turn ${moment.turn} · Finished`}</span>
    <div><button aria-label={`Playback speed ${playback.speed}×`} onClick={()=>playback.setSpeed(playback.speed === 1 ? playback.fastSpeed : 1)}>{playback.speed}×</button>{playback.beat ? <><button onClick={playback.pause}>{playback.manuallyPaused ? "Play" : "Pause"}</button><button onClick={playback.next}>Next</button><button onClick={playback.skip}>Done</button></> : <button onClick={playback.replay}>Replay room action</button>}</div>
  </div>;
}
