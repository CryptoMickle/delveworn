import Link from "next/link";
import styles from "./legacy-notice.module.css";

export function LegacyNotice({ mode, practice = false }: { mode: string; practice?: boolean }) {
  return <aside className={styles.notice} aria-label="Earlier game mode">
    <div><strong>{mode} · earlier version</strong><p>{practice ? "These lessons teach the earlier tactical rules and plan previews." : "This mode has its own rules and separate saved progress."} Today’s Living Dungeon lets you describe an attempt and watch the room respond.</p></div>
    <nav aria-label="Current Living Dungeon"><Link href="/living-dungeon/journeys">Play the current game →</Link><Link href="/living-dungeon/learn">Learn by trying · separate practice</Link></nav>
  </aside>;
}
