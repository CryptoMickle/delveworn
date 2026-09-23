"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ROOK_PORTRAIT } from "../mind/art";
import { SAVE_KEY, GUIDE_SAVE_KEY, MAX_TURNS, walkingSave, here, travelProposal, echoKnowledge, counterPenalty, itemCondition, PROMISES, relationship, binding, checkProposal, newSave, preparation, resolve, restoreSave, type Proposal, type Save } from "./engine";
import { combatProposal, combatStatus, isCombatEffect, journeyLost, opponents, subdued, vitality } from "./combat";
import { isConversation } from "./dialogue";
import type { Reply } from "./ai.server";
import { ROOMS } from "./rooms";
import { JourneyScene, JourneyPortrait } from "./scene";
import { WaterJugArtwork, WallTorchArtwork } from "../item-art";
import { MobileSheet, useMobileJourney, type MobilePanel } from "./mobile-sheet";
import { TillyBubble } from "./tilly-bubble";
import { useTillyVoice } from "./use-tilly-voice";
import { spokenPlan, spokenOutcome, voiceReviewNote } from "./voice-copy";
import { useDictation } from "./use-dictation";
import { walkRoute, type Point } from "./navigation";
import { sceneLocation } from "./scene-layout";
import styles from "./journey.module.css";
import { type RoomTurn } from "./room-events";
import { stageRoomTurn } from "./interaction-staging";

type Reviewed = { proposal: Proposal; snapshot: string };
const exampleWords = ["Fight Gary with my sword. Show me the risk before I commit.", "Disarm Gary so his attacks are less dangerous.", "Soak the cloak with water, then use it to smother the torch. Leave Gary alone for now.", "Wrap the bell in the cloak so I can carry it quietly.", "Ask Gary why he is guarding Milo, and listen to his answer.", "Ask Gary to lend me his key. I promise to return it before we leave.", "Build a screen from the planks and cloak, so I can use it to hide what I do next."];
const placeName = (place: string) => ({ player: "Your satchel", gary: "Gary carries", kevin: "Kevin carries", witness: "Witness carries", echo: "Echo carries", milo: "Milo carries", entry: "Entrance", table: "Worktable", gate: "Exit gate" }[place] ?? place);
export default function JourneyClient({ learning = false }: { learning?: boolean }) {
  const mobile = useMobileJourney();
  const [activePanel, setActivePanel] = useState<MobilePanel | null>(null);
  const [extraDictation, setExtraDictation] = useState("");
  const [voiceOpen, setVoiceOpen] = useState(false), [spokenEnabled, setSpokenEnabled] = useState(false);
  const [spokenCaption, setSpokenCaption] = useState(""), [spokenPhase, setSpokenPhase] = useState<"idea" | "proposal" | "outcome">("idea");
  const voiceMode = useRef(false);
  const cancelConversationRef = useRef<() => void>(() => {});
  const voice = useTillyVoice();
  const saveKey = learning ? GUIDE_SAVE_KEY : SAVE_KEY;
  const [guideOpen, setGuideOpen] = useState(learning);
  const [save, setSave] = useState<Save | null>(null), [words, setWords] = useState("");
  const [review, setReview] = useState<Reviewed | null>(null), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const [moment, setMoment] = useState<RoomTurn | null>(null);
  useEffect(() => {
    if (!moment) return;
    // Wait for the mobile sheet to close before bringing the committed action into view.
    // An instant move avoids Safari racing a smooth scroll against the next control tap.
    const frame = requestAnimationFrame(() => document.getElementById("journey-room")?.scrollIntoView({ behavior: "instant", block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [moment]);
  const [selected, setSelected] = useState<string | null>(null), [result, setResult] = useState<string[]>([]), [storageNotice, setStorageNotice] = useState("");
  const [conflict, setConflict] = useState(false), [confirmReset, setConfirmReset] = useState(false);
  const current = useRef<Save | null>(null), storedRaw = useRef<string | null>(null), canSave = useRef(true);
  const request = useRef<{ generation: number; controller: AbortController | null }>({ generation: 0, controller: null });
  const panel = useRef<HTMLDivElement>(null);
  function stop(message = "Stopped waiting. Your words and room are unchanged.") {
    request.current.generation++; request.current.controller?.abort(); request.current.controller = null; setBusy(false); setMessage(message);
  }
  function edit(value: string) { cancelConversationRef.current(); voice.stop(); voiceMode.current = false; setSpokenCaption(""); if (busy) stop(""); setWords(value); setReview(null); setResult([]); setMessage(""); }
  const dictation = useDictation(text => {
    const combined = [words.trim(), text].filter(Boolean).join(" ");
    if (combined.length > 1000) { setExtraDictation(text); return; }
    edit(combined);
  });
  function closeVoice() { conversationMic.cancel(); voice.stop(); if (voiceMode.current && busy) stop(""); voiceMode.current = false; setVoiceOpen(false); }
  function navigate(next: MobilePanel | null) { dictation.cancel(); closeVoice(); setActivePanel(next); }
  function startConversation() {
    dictation.cancel(); voice.stop(); voice.unlock(); voiceMode.current = true;
    setSpokenEnabled(true); setVoiceOpen(true); setActivePanel(null); void conversationMic.start();
  }
  function listen() { voice.unlock(); void voice.say(spokenCaption); }
  function voiceDetails() { closeVoice(); setActivePanel("rook"); if (!mobile) requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" })); }
  function openVoice() {
    dictation.cancel(); setActivePanel(null); setVoiceOpen(true); voiceMode.current = true;
    if (review && world) { setSpokenCaption(spokenPlan(world, review.proposal)); setSpokenPhase("proposal"); }
    else if (result.length) { setSpokenCaption(spokenOutcome(result)); setSpokenPhase("outcome"); }
    else { setSpokenCaption(message); setSpokenPhase("idea"); }
  }

  function selectThing(id: string) { setSelected(id); if (mobile) navigate("inspect"); }
  function writeInstead() {
    closeVoice(); dictation.cancel(); setReview(null); setActivePanel("rook"); setResult([]);
    requestAnimationFrame(() => document.getElementById("journey-words")?.focus());
  }
  function openWriting() {
    closeVoice(); setActivePanel("rook");
  }
  function prepareCombat(kind: "strike" | "disarm" | "defend" | "retreat", target = "player") {
    if (!save || !world || conflict || journeyLost(world)) return;
    closeVoice(); dictation.cancel(); stop(""); setResult([]);
    setReview({ proposal: combatProposal(kind, target), snapshot: binding(save) });
    if (mobile) setActivePanel("rook");
    else requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  function beginDictation() { closeVoice(); void dictation.start(); }

  const cancelDictation = dictation.cancel;
  useEffect(() => { if (conflict) cancelDictation(); }, [conflict, cancelDictation]);
  useEffect(() => cancelDictation, [mobile, cancelDictation]);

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
  async function ask(text = words, spoken = false) {
    if (!save || !world || request.current.controller || dictation.active || conflict || !text.trim() || world.won || journeyLost(world) || world.turn >= MAX_TURNS) return;
    if (!spoken) { cancelConversationRef.current(); voiceMode.current = false; setVoiceOpen(false); }
    voice.stop();
    if (spoken) { setSpokenCaption(""); setSpokenPhase("idea"); }

    const snapshot = binding(save), generation = ++request.current.generation, requestId = crypto.randomUUID();
    const controller = new AbortController(); request.current.controller = controller;
    setBusy(true); setReview(null); setMessage(""); setResult([]);
    const timeout = setTimeout(() => controller.abort(), 21000);
    try {
      const response = await fetch("/api/living-dungeon/journey", { method: "POST", headers: { "content-type": "application/json" }, signal: controller.signal, body: JSON.stringify({ text, save, requestId }) });
      if (!response.ok) throw new Error("request");
      const reply = await response.json() as Reply;
      if (request.current.generation !== generation || !current.current || binding(current.current) !== snapshot) return;
      if (reply.runId !== save.runId || reply.revision !== world.turn || reply.requestId !== requestId) throw new Error("stale reply");
      if (reply.source === "ai" && reply.proposal) {
        setReview({ proposal: reply.proposal, snapshot });
        if (spoken && voiceMode.current) { const caption = spokenPlan(world, reply.proposal); setSpokenCaption(caption); setSpokenPhase("proposal"); void voice.say(caption); }
        else requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }));
      } else { const note = reply.message || "Tilly has no proposal yet. Nothing happened."; setMessage(note); if (spoken) setSpokenCaption(note); }
    } catch { if (request.current.generation === generation) { const note = "Tilly could not finish considering that idea. Your words and room are unchanged."; setMessage(note); if (spoken) setSpokenCaption(note); } }
    finally { clearTimeout(timeout); if (request.current.generation === generation) { setBusy(false); request.current.controller = null; } }
  }
  const conversationMic = useDictation(text => {
    // The speech bubble is an explicit send flow; ordinary dictation stays editable.
    const combined = [review ? "" : words.trim(), text].filter(Boolean).join(" ");
    if (combined.length > 1000) { setExtraDictation(text); voice.stop(); voiceMode.current = false; setVoiceOpen(false); setActivePanel("rook"); setReview(null); setResult([]); return; }
    setWords(combined); void ask(combined, true);
  });
  const cancelConversation = conversationMic.cancel, stopVoice = voice.stop;
  useEffect(() => { cancelConversationRef.current = cancelConversation; }, [cancelConversation]);
  useEffect(() => {
    if (conflict) { cancelConversation(); stopVoice(); }
  }, [conflict, cancelConversation, stopVoice]);
  useEffect(() => {
    const hide = () => { if (document.hidden && voiceMode.current) { voiceMode.current = false; stop(""); } };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  function act() {
    if (!review || !save || !world || conflict || review.snapshot !== binding(save)) return;
    conversationMic.cancel(); dictation.cancel();
    try {
      const roll = Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * 100);
      const outcome = resolve(world, review.proposal, roll);
      const staged = stageRoomTurn(world, review.proposal, outcome);
      const next: Save = { ...save, version: 3, entries: [...save.entries, { proposal: review.proposal, roll, scene: staged.positions! }] };
      if (!persist(next)) return;
      const lines = [outcome.success ? (isConversation(review.proposal) ? "You talked." : "It worked.") : "It did not work this time.", ...outcome.changes];
      setResult(lines);
      setMoment(staged);
      setActivePanel(null); setVoiceOpen(false);
      voice.stop();
      if (voiceMode.current) { voice.unlock(); const caption = spokenOutcome(lines); setSpokenCaption(caption); setSpokenPhase("outcome"); void voice.say(caption); }
      setReview(null); setWords(""); setMessage("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "That attempt is no longer possible."); setReview(null); }
  }
  function prepareTravel(destination: number) {
    if (!world || !save || conflict) return;
    closeVoice(); dictation.cancel(); setActivePanel("rook"); stop(""); setResult([]); setMessage(""); setReview({ proposal: travelProposal(world, destination), snapshot: binding(save) });
    requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }));
  }
  function walk(target: Point, from?: Point): Point[] | null {
    const latest = current.current;
    const now = latest && restoreSave(latest);
    if (!latest || !now || conflict || now.won) return null;
    const route = walkRoute(now, target, from);
    if (!route) return null;
    try {
      const next = walkingSave(latest, target, from);
      if (!persist(next)) return null;
      closeVoice(); setSpokenCaption(""); dictation.cancel(); stop(""); setReview(null); setResult([]); setSelected(null); setMoment(null);
      return route;
    } catch { return null; }
  }
  function restart() { closeVoice(); setSpokenCaption(""); dictation.cancel(); setActivePanel(null); stop(""); if (persist(newSave())) { setMoment(null); setReview(null); setWords(""); setResult([]); setSelected(null); setConfirmReset(false); setExtraDictation(""); } }
  if (!world) return <main className={styles.page}><p>Opening your expedition…</p></main>;
  const room = ROOMS[world.room];
  const available = here(world);
  const nextTravel = checkProposal(world, travelProposal(world, world.room + 1));

  const battleActions = opponents(world).length > 0 && !journeyLost(world) ? <div className={styles.combatChoices}><button onClick={() => prepareCombat("strike", opponents(world)[0].id)} disabled={conflict}>Strike</button><button onClick={() => prepareCombat("defend")} disabled={conflict}>Guard</button><button onClick={() => prepareCombat("disarm", opponents(world)[0].id)} disabled={conflict || world.combat?.disarmed.includes(opponents(world)[0].id)}>Disarm</button><button onClick={() => prepareCombat("retreat")} disabled={conflict}>Retreat</button></div> : null;
  const pendingReports = world.reports.filter(r => r.status === "pending");
  const owedKey = world.agreements.some(a => a.status === "active" && a.condition === "return-key" && a.borrowed);
  const inspection = <>{inspected && <div className={styles.inspected} aria-live="polite">{inspected.kind === "person" && <JourneyPortrait person={inspected} />}{inspected.water !== undefined && <WaterJugArtwork className={styles.itemPortrait} label={inspected.name} />}{inspected.id === ROOMS[world.room].torch && <WallTorchArtwork lit={inspected.tags.includes("burning")} className={styles.itemPortrait} label={inspected.name} />}<h3>{inspected.name}</h3><p>{inspected.description}</p>{inspected.kind === "person" && <><p className={styles.healthText}>{vitality(world, inspected.id).health}/{vitality(world, inspected.id).max} health{combatStatus(world, inspected.id) && ` · ${combatStatus(world, inspected.id)}`}</p>{!["player", "milo"].includes(inspected.id) && !subdued(world, inspected.id) && !journeyLost(world) && !world.won && <button onClick={() => prepareCombat("strike", inspected.id)} disabled={conflict}>Review attack on {inspected.name}</button>}</>}<p><b>Now:</b> {sceneLocation(world, inspected)} · {inspected.tags.join(", ") || "No special condition"}</p>{itemCondition(world, inspected) && <p>{itemCondition(world, inspected)}</p>}{inspected.id === "gary" && <p>{relationship(world)} {world.garyPermission ? "He is letting you borrow the key and use the gate." : "You have no agreement for his help."}</p>}{mobile && <button onClick={() => { const combined = [words.trim(), inspected.name].filter(Boolean).join(" "); if (combined.length <= 1000) { edit(combined); navigate("rook"); } else setMessage("Your draft is full. Shorten it before adding a reference."); }} disabled={Boolean(review) || busy || words.length + inspected.name.length + 1 > 1000}>Use in my idea</button>}{mobile && inspected.id === room.door && !world.won && <button onClick={() => navigate("travel")}>Where does this lead?</button>}</div>}</>;
  const belongings = <><div className={styles.objects}><h2>What you can work with</h2><p className={styles.small}>Only carried belongings follow you. Everything else stays here until you return.</p><div className={styles.objectButtons}>{available.filter(t => t.kind === "object").map(t => <button key={t.id} onClick={() => selectThing(t.id)} aria-pressed={selected === t.id}><b>{t.name}</b><small>{t.id === ROOMS[world.room].torch ? "Back wall" : placeName(t.place)}{t.tags.filter(tag => ["open", "burning", "wet", "broken", "quiet"].includes(tag)).map(tag => ` · ${tag}`)}</small>{itemCondition(world, t) && <small>{itemCondition(world, t)}</small>}</button>)}</div>

        </div></>;
  const attempt = <><div ref={panel} tabIndex={-1} className={styles.panel}>
          {mobile && !review && !busy && battleActions && <section className={styles.combatPanel} aria-label="Combat moves"><b>You: {vitality(world, "player").health}/{vitality(world, "player").max} health · Fighting {opponents(world).map(t => t.name).join(", ")}</b>{battleActions}<p className={styles.small}>Choose a move to review it, or tell Tilly another idea. Enemies respond when you act.</p></section>}
          {result.length > 0 && <div className={styles.result} role="status"><p className={styles.eyebrow}>WHAT ACTUALLY HAPPENED</p>{result.map((line, i) => <p key={i}>{line}</p>)}</div>}
          {journeyLost(world) ? <><p className={styles.eyebrow}>JOURNEY ENDED</p><h2>{vitality(world, "player").health === 0 ? "You fell in the dungeon." : "Milo did not make it out."}</h2><p>Your journal is kept. Try another approach with what you learned.</p>{confirmReset ? <><p>Replace only this {learning ? "practice" : "journey"}?</p><button onClick={restart}>Yes, start a fresh journey</button><button onClick={() => setConfirmReset(false)}>Keep this journey</button></> : <button onClick={() => setConfirmReset(true)}>Start another approach</button>}</> : mobile && result.length > 0 && !world.won ? <div className={styles.outcomeActions}><button className={styles.primary} onClick={() => navigate(null)}>Back to the room</button><button onClick={() => setResult([])}>Try another idea</button></div> : world.won ? <><p className={styles.eyebrow}>THE SURFACE</p><h2>You found your way.</h2><p>{world.turn} attempts through four rooms. {world.reports.filter(r => r.status === "sent").length} reports reached Echo. {world.agreements.filter(a => a.status === "kept").length} promises kept; {world.agreements.filter(a => a.status === "broken").length} broken.</p><p>Milo is free. Tilly remembers the route you made together.</p>{learning && <Link href="/living-dungeon">Start your main expedition →</Link>}</>
          : review ? <><p className={styles.eyebrow}>{review.proposal.effects.some(e => e.kind === "travel") ? "TRAVEL PLAN · NOTHING HAS HAPPENED" : review.proposal.effects.some(isCombatEffect) ? "COMBAT PLAN · NOTHING HAS HAPPENED" : "TILLY’S READING · NOTHING HAS HAPPENED"}</p><h2>{review.proposal.status === "clarify" ? "One thing to work out." : "Here’s what we could try."}</h2><p>{review.proposal.understanding}</p>{review.proposal.assumption && <p><b>I’m assuming:</b> {review.proposal.assumption}</p>}<p>{review.proposal.reason}</p>{review.proposal.garyDecision === "counteroffer" && <p className={styles.notice}><b>Gary could propose these terms.</b> Playing this conversation makes no promises and transfers no belongings. You can answer his terms afterward.</p>}
            {review.proposal.status === "ready" && checked && <>{review.proposal.agreements.length > 0 && <div className={styles.terms}><h3>The deal you would be making</h3><ul>{review.proposal.agreements.map(c => <li key={c}>{PROMISES[c]}</li>)}</ul><p>If Gary accepts, you can borrow his key, free Milo and use the gate. Breaking your word ends his help and raises suspicion.</p><p><b>Try this plan to offer these terms.</b></p></div>}<div className={styles.odds}><b>{checked.ok ? (conversation && checked.chance === 100 ? "A conversation" : `${checked.chance}% chance`) : "This plan needs a change"}</b><span>Costs 1 turn · No energy cost</span></div>{review.proposal.risk !== "safe" && preparation(world, review.proposal).reason && <p className={styles.small}>{preparation(world, review.proposal).reason}</p>}<h3>{checked.ok ? (conversation ? "What you would say" : "If it works") : "Check your approach"}</h3><ul>{checked.changes.filter(line => !review.proposal.agreements.length || (!line.startsWith("You promise Gary:") && !line.startsWith("In return, Gary lets"))).map((line, i) => <li key={i}>{line}</li>)}</ul>{checked.ok && checked.chance < 100 && <div className={styles.failure}><b>If it fails</b><ul>{checked.failureChanges.map((line, i) => <li key={i}>{line}</li>)}</ul></div>}{!checked.ok && <p role="alert">{checked.reason}</p>}{world.reports.some(r => r.status === "pending") && <p className={styles.notice}>{pendingReports.map(r => <span key={r.id} className={styles.reportWarning}>Report {r.dueAt <= world.turn + 1 ? "may be delivered on this attempt" : `due in ${r.dueAt - world.turn} turns`}: {r.detail}</span>)}</p>}<button className={styles.primary} onClick={act} disabled={!checked.ok || conflict}>Try it · 1 turn</button></>}
            <button onClick={() => setReview(null)}>Change my approach</button></>
          : busy ? <><p className={styles.eyebrow}>YOUR IDEA</p><p>{words}</p><p role="status">Tilly is considering your idea…</p><button onClick={() => stop()}>Stop waiting</button></> : <><p className={styles.eyebrow}>MAKE YOUR OWN OPENING</p><h2>What do you try?</h2><label htmlFor="journey-words">Describe your action and what you hope it will do.</label><div className={styles.voiceControls}>
              <p className={styles.small}>Your recording goes to OpenAI to become editable text. Audio is not saved in your journal.</p>
              {dictation.status === "idle" ? <button onClick={beginDictation} disabled={busy || Boolean(extraDictation) || conflict || world.turn >= MAX_TURNS}>🎙 Dictate your idea</button> : <><p role="status">{dictation.status === "permission" ? "Allow microphone access to begin…" : dictation.status === "recording" ? `Listening · ${dictation.seconds}s / 60s` : "Turning your voice into text…"}</p>{dictation.status === "recording" && <button className={styles.primary} onClick={dictation.stop}>Stop and transcribe</button>}<button onClick={dictation.cancel}>Cancel dictation</button></>}
              <button onClick={writeInstead} disabled={busy}>Write instead</button>
              {dictation.error && <p role="alert" className={styles.notice}>{dictation.error}</p>}{dictation.canRetry && <button onClick={dictation.retry} disabled={dictation.retryIn > 0}>{dictation.retryIn ? `Retry in ${dictation.retryIn}s` : "Retry sending recording"}</button>}
              {extraDictation && <div className={styles.notice}><p>Your draft is full. Your new dictation is kept here so you can choose what to use:</p><p>{extraDictation}</p><button onClick={() => { edit(extraDictation); setExtraDictation(""); }}>Replace draft with dictation</button><button onClick={() => setExtraDictation("")}>Keep original draft</button></div>}
            </div><textarea id="journey-words" value={words} maxLength={1000} onChange={e => edit(e.target.value)} placeholder={room.example} rows={mobile ? 3 : 5} disabled={dictation.active || conflict || world.turn >= MAX_TURNS} /><p className={styles.small}>Only “Consider my idea” sends this text and your journey to Tilly.</p><details className={styles.privacy}><summary>What is sent and saved?</summary><p>Your words, room, carried belongings and earlier outcomes go to OpenAI when you ask. Interpretations, outcomes and dialogue are saved on this device and inform the next answer. Raw audio is not stored in the game.</p></details>
            {busy ? <><p role="status">Tilly is considering your idea…</p><button onClick={() => stop()}>Stop waiting</button></> : <button className={styles.primary} disabled={dictation.active || !words.trim() || conflict || world.turn >= MAX_TURNS} onClick={() => void ask()}>Consider my idea</button>}
            {world.turn >= MAX_TURNS && <p>This expedition has reached 120 attempts. Start again to explore another approach.</p>}
            <details className={styles.examples}><summary>Need a starting idea?</summary><p>These fill the box. Edit them or write something entirely different.</p>{[room.example, ...(world.room === 0 ? exampleWords : [])].filter(line => !line.startsWith("Soak") || available.some(t => (t.water ?? 0) > 0) && available.some(t => t.id === "cloth")).map(line => <button key={line} disabled={dictation.active} onClick={() => edit(line)}>{line}</button>)}</details></>}
          {checked && review && counterPenalty(world, review.proposal) > 0 && <p className={styles.notice}>Echo has prepared for this reported tactic: −15 percentage points.</p>}
          {message && <p role="status" className={styles.notice}>{message}</p>}

        </div></>;
  const travel = <>{mobile && <ol className={styles.roomTrail} aria-label="Your journey">{ROOMS.map((r, i) => <li key={r.name} aria-current={world.room === i ? "step" : undefined}>{i + 1}. {r.name}</li>)}</ol>}{!world.won && !journeyLost(world) && <section className={styles.travel} aria-label="Travel between rooms"><p className={styles.eyebrow}>TAKE YOUR CHOICES WITH YOU</p><h2>{world.room === 3 ? "The way to the surface" : "Beyond this room"}</h2><p>{nextTravel.ok ? "The onward gate is open. Check what you are carrying before leaving." : nextTravel.reason}</p><button onClick={() => prepareTravel(world.room + 1)} disabled={conflict}>{world.room === 3 ? "Review escape" : `Review journey to ${ROOMS[world.room + 1].name}`}</button>{world.room > 0 && <button onClick={() => prepareTravel(world.room - 1)} disabled={conflict}>Return to {ROOMS[world.room - 1].name}</button>}<p className={styles.small}>Travel costs one turn and is always reviewed before it happens.</p></section>}</>;
  const journal = <><p className={styles.small}>Your belongings, promises and actual outcomes travel with you.</p>{(world.room >= 2 || world.reports.length > 0) && <section className={styles.reports} aria-label="What Echo knows"><p className={styles.eyebrow}>THE DUNGEON LISTENS</p><h2>What Echo knows</h2>{!echoKnowledge(world).length ? <p>No report has reached Echo.</p> : <ul>{echoKnowledge(world).map(k => <li key={k}>{k === "fire" ? "Fire: Echo is prepared for smoke. Smoke gives no extra cover against Echo." : k === "construction" ? "Construction: Echo is prepared for screens. A carried barrier gives no extra cover against Echo." : k === "violence" ? "Combat: strikes and disarms against Echo are 15 percentage points harder." : k === "restraint" ? "Restraints: binding Echo is 15 percentage points harder." : "Theft: taking Echo’s belongings is 15 percentage points harder."}</li>)}</ul>}{world.reports.map(r => <p key={r.id}><b>{r.status === "sent" ? "Delivered" : r.status === "stopped" ? "Stopped" : r.dueAt <= world.turn ? "Pending · witness delayed" : `Pending · ${r.dueAt - world.turn} turns`}</b> · {r.detail}</p>)}{world.room === 2 && <p className={styles.small}>Close the conduit or win the witness’s cooperation to stop undelivered reports. Delivered reports remain known.</p>}</section>}
        {world.agreements.length > 0 && <section className={styles.promises} aria-label="Your promises to Gary"><p className={styles.eyebrow}>GARY REMEMBERS</p><h2>Your word matters.</h2><p>{relationship(world)}</p><p>{world.garyPermission ? "Gary’s permission still applies at his gate." : "Gary is not offering his help."}</p><ul>{world.agreements.map(a => <li key={a.id}><b>{a.status === "active" ? "Still owed" : a.status === "kept" ? "Kept" : "Broken"}</b><span>{PROMISES[a.condition]}</span>{a.status === "active" && a.condition === "return-key" && <small>{a.borrowed ? "The key must go back before leaving the Watch Room." : "This becomes due when you borrow the key."}</small>}</li>)}</ul></section>}
        {world.memories.length > 0 && <details className={styles.history} open={mobile || undefined}><summary>What Tilly remembers · {world.turn} attempts</summary><p>Actual outcomes across rooms inform the next idea. Latest 20 shown.</p>{[...world.memories].reverse().map((line, i) => <p key={i}>{line}</p>)}</details>}{world.memories.length === 0 && <p>No attempts yet. Looking around is free.</p>}</>;
  const menu = <><p>{room.story}</p><p><Link href={learning ? "/living-dungeon" : "/living-dungeon/learn"}>{learning ? "Return to your expedition" : "Learn by trying · separate practice"}</Link></p>    <div className={styles.guideToggle}><button onClick={() => setGuideOpen(!guideOpen)}>{guideOpen ? "Hide guidance" : "Show guidance"}</button>{learning && <span>Separate practice. Your expedition is unchanged.</span>}</div>
    {guideOpen && <section className={styles.guide} aria-label="Learn by trying"><p className={styles.eyebrow}>YOUR IDEA IS THE STARTING POINT</p><h2>{review ? "Read the possible consequences." : world.room > 0 ? "Your earlier choices came with you." : world.turn > 0 ? "Build on what actually happened." : selected ? "Tell Tilly what you want to try." : "Start by looking around."}</h2><p>{review ? "This is a proposal. Check the assumption, the chance and both outcomes. Change your words if Tilly misunderstood. Walking is free; only attempts and room changes make time pass." : world.room > 0 ? "Look at your carried belongings, the promises still owed and any reports. Try using something from the previous room in a new way. You can go back for things you left behind." : world.turn > 0 ? "A conversation, a construction or a distraction can open a new possibility. Describe the next idea in your own words. You do not need to match an example." : selected ? "Ask a question, negotiate, combine materials, start a fight or attempt a distraction. Say what you do and what you hope it achieves. For example, ask the guard what he wants; there is no required answer." : "Select Milo, Gary or an object in the room. Read what it is and what condition it is in. Looking is free. The goal is to bring Milo out with you."}</p><ol><li>Look for people and useful properties.</li><li>Describe your own attempt.</li><li>Check, correct, then try it.</li><li>Bring what you need into the next room.</li></ol>{learning && world.room > 0 && <p><b>You have completed the first room your way.</b> Continue practising through the expedition, or <Link href="/living-dungeon">return to your main journey</Link>.</p>}</section>}
<footer className={styles.footer}><div><b>Your own way through four rooms.</b><p>Dialogue, combat, materials and consequences. Some ideas need abilities this world does not yet have. Tilly helps interpret your attempt; you decide whether to take the chance.</p><p><Link href="/living-dungeon/classic">Continue your original expedition</Link> · <Link href="/living-dungeon/expedition">Earlier six-room expedition</Link> · <Link href="/living-dungeon/freeplay">Your single-room free play</Link></p></div><div>{confirmReset ? <><p>Replace only this {learning ? "learning practice" : "free expedition"}?</p><button onClick={restart} disabled={conflict}>Yes, start a fresh journey</button><button onClick={() => setConfirmReset(false)}>Keep this journey</button></> : <button onClick={() => setConfirmReset(true)}>Start another approach</button>}</div></footer></>;
  return <main className={`${styles.page} ${mobile ? styles.mobilePage : ""}`}>
    {mobile ? <header className={styles.mobileHeader}><div><Link href={learning ? "/living-dungeon" : "/"}>{learning ? "← Expedition · Separate practice" : "← Delveworn"}</Link><h1>The Living Dungeon</h1></div><button aria-label="Open journey" onClick={() => navigate("travel")}>{world.room + 1}/4</button><button aria-label="Help and options" onClick={() => navigate("menu")}>⋯</button></header> : <>    <nav className={styles.nav}><Link href="/">← Delveworn</Link><span>{learning ? "LEARN BY TRYING · SEPARATE PRACTICE" : "THE LIVING DUNGEON"}</span><Link href={learning ? "/living-dungeon" : "/living-dungeon/learn"}>{learning ? "Return to your expedition" : "Learn by trying"}</Link></nav>
    <header className={styles.header}><div><p className={styles.eyebrow}>YOUR IDEAS CHANGE THE JOURNEY</p><h1>{learning ? "Try something of your own." : "The Living Dungeon"}</h1><p>{world.won ? "You and Milo reached the surface." : room.story}</p></div><Image src={ROOK_PORTRAIT} alt="Tilly, your fairy companion" width={92} height={92} /></header>
    <p className={styles.intro}>Tell Tilly what you want to try. Check what could happen. Make your choice. The things you carry and the promises you make follow you.</p>
    <ol className={styles.roomTrail} aria-label="Your journey">{ROOMS.map((r, i) => <li key={r.name} aria-current={world.room === i ? "step" : undefined}><span>{i + 1}</span>{r.name}{world.visited.includes(i) && i !== world.room && <small>Visited</small>}</li>)}</ol>
    <div className={styles.guideToggle}><button onClick={() => setGuideOpen(!guideOpen)}>{guideOpen ? "Hide guidance" : "Show guidance"}</button>{learning && <span>Separate practice. Your expedition is unchanged.</span>}</div>
    {guideOpen && <section className={styles.guide} aria-label="Learn by trying"><p className={styles.eyebrow}>YOUR IDEA IS THE STARTING POINT</p><h2>{review ? "Read the possible consequences." : world.room > 0 ? "Your earlier choices came with you." : world.turn > 0 ? "Build on what actually happened." : selected ? "Tell Tilly what you want to try." : "Start by looking around."}</h2><p>{review ? "This is a proposal. Check the assumption, the chance and both outcomes. Change your words if Tilly misunderstood. Walking is free; only attempts and room changes make time pass." : world.room > 0 ? "Look at your carried belongings, the promises still owed and any reports. Try using something from the previous room in a new way. You can go back for things you left behind." : world.turn > 0 ? "A conversation, a construction or a distraction can open a new possibility. Describe the next idea in your own words. You do not need to match an example." : selected ? "Ask a question, negotiate, combine materials, start a fight or attempt a distraction. Say what you do and what you hope it achieves. For example, ask the guard what he wants; there is no required answer." : "Select Milo, Gary or an object in the room. Read what it is and what condition it is in. Looking is free. The goal is to bring Milo out with you."}</p><ol><li>Look for people and useful properties.</li><li>Describe your own attempt.</li><li>Check, correct, then try it.</li><li>Bring what you need into the next room.</li></ol>{learning && world.room > 0 && <p><b>You have completed the first room your way.</b> Continue practising through the expedition, or <Link href="/living-dungeon">return to your main journey</Link>.</p>}</section>}
</>}
    {storageNotice && <p role="status" className={styles.notice}>{storageNotice}</p>}
    {conflict && <div role="alert" className={styles.notice}><p>This journey changed in another tab.</p><button onClick={() => window.location.reload()}>Reload the updated room</button></div>}
    <div className={styles.layout}>
      <section className={styles.world} aria-label="Room and belongings"><JourneyScene moment={moment} world={world} selected={selected} onSelect={selectThing} onWalk={walk} walkingDisabled={conflict || world.won || journeyLost(world) || world.things.find(t => t.id === "player")?.tags.includes("bound")} compact={mobile} />
        <section className={styles.combatHud} aria-label="Your health and combat">
          <div><b>You: {vitality(world, "player").health}/{vitality(world, "player").max} health</b><span>{journeyLost(world) ? "Journey ended" : opponents(world).length ? `Fighting ${opponents(world).map(t => t.name).join(", ")}` : "Sword equipped"}</span></div>
          {!mobile && opponents(world).length > 0 && !journeyLost(world) && <><p>Enemies respond when you act. Walking is free but does not end the fight.</p>{battleActions}</>}
        </section>
        {mobile ? <>
          {learning && <h2 className={styles.contextTip}>{review ? "Read the possible consequences." : world.room > 0 ? "Your earlier choices came with you." : world.turn > 0 ? "Build on what actually happened." : selected ? "Tell Tilly what you want to try." : "Start by looking around."}</h2>}
          {(pendingReports.length > 0 || owedKey) && <button className={styles.consequenceBadge} onClick={() => navigate("journal")}>{pendingReports.length > 0 && `Report: ${Math.max(0, Math.min(...pendingReports.map(r => r.dueAt - world.turn)))} turns to delivery`}{pendingReports.length > 0 && owedKey && " · "}{owedKey && "Gary’s key is still owed"}</button>}
          {result.length > 0 ? <button className={styles.roomOutcome} aria-label="Room outcome" onClick={voiceDetails}><b>WHAT ACTUALLY HAPPENED</b><span>{spokenOutcome(result)}</span><small>Full details →</small></button> : <p className={styles.roomHint}>Tap someone or something to look closer.</p>}
        </> : <>{inspection}{belongings}</>}
        {result.length > 0 && !mobile && <div className={styles.roomOutcome} aria-label="Room outcome"><b>WHAT ACTUALLY HAPPENED</b><p>{spokenOutcome(result)}</p><button onClick={voiceDetails}>Full details</button></div>}
      </section>
      {!mobile && <section className={styles.decisions} aria-label="Your next attempt">{attempt}{travel}{journal}</section>}
    </div>
    {mobile ? <>
      <nav className={styles.actionDock} aria-label="Room actions">
        <button className={styles.rookAction} onClick={openWriting} disabled={conflict}><Image src={ROOK_PORTRAIT} alt="" width={36} height={36} /><span>{busy ? "Tilly is thinking…" : review ? "Review plan" : result.length ? "What happened" : "Write to Tilly"}</span></button>
        <button onClick={() => navigate("things")}>Things</button><button onClick={() => navigate("journal")}>Journal</button>
      </nav>
      <MobileSheet step={`${world.turn}-${review ? "review" : busy ? "waiting" : result.length ? "result" : "draft"}`} active={activePanel} onClose={() => navigate(null)} onNavigate={navigate}>
        {conflict && <p role="alert" className={styles.notice}>Another tab changed this journey. Close this panel and reload the updated room.</p>}
        {activePanel === "rook" ? attempt : activePanel === "inspect" ? inspection : activePanel === "things" ? <div className={styles.thingList}><p className={styles.small}>Carried belongings follow you. Everything else stays here.</p>{available.map(t => <button key={t.id} onClick={() => selectThing(t.id)}><b>{t.name}</b><small>{sceneLocation(world, t)}{itemCondition(world, t) && ` · ${itemCondition(world, t)}`}</small></button>)}</div> : activePanel === "journal" ? journal : activePanel === "travel" ? travel : activePanel === "menu" ? menu : null}
      </MobileSheet>
    </> : <footer className={styles.footer}><div><b>Your own way through four rooms.</b><p>Dialogue, combat, materials and consequences. Some ideas need abilities this world does not yet have. Tilly helps interpret your attempt; you decide whether to take the chance.</p><p><Link href="/living-dungeon/classic">Continue your original expedition</Link> · <Link href="/living-dungeon/expedition">Earlier six-room expedition</Link> · <Link href="/living-dungeon/freeplay">Your single-room free play</Link></p></div><div>{confirmReset ? <><p>Replace only this {learning ? "learning practice" : "free expedition"}?</p><button onClick={restart} disabled={conflict}>Yes, start a fresh journey</button><button onClick={() => setConfirmReset(false)}>Keep this journey</button></> : <button onClick={() => setConfirmReset(true)}>Start another approach</button>}</div></footer>}
    <TillyBubble open={voiceOpen} hidden={mobile && activePanel !== null} enabled={spokenEnabled}
      disabled={conflict || world.won || journeyLost(world) || world.turn >= MAX_TURNS}
      busy={busy} recording={conversationMic.status} seconds={conversationMic.seconds} audio={voice.status}
      inputError={Boolean(conversationMic.error)} canRetry={conversationMic.canRetry} retryIn={conversationMic.retryIn} onRetry={conversationMic.retry}
      caption={spokenCaption} error={conversationMic.error || voice.error} transcript={spokenEnabled ? words : ""}
      phase={spokenPhase} canAct={Boolean(review && checked?.ok && review.proposal.status === "ready")}
      risks={checked && checked.chance < 100 ? checked.failureChanges : []}
      reviewNote={review ? voiceReviewNote(world, review.proposal) : ""}
      onOpen={openVoice} onClose={closeVoice} onRecord={startConversation} onSend={conversationMic.stop}
      onCancel={() => { conversationMic.cancel(); voice.stop(); if (busy) stop(""); }}
      onListen={listen} onStopAudio={voice.stop} onAct={act} onDetails={voiceDetails} onWrite={writeInstead} />
  </main>;
}
