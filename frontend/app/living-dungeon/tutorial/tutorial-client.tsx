"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MindBoard, MindInspection } from "../mind/board";
import { RookPortrait } from "../mind/art";
import { ResourcePreview } from "../mind/resource-preview";
import { RescuePreviewPanel } from "../mind/rescue-preview-panel";
import { operationError, transition } from "../mind/engine";
import { compilePlan, describeOperation, previewPlan, suggestions, canSaveManeuver, suggestedBoundary } from "../mind/planning";
import { entity, playerEntity } from "../mind/world";
import { entityName, MILO, NELL, worldText } from "../mind/identities";
import { AI_TEXT_LIMIT, AI_CLIENT_TIMEOUT_MS, validReply, aiFeedback, type MindRequest, type MindReply } from "../mind/ai-contract";
import { bind } from "../mind/protocol";
import { envelope } from "../mind/storage";
import type { Command, Operation, Plan, Run } from "../mind/types";
import { LESSONS, startTutorial, correctionScene, correctLesson, witnessScene, witnessPlan, echoScene, echoPlan, roomStormReports } from "./lessons";
import game from "../mind/mind.module.css";
import styles from "./tutorial.module.css";

export default function TutorialClient({ roomPreview = false }: { roomPreview?: boolean }) {
  const [roomView, setRoomView] = useState<"room" | "board">("room"), [sightlines, setSightlines] = useState(false);
  const [planningMode, setPlanningMode] = useState<"objects" | "words">("objects");
  const [run, setRun] = useState(startTutorial), current = useRef(run);
  const [lesson, setLesson] = useState(0), [selected, setSelected] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null), [auto, setAuto] = useState(false);
  const [notice, setNotice] = useState("Examine Milo and Gary, then choose the goal you want Tilly to learn.");
  const [text, setText] = useState(""), [aiBusy, setAiBusy] = useState(false), [aiMessage, setAiMessage] = useState("");
  const [triedAttacks, setTriedAttacks] = useState<Partial<Record<"ATTACK" | "STORM", number>>>({});
  const [finished, setFinished] = useState(false), [preparing, setPreparing] = useState(false);
  const [planSource, setPlanSource] = useState("Your choice");
  const [requestCount, setRequestCount] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null), mounted = useRef(true);
  const request = useRef<{ controller: AbortController; generation: string } | null>(null), calls = useRef(0);
  const checkpoint = useRef(run);

  const cancelAi = useCallback(() => {
    request.current?.controller.abort(); request.current = null;
    setAiBusy(false); setAiMessage("");
  }, []);
  const update = useCallback((next: Run) => {
    cancelAi(); current.current = next; setRun(next); setPlan(null);
  }, [cancelAi]);
  const dispatch = useCallback((command: Command) => {
    const previous = current.current, next = transition(previous, command);
    if (next === previous) {
      setNotice(command.type === "act" ? operationError(previous, command.operation) ?? "Try another action." : "The room changed. Preview your choice again.");
      setAuto(false); return;
    }
    if (command.type === "act" && command.operation.verb === "OBSERVE") {
      cancelAi(); setAuto(false); current.current = next; setRun(next);
      setPlan(previous => previous ? compilePlan(next, previous.intentions ?? previous.steps, { name: previous.name, boundary: previous.boundary, maneuverId: previous.maneuverId }) : null);
    } else update(next);
    if (next.room.family === "echo") {
      const attack = next.facts.slice(previous.facts.length).find(f => f.actor === "player" && ["ATTACK", "STORM"].includes(f.operation?.verb ?? ""));
      if (attack) setTriedAttacks(tried => ({ ...tried, [attack.operation!.verb]: attack.value }));
    }
    const latest = next.facts.findLast(f => f.kind === "report" || f.operation && f.operation.verb !== "MOVE");
    if (latest && latest.id !== previous.facts.findLast(f => f.kind === "report" || f.operation && f.operation.verb !== "MOVE")?.id) setNotice(worldText(latest.text));
  }, [update, cancelAi]);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; request.current?.controller.abort(); }; }, []);
  useEffect(() => {
    if (!auto || !run.activePlan || run.activePlan.interrupted || run.status !== "playing") return;
    const timer = setTimeout(() => { if (document.hidden) setAuto(false); else dispatch({ type: "step" }); }, 550);
    return () => clearTimeout(timer);
  }, [auto, run, dispatch]);

  function focusLesson() { requestAnimationFrame(() => heading.current?.focus({ preventScroll: false })); }
  function showPlan(next: Plan, source = "Your choice") {
    cancelAi(); setAuto(false); setPlan(next); setPlanSource(source); setNotice("This is a preview. The room has not changed. Check it before you act.");
  }
  function inspect(id: string, focus = false) {
    setSelected(id);
    if (entity(current.current.room, id)?.active) dispatch({ type: "act", operation: { verb: "OBSERVE", target: id } });
    // The shared board card announces the inspection; keep this area for action results.
    setNotice("");
    if (focus) requestAnimationFrame(() => {
      const card = document.getElementById("mind-selected-inspection");
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: "center", behavior: "instant" });
    });
  }
  function move(operation: Operation) {
    if (run.activePlan || preparing || finished) return;
    if (!run.relic.principles.length) { setNotice("First inspect Milo and Gary, then give Tilly a goal below."); return; }
    showPlan(compilePlan(current.current, [operation]), "Your movement");
  }
  function restart() {
    setAuto(false); update(structuredClone(checkpoint.current)); setSelected(null); setText(""); setFinished(false);
    setNotice("Practice scene restarted. Try a different choice."); focusLesson();
  }
  function enter(nextLesson: number, next: Run, message: string) {
    setAuto(false); update(next); checkpoint.current = structuredClone(next);
    if (nextLesson === 0 || nextLesson === 4) setTriedAttacks({});
    setLesson(nextLesson); setSightlines(nextLesson >= 3); setSelected(null); setText(""); setNotice(message); focusLesson();
  }
  async function prepare(nextLesson: number, make: () => Run, message: string) {
    cancelAi(); setAuto(false); setPreparing(true);
    // Paint the explanation before replaying the short, prepared journey.
    await new Promise<void>(resolve => setTimeout(resolve, 30));
    if (!mounted.current) return;
    try { enter(nextLesson, make(), message); }
    catch { setNotice("This scene could not be prepared. Restart this practice scene and try again."); }
    finally { if (mounted.current) setPreparing(false); }
  }

  async function askRelic() {
    if (!text.trim() || aiBusy || calls.current >= 10 || run.activePlan || run.status !== "playing") return;
    cancelAi(); setPlan(null); calls.current++; setRequestCount(calls.current);
    const atRequest = current.current, controller = new AbortController(), generation = crypto.randomUUID();
    const binding = bind(atRequest, crypto.randomUUID(), generation);
    request.current = { controller, generation }; setAiBusy(true);
    const timer = setTimeout(() => controller.abort(), AI_CLIENT_TIMEOUT_MS);
    try {
      const response = await fetch("/api/living-dungeon/mind", { method: "POST", headers: { "content-type": "application/json" }, signal: controller.signal, body: JSON.stringify({ task: "plan", text: text.trim(), binding, save: envelope(atRequest) } satisfies MindRequest) });
      if (!response.ok) throw new Error("unavailable");
      const reply = await response.json() as MindReply;
      if (!mounted.current || request.current?.generation !== generation) return;
      if (!validReply(current.current, reply, binding)) { setAiMessage("The room changed. Ask again from your new position."); return; }
      if (reply.source === "fallback") { setAiMessage(aiFeedback(reply)); return; }
      setAiMessage(reply.line);
      if (reply.plan) { setPlan(reply.plan); setPlanSource(reply.source === "cache" ? "Previously interpreted AI suggestion" : "AI suggestion"); setNotice("Read the proposed actions. You can change your wording before approving anything."); }
      else setAiMessage(reply.line || "Try naming a visible object and what you want to do with it.");
    } catch {
      if (mounted.current && request.current?.generation === generation) setAiMessage("The AI could not answer. Try again or choose a prepared example below. You can finish the tutorial without it.");
    } finally {
      clearTimeout(timer);
      if (mounted.current && request.current?.generation === generation) { request.current = null; setAiBusy(false); }
    }
  }

  const shownPlan = useMemo(() => plan ?? (run.activePlan ? { ...run.activePlan.plan, steps: run.activePlan.plan.steps.slice(run.activePlan.cursor) } : null), [plan, run.activePlan]);
  const preview = useMemo(() => shownPlan ? previewPlan(run, shownPlan) : null, [run, shownPlan]);
  const rescued = !!entity(run.room, "captive")?.freed;
  const stored = run.relic.maneuvers.length > 0;
  const witnessedStorm = run.observations.some(o => o.room === run.room.index && o.signature === "storm");
  const delivered = roomStormReports(run).length > 0;
  const routeClosed = !entity(run.room, "relay")?.active;
  const witnessDone = witnessedStorm && (delivered || routeClosed);
  const attack = lesson === 4 ? run.facts.findLast(f => f.room === 11 && f.actor === "player" && ["ATTACK", "STORM"].includes(f.operation?.verb ?? "")) : null;
  const examples = lesson === 1 ? suggestions(run) : [];
  const titles = ["Milo took a wrong turn.", "Tell Tilly what you want.", "Learning includes mistakes.", "Seen is not the same as reported.", "Meet the Echo. It studied your tactics."];
  const hints = [
    "Meet Milo the cartographer and Gary the guard. Looking costs no turn. You are the adventurer marked YOU.",
    "AI turns your words into a proposed sequence of actions. You check the plan and decide whether it happens.",
    run.room.index === 2 ? "A new practice room: Nell Quill, the archive keeper, is held by Gribnob the Unqualified. Milo is already safe. Help Tilly understand who needs rescuing here." : "Help Tilly remember a successful trick, then see what happens when she takes a lesson too literally.",
    `A new practice room. The figure marked WITNESS is the dungeon’s messenger. LAST WITNESS is the separate, bound prisoner. Use Storm on ${entityName(run.room, entity(run.room, "guardian")!)} and compare what gets reported.`,
    "The Echo is a boss that adapts to reports of your tactics. This prepared example uses several rooms of Storm reports, separately from your last practice choice.",
  ];

  return <main className={`${game.root} ${styles.root} ${styles.roomLayout} ${roomPreview ? styles.roomPreview : ""}`} lang="en" data-testid="mind-tutorial" data-lesson={lesson} data-revision={run.revision} data-finished={finished}>
    <header className={styles.header}><Link href="/living-dungeon/classic">← Original expedition</Link><span>{roomPreview ? "A ROOM TO EXPLORE" : "PLAYABLE TUTORIAL"}</span><Link href={roomPreview ? "/living-dungeon/tutorial" : "/living-dungeon/classic"}>{roomPreview ? "Full tutorial →" : "Skip tutorial"}</Link></header>
    <p className={styles.small}>This guide belongs to the earlier expedition. <Link href="/living-dungeon/learn">Learn the new free expedition →</Link></p>
    {!roomPreview && <div className={styles.intro}><div><p className={styles.eyebrow}>LEARN BY TRYING</p><h1>Your companion. Your decisions.</h1><p>Meet Tilly, your fairy companion. Practise making plans together, then return to your expedition.</p></div><div className={styles.relic}><RookPortrait /><p><b>You choose the goal.</b><br />Tilly proposes a way.<br />The room follows its rules.</p></div></div>}
    {!roomPreview && <ol className={styles.progress} aria-label="Tutorial lessons">{LESSONS.map((label, index) => <li key={label} aria-current={index === lesson && !finished ? "step" : undefined} className={index < lesson || finished ? styles.done : ""}><span>{index < lesson || finished ? "✓" : index + 1}</span>{label}</li>)}</ol>}

    {finished ? <section className={styles.finish}><p className={styles.eyebrow}>READY TO EXPLORE</p><h2 ref={heading} tabIndex={-1}>What will you let the dungeon learn?</h2><p>You have tried giving a goal, checking a plan, correcting a lesson and choosing what gets reported. In your expedition, those choices are yours.</p><ul><li>Look at the room and choose what you want to achieve.</li><li>Use objects, a learned trick or your own words to make a plan.</li><li>Check the costs and who can see you before acting.</li><li>Notice what Tilly learns and what the dungeon hears.</li></ul><Link className={styles.primaryLink} href="/living-dungeon/classic">Enter or resume my expedition →</Link><button onClick={() => { enter(0, startTutorial(), "Select Milo to begin."); setFinished(false); }}>Play the tutorial again</button><p className={styles.small}>Your existing expedition is preserved. Practice actions are not transferred into it.</p></section> : <>
      <section className={styles.lessonHeading}>{roomPreview ? <><div><p className={styles.eyebrow}>THE LIVING DUNGEON · MILO’S RESCUE</p><h1 ref={heading} tabIndex={-1}>A wrong turn. A way out.</h1><p>Find a way to free Milo. Tilly will help you plan it.</p></div><RookPortrait /></> : <><p className={styles.eyebrow}>LESSON {lesson + 1} OF {LESSONS.length}</p><h2 ref={heading} tabIndex={-1}>{titles[lesson]}</h2><p>{hints[lesson]}</p></>}</section>
      <div className={styles.layout}>
        <section className={styles.scene} aria-label="Practice room">
          <div className={styles.goal}><b>{roomPreview && rescued ? "MILO IS FREE" : lesson < 2 ? "GOAL: FREE MILO" : lesson === 2 ? run.room.index === 2 ? "GOAL: TEACH TILLY TO FREE NELL" : "GOAL: REMEMBER YOUR RESCUE" : lesson === 3 ? "GOAL: FOLLOW A REPORT" : "GOAL: TRY A DIFFERENT ATTACK"}</b><span>You: {run.player.hp}/{run.player.maxHp} health · Tilly: {run.relic.energy} energy</span></div>
          <div className={styles.viewTools} aria-label="Room display">{roomPreview && <div role="group" aria-label="Compare room views"><button aria-pressed={roomView === "room"} onClick={() => setRoomView("room")}>Room view</button><button aria-pressed={roomView === "board"} onClick={() => setRoomView("board")}>Classic board</button></div>}<button aria-pressed={sightlines} onClick={() => setSightlines(v => !v)}>{sightlines ? "Hide sightlines" : "Show sightlines"}</button></div>
          <MindBoard run={run} view={roomPreview ? roomView : "room"} inspector={false} lens={sightlines} selected={selected} plan={shownPlan} preview={preview} onAction={lesson === 1 && !rescued ? operation => operation.verb === "OBSERVE" && operation.target ? inspect(operation.target) : showPlan(compilePlan(current.current, [...(plan?.intentions ?? []), operation], { boundary: "no-harm" }), "Your plan") : undefined} onSelect={id => { if (!preparing) inspect(id); }} onTile={at => move({ verb: "MOVE", at })} onConnect={() => setNotice("In the rescue lesson, select an object and use its Plan or Add buttons to combine actions. You can check the combined plan before approving it.")} onKey={event => {
            const deltas: Record<string, [number, number]> = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
            if (event.key === "Enter" && selected && !preparing) { event.preventDefault(); inspect(selected); }
            if (deltas[event.key]) { event.preventDefault(); if (!event.repeat) { const p = playerEntity(run.room), [dx, dy] = deltas[event.key]; move({ verb: "MOVE", at: { x: p.x + dx, y: p.y + dy } }); } }
          }} />
          {(notice || preparing) && <p className={styles.notice} role="status"><b>{preparing ? "NEXT SCENE" : "PRACTICE UPDATE"}</b>{preparing ? "Preparing the next practice scene…" : worldText(notice)}</p>}
        </section>

        <div className={styles.decisionColumn}>
          {<MindInspection run={run} selected={selected} plan={shownPlan} onSelect={id => inspect(id)} onAction={lesson === 1 && !rescued ? operation => operation.verb === "OBSERVE" && operation.target ? inspect(operation.target) : showPlan(compilePlan(current.current, [...(plan?.intentions ?? []), operation], { boundary: "no-harm" }), "Your plan") : undefined} />}
        <section className={styles.controls} aria-label="Your next decision" aria-busy={preparing}>

          <p className={styles.eyebrow}>{roomPreview ? run.activePlan ? "WATCH YOUR PLAN" : "YOUR NEXT DECISION" : `YOUR LESSON · ${lesson + 1} OF ${LESSONS.length}`}</p>
          {run.status === "fallen" && <div className={styles.feedback}><h3>You can try again.</h3><p>This is practice. Restart the scene to explore a different choice.</p><button onClick={restart}>Retry this lesson</button></div>}
          {run.activePlan ? <div className={styles.preview}><p className={styles.eyebrow}>YOUR APPROVED PLAN</p><h3>{run.activePlan.interrupted ? "The plan was interrupted." : "Watch your choice unfold."}</h3><p>{run.activePlan.interrupted ?? `Action ${run.activePlan.cursor + 1} of ${run.activePlan.plan.steps.length}. Other characters get turns too.`}</p>{!run.activePlan.interrupted && <><button onClick={() => setAuto(v => !v)}>{auto ? "Pause the plan" : "Continue the plan"}</button><button disabled={auto} onClick={() => dispatch({ type: "step" })}>Take one step</button></>}<button onClick={() => { setAuto(false); dispatch({ type: "cancel" }); }}>Stop and choose again</button></div>
          : plan && preview ? <div className={styles.preview} data-testid="tutorial-plan-preview">
            <p className={styles.eyebrow}>{planSource.toUpperCase()} · NOT EXECUTED</p>
            <h3>{plan.name}</h3>
            {(!preview.rescue || !preview.legal || preview.steps.some(step => step.interruption)) && <p>{worldText(preview.legal ? preview.outcome : preview.reason ?? "")}</p>}
            <p className={styles.small}>{plan.steps.length} turns, including walking. Nothing happens until you approve.</p>
            <p className={styles.small}>Check the actions and the health and energy left afterwards.{preview.rescue ? " The checked preview shows who sees the rescue and whether its report arrives." : " A witness seeing an action does not mean its report has arrived."}</p>
            <ol>{plan.steps.filter(s => s.verb !== "MOVE").map((op, i) => <li key={i}>{describeOperation(run, op)}</li>)}</ol>
            <ResourcePreview run={run} preview={preview} compact rescueEvidenceShown={!!preview.rescue} />
            {preview.legal && preview.rescue && <RescuePreviewPanel evidence={preview.rescue} />}
            {preview.observations.length > 0 && <details className={styles.examples}><summary>Witnesses across all planned actions</summary><p>{preview.observations.join(", ")}.</p>{preview.rescue && <p>A captive can remember their own rescue. A guard or scribe must see it to carry a rescue report.</p>}</details>}
            {preview.complications.length > 0 && <details className={styles.examples}><summary>Other possible consequences</summary>{preview.complications.map(line => <p key={line}>{worldText(line)}</p>)}</details>}
            <button className={styles.primary} disabled={!preview.legal || preparing} onClick={() => { dispatch({ type: "commit", plan }); setAuto(true); setNotice("You approved this plan. Watch the room; you can pause or stop it."); document.querySelector('[aria-label="Practice room"]')?.scrollIntoView({ block: "start", behavior: "instant" }); }}>Approve and act</button>
            <button onClick={() => { cancelAi(); setPlan(null); setNotice("Nothing was executed. You can change the request or choose another approach."); }}>Change my plan</button>
          </div>
          : <>
            {lesson === 0 && <><h3>Free Milo without hurting Gary.</h3><p>First, meet the prisoner and his guard. Then give Tilly a rule for the rescue.</p><div className={styles.choices}><button aria-pressed={selected === "captive"} onClick={() => inspect("captive", true)}>Examine Milo {run.room.inspected.includes("captive") ? "✓" : ""}</button><button aria-pressed={selected === "guardian"} onClick={() => inspect("guardian", true)}>Examine Gary {run.room.inspected.includes("guardian") ? "✓" : ""}</button></div><div className={styles.feedback}><b>The rescue goal</b><p>Start by telling Tilly: “Help me free Milo without hurting Gary.” This tells Tilly what matters to you; she will help you plan the rescue next.</p></div><button className={styles.primary} disabled={!run.room.inspected.includes("captive") || !run.room.inspected.includes("guardian")} onClick={() => enter(1, transition(current.current, { type: "teach", principle: "no-harm", scope: "always" }), "Tilly learned your rule. Now choose how to carry it out.")}>Teach that goal →</button></>}

            {lesson === 1 && !rescued && <>{roomPreview && <div className={styles.planningModes} role="group" aria-label="How to plan"><button aria-pressed={planningMode === "objects"} onClick={() => { cancelAi(); setPlanningMode("objects"); }}>Use room objects</button><button aria-pressed={planningMode === "words"} onClick={() => setPlanningMode("words")}>Ask Tilly</button></div>}{roomPreview && planningMode === "objects" ? <><h3>Build your rescue</h3><p>Select something in the room, then choose an action. You can combine actions and check the whole plan before approving.</p></> : <><h3>Ask in your own words</h3><p>Describe how you want to free Milo. Use the light, bell or cover to create an opening, then read the proposed actions before approving them.</p><p className={styles.small}><b>Your current lesson:</b> Free Milo without hurting Gary. This is a rescue exercise; you will practise attacks in later lessons.</p><label htmlFor="tutorial-intent">What would you like to try?</label><textarea id="tutorial-intent" value={text} maxLength={AI_TEXT_LIMIT} onChange={event => { if (request.current) cancelAi(); setText(event.target.value); }} placeholder="Put out the light, distract Gary with the bell, and free Milo." /><p className={styles.small}>Your words are sent to OpenAI only when you ask. They are not added to analytics or your saved journal.</p><button className={styles.primary} disabled={!text.trim() || aiBusy || requestCount >= 10 || run.status !== "playing"} onClick={() => void askRelic()}>{aiBusy ? "Tilly is thinking…" : "Ask Tilly for a plan"}</button><p className={styles.aiMessage} role="status">{aiMessage}</p>{requestCount >= 10 && <p className={styles.small}>This tutorial session has used its 10 AI requests. The prepared examples remain available.</p>}</>}<details className={styles.examples}><summary>Try a prepared example instead</summary><p>These are authored examples. They work without an AI connection.</p>{examples.filter(choice => choice.operations.some(op => op.verb === "RELEASE")).map(choice => <button key={choice.label} onClick={() => showPlan(compilePlan(run, choice.operations, { boundary: choice.boundary, name: choice.label }), "Prepared example")}><b>{choice.label}</b><span>{choice.detail}</span></button>)}</details></>}
            {lesson === 1 && rescued && <div className={styles.feedback}><h3>Milo is free.</h3><p className={styles.characterQuote}>“{MILO.rescuedQuote}”</p>{!roomPreview && <p>Your goal became a checked plan, then real actions. You can keep a successful sequence as a trick Tilly can reuse with different objects.</p>}{roomPreview ? <><p>You freed Milo while keeping Gary alive. Try another route, or meet the dungeon’s witnesses in the full tutorial.</p><Link className={styles.primaryLink} href="/living-dungeon/tutorial">Continue learning with Tilly →</Link></> : <><button className={styles.primary} disabled={!canSaveManeuver(run)} onClick={() => { const next = transition(current.current, { type: "save-maneuver", name: "My first rescue", boundary: suggestedBoundary(current.current) }); if (next !== current.current) enter(2, next, "Your rescue is remembered. Next, try correcting what Tilly learned."); }}>Remember my rescue →</button>{!canSaveManeuver(run) && <p>Try this scene again with a complete rescue plan to practise remembering a trick.</p>}</>}</div>}

            {lesson === 2 && run.room.index < 2 && <><h3>Your first learned trick</h3><p>“{run.relic.maneuvers[0]?.name}” comes from the actions you just performed.</p><p>Next is a prepared misunderstanding in a later practice room. Travel and an intervening rescue are skipped so you can focus on correcting it.</p><button className={styles.primary} disabled={!stored || preparing} onClick={() => void prepare(2, () => correctionScene(current.current), "Tilly shielded Gribnob, the guard. Nell Quill is still bound. The green ring marks the shield, not a successful rescue.")}>Practise a correction →</button></>}
            {lesson === 2 && run.room.index === 2 && <><div className={styles.feedback}><p className={styles.eyebrow}>WHAT TILLY THINKS</p><h3>{run.relic.misunderstanding ? "“Nobody died. That means I helped.”" : "Nell must actually go free."}</h3><p>{run.relic.misunderstanding ? `Gribnob has a protective shield, but ${NELL.name} is still chained. Tilly took “leave both alive” too literally. Look for the green ring around Gribnob.` : "The mistaken shield is gone. Tilly now understands that Nell must be freed and the guard must survive. Correcting the rule has not opened Nell’s chain yet."}</p></div>{run.relic.misunderstanding ? <button className={styles.primary} onClick={() => { update(correctLesson(current.current)); setNotice("The lesson changed. Teaching Tilly did not send a report to the dungeon."); }}>Correct: Nell must go free</button> : <><p>The correction stays between you and Tilly. Continuing completes Nell’s rescue and skips ahead to a prepared room about witnesses.</p><button className={styles.primary} disabled={preparing} onClick={() => void prepare(3, () => witnessScene(current.current), "Prepared witness scene. Try both choices and compare what reaches the dungeon.")}>Meet a witness →</button></>}</>}

            {lesson === 3 && <><h3>Same attack. Different information.</h3><p>Amber tiles show where witnesses can see you with your current hidden status. Violet shows the witness&apos;s route to the report conduit.</p><div className={styles.evidence}><p><b>Witness saw Storm:</b> {witnessedStorm ? "Yes" : "Not yet"}</p><p><b>Report route:</b> {routeClosed ? "Closed" : "Open"}</p><p><b>Storm reached the dungeon:</b> {delivered ? "Yes" : "No"}</p></div>{!witnessedStorm ? <div className={styles.choices}><button onClick={() => showPlan(witnessPlan(run, false))}><b>Let the witness see Storm</b><span>Spend energy on two attacks. Leave the report route open.</span></button><button onClick={() => showPlan(witnessPlan(run, true))}><b>Close the report route first</b><span>Spend extra energy to stop the report, then use the same attacks.</span></button></div> : <><p className={styles.feedback}>{delivered ? "The report arrived. The dungeon has evidence of your Storm attacks. One room alone does not create a boss defense." : routeClosed ? "The witness saw Storm, but the closed route kept that report from the dungeon. Seeing and knowing are different." : "The witness saw Storm. The report has not arrived yet. Let a turn pass and watch its route."}</p>{!witnessDone && <button className={styles.primary} onClick={() => dispatch({ type: "act", operation: { verb: "WAIT" } })}>Let one turn pass</button>}{witnessDone && <><button onClick={restart}>Try the other choice</button><button className={styles.primary} disabled={preparing} onClick={() => void prepare(4, echoScene, "Example expedition: several delivered Storm reports created this Echo's defense.")}>See how a boss learns →</button></>}</>}</>}

            {lesson === 4 && <><h3>It expects lightning.</h3><p>The Echo has a Storm Ward because reports from several rooms described that strategy. The player&apos;s private lessons were not part of those reports.</p><details className={styles.examples}><summary>See the reports behind this defense</summary><ul>{[...new Set(run.reports.filter(r => r.delivered !== null && r.claim === "storm" && !r.intercepted).map(r => r.room + 1))].map(room => <li key={room}>Storm reported from chamber {room}.</li>)}</ul></details>{!attack ? <div className={styles.choices}><button onClick={() => showPlan(echoPlan(run, false))}><b>Use Storm again</b><span>Try the attack the Echo prepared for.</span></button><button onClick={() => showPlan(echoPlan(run, true))}><b>Hide and strike with steel</b><span>Try a different approach. Check its movement and costs.</span></button></div> : <><div className={styles.feedback}><h3>{attack.value} damage dealt</h3><p>{attack.operation?.verb === "STORM" ? "The Storm Ward weakened your lightning. Try the hidden attack to compare." : "The hidden strike used a different opening. The Echo's lightning defense did not protect it from your sword."}</p></div><button onClick={restart}>Compare the other attack</button><p>{triedAttacks.ATTACK !== undefined && triedAttacks.STORM !== undefined ? `Your results: Storm dealt ${triedAttacks.STORM} damage; your sword dealt ${triedAttacks.ATTACK}. Compare health and energy in each preview too. Movement and cover can change the cost.` : "Try the other attack before finishing this lesson. Compare its effect and cost."}</p><button className={styles.primary} disabled={triedAttacks.ATTACK === undefined || triedAttacks.STORM === undefined} onClick={() => { cancelAi(); setAuto(false); setFinished(true); focusLesson(); }}>Finish the tutorial →</button></>}</>}
          </>}
        </section>
        </div>
      </div>
      <div className={styles.tools}><button disabled={preparing} onClick={restart}>Restart this scene</button><span>Practice only · Your expedition is safe</span></div>
      <footer className={styles.footer}>{roomPreview ? "Practice room · Reloading starts a fresh rescue · Your expedition save is never changed" : "Separate practice scenes · No wallet needed · Leaving or reloading restarts the tutorial · Your expedition save is never changed"}</footer>
    </>}
  </main>;
}
