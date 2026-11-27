"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { characterName } from "../character-identity";
import type { Save, Thing } from "./engine";
import { NPC_DIALOGUE_HISTORY_LIMIT, type NpcExchange } from "./npc-dialogue";
import styles from "./npc-chat.module.css";

const MAX_TEXT = 1000;
const MAX_REPLY = 1200;
const MAX_SESSIONS = 24;
const CLIENT_TIMEOUT_MS = 16_000;
const shortcuts = {
  milo: { label: "Ask Milo about the route", question: "Milo, what does your map tell us about this room and the route ahead?" },
  kevin: { label: "Ask about supplies", question: "Kevin, do you have any spare supplies or advice for the next room?" },
};

type Exchange = NpcExchange & { id: string };
type ChatSession = { draft: string; history: Exchange[] };
type ChatRequest = { controller: AbortController; save: Save; turn: number };
type DialogueReply = {
  speakerId?: unknown;
  reply?: unknown;
  requestId?: unknown;
  runId?: unknown;
  revision?: unknown;
};
type Props = { person: Thing; save: Save; turn: number; disabled: boolean };

// A private, bounded cache for this tab, separate from the saved journey.
const sessions = new Map<string, ChatSession>();

function cacheSession(key: string, session: ChatSession) {
  sessions.delete(key);
  sessions.set(key, session);
  if (sessions.size > MAX_SESSIONS) {
    const oldest = sessions.keys().next().value;
    if (oldest !== undefined) sessions.delete(oldest);
  }
}

export function NpcChat(props: Props) {
  const sessionKey = JSON.stringify([props.save.runId, props.person.id]);
  return <ChatSessionPanel key={sessionKey} sessionKey={sessionKey} {...props} />;
}

function ChatSessionPanel({ person, save, turn, disabled, sessionKey }: Props & { sessionKey: string }) {
  const name = characterName(person);
  const inputId = useId();
  const editor = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const request = useRef<ChatRequest | null>(null);
  const [session, setSession] = useState<ChatSession>(() => sessions.get(sessionKey) ?? { draft: "", history: [] });
  const [pending, setPending] = useState<ChatRequest | null>(null);
  const [error, setError] = useState("");
  const busy = pending?.save === save && pending.turn === turn && !disabled;
  const shortcut = person.id === "milo" || person.id === "kevin" ? shortcuts[person.id] : null;

  useLayoutEffect(() => {
    return () => {
      const active = request.current;
      request.current = null;
      active?.controller.abort();
    };
  }, [save, turn, disabled]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [session.history]);

  function update(next: ChatSession) {
    cacheSession(sessionKey, next);
    setSession(next);
  }

  async function send(message: string) {
    const text = message.trim();
    if (disabled || request.current || !text) return;

    const requestId = crypto.randomUUID();
    const active = { controller: new AbortController(), save, turn };
    request.current = active;
    if (message !== session.draft) update({ ...session, draft: message });
    setPending(active);
    setError("");
    const timeout = window.setTimeout(() => {
      if (request.current !== active) return;
      request.current = null;
      active.controller.abort();
      setPending(null);
      setError(`${name} took too long to reply. Your message is still here.`);
    }, CLIENT_TIMEOUT_MS);
    try {
      const history = session.history.map(({ player, reply }) => ({ player, reply }));
      const response = await fetch("/api/living-dungeon/dialogue", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: active.controller.signal,
        body: JSON.stringify({ npcId: person.id, text, save, history, requestId }),
      });
      if (request.current !== active) return;
      if (!response.ok) {
        setError(response.status === 429
          ? "The dungeon is busy. Give it a moment, then try again."
          : `${name} couldn’t reply. Your message is still here.`);
        return;
      }
      const result: DialogueReply | null = await response.json();
      if (request.current !== active) return;
      if (!result || result.requestId !== requestId || result.speakerId !== person.id || result.runId !== save.runId ||
          result.revision !== turn || typeof result.reply !== "string" || !result.reply.trim() || result.reply.length > MAX_REPLY) {
        setError("This reply did not match the conversation. Your message is still here.");
        return;
      }
      update({ draft: "", history: [...session.history, { id: requestId, player: text, reply: result.reply }].slice(-NPC_DIALOGUE_HISTORY_LIMIT) });
    } catch {
      if (request.current === active) {
        setError(`${name} couldn’t reply. Your message is still here.`);
      }
    } finally {
      window.clearTimeout(timeout);
      if (request.current === active) request.current = null;
      setPending(current => current === active ? null : current);
    }
  }

  const hasDraft = !!session.draft.trim();
  const canSend = !disabled && !busy && hasDraft;
  return <section className={styles.chat} aria-label={`Talk to ${name}`}>
    <div className={styles.log} ref={log} role="log" aria-label="Conversation transcript" aria-relevant="additions" tabIndex={session.history.length ? 0 : undefined}>
      {session.history.map(exchange => <div key={exchange.id} className={styles.exchange}>
        <p><strong>You</strong><span>{exchange.player}</span></p>
        <p><strong>{name}</strong><span>{exchange.reply}</span></p>
      </div>)}
    </div>
    <form className={styles.form} aria-label={`Message ${name}`} onSubmit={event => {
      event.preventDefault();
      void send(session.draft);
    }}>
      <label htmlFor={inputId}>Talk to {name}</label>
      <textarea ref={editor} id={inputId} rows={2} maxLength={MAX_TEXT} placeholder="What do you want to say?"
        enterKeyHint="send" value={session.draft} readOnly={busy}
        onChange={event => {
          setError("");
          update({ ...session, draft: event.currentTarget.value });
        }}
        onKeyDown={event => {
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
          event.preventDefault();
          if (!event.repeat && canSend) event.currentTarget.form?.requestSubmit();
        }} />
      <div className={styles.buttons}>
        <button type="submit" className={styles.send} disabled={!canSend}>Send</button>
        {shortcut && !hasDraft && <button type="button" disabled={disabled || busy} onClick={event => {
          if (event.detail === 0) editor.current?.focus();
          void send(shortcut.question);
        }}>{shortcut.label}</button>}
        {error && <button type="submit" disabled={!canSend}>Retry</button>}
      </div>
      <p className={styles.pending} aria-live="polite" aria-atomic="true">{busy ? `${name} is thinking…` : ""}</p>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </form>
  </section>;
}
