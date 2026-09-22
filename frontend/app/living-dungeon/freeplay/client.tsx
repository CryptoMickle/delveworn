"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AtlasSprite, CastSprite, MILO_PORTRAIT, ROOK_PORTRAIT } from "../mind/art";
import { SAVE_KEY, LEGACY_SAVE_KEYS, roomConditions, itemCondition, PROMISES, relationship, upgradeLegacy, binding, checkProposal, newSave, preparation, resolve, restoreSave, type Proposal, type Save, type World } from "./v3/engine";
import type { Reply } from "./v3/ai.server";
import { CHARACTER_SCALE, PROP_SCALE, sceneSize, type SceneCharacter } from "../scene-scale";
import { WaterJugArtwork, WorkbenchArtwork, WORKBENCH_WIDTH, WORKBENCH_ASPECT, onWorkbench } from "../item-art";
import styles from "./freeplay.module.css";

type Reviewed = { proposal: Proposal; snapshot: string };
const exampleWords = ["Soak the cloak with water, then use it to smother the torch. Leave Gary alone for now.", "Wrap the bell in the cloak so I can carry it quietly.", "Ask Gary why he is guarding Milo, and listen to his answer.", "Ask Gary to lend me his key. I promise to return it before we leave.", "Build a screen from the planks and cloak, so I can use it to hide what I do next."];
const placeName = (place: string) => ({ player: "Your satchel", gary: "Gary carries", milo: "Milo carries", entry: "Entrance", table: "Worktable", gate: "Exit gate" }[place] ?? place);
function Room({ world, selected, onSelect }: { world: World; selected: string | null; onSelect: (id: string) => void }) {
  const conditions = roomConditions(world);
  const burnTime = conditions.fires.length ? Math.min(...world.things.filter(t => conditions.fires.includes(t.id)).map(t => Math.max(0, (t.litAt ?? world.turn) + 2 - world.turn))) : 0;
  const position = (place: string) => ({ entry: { left: 18, top: 79 }, table: { left: 48, top: 64 }, gate: { left: 84, top: 58 } }[place] ?? { left: 48, top: 64 });
  const props = world.things.filter(t => t.kind === "object" && ["torch", "bell", "water-jug"].includes(t.id) && ["entry", "table", "gate"].includes(t.place) && !world.attachments.some(a => a.material === t.id));
  const renderProp = (t: (typeof props)[number]) => {
    const bench = onWorkbench(t); const slot = t.id === "water-jug" ? 0 : 1; const spot = bench ? { left: [26, 60][slot], top: 24 + slot * 5 } : t.id === "torch" ? { left: 49, top: 34 } : t.place === "entry" ? { left: 10 + slot * 14, top: 34 } : t.place === "gate" ? { left: 70 + slot * 14, top: 64 } : { left: 52 + slot * 14, top: 86 }; return <button key={t.id} className={styles.roomProp} style={{ ...sceneSize(t.id === "water-jug" ? PROP_SCALE.jug : t.id === "torch" ? { height: 104, aspect: 70 / 110 } : PROP_SCALE.bell, bench ? WORKBENCH_WIDTH : 1000), left: `${spot.left}%`, top: `${spot.top}%` }} onClick={() => onSelect(t.id)} aria-label={`Inspect ${t.name}`} aria-pressed={selected === t.id}>
    {t.id === "bell" ? <AtlasSprite part="bell" /> : t.id === "water-jug" ? <WaterJugArtwork /> : <svg viewBox="0 0 70 110" aria-hidden="true"><path d="M25 52H43L40 105H28Z" fill="#7b4f2c" stroke="#c6a06b" strokeWidth="3"/><path d="M20 42H48L44 65H24Z" fill="#796d57" stroke="#ceb57b" strokeWidth="3"/>{t.tags.includes("burning") ? <><path d="M33 3Q33 23 48 24Q60 48 34 51Q5 48 23 23Q30 16 33 3" fill="#d47a28"/><path d="M33 20Q47 39 34 48Q19 40 33 20" fill="#ffe099"/></> : <path d="M24 43 43 52M43 43 24 52" stroke="#adb9a1" strokeWidth="4" />}</svg>}
    <small>{t.id === "torch" ? t.tags.includes("burning") ? "LIGHT" : "UNLIT" : t.id === "bell" ? t.tags.includes("quiet") ? "MUFFLED" : "BELL" : `WATER ${t.water ?? 0}/2`}</small>
      </button>;
  };
  return <div className={styles.room} aria-label="The room as it is now">
    <div className={styles.roomTop}><span>THE WATCH ROOM</span><span>Turn {world.turn} · Suspicion {world.alert}/5</span></div>
    <div className={`${styles.painting} ${conditions.dark ? styles.darkRoom : ""} ${conditions.smoke ? styles.smokyRoom : ""}`} data-light={conditions.dark ? "dark" : "lit"} data-smoke={conditions.smoke ? "present" : "clear"}>
      <div className={styles.atmosphere} aria-hidden="true" />
      <div className={styles.workspace} style={{ width: `${WORKBENCH_WIDTH / 10}%`, aspectRatio: String(WORKBENCH_ASPECT) }} role="group" aria-label="Worktable">
        <WorkbenchArtwork />{props.filter(onWorkbench).map(renderProp)}
      </div>
      {world.things.filter(t => t.kind === "person").map(t => <button key={t.id} className={`${styles.figure} ${styles[t.place]} ${styles[t.id]}`} style={sceneSize(CHARACTER_SCALE[t.id as SceneCharacter])} onClick={() => onSelect(t.id)} aria-label={`Inspect ${t.name}`} aria-pressed={selected === t.id}>
        <CastSprite character={t.id as SceneCharacter} /><b>{t.name === "Milo Wrongturn" ? "Milo" : t.name}</b><small>{t.tags.join(" · ") || (t.id === "gary" ? world.garyPermission ? "Helping" : world.alert ? "Suspicious" : "Watching" : "")}</small>
      </button>)}
      <span className={styles.zoneEntry}>ENTRANCE</span><span className={styles.zoneTable}>WORKTABLE</span><span className={styles.zoneGate}>{world.things.find(t => t.id === "door")?.tags.includes("open") ? "GATE OPEN" : "GATE CLOSED"}</span>
      {props.filter(t => !onWorkbench(t)).map(renderProp)}
      {conditions.braced && <div className={styles.gateBrace} aria-label="The gate is held open by a support"><span />GATE BRACED</div>}
      {world.lastSound && <div className={styles.soundMark} style={{ left: `${position(world.lastSound.place).left}%`, top: `${position(world.lastSound.place).top - 12}%` }} role="img" aria-label={`Last sound at the ${world.lastSound.place}`}>◎</div>}
      {conditions.fires.map(id => { const t = world.things.find(t => t.id === id)!; const spot = position(t.place === "player" ? world.things.find(t => t.id === "player")!.place : t.place); return <div key={id} className={styles.fireMark} style={{ left: `${spot.left}%`, top: `${spot.top - 14}%` }} role="img" aria-label={`${t.name}: burning`}><span />{t.name}</div>; })}
      {world.things.filter(t => t.id.startsWith("made-") && ["table", "entry", "gate"].includes(t.place) && !world.attachments.some(a => a.material === t.id)).map((t, i) => { const spot = position(t.place); return <button key={t.id} className={styles.made} style={{ left: `${spot.left + i % 2 * 12}%`, top: `${spot.top + 14 + Math.floor(i / 2) * 7}%` }} onClick={() => onSelect(t.id)} aria-label={`Inspect ${t.name}`}><span aria-hidden="true">◇</span>{t.name}</button>; })}
    </div>
    <div className={styles.conditions} aria-label="Room conditions"><b>{conditions.dark ? "Dark" : "Lit"}{conditions.smoke ? " · Smoke" : ""}{conditions.braced ? " · Gate braced" : ""}</b><span>{conditions.smoke ? `Smoke helps conceal your next move. The next fire burns out after ${burnTime} more ${burnTime === 1 ? "attempt" : "attempts"}.` : conditions.dark ? "Darkness helps conceal your next move past Gary." : "Gary can see the room clearly."}</span></div>
    <div className={styles.roomBottom}>Select a person or object. Looking costs nothing; only an attempt makes time pass.</div>
  </div>;
}
export default function FreeplayClient() {
  const [save, setSave] = useState<Save | null>(null), [words, setWords] = useState("");
  const [review, setReview] = useState<Reviewed | null>(null), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const [selected, setSelected] = useState<string | null>(null), [result, setResult] = useState<string[]>([]), [storageNotice, setStorageNotice] = useState("");
  const [conflict, setConflict] = useState(false), [confirmReset, setConfirmReset] = useState(false);
  const current = useRef<Save | null>(null), storedRaw = useRef<string | null>(null), canSave = useRef(true);
  const request = useRef<{ generation: number; controller: AbortController | null }>({ generation: 0, controller: null });
  const legacyRaw = useRef<Record<string, string | null>>({}), migrating = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  function stop(message = "Stopped waiting. Your words and room are unchanged.") {
    request.current.generation++; request.current.controller?.abort(); request.current.controller = null; setBusy(false); setMessage(message);
  }
  useEffect(() => {
    const pendingRequest = request.current;
    const initialize = requestAnimationFrame(() => {
    let loaded: Save;
    try {
      const raw = localStorage.getItem(SAVE_KEY); storedRaw.current = raw;
      const parsed: unknown = raw !== null ? JSON.parse(raw) : null;
      if (raw !== null && !restoreSave(parsed)) throw new Error("invalid");
      if (raw !== null) loaded = parsed as Save;
      else {
        legacyRaw.current = Object.fromEntries(LEGACY_SAVE_KEYS.map(key => [key, localStorage.getItem(key)])); migrating.current = true;
        const prior = LEGACY_SAVE_KEYS.map(key => legacyRaw.current[key]).find(raw => raw !== null);
        if (prior !== undefined) {
          const upgraded = upgradeLegacy(JSON.parse(prior));
          if (!upgraded) throw new Error("invalid legacy save");
          loaded = upgraded;
        } else loaded = newSave();
      }
    } catch { loaded = newSave(); canSave.current = false; setStorageNotice("This room is running for this visit only: its saved data could not be read. Existing data has been left untouched."); }
    current.current = loaded; setSave(loaded);
    });
    const changed = (event: StorageEvent) => {
      if (event.key === SAVE_KEY || event.key === null || (migrating.current && LEGACY_SAVE_KEYS.some(key => key === event.key))) { stop("Another tab changed this practice. Reload to continue with that room."); setReview(null); setConflict(true); }
    };
    window.addEventListener("storage", changed);
    return () => { cancelAnimationFrame(initialize); pendingRequest.generation++; pendingRequest.controller?.abort(); window.removeEventListener("storage", changed); };
  }, []);
  const world = save ? restoreSave(save) : null;
  const inspected = world?.things.find(t => t.id === selected);
  const checked = review && world ? checkProposal(world, review.proposal) : null;
  function persist(next: Save): boolean {
    if (canSave.current) {
      try {
        if (localStorage.getItem(SAVE_KEY) !== storedRaw.current || (migrating.current && LEGACY_SAVE_KEYS.some(key => localStorage.getItem(key) !== legacyRaw.current[key]))) { setConflict(true); stop("Another tab changed this room. Reload before acting."); return false; }
        const raw = JSON.stringify(next); localStorage.setItem(SAVE_KEY, raw); storedRaw.current = raw; migrating.current = false;
      } catch { canSave.current = false; setStorageNotice("Changes continue for this visit, but this browser could not save them. Reloading may lose this practice."); }
    }
    current.current = next; setSave(next); return true;
  }
  async function ask() {
    if (!save || !world || busy || conflict || !words.trim() || world.won) return;
    const snapshot = binding(save), generation = ++request.current.generation, requestId = crypto.randomUUID();
    const controller = new AbortController(); request.current.controller = controller;
    setBusy(true); setReview(null); setMessage(""); setResult([]);
    const timeout = setTimeout(() => controller.abort(), 21000);
    try {
      const response = await fetch("/api/living-dungeon/freeplay", { method: "POST", headers: { "content-type": "application/json" }, signal: controller.signal, body: JSON.stringify({ text: words, save, requestId }) });
      if (!response.ok) throw new Error("request");
      const reply = await response.json() as Reply;
      if (request.current.generation !== generation || !current.current || binding(current.current) !== snapshot) return;
      if (reply.runId !== save.runId || reply.revision !== world.turn || reply.requestId !== requestId) throw new Error("stale reply");
      if (reply.source === "ai" && reply.proposal) { setReview({ proposal: reply.proposal, snapshot }); requestAnimationFrame(() => panel.current?.focus()); }
      else setMessage(reply.message || "Rook has no proposal yet. Nothing happened.");
    } catch { if (request.current.generation === generation) setMessage("Rook could not finish considering that idea. Your words and room are unchanged."); }
    finally { clearTimeout(timeout); if (request.current.generation === generation) { setBusy(false); request.current.controller = null; } }
  }
  function act() {
    if (!review || !save || !world || conflict || review.snapshot !== binding(save)) return;
    try {
      const roll = Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * 100);
      const outcome = resolve(world, review.proposal, roll);
      const next: Save = { ...save, entries: [...save.entries, { proposal: review.proposal, roll }] };
      if (!persist(next)) return;
      setResult([outcome.success ? "It worked." : "It did not work this time.", ...outcome.changes]);
      setReview(null); setWords(""); setMessage("");
      requestAnimationFrame(() => panel.current?.focus());
    } catch (error) { setMessage(error instanceof Error ? error.message : "That attempt is no longer possible."); setReview(null); }
  }
  function edit(value: string) { if (busy) stop(""); setWords(value); setReview(null); setMessage(""); }
  function restart() { stop(""); if (persist(newSave())) { setReview(null); setWords(""); setResult([]); setSelected(null); setConfirmReset(false); } }
  if (!world) return <main className={styles.page}><p>Opening your separate practice…</p></main>;
  return <main className={styles.page}>
    <nav className={styles.nav}><Link href="/living-dungeon">← The Living Dungeon</Link><span>FREE PLAY · FIRST ROOM</span><Link href="/living-dungeon/expedition">Six-room expedition</Link></nav>
    <header className={styles.header}><div><p className={styles.eyebrow}>ANOTHER WAY THROUGH</p><h1>Your idea. Their reaction.</h1><p>{world.won ? "Milo is free. Your choices made the opening." : world.things.find(t => t.id === "milo")?.tags.includes("bound") ? "Milo needs a way out. Tell Rook what you want to try." : "Milo is free of his chain. Now find your way out together."}</p></div><Image src={ROOK_PORTRAIT} alt="Rook, your fairy companion" width={92} height={92} /></header>
    <p className={styles.intro}>Talk, bargain, bluff, build, or use something in an unexpected way. Rook weighs your idea against what is here. You decide whether to take the chance.</p>
    {storageNotice && <p role="status" className={styles.notice}>{storageNotice}</p>}
    {conflict && <div role="alert" className={styles.notice}><p>This practice changed in another tab.</p><button onClick={() => window.location.reload()}>Reload the updated room</button></div>}
    <div className={styles.layout}>
      <section className={styles.world} aria-label="Room and belongings"><Room world={world} selected={selected} onSelect={setSelected} />
                  {inspected && <div className={styles.inspected} aria-live="polite">{inspected.id === "milo" && <Image src={MILO_PORTRAIT} alt="" width={72} height={72} />}{inspected.water !== undefined && <WaterJugArtwork className={styles.itemPortrait} label={inspected.name} />}<h3>{inspected.name}</h3><p>{inspected.description}</p><p><b>Now:</b> {placeName(inspected.place)} · {inspected.tags.join(", ") || "No special condition"}</p>{itemCondition(world, inspected) && <p>{itemCondition(world, inspected)}</p>}{inspected.id === "gary" && <p>{relationship(world)} {world.garyPermission ? "He is letting you borrow the key and use the gate." : "You have no agreement for his help."}</p>}</div>}
        <div className={styles.objects}><h2>What you can work with</h2><div className={styles.objectButtons}>{world.things.filter(t => t.kind === "object").map(t => <button key={t.id} onClick={() => setSelected(t.id)} aria-pressed={selected === t.id}><b>{t.name}</b><small>{placeName(t.place)}{t.tags.filter(tag => ["open", "burning", "wet", "broken", "quiet"].includes(tag)).map(tag => ` · ${tag}`)}</small>{itemCondition(world, t) && <small>{itemCondition(world, t)}</small>}</button>)}</div>

        </div>
      </section>
      <section className={styles.decisions} aria-label="Your next attempt">
        <div ref={panel} tabIndex={-1} className={styles.panel}>
          {result.length > 0 && <div className={styles.result} role="status"><p className={styles.eyebrow}>WHAT ACTUALLY HAPPENED</p>{result.map((line, i) => <p key={i}>{line}</p>)}</div>}
          {world.won ? <><p className={styles.eyebrow}>MILO IS OUT</p><h2>You found your way.</h2><p>{world.turn} attempts. {world.agreements.some(a => a.status === "broken") ? "You escaped, but Gary remembers the promises you broke." : world.agreements.some(a => a.status === "kept") ? "You escaped and kept your word to Gary." : world.alert ? "Gary will remember the trouble." : "And Gary has no new reason to suspect you."}</p><p>Your original expedition is still waiting, unchanged.</p><Link href="/living-dungeon/expedition">Continue to the six-room expedition →</Link></>
          : review ? <><p className={styles.eyebrow}>ROOK’S READING · NOTHING HAS HAPPENED</p><h2>{review.proposal.status === "clarify" ? "One thing to work out." : "Here’s what we could try."}</h2><p>{review.proposal.understanding}</p>{review.proposal.assumption && <p><b>I’m assuming:</b> {review.proposal.assumption}</p>}<p>{review.proposal.reason}</p>{review.proposal.garyDecision === "counteroffer" && <p className={styles.notice}><b>Gary has a counteroffer.</b> Playing this conversation makes no promises and transfers no belongings. You can answer his terms afterward.</p>}
            {review.proposal.status === "ready" && checked && <>{review.proposal.agreements.length > 0 && <div className={styles.terms}><h3>The deal you would be making</h3><ul>{review.proposal.agreements.map(c => <li key={c}>{PROMISES[c]}</li>)}</ul><p>If Gary accepts, you can borrow his key, free Milo and use the gate. Breaking your word ends his help and raises suspicion.</p><p><b>Try this plan to offer these terms.</b></p></div>}<div className={styles.odds}><b>{checked.ok ? `${checked.chance}% chance` : "This plan needs a change"}</b><span>Costs 1 turn · No energy cost</span></div>{review.proposal.risk !== "safe" && preparation(world, review.proposal).reason && <p className={styles.small}>{preparation(world, review.proposal).reason}</p>}<h3>{checked.ok ? "If it works" : "Check your approach"}</h3><ul>{checked.changes.filter(line => !review.proposal.agreements.length || (!line.startsWith("You promise Gary:") && !line.startsWith("In return, Gary lets"))).map((line, i) => <li key={i}>{line}</li>)}</ul>{checked.ok && checked.chance < 100 && <div className={styles.failure}><b>If it fails</b><ul>{checked.failureChanges.map((line, i) => <li key={i}>{line}</li>)}</ul></div>}{!checked.ok && <p role="alert">{checked.reason}</p>}<button className={styles.primary} onClick={act} disabled={!checked.ok || conflict}>Try it · 1 turn</button></>}
            <button onClick={() => setReview(null)}>Change my approach</button></>
          : <><p className={styles.eyebrow}>MAKE YOUR OWN OPENING</p><h2>What do you try?</h2><label htmlFor="freeplay-words">Describe your action and what you hope it will do.</label><textarea id="freeplay-words" value={words} maxLength={1000} onChange={e => edit(e.target.value)} placeholder="I put on the old cloak and tell Gary I’m here to inspect the prison…" rows={5} disabled={conflict || world.turn >= 60} /><p className={styles.small}>Your words and this room are sent to OpenAI when you ask. The interpretation, outcomes and dialogue are saved on this device. They inform Rook’s next answer.</p>
            {busy ? <><p role="status">Rook is considering your idea…</p><button onClick={() => stop()}>Stop waiting</button></> : <button className={styles.primary} disabled={!words.trim() || conflict || world.turn >= 60} onClick={ask}>Consider my idea</button>}
            {world.turn >= 60 && <p>This practice has reached 60 attempts. Start again to explore another approach.</p>}
            <details className={styles.examples}><summary>Need a starting idea?</summary><p>These fill the box. Edit them or write something entirely different.</p>{exampleWords.filter(line => !line.startsWith("Soak") || world.things.some(t => (t.water ?? 0) > 0) && world.things.some(t => t.id === "cloth")).map(line => <button key={line} onClick={() => edit(line)}>{line}</button>)}</details></>}
          {message && <p role="status" className={styles.notice}>{message}</p>}

        </div>
        {world.agreements.length > 0 && <section className={styles.promises} aria-label="Your promises to Gary"><p className={styles.eyebrow}>GARY REMEMBERS</p><h2>Your word matters.</h2><p>{relationship(world)}</p><p>{world.garyPermission ? world.won ? "Gary let you and Milo leave as agreed." : "Gary is letting you borrow the key and use the gate." : "Gary is not offering his help."}</p><ul>{world.agreements.map(a => <li key={a.id}><b>{a.status === "active" ? "Still owed" : a.status === "kept" ? "Kept" : "Broken"}</b><span>{PROMISES[a.condition]}</span>{a.status === "active" && a.condition === "return-key" && <small>{a.borrowed ? "The key must go back before you leave." : "This becomes due when you borrow the key."}</small>}</li>)}</ul></section>}
        {world.memories.length > 0 && <details className={styles.history}><summary>What Rook remembers · {world.turn} attempts</summary><p>Outcomes from this practice inform the next idea. Latest 20 shown.</p>{world.memories.map((line, i) => <p key={i}>{line}</p>)}</details>}
      </section>
    </div>
    <footer className={styles.footer}><div><b>A first experiment in freedom.</b><p>One room, physical objects and social consequences. Some ideas need abilities or materials this room does not have yet. AI judges plausibility; the displayed changes define what the game can actually do. No wallet needed.</p></div><div>{confirmReset ? <><p>Replace only this free-play practice?</p><button onClick={restart} disabled={conflict}>Yes, start a fresh practice</button><button onClick={() => setConfirmReset(false)}>Keep this practice</button></> : <button onClick={() => setConfirmReset(true)}>Start another approach</button>}</div></footer>
  </main>;
}
