"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ROOK_PORTRAIT } from "../mind/art";
import { SAVE_KEY, GUIDE_SAVE_KEY, MAX_TURNS, here, travelProposal, echoKnowledge, counterPenalty, itemCondition, PROMISES, relationship, binding, checkProposal, newSave, preparation, resolve, restoreSave, type Proposal, type Save } from "./engine";
import { isConversation } from "./dialogue";
import type { Reply } from "./ai.server";
import { ROOMS } from "./rooms";
import { JourneyScene, JourneyPortrait } from "./scene";
import { WaterJugArtwork, WallTorchArtwork } from "../item-art";
import styles from "./journey.module.css";

type Reviewed = { proposal: Proposal; snapshot: string };
const exampleWords = ["Soak the cloak with water, then use it to smother the torch. Leave Gary alone for now.", "Wrap the bell in the cloak so I can carry it quietly.", "Ask Gary why he is guarding Milo, and listen to his answer.", "Ask Gary to lend me his key. I promise to return it before we leave.", "Build a screen from the planks and cloak, so I can use it to hide what I do next."];
const placeName = (place: string) => ({ player: "Your satchel", gary: "Gary carries", kevin: "Kevin carries", witness: "Witness carries", echo: "Echo carries", milo: "Milo carries", entry: "Entrance", table: "Worktable", gate: "Exit gate" }[place] ?? place);
export default function JourneyClient({ learning = false }: { learning?: boolean }) {
  const saveKey = learning ? GUIDE_SAVE_KEY : SAVE_KEY;
  const [guideOpen, setGuideOpen] = useState(learning);
  const [save, setSave] = useState<Save | null>(null), [words, setWords] = useState("");
  const [review, setReview] = useState<Reviewed | null>(null), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const [selected, setSelected] = useState<string | null>(null), [result, setResult] = useState<string[]>([]), [storageNotice, setStorageNotice] = useState("");
  const [conflict, setConflict] = useState(false), [confirmReset, setConfirmReset] = useState(false);
  const current = useRef<Save | null>(null), storedRaw = useRef<string | null>(null), canSave = useRef(true);
  const request = useRef<{ generation: number; controller: AbortController | null }>({ generation: 0, controller: null });
    const panel = useRef<HTMLDivElement>(null);
  function stop(message = "Stopped waiting. Your words and room are unchanged.") {
    request.current.generation++; request.current.controller?.abort(); request.current.controller = null; setBusy(false); setMessage(message);
  }
  useEffect(() => {
    const pendingRequest = request.current;
    const initialize = requestAnimationFrame(() => {
    let loaded: Save;
    try {
      const raw = localStorage.getItem(saveKey); storedRaw.current = raw;
      const parsed: unknown = raw !== null ? JSON.parse(raw) : null;
      if (raw !== null && !restoreSave(parsed)) throw new Error("invalid");
      if (raw !== null) loaded = parsed as Save;
      else loaded = newSave();
    } catch { loaded = newSave(); canSave.current = false; setStorageNotice("This room is running for this visit only: its saved data could not be read. Existing data has been left untouched."); }
    current.current = loaded; setSave(loaded);
    });
    const changed = (event: StorageEvent) => {
      if (event.key === saveKey || event.key === null) { stop("Another tab changed this journey. Reload to continue with that room."); setReview(null); setConflict(true); }
    };
    window.addEventListener("storage", changed);
    return () => { cancelAnimationFrame(initialize); pendingRequest.generation++; pendingRequest.controller?.abort(); window.removeEventListener("storage", changed); };
  }, [saveKey]);
  const world = save ? restoreSave(save) : null;
  const inspected = world ? here(world).find(t => t.id === selected) : undefined;
  const checked = review && world ? checkProposal(world, review.proposal) : null;
  const conversation = review ? isConversation(review.proposal) : false;
  function persist(next: Save): boolean {
    if (canSave.current) {
      try {
        if (localStorage.getItem(saveKey) !== storedRaw.current) { setConflict(true); stop("Another tab changed this room. Reload before acting."); return false; }
        const raw = JSON.stringify(next); localStorage.setItem(saveKey, raw); storedRaw.current = raw;
      } catch { canSave.current = false; setStorageNotice("Changes continue for this visit, but this browser could not save them. Reloading may lose this journey."); }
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
      const response = await fetch("/api/living-dungeon/journey", { method: "POST", headers: { "content-type": "application/json" }, signal: controller.signal, body: JSON.stringify({ text: words, save, requestId }) });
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
      setResult([outcome.success ? (isConversation(review.proposal) ? "You talked." : "It worked.") : "It did not work this time.", ...outcome.changes]);
      setReview(null); setWords(""); setMessage("");
      requestAnimationFrame(() => panel.current?.focus());
    } catch (error) { setMessage(error instanceof Error ? error.message : "That attempt is no longer possible."); setReview(null); }
  }
  function edit(value: string) { if (busy) stop(""); setWords(value); setReview(null); setMessage(""); }
  function prepareTravel(destination: number) {
    if (!world || !save || conflict) return;
    stop(""); setResult([]); setMessage(""); setReview({ proposal: travelProposal(world, destination), snapshot: binding(save) });
    requestAnimationFrame(() => panel.current?.focus());
  }
  function restart() { stop(""); if (persist(newSave())) { setReview(null); setWords(""); setResult([]); setSelected(null); setConfirmReset(false); } }
  if (!world) return <main className={styles.page}><p>Opening your expedition…</p></main>;
  const room = ROOMS[world.room];
  const available = here(world);
  const nextTravel = checkProposal(world, travelProposal(world, world.room + 1));
  return <main className={styles.page}>
    <nav className={styles.nav}><Link href="/">← Delveworn</Link><span>{learning ? "LEARN BY TRYING · SEPARATE PRACTICE" : "THE LIVING DUNGEON"}</span><Link href={learning ? "/living-dungeon" : "/living-dungeon/learn"}>{learning ? "Return to your expedition" : "Learn by trying"}</Link></nav>
    <header className={styles.header}><div><p className={styles.eyebrow}>YOUR IDEAS CHANGE THE JOURNEY</p><h1>{learning ? "Try something of your own." : "The Living Dungeon"}</h1><p>{world.won ? "You and Milo reached the surface." : room.story}</p></div><Image src={ROOK_PORTRAIT} alt="Rook, your fairy companion" width={92} height={92} /></header>
    <p className={styles.intro}>Tell Rook what you want to try. Check what could happen. Make your choice. The things you carry and the promises you make follow you.</p>
    <ol className={styles.roomTrail} aria-label="Your journey">{ROOMS.map((r, i) => <li key={r.name} aria-current={world.room === i ? "step" : undefined}><span>{i + 1}</span>{r.name}{world.visited.includes(i) && i !== world.room && <small>Visited</small>}</li>)}</ol>
    <div className={styles.guideToggle}><button onClick={() => setGuideOpen(!guideOpen)}>{guideOpen ? "Hide guidance" : "Show guidance"}</button>{learning && <span>Separate practice. Your expedition is unchanged.</span>}</div>
    {guideOpen && <section className={styles.guide} aria-label="Learn by trying"><p className={styles.eyebrow}>YOUR IDEA IS THE STARTING POINT</p><h2>{review ? "Read the possible consequences." : world.room > 0 ? "Your earlier choices came with you." : world.turn > 0 ? "Build on what actually happened." : selected ? "Tell Rook what you want to try." : "Start by looking around."}</h2><p>{review ? "This is a proposal. Check the assumption, the chance and both outcomes. Change your words if Rook misunderstood. Only Try it makes time pass." : world.room > 0 ? "Look at your carried belongings, the promises still owed and any reports. Try using something from the previous room in a new way. You can go back for things you left behind." : world.turn > 0 ? "A conversation, a construction or a distraction can open a new possibility. Describe the next idea in your own words. You do not need to match an example." : selected ? "Ask a question, negotiate, combine materials or attempt a distraction. Say what you do and what you hope it achieves. For example, ask the guard what he wants; there is no required answer." : "Select Milo, Gary or an object in the room. Read what it is and what condition it is in. Looking is free. The goal is to bring Milo out with you."}</p><ol><li>Look for people and useful properties.</li><li>Describe your own attempt.</li><li>Check, correct, then try it.</li><li>Bring what you need into the next room.</li></ol>{learning && world.room > 0 && <p><b>You have completed the first room your way.</b> Continue practising through the expedition, or <Link href="/living-dungeon">return to your main journey</Link>.</p>}</section>}
    {storageNotice && <p role="status" className={styles.notice}>{storageNotice}</p>}
    {conflict && <div role="alert" className={styles.notice}><p>This journey changed in another tab.</p><button onClick={() => window.location.reload()}>Reload the updated room</button></div>}
    <div className={styles.layout}>
      <section className={styles.world} aria-label="Room and belongings"><JourneyScene world={world} selected={selected} onSelect={setSelected} />
                  {inspected && <div className={styles.inspected} aria-live="polite">{inspected.kind === "person" && <JourneyPortrait person={inspected} />}{inspected.water !== undefined && <WaterJugArtwork className={styles.itemPortrait} label={inspected.name} />}{inspected.id === ROOMS[world.room].torch && <WallTorchArtwork lit={inspected.tags.includes("burning")} className={styles.itemPortrait} label={inspected.name} />}<h3>{inspected.name}</h3><p>{inspected.description}</p><p><b>Now:</b> {inspected.id === ROOMS[world.room].torch ? "Back wall" : placeName(inspected.place)} · {inspected.tags.join(", ") || "No special condition"}</p>{itemCondition(world, inspected) && <p>{itemCondition(world, inspected)}</p>}{inspected.id === "gary" && <p>{relationship(world)} {world.garyPermission ? "He is letting you borrow the key and use the gate." : "You have no agreement for his help."}</p>}</div>}
        <div className={styles.objects}><h2>What you can work with</h2><p className={styles.small}>Only carried belongings follow you. Everything else stays here until you return.</p><div className={styles.objectButtons}>{available.filter(t => t.kind === "object").map(t => <button key={t.id} onClick={() => setSelected(t.id)} aria-pressed={selected === t.id}><b>{t.name}</b><small>{t.id === ROOMS[world.room].torch ? "Back wall" : placeName(t.place)}{t.tags.filter(tag => ["open", "burning", "wet", "broken", "quiet"].includes(tag)).map(tag => ` · ${tag}`)}</small>{itemCondition(world, t) && <small>{itemCondition(world, t)}</small>}</button>)}</div>

        </div>
      </section>
      <section className={styles.decisions} aria-label="Your next attempt">
        <div ref={panel} tabIndex={-1} className={styles.panel}>
          {result.length > 0 && <div className={styles.result} role="status"><p className={styles.eyebrow}>WHAT ACTUALLY HAPPENED</p>{result.map((line, i) => <p key={i}>{line}</p>)}</div>}
          {world.won ? <><p className={styles.eyebrow}>THE SURFACE</p><h2>You found your way.</h2><p>{world.turn} attempts through four rooms. {world.reports.filter(r => r.status === "sent").length} reports reached Echo. {world.agreements.filter(a => a.status === "kept").length} promises kept; {world.agreements.filter(a => a.status === "broken").length} broken.</p><p>Milo is free. Rook remembers the route you made together.</p>{learning && <Link href="/living-dungeon">Start your main expedition →</Link>}</>
          : review ? <><p className={styles.eyebrow}>{review.proposal.effects.some(e => e.kind === "travel") ? "TRAVEL PLAN · NOTHING HAS HAPPENED" : "ROOK’S READING · NOTHING HAS HAPPENED"}</p><h2>{review.proposal.status === "clarify" ? "One thing to work out." : "Here’s what we could try."}</h2><p>{review.proposal.understanding}</p>{review.proposal.assumption && <p><b>I’m assuming:</b> {review.proposal.assumption}</p>}<p>{review.proposal.reason}</p>{review.proposal.garyDecision === "counteroffer" && <p className={styles.notice}><b>Gary could propose these terms.</b> Playing this conversation makes no promises and transfers no belongings. You can answer his terms afterward.</p>}
            {review.proposal.status === "ready" && checked && <>{review.proposal.agreements.length > 0 && <div className={styles.terms}><h3>The deal you would be making</h3><ul>{review.proposal.agreements.map(c => <li key={c}>{PROMISES[c]}</li>)}</ul><p>If Gary accepts, you can borrow his key, free Milo and use the gate. Breaking your word ends his help and raises suspicion.</p><p><b>Try this plan to offer these terms.</b></p></div>}<div className={styles.odds}><b>{checked.ok ? (conversation && checked.chance === 100 ? "A conversation" : `${checked.chance}% chance`) : "This plan needs a change"}</b><span>Costs 1 turn · No energy cost</span></div>{review.proposal.risk !== "safe" && preparation(world, review.proposal).reason && <p className={styles.small}>{preparation(world, review.proposal).reason}</p>}<h3>{checked.ok ? (conversation ? "What you would say" : "If it works") : "Check your approach"}</h3><ul>{checked.changes.filter(line => !review.proposal.agreements.length || (!line.startsWith("You promise Gary:") && !line.startsWith("In return, Gary lets"))).map((line, i) => <li key={i}>{line}</li>)}</ul>{checked.ok && checked.chance < 100 && <div className={styles.failure}><b>If it fails</b><ul>{checked.failureChanges.map((line, i) => <li key={i}>{line}</li>)}</ul></div>}{!checked.ok && <p role="alert">{checked.reason}</p>}<button className={styles.primary} onClick={act} disabled={!checked.ok || conflict}>Try it · 1 turn</button></>}
            <button onClick={() => setReview(null)}>Change my approach</button></>
          : <><p className={styles.eyebrow}>MAKE YOUR OWN OPENING</p><h2>What do you try?</h2><label htmlFor="journey-words">Describe your action and what you hope it will do.</label><textarea id="journey-words" value={words} maxLength={1000} onChange={e => edit(e.target.value)} placeholder={room.example} rows={5} disabled={conflict || world.turn >= MAX_TURNS} /><p className={styles.small}>Your words, current room, carried belongings and earlier outcomes are sent to OpenAI when you ask. The interpretation, outcomes and dialogue are saved on this device. They inform Rook’s next answer.</p>
            {busy ? <><p role="status">Rook is considering your idea…</p><button onClick={() => stop()}>Stop waiting</button></> : <button className={styles.primary} disabled={!words.trim() || conflict || world.turn >= MAX_TURNS} onClick={ask}>Consider my idea</button>}
            {world.turn >= MAX_TURNS && <p>This expedition has reached 120 attempts. Start again to explore another approach.</p>}
            <details className={styles.examples}><summary>Need a starting idea?</summary><p>These fill the box. Edit them or write something entirely different.</p>{[room.example, ...(world.room === 0 ? exampleWords : [])].filter(line => !line.startsWith("Soak") || available.some(t => (t.water ?? 0) > 0) && available.some(t => t.id === "cloth")).map(line => <button key={line} onClick={() => edit(line)}>{line}</button>)}</details></>}
          {checked && review && counterPenalty(world, review.proposal) > 0 && <p className={styles.notice}>Echo has prepared for this reported tactic: −15 percentage points.</p>}
          {message && <p role="status" className={styles.notice}>{message}</p>}

        </div>
        {!world.won && <section className={styles.travel} aria-label="Travel between rooms"><p className={styles.eyebrow}>TAKE YOUR CHOICES WITH YOU</p><h2>{world.room === 3 ? "The way to the surface" : "Beyond this room"}</h2><p>{nextTravel.ok ? "The onward gate is open. Check what you are carrying before leaving." : nextTravel.reason}</p><button onClick={() => prepareTravel(world.room + 1)} disabled={conflict}>{world.room === 3 ? "Review escape" : `Review journey to ${ROOMS[world.room + 1].name}`}</button>{world.room > 0 && <button onClick={() => prepareTravel(world.room - 1)} disabled={conflict}>Return to {ROOMS[world.room - 1].name}</button>}<p className={styles.small}>Travel costs one turn and is always reviewed before it happens.</p></section>}
        {(world.room >= 2 || world.reports.length > 0) && <section className={styles.reports} aria-label="What Echo knows"><p className={styles.eyebrow}>THE DUNGEON LISTENS</p><h2>What Echo knows</h2>{!echoKnowledge(world).length ? <p>No report has reached Echo.</p> : <ul>{echoKnowledge(world).map(k => <li key={k}>{k === "fire" ? "Fire: Echo is prepared for smoke. Smoke gives no extra cover against Echo." : k === "construction" ? "Construction: Echo is prepared for screens. A carried barrier gives no extra cover against Echo." : k === "restraint" ? "Restraints: binding Echo is 15 percentage points harder." : "Theft: taking Echo’s belongings is 15 percentage points harder."}</li>)}</ul>}{world.reports.map(r => <p key={r.id}><b>{r.status === "sent" ? "Delivered" : r.status === "stopped" ? "Stopped" : r.dueAt <= world.turn ? "Pending · witness delayed" : `Pending · ${r.dueAt - world.turn} turns`}</b> · {r.detail}</p>)}{world.room === 2 && <p className={styles.small}>Close the conduit or win the witness’s cooperation to stop undelivered reports. Delivered reports remain known.</p>}</section>}
        {world.agreements.length > 0 && <section className={styles.promises} aria-label="Your promises to Gary"><p className={styles.eyebrow}>GARY REMEMBERS</p><h2>Your word matters.</h2><p>{relationship(world)}</p><p>{world.garyPermission ? "Gary’s permission still applies at his gate." : "Gary is not offering his help."}</p><ul>{world.agreements.map(a => <li key={a.id}><b>{a.status === "active" ? "Still owed" : a.status === "kept" ? "Kept" : "Broken"}</b><span>{PROMISES[a.condition]}</span>{a.status === "active" && a.condition === "return-key" && <small>{a.borrowed ? "The key must go back before leaving the Watch Room." : "This becomes due when you borrow the key."}</small>}</li>)}</ul></section>}
        {world.memories.length > 0 && <details className={styles.history}><summary>What Rook remembers · {world.turn} attempts</summary><p>Actual outcomes across rooms inform the next idea. Latest 20 shown.</p>{world.memories.map((line, i) => <p key={i}>{line}</p>)}</details>}
      </section>
    </div>
    <footer className={styles.footer}><div><b>Your own way through four rooms.</b><p>Dialogue, materials and consequences. Some ideas need abilities this world does not yet have. Rook helps interpret your attempt; you decide whether to take the chance.</p><p><Link href="/living-dungeon/classic">Continue your original expedition</Link> · <Link href="/living-dungeon/expedition">Earlier six-room expedition</Link> · <Link href="/living-dungeon/freeplay">Your single-room free play</Link></p></div><div>{confirmReset ? <><p>Replace only this {learning ? "learning practice" : "free expedition"}?</p><button onClick={restart} disabled={conflict}>Yes, start a fresh journey</button><button onClick={() => setConfirmReset(false)}>Keep this journey</button></> : <button onClick={() => setConfirmReset(true)}>Start another approach</button>}</div></footer>
  </main>;
}
