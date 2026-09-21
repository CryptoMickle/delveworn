import { COMPONENTS } from "./catalogue";
import { entityName, isKevin, isMilo, miloDescription } from "./identities";
import type { Entity, Run } from "./types";

/** One description for the selected entity in the tutorial and the expedition. */
export function inspectEntity(run: Run, e: Entity): string {
  const name = entityName(run.room, e);
  if (!e.active || e.hp <= 0) return e.role === "relay" ? "This report route is closed. Earlier delivered reports remain known to the dungeon." : ["guardian", "echo"].includes(e.role) ? `${name} is defeated and cannot attack or report.` : e.role === "captive" ? "They did not survive. They can no longer be rescued." : "This object is no longer available.";
  if (isMilo(run.room, e)) return miloDescription(e.freed);
  if (e.role === "player") return `This is you. ${run.player.hp}/${run.player.maxHp} health. ${run.player.hiddenUntil >= run.tick ? `Hidden for ${run.player.hiddenUntil - run.tick} more turns; witnesses one tile away can still see you.` : "You are not hidden."}`;
  if (e.role === "echo") return `The Echo is a boss shaped by delivered reports. ${e.hp}/${e.maxHp} health. ${run.room.components.map(c => `${COMPONENTS[c.id].name}: ${COMPONENTS[c.id].effect}`).join(" ") || "It has no learned defenses yet."}${run.room.disruptionUntil > run.tick ? " Its wards are temporarily disrupted." : ""}`;
  if (isKevin(run.room, e)) return e.freed ? "Kevin is free and remembers the rescue. From chamber 5, call in a favour for a potion or a quiet supply route." : "Quartermaster Kevin was caught moving supplies through the kiln. Free him to earn a favour, available from chamber 5.";
  if (e.role === "captive") return e.freed ? "Free and heading for the stairs. They remember who opened the way." : `Bound. Get beside them and open the chain. ${e.hp}/${e.maxHp} health.${run.room.captiveDeadline ? ` ${Math.max(0, run.room.captiveDeadline - run.room.turn)} turns until the room starts hurting them. Protection or a potion can buy time.` : ""}`;
  if (e.role === "guardian") return `${e.hp}/${e.maxHp} health. ${e.distracted ? `Distracted for ${e.distracted} turns.` : "The guard can see nearby actions and react. A distraction can create an opening."}${e.protected ? ` Protected for ${e.protected} turns; attacks do less damage.` : ""}`;
  if (e.role === "observer") return e.intent === "report" ? "This witness remembers what it saw and is trying to report it. Interrupting it does not erase its memories." : "This witness watches and remembers visible actions. It is not carrying a report yet.";
  if (e.role === "relay") return "An open route to the dungeon. Close it to stop future reports through this conduit; reports already delivered cannot be recalled.";
  if (e.role === "light") return run.room.light ? "Light makes you easier to see. Extinguish it to reduce witness sight to two tiles." : "The light is out. Witnesses now see at most two tiles. They can still see you nearby.";
  if (e.role === "distraction") return e.id === "resonator" ? "The shadow resonator offers a different distraction from the bell. Use it to draw the Echo away." : run.room.components.some(c => c.id === "echo-snare") ? "The Echo trapped this bell. Using it costs health as well as energy. Look for the shadow resonator." : "Makes a sound that distracts the guard for six turns, including the turn you use it. Costs 2 of Rook’s energy.";
  if (e.role === "cover") return "Shadows let you hide before acting. Hiding lasts six turns; nearby witnesses can still see you. Moving also uses that time.";
  if (e.role === "evidence") return run.room.goal === "evidence" ? "Reveal this seal to recover the missing memory and open the way onward. Rescuing the captive is a separate choice." : "Plant a false trace here, then reveal it to a witness. One claim alone will not convince the dungeon.";
  if (e.role === "exit") return run.room.solved ? "The way onward is open. Entering the next room restores up to 6 health and 8 energy. An open conduit lets surviving witnesses report when you leave." : "The room’s goal is unfinished. You can still retreat from here; people left behind are not rescued.";
  return "Choose an action to preview its consequences.";
}
