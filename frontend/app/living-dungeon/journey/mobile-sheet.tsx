"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import styles from "./journey.module.css";

export type MobilePanel = "rook" | "inspect" | "things" | "journal" | "travel" | "menu";
const subscribe = (notify: () => void) => {
  const query = window.matchMedia("(max-width: 700px)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
export function useMobileJourney() {
  return useSyncExternalStore(subscribe, () => window.matchMedia("(max-width: 700px)").matches, () => false);
}

export function MobileSheet({ active, step, onClose, onNavigate, children }: { step: string; active: MobilePanel | null; onClose: () => void; onNavigate: (panel: MobilePanel) => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null), heading = useRef<HTMLHeadingElement>(null), content = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const isOpen = active !== null;
  useEffect(() => {
    const node = dialog.current;
    if (!node || !isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.showModal(); heading.current?.focus({ preventScroll: true });
    const resize = () => {
      const viewport = window.visualViewport;
      node.style.setProperty("--visible-height", `${viewport?.height ?? window.innerHeight}px`);
      node.style.setProperty("--viewport-top", `${viewport?.offsetTop ?? 0}px`);
    };
    resize(); window.visualViewport?.addEventListener("resize", resize); window.visualViewport?.addEventListener("scroll", resize);
    return () => {
      node.close(); document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
      window.visualViewport?.removeEventListener("resize", resize); window.visualViewport?.removeEventListener("scroll", resize);
    };
  }, [isOpen]);
  useEffect(() => { if (active) { content.current?.scrollTo(0, 0); heading.current?.focus({ preventScroll: true }); } }, [active]);
  useEffect(() => { content.current?.scrollTo(0, 0); }, [step]);
  const titles: Record<MobilePanel, string> = { rook: "With Tilly", inspect: "Look closer", things: "People & things", journal: "Your journal", travel: "Your journey", menu: "Help & options" };
  return <dialog ref={dialog} className={`${styles.sheet} ${expanded ? styles.expandedSheet : ""}`} aria-labelledby="journey-sheet-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <div className={styles.sheetHeader}>
      <h2 id="journey-sheet-title" tabIndex={-1} ref={heading}>{active ? titles[active] : "Your journey"}</h2>
      <button onClick={() => setExpanded(!expanded)} aria-label={expanded ? "Make panel smaller" : "Expand panel"}>{expanded ? "↙" : "↗"}</button>
      <button onClick={onClose} aria-label="Close panel">✕</button>
    </div>
    <nav className={styles.sheetTabs} aria-label="Switch panel">{(["rook", "things", "journal"] as const).map(key => <button key={key} aria-pressed={active === key} onClick={() => onNavigate(key)}>{key === "rook" ? "Tilly" : key === "things" ? "Things" : "Journal"}</button>)}</nav>
    <div className={styles.sheetContent} ref={content}>{children}</div>
  </dialog>;
}
