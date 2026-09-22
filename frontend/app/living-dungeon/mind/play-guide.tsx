import { reportsStart } from "./campaign";
import type { ReactNode } from "react";
import Link from "next/link";
import type { Plan, Preview, Run } from "./types";
import { rescueName } from "./decisions";
import { worldText } from "./identities";
import { entity } from "./world";
import styles from "./mind.module.css";

type Action = "preview" | "remember" | "exit" | "correct" | "retry" | "retreat" | "shield";

/** Advice is derived from the saved world, so returning players get the right next step. */
export function PlayGuide({ run, plan, preview, auto, canRemember, canReuse, atExit, onAction, children }: {
  run: Run; plan: Plan | null; preview: Preview | null; auto: boolean;
  canRemember: boolean; canReuse: boolean; atExit: boolean;
  onAction: (action: Action) => void; children?: ReactNode;
}) {
  const first = run.room.index === 0, captive = entity(run.room, "captive");
  let step = 1, title = "Teach Tilly a rule", body = "You are the adventurer in the burgundy cloak, beside Tilly, the winged fairy. Free Milo Wrongturn, the cartographer, and reach the stairs. Start with a rule for Tilly to follow.", action: Action | null = null, label = "";
  if (run.relic.principles.length) {
    step = 2; title = first ? "How do we get Milo out?" : "Find a way through the room";
    body = "Select a person or object to choose your first action. You can combine actions, or ask Tilly to interpret your own idea. Complete examples are available under ‘Need an example?’";
    action = null;
    if (canReuse && !first) body = "Tilly remembers a rescue you made work. You can adapt that memory, or start a different approach with the objects here.";
    if (run.relic.misunderstanding) {
      title = "Tilly misunderstood";
      body = "Tilly protected the guard and left the captive waiting. Tell her the captive must actually go free. Your correction changes what she does next.";
      action = "correct"; label = "Correct the lesson";
    }
    if (run.room.solved) {
      step = 5; title = run.room.escaped ? "You left the room behind" : first ? "First room complete" : "Room complete";
      body = run.room.index < reportsStart(run) ? "Reach the stairs and choose “Go deeper”. What you taught Tilly carries into the next room." : "You can move on now. An open report route lets surviving witnesses tell what they saw. Close it to protect your secret.";
      action = "exit"; label = atExit ? "Continue to the next room" : "Show the way to the stairs";
      if (first && !run.room.escaped && canRemember && !run.relic.maneuvers.length) {
        step = 4; title = "The rescue can become your own ability";
        body = `Milo is free. Remember the actions you chose as “${rescueName(run)}” so Tilly can adapt them later. This costs no turn.`;
        action = null;
      }
    }
    if (run.room.goal === "escort" && captive?.freed && !run.room.solved) {
      title = atExit ? "Wait for them at the stairs" : "Escort them to the stairs";
      body = atExit ? "You have arrived. They still need time. Wait one turn and they will move closer. Enemies can act while you wait, too." : "The chain is open, but the rescue is not over. They move towards the exit each time you take a turn. Go together.";
      action = "exit"; label = atExit ? "Preview a turn at the stairs" : "Show the way to the stairs";
    }
    if (run.room.goal === "echo" && captive?.freed && !run.room.solved) {
      title = "The captive is free. Break the Echo";
      body = "The Echo is still standing. Try an attack from hiding. The preview shows your route, its cost, and who can see you.";
      action = "preview"; label = "Preview a hidden attack";
    }
    if (!run.room.solved && ["rescue", "escort"].includes(run.room.goal) && !captive?.active) {
      title = "The rescue was lost";
      body = "They can no longer be saved. Reach the stairs and retreat. What happened will follow you onward.";
      action = "retreat"; label = atExit ? "Retreat" : "Show the way out";
    }
  }
  if (plan) {
    step = run.room.solved ? 5 : 3; title = preview?.legal ? "This is only a preview" : "The plan needs a change";
    body = preview?.legal ? "The dashed line shows where you will go. The numbers mark your actions. Choose “Execute the plan” when ready; you will move and enemies can react." : `${preview?.reason ?? "This route is not possible."} Change the plan or choose another suggestion.`;
    action = null;
  }
  if (run.activePlan) {
    step = run.room.solved ? 5 : 3; title = run.activePlan.interrupted ? "Something got in the way" : auto ? "Your actions are happening in the room" : "The plan is paused";
    body = run.activePlan.interrupted ? `${run.activePlan.interrupted} What already happened stays. Make a new plan from where you are.` : auto ? "Watch your character on the floor. You can pause beside the board. Each step also gives enemies a turn." : "Choose “Continue here” to carry out the rest. Take as long as you like to read and think before continuing.";
    action = run.activePlan.interrupted ? "retry" : null; label = "Make a new plan";
  }
  if (run.status === "fallen" || run.relic.principles.length && !plan && !run.activePlan && !run.room.solved && !run.relic.misunderstanding && !action) return null;
  return <section className={styles.playGuide} aria-label="Next step" data-testid="play-guide">
    <p className={styles.eyebrow}>{first ? `YOUR FIRST RESCUE · ${step} OF 5` : "NEXT STEP"}</p>
    <h3>{title}</h3><p>{worldText(body)}</p>
    {run.room.index >= reportsStart(run) && run.room.index < reportsStart(run) + 2 && !plan && !run.activePlan && !run.room.solved && <p className={styles.guideWitness}>A witness can report what it sees. Turn on the Possibility Lens to see its sightlines and report route. {run.room.light ? "Extinguish the light to shorten its sightlines, or let it see what you want the dungeon to believe." : "The light is already out. Stay out of sight, or deliberately let it see what you want the dungeon to believe."}</p>}
    {action && <button className={styles.primary} onClick={() => onAction(action!)}>{label} →</button>}

    {children}
    {!run.activePlan && <small>You have time to think. The world advances one turn when you take an action. Examining is free.</small>}
  </section>;
}

export function PlayHelp({ open, onToggle }: { open: boolean; onToggle: (open: boolean) => void }) {
  return <details id="mind-how-to" className={styles.playHelp} open={open} onToggle={event => onToggle(event.currentTarget.open)}>
    <summary>How to play</summary>
    <div>
      <p><Link href="/living-dungeon/tutorial">Play the tutorial →</Link> Practise AI requests, corrections and witnesses in separate scenes. Your expedition is preserved.</p>
      <h3>One room. One plan. Who saw it?</h3>
      <ol>
        <li><b>Read the goal above the board.</b>  Your first task is to free Milo Wrongturn, the cartographer. You do not need to kill the guard.</li>
        <li><b>Choose your approach.</b>  Use the room’s objects, describe a plan to Tilly, or compare the prepared strategies. The dashed line is a possible future. No turns pass until you choose “Execute the plan”.</li>
        <li><b>Watch the actions unfold.</b>  Enemies act, too. Pause beside the board whenever you want to think.</li>
        <li><b>Remember what worked.</b>  A personal maneuver is a sequence of actions Tilly can adapt to new rooms.</li>
        <li><b>Reach the stairs and go deeper.</b>  Later, you will also choose which witnesses get to tell your story.</li>
      </ol>
      <div className={styles.helpIdentities}>
        <p><b>Tilly learned</b>The rules and reasons you teach her in private. The dungeon cannot hear this conversation.</p>
        <p><b>The dungeon suspects</b>The story that actually arrives from witnesses. It may be incomplete or wrong.</p>
      </div>
      <p><b>An example:</b>  Use Storm several times in front of witnesses. The dungeon may build wards against lightning. Meanwhile, teach Tilly a hidden rescue maneuver. Later, that secret plan can exploit what the wards overlook.</p>
      <p><b>Controls:</b>  Select a character or object to see your options. Click the floor to preview a route. To use WASD or arrow keys, first Tab to the dungeon floor itself. These keys do not move you while a figure or reading control has focus. In Plan first mode, action buttons and movement keys also make previews. Enable Act now only when you want buttons and movement keys to act immediately; out-of-range actions will ask you to get closer. Tab to a figure and press Enter, or use the object selector, to inspect it for free.</p>
      <p>You can play using suggestions all the way through. Tilly can help interpret your own words, but you always choose whether her plan happens.</p>
    </div>
  </details>;
}
