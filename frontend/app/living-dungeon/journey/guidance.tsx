import Link from "next/link";
import type { World } from "./engine";
import styles from "./journey.module.css";

export function practiceHint(world: World, selected: boolean, needsDetail: boolean) {
  if (needsDetail) return "Answer Tilly’s question. Nothing has happened yet.";
  if (world.scenario && world.room===5) return "Take a spare, try making something, or return to Kevin with Milo. Nothing here is required.";
  if (world.scenario && world.room===1) return "Ask Kevin about his supply key, try the locked hatch with a tool, or continue toward the archive.";
  if (world.room > 0) return "Try something you brought. Earlier choices still matter.";
  if (world.turn > 0) return "Look at what changed. What would you try next?";
  if (selected) return "Tell Tilly your own idea. Sending starts your attempt.";
  return "Look at Gary or Milo, then tell Tilly what you want to try.";
}

export function JourneyGuidance({ world, selected, needsDetail, learning }: { world: World; selected: boolean; needsDetail: boolean; learning: boolean }) {
  const title = world.scenario && world.room===1 && world.turn===0 ? "Begin in Kevin’s stores." : needsDetail ? "Help Tilly understand." : world.room > 0 ? "Your earlier choices came with you." : world.turn > 0 ? "Build on what actually happened." : selected ? "Tell Tilly what you want to try." : "Start by looking around.";
  return <section className={styles.guide} aria-label="Learn by trying">
    <p className={styles.eyebrow}>YOUR IDEA IS THE STARTING POINT</p><h2>{title}</h2>
    <p>{practiceHint(world, selected, needsDetail)}</p>
    <p>Bring Milo out with you. Talk, bargain, fight, combine materials or try a distraction. Describe what you do and what you hope it achieves. There is no required phrase or single solution.</p>
    <ol><li>Tap a person or object to inspect it. Tap clear floor to walk. Both are free.</li><li>Write to Tilly, dictate into the writing box, or tap her portrait to speak.</li><li>“Try this” or sending your recording starts the attempt. Watch the room respond and the turn counter advance.</li><li>If something is unclear, Tilly asks for a detail before acting. Check what changed, then choose your next idea.</li></ol>
    <p>Materials, health and promises matter. A risky idea can fail. Carried belongings follow you; things left in a room stay there.</p>
    {learning && <p>This earlier practice keeps its saved progress. You can <Link href="/living-dungeon">return to Living Dungeon</Link> at any time.</p>}
  </section>;
}
