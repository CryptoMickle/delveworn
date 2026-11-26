"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { characterName } from "../character-identity";
import type { Thing } from "./engine";
import { JourneyPortrait } from "./scene";
import styles from "./character-conversation.module.css";

export function CharacterConversation({ person, roomName, receipt, reaction, onClose, children }: {
  person: Thing;
  roomName: string;
  receipt?: string;
  reaction?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const name = characterName(person);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const opener = document.activeElement;
    const overflow = document.body.style.overflow;
    const viewport = window.visualViewport;
    const resize = () => {
      node.style.setProperty("--dialog-height", `${viewport?.height ?? window.innerHeight}px`);
      node.style.setProperty("--dialog-top", `${viewport?.offsetTop ?? 0}px`);
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    node.showModal();
    document.body.style.overflow = "hidden";
    heading.current?.focus({ preventScroll: true });
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      node.close();
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement && opener !== document.body && opener.getClientRects().length && !opener.closest("dialog:not([open])")) {
        opener.focus({ preventScroll: true });
      } else {
        const target = Array.from(document.querySelectorAll<HTMLButtonElement>("button[data-scene-target]"))
          .find(button => button.dataset.sceneTarget === person.id && button.getClientRects().length);
        target?.focus({ preventScroll: true });
      }
    };
  }, [person.id]);

  return <dialog ref={dialog} className={styles.conversation} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className={styles.header}>
      <div>
        <p className={styles.place}>{roomName}</p>
        <h2 id={titleId} ref={heading} tabIndex={-1}><span className={styles.srOnly}>Conversation with </span>{name}</h2>
      </div>
      <button type="button" className={styles.back} onClick={onClose}>Back to room</button>
    </header>
    <div className={styles.body}>
      <div className={styles.portrait}><JourneyPortrait person={person} /></div>
      <div className={styles.content}>
        <div role="status" className={styles.notice}>
          {receipt && <p>{receipt}</p>}
          {reaction && reaction !== receipt && <p>{reaction}</p>}
        </div>
        {children}
      </div>
    </div>
  </dialog>;
}
